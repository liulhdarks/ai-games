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
function run(soft,checks){
  let script=fs.readFileSync('dist/game.js','utf8').replace('!B.Engine.isSupported()',String(soft))
    .replace('new B.Engine(c, true)','new B.NullEngine()')
    .replace('else eng.runRenderLoop(frame)','else frame()');
  eval(script+'\n'+checks);
}
// Drive projected wall grips at portrait resolution. The plot stays fixed while pulling.
for(const soft of [true,false]){
  data.clear();
  run(soft,`
    speed=0;g.p=[];g.arrival=10000;c.closest=()=>null;
    function pull(r,delta,cancel=false){
      assert(r);
      const e={pointerId:7,clientX:r.x,clientY:r.y,target:c,preventDefault(){}};
      const step=innerWidth/W*delta;
      c.onpointerdown(e);
      assert(drag?.run);
      const end={...e,clientX:e.clientX+step*(r.vertical?Math.cos(az):Math.sin(az)),
        clientY:e.clientY+step*.648*(r.vertical?-Math.sin(az):Math.cos(az))};
      c.onpointermove(end);
      if(cancel)c.onpointercancel(end);else c.onpointerup(end);
    }
    const right=()=>handles.find(r=>r.vertical&&r.out===1);
    const rear=()=>handles.find(r=>!r.vertical&&r.out===-1);
    launchPlan();wallInk=stroke([],[0,1],[5,6]);changeWallTool(1);
    pull(right(),1,true);assert.equal(area(measure()),25);
    pull(right(),1);assert.equal(area(measure()),30);
    changeWallTool(2);pull(rear(),-1);assert.equal(area(measure()),31);
    rewind();assert.equal(area(measure()),30);
    changeWallTool(0);nextBuild();placeDoor(2);nextBuild();chooseKit(4);
    layDevice(proposed(0,0,0),0);layDevice(proposed(3,0,1),1);layDevice(proposed(4,3,2),2);
    const loc=anchors(draft);
    stamp=-1000;construct();assert(!planner.open);
    const money=g.money;refitPlan(4);changeWallTool(1);
    pull(rear(),1);assert.equal(area(draft),30);assert(planNote.includes("设备"),planNote+" | "+JSON.stringify(handles));
    pull(rear(),-1);assert.equal(area(draft),36);
    assert.deepEqual(anchors(draft),loc);assert.equal(changeCost(),540);
    changeWallTool(0);stamp=-1000;construct();assert(!planner.open);
    assert.equal(g.money,money-540);assert.equal(area(planned(4)),36);
    assert(readBackup(portableBackup()));
    for(const name of Object.keys(moulds)){
      const mesh=profile(name).data;
      assert(mesh.positions.length>=300&&mesh.normals.every(Number.isFinite));
      assert.equal(mesh.uvs.length*3,mesh.positions.length*2);
    }
    for(const name of ["steel","oak","weave","stone","glaze","polymer","monitor","sonar","shade"]){
      const pixels=surfaceMap(name).data;
      assert(new Set(pixels).size>4);
    }
    console.log(soft?"Canvas":"NullEngine","projected grips, refit, cancellation, materials and mesh UVs passed");
  `);
}

