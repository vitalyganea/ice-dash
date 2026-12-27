// Capacitor 8.5.2's SystemBars reads the WebView's major version with
// Integer.valueOf, and a WebView named "Developer Build" (a rooted Galaxy A70 on
// Android 8.1, Crashlytics 22 Dec 2026) throws NumberFormatException at start.
// Until a Capacitor release parses it safely, read only the leading digits and
// fall back to 0, as Capacitor does when there is no WebView package at all.
// Run by `npm install` (postinstall) and `npm run android:sync`; safe to run twice.
var fs = require('fs');
var path = require('path');

var file = path.join(__dirname, '..', 'node_modules', '@capacitor', 'android', 'capacitor',
  'src', 'main', 'java', 'com', 'getcapacitor', 'plugin', 'SystemBars.java');
var from = 'return Integer.valueOf(versionSegments[0]);';
var to = 'try { return Integer.valueOf(versionSegments[0].replaceAll("\\\\D.*$", "")); } catch (NumberFormatException e) { return 0; }';

if (!fs.existsSync(file)) { console.log('patch-capacitor: no SystemBars.java, nothing to do'); process.exit(0); }
var src = fs.readFileSync(file, 'utf8');
if (src.indexOf(to) >= 0) { console.log('patch-capacitor: SystemBars already patched'); process.exit(0); }
if (src.indexOf(from) < 0) {
  console.error('patch-capacitor: SystemBars changed upstream; check getWebViewMajorVersion by hand');
  process.exit(1);
}
fs.writeFileSync(file, src.replace(from, to));
console.log('patch-capacitor: SystemBars.getWebViewMajorVersion patched');
