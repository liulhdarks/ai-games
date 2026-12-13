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
  let script=fs.readFileSync('dist/campus.js','utf8')+'\n'+fs.readFileSync('dist/game.js','utf8').replace('!B.Engine.isSupported()',String(soft))
    .replace('new B.Engine(c, true)','new B.NullEngine()')
    .replace('else eng.runRenderLoop(frame)','else frame()');
  eval(script+'\n'+checks);
}
for(const soft of [true,false]){
  data.clear();
  run(soft,`
const {command,select,state,network,advance,render,openLots,average,route}=campus;
assert.equal(state.cash,42000);
assert.equal(state.lots.length,55);
assert(state.lots.every(b=>b.baseRoad&&b.t==="tile"&&network.has(b.n)));
assert.equal(openLots("desk").length,0);
assert(route(372,146)&&route(372,285));
const place=(t,n)=>{command(t);select(n);command("ok")};
command("erase");select(146);
assert.equal(state.cash,42000);
assert.equal(network.size,55);
command("spine");command("ok");
assert.equal(network.size,56);
assert.equal(state.cash,42000);
assert.equal(route(372,156).length,9);
place("desk",349);place("r0",132);
assert.equal(openLots("r0").length,1);
const old=average(false);
place("seat",301);place("bin",181);place("flowers",205);
place("rest",299);assert.equal(openLots("rest").length,1);place("water",253);place("wc",229);place("cafe",325);
assert(average(false)>old);
command("expand");select(132);select(134);
assert.equal(campus.footprint(openLots("r0")[0]).length,10);
command("undo");assert.equal(campus.footprint(openLots("r0")[0]).length,9);
command("doctor");command("nurse");command("run");
let sat=false,ate=false,wc=false;
for(let i=0;i<5200;i++){
  advance(.05);
  if(!(i%500))render(.1);
  for(const p of state.persons)if(p.ready){
    if(p.mode==="sit")sat=true;
    if(p.dest===325)ate=true;
    if(p.dest===229)wc=true;
  }
}
console.log("Lake",state.cash,state.done,state.dirt,average(true),sat,ate,wc);
assert(state.done>10);assert(sat&&ate&&wc);assert(campus.save());
assert(!data.has('tomorrow-1'));
`);
  run(soft,`
    const total=campus.state.done;
    assert(total>10);
    for(let i=0;i<2000;i++)campus.advance(.05);
    assert(campus.state.done>total);
    campus.render(.05);
    assert(campus.save());
  `);
}
for(const lots of [[],[{t:"walk",n:348,a:0,extra:[]}]]){
  data.clear();
  data.set("tomorrow-lake-1",JSON.stringify({lots,cash:42000,t:0,done:0,dirt:0,seq:0,next:0,persons:[]}));
  run(true,`
    assert.equal(campus.state.lots.length,${lots.length||55});
    assert.equal(campus.state.infrastructure,1);
    if(campus.state.lots.length===1)assert.equal(campus.state.lots[0].t,"walk");
    campus.command("erase");campus.select(348);
    assert(campus.save());
  `);
  run(true,`assert(!campus.state.lots.some(b=>b.n===348))`);
}
process.exit(0);
