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
const scenario=`
frame();
const base=portableBackup();
assert(base);
assert.equal(readBackup(base),JSON.stringify(g));
assert(!readBackup(base.slice(0,-1)));
assert(!readBackup(base.replace('"version":1','"version":2')));
assert(!readBackup(base.replace('"done":0','"done":75')));
assert(!readBackup(' '.repeat(backupLimit+1)));
for(const partial of [{career:-1},{turnover:{1:'bad'}},{visits:{0:[]}}, {p:[{...g.p[0],paid:'bad'}]},
  {seq:1e90},{rooms:[0,1,2,4]}, {records:[{gain:0,expense:0,day:1,done:0,lost:0,grant:"bad"}]}]){
  const state={...g,...partial};
  const file=JSON.stringify({format:'tomorrow-med',version:1,hospital:state,check:checksum(JSON.stringify(state))});
  assert(!readBackup(file));
}
showVault();confirmSlot(2,false);vault.close();vault.onclose();
draft={left:0,w:5,h:5,type:4,door:2};planner.open=true;require("./seed-v11.cjs")({g,draft,available,pay,quote,west,planner,save,focusWing,centers});
draft={left:5,w:5,h:5,type:10,door:2};planner.open=true;require("./seed-v11.cjs")({g,draft,available,pay,quote,west,planner,save,focusWing,centers});
recruit(0,1);
openPanel("确认挑战",2);signProject(2,2);
for(let i=0;i<6000;i++)tick(.05);
frame();
const westFile=portableBackup();
assert(westFile);
const westRaw=JSON.stringify(g);
assert(g.project && g.project.arrived);
const manual=data.get(slotKey(2));
const savedCount=g.p.length;
globalThis.navigator.onLine=false;
showVault();previewBackup(base);assert(approval);listSlots();applySlot();
assert.equal(JSON.stringify(g),westRaw);
previewBackup(base);data.set(slotKey(0),manual);applySlot();
assert.equal(JSON.stringify(g),westRaw);
assert.equal(data.get(slotKey(0)),manual);
for(let j=0;j<4;j++){
  showVault();previewBackup(base);applySlot();vault.onclose();
  assert.equal(speed,0);assert.equal(data.get(key),readBackup(base));
  assert.equal(data.get(slotKey(0)),westRaw);
  assert.equal(tags.length,7);assert.equal(Object.keys(motors).length,0);
  assert.equal(cast.size,5+g.p.length);
  showVault();
  if(j%2)confirmSlot(0,true);else previewBackup(westFile);
  applySlot();vault.onclose();
  assert.equal(g.p.length,savedCount);
  assert.equal(data.get(key),westRaw);
  assert.equal(JSON.stringify(g),westRaw);
  assert.equal(cast.size,7+savedCount);
  assert.equal(tags.length,9);assert(motors[4].bed && motors[5].probe);
  assert.equal(data.get(slotKey(2)),manual);
}
showVault();
const undoBefore=readLocal(slotKey(0));
confirmSlot(3,false);
confirmSlot(3,true);
assert(!approval);
assert.equal(readLocal(slotKey(0)),undoBefore);
vault.close();vault.onclose();
assert.equal(reloads,0);
const total=g.done;
for(let i=0;i<2400;i++)tick(.05);
assert(g.done>total);assert(save());
speed=0;frame();
const paintScene=renderHospital;
let renders=0;
renderHospital=()=>{renders++;paintScene()};
for(let i=0;i<240;i++)frame();
assert.equal(renders,0);
zoom(.82);frame();frame();assert.equal(renders,1);
observeRoom(4);frame();frame();assert.equal(renders,2);
release();frame();assert.equal(renders,3);
if(!soft) {
  const isReady=sc.isReady.bind(sc);
  sc.isReady=()=>false;
  speed=1;frame();assert.equal(readyCheck,0);
  speed=0;frame();assert(readyCheck>0, 'paused during shader compilation');
  assert.equal(previousFrameActive,false);
  const beforeReady=renders;
  sc.isReady=()=>true;
  readyCheck=1;frame();frame();
  assert.equal(renders,beforeReady+1);
  sc.isReady=isReady;
}
document.hidden=true;
const frozen=g.t;
speed=4;frame();frame();assert.equal(g.t,frozen);
document.hidden=false;speed=0;
console.log(soft?"canvas":"NullEngine","portable roundtrip, malformed files, live rollback, challenge, scene teardown, offline resume passed");
`;
check(scenario);
data.clear();
eval(fs.readFileSync("dist/game.js","utf8")
  .replace("!B.Engine.isSupported()", "false")
  .replace("new B.Engine(c, true)", "new B.NullEngine()")
  .replace("else eng.runRenderLoop(frame)", "else frame()") + "\n" + scenario);
process.exit(0);
