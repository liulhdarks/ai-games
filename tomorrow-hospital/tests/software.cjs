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
frame();assert(calls>100)
let fixed=paint.fixed;frame();assert(fixed===paint.fixed)
zoom(.85);frame();assert(fixed!==paint.fixed)
follow(g.p[0].id);frame();assert(tracking!==null);release()
let count=0
for(let i=0;i<950;i++){tick(.05);if(i%25===0){frame();count++}}
for(let m of cast)for(let b of items.filter(o=>o.parent===m))assert(Number.isFinite(b.m.position.y))
const poses=[
[false,false,false,1,false,0],
[true,false,false,.33,false,0],
[false,true,false,.4,false,0],
[false,false,true,.5,true,0],
[false,false,true,.22,false,0,.55],
[false,false,false,1,false,.5],
[false,false,false,1,false,1]]
const rigs=[staff[0],receptionists[0],...Array.from({length:6},(_,i)=>human(i%2?'ef9545':'5bc5ce',i))]
poses.push([true,false,false,.5,false,0,0,1],[false,true,false,.55,false,0,0,0,1])
for(const model of rigs){
 const {mesh,v}=model.raster,edges=new Map(),total=v.positions.length/3
 assert(total>1500)
 for(let i=0;i<total;i++){
  const w=v.matricesWeights.slice(i*4,i*4+4)
  assert(w.every(n=>n>=0&&n<=1))
  assert(Math.abs(w.reduce((a,b)=>a+b)-1)<1e-6)
 }
 assert(v.matricesIndices.every(i=>Number.isInteger(i)&&i>=0&&i<16))
 for(let i=0;i<v.indices.length;i+=3)for(let j=0;j<3;j++){
  const a=v.indices[i+j],b=v.indices[i+(j+1)%3];assert(a!==b&&a>=0&&a<total)
  const key=Math.min(a,b)*total+Math.max(a,b)
  let edge=edges.get(key)||{a,b,count:0,sum:0}
  edge.count++;edge.sum+=a<b?1:-1;edges.set(key,edge)
 }
 assert([...edges.values()].every(e=>e.count===2&&e.sum===0),'open edge or reversed winding')
 for(const pose of poses){
   model.pose(...pose)
   for(let angle=0;angle<4;angle++){
    model.rotation.y=az+Math.PI*angle/2
    avatarImage(model,54)
    const {image,screen}=model.raster
    assert(screen.every(Number.isFinite))
    let filled=0
    for(let k=3;k<image.data.length;k+=4)if(image.data[k])filled++
    assert(filled>1000)
    for(let {a,b} of edges.values()){
      assert(Math.hypot(screen[a*6]-screen[b*6],screen[a*6+1]-screen[b*6+1])<35,'stretched triangle')
    }
   }
 }
}
console.log('closed manifold sections, weights and '+(rigs.length*poses.length*4)+' projected character poses passed')

assert(save());assert(save());g.money+=10;assert(save())
localStorage.setItem(key,"invalid")
assert(recover().money===g.money-10)
console.log('software projection, zoom, follow and corrupt primary recovery passed',count)
`);
process.exit(0);
