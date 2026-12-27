/* ===========================================================
   tools/png.js — the few things the store tools do to a PNG, in node alone
   -----------------------------------------------------------
   Read a PNG (8-bit RGB or RGBA, not interlaced: what Chrome's screenshots
   are), write one back as 24-bit RGB with no alpha (what the stores ask
   for), crop and resize. It replaces python3 + PIL in tools/media-lib.js
   and store/promo.js (27 Dec 2026: the owner's Windows PC has no Python,
   and the store pictures could not be made there).
     var P = require('./png.js');
     var im = P.read(file);            // { w, h, px: RGBA bytes }
     P.writeRGB(file, P.resize(P.crop(im, 0, 200, im.w, im.h - 200), 540, 960));
   =========================================================== */
var fs = require('fs'), zlib = require('zlib');

var CRC = (function () {
  var t = new Int32Array(256);
  for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c; }
  return t;
})();
function crc32(buf) {
  var c = -1;
  for (var i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 255] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

function read(file) {
  var b = Buffer.isBuffer(file) ? file : fs.readFileSync(file), p = 8, w = 0, h = 0, type = 0, idat = [];
  if (b.readUInt32BE(0) !== 0x89504e47) throw new Error('not a PNG: ' + file);
  while (p < b.length) {
    var len = b.readUInt32BE(p), kind = b.toString('ascii', p + 4, p + 8), data = b.subarray(p + 8, p + 8 + len);
    if (kind === 'IHDR') {
      w = data.readUInt32BE(0); h = data.readUInt32BE(4); type = data[9];
      if (data[8] !== 8 || (type !== 2 && type !== 6) || data[12] !== 0) throw new Error('only 8-bit RGB/RGBA, not interlaced: ' + file);
    } else if (kind === 'IDAT') idat.push(data);
    else if (kind === 'IEND') break;
    p += 12 + len;
  }
  var raw = zlib.inflateSync(Buffer.concat(idat)), bpp = type === 6 ? 4 : 3, stride = w * bpp;
  var px = Buffer.alloc(w * h * 4), prev = Buffer.alloc(stride), cur = Buffer.alloc(stride);
  for (var y = 0; y < h; y++) {
    var f = raw[y * (stride + 1)], row = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (var x = 0; x < stride; x++) {
      var a = x >= bpp ? cur[x - bpp] : 0, up = prev[x], c = x >= bpp ? prev[x - bpp] : 0, v = row[x];
      if (f === 1) v += a;
      else if (f === 2) v += up;
      else if (f === 3) v += (a + up) >> 1;
      else if (f === 4) { var pp = a + up - c, pa = Math.abs(pp - a), pb = Math.abs(pp - up), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? up : c; }
      cur[x] = v & 255;
    }
    for (var i = 0; i < w; i++) {
      var o = (y * w + i) * 4;
      px[o] = cur[i * bpp]; px[o + 1] = cur[i * bpp + 1]; px[o + 2] = cur[i * bpp + 2]; px[o + 3] = bpp === 4 ? cur[i * bpp + 3] : 255;
    }
    var t = prev; prev = cur; cur = t;
  }
  return { w: w, h: h, px: px };
}

/* 24-bit: any transparency is laid over white first */
function writeRGB(file, im) {
  var stride = im.w * 3, raw = Buffer.alloc((stride + 1) * im.h);
  for (var y = 0; y < im.h; y++) {
    raw[y * (stride + 1)] = 0;
    for (var x = 0; x < im.w; x++) {
      var o = (y * im.w + x) * 4, a = im.px[o + 3] / 255, d = y * (stride + 1) + 1 + x * 3;
      for (var k = 0; k < 3; k++) raw[d + k] = Math.round(im.px[o + k] * a + 255 * (1 - a));
    }
  }
  function chunk(kind, data) {
    var head = Buffer.alloc(8); head.writeUInt32BE(data.length, 0); head.write(kind, 4, 'ascii');
    var tail = Buffer.alloc(4); tail.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])), 0);
    return Buffer.concat([head, data, tail]);
  }
  var ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(im.w, 0); ihdr.writeUInt32BE(im.h, 4); ihdr[8] = 8; ihdr[9] = 2;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
}

function crop(im, x0, y0, w, h) {
  var px = Buffer.alloc(w * h * 4);
  for (var y = 0; y < h; y++) im.px.copy(px, y * w * 4, ((y0 + y) * im.w + x0) * 4, ((y0 + y) * im.w + x0 + w) * 4);
  return { w: w, h: h, px: px };
}

/* each new pixel the average of the old ones it covers (smooth going down,
   bilinear-like going up) */
function resize(im, W, H) {
  if (W === im.w && H === im.h) return im;
  var px = Buffer.alloc(W * H * 4), sx = im.w / W, sy = im.h / H;
  for (var y = 0; y < H; y++) {
    var y0 = y * sy, y1 = Math.max(y0 + 1e-6, (y + 1) * sy);
    for (var x = 0; x < W; x++) {
      var x0 = x * sx, x1 = Math.max(x0 + 1e-6, (x + 1) * sx), acc = [0, 0, 0, 0], tot = 0;
      for (var yy = Math.floor(y0); yy < Math.min(im.h, Math.ceil(y1)); yy++) {
        var wy = Math.min(y1, yy + 1) - Math.max(y0, yy); if (wy <= 0) continue;
        for (var xx = Math.floor(x0); xx < Math.min(im.w, Math.ceil(x1)); xx++) {
          var wx = Math.min(x1, xx + 1) - Math.max(x0, xx); if (wx <= 0) continue;
          var wgt = wx * wy, o = (yy * im.w + xx) * 4;
          for (var k = 0; k < 4; k++) acc[k] += im.px[o + k] * wgt;
          tot += wgt;
        }
      }
      var d = (y * W + x) * 4;
      for (var k2 = 0; k2 < 4; k2++) px[d + k2] = Math.round(acc[k2] / (tot || 1));
    }
  }
  return { w: W, h: H, px: px };
}

module.exports = { read: read, writeRGB: writeRGB, crop: crop, resize: resize };
