const fs = require("node:fs"),
  assert = require("node:assert/strict"),
  BABYLON = require(process.cwd() + "/dist/babylon.js");
let calls = 0;
const brush = new Proxy(
  {
    createImageData(w, h) {
      return { data: new Uint8ClampedArray(w * h * 4) };
    },
    createLinearGradient() {
      return { addColorStop() {} };
    },
  },
  { get: (t, p) => t[p] ?? (() => calls++) },
);
const el = () => ({
  style: {},
  append() {},
  remove() {},
  getContext() {
    return brush;
  },
  lastChild: {},
  matches: () => false,
  showModal() {
    this.open = true;
  },
  close() {
    this.open = false;
  },
  children: [],
});
const document = { body: el(), createElement: el, getElementById: el, addEventListener() {} },
  data = new Map(),
  localStorage = {
    getItem(k) {
      return data.get(k);
    },
    setItem(k, v) {
      data.set(k, v);
    },
  },
  innerWidth = 360,
  innerHeight = 740,
  devicePixelRatio = 1;
function check(code) {
  eval(fs.readFileSync("dist/game.js", "utf8").replace("!B.Engine.isSupported()", "true") + "\n" + code);
}
let reloads = 0;
globalThis.location = { reload() { reloads++; } };
const session = new Map();
globalThis.sessionStorage = {
  setItem(k,v) { session.set(k,v); },
  getItem(k) { return session.get(k); },
  removeItem(k) { session.delete(k); },
};
Object.defineProperty(globalThis,"navigator",{value:{onLine:true},configurable:true});
const legacy = {
  t: 101, money: 26800, done: 0, earned: 0, spent: 1200, count: 1, lost: 0, seq: 1,
  rooms: [0, 1, 2, -1], levels: [2, 1, 1, 0],
  p: [{id: 0, x: 1, z: 4.5, plan: [-1, 0, 2, -2], stage: 0, slot: -1,
    wait: 0, task: 1, order: 1, path: []}],
};
data.set("tomorrow-1", JSON.stringify(legacy));
check(`
assert.equal(g.t, 101);
assert.equal(team(0).length, 1);
assert.equal(g.p[0].task, 1);
assert(save());
const valid = data.get(key);
for (const bad of [{...g,base:{}}, {...g,today:99}, {...g,wing:{4:{}}},
    {...g,p:[{...g.p[0],path:[[3,null]]}]}, {...g,p:[{...g.p[0],slot:3}]},
    {...g,roster:{0:[{type:3,shift:0}]}}]) {
  assert.equal(decode(JSON.stringify(bad)), null);
}
speed=4;
showVault();
assert.equal(speed,0);
confirmSlot(1,false);
assert.equal(data.get(slotKey(1)),valid);
vault.close();vault.onclose();
assert.equal(speed,4);
for(let i=0;i<450;i++)tick(.05);
assert(save());
const later=data.get(key);
assert.notEqual(later,valid);
assert.equal(data.get(slotKey(1)),valid);
showVault();
confirmSlot(1,false);
assert(approval);
listSlots();applySlot();
assert.equal(data.get(slotKey(1)),valid);
confirmSlot(2,false);
confirmSlot(3,false);
assert.equal(data.get(slotKey(2)),later);
assert.equal(data.get(slotKey(3)),later);
confirmSlot(2,false);
data.set(slotKey(2),valid);
applySlot();
assert.equal(data.get(slotKey(2)),valid);
data.set(slotKey(3),"bad");
confirmSlot(3,true);
assert(!approval);
globalThis.navigator.onLine=false;
confirmSlot(1,true);
assert(approval);
listSlots();applySlot();
assert.equal(reloads,0);
assert.equal(data.get(key),later);
assert(!data.has(slotKey(0)));
const normalWrite=localStorage.setItem;
for(const fail of [slotKey(0),key]){
  data.set(slotKey(0),valid);
  localStorage.setItem=(k,v)=>{ if(k===fail) throw Error("quota"); normalWrite(k,v); };
  confirmSlot(1,true);applySlot();
  assert.equal(data.get(key),later);
  assert.equal(data.get(slotKey(0)),valid);
  assert.equal(reloads,0);
}
localStorage.setItem=normalWrite;
confirmSlot(1,true);applySlot();
assert.equal(reloads,0);assert.equal(g.t,101);assert.equal(speed,0);assert(!vault.open);
assert.equal(data.get(slotKey(0)),later);
assert(save()); // A pagehide after restoring must retain the loaded state.
assert.equal(data.get(key),valid);
`);
check(`
assert.equal(g.t,101);
assert(!loadedManually);
const later=data.get(slotKey(0));
showVault();confirmSlot(0,true);applySlot();
assert.equal(reloads,0);assert.equal(speed,0);assert(g.t>120);
assert.equal(data.get(key),later);
assert.equal(decode(data.get(slotKey(0))).t,101);
`);
check(`
assert(g.t>120);
data.set(key,data.get(slotKey(1)));
assert.equal(save(),false);
assert.equal(speed,0);
assert(conflict);
showVault();
confirmSlot(2,false);applySlot();
assert(decode(data.get(slotKey(2))).t>120);
assert.equal(decode(data.get(key)).t,101);
assert(vault.innerHTML.includes("载入最新进度"));
const offered=data.get(key);
data.set(key,data.get(slotKey(2)));
loadLatest();assert(conflict);assert(vault.innerHTML.includes("再次保存"));
data.set(key,offered);loadLatest();assert(conflict);
loadLatest();
assert.equal(reloads,0);assert.equal(g.t,101);assert(!conflict);globalThis.navigator.onLine=true;
data.set(key+"-backup",data.get(key));
data.set(key,'{"rooms":[0]}');
`);
check(`
assert(usedBackup);
assert.equal(g.t,101);
assert(save());
assert.equal(decode(data.get(key+"-backup")).t,101);
assert.equal(readLocal(key+"-unreadable"),'{"rooms":[0]}');
console.log("legacy, manual slots, rollback, stale writes, quota and backup passed");

c.setPointerCapture=()=>{};
const point=(pointerId,x,y)=>({pointerId,x,y});
const home=point(1,180,370);
const a=point(1,60,390),b=point(2,200,390),d=point(2,250,410);
openPanel("运营");
c.onpointerdown(a);c.onpointerup(home);
assert.equal(mode,"运营");
c.onpointerdown(a);c.onpointerdown(b);
const anchor=floorPick(pair()).pickedPoint;
c.onpointermove(d);
const current=floorPick(pair()).pickedPoint;
assert(Math.hypot(anchor.x-current.x,anchor.z-current.z)<1e-8);
assert(scale<1);
const camera=()=>[tx,tz,az,scale],before=camera();
c.onpointerdown(point(3,150,100));
c.onpointermove(point(3,200,210));
c.onpointerup(point(3,200,210));
c.onpointerup(d);c.onpointermove(home);c.onpointerup(home);
assert.deepEqual(camera(),before);
assert.equal(mode,"运营");
for(const cancel of [c.onpointercancel,c.onlostpointercapture,onresize]){
  c.onpointerdown(home);cancel(home);c.onpointerup(home);
  assert(!pts.size && !start && mode==="运营");
}
c.onpointerdown(a);c.onpointerdown({...a,pointerId:2});c.onpointermove(b);
assert.deepEqual(camera(),before);
clearGesture();
c.onpointerdown(a);c.onpointermove(home);c.onpointerup(home);
assert.notDeepEqual(camera(),before);
assert.equal(mode,"运营");
console.log("anchored pinch, 3-finger guard, release distance, cancel, capture loss and resize passed");
const originalTags=tags;
const boxes=[el(),el()];
arrangeLabels([{el:boxes[0],x:142,y:310},{el:boxes[1],x:153,y:304}]);
assert.equal(parseInt(boxes[0].style.top)-parseInt(boxes[1].style.top),32);
tags=boxes.map((el,i)=>{
  el.getBoundingClientRect=()=>({x:130,y:300-i*32,width:54,height:24});
  return {el};
});
assert.equal(tagAt({x:146,y:291}),boxes[1]);
assert.equal(tagAt({x:146,y:300}),boxes[0]);
tags=originalTags;
let rendered=0;
brush.putImageData=()=>rendered++;
speed=0;
frame();const painted=rendered;
assert(painted>0);
frame();frame();assert.equal(rendered,painted);
az+=.5;view();frame();assert(rendered>painted);
const turned=rendered;
tick(.05);frame();assert(rendered>turned);
// Writing an unchanged canvas dimension still clears the browser bitmap.
let resets=0;
for(const field of ['width','height']){
  let value=c[field];
  Object.defineProperty(c,field,{get(){return value},set(v){value=v;resets++}});
}
resize();frame();assert.equal(resets,0);
console.log("paused compatible renderer cache and camera/pose invalidation passed");
`);
process.exit(0);
