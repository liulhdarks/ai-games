const fs = require("fs"),
  assert = require("assert"),
  BABYLON = require(process.cwd() + "/dist/babylon.js");
let cache = null;
const el = () => ({
  style: {},
  append() {},
  remove() {},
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
  localStorage = {
    getItem() {
      return cache;
    },
    setItem(k, v) {
      cache = v;
    },
  },
  innerWidth = 390,
  innerHeight = 844,
  devicePixelRatio = 1;
function run(src, steps) {
  eval(
    fs
      .readFileSync(src, "utf8")
      .replace("!B.Engine.isSupported()", "false")
      .replace("new B.Engine(c, true)", "new B.NullEngine()")
      .replace("else eng.runRenderLoop(frame)", "else frame()") +
      "\n" +
      steps,
  );
}
run(
  "dist/game.js",
  `
function addRoom(type,left){draft={left,w:4,h:4,type,door:2};planner.open=true;require("./seed-v11.cjs")({g,draft,available,pay,quote,west,planner,save,focusWing,centers})}
let balance=g.money
addRoom(8,0);addRoom(11,1);assert(g.money===balance-5300)
decorate(4);pickTool(3);adjust(2,3);assert(layout.length===0);adjust(0,3);applyFit()
assert(g.money===balance-6150&&bonus(g.wing[4])===6)
decorate(4);adjust(0,3);adjust(1,3);assert(costDelta()===0);applyFit()
assert(g.wing[4].furniture[0].x===1&&g.money===balance-6150)
decorate(4);adjust(1,3);removeFit();assert(costDelta()===-850);undoFit();applyFit()
undoWest(4);assert(g.money===balance)
for(let i=0;i<4;i++)addRoom(i+8,i*4)
decorate(4);pickTool(1);adjust(0,3);rotateFit();adjust(0,3);rotateFit();applyFit()
hire(0);frame()
let m=staff[4].getChildMeshes().find(m=>m.skeleton),sk=m.skeleton
assert(sk.bones.length===16&&m.getTotalVertices()>2000)
let initial=Array.from(sk.getTransformMatrices(m));staff[4].pose(true,false,false,.2);sk.prepare(true)
let after=Array.from(sk.getTransformMatrices(m));assert(after.every(Number.isFinite)&&initial.some((a,i)=>a!==after[i]))
for(let n=0;n<145000;n++)tick(.05)
console.log(g.t,g.done,g.money,g.visits)
assert(g.done>950&&g.money===28000+g.earned-g.spent&&[4,5,6,7].every(i=>g.visits[i]>100));assert(save())`,
);
run(
  "dist/game.js",
  `assert(centers[7]===-24&&g.wing[4].furniture[0].flip);for(let i=0;i<300;i++)tick(.05);frame();console.log('save and restore passed')`,
);
cache = null;
run(
  "dist/game.js",
  `
let sat=new Set(),stands=0
for(let n=0;n<4800;n++){
tick(.05)
let reserved=g.p.filter(p=>p.seat!=null)
assert.equal(new Set(reserved.map(p=>p.seat)).size,reserved.length)
for(let p of g.p){if(p.sitting)sat.add(p.id);if(sat.has(p.id)&&p.task>0)stands++}
}
assert(sat.size>0&&stands>0)
assert.equal(g.records.length,1)
let initialCash=g.money;claim(0);claim(0);assert.equal(g.money,initialCash+900)
recruit(0,1);assert.equal(payroll(),2490);shift(0,0,period());assert(power(0)>3)
shift(0,0,3-period());assert.equal(power(0),1);claim(1)
draft={left:0,w:5,h:5,type:4,door:2};planner.open=true;require("./seed-v11.cjs")({g,draft,available,pay,quote,west,planner,save,focusWing,centers});claim(2);decorate(4);pickTool(5);adjust(0,4);applyFit();claim(3)
assert.equal(g.career,4);assert.equal(g.earned-g.spent+28000,g.money)
let z=motors[4].bed.position.z;equipment(4,{task:3});assert(motors[4].bed.position.z<z)
for(let i=0;i<2000;i++){tick(.05);if(i%50===0)frame()}
assert(g.visits[4]>0)
for(let root of cast)for(let mesh of root.getChildMeshes())if(mesh.skeleton)assert(mesh.skeleton.getTransformMatrices(mesh).every(Number.isFinite))
console.log("seat users",sat.size,"career",g.career,"CT visits",g.visits[4])
assert(save())`,
);
run(
  "dist/game.js",
  `assert(g.career===4&&g.roster[0][0].type===1&&g.wing[4].type===4);console.log("roster and campaign saved")`,
);
cache = null;
run(
  "dist/game.js",
  `
arrange(3)
assert.equal(g.today,0);assert.equal(serviceFee(1),260)
let priorMoney=g.money;settle(1)
assert.equal(g.today,3);assert.equal(g.tomorrow,0);assert.equal(serviceFee(1),440)
add();assert(g.p.at(-1).plan.includes(1));arrange(1);settle(2)
assert.equal(g.today,1);assert.equal(g.records[0].expense,2300);assert.equal(serviceFee(0),135)
g.done+=50;settle(3);assert.equal(g.records[0].grant,6000)
assert.equal(g.money,28000+g.earned-g.spent);assert.equal(g.today,0)
arrange(2);settle(4);assert.equal(serviceFee(0),216);settle(5);assert.equal(g.records[0].expense,2550)
console.log("program finance passed")`,
);
process.exit();