// Exercise the V14 building tools on the same portable state in both renderers.
for(const soft of [true,false]){
  data.clear();
  run(soft,`
    speed=0;g.p=[];g.arrival=99999;
    c.closest=()=>null;
    function point(x,y){
      const {left,back}=plotFrame();
      const q=V.Project(new V(left-x,.38,back+y),B.Matrix.IdentityReadOnly,
        cam.getViewMatrix().multiply(cam.getProjectionMatrix()),new B.Viewport(0,0,innerWidth,innerHeight));
      return {clientX:q.x,clientY:q.y,pointerId:1,target:c,preventDefault(){}};
    }
    launchPlan();
    wallInk=stroke([],[0,0],[6,6]);brushMode=true;
    for(const x of [.5,1.5])for(const y of [.5,1.5]){
      const e=point(x,y);c.onpointerdown(e);c.onpointerup(e);
    }
    assert.equal(area(measure()),32);
    rewind();assert.equal(area(measure()),33);
    const e=point(1.5,1.5);c.onpointerdown(e);c.onpointerup(e);
    assert.deepEqual(measure().rows,[60,60,63,63,63,63]);
    assert(!coherent({w:5,h:5,rows:[7,7,7,24,24]}));
    nextBuild();placeDoor(2);nextBuild();chooseKit(4);
    freePlace=true;setAngle(19);
    assert(!proposed(0,0,0));
    layDevice(positionAt([3.95,2.1],0),0);
    assert.equal(draft.parts[0].angle,19);
    layDevice(proposed(0,2,1),1);layDevice(proposed(5,5,2),2);
    selectDevice(-7);setAngle(28);layDevice(positionAt([1.15,5.15],-7),-7);
    assert.equal(draft.furniture[0].angle,28);
    assert(validLayout(draft));assert.equal(costOf(draft),prices[4]+16*90+320);
    assert(accessPath(draft).every(([x,y])=>tile(draft,x,y)));
    const invalid=structuredClone(draft);invalid.parts[0].angle=360;assert(!validLayout(invalid));
    const emptyCorner=structuredClone(draft);emptyCorner.parts[2]={x:0,y:0};assert(!validLayout(emptyCorner));
    stamp=-1000;construct();frame();assert(!planner.open);
    const firstEdges=builtEdges.size;
    assert.equal(firstEdges,perimeter(planned(4)).length-1);
    const p={x:doorX(4),z:-1.7,task:1,duration:2,slot:4,rot:Math.PI};
    const m=human('426cb5',32);m.position.set(p.x,.36,p.z);
    equipment(4,p);attend(m,p,.5);
    assert(Math.hypot(m.position.x-motors[4].bed.position.x,m.position.z-motors[4].bed.position.z)<.001);
    m.dispose();
    launchPlan();wallInk=stroke([],[0,0],[4,4]);nextBuild();placeDoor(1);nextBuild();chooseKit(9);
    layDevice(proposed(2,0,0),0);layDevice(proposed(0,0,1),1);layDevice(proposed(0,3,2),2);
    stamp=-1000;construct();
    assert.equal(builtEdges.size,firstEdges+15-4);
    undoWest(5);assert.equal(builtEdges.size,firstEdges);
    collectWaste(4);assert.equal(cleanScore(4),98);
    const balance=g.money;
    g.soil[4]=60;g.soil[0]=35;frame();assert(dirtMeshes.length);
    contractCleaning();inspectWard();assert.equal(cleanScore(4),100);
    assert.equal(cleanScore(0),65);cleanRoom(0);assert.equal(g.money,balance-170);
    assert.equal(g.cleanSpend,170);frame();assert(!dirtMeshes.length);
    assert(save());assert(readBackup(portableBackup()));
    const bad=structuredClone(g);bad.soil[0]=-1;assert(!decode(JSON.stringify(bad)));
    const visitor={id:g.count++,x:-1,z:.1,plan:[-1,4,-2],stage:1,slot:-1,task:0,wait:0,path:[]};
    g.p.push(visitor);next(visitor);
    for(let n=0;n<1600&&g.p.length;n++)tick(.05);
    assert.equal(g.visits[4],1);assert.equal(g.p.length,0);assert(save());
  `);
  run(soft,`
    assert.equal(planned(4).parts[0].angle,19);
    assert.equal(planned(4).furniture[0].angle,28);
    assert.equal(area(planned(4)),32);assert(g.patrol);frame();
    console.log(soft?"Canvas":"NullEngine","L-shape, rotated CT treatment, shared walls, cleaning and reload passed");
  `);
}

