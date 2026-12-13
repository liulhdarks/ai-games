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
check(`
speed=0;
const model=human("ef9545",23);
for(const type of [4,6,7,8,9,10,11]){
  draft={left:0,w:5,h:5,type,door:2};planner.open=true;require("./seed-v11.cjs")({g,draft,available,pay,quote,west,planner,save,focusWing,centers});
  const i=4, mot=motors[i], z=-1.2-5;
  const p={task:0,slot:i,x:doorX(i),z:-1.77,rot:Math.PI,duration:times[type]};
  const camera=[tx,tz,scale,az];
  observeRoom(i);
  assert.equal(watching.i,i);
  const startScale=scale;
  zoom(.82);
  assert(scale<startScale);
  zoom(1/.82);
  assert(Math.abs(scale-startScale)<1e-6);
  const distances=[];
  for(const fraction of [0,.12,.25,.34,.5,.65,.75,.93,1]){
    p.task=p.duration*fraction;
    equipment(i,p.task?p:null);
    model.position.set(p.x,.36,p.z);
    attend(model,p,.2);
    distances.push(model.position.z);
    if(type===10 && fraction===.25){
      const render=drawSorted;
      let order;
      drawSorted=(ctx,list)=>{order=list;render(ctx,list)};
      paint();
      drawSorted=render;
      const body=order.findIndex(part=>part.actor===model);
      const tool=order.findIndex(part=>part.col===mint && Math.abs(part.h-.21*c.width/W)<.001 && Math.abs(part.w-.08*c.width/W)<.001);
      assert(body>=0 && tool>body,"probe hidden by patient's sprite");
    }
    avatarImage(model,45);
    assert(model.raster.screen.every(Number.isFinite));
    assert(Object.values(mot).every(m=>[m.position.x,m.position.y,m.position.z].every(Number.isFinite)&&m.material));
    if(fraction>=.25&&fraction<=.75){
      assert(Math.abs(model.position.x-centers[i]+1.06)<1e-5);
      if(type===4)assert(Math.abs(model.position.z-mot.bed.position.z)<1e-5);
      if(type===6)assert(Math.abs(mot.light.position.z-model.position.z)<.1);
      if(type===9||type===11)assert(Math.cos(model.rotation.y)<-.9);
      if(type===10)assert(Math.abs(mot.probe.position.z-model.position.z)<.36);
    }
    if(fraction===.5){
      if(type===4)assert(Math.abs(mot.bed.position.z-z-1.68)<1e-5);
      if(type===8)assert(mot.cursor.position.x>centers[i]-1.06);
      if(type===9)assert(mot.focus.position.z>z+1.85);
      if(type===11)assert.equal(mot.rightLamp.material.name,"ffe47d");
    }
  }
  if(type===7)assert(distances[2]-distances[4]>1.3);
  equipment(i,null);
  assert.equal(mot.status.material.name,blue);
  stopWatching();
  assert.deepEqual([tx,tz,scale,az],camera);
  assert.equal(mode,"房间");
  undoWest(i);
  assert(!motors[i]&&Object.values(mot).every(m=>m.isDisposed()));
}
// Transfer a patient partway through treatment to a different staffing rate.
g.p=[];g.arrival=999;
add();
const p=g.p[0];
p.stage=1;next(p);p.path=[];p.x=centers[0];p.z=-2.44;
for(let i=0;i<Math.round(times[0]*.36/.05);i++)tick(.05);
const at=progressOf(0,p);
assert(at>.3 && at<.4);
recruit(0,1);
assert.equal(progressOf(0,p),at);
tick(.05);
assert(progressOf(0,p)>at && Math.abs(progressOf(0,p)-at-.05/treatmentDuration(0))<1e-8);
shift(0,0,2);
const priorPhase=progressOf(0,p);
tick(.05);
assert(progressOf(0,p)>priorPhase && Math.abs(progressOf(0,p)-priorPhase-.05/treatmentDuration(0))<1e-8);
assert(save());
console.log("63 device/pose samples, teardown, inspection and shift continuity passed");
`);
check(`
assert(progressOf(0,g.p[0])>.3);
assert(g.p[0].duration>0);
`);
data.clear();
eval(fs.readFileSync("dist/game.js","utf8")
  .replace("!B.Engine.isSupported()", "false")
  .replace("new B.Engine(c, true)", "new B.NullEngine()")
  .replace("else eng.runRenderLoop(frame)", "else frame()") + `
speed=0;
for (let type of [4,6,7,8,9,10,11]){
  draft={left:0,w:5,h:5,type,door:2};planner.open=true;require("./seed-v11.cjs")({g,draft,available,pay,quote,west,planner,save,focusWing,centers});
  const parts=Object.values(motors[4]);
  equipment(4,{task:1,duration:2});
  sc.render();
  if(type===4){
    const shell=meshes[4].find(m=>m.material.name==="polymer_"+white);
    const xyz=shell.getVerticesData("position");
    let profile=0;
    for(let j=0;j<xyz.length;j+=3){
      const radius=Math.hypot(xyz[j]-centers[4]+1.06,xyz[j+1]-1.63);
      const z=Math.abs(xyz[j+2]+4.8);
      if(Math.abs(radius-.65)<.0001 && Math.abs(z-.32)<.0001) profile++;
    }
    assert(profile>=96,"missing inner gantry wall");
  }
  assert(parts.every(m=>!m.isDisposed() && !m.isWorldMatrixFrozen));
  undoWest(4);
  assert(parts.every(m=>m.isDisposed()));
}
console.log("NullEngine moving parts and cleanup passed");
`);
process.exit(0);
