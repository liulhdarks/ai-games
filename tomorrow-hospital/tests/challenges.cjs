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
const src = "dist/game.js";
for (let k=0;k<3;k++) {
  cache=null;
  run(src,`
    const kind=${k};
    if(kind===2){
      openPanel("确认挑战",kind);
      signProject(kind,2);
      assert(!g.project);
      for(const type of [7,8]){
        draft={left:(type-7)*4,w:4,h:4,type,door:2};
        planner.open=true;require("./seed-v11.cjs")({g,draft,available,pay,quote,west,planner,save,focusWing,centers});
      }
    }
    recruit(0,1);
    openPanel("确认挑战",kind);
    signProject(kind,1);
    assert(!g.project,"outdated offer accepted");
    signProject(kind,2);
    const initial=g.project;
    assert.equal(initial.kind,kind);
    signProject((kind+1)%3,2);
    assert.equal(initial,g.project);
    assert.equal(challengeDay(),0);
    while(!g.day) tick(.05);
    assert.equal(initial.done+initial.lost+initial.arrived,0);
    assert(initial.counts.every(v=>v===0));
    while(g.day<2) tick(.05);
    assert.equal(challengeDay(),2);
    assert(g.project.done>0 && g.project.arrived>0);
    assert(save());
    const bad=JSON.parse(cache);
    bad.project.counts.pop();
    assert(!decode(JSON.stringify(bad)));
  `);
  run(src,`
    const kind=${k};
    assert.equal(g.project.kind,kind);
    assert.equal(challengeDay(),2);
    while(g.day<4)tick(.05);
    assert(!g.project && g.lastProject.won);
    const award=prize(g.lastProject);
    assert.equal(g.records[0].payout,award);
    assert.equal(g.reward,award);
    assert.equal(g.money,28000+g.earned-g.spent);
    assert.equal(g.wins[kind],1);
    assert.equal(offer(kind).level,2);
    console.log(challenges[kind][0],objectives(g.lastProject),award);
    if(kind===2)assert(g.lastProject.counts[7]>=12 && g.lastProject.counts[8]>=12);
    assert(save());
  `);
  run(src,`
    const kind=${k};
    assert(g.lastProject.won);
    const reward=g.reward;
    assert.equal(finishProject(4),0);
    assert.equal(g.reward,reward);
    openPanel("确认挑战",kind);signProject(kind,6);
    assert.equal(g.project.level,2);
    assert.equal(g.project.done,0);
  `);
}
cache=null;
run(src,`
  openPanel("确认挑战",0);
  signProject(0,2);
  while(g.day!==4)tick(.05);
  assert(!g.lastProject.won && !g.project);
  assert.equal(g.records[0].payout,0);
  assert.equal(g.reward,0);
  assert.equal(g.wins[0],0);
  console.log("No support",objectives(g.lastProject));
  const elite=offer(0);
  elite.level=3;elite.done=148;elite.lost=3;g.project=elite;
  assert.equal(finishProject(elite.start+2),0,"missed diversion cap");
  g.project={...elite,lost:2};
  assert.equal(finishProject(elite.start+2),12000,"inclusive boundary");
`);
process.exit(0);