const checks=`
speed=0;
g.p=[];g.arrival=10000;
const before=g.money;
launchPlan(false);
assert(planner.open && !wallInk.length && !draft.parts.some(Boolean));
c.closest=()=>null;
const coordBefore=coord;
coord=e=>[e.clientX,e.clientY];
const touch=(x,y,id=1)=>({pointerId:id,clientX:x,clientY:y,target:c,preventDefault(){}});
planner.onpointerdown(touch(0,0));planner.onpointercancel(touch(5,5));
assert(!wallInk.length&&!drag);
planner.onpointerdown(touch(0,0));planner.onpointerdown(touch(1,1,2));planner.onpointerup(touch(5,5));
assert(!wallInk.length&&!drag);
coord=coordBefore;
// Drive the real canvas handlers with screen positions projected by Babylon.
function screenCell(x,y){
  const {left,back}=plotFrame();
  const pt=V.Project(new V(left-x,.38,back+y),B.Matrix.IdentityReadOnly,
    cam.getViewMatrix().multiply(cam.getProjectionMatrix()),new B.Viewport(0,0,innerWidth,innerHeight));
  return touch(pt.x,pt.y);
}
const tapAt=(x,y)=>{c.onpointerdown(screenCell(x,y));c.onpointerup(screenCell(x,y))};
c.onpointerdown(screenCell(0,1));
c.onpointermove(screenCell(5,6));
assert.equal(measure(hoverPlan).w,5);
assert(!wallInk.length&&draftMeshes.length);
c.onpointerup(screenCell(5,6));
assert.deepEqual(measure(),{left:0,w:5,h:5});
nextBuild();tapAt(2.5,4.5);assert.equal(draft.door,2);
nextBuild();chooseKit(4);tapAt(.5,.5);
assert.deepEqual(draft.parts[0],{x:0,y:0});
assert(motors[9].bed&&g.money===before);
planner.close();
assert(!draftMeshes.length&&!motors[9]&&g.money===before&&!g.wing[4]);
launchPlan(false);
wallInk=stroke([], [0,0],[4,3]);nextBuild();assert.equal(phaseBuild,0);
wallInk=stroke([], [5,1],[0,1]);wallInk=stroke(wallInk,[0,1],[0,6]);
wallInk=stroke(wallInk,[0,6],[5,6]);nextBuild();assert.equal(phaseBuild,0);
wallInk=stroke(wallInk,[5,6],[5,1]);nextBuild();
assert.equal(phaseBuild,1);assert.equal(draft.w,5);assert.equal(draft.h,5);
placeDoor(0);nextBuild();assert.equal(phaseBuild,1);
frame();assert(draftMeshes.length&&!motors[9]);
placeDoor(2);nextBuild();chooseKit(4);
assert.equal(draft.type,4);
stamp=-1000;construct();assert.equal(g.money,before);
layDevice(proposed(0,0,0),0);
assert(!proposed(1,0,1));assert(!proposed(2,4,2));
frame();assert(motors[9].bed);
layDevice(proposed(0,3,1),1);layDevice(proposed(2,0,2),2);
assert(!validLayout(draft));stamp=-1000;construct();assert.equal(g.money,before);
rewind();rewind();
layDevice(proposed(3,0,1),1);layDevice(proposed(2,0,2),2);
selectDevice(-1);layDevice(proposed(4,3,-1),-1);
assert(validLayout(draft));
assert.equal(changeCost(),8130);
stamp=performance.now();construct();assert.equal(g.money,before);
stamp=-1000;
const orig=localStorage.setItem;
localStorage.setItem=()=>{throw Error('quota')};
construct();assert.equal(g.money,before);assert.equal(g.rooms.length,4);
localStorage.setItem=orig;
stamp=-1000;construct();assert.equal(g.money,before-8130);
assert.equal(doorX(4),-12.5);assert.equal(g.wing[4].parts[0].x,0);
assert(!planner.open);planner.onclose();
assert.equal(g.wing[4].furniture.length,1);
assert(readBackup(portableBackup()));
const priorPlan=structuredClone(g);
for(const patch of [{parts:[null,null,null]},{door:0},{furniture:[{kind:1,x:0,y:0}]},
  {parts:[{x:0,y:0},{x:0,y:3},{x:2,y:0}]},{parts:[{x:0,y:0},{x:3,y:0},{x:3,y:0}]}]){
  const forged=structuredClone(g);Object.assign(forged.wing[4],patch);
  assert.equal(decode(JSON.stringify(forged)),null);
}
refitPlan(4);assert.equal(changeCost(),0);
pick=3;removeDevice();assert.equal(changeCost(),-120);
layDevice(proposed(3,2,2),2);stamp=-1000;construct();planner.onclose();
assert.equal(before-g.money,8010);
assert.equal(g.wing[4].parts[2].x,3);
undoWest(4);assert.equal(g.money,before);
assert(!motors[4]);
for(const type of [0,1,2,3,4,5,6,7,8,9,10,11]){
  const hall=type<4;
  const i=hall?3:4;
  launchPlan(hall);
  wallInk=stroke([],[4,4],[0,0]);nextBuild();placeDoor(1);nextBuild();chooseKit(type);
  layDevice(proposed(2,0,0),0);layDevice(proposed(0,0,1),1);
  layDevice(proposed(0,3,2),2);
  assert(validLayout(draft,hall),'failed minimum room '+type);
  assert(accessPath(draft).length>=2);
  const cost=costOf(draft);
  stamp=-1000;construct();assert(!planner.open);planner.onclose();
  assert.equal(g.money,before-cost);assert.equal(g.rooms[i],type);
  assert.equal(planned(i).type,type);assert.equal(doorX(i),cellX(draft,1));
  frame();assert.equal(queuePlaces(i).length,4);
  assert(readBackup(portableBackup()));
  if(type===4||type===10||type===7||type===8){
    const m=human('426cb5',32),loc=anchors(draft),p={x:doorX(i),z:-1.7,task:1,duration:2,slot:i,rot:Math.PI};
    m.position.set(p.x,.36,p.z);equipment(i,p);attend(m,p,.5);
    assert(Math.abs(m.position.x-loc.x)<.001);
    if(type===4)assert(Math.abs(m.position.z-motors[i].bed.position.z)<.001);
    if(type===10)assert(Math.abs(m.position.z-motors[i].probe.position.z)<.36);
    m.dispose();
  }
  if(type===3){
    const snapshot=structuredClone(g);
    swapHospital(priorPlan);assert(!g.annex&&g.wing[4].type===4);
    swapHospital(snapshot);assert(g.annex&&!g.wing[4]);
  }
  if(type<11){
    if(hall)undo();else undoWest(i);
    assert.equal(before,g.money);assert(!motors[i]);assert.equal(g.rooms[i],-1);
  }
}
const p={id:g.count++,x:-1,z:.1,plan:[-1,11,-2],stage:1,slot:-1,task:0,wait:0,path:[]};
g.p.push(p);next(p);
for(let j=0;j<450&&!p.indoor;j++)tick(.05);
assert(p.indoor);assert.equal(p.slot,4);assert(save());assert(readBackup(portableBackup()));
refitPlan(4);assert(!planner.open);
console.log(soft?'Canvas':'NullEngine','12 plans, 4 lobby refunds, preview, placement, blocked route, restore and quota passed');
`;
for(const soft of [true,false]){
  data.clear();
  run(soft,checks);
  run(soft,`
    const visitor=g.p[0],d=planned(4);
    assert(visitor.indoor&&d.type===11);
    const first=g.visits[4]||0;
    for(let n=0;n<1500 && g.p.length;n++){
      tick(.05);
      if(visitor.z < -1.21){
        const x=Math.floor(landX(d)-visitor.x),y=Math.floor(visitor.z+1.2+d.h);
        assert(!fixtures(d).some(a=>inside(a,x,y)), 'route intersects a fixture');
      }
    }
    assert(!g.p.length && g.visits[4]===first+1);
    console.log('Resumed and discharged visitor through configured door');
  `);
}
// A fresh 30-day campus uses the production editor, not the legacy seeder.
data.clear();
run(false,`
for(const type of [8,9,10,11]){
  launchPlan();
  const n=(type-8)*4;
  wallInk=stroke([],[n-origin,2],[n-origin+4,6]);nextBuild();
  placeDoor(type%2?1:2);nextBuild();chooseKit(type);
  layDevice(proposed(0,0,0),0);
  layDevice(proposed(2,0,1),1);
  layDevice(proposed(3,2,2),2);
  stamp=-1000;construct();assert(!planner.open);
  planner.onclose();
}
recruit(0,0);
const peopleSeen=new Map();
for(let i=0;i<145000;i++){
  tick(.05);
  if(i%20===0){
    for(const p of g.p){
      if(!peopleSeen.has(p.id))peopleSeen.set(p.id,g.t);
      assert(g.t-peopleSeen.get(p.id)<400,'stalled patient '+p.id);
    }
  }
  if(i%4800===0)assert(readBackup(portableBackup()),'invalid day-end snapshot');
}
assert(g.done>950&&g.money===28000+g.earned-g.spent&&[4,5,6,7].every(i=>g.visits[i]>100));
assert(save());
console.log('30 days of player-placed equipment',g.done,g.money,[4,5,6,7].map(i=>g.visits[i]));
`);
run(false,`
assert(g.day===30 && g.wing[7].door===1);
const done=g.done;
for(let i=0;i<800;i++)tick(.05);
assert(g.done>done);
`);

