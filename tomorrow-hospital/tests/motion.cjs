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
// An earlier script may be supplied to measure its projection count.
const src=process.argv[2]||"dist/game.js";
const baseline=!!process.argv[2];
eval(fs.readFileSync(src,"utf8").replace("!B.Engine.isSupported()", "true")+"\n"+`
speed=0;
for(let i=0;i<2200;i++)tick(.05);
frame();
let images=0;
brush.putImageData=()=>images++;
for(let i=0;i<60;i++){tick(.04);frame()}
console.log({images,patients:g.p.length,actors:cast.size});
if(!baseline){
  assert(images>0 && images<1000);
  const idle=human("319e8b",5);
  idle.pose(false,false,true,1);
  const sampleTime=g.t;
  g.t+=.04;
  idle.pose(false,false,true,.04);
  assert.equal(idle.raster.lastSample,sampleTime);
  g.t-=1;
  idle.pose(false,false,true,.04);
  assert.equal(idle.raster.lastSample,g.t);
  g.t+=.04;
  idle.pose(true,false,false,.04);
  assert.equal(idle.raster.lastSample,g.t);
}
const rig=human('ef9545',0);

function hand(model,side){
  const skeleton=model.raster.mesh.skeleton;
  skeleton.computeAbsoluteMatrices(true);
  const wrist=skeleton.bones.find(b=>b.name==='wrist'+side);
  const local=V.TransformCoordinates(new V(0,-.055,.01),wrist.getAbsoluteTransform());
  return V.TransformCoordinates(local,model.computeWorldMatrix(true));
}
function soleHeight(model){
  const {mesh,v}=model.raster;
  const mats=mesh.skeleton.getTransformMatrices(mesh);
  let lowest=Infinity;
  for(let i=0;i<v.positions.length/3;i++){
    const k=v.matricesIndices[i*4];
    if(k!==6&&k!==12)continue;
    const j=k*16;
    const y=mats[j+1]*v.positions[i*3]+mats[j+5]*v.positions[i*3+1]+mats[j+9]*v.positions[i*3+2]+mats[j+13];
    lowest=Math.min(lowest,y*model.scaling.y);
  }
  return lowest;
}
let railError=0,groundError=0;
for(let n=0;n<120;n++){
  g.t=n*.035;
  rig.pose(true,false,false,2);
  groundError=Math.max(groundError,Math.abs(soleHeight(rig)));
  rig.position.y=.46;
  rig.pose(true,false,false,2,false,0,0,1);
  for(let sign of [-1,1]){
    const h=hand(rig,sign);
    const expectedX=baseline ? .46 : .406,expectedY=baseline?1.44:1.2685;
    railError=Math.max(railError,Math.hypot(h.x-sign*expectedX,h.y-.05-expectedY));
  }
}
console.log({groundError,railError});
if(!baseline){
  assert(groundError<.002);
  assert(railError<.055);
  for(let i=0;i<3;i++){
    const visitor={slot:i,task:0,duration:5,x:centers[i],z:-2.44,rot:Math.PI};
    for(const phase of [.2,.735]){
      visitor.task=5*phase;
      equipment(i,visitor);rig.position.set(visitor.x,.36,visitor.z);
      attend(rig,visitor,1);
      g.p=[visitor];animateStaff(1);
      const h=phase>.5?hand(rig,-1):hand(staff[i],1);
      const tray=trays[i][0];
      assert(Math.abs(h.x-tray.position.x)<.21);
      assert(Math.abs(h.z-tray.position.z)<.16);
      assert(Math.abs(h.y-tray.position.y-.07)<.075);
      assert(trays[i].every(m=>!m.isDisposed() && m.dynamic));
    }
    equipment(i,null);
    assert(Math.abs(trays[i][0].position.z+3.947)<1e-6);
  }
  console.log("120 gait samples, both palms and three desk transfers passed");
}
`);
process.exit(0);
