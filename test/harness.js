const fs = require('fs');
/* Relative to this file, so the suite travels with the repo instead of
   depending on where the project happens to sit on one machine. */
const DIR = require('path').join(__dirname, '..', 'js') + require('path').sep;
/* paints: how many times the game's own canvas was set up for a picture
   (render() and resize() each begin with setTransform) */
/* ops: every method or property the game's canvas was asked for — a rough
   measure of how much drawing a picture took */
const calls={paints:0,ops:0};
function fakeCtx(id){ const g={addColorStop(){}};
  const t={canvas:{width:960,height:540},createLinearGradient:()=>g,createRadialGradient:()=>g,
           measureText:()=>({width:24}),setTransform(){ if(id==='game') calls.paints++; }};
  const NOOP=()=>{};
  return new Proxy(t,{get:(o,k)=>{ if(id==='game') calls.ops++; return (k in o)?o[k]:NOOP; },set:(o,k,v)=>{o[k]=v;return true;}}); }
const byId={};
function el(id){ const e={id,style:{},_cls:new Set(),_l:{},children:[]};
  e.classList={add:c=>e._cls.add(c),remove:c=>e._cls.delete(c),contains:c=>e._cls.has(c),
    toggle:(c,on)=>{const v=on===undefined?!e._cls.has(c):!!on;v?e._cls.add(c):e._cls.delete(c);return v;}};
  e.addEventListener=(t,f)=>{(e._l[t]=e._l[t]||[]).push(f);};
  e.fire=(t,ev)=>(e._l[t]||[]).forEach(f=>f(ev||{preventDefault(){}}));
  e.getContext=()=>fakeCtx(id); e.getBoundingClientRect=()=>({left:0,top:0,width:960,height:540});
  e.setAttribute=()=>{}; e.getAttribute=()=>null; e.appendChild=c=>c;
  e.querySelector=()=>el(''); e.querySelectorAll=()=>[]; e.closest=()=>null;
  byId[id]=e; return e; }
['game','stage','hud','btn-menu','title-best','new-best','over-score','over-detail',
 't-sfx','t-sfx2','t-music','t-music2','screen-title','screen-help','screen-pause','screen-over'].forEach(el);
global.document={getElementById:id=>byId[id]||el(id),createElement:()=>el(''),addEventListener(){},querySelectorAll:()=>[]};
let seq=0; const raf=new Map();
global.window={innerWidth:960,innerHeight:540,devicePixelRatio:1,addEventListener(){},removeEventListener(){},
  requestAnimationFrame:f=>{const i=++seq;raf.set(i,f);return i;},cancelAnimationFrame:i=>raf.delete(i)};
global.requestAnimationFrame=window.requestAnimationFrame;
global.cancelAnimationFrame=window.cancelAnimationFrame;
global.navigator={maxTouchPoints:0};
global.localStorage={getItem:()=>null,setItem(){}};
global.Sfx=new Proxy({},{get:()=>()=>{}});
let seed=20260928;
global.Math.random=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff;};
eval(fs.readFileSync(DIR+'biomes.js','utf8')); global.BIOMES=BIOMES; global.BIOME_LEN=BIOME_LEN;
eval(fs.readFileSync(DIR+'skins.js','utf8'));
global.SKINS=SKINS; global.SKIN_BY_ID=SKIN_BY_ID;
global.skinById=skinById; global.coinsFor=coinsFor; global.FIRST_CATCH=FIRST_CATCH; global.dailyStarPay=dailyStarPay;
global.perkAt=perkAt; global.LEVELS=LEVELS; global.lvCost=lvCost; global.lvOf=lvOf; global.LV_MAX=LV_MAX; global.LV_BASE=LV_BASE;   // every creature grows (1.3.14)
global.ALT_SKINS=ALT_SKINS;   // the skins' prices (test/levels.js, the shop's ladder)
eval(fs.readFileSync(DIR+'courses.js','utf8'));
global.COURSES=COURSES; global.parseCourse=parseCourse;
global.courseById=courseById; global.courseStars=courseStars; global.TUTORIAL=TUTORIAL;
global.dailyKey=dailyKey; global.dailyCourse=dailyCourse; global.dailyPrevKey=dailyPrevKey; global.dailyRng=dailyRng;
eval(fs.readFileSync(DIR+'coats.js','utf8'));       // fur, feathers and skin on the pictures (SYSTEMS 268)
global.COATS=COATS;
eval(fs.readFileSync(DIR+'props.js','utf8'));       // the hill's things, drawn (SYSTEMS 263)
eval(fs.readFileSync(DIR+'creatures.js','utf8'));   // the creatures' painters, game.js uses them (SYSTEMS 263)
eval(fs.readFileSync(DIR+'effects.js','utf8'));     // haze, snow, the avalanche, light (SYSTEMS 263)
eval(fs.readFileSync(DIR+'hud.js','utf8'));         // the HUD (SYSTEMS 263)
eval(fs.readFileSync(DIR+'game.js','utf8'));   global.Game=Game;
let T=0;
module.exports={ setSeed:s=>{seed=s;}, byId, calls,
  frames(n){for(let i=0;i<n;i++){T+=1000/60;const b=[...raf.values()];raf.clear();b.forEach(f=>f(T));}},
  /* the same, on a screen that refreshes hz times a second */
  /* one refresh, `ms` after the last: a screen's own uneven clock (perf, hz.js) */
  tick(ms){T+=ms;const b=[...raf.values()];raf.clear();b.forEach(f=>f(T));return T;},
    framesAt(hz,n){for(let i=0;i<n;i++){T+=1000/hz;const b=[...raf.values()];raf.clear();b.forEach(f=>f(T));}} };