// Demand dispatch, role gating, continuity and return from both facilities.
for(const soft of [true,false]){
  data.clear();
  run(soft,`
    g.p=[];g.arrival=10000;speed=0;
    for(const m of g.crew)m.food=m.wc=0;
    const lead=g.crew[0],balance=g.money,wages=payroll();
    lead.food=101;
    rounds(.05);
    assert.equal(lead.to,-2);
    assert(!doctorOnDuty(0));
    hireMobile(1);
    assert.equal(payroll(),wages+390);
    add();
    const guest=g.p[0];
    Object.assign(guest,{x:centers[0],z:-2.44,slot:0,stage:1,order:++g.seq});
    for(let n=0;n<170;n++)tick(.05);
    assert(present(g.crew[3],0));
    assert.equal(guest.task,0);
    assert.equal(power(0),0);
    hireMobile(0);
    g.crew[4].wc=0;
    assert.equal(payroll(),wages+1110);
    assert.equal(g.money,balance-2700);
    let servedByRelief=false;
    for(let n=0;n<280;n++){
      tick(.05);
      if(guest.slot===0&&guest.task>0&&!present(lead,0)){
        assert(present(g.crew[4],0));servedByRelief=true;
      }
    }
    assert(servedByRelief);
    assert(lead.food<15);
    assert(portableState(JSON.stringify(g)));
    const bad=JSON.parse(JSON.stringify(g));bad.crew[4].path=[[999,0]];
    assert(!decode(JSON.stringify(bad)));
    animateStaff(.5);
    follow(-104);track();assert.equal(tx,g.crew[4].x);release();
    g.p=[];
    for(let n=0;n<200;n++)rounds(.05);
    assert(present(lead,0));
    lead.wc=101;rounds(.05);
    assert.equal(lead.to,-3);
    for(let n=0;n<620;n++)rounds(.05);
    assert(present(lead,0)&&lead.wc<20);
    const temp=g.crew[4];
    for(const slot of [1,2]){
      g.p=[{slot,task:0}];
      for(let n=0;n<150;n++)rounds(.05);
      assert(present(temp,slot));
    }
    console.log("Staff relief, routing and breaks passed",soft);
  `);
}
process.exit(0);
