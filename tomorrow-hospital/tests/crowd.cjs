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
// To compare an earlier version, supply a path to the old game.js.
// Use the same seedless arrival stream, warm-up and two full days in each run.
const source = process.argv[2] || "dist/game.js";
const baseline = !!process.argv[2];
run(source, `
let doorContacts = 0, contacts = 0, clips = 0, samples = 0, peak = 0;
const sat = new Set(), called = new Set(), served = new Set();
const firstSeen = new Map();
for (let step = 0; step < 9600; step++) {
  tick(.05);
  const occupied = new Set(), standing = new Set();
  for (let i = 0; i < g.p.length; i++) {
    const p = g.p[i];
    assert(Number.isFinite(p.x) && Number.isFinite(p.z));
    if (!firstSeen.has(p.id)) firstSeen.set(p.id, g.t);
    assert(g.t - firstSeen.get(p.id) < 380, "stalled visitor");
    if (p.sitting) {
      sat.add(p.id);
      if (!baseline) {
        const a = seats[p.seat];
        assert(Math.hypot(p.x - a.x, p.z - a.z + .1) < .031, "off-seat pose");
        assert(!p.walk && !p.called);
      }
    }
    if (sat.has(p.id) && p.called) called.add(p.id);
    if (called.has(p.id) && p.task > 0) served.add(p.id);
    if (p.seat != null) {
      assert(!occupied.has(p.seat));
      occupied.add(p.seat);
    }
    if (p.place != null) {
      const spot = p.slot + "/" + p.place;
      assert(!standing.has(spot));
      standing.add(spot);
    }
    for (let j = 0; j < i; j++) {
      const a = g.p[j], d = (p.x - a.x)**2 + (p.z - a.z)**2;
      samples++;
      if (d < .4**2) {
        contacts++;
        if (p.slot >= 0 && a.slot === p.slot && Math.max(a.z,p.z)<-.25) doorContacts++;
      }
      if (d < .2**2) clips++;
    }
  }
  peak = Math.max(peak, g.p.length);
}
console.log({samples, contacts, doorContacts, clips, done:g.done, lost:g.lost, peak,
  sat:sat.size, called:called.size, served:served.size});
if (!baseline) {
  assert(contacts < 25 && !clips && !doorContacts);
  assert(peak === 22 && g.done >= 50 && served.size >= 40);
  assert.equal(new Set(seats.map((_, n) => seatName(n))).size, 35);
  assert(g.p.some(p => p.seat >= 27));
  openPanel("候诊调度");
  const frozen = panel.innerHTML;
  panel.onpointerdown();
  const current = g.p.find(p => p.sitting);
  const oldWait = current.wait;
  current.wait += 1000;
  prev = -1000;
  frame();
  assert.equal(panel.innerHTML, frozen, "panel changed during finger contact");
  panel.onpointercancel();
  assert(!panelHold);
  current.wait = oldWait;
  assert(panel.innerHTML.includes("最长等待") && panel.innerHTML.includes("排班"));
  const nextSeat = g.p.find(p => p.sitting);
  assert(panel.innerHTML.includes(seatName(nextSeat.seat)));
  assert(panel.innerHTML.includes(patientLabel(nextSeat.id)));
  assert.equal(new Set(g.p.map(p=>patientLabel(p.id))).size,g.p.length);
  follow(nextSeat.id);
  frame();
  assert(pin.textContent.includes("就座候诊"));
  assert(save());
}
`);
if (!baseline) run(source, `
assert(g.p.some(p => p.seat >= 27));
assert(g.p.some(p => p.sitting));
const original = g.p.map(p => p.id);
g.arrival = g.t + 600;
for (let n = 0; n < 9000 && g.p.length; n++) tick(.05);
assert.equal(g.p.length, 0, "post-reload queue failed to drain");
console.log("restored and discharged", original.length);
for (let w=4; w<=8; w++) for (let door=1; door<=w-2; door++) {
  centers[4] = -10 - w/2;
  g.wing[4] = {left:0, w, h:4, door, type:0};
  const spots = queuePlaces(4);
  assert.equal(new Set(spots).size, 4);
  for (const x of spots) assert(Math.abs(x-doorX(4))>.68 && Math.abs(x-centers[4])<w/2-.32);
}
delete g.wing[4];
draft = {left:0, w:4, h:4, door:2, type:8};
g.money += 20000;
planner.open = true;
require("./seed-v11.cjs")({g,draft,available,pay,quote,west,planner,save,focusWing,centers});
for (let i=0; i<14; i++) {
  add();
  const p = g.p.at(-1);
  p.plan = [-1,8,-2];
  p.stage = 1;
  next(p);
}
let westSat = false;
for (let i=0; i<6000 && g.p.length; i++) {
  tick(i%2 ? .034 : .016);
  for (const p of g.p) {
    if (p.sitting) {
      assert(p.seat >= 12 && p.seat < 27);
      westSat = true;
    }
  }
}
assert(westSat && !g.p.length && g.visits[4]===14, "west wing blocked");
console.log("west wing and variable time steps passed");
`);
process.exit(0);
