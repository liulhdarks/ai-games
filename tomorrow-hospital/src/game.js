const campusEnabled=typeof createCampus==="function"&&readLocal("tomorrow-map")!=="pine";
let campus;
const $ = (id) => document.getElementById(id),
  B = BABYLON,
  V = B.Vector3,
  c = $("c"),
  soft = globalThis.location?.search?.includes("render=compat") || !B.Engine.isSupported(),
  eng = soft ? new B.NullEngine() : new B.Engine(c, true),
  sc = new B.Scene(eng),
  cam = new B.FreeCamera("cam", new V(15, 22, 30), sc);
sc.clearColor = B.Color4.FromHexString("#badccfff");
cam.mode = 1;
cam.minZ = 0.1;
let az = 0.51,
  scale = 1,
  tx = 0,
  tz = 0,
  W,
  H;
let sceneDirty = true, readyCheck = 0, previousFrameActive = false;
function invalidateScene(){sceneDirty=true}
eng.onContextRestoredObservable?.add(invalidateScene);
eng.onResizeObservable?.add(invalidateScene);
c.addEventListener?.("contextrestored",invalidateScene);
globalThis.addEventListener?.("pageshow",invalidateScene);
globalThis.addEventListener?.("focus",invalidateScene);
function view() {
  sceneDirty = true;
  W = Math.max(25, (20 * innerWidth) / innerHeight) * scale;
  H = (W * innerHeight) / innerWidth;
  cam.orthoLeft = -W / 2;
  cam.orthoRight = W / 2;
  cam.orthoTop = H / 2;
  cam.orthoBottom = -H / 2;
  cam.position.set(tx + 40 * Math.sin(az), 34, tz + 40 * Math.cos(az));
  cam.setTarget(new V(tx, 0.6, tz));
  cam.getProjectionMatrix(true);
  cam.getViewMatrix(true);
}
function resize() {
  if (soft) {
    if (c.width !== innerWidth) c.width = innerWidth;
    if (c.height !== innerHeight) c.height = innerHeight;
    view();
    return;
  }
  eng.setHardwareScalingLevel(1 / Math.min(devicePixelRatio, 1.6));
  eng.resize();
  view();
}
onresize = () => { clearGesture(); resize(); };
resize();
let light = new B.HemisphericLight("sky", new V(0.25, 1, 0.1), sc);
light.intensity = 0.93;
light.groundColor = new B.Color3(0.62, 0.66, 0.74);
let sun = new B.DirectionalLight("sun", new V(0.45, -1, 0.6), sc);
sun.intensity = 0.48;
const mats = {},
  white = "edf5f7",
  wood = "dda671",
  ink = "30506a",
  mint = "1ca99d",
  blue = "519bdc",
  pink = "f19283",
  glass = "80ccda",
  dark = "243d52";
let batch = [],
  items = [],
  revision = 0;
// One continuous housing with chamfered rims. The same profile drives the
// orthographic canvas fallback. Each pair is radius, distance along the bore.
const gantryProfile = [[.71,-.38],[1.01,-.38],[1.08,-.31],[1.08,.31],
  [1.01,.38],[.71,.38],[.65,.32],[.65,-.32],[.71,-.38]];
// Shared offline texture recipes. All UVs are generated with the mesh.
const finishes=new Map(),surfaceMaps=new Map(),profiles=new Map();
function surfaceMap(kind){
  if(surfaceMaps.has(kind))return surfaceMaps.get(kind);
  const n=128,data=new Uint8Array(n*n*4);
  let seed=92197;
  const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x/n,v=y/n,grain=noise()-.5;
    let value=239+grain*9,r=1,g=1,b=1;
    if(kind==="oak"){
      const wave=2*Math.sin(u*6.28)+1.4*Math.cos(u*12.56+y*.15);
      value=221+13*Math.sin(y*.62+wave)+8*Math.sin(y*1.72+wave*2)+grain*25;
      if(y%32===0)value-=23;
      g=.97;b=.91;
    }else if(kind==="weave"){
      value=224+grain*24+14*Math.sin(x*1.57)*Math.cos(y*1.57)+8*Math.sin((x+y)*.38);
    }else if(kind==="steel"){
      value=201+grain*17+29*Math.sin(v*6.28)+14*Math.cos(v*18.85)+7*Math.sin(y*7);
      r=.94;g=.98;
    }else if(kind==="stone"){
      value=242+grain*13-(noise()<.032?48:0);
      if(x<2||y<2)value=200;
      if(x===2||y===2)value=255;
    }else if(kind==="glaze"){
      value=193+32*v+15*Math.sin(6.28*(u+.3*v));
      if((x+y*.52)%112<19)value+=28;
      r=.86;g=.97;b=1.1;
    }else if(kind==="polymer"){
      value=233+grain*9+14*Math.cos(u*6.28)*Math.sin(v*3.14);
    }else if(kind==="monitor"||kind==="sonar"){
      value=1;r=13;g=35;b=52;
      if(x%12===0||y%12===0){g=58;b=71}
      if(kind==="sonar"){
        const radius=Math.hypot(x-64,y-10);
        if(Math.abs(x-64)<(y-8)*.62&&radius<105){
          r=g=b=43+noise()*95+38*Math.sin(radius*.24+Math.sin(x*.2));
          if(Math.hypot(x-61,y-72)<19)r=g=b=26+noise()*29;
        }
      }else{
        const t=x%43;
        const ecg=53+Math.sin(.29*x)*3-31*Math.exp(-((t-21)**2)/3)+15*Math.exp(-((t-24)**2)/4);
        if(Math.abs(y-ecg)<2.5){r=92;g=248;b=175}
        if(Math.abs(y-88-6*Math.sin(x*.15))<2){r=64;g=192;b=255}
        if(y>8&&y<16&&x>8&&x<75&&x%22<16){r=110;g=210;b=232}
      }
    }
    if(kind==="shade"){r=.09;g=.21;b=.29}
    const i=(y*n+x)*4;
    data[i]=Math.min(255,value*r);data[i+1]=Math.min(255,value*g);data[i+2]=Math.min(255,value*b);data[i+3]=kind==="shade"?Math.round(78*Math.max(0,1-(2*u-1)**2-(2*v-1)**2)**1.5):255;
  }
  const map={data};
  if(soft&&typeof ImageData!=="undefined"){
    map.canvas=document.createElement("canvas");map.canvas.width=map.canvas.height=n;
    map.canvas.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(data.buffer),n,n),0,0);
  }else if(!soft&&!(eng instanceof B.NullEngine)){
    map.texture=B.RawTexture.CreateRGBATexture(data,n,n,sc,true,false,B.Texture.TRILINEAR_SAMPLINGMODE);
    map.texture.anisotropicFilteringLevel=4;
  }
  surfaceMaps.set(kind,map);return map;
}
function finish(m,kind){
  m.finish=kind;
  if(soft)return m;
  const key=kind+"_"+m.material.name;
  if(!finishes.has(key)){
    const a=new B.StandardMaterial(key,sc),map=surfaceMap(kind);
    a.diffuseColor=m.material.diffuseColor.clone();
    const spec=({steel:.64,polymer:.23,oak:.14,weave:.045,glaze:.52,stone:.12})[kind]??.08;
    a.specularColor=new B.Color3(spec,spec,spec);
    a.specularPower=kind==="steel"?54:kind==="weave"?8:28;
    if(map.texture)a.diffuseTexture=map.texture;
    if(kind==="shade"){
      if(map.texture)map.texture.hasAlpha=true;
      a.useAlphaFromDiffuseTexture=true;a.transparencyMode=B.Material.MATERIAL_ALPHABLEND;
      a.disableLighting=true;a.emissiveColor=new B.Color3(.045,.095,.14);
    }
    if(kind==="monitor"||kind==="sonar"){
      a.disableLighting=true;a.diffuseColor=a.specularColor=B.Color3.Black();a.emissiveColor=map.texture?B.Color3.White():new B.Color3(.04,.17,.23);a.emissiveTexture=map.texture||null;a.diffuseTexture=null;
    }
    a.backFaceCulling=false;a.freeze();finishes.set(key,a);
  }
  m.material=finishes.get(key);return m;
}
// Continuous superelliptic cross sections. Height, width, depth, setback.
const moulds={
  casing:[[-.5,.84,.83,0],[-.46,.96,.96,0],[-.37,1,1,0],[.34,1,1,0],[.45,.966,.955,0],[.5,.85,.83,0]],
  cushion:[[-.5,.75,.77,0],[-.38,.94,.94,0],[-.12,1,1,0],[.24,.98,.96,0],[.43,.86,.84,0],[.5,.57,.58,0]],
  chair:[[-.5,.76,.7,.12],[-.38,.91,.85,.12],[-.12,.93,.96,.045],[.15,1,.92,-.03],[.38,.97,.8,-.10],[.49,.8,.61,-.14],[.5,.61,.42,-.15]],
  console:[[-.5,.76,.68,0],[-.42,.81,.71,0],[-.17,.85,.76,0],[.1,.96,.94,.012],[.31,1,1,0],[.43,.96,.89,-.04],[.5,.81,.79,-.06]],
  tray:[[-.5,.89,.89,0],[-.28,.98,.98,0],[.12,1,1,0],[.38,.982,.976,0],[.5,.93,.92,0]],
  pedestal:[[-.5,.86,.83,0],[-.43,1,1,0],[-.32,.83,.81,0],[-.24,.49,.51,0],[.23,.38,.45,-.08],[.44,.68,.76,0],[.5,.75,.8,0]]
};
function profile(name){
  if(profiles.has(name))return profiles.get(name);
  const count=24,rows=moulds[name],rings=[],positions=[],indices=[],uvs=[],normals=[];
  const exponent=name==="pedestal" ? .69:name==="cushion"||name==="chair" ? .46:.25;
  const power=x=>Math.sign(x)*Math.pow(Math.abs(x),exponent);
  for(const [y,w,d,z] of rows){
    const ring=[];
    for(let i=0;i<count;i++){
      const a=i*2*Math.PI/count,x=.5*w*power(Math.cos(a)),v=z+.5*d*power(Math.sin(a));
      ring.push([x,y,v]);positions.push(x,y,v);uvs.push(x+.5,.5+v+y*.32);
    }
    rings.push(ring);
  }
  for(let j=1;j<rows.length;j++)for(let i=0;i<count;i++){
    const a=(j-1)*count+i,b=(j-1)*count+(i+1)%count;
    indices.push(a,b,a+count,b,b+count,a+count);
  }
  const top=(rows.length-1)*count;
  for(let i=1;i<count-1;i++)indices.push(0,i+1,i,top,top+i,top+i+1);
  B.VertexData.ComputeNormals(positions,indices,normals);
  const data=new B.VertexData();
  Object.assign(data,{positions,indices,normals,uvs});
  const result={rings,data};profiles.set(name,result);return result;
}
function sculpt(name,kind,x,y,z,w,h,d,col){
  return finish(shape(4,x,y,z,w,h,d,col,null,name),kind);
}
function surface(kind,...args){return finish(box(...args),kind)}
function contact(x,z,w,d){
  const m=surface("shade",x+.035,.389,z+.04,w,.004,d,"173142");
  m.isPickable=false;
}
function monitor(x,y,z,w,h,kind="monitor"){
  sculpt("casing","steel",x,y,z,w,h,.105,"254056").screenPart=true;
  for(const side of [-1,1])surface(kind,x,y,z+side*.065,w*.88,h*.79,.019,"0d2334");
  orb(x-w*.34,y-h*.45,z+.056,.035,.021,.016,"54efbd");
}


function shape(k, x, y, z, w, h, d, col, parent, mould) {
  let m = soft
    ? {
        position: new V(),
        rotation: new V(),
        scaling: new V(),
        dispose() {
          this.dead = true;
          revision++;
        },
        isDisposed() {
          return this.dead || this.parent?.isDisposed();
        },
      }
    : k === 4 ? new B.Mesh(mould,sc)
    : k === 3
      ? B.MeshBuilder.CreateLathe("gantry", {
          shape: gantryProfile.map(([r,z])=>new V(r,z,0)),
          tessellation: 48, closed: true, sideOrientation: B.Mesh.DOUBLESIDE,
        }, sc)
    : k == 0
      ? B.MeshBuilder.CreateBox("", {}, sc)
      : k == 1
        ? B.MeshBuilder.CreateSphere("", { segments: 5 }, sc)
        : B.MeshBuilder.CreateCylinder("", { tessellation: 12 }, sc);
  if(k===4){
    m.mould=mould;
    if(!soft)profile(mould).data.applyToMesh(m);
  }
  if (!mats[col]) {
    let a = (mats[col] = new B.StandardMaterial(col, sc));
    a.diffuseColor = B.Color3.FromHexString("#" + col);
    a.specularColor = B.Color3.Black();
    a.freeze();
  }
  if (soft) {
    items.push({ m, k, w, h, d, col, parent });
    if (!parent) revision++;
  }
  m.material = mats[col];
  m.position.set(x, y, z);
  if (k === 3) m.rotation.x = Math.PI / 2;
  else m.scaling.set(w, k == 2 ? h / 2 : h, d);
  if (parent) m.parent = parent;
  else batch.push(m);
  return m;
}
const box = (...a) => shape(0, ...a),
  orb = (...a) => shape(1, ...a),
  tube = (...a) => shape(2, ...a);
function merge() {
  sceneDirty = true;
  if (soft) {
    let a = batch;
    batch = [];
    return a;
  }
  let groups = {};
  for (let m of batch) (groups[m.material.name] ??= []).push(m);
  batch = [];
  return Object.values(groups).map((g) => {
    let m = g.length > 1 ? B.Mesh.MergeMeshes(g, true, true) : g[0];
    m.freezeWorldMatrix();
    return m;
  });
}
function plant(x, z, s = 1) {
  tube(x, 0.35 + 0.27 * s, z, 0.56 * s, 0.54 * s, 0.56 * s, "faf1d8");
  for (let i = -1; i < 2; i++)
    orb(
      x + i * 0.17 * s,
      0.35 + 0.83 * s,
      z,
      0.32 * s,
      (i ? 0.82 : 1.18) * s,
      0.38 * s,
      i ? "409d70" : "79bd58",
    ).rotation.z = -i * 0.4;
}
function tree(x, z, s) {
  orb(x + 0.35, 0.018, z + 0.18, 2.15 * s, 0.04, 1.55 * s, "78b48b");
  tube(x, 0.7, z, 0.33, 1.4, 0.33, wood);
  for (let j = -1; j < 2; j++)
    orb(
      x + j * 0.46 * s,
      1.6 * s + (j ? 0 : 0.7),
      z + j * 0.26,
      1.52 * s,
      1.94 * s,
      1.52 * s,
      ["51ac7e", "6ebf72", "95d465"][j + 1],
    );
}
if(!campusEnabled){
box(0, -0.25, 0, 180, 0.45, 180, "a2d490");
for (let i = -16; i <= 16; i++) {
  for (let z of [-11, -15, 15]) tree(i * 2.45, z + Math.cos(i), 0.75 + 0.28 * Math.sin(i * 7 + z));
  if (i % 2) for (let x of [-32, 14]) tree(x, i * 1.4, 0.95);
}
box(0, 0, 10, 110, 0.05, 4.7, "758c9b");
for (let i = -22; i <= 22; i++) if (i) box(i * 2, 0.04, 10, 1, 0.03, 0.095, white);
for (let i = -4; i <= 4; i++) box(0, 0.05, 10, 2.4, 0.02, 0.26, white).position.z += i * 0.5;
for (let z of [7.1, 13]) {
  box(0, 0.03, z, 110, 0.16, 1.7, "d5ded8");
  for (let i = -20; i <= 20; i++) box(i * 2, 0.12, z, 0.025, 0.01, 1.7, "abbdbd");
}
}
const traffic = [];
function vehicle(x, dir, medical, tone) {
  let car = new B.TransformNode("traffic", sc);
  let z = dir > 0 ? 9 : 11;
  car.position.set(x, 0, z);
  let part = (px, y, pz, w, h, d, color) => box(px * dir, y, pz, w, h, d, color, car);
  orb(0, 0.037, 0.08, 3.85, 0.019, 1.78, "566d7d", car);
  part(0, 0.54, 0, 3.26, 0.64, 1.42, tone);
  part(-0.18, 1, 0, 2.19, 0.58, 1.32, ink);
  part(-0.21, 1.32, 0, 2.24, 0.12, 1.38, tone);
  part(-0.04, 1, 0, 0.1, 0.65, 1.37, tone);
  if (medical) {
    part(-0.71, 1, 0, 1.58, 1.12, 1.47, white);
    part(-0.67, 0.65, 0, 1.78, 0.15, 1.49, mint);
    part(-0.78, 1.13, 0, 0.55, 0.16, 1.5, "eb6257");
    part(-0.78, 1.13, 0, 0.16, 0.55, 1.51, "eb6257");
    part(0.35, 1.47, -0.23, 0.31, 0.17, 0.42, blue);
    part(0.35, 1.47, 0.23, 0.31, 0.17, 0.42, pink);
  }
  for (let a of [-1, 1]) {
    part(1.63, 0.64, a * 0.44, 0.065, 0.17, 0.38, "fff1b6");
    part(-1.63, 0.64, a * 0.44, 0.065, 0.17, 0.31, "e25b51");
    for (let j of [-1, 1]) {
      tube(a * 1.02, 0.346, j * 0.68, 0.61, 0.23, 0.61, dark, car).rotation.x = 1.57;
      tube(a * 1.02, 0.348, j * 0.8, 0.31, 0.03, 0.31, "bfced8", car).rotation.x = 1.57;
    }
  }
  traffic.push({ car, x, dir });
}
if(!campusEnabled){
for (let i = 0; i < 6; i++)
  vehicle(
    -34 + i * 14,
    i % 2 ? 1 : -1,
    i % 3 === 0,
    [white, "f3bb54", "397daa", white, "ea8066", "438d8f"][i],
  );
}
function garden() {
  for (let j = 0; j < 14; j++) {
    let x = -11 - j * 1.4; if(x>-16.7)continue;
    box(x, 0.05, 3.93, 1.35, 0.09, 1.21, "dfe4d8");
    for (let sign of [-1, 1]) {
      let z = 3.94 + sign * 1.39;
      if (j % 5 === 1) continue;
      box(x, 0.14, z, 1.36, 0.32, 0.72, "ecdfc6");
      for (let f of [-1, 0, 1]) {
        orb(x + f * 0.42, 0.48, z, 0.72, 0.59, 0.79, j % 2 ? "55a875" : "74b96c");
        orb(x + f * 0.42, 0.75, z + 0.06, 0.23, 0.2, 0.23, f ? "ffbaa8" : "ffeb9c");
      }
    }
  }
  for (let x of [-19.4, -26.4]) {
    for (let y of [2.5, 5.4]) {
      for (let j of [-1, 1]) box(x + j * 0.51, 0.25, y, 0.09, 0.5, 0.59, ink);
      for (let j of [-1, 0, 1]) box(x, 0.51, y + j * 0.19, 1.42, 0.09, 0.16, wood);
      box(x, 0.78, y + (y > 4 ? 0.31 : -0.31), 1.44, 0.38, 0.1, wood);
    }
    box(x, 0.05, 6.09, 1.36, 0.1, 1.31, "dfe4d8");
  }
  for (let x of [-29, -21, -13, -6, 6, 12]) {
    tube(x, 0.22, 7.42, 0.46, 0.32, 0.46, ink);
    tube(x, 1.27, 7.42, 0.13, 2.5, 0.13, ink);
    tube(x, 2.54, 7.42, 0.4, 0.6, 0.4, "fff1b6");
    tube(x, 2.89, 7.42, 0.56, 0.13, 0.56, ink);
  }
  for (let x of [-9, -4, 4, 9]) {
    box(x, 0.22, 6.84, 1.78, 0.4, 0.53, white);
    for (let i = -2; i <= 2; i++)
      orb(x + i * 0.31, 0.59, 6.84, 0.48, 0.58, 0.53, i % 2 ? "60bc76" : "399979");
  }
  for (let i = 0; i < 18; i++) {
    let x = 11.8 + (i % 3) * 1.6,
      z = -7 + Math.floor(i / 3) * 2;
    orb(x, 0.012, z, 1.7, 0.035, 1.2, "8ac484");
    orb(x, 0.34, z, 1.4, 0.76, 1.18, i % 3 ? "70b875" : "90c663");
  }
  for (let i = -8; i <= 8; i++) {
    let x = i * 1.08;
    box(x, 0.38, -7.01, 0.99, 0.36, 0.74, wood);
    orb(x, 0.78, -7.01, 1.26, 1.04, 1.04, i % 3 ? "50a876" : "68bd81");
  }
  for (let j of [-1, 1]) {
    let x = j * 2.39;
    box(x, 1.42, 6.54, 0.82, 1.57, 0.22, "136675");
    cross(x, 1.7, 6.68, white, 0.54);
    for (let t of [0, 1, 2]) box(x, 1.24 - 0.14 * t, 6.68, 0.46 - t * 0.09, 0.053, 0.05, "7bf4d4");
    for (let k = 0; k < 3; k++) {
      let xx = j * (4.25 + 1.76 * k);
      box(xx, 0.78, 6.56, 1.66, 0.77, 0.13, "92d4dc");
      box(xx, 0.77, 6.65, 0.06, 0.75, 0.07, white);
      box(xx, 1.22, 6.55, 1.75, 0.11, 0.27, wood);
    }
  }
}
if(!campusEnabled){
garden();
box(0, 0.11, 0, 19.2, 0.38, 13.2, "99b4bd");
for (let x = -9; x <= 9; x++)
  for (let z = -6; z <= 6; z++) surface("stone",x, 0.305, z, 0.987, 0.055, 0.987, (x + z) % 2 ? "e5edef" : "dfe9ec");
for (let x of [-31, 11]) for (let z of [-5, -1, 3, 6]) tree(x, z, 1.15);
}
function wall(x, z, w, d, col, h = 1.65) {
  surface("stone",x, 0.33 + h / 2, z, w, h, d, white);
  box(x, 0.33 + h * 0.76, z, w + 0.015, h * 0.28, d + 0.015, col);
  surface("steel",x, 0.33 + h, z, w + 0.06, 0.09, d + 0.06, "a8bdc6");
  surface("steel",x, 0.46, z, w + 0.02, 0.22, d + 0.02, "aabdc8");
  if(h>1.4){
    const horizontal=w>d;
    surface("oak",x,.99,z,horizontal?w:.225,.094,horizontal ? .225:d,"d7af87");
    surface("steel",x,.92,z,horizontal?w:.192,.043,horizontal ? .192:d,"879cad");
  }
}
function chair(x, z, col = blue, f = 1) {
  contact(x,z,1.16,1.02);
  for (let i of [-1, 1]) {
    box(x + i * 0.24, 0.55, z, 0.075, 0.39, 0.52, ink);
    sculpt("tray","steel",x + i * 0.35, 0.9, z, 0.074, 0.13, 0.58, ink);
  }
  box(x, 0.68, z, 0.68, 0.09, 0.48, ink);
  // Leave space for the shins and give the short-legged rig a foot rail.
  sculpt("cushion","weave",x, 0.8, z - f*.058, 0.79, 0.2, 0.626, col);
  box(x, 0.596, z+f*.436, .61,.072,.32,ink);
  for(const side of [-1,1])box(x+.233*side,.591,z+f*.294,.055,.071,.21,ink);
  const back=sculpt("chair","weave",x,1.065,z-.33*f,.8,.665,.17,col);
  if(f<0)back.rotation.y=Math.PI;
}
function keyboard(x,z){
  const start=batch.length;
  z-=.55;
  sculpt("tray","polymer",x,1.401,z+.273,.64,.052,.204,"e5ebee");
  for(let j=0;j<3;j++)box(x,1.432,z+.211+j*.06,.55,.008,.032,"728999");
  orb(x-.433,1.41,z+.29,.116,.07,.164,"dce7e9");
  for(const m of batch.slice(start))m.deskTop=true;
}
function desk(x, z, col) {
  contact(x,z,2.92,1.46);
  box(x, 0.8, z + 0.435, 1.95, 0.55, 0.034, col);
  for (let j of [-1, 0, 1]) box(x + 0.68 + j * 0.13, 0.85, z + 0.46, 0.04, 0.52, 0.025, white);
  box(x, 0.53, z + 0.45, 2.04, 0.07, 0.024, ink);
  sculpt("casing","polymer",x,.81,z,2.05,.95,.86,col);
  sculpt("tray","oak",x, 1.31, z, 2.16, 0.11, 0.96, wood);
  box(x-.18, 1.5, z, 0.12, 0.35, 0.12, ink);
  monitor(x-.18,1.78,z,.84,.53);
  keyboard(x,z);
  tube(x - 0.8, 1.48, z, 0.218, 0.27, 0.218, white);
  orb(x - 0.8, 1.62, z, 0.18, 0.033, 0.18, "78482d");
}
function shelf(x, z) {
  sculpt("casing","polymer",x,1.28,z,1.35,1.9,.45,white);
  for(const side of [-1,1])surface("steel",x+side*.63,1.27,z+.238,.044,1.75,.04,"bccdd1");
  for (let j = 0; j < 3; j++) {
    box(x, 1.2 + j * 0.39, z + 0.23, 1.22, 0.33, 0.07, ink);
    for (let i = -2; i <= 2; i++)
      box(
        x + i * 0.22,
        1.18 + j * 0.39,
        z + 0.29,
        0.17,
        0.24,
        0.16,
        [pink, mint, white, blue][(i + j + 2) % 4],
      );
  }
}
function bed(x,z){
  contact(x,z,1.97,3.14);
  for(const side of [-1,1])for(const t of [-1,1]){
    orb(x+side*.49,.455,z+t*.92,.17,.205,.205,"425869");
    tube(x+side*.49,.59,z+t*.92,.085,.22,.085,"b2c2ca");
  }
  sculpt("pedestal","steel",x,.69,z,1.24,.43,2.34,"8da5b3");
  sculpt("tray","polymer",x,.871,z,1.52,.18,2.72,white);
  sculpt("cushion","weave",x,1.012,z,1.44,.264,2.63,"faf8ed");
  sculpt("cushion","weave",x,1.15,z+.34,1.47,.19,1.89,"68bdce");
  sculpt("tray","weave",x,1.237,z-.39,1.33,.045,.19,"c1e5e8");
  sculpt("cushion","weave",x,1.194,z-.87,1.19,.29,.59,"fffaf2");
  for(const s of [-1,1]){
    sculpt("chair","polymer",x,1.005,z+s*1.32,1.49,.78,.125,white);
    sculpt("tray","polymer",x,1.24,z+s*1.393,.67,.10,.027,"6c9eb0");
    for(const t of [-1,1])tube(x+s*.736,1.075,z+t*.61,.052,.38,.052,white);
    sculpt("tray","steel",x+s*.736,1.265,z,.063,.069,1.32,"b5cad4");
  }
}
if(!campusEnabled){
wall(9.5, 0, 0.15, 13, mint, 0.85);
wall(-9.5, 3.97, 0.15, 5, mint, 0.85);
for (let x of [-6, 6]) wall(x, 6.45, 7, 0.14, mint, 0.52);
for (let x of [-7.8, 7.8]) {
  plant(x, 5.55, 1.25);
  plant(x, 1.55);
}
for (let x of [-7.5, -6.55, -5.6, -4.65, -3.7, 3.7, 4.65, 5.6, 6.55, 7.5])
  for (let z of [3.1, 4.8]) chair(x, z, x < 0 ? "489bd0" : "36b7ac", -1);
desk(-1.2, 3.55, mint);
desk(1, 3.55, mint);
for (let x of [-1.94, 1.94]) plant(x, 2.25);
for (let x of [-8.7, 8.7]) {
  box(x, 1.35, 3.7, 1.03, 2.03, 0.89, blue);
  box(x, 1.54, 4.16, 0.84, 1.28, 0.06, ink);
  for (let j = 0; j < 3; j++)
    for (let k = -1; k <= 1; k++)
      tube(x + k * 0.24, 1.14 + j * 0.38, 4.22, 0.18, 0.28, 0.18, [pink, white, mint][k + 1]);
}
merge();
}
const names = ["全科诊室", "检验科", "门诊药房", "住院病房"],
  colors = [blue, "997cce", mint, pink],
  prices = [3500, 4600, 3200, 5800],
  centers = [6.95, 2.32, -2.32, -6.95],
  key = "tomorrow-1";
const fittings = [
  { name: "绿植", cost: 120, icon: "植", effect: "舒适度 +1" },
  { name: "座椅", cost: 220, icon: "椅", effect: "舒适度 +2" },
  { name: "药品柜", cost: 580, icon: "柜", effect: "效率 +4%" },
  { name: "护理车", cost: 850, icon: "车", effect: "效率 +6%" },
  { name: "落地灯", cost: 190, icon: "灯", effect: "舒适度 +2" },
  { name: "饮水机", cost: 360, icon: "水", effect: "舒适度 +3" },
  { name: "分类桶", cost: 320, icon: "洁", effect: "少扣 2 分" },
];
// A plan uses metre cells. Columns increase towards the west, rows towards
// the corridor. The same footprint model drives placement, saves and paths.
function kit(type) {
  const labels = [
    ["问诊桌","检查床","血压仪"],["采样台","分析仪","离心机"],["发药台","药品架","冷藏柜"],
    ["护理床","护士站","输液架"],["CT 扫描机","控制台","影像屏"],["儿科诊桌","安抚熊","身高秤"],
    ["综合牙椅","医生台","器械车"],["训练双杠","康复球","哑铃架"],["心电监护椅","读图台","心电车"],
    ["验光台","医生台","视力表"],["超声检查床","医生台","图像打印机"],["耳鼻喉诊椅","医生台","内镜车"]
  ][type];
  return labels.map((name,k)=>({name,w:k===2?1:2,h:k===2?1:k===1?(type===0?3:type===2?1:2):
    [0,1,2,5].includes(type)?2:3}));
}
function landX(d) { return d.hall ? -4.95 : -10-d.left }
function cellX(d,x) { return landX(d)-x-.5 }
function planned(i) { return i===3 ? g.annex : g.wing[i]?.parts ? g.wing[i] : null }
function fixtures(d) {
  const specs=kit(d.type);
  return d.parts.flatMap((p,k)=>p?[{...p,...specs[k],id:k}]:[])
    .concat((d.furniture||[]).map((p,n)=>({...p,name:fittings[p.kind].name,w:1,h:1,id:3+n})));
}
// A row bitset keeps old rectangular saves implicit and new outlines compact.
function tile(d,x,y){
  return x>=0&&y>=0&&x<d.w&&y<d.h&&(!d.rows||!!(d.rows[y]&(1<<x)));
}
function area(d){
  if(!d.rows)return d.w*d.h;
  return d.rows.reduce((n,b)=>n+b.toString(2).replaceAll("0","").length,0);
}
function doorSlot(d,x){
  return between(x,1,d.w-2)&&[-1,0,1].every(dx=>tile(d,x+dx,d.h-1));
}
function coherent(d){
  if(d.rows===undefined)return true;
  if(!Array.isArray(d.rows)||d.rows.length!==d.h||!d.rows.every(r=>between(r,1,(1<<d.w)-1))||
     !d.rows.some(r=>r&1)||!d.rows.some(r=>r&(1<<(d.w-1)))||area(d)<12)return false;
  const q=[[Math.floor(Math.log2(d.rows[0])),0]],seen=new Set();
  for(const [x,y] of q){
    const key=x+y*d.w;
    if(!tile(d,x,y)||seen.has(key))continue;
    seen.add(key);q.push([x-1,y],[x+1,y],[x,y-1],[x,y+1]);
  }
  return seen.size===area(d);
}
function perimeter(d){
  const edges=[];
  for(let y=0;y<d.h;y++)for(let x=0;x<d.w;x++)if(tile(d,x,y)){
    if(!tile(d,x-1,y))edges.push([x,y,x,y+1]);
    if(!tile(d,x+1,y))edges.push([x+1,y,x+1,y+1]);
    if(!tile(d,x,y-1))edges.push([x,y,x+1,y]);
    if(!tile(d,x,y+1))edges.push([x,y+1,x+1,y+1]);
  }
  return edges;
}
function scanInk(ink,w,h){
  const rows=Array(h).fill(0);
  for(const [x,y,u] of ink)if(x===u)rows[y]^=(1<<x)-1;
  return {w,h,rows};
}
function radians(a){return (a.angle||0)*Math.PI/180}
function axes(a){
  const theta=radians(a),c=Math.cos(theta),s=Math.sin(theta);
  return {x:a.x+a.w/2,y:a.y+a.h/2,c,s,w:a.w/2,h:a.h/2};
}
function inside(a,x,y){
  const b=axes(a),u=x-b.x,v=y-b.y;
  const i=u*b.c+v*b.s,j=v*b.c-u*b.s;
  return i>=-b.w&&i<b.w&&j>=-b.h&&j<b.h;
}
// Separating axes of both oriented rectangles, allowing flush contact.
function intersects(a,b){
  const dx=b.x-a.x,dy=b.y-a.y,c=Math.abs(a.c*b.c+a.s*b.s),s=Math.abs(a.s*b.c-a.c*b.s);
  return Math.abs(dx*a.c+dy*a.s)<a.w+b.w*c+b.h*s-1e-7&&
    Math.abs(dy*a.c-dx*a.s)<a.h+b.h*c+b.w*s-1e-7&&
    Math.abs(dx*b.c+dy*b.s)<b.w+a.w*c+a.h*s-1e-7&&
    Math.abs(dy*b.c-dx*b.s)<b.h+a.h*c+a.w*s-1e-7;
}
function square(x,y,r=.5){return {x,y,c:1,s:0,w:r,h:r}}
function fits(d){
  const used=[square(d.door+.5,d.h-.5)];
  for(const p of fixtures(d)){
    if(!Number.isFinite(p.x)||!Number.isFinite(p.y)||!between(p.angle??0,0,359))return false;
    const a=axes(p),dx=Math.abs(a.c)*a.w+Math.abs(a.s)*a.h,dy=Math.abs(a.s)*a.w+Math.abs(a.c)*a.h;
    if(a.x<dx-1e-7||a.y<dy-1e-7||a.x+dx>d.w+1e-7||a.y+dy>d.h+1e-7||used.some(b=>intersects(a,b)))return false;
    if(d.rows)for(let x=0;x<d.w;x++)for(let y=0;y<d.h;y++)
      if(!tile(d,x,y)&&intersects(a,square(x+.5,y+.5)))return false;
    used.push(a);
  }
  return true;
}
function accessPath(d){
  if(!d.parts[0])return null;
  const pieces=fixtures(d).map(axes),main=pieces[0];
  const queue=[[[d.door,d.h-1]]],seen=new Set([d.door+(d.h-1)*d.w]);
  for(const path of queue){
    const [x,y]=path.at(-1),dx=x+.5-main.x,dy=y+.5-main.y;
    const forward=dy*main.c-dx*main.s-main.h;
    if(forward>=.25&&forward<=1.32&&Math.abs(dx*main.c+dy*main.s)<main.w)return path;
    for(const [u,v] of [[x,y-1],[x-1,y],[x+1,y],[x,y+1]]){
      const id=u+v*d.w;
      if(!tile(d,u,v)||seen.has(id))continue;
      const lane=square((x+u+1)/2,(y+v+1)/2,.27);
      lane.w+=Math.abs(x-u)/2;lane.h+=Math.abs(y-v)/2;
      if(pieces.some(a=>intersects(a,lane)))continue;
      seen.add(id);queue.push([...path,[u,v]]);
    }
  }
  return null;
}

function validLayout(d,hall=false){
  if(!d || typeof hall!=="boolean" || d.hall!==hall || !between(d.type,0,hall?3:11) ||
    !between(d.w,4,hall?4:8)||!between(d.h,4,hall?5:6)||!between(d.left,0,hall?0:20-d.w)||
    !coherent(d)||!doorSlot(d,d.door)||!Array.isArray(d.parts)||d.parts.length!==3||
    !d.parts.every(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y))||
    !Array.isArray(d.furniture)||d.furniture.length>d.w*d.h||
    d.furniture.some(a=>!a||!between(a.kind,0,6)))return false;
  return fits(d)&&!!accessPath(d);
}
function routeInside(d){
  const path=accessPath(d).map(([x,y])=>[cellX(d,x),-1.2-d.h+y+.5]);
  if(fixtures(d).some(p=>p.angle||!Number.isInteger(p.x)||!Number.isInteger(p.y))||d.rows)return path;
  const end=path.at(-1),cx=cellX(d,d.parts[0].x+.5);
  // Never move the standing position into an occupied neighbouring cell.
  if(!fixtures(d).some(a=>inside(a,d.parts[0].x+(end[0]>cx?1:0),d.parts[0].y+kit(d.type)[0].h)))
    path.push([cx,end[1]]);
  return path;
}
function anchors(d){
  const [p,b,cart]=d.parts.map(a=>a||{x:0,y:0});
  const point=(p,half)=>[cellX(d,p.x+half),-1.2-d.h+p.y];
  const [x,z]=point(p,.5),[sx,sz]=point(b,.5),[cx,cz]=point(cart,0);
  return {x,z,sx,sz,cx,cz:cz+.5,back:z-([3,4,6,7,8,9,10,11].includes(d.type) ? .43 : 0)};
}

// Only locally generated snapshots are accepted. Keep legacy fields optional.
const between = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
function decode(raw) {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw);
    if (!v || ![v.t,v.money,v.done,v.earned,v.spent,v.count,v.lost].every(Number.isFinite) ||
        !Array.isArray(v.rooms) || !between(v.rooms.length,4,9) ||
        !Array.isArray(v.levels) || v.levels.length !== v.rooms.length ||
        ![0,1,2].every(i=>v.rooms[i]===i) ||
        !Array.isArray(v.p) || !between(v.today??0,0,3) || !between(v.tomorrow??0,0,3) ||
        !Array.isArray(v.records??[]) || ![v.wing,v.roster,v.visits,v.turnover,v.used,v.base].every(o=>o==null || (typeof o==="object"&&!Array.isArray(o)))) return null;
    if(!validCrew(v))return null;
    if((v.patrol!==undefined&&typeof v.patrol!=="boolean")||
       !between(v.cleanSpend??0,0,1e10)||
       (v.soil!==undefined&&(!v.soil||typeof v.soil!=="object"||Array.isArray(v.soil)||
       Object.entries(v.soil).some(([k,n])=>!/^[0-8]$/.test(k)||+k>=v.rooms.length||!between(n,0,100)))))return null;
    if(v.records?.some(r=>!between(r.hygiene??100,0,100)||!between(r.cleanSpend??0,0,1e10)))return null;
    if (v.base && !["done","earned","spent","lost","wait","number"].every(k=>Number.isFinite(v.base[k]))) return null;
    if (["seq","arrival","day","reward","career","contract"].some(k=>v[k]!=null&&!Number.isFinite(v[k]))) return null;
    if (new Set(v.p.map(p=>p.id)).size !== v.p.length) return null;
    if ((v.project != null && (!validProject(v.project,false) || v.project.start > (v.day||0)+2 || v.project.start+2 <= (v.day||0))) ||
        (v.lastProject != null && !validProject(v.lastProject,true)) ||
        (v.wins != null && (!Array.isArray(v.wins) || v.wins.length !== 3 || v.wins.some(n=>!Number.isSafeInteger(n)||n<0)))) return null;
    if(v.annex!=null && (!validLayout(v.annex,true)||v.rooms[3]!==v.annex.type))return null;
    for(const [i,r] of v.rooms.entries()){
      if(!between(r,-1,i<4?3:11)||!between(v.levels[i],r===-1?0:1,r===-1?0:3)) return null;
      let d=v.wing?.[i], team=v.roster?.[i]??[];
      if(!Array.isArray(team)||team.some(a=>!between(a.type,0,2)||!between(a.shift,0,2))) return null;
      if(i<4||r===-1){ if(d)return null;continue; }
      if(!d||d.type!==r||d.hall||(d.parts!==undefined&&!validLayout(d))||!between(d.w,4,8)||!between(d.h,4,6)||!between(d.left,0,20-d.w)||
         !between(d.door,1,d.w-2)||!Array.isArray(d.furniture??[])||
         !d.parts&&d.furniture?.some(a=>!between(a.kind,0,6)||!between(a.x,0,d.w-1)||!between(a.y,0,d.h-1))) return null;
    }
    if(Object.values(v.wing??{}).some((a,n,all)=>all.slice(n+1).some(b=>overlap(a,b))))return null;
    if(Object.keys(v.wing??{}).some(i=>!between(+i,4,v.rooms.length-1))||
       v.records?.some(a=>(a.payout!=null&&!Number.isFinite(a.payout))||!between(a.program??0,0,3)||![a.day,a.gain,a.expense,a.done,a.lost].every(Number.isFinite))) return null;
    for(const p of v.p){
      if(!between(p.id,0,v.count-1)||!(p.slot===null||between(p.slot,-2,v.rooms.length-1))||![p.id,p.x,p.z,p.wait,p.task].every(Number.isFinite)||!Array.isArray(p.plan)||
        !between(p.stage,0,p.plan.length-1)||p.plan[p.plan.length-1]!==-2||
        p.plan.slice(p.stage).some(r=>r!==-1&&r!==-2&&!v.rooms.includes(r))||
        (p.slot>=0&&p.slot!=null&&v.rooms[p.slot]<0)||
        (p.slot!=null&&(p.slot<0?p.slot:v.rooms[p.slot])!==p.plan[p.stage])||
        (p.seat!=null&&!between(p.seat,0,34))||
        (p.place!=null&&!between(p.place,0,3))||
        (p.indoor!=null&&(!Array.isArray(p.indoor)||p.indoor.length!==2||!p.indoor.every(Number.isFinite)||
          !(p.slot===3?v.annex:v.wing?.[p.slot]?.parts)))||
        (p.duration!=null&&(!Number.isFinite(p.duration)||p.duration<=0))||
        [p.routeX,p.routeZ,p.rise].some(n=>n!=null&&!Number.isFinite(n))||
        !Array.isArray(p.path)||p.path.some(point=>!Array.isArray(point)||point.length!==2||!point.every(Number.isFinite))) return null;
    }
    return v;
  }catch{return null}
}
function readLocal(k) {
  try{return localStorage.getItem(k)}catch{return null}
}
let expectedPrimary=readLocal(key),conflict=false;
const usedBackup=!decode(expectedPrimary)&&!!decode(readLocal(key+'-backup'));
function recover(){
  return decode(readLocal(key)) || decode(readLocal(key+'-backup'));
}
let g = (!campusEnabled&&recover()) || {
  money: 28000,
  t: 0,
  done: 0,
  earned: 0,
  spent: 0,
  rooms: [0, 1, 2, -1],
  levels: [1, 1, 1, 0],
  p: [],
  count: 0,
  lost: 0,
};
function defaults(g) {
  g.crew ??= centers.slice(0,3).map((x,k)=>clinician(k,0,x-.15,-4.43));
  g.soil ??= {};g.cleanSpend ??= 0;g.patrol ??= false;
  g.wing ??= {};
  g.visits ??= {};
  g.turnover ??= {};
  g.roster ??= {};
  g.reward ??= 0;
  g.records ??= [];
  g.contract ??= 0;
  g.career ??= 0;
  g.base ??= { done: g.done, earned: g.earned, spent: g.spent, lost: g.lost, wait: 0, number: 0 };
  g.today ??= 0;
  g.tomorrow ??= 0;
  g.wins ??= [0, 0, 0];
  return g;
}
defaults(g);
const pauseKey = key + "-pause-on-load";
let loadedManually = false;
try {
  loadedManually = globalThis.sessionStorage?.getItem(pauseKey) === "1";
  globalThis.sessionStorage?.removeItem(pauseKey);
} catch {}
let meshes = [],
  nodes = [],
  staff = [],
  tags = [],
  selected = -1,
  mode = "",
  speed = loadedManually ? 0 : 1,
  previous = 1,
  last = 0,
  timer;
names.push("CT 影像科", "儿童门诊", "口腔科", "康复中心");
colors.push("447ec5", "f6ac45", "15a7b5", "679d5d");
prices.push(7200, 4100, 4900, 3800);
names.push("心内科", "眼科", "超声科", "耳鼻喉科");
colors.push("e47573", "9681c3", "35b6aa", "e7a149");
prices.push(5300, 4400, 6100, 4800);
const fees = [180, 260, 120, 550, 680, 300, 420, 360, 520, 330, 480, 390],
  times = [3.8, 3.9, 2.1, 10, 8, 6, 7, 8, 7, 5, 6, 6];

const doorX = i => i===3 && g.annex ? cellX(g.annex,g.annex.door) : i<4 ? centers[i] : cellX(g.wing[i],g.wing[i].door);
function cross(x, y, z, col, s) {
  box(x, y, z, s, 0.31 * s, 0.05, col);
  box(x, y, z + 0.01, 0.31 * s, s, 0.05, col);
}
function windowPane(x, z, w) {
  surface("glaze",x,1.73,z,w,1.55,.12,"99d5e3");
  for(let j=0;j<4;j++)surface("steel",x,2.36-j*.095,z+.082,w,.038,.074,"dfedef");
  for (let j of [-1, 0, 1]) box(x + (j * w) / 2, 1.73, z + 0.09, 0.08, 1.65, 0.12, white);
  for (let j of [-1, 1]) box(x, 1.73 + 0.76 * j, z + 0.09, w + 0.15, 0.09, 0.12, white);
  box(x, 1, z + 0.18, w + 0.21, 0.11, 0.36, wood);
}
function fittingCost(list = []) {
  return list.reduce((n, a) => n + fittings[a.kind].cost, 0);
}
function comfort(list = []) {
  return list.reduce((n, a) => n + [1, 2, 0, 0, 2, 3, 0][a.kind], 0);
}
function furnish(i,d=g.wing[i]) {
  let back = -1.2 - d.h;
  for (const [index,a] of (d.furniture||[]).entries()) {
    const from=batch.length;
    let x = cellX(d,a.x),
      z = back + a.y + 0.5;
    if (a.kind === 0) plant(x, z, 0.93);
    if (a.kind === 1) chair(x, z, "e4ad58", a.flip ? -1 : 1);
    if (a.kind === 2) {
      box(x, 1.12, z, 0.78, 1.51, 0.62, white);
      for (let j = 0; j < 3; j++) {
        box(x, 0.75 + j * 0.41, z + 0.32, 0.65, 0.33, 0.03, glass);
        box(x, 0.76 + j * 0.41, z + 0.355, 0.21, 0.047, 0.04, ink);
      }
    }
    if (a.kind === 3) {
      for (let j of [-1, 1]) {
        tube(x + j * 0.31, 0.82, z, 0.06, 0.9, 0.06, ink);
        orb(x + j * 0.31, 0.47, z, 0.16, 0.17, 0.13, dark);
      }
      for (let y of [0.61, 0.92, 1.23]) box(x, y, z, 0.76, 0.065, 0.58, mint);
      for (let j of [-1, 0, 1]) tube(x + j * 0.18, 1.36, z, 0.14, 0.22, 0.13, [white, pink, blue][j + 1]);
    }
    if (a.kind === 4) {
      tube(x, 0.46, z, 0.52, 0.09, 0.52, ink);
      tube(x, 1.2, z, 0.045, 1.52, 0.045, wood);
      tube(x, 1.93, z, 0.6, 0.42, 0.6, "ffda85");
    }
    if (a.kind === 5) {
      box(x, 0.95, z, 0.58, 1.13, 0.59, white);
      tube(x, 1.72, z, 0.51, 0.49, 0.51, glass);
      box(x, 1.12, z + 0.3, 0.45, 0.35, 0.04, ink);
      for (let j of [-1, 1]) box(x + j * 0.11, 1.22, z + 0.36, 0.12, 0.07, 0.11, j > 0 ? blue : pink);
    }
    if(a.kind===6){
      for(const s of [-1,1]){
        const lid=s<0?"008774":"286ab1";
        box(x+s*.21,.76,z,.39,.78,.58,white);
        box(x+s*.21,1.17,z,.41,.1,.6,lid);
        box(x+s*.21,1.226,z,.24,.02,.19,ink);
        box(x+s*.21,.86,z+.3,.22,.18,.025,lid);
      }
    }
    if(a.angle&&d.parts)spinGroup(d,index+3,from,i);
  }
}
const studio = document.createElement("dialog");
document.body.append(studio);
let editRoom, layout, tool, hold, prior, flip, historyStack;
function locked(d, x, y) {
  if (x === d.door && y >= d.h - 2) return "门";
  if (y < 3 && Math.abs(x + 0.5 - d.w / 2) < 2.1) return "设备";
  if (y === 3 && d.h > 4 && [0, 3, 4, 6, 7, 10].includes(d.type) && Math.abs(x + 0.5 - d.w / 2) < 2.1)
    return "设备";
  return "";
}
function decorate(i) {
  if(planned(i))return refitPlan(i);
  editRoom = i;
  layout = structuredClone(g.wing[i].furniture || []);
  tool = 0;
  hold = -1;
  flip = false;
  historyStack = [];
  prior = speed;
  speed = 0;
  update();
  closePanel();
  paintStudio();
  studio.showModal();
}
studio.onclose = () => {
  speed = conflict ? 0 : prior;
  update();
};
function pickTool(k) {
  tool = k;
  hold = -1;
  paintStudio();
}
function remember() {
  historyStack.push(structuredClone(layout));
}
function adjust(x, y) {
  let d = g.wing[editRoom],
    idx = layout.findIndex((a) => a.x === x && a.y === y);
  if (locked(d, x, y)) return;
  if (idx !== -1) {
    hold = idx;
    tool = layout[idx].kind;
    flip = layout[idx].flip;
    paintStudio();
    return;
  }
  remember();
  let a = { x, y, kind: tool, flip };
  if (hold < 0) layout.push(a);
  else layout[hold] = a;
  hold = -1;
  paintStudio();
}
function undoFit() {
  if (historyStack.length) layout = historyStack.pop();
  hold = -1;
  paintStudio();
}
function removeFit() {
  if (hold < 0) return;
  remember();
  layout.splice(hold, 1);
  hold = -1;
  paintStudio();
}
function rotateFit() {
  if (tool !== 1) return;
  flip = !flip;
  if (hold >= 0) {
    remember();
    layout[hold].flip = flip;
  }
  paintStudio();
}
function costDelta() {
  return fittingCost(layout) - fittingCost(g.wing[editRoom].furniture);
}
function paintStudio() {
  let d = g.wing[editRoom],
    cost = costDelta(),
    a =
      "<h3>" +
      names[d.type] +
      ' · 布置<button onclick="studio.close()">×</button></h3><div id="fitgrid" style="--cols:' +
      d.w +
      '">';
  for (let y = 0; y < d.h; y++)
    for (let x = 0; x < d.w; x++) {
      let label = locked(d, x, y),
        k = layout.findIndex((p) => p.x === x && p.y === y),
        p = layout[k];
      a +=
        "<button " +
        (label ? "disabled" : "") +
        ' class="' +
        (p ? (k === hold ? "active" : "placed") : "") +
        '" onclick="adjust(' +
        x +
        "," +
        y +
        ')">' +
        (label || (p ? fittings[p.kind].icon + (p.kind === 1 ? (p.flip ? "↑" : "↓") : "") : "＋")) +
        "</button>";
    }
  a +=
    '</div><div class="lane">' +
    (hold >= 0
      ? "已选 " + fittings[tool].name + " · 点空格移动，或移除"
      : "选家具后点 ＋ 摆放 · 点已有家具可移动") +
    '</div><div id="palette">';
  a += fittings
    .map(
      (f, j) =>
        '<button class="' +
        (tool === j ? "active" : "") +
        '" onclick="pickTool(' +
        j +
        ')">' +
        f.name +
        "<small>¥" +
        f.cost +
        "</small></button>",
    )
    .join("");
  a +=
    "</div><div class=row><b>" +
    fittings[tool].effect +
    '</b><button onclick="undoFit()" ' +
    (historyStack.length ? "" : "disabled") +
    ">撤回</button>" +
    (tool === 1 ? '<button onclick="rotateFit()">转向' + (flip ? "↑" : "↓") + "</button>" : "") +
    '<button onclick="removeFit()" ' +
    (hold < 0 ? "disabled" : "") +
    ">移除</button></div>";
  a +=
    "<div class=row><div><b>" +
    (cost < 0 ? "返还" : "合计") +
    " ¥" +
    Math.abs(cost) +
    "</b><small>舒适度 " +
    comfort(layout) +
    " · 效率 +" +
    bonus({ ...d, furniture: layout }) +
    '%</small></div><button class=primary onclick="applyFit()" ' +
    (cost > g.money ? "disabled" : "") +
    ">" +
    (cost > g.money ? "资金不足" : "保存布置") +
    "</button></div>";
  let top = studio.scrollTop;
  studio.innerHTML = a;
  studio.scrollTop = top;
}
function applyFit() {
  if (!studio.open || !pay(costDelta())) return;
  let i = editRoom;
  g.wing[i].furniture = layout;
  meshes[i].forEach((m) => m.dispose());
  staff[i].dispose();
  west(i);
  studio.close();
  save();
  focusWing(centers[i]);
  scale = Math.min(0.66, (g.wing[i].w + 5) / 25);
  view();
  toast("已保存 · " + names[g.rooms[i]]);
}

const motors = {};
function mount(i, name, m) {
  if(campusEnabled)return m;
  batch.pop();
  m.dynamic = true;
  // Compatibility mode draws the patient as one sprite. Keep the overhead
  // tools above the occupied bed even at the rear of their travel.
  if (soft && ["probe","probeArm","arm","link","light"].includes(name)) m.overhead = true;
  (motors[i] ??= {})[name] = m;
  return m;
}
function unmount(i) {
  sceneDirty = true;
  for (let m of Object.values(motors[i] || {})) m.dispose();
  delete motors[i];
}
// Use the same clock for the treatment, patient rig, equipment and viewer.
// Preserve the completed fraction when a shift or room bonus changes.
function treatmentDuration(i) {
  return i === -1 ? 2.5 : times[g.rooms[i]] / power(i) / (1 + bonus(planned(i)||g.wing[i]) / 100);
}
function progressOf(i, p) {
  return i >= 0 && p?.task > 0 ? Math.min(1, p.task / (p.duration || treatmentDuration(i))) : 0;
}
function smooth(t) {
  t = Math.min(1, Math.max(0,t));
  return t*t*(3-2*t);
}
function workingPhase(phase) {
  return Math.max(0, Math.min(1, (phase - 0.2) / 0.6));
}
function bedTravel(phase) {
  return 0.56 * Math.sin(Math.PI * workingPhase(phase)) ** 2;
}
// The primary clinics all have a recessed counter with a sliding tray.
// Mount these separately from the west wing's rebuildable equipment.
const trays = [];
function installTray(i,x,z) {
  for(const old of trays[i]||[])old.dispose();
  const parts=trays[i]=[];
  function part(m){
    batch.pop();
    m.dynamic=true;
    m.trayOffset=m.position.z-z;
    parts.push(m);
  }
  box(x,1.372,z,.532,.024,.92,ink);
  for(const side of [-1,1])box(x+.251*side,1.39,z,.029,.05,.95,glass);
  part(box(x,1.406,z,.443,.052,.306,colors[i]));
  if(i===0){
    part(box(x,1.439,z,.358,.019,.255,white));
    for(let j=0;j<3;j++)part(box(x+.031,1.451,z-.06+j*.055,.214-j*.028,.012,.015,ink));
    part(box(x-.126,1.452,z-.03,.058,.014,.109,mint));
  }else if(i===1){
    part(box(x+.084,1.47,z,.207,.086,.18,white));
    for(let j=0;j<2;j++){
      const x1=x+.037+j*.095;
      part(tube(x1,1.541,z,.06,.143,.06,glass));
      part(tube(x1,1.621,z,.073,.046,.073,j?pink:blue));
    }
  }else{
    part(box(x+.092,1.527,z,.21,.19,.144,white));
    part(box(x+.092,1.522,z+.075,.206,.047,.012,mint));
    part(box(x+.092,1.624,z,.207,.018,.142,mint));
  }
  moveTray(i,0);
}
function moveTray(i,phase){
  const travel=smooth((phase-.34)/.31)*smooth((1-phase)/.12);
  const z=-3.947+.614*travel;
  for(const part of trays[i])part.position.z=z+part.trayOffset;
}
function equipment(i,p) {
  if(i<3 && trays[i])return moveTray(i,progressOf(i,p));
  const mot = motors[i];
  if (!mot) return;
  for(const m of Object.values(mot))if(m.pivot14)m.position.copyFrom(m.rest);
  const phase = progressOf(i,p), cycle = workingPhase(phase);
  const active = phase > 0.2 && phase < 0.8;
  const layout=planned(i), loc=layout&&anchors(layout);
  const back = loc ? loc.back : -1.2 - g.wing[i].h;
  const a = loc ? loc.x : centers[i] - 1.06;
  if (mot.bed) {
    mot.bed.position.z = back + 2.24 - bedTravel(phase);
    const angle = cycle * 4 * Math.PI;
    const radius=loc ? .64 : .74;
    mot.beacon.position.set(a + radius*Math.cos(angle), 1.63 + radius*Math.sin(angle), back + 1.91);
    mot.beacon.material = mats[active ? "ffdc84" : white];
  }
  if (mot.cursor) mot.cursor.position.x = a - 0.63 * Math.cos(cycle * Math.PI * 6);
  if (mot.arm) {
    const lower = smooth(Math.min(phase,1-phase)*5);
    mot.arm.position.y = 2.52 - 0.23*lower;
    mot.light.position.y = mot.arm.position.y - 0.1;
    mot.link.position.y = mot.arm.position.y;
    mot.light.material = mats[active ? "ffdc84" : white];
  }
  if (mot.probe) {
    const z = back + 1.84 + 0.24*Math.cos(4*Math.PI*cycle);
    const lift = 0.3 * (1 - smooth(Math.min(phase,1-phase)*5));
    mot.probe.position.set(a+0.15, 1.77+lift, z);
    mot.probeArm.position.set(a+0.45, 1.97+lift, z);
    mot.echo.position.x = (loc ? loc.x+.64 : centers[i]) + 0.18*Math.cos(cycle*4*Math.PI);
  }
  if (mot.focus) mot.focus.position.z = back + 1.72 + 0.18*Math.sin(Math.PI*cycle);
  if (mot.leftLamp) {
    mot.leftLamp.material = mats[active && cycle < 0.5 ? "ffe47d" : white];
    mot.rightLamp.material = mats[active && cycle >= 0.5 ? "ffe47d" : white];
  }
  for(const m of Object.values(mot))if(m.pivot14){
    const [x,z]=turnPoint(m.pivot14,m.position.x,m.position.z);
    m.position.x=x;m.position.z=z;
  }
  mot.status.material = mats[p ? mint : blue];
}
function attend(m, p, dt) {
  let i = p.slot,
    r = g.rooms[i],
    w = planned(i)||g.wing[i];
  const loc=w?.parts ? anchors(w) : null;
  const phase = progressOf(i,p);
  let t = Math.max(0, Math.min(1, phase * 6, (1 - phase) * 6));
  t = t * t * (3 - 2 * t);
  let chairVisit = [6, 8, 9, 11].includes(r),
    lie = [3, 4, 10].includes(r);
  let facing = p.rot || 0;
  const rehab = r === 7 && t > 0;
  let grip = 0;
  if(i>=0 && i<=2 && t>0) {
    m.position.z -= .39*t;
    facing = Math.PI;
  }
  if(loc && [0,1,2,5].includes(r) && t){
    m.position.x+=(loc.x-p.x)*t;
    m.position.z+=(loc.z+2.29-p.z)*t;
    facing=Math.PI;
  }
  if (rehab) {
    const u = workingPhase(phase);
    const laneZ = (loc ? loc.back : -1.2 - w.h) + 2.03 + 0.83 * Math.cos(2*Math.PI*u);
    m.position.x += ((loc ? loc.x : centers[i] - 1.06) - p.x) * t;
    m.position.z += (laneZ - p.z) * t;
    m.position.y += 0.1 * t;
    // Release the bars before turning and settle the grip on the way back.
    facing = Math.PI * (1 - smooth((u-0.43)/0.14));
    grip = t*smooth((Math.abs(u-.515)-.07)/.06);
  }
  // Start turning as the patient backs into the reserved chair.
  if (p.seat != null && !p.called && p.path.length === 1) facing = Math.PI;
  if ((chairVisit || lie) && t > 0) {
    let z = loc ? loc.back : w ? -1.2 - w.h : -5.24,
      dist = { 3: 1.88, 4: 2.24, 6: 2.3, 8: 2.55, 9: 2.47, 10: 1.77, 11: 2.33 }[r];
    let x = loc ? loc.x : centers[i] - (w ? 1.06 : 1.19);
    if (r === 4) dist -= bedTravel(phase);
    m.position.x += (x - p.x) * t;
    m.position.z += (z + dist - p.z) * t;
    if (chairVisit) facing = r === 9 || r === 11 ? Math.PI : 0;
    if (lie) {
      facing = 0;
      m.position.y += t * 1.06;
    }
  }
  if(loc&&t&&w.parts[0].angle){
    const k=pivot(w,0);
    const [x,z]=turnPoint(k,p.x+(m.position.x-p.x)/t,p.z+(m.position.z-p.z)/t);
    m.position.x=p.x+(x-p.x)*t;m.position.z=p.z+(z-p.z)*t;
    facing+=k.angle;
  }
  if (!m.placed) {
    m.rotation.y = facing;
    m.placed = true;
    if (!dt) dt = 1;
  }
  m.rotation.y +=
    Math.atan2(Math.sin(facing - m.rotation.y), Math.cos(facing - m.rotation.y)) * (1 - Math.exp(-11 * dt));
  m.pose(
    p.walk || (rehab && phase > 0.2 && phase < 0.8),
    p.task > 0 && !lie && !chairVisit && !rehab,
    p.wait > 0 && !p.walk && !p.task,
    dt,
    p.sitting || (chairVisit && t > 0.45),
    lie ? t : 0,
    Math.max(0, p.rise || 0) / 0.48,
    grip,
    i>=0 && i<=2 ? smooth((phase-.46)*5)*smooth((1-phase)*7) : 0,
  );
}

// Individual secondary devices have their own metres and visual identity.
function supportUnit(r,x,z,col){
  contact(x,z,1.06,.91);
  const wheel=(x,z)=>orb(x,.43,z,.14,.14,.13,dark);
  if(r===3){
    tube(x,1.36,z,.057,2.0,.057,ink);
    box(x,2.32,z,.61,.048,.05,ink);
    for(const s of [-1,1]){
      box(x+s*.23,2.06,z,.18,.36,.13,s>0?glass:mint);
      tube(x+s*.23,1.68,z,.02,.48,.02,white);
      box(x,.5,z,.72,.07,.09,ink).rotation.y=s*.8;
    }
    return;
  }
  if(r===5||r===9){
    box(x,.45,z,.78,.17,.68,mint);
    box(x,1.31,z-.2,.12,1.74,.11,white);
    if(r===5){
      for(let k=0;k<11;k++)box(x,1+k*.1,z-.13,k%5?.06:.15,.022,.03,ink);
      box(x,2.12,z,.58,.092,.43,col);
    }else{
      box(x,1.68,z,.78,1.06,.11,white);
      for(let j=1;j<5;j++)for(let a=0;a<j;a++)
        box(x+(a-(j-1)/2)*.16,2.19-j*.2,z+.07,.14/j+.038,.15/j,.02,dark);
    }
    return;
  }
  if(r===2){
    box(x,1.26,z,.79,1.82,.67,white);
    box(x,1.35,z+.34,.63,1.35,.06,glass);
    for(let k=0;k<3;k++)box(x,1+k*.31,z+.38,.62,.032,.047,white);
    cross(x,2.08,z+.35,mint,.17);
    return;
  }
  for(const s of [-1,1])for(const t of [-1,1])wheel(x+s*.284,z+t*.231);
  sculpt("casing","polymer",x,.79,z,.67,.62,.5,white);
  sculpt("tray","steel",x,1.12,z,.8,.095,.63,col);
  for(let j=0;j<2;j++)box(x,.7+j*.21,z+.258,.32,.037,.04,ink);
  if(r===1){
    tube(x,1.35,z,.61,.37,.61,white);
    tube(x,1.55,z,.55,.076,.55,glass);
    for(let j of [-1,1])tube(x+.146*j,1.6,z,.073,.079,.073,blue);
  }else if(r===6||r===7){
    for(let j=-1;j<=1;j++){
      const a=x+j*.222;
      tube(a,1.32,z,.047,.37,.047,ink);
      if(r===7)for(const y of [1.2,1.49])tube(a,y,z,.185,.095,.18,[blue,mint,pink][j+1]);
      else orb(a,1.53,z,.102,.147,.109,j?glass:pink);
    }
  }else if(r===10){
    box(x,1.33,z,.65,.3,.46,ink);
    box(x,1.49,z-.09,.47,.28,.046,white);
    box(x,1.27,z+.225,.43,.062,.22,glass);
  }else{
    box(x,1.35,z,.094,.42,.09,ink);
    box(x,1.71,z,.72,.55,.11,dark);
    box(x,1.71,z+.06,.62,.45,.04,r===4?ink:"1e5453");
    if(r===4||r===11){
      orb(x,1.71,z+.09,.39,.39,.035,glass);
      orb(x+.04,1.69,z+.11,.18,.21,.03,ink);
    }else for(let j=-4;j<=4;j++)box(x+j*.059,1.71+[0,.06,-.09,.13,0][(j+5)%5],z+.09,.069,.041,.02,"6cf3be");
  }
}
function clinicalDesk(x,z,col) {
  contact(x,z,2.37,1.29);
  sculpt("casing","polymer",x,.82,z,1.81,.91,.77,col);
  sculpt("tray","oak",x,1.31,z,1.9,.091,.87,wood);
  for(let k=-1;k<=1;k++)box(x+k*.42,.81,z+.39,.34,.52,.028,white);
  box(x,1.5,z,.12,.31,.1,ink);
  monitor(x,1.77,z,.82,.46);
  keyboard(x,z);
  for(const a of [-1,1])box(x+.61,1.408+a*.039,z+.04,.32,.05,.36,a>0?white:ink);
}
// Rotate geometry, active device parts and treatment poses about one pivot.
function pivot(d,id){
  const p=fixtures(d).find(a=>a.id===id);
  if(!p?.angle)return null;
  const b=axes(p);
  return {x:landX(d)-b.x,z:-1.2-d.h+b.y,c:b.c,s:b.s,angle:-radians(p)};
}
function turnPoint(k,x,z){
  if(!k)return [x,z];
  return [k.x+(x-k.x)*k.c-(z-k.z)*k.s,k.z+(x-k.x)*k.s+(z-k.z)*k.c];
}
function spinMesh(m,k){
  const [x,z]=turnPoint(k,m.position.x,m.position.z);
  m.position.x=x;m.position.z=z;m.rotation.y+=k.angle;
}
function spinGroup(d,id,start,i){
  const k=pivot(d,id);
  if(!k)return;
  for(const m of batch.slice(start))spinMesh(m,k);
  if(id===0)for(const [name,m] of Object.entries(motors[i]||{})){
    if(name==="status")continue;
    m.rest=m.position.clone();m.pivot14=k;spinMesh(m,k);
  }
}

function labSampleRack(x,z,y){
  const start=batch.length;
  sculpt("tray","steel",x,y,z,.947,.11,.43,"526b80");
  for(let j=-2;j<=2;j++){
    const u=x+j*.168;
    tube(u,y+.176,z,.113,.275,.113,"c5e3ed");
    tube(u,y+.16,z,.116,.088,.116,"fff9ed");
    tube(u,y+.331,z,.129,.091,.129,["ad70cb","f59662","4ea7da","f19283","28ada2"][j+2]);
  }
  if(soft)for(const m of batch.slice(start))m.labPart=true;
}
function manualStation(i,d){
  let from=batch.length;
  const r=d.type,col=colors[r],{x,z,sx,sz,cx,cz,back}=anchors(d);
  const seated=[0,1,2,5].includes(r);
  if(d.parts[0]){
  if(seated){clinicalDesk(x,z+1.45,col);chair(x,z+.61,"246579")}
  else if(r===3)bed(x,z+1.48);
  else specialtyStation(i,r,col,x+.91,back,x,sx,true);
  }
  spinGroup(d,0,from,i);from=batch.length;
  if(d.parts[1]){
  if(r===0)bed(sx,sz+1.53);
  else if(r===1){
    sculpt("console","polymer",sx,1.02,sz+1,1.62,1.28,1.39,white);
    surface("glaze",sx,1.54,sz+1.7,1.35,.17,.046,glass);
    labSampleRack(sx,sz+1.14,1.69);
    monitor(sx,1.16,sz+1.69,.66,.34);
  }else if(r===2)shelf(sx,sz+.38);
  else if(r===5)childToy(sx,sz-.5);
  else if(r===7){
    orb(sx-.29,1,sz+.74,1.14,1.14,1.14,pink);
    orb(sx+.45,.83,sz+1.35,.84,.84,.84,blue);
  }else clinicalDesk(sx,sz+1.45,col);
  }
  spinGroup(d,1,from,i);from=batch.length;
  if(d.parts[2])supportUnit(r,cx,cz,col);
  spinGroup(d,2,from,i);
  return turnPoint(pivot(d,seated?0:1),...(seated?[x,z+.61]:r===7?[sx+.42,sz+.48]:[sx,sz+.61]));
}

function clinicWindow(x,z,w,col) {
  const start=batch.length;
  wall(x,z,w,.13,col,2.5);
  // A flush clerestory leaves space for equipment against the rear wall.
  const count=Math.floor(w/1.3), span=(w-.72)/count;
  for(let j=0;j<count;j++){
    const a=x-w/2+.36+span*(j+.5);
    box(a,2.05,z+.082,span-.06,1.05,.04,white);
    surface("glaze",a,2.05,z+.112,span-.16,.92,.028,"86c4d6");
    box(a,2.34,z+.13,span-.16,.18,.018,"a9dce8");
    box(a,1.52,z+.119,span-.04,.06,.14,wood);
  }
  if(soft)for(const m of batch.slice(start))m.backPanel=true;
}
function childToy(b,z){
      for (let j of [-1, 1]) orb(b + j * 0.31, 1.77, z + 1.44, 0.47, 0.48, 0.46, wood);
      orb(b, 1.48, z + 1.48, 1, 1, 0.91, wood);
      orb(b, 0.88, z + 1.45, 1.1, 1, 1, wood);
      for (let j of [-1, 1]) orb(b + j * 0.19, 1.56, z + 1.89, 0.1, 0.12, 0.12, ink);
      orb(b, 1.33, z + 1.9, 0.41, 0.27, 0.18, white);
      orb(b, 1.4, z + 2, 0.13, 0.11, 0.1, ink);
 }
function specialtyStation(i,r,col,x,z,a,b,manual){
  if (r === 3) {
    bed(a, z + 1.88);
    bed(b, z + 1.88);
  } else if (r === 4) {
    const width=manual?1.86:2.16;
    contact(a,z+1.68,width*1.24,2.58);
    for(const side of [-1,1]){
      const x=a+side*width*.382;
      sculpt("casing","steel",x,1.77,z+1.821,.265,.47,.066,"486079");
      for(const t of [-1,0,1])orb(x,1.77+t*.096,z+1.865,.049,.049,.024,t===1?"89e0bd":white);
    }
    sculpt("console","polymer",a, 0.7, z + 1.46, width, 0.62, 1.2, white);
    const ring=shape(3,a,1.63,z+1.4,width,0.76,width,white);
    finish(ring,"polymer");
    if(manual&&!soft)ring.scaling.setAll(width/2.16);
    if (!soft) {
      const bezel = B.MeshBuilder.CreateTorus("rim", {diameter:1.48*width/2.16,thickness:.09,tessellation:48},sc);
      bezel.rotation.x = Math.PI / 2;
      bezel.position.set(a,1.63,z+1.79);
      bezel.material = mats[mint];
      batch.push(bezel);
    }
    mount(i, "beacon", orb(a+0.74, 1.63, z+1.91, 0.21, 0.21, 0.12, "ffdc84"));
    sculpt("pedestal","steel",a,0.68,z+2.39,0.68,0.69,0.87,ink).ctSupport=true;
    sculpt("tray","polymer",a,0.48,z+2.39,0.91,0.2,1.1,white).ctSupport=true;
    mount(i, "bed", sculpt("cushion","weave",a, 1.14, z + 2.24, 0.99, 0.24, 1.72, "62b5dc"));
    if(!manual)desk(b, z + 2.1, col);
  } else if (r === 6) {
    chair(a, z + 2.3, mint);
    sculpt("chair","weave",a, 1.18, z + 1.83, 0.8, 0.94, 0.26, mint);
    sculpt("tray","polymer",a, 0.88, z + 2.95, 0.65, 0.16, 0.84, white);
    tube(a - 0.7, 1.45, z + 1.8, 0.1, 2.2, 0.1, ink);
    mount(i, "arm", box(a - 0.3, 2.52, z + 1.8, 0.89, 0.09, 0.12, white));
    mount(i, "link", box(a,2.52,z+2.09,0.11,0.1,0.64,white));
    mount(i, "light", orb(a, 2.42, z + 2.35, 0.48, 0.23, 0.45, "ffdc84"));
    if(!manual)desk(b, z + 2.1, col);
  } else if (r === 7) {
    for (let k of [-0.406, 0.406]) {
      for (let l of [1, 3]) tube(a + k, 0.84, z + l, 0.09, 0.81, 0.09, ink);
      sculpt("tray","oak",a + k, 1.226, z + 2, 0.095, 0.085, 2.2, wood);
    }
    sculpt("tray","weave",a, 0.42, z + 2, 1.48, 0.08, 2.55, mint);
    if(!manual)orb(b, 0.98, z + 1.33, 1.2, 1.2, 1.2, pink);
    if(!manual)orb(b + 0.53, 0.8, z + 2.23, 0.85, 0.85, 0.85, blue);
  } else if (r >= 8) {
    if(!manual)desk(b, z + 2.1, col);
    if (r === 8) {
      chair(a, z + 2.55, blue);
      monitor(a,1.69,z+.85,1.55,1.05);
      mount(i, "cursor", box(a, 1.68, z + 0.985, 0.026, 0.75, 0.025, white));
      tube(a, 0.94, z + 0.82, 0.12, 1.08, 0.12, ink);
    }
    if (r === 9) {
      chair(a, z + 2.47, "886da5", -1);
      mount(i,"focus",box(a,1.78,z+1.72,0.19,0.39,0.11,mint));
      sculpt("tray","oak",a, 1.35, z + 1.46, 1.52, 0.1, 0.7, wood);
      sculpt("pedestal","polymer",a, 1.63, z + 1.46, 0.27, 0.56, 0.25, white);
      for (let j of [-1, 1]) {
        tube(a + j * 0.235, 1.88, z + 1.5, 0.47, 0.38, 0.47, ink).rotation.x = Math.PI / 2;
        tube(a + j * 0.235, 1.88, z + 1.72, 0.25, 0.09, 0.25, glass).rotation.x = Math.PI / 2;
      }
    }
    if (r === 10) {
      if(manual)x=a+.64;
      bed(a, z + 1.77);
      box(a+0.75,1.55,z+1.84,0.08,1.45,0.08,ink);
      box(a+0.75,2.08,z+1.84,0.095,0.47,0.64,white);
      mount(i,"probeArm",box(a+0.45,2.27,z+2.08,0.68,0.09,0.1,white));
      mount(i,"probe",tube(a+0.15,2.07,z+2.08,0.16,0.42,0.16,mint));
      mount(i,"echo",box(x+0.18,1.95,z+2.33,0.035,0.43,0.028,white));
      sculpt("console","polymer",x,1.04,z+2.2,.62,1.25,.67,white);
      monitor(x,1.95,z+2.2,.83,.64,"sonar");
    }
    if (r === 11) {
      chair(a, z + 2.33, "f5ae56", -1);
      for (let j of [-1, 1]) {
        tube(a + j * 0.55, 1.17, z + 1.25, 0.08, 1.68, 0.08, ink);
        orb(a + j * 0.55, 2.05, z + 1.25, 0.42, 0.42, 0.42, white);
        mount(i,j<0?"leftLamp":"rightLamp",orb(a+j*0.55,2.05,z+1.44,0.29,0.28,0.14,"ffe47d"));
      }
      sculpt("console","polymer",a, 1.1, z + 0.79, 1.4, 1.4, 0.41, col);
      cross(a, 1.3, z + 1.05, white, 0.6);
    }
  } else {
    desk(a, z + 2.05, col);
    if (r === 5) {
      childToy(b,z);
    } else if (r === 0) bed(b, z + 1.95);
    else {
      shelf(b, z + 0.66);
      if (r === 1) box(b, 0.95, z + 2.04, 1.22, 1.2, 1.26, white);
    }
  }
 }
let partitions=[],builtEdges=new Set();
// Keys use absolute west-wing grid coordinates. Each partition is emitted once.
function wallSet(d,seen,col,base=landX(d),back=-1.2-d.h){
  const lines=new Map();
  for(const [x,y,u,v] of perimeter(d)){
    if(y===d.h&&v===d.h&&d.door===x)continue;
    const vertical=x===u,ax=base-x,az=back+y;
    const key=[vertical,Math.round(ax*100),Math.round(az*100)].join("/");
    if(seen.has(key))continue;
    seen.add(key);
    const kind=vertical?"side":y===0?"glass":y===d.h?"front":"step";
    const lineKey=kind+"/"+(vertical?x:y);
    if(!lines.has(lineKey))lines.set(lineKey,{kind,vertical,fixed:vertical?x:y,units:[]});
    lines.get(lineKey).units.push(vertical?y:x);
  }
  for(const {kind,vertical,fixed,units} of lines.values()){
    units.sort((a,b)=>a-b);
    for(let j=0;j<units.length;){
      const begin=units[j++];
      let end=begin+1;
      while(units[j]===end){end++;j++}
      const length=end-begin,mid=(begin+end)/2;
      if(vertical)wall(base-fixed,back+mid,.12,length,col,1.12);
      else if(kind==="glass"&&length>=2)clinicWindow(base-mid,back+fixed,length,col);
      else wall(base-mid,back+fixed,length,.13,col,kind==="front"?(d.door<0 ? .38 : .8):1.1);
    }
  }
  if(d.door>=0){
    const door=base-d.door-.5;
    for(const s of [-1,1])box(door+s*.51,1,back+d.h,.11,1.35,.2,col);
    box(door,.39,back+d.h+.02,1,.04,.42,col);
  }
}
function rebuildWalls(exclude=-1){
  for(const m of partitions)m.dispose();
  builtEdges=new Set();
  for(const [id,d] of Object.entries(g.wing))if(+id!==exclude)
    wallSet(d,builtEdges,colors[d.type]);
  partitions=merge();
}

function west(i) {
  unmount(i);
  let d=planned(i)||g.wing[i],{w,h}=d,
    x = (centers[i] = landX(d)-w/2),
    z = -1.2 - h,
    r = g.rooms[i],
    col = colors[r],
    door = doorX(i);
  const shade=["cce3f7","d9d8ed","bbead9","f9dbcf","c9e3f8","ffedc9",
    "cfeeee","deecc6","ffded9","e4ddf9","cbefea","ffebc9"][r];
  for(let u=0;u<w;u++)for(let v=0;v<h;v++)if(tile(d,u,v))
    surface("stone",cellX(d,u),.342,z+v+.5,.998,.06,.998,shade);
  if(i===3)wallSet(d,new Set(),col);
  markPlaces(i, col);
  mount(i, "status", box(door + 0.68, 1.76, -1.2, 0.15, 0.15, 0.21, blue));
  let a = x - 1.06,
    b = x + 1.02;
  let workerPos;
  if(d.parts)workerPos=manualStation(i,d);
  else specialtyStation(i,r,col,x,z,a,b,false);
  furnish(i,d);
  let worker = (staff[i] = human(white, i + 4, true));
  if(workerPos)worker.position.set(workerPos[0],.38,workerPos[1]);
  else worker.position.set(r === 3 || r === 7 ? x : r === 4 || r === 6 || r >= 8 ? b : a, 0.38, z + 1.08);
  meshes[i] = merge();
  if(i>=4)rebuildWalls();
  if (!nodes[i]) nodes[i] = tag("", x, 2.85, z + 0.7);
  else Object.assign(tags.find(t=>t.el===nodes[i]),{x,z:z+.7});
}
function wingBase() {
  box(-20, 0.07, -3.1, 21, 0.48, 9.2, "97abb3");
  for (let j = 0; j < 21; j++) {
    surface("stone",-10 - j, 0.313, 0.02, 0.98, 0.035, 2.86, "e4ebec");
    box(-10 - j, 0.344, 0.66, 0.92, 0.025, 0.09, mint);
  }
  wall(-30.45, -3.1, 0.15, 9.1, mint, 0.85);
  for (let j = 0; j < 5; j++) {
    let x = -12.5 - 4 * j;
    plant(x - 1.5, 1.16);
    for (let k of [-1, 0, 1]) chair(x + k * 0.83, 1.14, j % 2 ? blue : mint, -1);
  }
  for (let j = 0; j < 20; j++)
    for (let k = 0; k < 6; k++) box(-10.5 - j, 0.31, -1.7 - k, 0.954, 0.038, 0.953, "c0d8d1");
  for (let j = 0; j < 4; j++) {
    let x = -12.5 - 5 * j;
    box(x, 0.338, -4.12, 1, 0.01, 0.26, white);
    box(x, 0.339, -4.12, 0.26, 0.01, 1, white);
  }
  for (let j of [-1, 1]) {
    let x = j * 2.39;
    box(x, 1.13, 6.34, 0.27, 1.62, 0.27, mint);
    box(x, 1.96, 6.34, 0.37, 0.12, 0.4, white);
    box(j * 1.09, 1, 4.02, 0.72, 0.55, 0.06, "04887f");
    cross(j * 1.09, 1, 4.07, white, 0.44);
  }
  box(0, 0.37, 5.99, 4.35, 0.05, 0.87, "5eb3af");
  merge();
  for (let k of Object.keys(g.wing)) west(+k);
}

function tag(text, x, y, z) {
  let el = document.createElement("span");
  $("tags").append(el);
  tags.push({ el, x, y, z });
  el.textContent = text;
  return el;
}
function room(i) {
  let x = centers[i],
    r = g.rooms[i],
    col = colors[r] || "acbfc7";
  if (meshes[i]) meshes[i].forEach((m) => m.dispose());
  staff[i]?.dispose();
  staff[i] = null;
  if(i===3){
    unmount(i);
    if(g.annex)return west(i);
  }
  surface("stone",x, 0.345, -3.8, 4.54, 0.05, 5.26, r < 0 ? "c1d8d5" : ["c1e0f4", "ded8f3", "bce7df", "f9dbcf"][r]);
  const panelStart=batch.length;
  wall(x, -6.43, 4.62, 0.16, col, 2.35);
  // Keep the rear glazing attached to its wall when a plot is rebuilt.
  if(soft)for(const m of batch.slice(panelStart))m.backPanel=true;
  windowPane(x + 0.2, -6.22, 1.9);
  box(x + 1.72, 2.17, -6.19, 0.78, 0.77, 0.09, colors[i]);
  cross(x + 1.72, 2.17, -6.12, white, 0.51);
  wall(x - 2.3, -3.79, 0.13, 5.32, col);
  if (!i) wall(x + 2.3, -3.79, 0.13, 5.32, col);
  if (r < 0) {
    for (let a of [-1, 1])
      for (let j = -2; j <= 2; j++) {
        box(x + j * 0.81, 0.39, -3.8 + a * 2.2, 0.58, 0.03, 0.07, white);
        box(x + a * 2, 0.39, -3.8 + j * 0.88, 0.07, 0.03, 0.62, white);
      }
    box(x, 0.41, -3.8, 1.5, 0.05, 0.4, white);
    box(x, 0.41, -3.8, 0.4, 0.05, 1.5, white);
  } else {
    for (let a of [-1, 1]) wall(x + a * 1.55, -1.18, 1.5, 0.14, col, 0.66);
    markPlaces(i, col);
    shelf(x - 1.4, -5.98);
    plant(x + 1.72, -5.9);
    if (r === 3) {
      bed(x - 1.19, -3.36);
      bed(x + 1.19, -3.36);
    } else {
      desk(x - 0.45, -3.64, col);
      installTray(i,x+.185,-3.64);
      chair(x-.15,-4.43,"246579");
      if (r === 0) {
        bed(x + 1.48, -3.7);
        chair(x - 1.5, -2.1, col, -1);
      }
      if (r === 1) {
        sculpt("console","polymer",x + 1.51, 1.08, -3.52, 1.2, 1.47, 2.4, white);
        monitor(x+1.51,1.41,-2.38,.78,.49);
        sculpt("tray","steel",x + 1.51, 1.86, -3.82, 1.13, 0.14, 1.52, ink);
        labSampleRack(x+1.51,-3.56,1.96);
      }
      if (r === 2) {
        shelf(x + 0.16, -5.98);
        shelf(x + 1.55, -4.86);
        sculpt("casing","polymer",x + 1.45, 0.89, -3.64, 1.52, 1, 0.87, white);
      }
    }
    staff[i] = human(white, i + 2, true);
    staff[i].position.set(x - 0.15, 0.38, -4.43);
  }
  meshes[i] = merge();
  if (!nodes[i]) nodes[i] = tag("", x, 3, -4.9);
  else tags.find(t=>t.el===nodes[i]).z=-4.9;
}
const cast = new Set(),
  bodyMaterial = new B.StandardMaterial("cloth", sc);
bodyMaterial.specularColor = B.Color3.Black();
bodyMaterial.backFaceCulling = false;
function human(col, n, doctor = false) {
  const root = new B.TransformNode("person", sc),
    skeleton = new B.Skeleton("hospital", "actor-" + root.uniqueId, sc);
  const skin = ["e4a477", "ffc299", "a66545", "e9aa83"][n % 4],
    hair = [dark, "764339", "432c30", "ae6139", "252a39"][n % 5];
  const joints = [],
    offset = [];
  function joint(name, parent, x, y, z) {
    let v = new V(x, y, z),
      i = joints.length;
    offset.push(parent < 0 ? v : offset[parent].add(v));
    joints.push(new B.Bone(name, skeleton, joints[parent] || null, B.Matrix.Translation(x, y, z)));
    return i;
  }
  let pelvis = joint("pelvis", -1, 0, 0.61, 0),
    spine = joint("spine", pelvis, 0, 0.1, 0),
    neck = joint("neck", spine, 0, 0.42, 0),
    head = joint("head", neck, 0, 0.08, 0);
  const v = new B.VertexData();
  for (const field of ["positions", "indices", "normals", "colors", "matricesIndices", "matricesWeights"])
    v[field] = [];
  const palette = new Map();
  function vertex(b, x, y, z, tone, other = b, amount = 0) {
    if (!palette.has(tone)) palette.set(tone, B.Color3.FromHexString("#" + tone));
    const rgb = palette.get(tone),
      center = offset[b];
    v.positions.push(center.x + x, center.y + y, center.z + z);
    v.colors.push(rgb.r, rgb.g, rgb.b, 1);
    v.matricesIndices.push(b, other, 0, 0);
    v.matricesWeights.push(1 - amount, amount, 0, 0);
    return v.positions.length / 3 - 1;
  }
  // Closed profiles share ring vertices. Each joint has a band of blended weights.
  function loft(b, rings, steps = 12) {
    let previous;
    for (let [y, rx, rz, color, x = 0, z = 0, b1 = b, b2 = b1, weight = 0] of rings) {
      let loop = [];
      for (let k = 0; k < (rx ? steps : 1); k++) {
        let t = (k * Math.PI * 2) / steps,
          a = Math.sin(t),
          c = Math.cos(t);
        const py = typeof y === "function" ? y(a, c) : y;
        const quant = typeof color === "function" ? color(a, c) : color;
        let shift = offset[b].subtract(offset[b1]);
        loop.push(vertex(b1, shift.x + x + rx * a, shift.y + py, shift.z + z + rz * c, quant, b2, weight));
      }
      if (previous)
        for (let k = 0; k < steps; k++) {
          const a = previous[k % previous.length],
            d = previous[(k + 1) % previous.length],
            b = loop[k % loop.length],
            c = loop[(k + 1) % loop.length];
          if (a !== d) v.indices.push(a, d, b);
          if (b !== c) v.indices.push(d, c, b);
        }
      previous = loop;
    }
  }
  function detail(b, x, y, z, w, h, d, tone, steps = 8) {
    let rings = [];
    for (let k = 0; k <= 6; k++) {
      let angle = (k * Math.PI) / 6,
        s = k === 6 ? 0 : Math.sin(angle);
      rings.push([y + (Math.cos(angle) * h) / 2, (s * w) / 2, (s * d) / 2, tone, x, z]);
    }
    loft(b, rings, steps);
  }
  let legs = [],
    arms = [];
  const pants = doctor ? "28536a" : ["354663", "314c66", "465378"][n % 3];
  const trim = doctor ? "128f88" : ["f1e4cf", "e0f0ef", "f3f3ff"][n % 3];
  const coat = doctor && col === white ? "f1f5f7" : col;
  const shoe = doctor ? "e5f1f3" : ["273e56", "994b33", "2e6571"][n % 3];
  for (let a of [-1, 1]) {
    let hip = joint("thigh" + a, pelvis, a * 0.128, 0, 0),
      knee = joint("knee" + a, hip, 0, -0.27, 0),
      ankle = joint("ankle" + a, knee, 0, -0.26, 0),
      shoulder = joint("shoulder" + a, spine, a * 0.267, 0.312, 0),
      elbow = joint("elbow" + a, shoulder, 0, -0.238, 0),
      hand = joint("wrist" + a, elbow, 0, -0.206, 0);
    legs.push([hip, knee, ankle]);
    arms.push([shoulder, elbow, hand]);
    loft(hip, [
      [0.095, 0, 0, pants],
      [0.054, 0.107, 0.122, pants, 0, 0, hip, pelvis, 0.36],
      [-0.05, 0.124, 0.136, pants],
      [-0.19, 0.112, 0.115, pants],
      [-0.24, 0.11, 0.116, pants, 0, 0, hip, knee, 0.2],
      [-0.27, 0.111, 0.117, pants, 0, 0.006, hip, knee, 0.5],
      [-0.31, 0.104, 0.106, pants, 0, 0, hip, knee, 0.82],
      [-0.39, 0.099, 0.102, pants, 0, 0, knee],
      [-0.495, 0.087, 0.088, pants, 0, 0, knee],
      [-0.514, 0.081, 0.082, pants, 0, 0, knee, ankle, 0.6],
      [-0.535, 0, 0, pants, 0, 0, ankle],
    ]);
    loft(ankle, [
      [0.082, 0, 0, shoe],
      [0.065, 0.09, 0.098, shoe],
      [0.02, 0.107, 0.159, shoe, 0, 0.046],
      [-0.032, 0.116, 0.181, shoe, 0, 0.06],
      [-0.04, 0.117, 0.182, "eff4f5", 0, 0.06],
      [-0.073, 0.114, 0.176, "eff4f5", 0, 0.06],
      [-0.08, 0, 0, white],
    ]);
    const sleeve = doctor ? coat : skin;
    loft(shoulder, [
      [0.099, 0, 0, coat],
      [0.072, 0.088, 0.099, coat, 0, 0, shoulder, spine, 0.4],
      [0.002, 0.111, 0.122, coat],
      [-0.14, 0.098, 0.104, coat],
      [-0.16, 0.099, 0.105, coat],
      [-0.164, 0.099, 0.105, doctor ? coat : trim],
      [-0.18, 0.098, 0.104, doctor ? coat : trim],
      [-0.186, 0.079, 0.084, sleeve],
      [-0.212, 0.08, 0.085, sleeve, 0, 0, shoulder, elbow, 0.22],
      [-0.238, 0.084, 0.086, sleeve, 0, 0, shoulder, elbow, 0.5],
      [-0.27, 0.081, 0.083, sleeve, 0, 0, shoulder, elbow, 0.8],
      [-0.35, 0.076, 0.082, sleeve, 0, 0, elbow],
      [-0.396, 0.067, 0.07, sleeve, 0, 0, elbow],
      [-0.402, 0.065, 0.069, skin, 0, 0, elbow],
      [-0.443, 0.061, 0.064, skin, 0, 0, elbow, hand, 0.5],
      [-0.476, 0.072, 0.082, skin, 0, 0.008, hand],
      [-0.535, 0.054, 0.065, skin, 0, 0.012, hand],
      [-0.556, 0, 0, skin, 0, 0.014, hand],
    ]);
    detail(hand, -a * 0.047, -0.024, 0.064, 0.069, 0.092, 0.074, skin);
    detail(head, a * 0.316, 0.227, 0, 0.126, 0.151, 0.105, skin);
  }
  loft(
    spine,
    [
      [0.422, 0, 0, trim],
      [0.405, 0.122, 0.124, trim],
      [0.366, 0.244, 0.151, coat],
      [0.302, 0.308, 0.177, coat],
      [0.215, 0.282, 0.197, coat],
      [0.082, 0.263, 0.185, coat],
      [-0.04, 0.272, 0.187, coat, 0, 0, spine, pelvis, 0.25],
      [-0.124, 0.28, 0.195, coat, 0, 0, spine, pelvis, 0.7],
      [-0.144, 0.278, 0.194, coat, 0, 0, pelvis],
      [-0.157, 0.26, 0.172, coat, 0, 0, pelvis],
      [-0.16, 0, 0, coat, 0, 0, pelvis],
    ],
    20,
  );
  detail(neck, 0, 0.021, 0, 0.204, 0.24, 0.207, skin);
  // Rounded jaw, brow ridge and a solid fitted hair cap.
  loft(
    head,
    [
      [0.576, 0, 0, skin],
      [0.537, 0.173, 0.17, skin],
      [0.461, 0.275, 0.26, skin],
      [0.354, 0.322, 0.31, skin],
      [0.248, 0.335, 0.322, skin],
      [0.152, 0.319, 0.319, skin, 0, 0.003],
      [0.072, 0.269, 0.281, skin, 0, 0.016],
      [0.011, 0.176, 0.205, skin, 0, 0.036],
      [-0.016, 0, 0, skin, 0, 0.045],
    ],
    24,
  );
  const hairline = (a, c) => 0.125 + 0.248 * Math.max(0, c) + 0.033 * a + 0.016 * Math.sin(a * 5 + n);
  loft(
    head,
    [
      [0.635, 0, 0, hair, -0.029, -0.02],
      [0.609, 0.16, 0.167, hair, -0.025, -0.018],
      [0.551, 0.274, 0.269, hair, -0.021, -0.024],
      [0.467, 0.338, 0.329, hair, -0.011, -0.02],
      [(a, c) => 0.295 + 0.123 * Math.max(c, 0), 0.365, 0.361, hair, 0, -0.019],
      [hairline, 0.352, 0.346, hair, 0, -0.014],
      [(a, c) => hairline(a, c) + 0.006, 0.291, 0.266, hair, 0, -0.01],
      [0.245, 0, 0, hair],
    ],
    28,
  );
  const style = (n+(doctor?3:0))%6;
  if(style===1 || style===4) {
    detail(head, 0, .545,-.332, .39,.382,.39,hair,14);
    detail(head, 0, .469,-.329, .378,.077,.374,doctor?mint:'cb8050',12);
  }
  if(style===2 || style===4) {
    detail(head,-.104,.451,.209,.428,.184,.254,hair,16);
    detail(head,.154,.424,.224,.239,.123,.19,hair,12);
  }
  if(style===3)for(const a of [-1,1]){
    detail(head,.29*a,.20,-.12,.164,.442,.27,hair,12);
    detail(head,.302*a,.165,-.122,.176,.05,.27,trim);
  }
  if(style===5)for(let k=-2;k<=2;k++)
    detail(head,k*.115,.486+.056*Math.cos(k),.235-.027*k*k,.204,.2,.19,hair,10);
  // Closed elliptical frames in the head's bind space. No glass plane
  // crosses the eyes or creates transparent sorting artifacts.
  if(n%5===0 || (doctor && n%3===1)){
    for(const side of [-1,1]){
      const start=v.positions.length/3;
      for(let l=0;l<18;l++)for(let j=0;j<6;j++){
        const a=l*Math.PI/9, b=j*Math.PI/3, r=.012*Math.cos(b);
        vertex(head,side*.126+(.106+r)*Math.cos(a),.224+(.083+r)*Math.sin(a),
          .339+.012*Math.sin(b)-side*.028*Math.cos(a),dark);
      }
      for(let l=0;l<18;l++)for(let j=0;j<6;j++){
        const a=start+l*6+j, b=start+((l+1)%18)*6+j;
        const next=j===5?-5:1;
        v.indices.push(a,a+next,b,b,a+next,b+next);
      }
      detail(head,side*.24,.238,.263,.03,.034,.124,dark);
    }
    detail(head,0,.246,.36,.082,.023,.021,dark);
  }
  for (let a of [-1, 1]) {
    detail(head, a * 0.124, 0.223, 0.296, 0.061, 0.089, 0.04, "293143", 12);
    detail(head, a * 0.124 + 0.008, 0.238, 0.315, 0.018, 0.019, 0.012, white);
    detail(head, a * 0.12, 0.306, 0.297, 0.088, 0.021, 0.025, hair);
    detail(head, a * 0.208, 0.158, 0.248, 0.073, 0.035, 0.021, n % 4 === 2 ? "aa644b" : "ec9680");
    if (doctor) {
      detail(spine, a * 0.103, 0.3, 0.164, 0.026, 0.19, 0.028, "284b5a");
      detail(spine, a * 0.083, 0.208, 0.189, 0.064, 0.068, 0.029, ink);
    }
  }
  detail(head, 0, 0.158, 0.32, 0.06, 0.05, 0.046, skin);
  detail(head, 0, 0.103, 0.307, 0.078, 0.019, 0.014, "93473b");
  detail(spine, -0.149, 0.165, 0.16, 0.125, 0.103, 0.047, white);
  detail(spine, -0.149, 0.18, 0.184, 0.095, 0.035, 0.015, doctor ? blue : mint);
  if (doctor) {
    detail(spine,0,.123,.186,.022,.36,.024,mint);
    detail(spine,.105,.185,.207,.071,.071,.029,"bce2ec");
    detail(spine,-.15,.14,.192,.063,.018,.012,ink);
    for(const a of [-1,1])detail(spine,a*.124,.362,.113,.146,.072,.087,trim);
  } else if(n%3===0){
    detail(spine,0,.359,0,.39,.13,.344,trim,14);
    detail(spine,.114,.273,.168,.101,.194,.062,trim);
  } else if(n%3===1) {
    detail(spine,0,.117,.18,.019,.406,.018,trim);
    for(let i=0;i<3;i++)detail(spine,.036,.244-.086*i,.195,.03,.03,.025,trim);
  }
  root.scaling.setAll(0.87);
  // Babylon uses left-handed face normals. Keep normal orientation consistent for both paths.
  B.VertexData.ComputeNormals(v.positions, v.indices, v.normals);
  const mesh = new B.Mesh("skin", sc);
  v.applyToMesh(mesh);
  mesh.material = bodyMaterial;
  mesh.skeleton = skeleton;
  mesh.parent = root;
  mesh.numBoneInfluencers = 4;
  skeleton.useTextureToStoreBoneMatrices = false;
  mesh.setBoundingInfo(new B.BoundingInfo(new V(-0.9, -0.3, -1.65), new V(0.9, 2.2, 1.65)));
  if (soft) root.raster = { mesh, v };
  orb(0, 0.01, 0, 0.8, 0.018, 0.62, "a2b9bf", root);
  let blend = 0,
    reach = 0,
    sit = 0;
  function turn(i, x, y = 0, z = 0) {
    joints[i].setRotationQuaternion(B.Quaternion.RotationYawPitchRoll(y, x, z), B.Space.LOCAL);
  }
  root.pose = (moving, working, waiting, dt, seated = false, lie = 0, rising = 0, rails = 0, counter = 0) => {
    if (soft) {
      const a = root.raster;
      const resting=!moving && !working && !rising && !rails && !lie && !counter &&
        blend<.015 && reach<.015 && Math.abs(sit-Number(!!seated))<.015;
      if(resting && a.resting && waiting===a.waiting && a.lastSample!=null &&
         dt>0 && g.t>=a.lastSample && g.t-a.lastSample<.14 && scale>.48 && tracking!==n) return;
      a.resting=resting;
      a.lastSample=g.t;
      if (!dt && a.time === g.t && a.waiting === waiting && a.lie === lie &&
          a.seated===seated && a.counter===counter && a.rails===rails) return;
      a.seated=seated;
      a.counter=counter;
      a.rails=rails;
      a.time = g.t;
      a.waiting = waiting;
      a.lie = lie;
      a.dirty = true;
    }
    let phase = g.t * 9 + n,
      slow = g.t * 2 + n,
      sine = Math.sin(phase),
      lerp = 1 - Math.exp(-12 * dt);
    blend += (Number(!!moving) - blend) * lerp;
    reach += (Number(!!working) - reach) * lerp;
    sit += (Number(!!seated) - sit) * (1 - Math.exp(-8 * dt));
    // Offset the idle cycles by visitor. Glance down, settle the arms on
    // the lap, shift a foot and lean forward before taking the first step.
    const cycle = g.t * 0.84 + 2.39 * n;
    const glance = waiting && !rising ? Math.max(0, Math.cos(cycle)) ** 4 : 0;
    const lean = 0.27 * Math.sin(Math.PI * rising) + 0.09 * glance;
    const rest = waiting ? sit : 0;
    const breath = Math.sin(slow * 1.6) * 0.008 * (1 - blend) * (1 - lie);
    // Keep the supporting sole on the floor, release the opposite heel
    // during forward swing. Both ankles stay level on double support.
    const swing=.52*sine*blend*(1-sit)*(1-lie)*(1-.46*rails);
    const drop=.53*(1-Math.cos(swing));
    joints[pelvis].setPosition(new V(0, .61+.103*sit-.47*lie-drop, .205*lie+.18*lean+.055*sit), B.Space.LOCAL);
    turn(pelvis, -Math.PI * 0.5 * lie, sine * 0.11 * blend*(1-rails));
    turn(spine, breath + lean + 0.025 * Math.cos(slow) + 0.09 * reach, -0.19 * sine * blend*(1-rails), 0.023 * sine * blend*(1-rails));
    turn(neck, reach * 0.11 + 0.23 * glance, Math.sin(slow * 0.54) * (waiting ? 0.34 : 0.21) * (1 - blend));
    turn(head, -0.115 * (1 - lie) + 0.042 * Math.sin(slow), 0, waiting ? 0.08 : 0);
    for (let j = 0; j < 2; j++) {
      let f = j ? 1 : -1,
        s = f * sine * blend,
        lift = Math.max(0, -Math.cos(phase) * f) * blend*(1-sit)*(1-lie),
        [a, b, c] = legs[j],
        [d, e, h] = arms[j];
      const thigh=f*swing-.47*lift;
      turn(a, thigh-1.48*sit);
      turn(b, .94*lift + 1.51*sit + rest*(.055+f*Math.sin(cycle)*.08));
      turn(c, -thigh-.83*lift);
      const handoff=counter*(doctor ? j===1 : j===0);
      if(handoff>0) {
        // Raise one hand to the tray. The other arm stays free.
        const tap=.042*Math.sin(slow*4);
        turn(d, -.52*reach*(1-handoff) - (1.92+tap)*handoff,0,f*.086);
        turn(e, -(.13+.83*reach)*(1-handoff)-.64*handoff);
        turn(h,.46*handoff);
        continue;
      }
      turn(d, -0.42*s*(1-rails) - 0.52*reach - rest*0.41 - 0.19*glance - 0.69*rails,
        -f*rest*0.18, f*(0.11 + 0.055*reach + 0.52*rails));
      turn(
        e,
        -0.13 -
          0.2 * blend*(1-rails) - 1.02 * rails -
          reach * (0.83 + 0.2 * Math.sin(2 * slow + f)) -
          rest * 0.67 - (j === 1 ? 0.88 * glance : 0),
        0, -f * (0.42 * rest + 0.28 * glance),
      );
      turn(h, 0.22 * reach * Math.sin(slow + f) + 0.16 * rest * Math.sin(cycle + f));
    }
    if (soft) {
      skeleton.prepare(true);
    }
  };
  root.pose(false, false, false, 0);
  cast.add(root);
  root.onDisposeObservable.add(() => {
    cast.delete(root);
    skeleton.dispose();
  });
  return root;
}
// The first three clinicians share the permanent front-clinic rigs.
function clinician(k,role,x,z){
  return {role,x,z,yaw:0,to:k<3?k:-1,path:[],hold:0,food:22+k*8,wc: k===1?90:48+k*6};
}
function validCrew(v){
  const a=v.crew;
  return a===undefined || (Array.isArray(a)&&between(a.length,3,9)&&a.every((m,k)=>
    m&&between(m.role,0,k<3?0:1)&&between(m.to,-3,v.rooms.length-1)&&
    (m.to<0||v.rooms[m.to]>=0)&&(k>=3||m.to===k||m.to<=-2)&&
    [m.food,m.wc,m.hold,m.yaw,m.x,m.z].every(n=>Number.isFinite(n)&&Math.abs(n)<500)&&
    Array.isArray(m.path)&&m.path.length<=32&&m.path.every(p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<40))));
}
const relief=[],jobs=["医生","护士"],signing=[1800,900],salary=[720,390];
function hireMobile(role){
  const k=g.crew.length;
  if(k>=9||!between(role,0,1)||!pay(signing[role]))return;
  g.crew.push(clinician(k,role,-1.75,5.9));
  g.crew[k].path=[[-1.75,.1]];
  sceneDirty=true;save();draw();toast(jobs[role]+fullName(71+k)+" 已到院");
}
function present(m,i){return m.to===i&&!m.path.length}
function doctorOnDuty(i){
  return i>=3||present(g.crew[i],i)||team(i).some(a=>a.type!==2&&(!a.shift||a.shift===period()))||g.crew.some((m,k)=>k>=3&&!m.role&&present(m,i));
}
function staffRoute(k,i){
  if(i===-1)return [[-4+(k-3)*1.21,1.62]];
  if(i<0){
    const x=i===-2?-11.76:-14.61;
    return [[-9.94,.04],[-9.94,2.24],[x,2.24],[x,4.16]];
  }
  const x=doorX(i);
  if(k<3)return [[x,-.39],[x,-1.84],[x-.87,-2.69],[x-1.92,-2.84],[x-1.92,-4.55],[x-.15,-4.43]];
  return [[x,-.39],[x+(g.crew[k].role?-.34:.34),-1.71]];
}
function sendCrew(m,k,to){
  const out=staffRoute(k,m.to).reverse().slice(1);
  if(m.to===-1)out.push([m.x,.06]);
  const into=staffRoute(k,to);
  if(to===-1)into.unshift([into[0][0],.06]);
  m.path=out.concat(into);m.to=to;m.hold=to===-2?6:to===-3?4:3;
}
function rounds(dt){
  for(const [k,m] of g.crew.entries()){
    m.food=Math.min(120,m.food+dt*.42);
    m.wc=Math.min(120,m.wc+dt*.52);
    if(m.path.length){
      const [x,z]=m.path[0],dx=x-m.x,dz=z-m.z,d=Math.hypot(dx,dz);
      if(d>.001)m.yaw=Math.atan2(dx,dz);
      const f=Math.min(1,dt*2.65/(d||1));
      m.x+=dx*f;m.z+=dz*f;
      if(d<=dt*2.65)m.path.shift();
      continue;
    }
    if(m.hold>0){m.hold-=dt;if(m.to<0)continue}
    if(m.to< -1){
      if(m.to===-2)m.food=0;else m.wc=0;
      sendCrew(m,k,k<3?k:-1);continue;
    }
    const busy=m.to>=0&&g.p.some(p=>p.slot===m.to&&p.task>0);
    const need=m.wc>=m.food?-3:-2;
    if(Math.max(m.wc,m.food)>=100&&!busy&&!g.crew.some(a=>a.to===need)){
      sendCrew(m,k,need);continue;
    }
    if(k<3||busy||m.hold>0)continue;
    let best=-1,score=0;
    g.rooms.forEach((r,i)=>{
      if(r<0||g.crew.some((a,j)=>j>=3&&a!==m&&a.to===i&&a.role===m.role))return;
      const count=queue(i).length;
      if(!count)return;
      const cover=!m.role&&i<3&&!present(g.crew[i],i);
      const weight=(cover?50:0)+count+(i===m.to?1.5:0)-Math.abs(doorX(i)-m.x)*.018;
      if(weight>score){score=weight;best=i}
    });
    if(best===-1&&m.to===-1&&m.z<1){m.path=[[-4+(k-3)*1.21,.1],...staffRoute(k,-1)];continue}
    if(best!==m.to)sendCrew(m,k,best);else m.hold=.6;
  }
}
function crewStatus(m){
  const destination=m.to>=0?names[g.rooms[m.to]]:["待命区","员工餐厅","洗手间"][-1-m.to];
  return m.path.length?"前往"+destination:m.to===-2?"用餐中":m.to===-3?"如厕中":m.to===-1?"待命":destination+" · "+(queue(m.to).length?"接诊":"值班");
}
function mobileUI(row,act){
  return row("机动招聘 · "+(g.crew.length-3)+"/6",act("员工区","focusLounge()"))+
    (g.crew.length>=9?"":jobs.map((job,r)=>row(job+"<small>日薪 ¥"+salary[r]+(r?" · 协助诊疗":" · 可独立替班")+"</small>",act("招聘"+job+" ¥"+signing[r],"hireMobile("+r+")"))).join(""))+
    "<p>机动医护按候诊人数跨科支援。前三间诊室的主班会轮休，护士需配合医生接诊。</p>"+
    g.crew.map((m,k)=>row((k<3?"主班":"机动")+jobs[m.role]+" "+fullName(71+k)+" · "+crewStatus(m)+
      "<small>饥饿 "+Math.floor(Math.min(100,m.food))+"%　如厕 "+Math.floor(Math.min(100,m.wc))+"%</small>",act("跟随","release();follow("+(-100-k)+")"))).join("");
}
function focusLounge(){
  release();closePanel();tx=-12.6;tz=3.65;az=.22;scale=.46;view();
}
function poseCrew(m,k,dt){
  const actor=k<3?staff[k]:(relief[k]??=human(m.role?"259eaf":white,19+k,true));
  actor.position.set(m.x,.38,m.z);
  const walking=!!m.path.length,eating=!walking&&m.to===-2;
  actor.rotation.y=walking?m.yaw:m.to>=0?Math.PI:0;
  actor.pose(walking,eating||(!walking&&m.to>=0&&queue(m.to).length),false,dt,eating);
}
function staffLounge(){
  box(-12.8,.08,4,6.5,.46,5,"97abb3");
  for(let j=0;j<6;j++)for(let l=0;l<5;l++)surface("stone",-10.1-j,.31,2+l,.99,.04,.99,j<4?"f9e6c8":"c0dfed");
  wall(-15.92,4,.12,4.94,blue,1.25);
  wall(-13.37,4.83,.13,3.25,mint,1.52);
  wall(-15.5,3.2,.83,.12,blue,1.5);
  wall(-14.61,6.35,2.56,.12,blue,.7);
  sculpt("casing","glaze",-14.61,.93,5.66,.77,1.13,.32,white);
  orb(-14.61,.67,5.19,.83,.58,1.08,white);
  orb(-14.61,.94,5.17,.56,.06,.72,"78b4c7");
  chair(-11.76,4.16,mint);
  tube(-11.76,.83,5.02,.21,.95,.21,ink);
  sculpt("tray","oak",-11.76,1.27,5.02,1.84,.15,.91,wood);
  const meals=batch.length;
  tube(-11.76,1.37,4.9,.59,.043,.59,white);
  for(const j of [-1,0,1])orb(-11.76+j*.14,1.43,4.9,.2,.15,.24,["6bb758","ffc45b","ed7458"][j+1]);
  tube(-11.22,1.49,5,.23,.31,.23,mint);
  for(const m of batch.slice(meals))m.deskTop=true;
  plant(-10.18,5.87);
  merge();tag("员工餐厅",-11.76,2,5.34);tag("洗手间",-14.61,2,5.34);
}

if(!campusEnabled)centers.forEach((_, i) => room(i));
const receptionists = campusEnabled?[]:[-1, 1].map((i) => {
  let m = human(mint, i + 4, true);
  m.position.set(i * 1.1, 0.34, 2.77);
  return m;
});
if(!campusEnabled){tag("挂号接待", 0, 2.2, 3.6);
wingBase();staffLounge()}
let people = new Map();
const seats = [];
for (let j of [1, -1]) for (let z of [3.1, 4.8]) for (let x of [3.7, 4.65, 5.6]) seats.push({ x: x * j, z });
for (let j = 0; j < 5; j++) for (let k of [-1, 0, 1]) seats.push({ x: -12.5 - 4 * j + k * 0.83, z: 1.14 });
// Preserve the original 27 indices for in-progress visits from older saves.
for (const side of [1, -1]) for (const z of [3.1, 4.8])
  for (const x of [6.55, 7.5]) seats.push({ x: side * x, z });

function aisle(seat) {
  return seat.x < -10 ? [[seat.x, 0.15]] :
    [[Math.sign(seat.x) * 2.94, 0.24], [Math.sign(seat.x) * 2.94, seat.z - 0.84], [seat.x, seat.z - 0.84]];
}
// Waiting places are reserved until admission. A change of queue rank should
// not send the entire line across the doorway.
function queuePlaces(i) {
  const x = doorX(i), center = centers[i], half = planned(i) ? planned(i).w/2 : i < 4 ? 2.3 : g.wing[i].w / 2;
  const spots = [];
  for (let n = 1; n <= 4; n++) {
    for (const side of [-1, 1]) {
      const candidate = x + n * side * (i < 4 && !planned(i) ? 0.82 : 0.71);
      if (Math.abs(candidate - center) <= half - 0.35) spots.push(candidate);
      if (spots.length === 4) return spots;
    }
  }
  return spots;
}
function waitingTarget(p, i) {
  const spots = queuePlaces(i);
  if (p.place == null || p.place >= spots.length) {
    const used = new Set(g.p.filter(a => a.slot === i).map(a => a.place));
    p.place = spots.findIndex((_, k) => !used.has(k));
    if (p.place < 0) {
      delete p.place;
      return [doorX(i), 0.32];
    }
  }
  return [spots[p.place], -0.68];
}
function markPlaces(i, color) {
  for (const x of queuePlaces(i)) {
    box(x, 0.34, -0.68, 0.52, 0.012, 0.44, white);
    for (const side of [-1, 1])
      box(x + side * 0.086, 0.353, -0.68, 0.095, 0.012, 0.23, color);
  }
}
function seatRoute(p, i, q, x, dt) {
  // At the main junction take a direct route to a seat instead of walking
  // to the clinic door and doubling back through the queue.
  if (q >= 5 && p.seat == null && !p.called &&
      (!p.path.length || (i < 4 && p.path.length === 1 && p.z >= -0.39))) {
    const taken = new Set(g.p.map(a => a.seat));
    let best = Infinity;
    seats.forEach((a, n) => {
      if (taken.has(n) || (i >= 4) !== (a.x < -10)) return;
      const score = Math.abs(x - a.x) + a.z * 0.75;
      if (score < best) {
        best = score;
        p.seat = n;
      }
    });
    if (p.seat != null) {
      const a = seats[p.seat];
      const via = aisle(a);
      if (i < 4 && Math.abs(p.x - via[0][0]) < 0.28) via.shift();
      p.path = [...via, [a.x, a.z - 0.1]];
    }
  }
  if (p.seat == null) return;
  const a = seats[p.seat];
  if (q < 4 && !p.called) {
    p.called = true;
    p.rise = p.sitting ? 0.48 : 0;
    p.sitting = false;
    // Retrace only the portion already walked if the call came en route.
    const route = aisle(a);
    const passed = Math.max(0, route.length + 1 - p.path.length);
    const lane = i >= 4 ? 0.18 : x > route[0][0] ? 0.82 : 0.09;
    route[0][1] = lane;
    p.path = [...route.slice(0, passed).reverse(), [x, lane]];
    if (!p.rise) delete p.seat;
  }
  if (p.called) {
    if (p.rise > 0) {
      p.rise = Math.max(0, p.rise - dt);
      p.walk = false;
      return true;
    }
    // Legacy saves may have a call flag but no return leg yet.
    if (!p.path.length) p.path = [...aisle(a).reverse(), [x, 0.18]];
    if (Math.hypot(p.x - a.x, p.z - a.z) > 0.64) delete p.seat;
  } else if (!p.path.length) {
    if (Math.hypot(p.x - a.x, p.z - a.z + 0.1) > 0.03) {
      p.path.push([a.x, a.z - 0.1]);
      return;
    }
    p.x = p.routeX = a.x;
    p.z = p.routeZ = a.z - 0.1;
    p.walk = false;
    p.rot = Math.PI;
    p.sitting = true;
    return true;
  }
}

// Split opposing flows before resolving close pairs. Never displace a patient
// from a chair, treatment station or settled queue position.
function separateWalkers(dt) {
  const list = g.p;
  for (let pass = 0; pass < 2; pass++) {
    let changed = false;
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (!a.walk) continue;
      for (let j = 0; j < list.length; j++) {
        const b = list[j];
        if (j >= i && b.walk) continue;
        let dx = a.x - b.x;
        if (Math.abs(dx) >= 0.69) continue;
        let dz = a.z - b.z;
        const sq = dx * dx + dz * dz;
        if (sq >= 0.69 ** 2) continue;
        const d = Math.sqrt(sq);
        if (d < 0.0001) { dx = 1; dz = 0; }
        else { dx /= d; dz /= d; }
        const gap = 0.69 - d;
        // A narrow head-on approach needs a tangent to break symmetry.
        const slide = !pass && d > 0.3 ? Math.min(dt * 1.6, gap * 0.6) : 0;
        const x = dx * gap - dz * slide, z = dz * gap + dx * slide;
        const share = b.walk ? 0.5 : 1;
        a.x += x * share;
        a.z += z * share;
        if (b.walk) {
          b.x -= x * share;
          b.z -= z * share;
        }
        changed = true;
      }
    }
    if (!changed) break;
  }

  // Constrain lateral steering in narrow passages. Otherwise a line of
  // occupied seats can trap a walker on the wrong side of the aisle.
  for (const p of list) {
    if (!p.walk || p.routeX == null) continue;
    const dx = p.x - p.routeX, dz = p.z - p.routeZ;
    const dist = Math.hypot(dx, dz);
    const limit = p.routeZ < -1 && p.indoor ? .14 : !p.path.length && p.seat != null && !p.called ? 0.018 :
      p.routeZ > -0.9 && p.routeZ < 1.4 ? 0.6 : 0.43;
    if (dist > limit) {
      p.x = p.routeX + dx * limit / dist;
      p.z = p.routeZ + dz * limit / dist;
    }
  }
}
const candidates = [
  ["林清", "全科骨干", 1200, 550, 1, "全天协作"],
  ["周然", "资深医师", 2100, 840, 1.45, "接诊加快"],
  ["许知遥", "专科助理", 800, 340, 0.7, "节约成本"],
];


function team(i) {
  let a = (g.roster[i] ??= []);
  while (a.length < g.levels[i] - 1) a.push({ type: 0, shift: 0 });
  return a;
}
function period() {
  return g.t % 240 < 120 ? 1 : 2;
}
function power(i) {
  if(!doctorOnDuty(i))return 0;
  return (
    (i<3&&!present(g.crew[i],i)?0:1) + g.crew.reduce((sum,m,k)=>sum+(k>=3&&present(m,i)?(m.role ? .52 : 1):0),0) +
    team(i).reduce(
      (n, a) => n + (a.shift === 0 ? 1 : a.shift === period() ? 1.7 : 0) * candidates[a.type][4],
      0,
    )
  );
}
function wage(i) {
  return 550 + team(i).reduce((s, a) => s + candidates[a.type][3], 0);
}
function payroll() {
  return g.rooms.reduce((sum, r, i) => sum + (r >= 0 ? wage(i) : 0), 0)+g.crew.slice(3).reduce((s,m)=>s+salary[m.role],0);
}
function refundStaff(i) {
  let cost = team(i).reduce((s, a) => s + candidates[a.type][2], 0);
  delete g.roster[i];
  return cost;
}
function shift(i, j, slot) {
  let a = team(i)[j];
  if (!a) return;
  a.shift = slot;
  save();
  draw();
}
function staffName(i, j, k) {
  return j === 0 && i === 0 ? candidates[k][0] : fullName(40 + i * 8 + j * 3 + k);
}
function recruit(i, type) {
  if (g.rooms[i] < 0 || g.levels[i] >= 3 || !pay(candidates[type][2])) return;
  team(i).push({ type, shift: 0 });
  g.levels[i]++;
  save();
  openPanel("排班", i);
  toast(staffName(i, g.levels[i] - 2, type) + " 已入职");
}
function activity() {
  let d = g.base;
  return {
    day: (g.day || 0) + 1,
    done: g.done - d.done,
    gain: g.earned - d.earned,
    expense: g.spent - d.spent,
    lost: g.lost - d.lost,
    wait: Math.round(d.wait / Math.max(1, d.number)),
  };
}
const programs = [
  ["常规门诊", "自然客流，按标准定价。", 4.7, 1, 0],
  ["社区义诊", "客流提高 34%，每次收费减少 25%。完成 50 人且分流不超过 2 人可获补贴 ¥6,000。", 3.5, 0.75, 0],
  ["预约专场", "客流减少 25%，每次收费增加 20%。预约系统每日支出 ¥900。", 6.27, 1.2, 900],
  ["检验开放日", "新增患者均安排一次检验复诊。检验科每次额外收入 ¥180。", 4.7, 1, 650],
];

function arrange(k) {
  g.tomorrow = k;
  save();
  draw();
  toast("次日计划已保存");
}
function planDay(act, row) {
  return (
    '<div class="focus"><small>明天 · 第 ' +
    ((g.day || 0) + 2) +
    " 天</small><h2>" +
    programs[g.tomorrow][0] +
    "</h2><p>次日 08:00 自动生效，之后恢复常规门诊。</p></div>" +
    programs
      .map(
        ([name, desc, interval, factor, cost], i) =>
          "<div class=row><div><b>" +
          name +
          "</b><p>" +
          desc +
          (i === 3 ? " 每日成本 ¥650。" : "") +
          "</p></div>" +
          (i === g.tomorrow ? "<b class=chosen>已选</b>" : act("选择", "arrange(" + i + ")")) +
          "</div>",
      )
      .join("") +
    act("返回运营", "openPanel('运营')")
  );
}
function serviceFee(r) {
  return Math.round(fees[r] * programs[g.today][3]) + (g.today === 3 && r === 1 ? 180 : 0);
}
// Three complete business days per challenge. No counters from the day
// of enrolment count toward a result, even when joining just before close.
const challenges = [
  ["社区接力", "第二天客流增加约 25%。提前增派全科支援，减少满员分流。", 6000],
  ["检验协作", "每隔一位新患者安排检验和复诊。注意全科和检验科的双重压力。", 8400],
  ["专科联诊", "每隔一位新患者优先转至已开设的专科，按科目轮转。至少开设两种专科。", 10800],
];

function validProject(c, finished) {
  return c && between(c.kind,0,2) && between(c.level,1,3) && Number.isSafeInteger(c.start) &&
    c.start >= 2 && Array.isArray(c.counts) && c.counts.length === 12 &&
    [...c.counts,c.done,c.lost,c.arrived].every(n => Number.isSafeInteger(n) && n >= 0) &&
    (!finished || typeof c.won === "boolean");
}
function specialtyTypes() {
  return [...new Set(g.rooms.filter(r => r >= 4))].sort((a,b) => a-b);
}
function challengeDay(c = g.project) {
  return c ? (g.day || 0) + 2 - c.start : 0;
}
function objectives(c) {
  const n = c.level - 1;
  if (c.kind === 0) return [["完成就诊",c.done,112 + n*18], ["满员分流",c.lost,10 - n*4,true]];
  if (c.kind === 1) return [["检验人次",c.counts[1],68 + n*12], ["完成就诊",c.done,100 + n*15]];
  const visits = c.counts.slice(4);
  return [["专科人次",visits.reduce((a,b)=>a+b,0),54 + n*15],
    ["达标科目（各 ≥ " + (12+n*4) + " 人次）",visits.filter(v=>v>=12+n*4).length,2]];
}
function prize(c) {
  return challenges[c.kind][2] + (c.level - 1)*3000;
}
function offer(kind) {
  return {kind, level:Math.min(3,g.wins[kind]+1), start:(g.day || 0)+2,
    done:0, lost:0, arrived:0, counts:Array(12).fill(0)};
}
function signProject(kind, start) {
  if (!between(kind,0,2) || g.project || conflict || mode !== "确认挑战" || selected !== kind) return;
  const c = offer(kind);
  if (start !== c.start) {
    draw();
    return toast("已跨日，请核对新的开始日期");
  }
  if (kind === 2 && specialtyTypes().length < 2) return toast("请先开设两种专科");
  g.project = c;
  if (!save()) {
    delete g.project;
    return toast("未能保存，本次未报名");
  }
  openPanel("三日挑战");
  toast("已报名 · 第 " + c.start + " 天开始");
}
function finishProject(day) {
  const c = g.project;
  if (!c || day < c.start + 2) return 0;
  c.won = objectives(c).every(([,value,goal,max]) => max ? value <= goal : value >= goal);
  g.lastProject = c;
  delete g.project;
  if (!c.won) return 0;
  g.wins[c.kind]++;
  const bonus = prize(c);
  g.money += bonus;
  g.earned += bonus;
  g.reward += bonus;
  return bonus;
}
function challengeLink(row, act) {
  const c = g.project;
  const label = c ? challenges[c.kind][0] + " · " + (challengeDay() > 0 ? challengeDay() + "/3" : "明日开始")
    : g.lastProject ? "上期" + (g.lastProject.won ? "达标" : "未达标") : "三日挑战";
  return row(label, act(c ? "查看进度" : g.lastProject ? "三日挑战" : "选择挑战", "openPanel('三日挑战')"));
}
function projectCard(c, status) {
  const [name,desc] = challenges[c.kind];
  const live = status !== "报名";
  const parts = objectives(c).map(([label,value,goal,max]) => {
    const target = (max ? "≤ " : "≥ ") + goal;
    const met = max ? value <= goal : value >= goal;
    return '<div class="criterion"><span>' + label + '</span><b>' +
      (live ? (met ? "✓ " : "") + value + (max ? " / 上限 " : " / ") + goal : target) + '</b></div>' +
      (live && !max ? '<progress value="' + Math.min(goal,value) + '" max="' + goal + '"></progress>' : "");
  }).join("");
  const breakdown = c.kind === 2 && live ? c.counts.map((v,r) =>
    r >= 4 && (v || g.rooms.includes(r)) ? names[r] + " " + v : "").filter(Boolean).join(" · ") : "";
  return '<div class="challenge"><small>' + status + "　·　" + ["基础","进阶","精英"][c.level-1] +
    '　·　第 ' + c.start + "–" + (c.start+2) + ' 天</small><h3>' + name + '</h3>' +
    (status === "上期达标" || status === "上期未达标" ? "" : '<p>' + desc + '</p>') + parts +
    (breakdown ? '<p>' + breakdown + '</p>' : "") +
    '<strong>' + (c.won === false ? "未获奖励" : (c.won ? "已到账" : "达标奖励") + " ¥" + prize(c).toLocaleString()) +
    '</strong></div>';
}
function projectsUI(act) {
  const c = g.project;
  if (c) {
    const d = challengeDay();
    return projectCard(c,d ? "第 " + d + " / 3 天" : "明日开始") +
      '<p>最后一天 20:00 自动结算。就诊按完成时间计入，科室按实际服务人次计入。</p>' +
      act("候诊调度","openPanel('候诊调度')") + " " + act("安排明天","openPanel('运营计划')") +
      '<h4>历次达标</h4>' + challenges.map(([name],i)=>name + " × " + g.wins[i]).join("　");
  }
  return (g.lastProject ? projectCard(g.lastProject,g.lastProject.won ? "上期达标" : "上期未达标") : "") +
    '<p>任选一项，明天开始。每项首次和第二次达标后提高难度，最高为精英。</p>' +
    challenges.map(([name,desc],i) => {
      const o = offer(i);
      return '<div class="row"><strong><span>' + name + ' · ' + ["基础","进阶","精英"][o.level-1] +
        '<small>奖励 ¥' + prize(o).toLocaleString() + ' · 已达标 ' + g.wins[i] + ' 次</small></span></strong>' +
        act("查看条件","openPanel(&quot;确认挑战&quot;,"+i+")") + '</div>';
    }).join("");
}
function confirmProjectUI(i, act) {
  const c = offer(i);
  return projectCard(c,"报名") +
    '<p>报名免费，三天内不能改选。客流变化会影响正常经营，未达标不扣款。最后一天 20:00 自动结算。</p>' +
    act("返回","openPanel('三日挑战')") + " " + (i === 2 && specialtyTypes().length < 2 ?
      act("建造专科","openPanel('建造')") : act("确认报名","signProject("+i+","+c.start+")"));
}
function cleanScore(i){return 100-(g.soil[i]||0)}
function hygiene(){
  const rooms=g.rooms.flatMap((r,i)=>r<0?[]:[cleanScore(i)]);
  return Math.round(rooms.reduce((a,b)=>a+b,0)/rooms.length);
}
function hasBin(i){return (planned(i)||g.wing[i])?.furniture?.some(p=>p.kind===6)}
function collectWaste(i){
  const gain=[1,3,4,6].includes(g.rooms[i])?4:3;
  g.soil[i]=Math.min(100,(g.soil[i]||0)+(hasBin(i)?gain-2:gain));
}
function cleanRoom(i,auto=false){
  if(g.rooms[i]<0||!g.soil[i]||stalePage())return;
  const fee=auto?95:75;
  if(g.money<fee){if(!auto)toast("保洁预算不足");return}
  const old=g.soil[i];
  pay(fee);g.soil[i]=0;g.cleanSpend+=fee;
  if(!auto){
    if(!save()){
      g.money+=fee;g.spent-=fee;g.cleanSpend-=fee;g.soil[i]=old;
      return toast("保存失败，已退回清扫费");
    }
    draw();toast(names[g.rooms[i]]+"已清扫 · 洁净度 100");
  }
  invalidateScene();
}
function contractCleaning(){
  if(stalePage())return;
  g.patrol=!g.patrol;
  if(!save()){g.patrol=!g.patrol;return toast("无法保存巡检设置")}
  draw();
}
function inspectWard(){
  if(!g.patrol)return;
  let worst=-1;
  g.rooms.forEach((r,i)=>{
    if(r>=0&&cleanScore(i)<75&&(worst<0||cleanScore(i)<cleanScore(worst)))worst=i;
  });
  if(worst>=0)cleanRoom(worst,true);
}
function sanitationUI(row,act){
  return '<div class="focus"><small>全院平均洁净度</small><h2>'+hygiene()+' / 100</h2>'+
    '今日清扫支出 ¥'+g.cleanSpend+'</div>'+
    row("保洁巡检 · 每次 ¥95",act(g.patrol?"停用巡检":"开启巡检","contractCleaning()"))+
    '<p>每 30 个游戏分钟检查一次，优先清扫低于 75 分且最脏的科室。预算不足时暂停。每天打烊后基础保洁恢复 35 分。</p>'+
    g.rooms.map((r,i)=>r<0?"":row('<span>'+names[r]+' · '+cleanScore(i)+
      '<meter min="0" max="100" low="55" high="75" optimum="100" value="'+cleanScore(i)+'"></meter><small>'+
      (hasBin(i)?"已安装分类桶":"每次接诊 −"+([1,3,4,6].includes(r)?4:3))+'</small></span>',
      g.soil[i]?act("清扫 ¥75","cleanRoom("+i+")"):"已清洁")).join("")+
    '<p>低于 55 分时门口出现污迹。全院低于 80 分会影响星级。布置分类桶可让每次接诊少扣 2 分，同室不叠加。</p>';
}
let dirtMeshes=[],dirtKey="";
function drawDirt(){
  const dirty=g.rooms.flatMap((r,i)=>r>=0&&cleanScore(i)<55?[doorX(i)]:[]);
  const key=dirty.join("/");
  if(key===dirtKey)return;
  dirtKey=key;
  for(const m of dirtMeshes)m.dispose();
  for(const x of dirty){
    for(const [dx,z,size] of [[.15,-.42,.32],[-.14,-.28,.17],[.32,-.19,.12]]){
      const spot=tube(x+dx,.364,z,size,.016,size*.7,"ab8055");
      spot.rotation.y=.36;
    }
  }
  const pending=sceneDirty;
  dirtMeshes=merge();
  sceneDirty=pending;
}


function settle(day) {
  const ending = g.project && day === g.project.start+2;
  const payout = finishProject(day);
  let grant = g.today === 1 && activity().done >= 50 && activity().lost <= 2 ? 6000 : 0;
  g.money += grant;
  g.earned += grant;
  g.reward += grant;
  let extra = programs[g.today][4];
  g.money -= extra;
  g.spent += extra;
  let wageBill = payroll();
  g.spent += wageBill;
  g.money -= wageBill;
  let a = activity();
  a.cleanSpend=g.cleanSpend;a.hygiene=hygiene();g.cleanSpend=0;
  for(const k of Object.keys(g.soil))g.soil[k]=Math.max(0,g.soil[k]-35);
  a.payroll = wageBill;
  a.program = g.today;
  a.grant = grant;
  if (ending) a.payout = payout;
  g.today = g.tomorrow;
  g.tomorrow = 0;
  g.records.unshift(a);
  g.records.length = Math.min(7, g.records.length);
  g.day = day;
  g.base = { done: g.done, earned: g.earned, spent: g.spent, lost: g.lost, wait: 0, number: 0 };
  if (ending) {
    save();
    toast(challenges[g.lastProject.kind][0] + (payout ? "达标 · 奖励 ¥" + payout : "未达标 · 在运营中查看结果"),5000);
    return;
  }
  toast("第 " + day + " 天结余 ¥" + (a.gain - a.expense) + " · " + programs[g.today][0], 3800);
}
const milestones = [
  ["开门迎诊", "完成 5 次就诊。点击右下角倍速可加快时间。", 5, () => g.done, 900, "患者"],
  [
    "缓解拥堵",
    "为全科诊室再招聘一名员工，分担问诊工作。",
    2,
    () => Math.max(...g.rooms.map((r, i) => (r === 0 ? g.levels[i] : 0))),
    1800,
    "人员",
  ],
  ["走出门诊楼", "点建造，在西翼画墙、留门并配齐设备。", 1, () => Object.keys(g.wing).length, 2400, "建造"],
  [
    "舒适候诊",
    "在西翼添置家具，让全院舒适度达到 3。",
    3,
    () => Object.values(g.wing).reduce((n, d) => n + comfort(d.furniture), comfort(g.annex?.furniture)),
    1200,
    "布置",
  ],
  ["建立口碑", "累计完成 50 次就诊。观察全科队列并安排支援。", 50, () => g.done, 2800, "运营"],
  [
    "优质服务",
    "完成一个全天接诊至少 30 人、满员分流不超过 2 人的营业日。",
    1,
    () => Number(g.records.some((a) => a.done >= 30 && a.lost <= 2)),
    4000,
    "运营",
  ],
];
function mission() {
  let index = g.career;
  if (index < milestones.length) return milestones[index];
  let quota = 30 + 5 * ((index - milestones.length) % 5);
  return [
    "社区合作 " + (index - milestones.length + 1),
    "本期再完成 " + quota + " 人次就诊。提升接诊效率可缩短履约时间。",
    quota,
    () => g.done - g.contract,
    quota * 40,
    "运营",
  ];
}
function claim(index) {
  let m = mission();
  if (index !== g.career || m[3]() < m[2]) return;
  g.career++;
  g.earned += m[4];
  g.money += m[4];
  g.reward += m[4];
  g.contract = g.done;
  save();
  draw();
  toast("已到账 ¥" + m[4]);
}
function goalUI(act, row) {
  let [title, hint, target, read, bonus, link] = mission(),
    value = Math.min(target, read());
  return (
    '<div class="focus"><small>松林院区　/　' +
    (g.career < 6 ? "第 " + (g.career + 1) + " 章" : "社区委托") +
    "</small><h2>" +
    title +
    "</h2><p>" +
    hint +
    '</p><progress value="' +
    value +
    '" max="' +
    target +
    '"></progress>' +
    row(
      value + " / " + target + "　奖励 ¥" + bonus,
      value === target
        ? act("领取奖励", "claim(" + g.career + ")")
        : act("前往" + link, "openPanel('" + link + "')"),
    ) +
    "</div>" +
    row("洁净度 "+hygiene()+" / 100",act("环境卫生","openPanel(&quot;环境卫生&quot;)")) +
    challengeLink(row,act) +
    milestones
      .map((m, i) => row(m[0], i < g.career ? "✓ 已完成" : i === g.career ? "进行中" : "待解锁"))
      .join("")
  );
}
function crewUI(row, act) {
  return (
    mobileUI(row,act)+"<p>每间科室配一位主班医生。招聘支援人员后，可选择全天协作或集中支援高峰。</p>" +
    row((period() === 1 ? "上午班" : "下午班") + " · 日薪总额", "¥" + payroll()) +
    g.rooms
      .map((r, i) =>
        r < 0
          ? ""
          : row(
              "<span>" +
                names[r] +
                " · " +
                g.levels[i] +
                " 人 · 机动 " + g.crew.slice(3).filter(m=>present(m,i)).length+"<small>队列 " +
                queue(i).length +
                " 人 · 产能 ×" +
                power(i).toFixed(2) +
                "</small></span>",
              act("排班", "openPanel(&quot;排班&quot;," + i + ")"),
            ),
      )
      .join("")
  );
}
function rosterUI(i, act, row) {
  return (
    row(names[g.rooms[i]], "日薪 ¥" + wage(i)) +
    "<p>主班轮休时，在岗的骨干和资深医师可替班。支援可选全天、上午（8–14 时）或下午（14–20 时）。集中班次效率为全天的 1.7 倍，其他时段仅交接。</p>" +
    team(i)
      .map(
        (a, j) =>
          "<b>" +
          staffName(i, j, a.type) +
          " · " +
          candidates[a.type][1] +
          '</b><div class="segment">' +
          ["全天", "上午", "下午"]
            .map(
              (v, k) =>
                '<button class="' +
                (k === a.shift ? "active" : "") +
                '" onclick="shift(' +
                i +
                "," +
                j +
                "," +
                k +
                ')">' +
                v +
                "</button>",
            )
            .join("") +
          "</div>",
      )
      .join("") +
    (g.levels[i] < 3
      ? "<h4>招聘支援 · 最多两位</h4>" +
        candidates
          .map(([n, t, c, w, b], k) =>
            row(
              "<span>" +
                staffName(i, team(i).length, k) +
                " · " +
                t +
                "<small>日薪 ¥" +
                w +
                " · 产能 +" +
                Math.round(b * 100) +
                "%</small></span>",
              act("聘用 ¥" + c, "recruit(" + i + "," + k + ")"),
            ),
          )
          .join("")
      : "<p>当班岗位已满。</p>") +
    act("全部科室", "openPanel('人员')")
  );
}
function finances(row, act) {
  let a = activity(),
    y = g.records[0];
  return (
    row("本机进度", act("存档管理", "showVault()")) +
    row("洁净度 "+hygiene()+" / 100",act("环境卫生","openPanel(&quot;环境卫生&quot;)")) +
    challengeLink(row,act) +
    row("今日 · " + programs[g.today][0], act("安排明天", "openPanel('运营计划')")) +
    '<div class="focus"><small>今日净现金流 · 未结算工资 ¥' +
    payroll() +
    "</small><h2>¥" +
    (a.gain - a.expense).toLocaleString() +
    "</h2>" +
    row("已完成 " + a.done + " 人", "平均候诊 " + a.wait + " 秒") +
    "</div>" +
    row("累计完成 / 满员分流", g.done + " / " + g.lost + " 人") +
    row("诊疗收入", "¥" + (g.earned - g.reward)) +
    row("奖励收入", "¥" + g.reward) +
    row("建设、人事及保洁", "¥" + g.spent) +
    (y
      ? "<h4>近七日结算</h4>" +
        drawTrends() +
        g.records
          .map((d) =>
            row(
              "<span>第 " +
                d.day +
                " 天 · " +
                d.done +
                " 人<small>" +
                programs[d.program || 0][0] +
                (Number.isFinite(d.hygiene)?" · 洁净 "+d.hygiene+" · 清扫 ¥"+d.cleanSpend:"") +
                (d.grant ? " · 补贴 ¥" + d.grant : "") +
                (d.payout ? " · 挑战 ¥" + d.payout : d.payout === 0 ? " · 挑战未达标" : "") +
                "</small></span>",
              "¥" + (d.gain - d.expense),
            ),
          )
          .join("")
      : "<p>首份日报将在 20:00 生成。</p>") +
    "<p>一个营业日为 4 分钟（1×）。每 5 秒本机自动保存。</p>" +
    act(g.audio ? "音效已开" : "音效已关", "toggleSound()") +
    " " +
    act("立即存档", "toast(save()?'已保存到本机':conflict?'请先另存进度':'写入失败，请检查存储空间')")
  );
}

function add() {
  let id = g.count++,
    special = 4 + (id % 8);
  const c = challengeDay() > 0 ? g.project : null;
  const referral = c && c.arrived++ % 2 === 0;
  if (referral && c.kind === 2) {
    const types = specialtyTypes();
    if (types.length) special = types[Math.floor(c.arrived / 2) % types.length];
  }
  const plan = [
      -1,
      ...(special === 5 && g.rooms.includes(5) ? [5] : [0]),
      ...(special !== 5 && g.rooms.includes(special) ? [special] : []),
      ...(g.today === 3 || id % 3 === 1 || (referral && c.kind === 1) ? [1, 0] : []),
      ...(id % 4 === 3 && g.rooms.includes(3) ? [3] : [2]),
      -2,
    ];
  g.p.push({ id, x: 1, z: 6.8, plan, stage: 0, slot: null, wait: 0, task: 0, path: [] });
}
function next(p) {
  let old = p.slot,
    r = p.plan[p.stage],
    i = r;
  if (r >= 0)
    i = g.rooms
      .map((v, k) => (v === r ? k : -1))
      .filter((v) => v >= 0)
      .sort((a, b) => (queue(a).length + 1) / power(a) - (queue(b).length + 1) / power(b))[0];
  delete p.place;
  delete p.duration;
  delete p.rise;
  delete p.routeX;
  delete p.routeZ;
  p.called = false;
  p.sitting = false;
  delete p.seat;
  p.slot = i;
  p.order = ++g.seq;
  p.wait = 0;
  p.task = 0;
  p.path =
    p.stage === 0
      ? [[1, 4.5]]
      : p.stage === 1
        ? [
            [2.95, 4.45],
            [2.95, 0.15],
          ]
        : [[p.x, 0.2]];
  delete p.indoor;
  if (planned(old))p.path=[...routeInside(planned(old)).reverse(),[doorX(old),.2]];
  else if (old >= 4)
    p.path = [
      [doorX(old), -1.84],
      [doorX(old), 0.2],
    ];
  if (i >= 0 || i === -2) {
    const destination = i === -2 ? -2.94 : doorX(i);
    const approach = p.path[p.path.length - 1];
    const west = approach[0] < -10 || destination < -10;
    const lane = destination > approach[0] ? (west ? 0.26 : 0.82) : (west ? -0.36 : 0.09);
    approach[1] = lane;
    p.path.push([destination, lane]);
    if (i === -2) p.path.push([-2.94, 5.85], [-1.55, 6.91]);
  }
}
function queue(i) {
  return g.p.filter((p) => p.slot === i).sort((a, b) => a.order - b.order);
}
function ahead(p) {
  let q = 0;
  for (const other of g.p) if (other.slot === p.slot && other.order < p.order) q++;
  return q;
}
function tick(dt) {
  rounds(dt);
  if(Math.floor((g.t+dt)/10)!==Math.floor(g.t/10))inspectWard();
  g.t += dt;
  if (g.t >= (g.arrival ?? 0)) {
    const surge = g.project?.kind === 0 && challengeDay() === 2;
    g.arrival = g.t + programs[g.today][2] * (surge ? 0.8 : 1);
    if (g.p.length < 22) add();
    else {
      g.lost++;
      if (challengeDay() > 0) g.project.lost++;
    }
  }
  for (let p of [...g.p]) {
    if (p.slot === null) next(p);
    let i = p.slot,
      q = ahead(p),
      x = i>=0 ? doorX(i) : centers[i];
    if (!q && p.place != null) {
      // Exit the outer mark on the corridor side of the queue. A diagonal
      // shortcut to the door would lead straight through the inner mark.
      const px=p.routeX??p.x;
      if (i>=0 && !p.path.length && (p.routeZ??p.z)<-.3 &&
          g.p.some(a=>a!==p && a.slot===i && a.place!=null && (a.x-px)*(a.x-x)<0 && a.z<-.32)) {
        p.path.push([px,.035],[x,.035]);
      }
      delete p.place;
    }
    if (i >= 0 && q > 0) {
      p.wait += dt;
      if (seatRoute(p, i, q, x, dt)) continue;
    }
    if (i >= 0 && !q && seatRoute(p, i, q, x, dt)) continue;
    if(!q && i>=0 && planned(i) && !p.path.length && !p.indoor){
      const walk=routeInside(planned(i));
      p.indoor=walk.at(-1);
      p.path=[[x,-.56],...walk];
    }
    let target =
      p.path[0] || p.indoor ||
      (i === -1
        ? [1 - (q % 3) * 0.85, 4.48 + Math.floor(q / 3) * 0.77]
        : i === -2
          ? null
          : q === 0
            ? (p.routeZ ?? p.z) > -0.9 && Math.abs((p.routeX ?? p.x) - x) > 0.04
              ? [x, -0.51]
              : [x, i >= 4 ? -1.77 : -2.44]
            : waitingTarget(p, i));
    if (!target) {
      g.p.splice(g.p.indexOf(p), 1);
      people.get(p.id)?.dispose();
      people.delete(p.id);
      continue;
    }
    // The path cursor progresses independently of temporary lateral offsets,
    // so two people at the same doorway can never lock one another out.
    const nx = p.routeX ?? p.x, nz = p.routeZ ?? p.z;
    const dx = target[0] - nx, dz = target[1] - nz, d = Math.hypot(dx, dz);
    // A called visitor quickens their stride through the doorway.
    const pace=i>=0 && !q && nz<.25 && Math.abs(nx-x)<2.1 ? 2.4 : 2.05;
    const f = d > 0 ? Math.min(1, dt * pace / d) : 0;
    p.routeX = nx + dx * f;
    p.routeZ = nz + dz * f;
    const vx = p.routeX - p.x, vz = p.routeZ - p.z;
    const gap = Math.hypot(vx, vz);
    const step = gap ? Math.min(1, dt * 2.55 / gap) : 0;
    p.x += vx * step;
    p.z += vz * step;
    p.walk = d > 0.03 || gap > 0.04;
    if (p.walk && gap > 0.001) p.rot = Math.atan2(vx, vz);
    if (d > 0.03) continue;
    if (p.path.length) {
      p.path.shift();
      continue;
    }
    if (p.walk) continue;
    p.rot = Math.PI;
    if (q) continue;
    if(i>=0&&!doctorOnDuty(i)){p.wait+=dt;continue}
    if (i >= 0 && p.task === 0) {
      g.base.wait += p.wait;
      g.base.number++;
    }
    const duration = treatmentDuration(i);
    if (p.duration && p.duration !== duration) p.task *= duration / p.duration;
    p.duration = duration;
    p.task += dt;
    if (p.task >= duration) {
      if (i >= 0) {
        if (challengeDay() > 0) g.project.counts[g.rooms[i]]++;
        let fee = serviceFee(g.rooms[i]);
        p.paid = (p.paid ?? p.plan.slice(0, p.stage).reduce((v, r) => v + (fees[r] || 0), 0)) + fee;
        collectWaste(i);
        g.visits[i] = (g.visits[i] || 0) + 1;
        g.turnover[i] = (g.turnover[i] || 0) + fee;
        g.money += fee;
        g.earned += fee;
        g.used ??= {};
        g.used[i] = true;
      }
      if (p.stage === 1 && p.plan[1] === 0) {
        let specialty = 4 + (p.id % 8);
        if (specialty !== 5 && g.rooms.includes(specialty) && !p.plan.some(r=>r>=4))
          p.plan.splice(2, 0, specialty);
      }
      p.stage++;
      if (p.plan[p.stage] === -2) {
        g.done++;
        if (challengeDay() > 0) g.project.done++;
      }
      next(p);
    }
  }
  separateWalkers(dt);
  let day = Math.floor(g.t / 240);
  if (day > (g.day || 0)) settle(day);
}
if (!campusEnabled&&!g.seq) {
  g.seq = 0;
  for (let j = 0; j < 220; j++) tick(0.1);
}
let soundContext = null;
function tone(notes, volume = 0.04, duration = 0.23) {
  if (!soundContext || !g.audio || document.hidden) return;
  let start = soundContext.currentTime;
  notes.forEach((note, i) => {
    let osc = soundContext.createOscillator(),
      gain = soundContext.createGain(),
      time = start + i * 0.1;
    osc.type = "sine";
    osc.frequency.value = note;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(volume, time + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    osc.connect(gain);
    gain.connect(soundContext.destination);
    osc.start(time);
    osc.stop(time + duration + 0.01);
  });
}
function enableSound() {
  if (!g.audio) return;
  try {
    soundContext ??= new AudioContext();
    if (soundContext.state === "suspended") soundContext.resume();
  } catch {
    g.audio = false;
  }
}
function toggleSound() {
  g.audio = !g.audio;
  enableSound();
  tone([440, 660]);
  save();
  draw();
}
document.addEventListener("pointerdown", enableSound, { once: true });
function drawTrends() {
  if (!g.records.length) return "";
  let days = [...g.records].reverse(),
    max = Math.max(...days.map((d) => d.done + d.lost), 1);
  return (
    '<div class="trend">' +
    days
      .map(
        (d) =>
          "<div><b>" +
          d.done +
          '</b><div style="height:' +
          Math.round((63 * d.lost) / max) +
          'px;background:#efaa78"></div><div style="height:' +
          Math.max(2, Math.round((63 * d.done) / max)) +
          'px;background:#0b9d8e"></div><small>D' +
          d.day +
          "</small></div>",
      )
      .join("") +
    "</div><small>绿色为完成就诊，橙色为满员分流</small>"
  );
}

function toast(s, n = 2400) {
  if (s.includes("到账")) tone([523, 659, 784, 1046]);
  else if (s.includes("入职") || s.includes("开放") || s.includes("建造完成")) tone([392, 523, 659]);
  else if (s.includes("结余")) tone([523, 392, 523]);
  clearTimeout(timer);
  $("msg").textContent = s;
  timer = setTimeout(() => ($("msg").textContent = ""), n);
}
const paths = {
  sofa: "M5 12V6Q5 4 7 4H17Q19 4 19 6V12M5 13H19V11Q22 9 22 13V18H2V13Q2 9 5 11ZM5 18V21M19 18V21",
  money: "M3 6h17v14H3zM3 6l14-4v4M21 11h-6v4h6z",
  user: "M16 21v-2a6 6 0 0 0-12 0v2M14 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M17 4q6 3 0 7m1 4q4 1 4 6",
  star: "M12 2l3 6.6 7 .9-5.1 5 1.3 7L12 18l-6.2 3.5 1.3-7-5.1-5 7-.9Z",
  build: "M3 21V8l9-6 9 6v13H3ZM12 8v8m-4-4h8",
  chart: "M3 3v18h18M8 16V9m5 7V5m5 11v-5",
  plus: "M5 12h14M12 5v14",
  minus: "M5 12h14",
  rotate: "M4 11a8 8 0 1 1 2 7M4 4v7h7",
  home: "M4 12a8 8 0 1 1 0 .1M12 1v6m0 10v6M1 12h6m10 0h6",
  pause: "M9 6v12m6-12v12",
  play: "M7 4l12 8-12 8Z",
};
function icon(n) {
  return (
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    paths[n] +
    '"/></svg>'
  );
}
function btn(id, n, label, fn) {
  let b = document.createElement("button");
  b.innerHTML = (n ? icon(n) : "") + "<b>" + label + "</b>";
  b.onclick = fn;
  $(id).append(b);
  return b;
}
let stats = ["money", "user", "star"].map(
  (n, i) => btn("stats", n, "", () => openPanel(i === 1 ? "患者" : "运营")).lastChild,
);
for (let [n, l] of [
  ["build", "建造"],
  ["sofa", "布置"],
  ["user", "人员"],
  ["chart", "运营"],
])
  btn("dock", n, l, () => openPanel(l));
for (let [n, l, fn] of [
  ["plus", "放大", () => zoom(0.82)],
  ["minus", "缩小", () => zoom(1.22)],
  [
    "rotate",
    "旋转",
    () => {
      az += Math.PI / 2;
      view();
    },
  ],
  [
    "home",
    "回中",
    () => {
      release();
      tx = tz = 0;
      scale = 1;
      az = 0.51;
      view();
    },
  ],
])
  btn("zoom", n, "", fn).ariaLabel = l;
function zoom(a) {
  scale = Math.max(0.19, Math.min(campusEnabled?3:1.7, scale * a));
  view();
}
let pause = btn("time", "pause", "", () => {
    speed = speed ? 0 : previous;
    update();
  }),
  fast = btn("time", "", "1×", () => {
    speed = previous = previous === 4 ? 1 : previous * 2;
    update();
  });
function update() {
  sceneDirty=true;
  pause.innerHTML = icon(speed ? "pause" : "play");
  pause.ariaLabel = speed ? "暂停" : "继续";
  fast.textContent = previous + "×";
}
update();
function writeLocal(k,raw) {
  try{
    localStorage.setItem(k,raw);
    return localStorage.getItem(k)===raw;
  }catch{return false}
}
function stalePage() {
  if(campusEnabled)return false;
  if (!conflict && readLocal(key) !== expectedPrimary) {
    conflict = true;
    speed = 0;
    update();
    $("conflict").hidden = false;
    $("goal").style.visibility="hidden";
    if (vault.open) listSlots("其他页面已更新进度，请先另存。");
  }
  return conflict;
}
globalThis.addEventListener?.("storage", e => {
  if (e.key === key || e.key === null) stalePage();
});
function save(){
  if(campusEnabled)return campus?.save()??true;
  if (stalePage()) return false;
  const primary = expectedPrimary;
  const next = JSON.stringify(g);
  if (next === primary) return true;
  if (!decode(next)) return false;
  if (decode(primary)) {
    if (!writeLocal(key+"-backup", primary)) return false;
  }
  else if (primary && !writeLocal(key+"-unreadable",primary)) return false;
  if (stalePage() || !writeLocal(key, next)) return false;
  expectedPrimary = next;
  return true;
}
setInterval(()=>{
  if (document.hidden || conflict) return;
  if (!save() && !conflict) toast("无法自动存档，请检查浏览器空间");
},5000);
document.addEventListener("visibilitychange",()=>{
  sceneDirty=true;
  last=0;
  if (!document.hidden) stalePage();
  if(document.hidden){
    clearGesture();
    save();
  }
});
const vault=document.createElement("dialog");
vault.id="vault";
document.body.append(vault);
let beforeVault, approval;
let latestOffered;
const displayed = new Map();
const slotKey = n => key+"-manual-"+n;
const slotName = n => n===0?"恢复前的进度":"存档 "+n;
function describe(v){
  const mins=Math.floor((v.t%240)*3)+480;
  return "第 "+(Math.floor(v.t/240)+1)+" 天　"+String(Math.floor(mins/60)).padStart(2,"0")+":"+String(mins%60).padStart(2,"0")+
   " · ¥"+v.money.toLocaleString()+" · 接诊 "+v.done+" 人";
}
function showVault(){
  if (vault.open || planner.open || studio.open) return;
  clearGesture();
  beforeVault=speed;
  speed=0;update();closePanel();vault.showModal();listSlots();
}
vault.onclose=()=>{approval=null;speed=conflict?0:beforeVault;last=0;update()};
// External backups are strictly data. Version 1 contains numbers, booleans
// and nulls only as leaves. The checksum detects accidental edits.
const backupLimit = 256 * 1024;
function checksum(text) {
  let h = 2166136261;
  for (let i=0;i<text.length;i++) h=Math.imul(h^text.charCodeAt(i),16777619);
  return (h>>>0).toString(16).padStart(8,"0");
}
function safeTree(value,depth=0) {
  if(depth>7) return false;
  if(value===null || typeof value==="boolean") return true;
  if(typeof value==="number") return Number.isFinite(value) && Math.abs(value)<=Number.MAX_SAFE_INTEGER;
  if(Array.isArray(value)) return value.length<=64 && value.every(v=>safeTree(v,depth+1));
  return typeof value==="object" && Object.keys(value).length<=64 &&
    Object.entries(value).every(([k,v])=>/^(?:[a-zA-Z][a-zA-Z0-9]{0,30}|[0-8])$/.test(k) &&
      !(k in Object.prototype) && safeTree(v,depth+1));
}
function portableState(raw) {
  if (typeof raw!=="string" || raw.length>backupLimit) return null;
  const v=decode(raw);
  if(!v || !safeTree(v) || !between(v.career??0,0,1e9) || !between(v.count,0,1e12) ||
    !between(v.done,0,v.count) || v.t<0 || (v.day??0)!==Math.floor(v.t/240) ||
    !between(v.seq,1,1e13) || v.p.length>22 || v.records?.length>7) return null;
  for(const field of ["wing","visits","used","turnover","roster"])
    if(Object.keys(v[field]??{}).some(k=>!between(+k,0,v.rooms.length-1))) return null;
  for(const field of ["visits","turnover"])
    if(!Object.values(v[field]??{}).every(Number.isFinite))return null;
  if(v.records?.some(r=>[r.grant,r.wait,r.payroll].some(n=>n!=null&&!Number.isFinite(n))))return null;
  const wings=Object.values(v.wing??{});
  if(wings.some((d,i)=>!d || d.furniture===null || d.furniture?.length>d.w*d.h ||
      wings.slice(0,i).some(other=>overlap(d,other))))return null;
  if(v.rooms.some((r,i)=>(v.roster?.[i]?.length??0)>Math.max(0,v.levels[i]-1)))return null;
  if(v.p.some(p=>p.plan.length>16 || p.path.length>56 ||
      p.plan.some((r,i)=>!between(r,-2,11)||(r===-2&&i!==p.plan.length-1)) ||
      [p.rot,p.order,p.paid].some(n=>n!=null&&!Number.isFinite(n)) ||
      Math.abs(p.x)>60 || Math.abs(p.z)>60 || p.path.some(pair=>pair.some(n=>Math.abs(n)>60))))return null;
  return v;
}
function portableBackup() {
  const raw=JSON.stringify(g);
  if(!portableState(raw))return null;
  return JSON.stringify({format:"tomorrow-med",version:1,check:checksum(raw),hospital:g});
}
function readBackup(text) {
  if(typeof text!=="string"||text.length>backupLimit)return null;
  try{
    const file=JSON.parse(text);
    if(file.format!=="tomorrow-med"||file.version!==1)return null;
    const raw=JSON.stringify(file.hospital);
    return file.check===checksum(raw)&&portableState(raw)?raw:null;
  }catch{return null}
}
function exportBackup() {
  if(!vault.open)return;
  const text=portableBackup();
  if(!text)return listSlots("当前进度无法通过校验，请保留原存档。");
  try {
    const url=URL.createObjectURL(new Blob([text],{type:"application/json"}));
    const a=document.createElement("a");
    a.href=url;
    a.download="明日医疗中心-第"+(Math.floor(g.t/240)+1)+"天-"+Date.now()+".json";
    vault.append(a);
    a.click();
    a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
    listSlots("请在下载或文件中确认备份已保存。也可使用备份文本。");
  } catch {listSlots("此浏览器无法下载，请使用备份文本。")}
}
function transferText() {
  if(!vault.open)return;
  const text=portableBackup();
  vault.innerHTML='<h3>备份文本</h3><p>复制下方完整内容并自行保管。恢复时可将已有备份粘贴到这里，先预览再确认。</p>'+
    '<textarea id="transfer" aria-label="备份内容" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="'+backupLimit+'"></textarea>'+
    '<div class="transfer"><button onclick="listSlots()">返回</button><button onclick="selectBackup()">全选</button>'+
    '<button class="primary" onclick="previewBackup(document.getElementById(&quot;transfer&quot;).value)">预览</button></div>';
  $("transfer").value=text||"";
  vault.scrollTop=0;
}
function selectBackup(){
  const t=$("transfer");
  t.focus();t.select();t.setSelectionRange(0,t.value.length);
}
async function pickBackup(input) {
  const file=input.files?.[0];
  if(!vault.open||!file)return;
  if(file.size>backupLimit)return listSlots("文件超过 256 KB，请选择游戏导出的备份。");
  let text;
  try{text=await file.text()}catch{}
  if(vault.open && input.isConnected && input.files[0]===file)previewBackup(text);
}
function previewBackup(text){
  if(!vault.open)return;
  if(stalePage())return listSlots("请先另存并载入最新进度。");
  const raw=readBackup(text);
  if(!raw)return listSlots("备份损坏或版本不兼容，当前医院未改变。");
  if(raw===JSON.stringify(g))return listSlots("校验通过，备份与当前进度相同，无需恢复。");
  showRestore(null,raw,decode(raw));
}
function guardConfirmation(){
  // The second tap of a double tap must not confirm a newly opened dialog.
  const button=vault.querySelector?.("button.primary");
  if(!button)return;
  button.disabled=true;
  setTimeout(()=>{button.disabled=false},320);
}
function showRestore(n,raw,state){
  if(raw===JSON.stringify(g))return listSlots("已在当前进度，原恢复点保留。");
  approval={n,raw,load:true,undo:readLocal(slotKey(0))};
  const card=v=>'<div class="focus"><p>'+describe(v)+'</p>'+
    v.rooms.filter(r=>r>=0).length+' 间科室 · 在院 '+v.p.length+' 人'+
    (v.project?' · '+challenges[v.project.kind][0]:'')+'</div>';
  vault.innerHTML='<h3>读取'+(n===null?'外部备份':slotName(n))+'？</h3>'+
    '<p>当前进度</p>'+card(g)+'<p>即将读取</p>'+card(state)+
    '<p>当前进度会保存在「恢复前的进度」，替换上次恢复点。三个手动存档不变，读档后暂停。</p>'+
    '<div class="row"><button onclick="listSlots()">取消</button><button class="primary" onclick="applySlot()">确认读取</button></div>';
  guardConfirmation();
  vault.scrollTop=0;
}
// The private app stays loaded. Do not cache authenticated HTML or depend
// on a network round trip for manual loads, file restores or undo.
function swapHospital(state) {
  release();clearGesture();closePanel();
  speed=beforeVault=0;previous=1;last=0;
  for(const actor of people.values()) actor.dispose();
  people.clear();
  for(let i=4;i<meshes.length;i++){
    unmount(i);
    meshes[i]?.forEach(m=>{if(!m.isDisposed())m.dispose()});
    staff[i]?.dispose();
    nodes[i]?.remove();
  }
  tags=tags.filter(t=>!nodes.slice(4).includes(t.el));
  centers.length=staff.length=meshes.length=nodes.length=4;
  for(const m of relief)m?.dispose();relief.length=0;
  g=defaults(state);rebuildWalls();
  g.seq ??= Math.max(1,...g.p.map(p=>p.order||0));
  if (g.day==null && g.t>=240) g.day=Math.floor(g.t/240);
  // Settle the reused front-desk and clinic rigs onto the restored poses.
  poseTime=g.t-1;
  room(3);
  for(const i of Object.keys(g.wing))west(+i);
  selected=-1;savedPlan=null;
  tx=tz=0;scale=1;az=.51;prev=-Infinity;
  view();update();frame();
}
function finishLoad() {
  approval=null;
  vault.close();
  enableSound();
  toast("已读取 · 点击右下角继续",3600);
}

function listSlots(message=""){
  approval=null;
  let html='<h3>本机存档<button aria-label="关闭存档" onclick="vault.close()">×</button></h3>'+
   '<div class="focus"><small>当前进度 · 已暂停</small><p>'+describe(g)+'</p></div>'+
   '<p role="status">'+(message||"手动存档独立保留。换设备或清除浏览器数据前，请导出备份。")+'</p>';
  if (conflict) {
    latestOffered=readLocal(key);
    const saved = [1,2,3].some(n => readLocal(slotKey(n)) === JSON.stringify(g));
    const latest=decode(latestOffered);
    if(latest)html+='<p>其他页面 · '+describe(latest)+'</p>';
    html += saved ? '<button class="primary" onclick="loadLatest()">载入最新进度</button>'
      : '<p>其他页面已更新进度。请先另存，再载入最新进度。</p>';
  }
  html+='<div class="transfer"><button onclick="exportBackup()">导出备份</button>'+
    (conflict?'':'<button onclick="document.getElementById(&quot;backupFile&quot;).click()">导入文件</button>')+
    '<button onclick="transferText()">备份文本</button></div>'+
    '<input type="file" id="backupFile" hidden accept=".json,application/json" onchange="pickBackup(this)">'+
    '<p class="localHint">'+(globalThis.navigator?.onLine===false?'已离线 · 请勿刷新或关闭页面':'本页可断网读档 · 文件只在本机处理')+'</p>';
  for(let n of [1,2,3,0]){
    const raw=readLocal(slotKey(n)),v=decode(raw);
    displayed.set(n, raw);
    if(!n&&(!v||conflict))continue;
    html+='<div class="slot"><strong>'+slotName(n)+'</strong><span>'+
      (v?describe(v):raw?'无法读取':'空位')+'</span><div>'+
      (v&&!conflict?'<button onclick="confirmSlot('+n+',true)">读取</button>':'')+
      (n?'<button class="primary" onclick="confirmSlot('+n+',false)">'+(raw?'覆盖':'保存')+'</button>':'')+
      '</div></div>';
  }
  vault.innerHTML=html;
  vault.scrollTop=0;
}
function loadLatest() {
  if (!conflict || !vault.open) return;
  if (![1,2,3].some(n => readLocal(slotKey(n)) === JSON.stringify(g)))
    return listSlots("本机存档已改变，请重新保存。");
  const raw=readLocal(key),state=decode(raw);
  if(!state)return listSlots("最新进度不可用，本页保持不变。");
  if(raw!==latestOffered)return listSlots("其他页面再次保存，请核对最新进度。");
  const previousState=g;
  try{
    swapHospital(state);
    if(readLocal(key)!==raw)throw Error("changed");
  }catch{
    swapHospital(previousState);
    return listSlots("进度已变化或无法读取，请重新核对。");
  }
  expectedPrimary=raw;
  conflict=false;
  $("conflict").hidden=true;
  $("goal").style.visibility="";
  finishLoad();
}
function confirmSlot(n,load){
  const raw=readLocal(slotKey(n)),state=decode(raw);
  if(!vault.open||!between(n,0,3)||(!load&&n===0))return;
  if (raw !== displayed.get(n)) return listSlots("存档已在其他页面更改，请重新选择。");
  if(load&&(!state||conflict))return listSlots(conflict?"请先另存当前进度，载入最新进度后再读取。":"无法读取该存档。");
  if(load)return showRestore(n,raw,state);
  approval={n,raw,load};
  if(!raw)return applySlot();
  vault.innerHTML='<h3>覆盖'+slotName(n)+'？</h3>'+
    '<p>当前进度</p><strong>'+describe(g)+'</strong><p>所选存档</p><strong>'+(state?describe(state):'无法读取')+
    '</strong><p>所选存档会被替换，其他存档保持不变。'+
    '</p><div class="row"><button onclick="listSlots()">取消</button><button class="primary" onclick="applySlot()">确认覆盖</button></div>';
  guardConfirmation();
}
function applySlot(){
  if(!approval||!vault.open)return;
  const {n,raw,load,undo}=approval;
  approval=null;
  if(n!==null && readLocal(slotKey(n))!==raw)return listSlots("存档已在其他页面更改，请重新选择。");
  const current=JSON.stringify(g);
  if(!decode(current))return listSlots("当前进度异常，已保留原存档。");
  if(!load){
    return listSlots(writeLocal(slotKey(n),current)?slotName(n)+" 已保存":"写入失败，原进度仍在。");
  }
  const state=decode(raw);
  if(!state||stalePage())return listSlots("进度已变化，请先另存。");
  const undoKey=slotKey(0);
  if(undo!==readLocal(undoKey))return listSlots("恢复点已变化，请重新确认。");
  if(!writeLocal(undoKey,current))return listSlots("无法备份当前进度，本次读取已取消。");
  const previousState=g;
  try {
    swapHospital(state);
    if(stalePage() || !writeLocal(key,raw))throw Error("write");
  }catch{
    if(readLocal(undoKey)===current){
      if(undo!=null)writeLocal(undoKey,undo);
      else try{localStorage.removeItem(undoKey)}catch{}
    }
    swapHospital(previousState);
    return listSlots("未能切换，已保留当前医院。");
  }
  expectedPrimary=raw;
  finishLoad();
}
let panel = $("panel");
// Replacing a live list during momentum scrolling can cancel a touch or
// move a different patient's action under the finger.
let panelHold = false, resumeListAt = 0;
panel.onpointerdown = () => { panelHold = true; };
panel.onpointerup = panel.onpointercancel = panel.onlostpointercapture = () => {
  panelHold = false;
  resumeListAt = performance.now() + 180;
};
panel.onscroll = () => { resumeListAt = performance.now() + 220; };
globalThis.addEventListener?.("pointerup", () => { panelHold = false; });
globalThis.addEventListener?.("blur", () => { panelHold = false; });
const planner = document.createElement("aside");
planner.hidden=true;
planner.close=()=>{
  if(!planner.open)return;
  planner.open=false;planner.hidden=true;
  planner.onclose();
};
globalThis.addEventListener?.("keydown",e=>{
  if(planner.open&&e.key==="Escape")planner.close();
});
document.body.append(planner);
let draft,
  oldSpeed,
  drag = null;
function overlap(a, b) {
  return a.left < b.left + b.w && b.left < a.left + a.w;
}
function available(d) {
  return d.left >= 0 && d.left + d.w <= 20 && !Object.values(g.wing).some((b) => overlap(d, b));
}
function bonus(d) {
  return d
    ? Math.max(0, Math.min(24, Math.floor((area(d) - 16) * 0.8))) +
        Math.min(
          20,
          (d.furniture || []).reduce((n, p) => n + (p.kind === 2 ? 4 : p.kind === 3 ? 6 : 0), 0),
        )
    : 0;
}
function quote(d) {
  return prices[d.type] + (area(d) - 16) * 90;
}
// A wall is an undirected unit edge. Straight strokes join existing runs,
// diagonal strokes trace a rectangle. Only a closed shell can take a door.
planner.id="architect";
let brushMode=false,freePlace=false,turn=0;
let phaseBuild=0,wallInk=[],origin=0,planUndo=[],pick=0,extras=false,remodel=-1;
let hoverPlan=null,stamp=0,pointStart=null,planNote="",savedPlan=null;
function bounds(ink){
  if(!ink.length)return null;
  const px=ink.flatMap(e=>[e[0],e[2]]),py=ink.flatMap(e=>[e[1],e[3]]);
  const l=Math.min(...px),t=Math.min(...py),w=Math.max(...px)-l,h=Math.max(...py)-t;
  return {l,t,w,h};
}
function stroke(ink,[x,y],[u,v]){
  if(x!==u&&y!==v){
    let a=[];
    for(const [p,q] of [[[x,y],[x,v]],[[x,v],[u,v]],[[u,v],[u,y]],[[u,y],[x,y]]])
      a=stroke(a,p,q);
    return a;
  }
  const out=ink.slice(),dx=+(x!==u),dy=+(y!==v);
  const minX=Math.min(x,u),minY=Math.min(y,v);
  const stopX=Math.max(x,u),stopY=Math.max(y,v);
  for(x=minX,y=minY;x<stopX||y<stopY;x+=dx,y+=dy){
    const edge=[x,y,x+dx,y+dy];
    if(!out.some(e=>String(e)===String(edge)))out.push(edge);
  }
  return out;
}
function measure(ink=wallInk){
  const rect=bounds(ink);
  if(!rect)return {error:"斜拖围墙，或用「加减格」绘制异形房间"};
  const {l,t,w,h}=rect;
  if(!w||!h)return {error:"继续画墙，围合后可设置入口"};
  const shape=scanInk(ink.map(([x,y,u,v])=>[x-l,y-t,u-l,v-t]),w,h);
  const edges=new Set(ink.map(String)),outline=perimeter(shape);
  if(outline.length!==ink.length||outline.some(([x,y,u,v])=>!edges.has(String([x+l,y+t,u+l,v+t]))))
    return {error:"墙还没围合，请补齐缺口"};
  if(w<4||h<4||area(shape)<12)return {error:"宽和深至少 4 格，使用面积至少 12 ㎡"};
  if(!coherent(shape))return {error:"地面需要连成一片，不能只连对角"};
  if(!Array.from({length:w},(_,x)=>doorSlot(shape,x)).some(Boolean))
    return {error:"靠走廊一侧需连续 3 格设置入口"};
  const left=draft.hall?0:origin+l;
  if(!draft.hall&&!openColumn(left,w))return {error:"与已建科室重叠，请换一片空地"};
  return {left,w,h,...(area(shape)===w*h?{}:{rows:shape.rows})};
}
// Wall tools operate on a fixed plot, so the camera and furnishings stay put.
let wallTool=0,handles=[];
function changeWallTool(n){
  if(n&&phaseBuild&&!wallTool){
    const middle=Math.floor((8-draft.w)/2);
    let gap=0;
    while(gap<8-draft.w&&openColumn(draft.left-gap-1))gap++;
    let right=0;
    while(right<8-draft.w&&openColumn(draft.left+draft.w+right))right++;
    origin=draft.hall?0:Math.max(0,Math.min(12,draft.left-Math.min(gap,Math.max(middle,8-draft.w-right))));
  }
  if(!n&&phaseBuild&&remodel<0){
    wallInk=wallOutline();
  }
  wallTool=n;pointStart=null;brushMode=false;planNote="";redraw();
}
function openColumn(x,w=1){
  return x>=0&&x+w<=20&&!Object.entries(g.wing).some(([i,d])=>+i!==remodel&&overlap({left:x,w},d));
}
function wallOutline(){
  if(!phaseBuild)return wallInk;
  const {left,back}=plotFrame(),dx=Math.round(left-landX(draft)),dy=Math.round(-1.2-draft.h-back);
  return perimeter(draft).map(([x,y,u,v])=>[x+dx,y+dy,u+dx,v+dy]);
}
function wallRuns(ink,w,h){
  const shape=scanInk(ink,w,h),runs=[];
  for(const [x,y,u,v] of ink){
    const vertical=x===u,axis=vertical?x:y,t=vertical?y:x;
    const out=(vertical?tile(shape,x-1,y):tile(shape,x,y-1))?1:-1;
    const last=runs.find(r=>r.axis===axis&&r.vertical===vertical&&r.out===out&&r.end===t);
    if(last)last.end++;
    else runs.push({vertical,axis,out,start:t,end:t+1});
  }
  return runs;
}
function drawHandles(ink,frame){
  handles=[];
  const {left,back,w,h}=frame;
  for(const r of wallRuns(perimeter(scanInk(ink,w,h)),w,h)){
    const {vertical,axis,start,end}=r;
    if(phaseBuild&&!vertical&&axis===h)continue;
    const rect=bounds(ink);
    const high=vertical?1.56:axis===rect.t&&end-start>=2?2.95:axis===rect.t+rect.h ? .85:1.55;
    const mid=(start+end)/2,x=left-(vertical?axis:mid),z=back+(vertical?mid:axis);
    const pos=V.Project(new V(x,high,z),B.Matrix.IdentityReadOnly,
      cam.getViewMatrix().multiply(cam.getProjectionMatrix()),new B.Viewport(0,0,innerWidth,innerHeight));
    handles.push({...r,x:pos.x,y:pos.y,mid,high});
    const color=wallTool===2?"8655be":"007f78";
    box(x,high,z,vertical ? .40:.68,.105,vertical ? .68:.40,color).gripLayer=1;
    for(const k of [-1,0,1])box(x+(vertical?0:k*.105),high+.062,z+(vertical?k*.105:0),
      vertical ? .20:.039,.028,vertical ? .039:.20,white).gripLayer=2;
  }
}
function wallHit(e){
  const scale=innerWidth/W;
  let best=null,limit=Math.max(19,scale*.31);
  for(const r of handles){
    const dx=e.clientX-r.x,dy=e.clientY-r.y;
    const along=r.vertical?dx*Math.sin(az)+dy/.648*Math.cos(az):dx*Math.cos(az)-dy/.648*Math.sin(az);
    const offset=Math.max(r.start-r.mid,Math.min(r.end-r.mid,along/scale));
    const dist=Math.hypot(dx-scale*offset*(r.vertical?Math.sin(az):Math.cos(az)),
      dy-.648*scale*offset*(r.vertical?Math.cos(az):-Math.sin(az)));
    if(dist<limit){
      best={...r};limit=dist;
      if(wallTool===2){
        best.start=Math.max(r.start,Math.min(r.end-1,Math.floor(r.mid+offset)));
        best.end=best.start+1;
      }
    }
  }
  return best;
}
function pullWall(e){
  const r=drag.run,[x,y]=coord(e),{w,h}=plotFrame();
  const delta=Math.round(r.vertical?x-drag.at[0]:y-drag.at[1]);
  if(delta===drag.delta)return;
  drag.delta=delta;drag.error="";hoverPlan=null;
  const target=r.axis+delta;
  if(target<0||target>(r.vertical?w:h)){drag.error="已到施工范围边缘";return}
  const shape=scanInk(drag.ink,w,h),add=delta*r.out>0;
  for(let t=r.start;t<r.end;t++)for(let i=Math.min(target,r.axis);i<Math.max(target,r.axis);i++){
    const u=r.vertical?i:t,v=r.vertical?t:i;
    if(tile(shape,u,v)===add){drag.error="不能穿过另一段墙";return}
    if(add)shape.rows[v]|=1<<u;else shape.rows[v]&=~(1<<u);
  }
  const ink=perimeter(shape),size=measure(ink);
  if(size.error){drag.error=size.error;return}
  if(!phaseBuild){hoverPlan=ink;return}
  const rect=bounds(ink);
  if(rect.t+rect.h!==h){drag.error="入口必须贴着走廊";return}
  const d=structuredClone(draft),shift=d.left-size.left;
  d.door+=shift;
  for(const p of [...d.parts,...d.furniture])if(p){p.x+=shift;p.y+=size.h-d.h}
  delete d.rows;Object.assign(d,size);
  if(!doorSlot(d,d.door))drag.error="请保留门两边的墙";
  else if(!fits(d))drag.error="墙碰到设备，请先移开设备";
  else if(d.parts[0]&&!accessPath(d))drag.error="这会堵住患者通路";
  else hoverPlan=d;
}


function brushCell(e){
  const [w,h]=plotSize(),[x,y]=coord(e).map(Math.floor);
  if(x<0||x>=w||y<0||y>=h||(!draft.hall&&!available({left:origin+x,w:1})))return;
  const shape=drag.shape;
  drag.erase??=tile(shape,x,y);
  // Cover skipped tiles on fast swipes, including a connected elbow on diagonals.
  let [u,v]=drag.lastCell||[x,y];
  const paint=(a,b)=>{
    if(draft.hall||available({left:origin+a,w:1})){
      if(drag.erase)shape.rows[b]&=~(1<<a);else shape.rows[b]|=1<<a;
    }
  };
  paint(u,v);
  while(u!==x||v!==y){
    if(u!==x){u+=Math.sign(x-u);paint(u,v)}
    if(v!==y){v+=Math.sign(y-v);paint(u,v)}
  }
  drag.lastCell=[x,y];
  hoverPlan=perimeter(shape);
}

function emptyDraft(hall){
  return {hall,left:0,w:0,h:0,door:-1,type:-1,parts:[null,null,null],furniture:[]};
}
function firstPlot(){
  for(let x=0;x<=16;x++)if(available({left:x,w:4}))return Math.min(x,12);
  return -1;
}
function resetPlot(hall){
  origin=hall?0:Math.max(0,firstPlot());
  wallTool=0;brushMode=false;turn=0;draft=emptyDraft(hall);wallInk=[];phaseBuild=0;planUndo=[];
  extras=false;pick=0;pointStart=null;planNote="";
}
function beginDesign(){
  oldSpeed=speed;speed=0;last=0;update();release();closePanel();clearGesture();
  drag=null;planNote="";pointStart=null;
  if(remodel>=4)rebuildWalls(remodel);
  priorView={tx,tz,scale,az};
  planner.open=true;planner.hidden=false;redraw();planner.scrollTop=0;
}
function launchPlan(hall=false){
  if(planner.open||stalePage())return;
  remodel=-1;
  resetPlot(g.rooms[3]<0&&(hall||firstPlot()===-1));
  beginDesign();
}
function refitPlan(i){
  if(!planned(i)||stalePage())return;
  if(busyPlan(i))return toast("患者正在使用这间科室，请在空闲时调整");
  wallTool=0;brushMode=false;remodel=i;phaseBuild=3;pick=0;extras=false;planUndo=[];
  draft=structuredClone(planned(i));turn=draft.parts[0].angle||0;
  beginDesign();
}
function busyPlan(i){
  return g.crew.some(m=>m.to===i)||queue(i).length||g.p.some(p=>p.z<-1.1&&Math.abs(p.x-centers[i])<planned(i).w/2);
}
function planState(){return structuredClone({draft,wallInk,origin,phaseBuild,pick,extras,turn,brushMode,freePlace,wallTool})}
function restoreDrawing(s){
  ({draft,wallInk,origin,phaseBuild,pick,extras,turn,brushMode,freePlace,wallTool}=structuredClone(s));
  pointStart=null;planNote="";
}
function checkpoint(){planUndo.push(planState());if(planUndo.length>60)planUndo.shift()}
function rewind(){
  if(planUndo.length)restoreDrawing(planUndo.pop());
  else {pointStart=null;planNote=""}
  redraw();
}
planner.onclose=()=>{
  if(!priorView)return;
  clearDraft();maskRoom(-1);hoverPlan=null;
  if(remodel>=4)rebuildWalls();
  ({tx,tz,scale,az}=priorView);priorView=null;view();
  if(remodel<0&&wallInk.length)savedPlan=planState();
  drag=null;speed=conflict?0:oldSpeed;last=0;update();
};
function nextBuild(){
  if(phaseBuild===0){
    const size=measure();if(size.error)return;
    checkpoint();
    delete draft.rows;
    Object.assign(draft,size,{door:-1,type:-1,parts:[null,null,null],furniture:[]});
  }else if(phaseBuild===1){
    if(draft.door<1)return;
    checkpoint();
  }else return;
  wallTool=0;phaseBuild++;pointStart=null;planNote="";redraw();
}
function chooseKit(type){
  if(phaseBuild!==2||!between(type,0,draft.hall?3:11))return;
  checkpoint();draft.type=type;draft.parts=[null,null,null];draft.furniture=[];
  phaseBuild=3;extras=false;pick=0;turn=0;planNote="";redraw();
}
function planBack(){
  if(!phaseBuild||remodel>=0)return;
  checkpoint();wallTool=0;phaseBuild--;planNote="";pointStart=null;
  if(phaseBuild<3){draft.parts=[null,null,null];draft.furniture=[];draft.type=-1;extras=false;pick=0}
  redraw();
}
function plotSize(){
  return phaseBuild?[draft.w,draft.h]:draft.hall?[4,5]:[8,6];
}
// Keep the installed cost of an equivalent legacy room, with separate
// quotes for the shell, each device, and the movable furnishings.
function componentCost(type,k){
  const equipment=prices[type]-1100;
  const helper=Math.round(equipment*.25/10)*10;
  const support=Math.round(equipment*.15/10)*10;
  return [equipment-helper-support,helper,support][k];
}
function costOf(d){
  return 1100+(area(d)-16)*90+fittingCost(d.furniture)+
    d.parts.reduce((sum,p,k)=>sum+(p?componentCost(d.type,k):0),0);
}
function changeCost(){
  return costOf(draft)-(remodel>=0?costOf(planned(remodel)):0);
}
function selectDevice(id){
  turn=fixtures(draft).find(p=>p.id===id)?.angle||0;
  pick=id;extras=id<0||id>=3;planNote="";redraw();
}
function previewAngle(input){
  const angle=Number(input.value);
  input.nextElementSibling.textContent=angle+"°";
  if(pick<0||pick<3&&!draft.parts[pick])return;
  const d=structuredClone(draft);
  const part=pick<3?d.parts[pick]:d.furniture[pick-3];
  part.angle=angle;
  hoverPlan=fits(d)?d:null;
  $("architectHint").textContent=!hoverPlan?"旋转会碰到墙或设备":d.parts[0]&&!accessPath(d)?
    "请给主设备正前方留出通路":"松手确认角度";
  paintPlan();
  hoverPlan=null;
}
function setAngle(deg){
  const angle=(Math.round(deg)+360)%360;
  const d=structuredClone(draft),p=pick<0?null:pick<3?d.parts[pick]:d.furniture[pick-3];
  if(p){
    p.angle=angle;
    if(!fits(d)){planNote="旋转会碰到墙或设备，请先向空地移动";return redraw()}
  }
  checkpoint();draft=d;turn=angle;planNote="";redraw();
}
function removeDevice(){
  if(!fixtures(draft).some(p=>p.id===pick))return;
  checkpoint();
  if(pick<3)draft.parts[pick]=null;
  else {draft.furniture.splice(pick-3,1);pick=-1;turn=0}
  planNote="";redraw();
}
function proposed(x,y,id){
  const d=structuredClone(draft);
  const angle=id===pick?turn:fixtures(draft).find(p=>p.id===id)?.angle||0;
  const point=angle?{x,y,angle}:{x,y};
  if(id<0)d.furniture.push({kind:-1-id,...point,flip:false});
  else if(id<3)d.parts[id]=point;
  else Object.assign(d.furniture[id-3],{x,y});
  return fits(d)?d:null;
}
function footprint(id){
  if(id>=0&&id<3)return kit(draft.type)[id];
  return {w:1,h:1,name:fittings[id<0?-1-id:draft.furniture[id-3].kind].name};
}
function positionAt([x,y],id,offset){
  const {w,h}=footprint(id),a=Math.floor(x),b=Math.floor(y);
  const angle=id===pick?turn:fixtures(draft).find(p=>p.id===id)?.angle||0;
  if(freePlace||angle){
    const step=freePlace?100:2;
    return proposed(Math.round((x-(offset?.[0]??w/2))*step)/step,
                    Math.round((y-(offset?.[1]??h/2))*step)/step,id);
  }
  const starts=[];
  for(let col=a-w+1;col<=a;col++)for(let row=b-h+1;row<=b;row++)
    starts.push([col,row,Math.hypot(x-col-(offset?.[0]??w/2),y-row-(offset?.[1]??h/2))]);
  starts.sort((a,b)=>a[2]-b[2]);
  let fallback=null;
  for(const [u,v] of starts){
    const d=proposed(u,v,id);
    if(d){
      if(!d.parts[0]||accessPath(d))return d;
      fallback??=d;
    }
  }
  return fallback;
}
function layDevice(candidate,id){
  if(!candidate){planNote="放不下，请避开墙壁、入口和已有设备";return redraw()}
  checkpoint();draft=candidate;planNote="";
  if(id>=0&&id<3){
    const next=draft.parts.findIndex(a=>!a);
    pick=next<0?id:next;extras=false;
  }else {pick=id<0?draft.furniture.length+2:id;extras=true}
  turn=fixtures(draft).find(p=>p.id===pick)?.angle||0;
  redraw();
}
function placeDoor(x){
  if(!doorSlot(draft,x)){planNote="门两边都需要留墙，请选中间的门位";return redraw()}
  checkpoint();draft.door=x;planNote="";redraw();
}
function coord(e,snap=false){
  const {w,h,left,back}=plotFrame();
  // Invert the orthographic projection at the build floor (height 0.38).
  const a=(innerWidth/2-e.clientX)*W/innerWidth;
  const b=((e.clientY-innerHeight/2)*H/innerHeight-.22*.762)/.648;
  const x=left-tx-a*Math.cos(az)-b*Math.sin(az);
  const y=tz-back-a*Math.sin(az)+b*Math.cos(az);
  return snap?[Math.max(0,Math.min(w,Math.round(x))),Math.max(0,Math.min(h,Math.round(y)))]:[x,y];
}
function dropGesture(){
  drag=null;hoverPlan=null;
  if(planner.open&&phaseBuild!==2)redraw();
}
planner.onpointerdown=e=>{
  if(drag){dropGesture();return}
  if(phaseBuild===2||e.isPrimary===false||e.button>0)return;
  const option=e.target.closest("[data-kit]");
  if(!option&&e.target!==c)return;
  const [x,y]=coord(e),[w,h]=plotSize();
  if(wallTool&&!option){
    const run=wallHit(e);
    if(!run){planNote="按住墙顶把手，向内或向外拖动";redraw();return}
    drag={id:e.pointerId,run,at:[x,y],ink:wallOutline(),from:[e.clientX,e.clientY]};
    c.setPointerCapture?.(e.pointerId);e.preventDefault();return;
  }
  const at=coord(e,!phaseBuild);
  const pieces=phaseBuild===3&&!option?fixtures(draft):[];
  let found=pieces.find(a=>inside(a,x,y));
  // The upper part of a model against the rear wall projects above the floor.
  if(!found&&y<0)found=pieces.find(a=>a.y===0&&y>=-1.8&&inside(a,x-y*Math.tan(az),0));
  if(!option&&!found&&(x<-.55||x>w+.55||y<-.55||y>h+.55))return;
  drag={id:e.pointerId,at,from:[e.clientX,e.clientY],tray:!!option,found,
    item:option?+option.dataset.kit:found?found.id:pick,offset:found?[x-found.x,y-found.y]:null};
  if(!phaseBuild&&brushMode){
    drag.shape=scanInk(wallInk,w,h);brushCell(e);paintPlan();
  }
  (option?planner:c).setPointerCapture?.(e.pointerId);
  e.preventDefault();
};
function checkDrag(e){
  if(!drag||e.pointerId!==drag.id)return false;
  const pt=coord(e,!phaseBuild);
  drag.moved||=Math.hypot(e.clientX-drag.from[0],e.clientY-drag.from[1])>7;
  if(drag.run){pullWall(e);return true}
  if(phaseBuild===0){
    if(drag.shape){brushCell(e);return true}
    const start=pointStart||drag.at;
    // Snap slight fingertip wobble on a long stroke to the intended axis.
    if(Math.abs(start[0]-pt[0])>=4 && Math.abs(start[1]-pt[1])===1)pt[1]=start[1];
    if(Math.abs(start[1]-pt[1])>=4 && Math.abs(start[0]-pt[0])===1)pt[0]=start[0];
    hoverPlan=stroke(wallInk,start,pt);
  }
  if(phaseBuild===3){
    const [x,y]=pt;
    hoverPlan=x>=0&&x<draft.w&&y>=0&&y<draft.h?positionAt(pt,drag.item,drag.offset):null;
  }
  if(phaseBuild===3&&drag.found&&drag.offset[1]<0&&!freePlace&&!drag.found.angle){
    const floor=[pt[0]-drag.offset[0]+.5,pt[1]-drag.offset[1]+.5];
    hoverPlan=positionAt(floor,drag.item,[.5,.5]);
  }
  return true;
}
planner.onpointermove=e=>{
  if(checkDrag(e)&&drag.moved)paintPlan();
};
planner.onpointerup=e=>{
  if(!checkDrag(e))return;
  const a=drag,proposal=hoverPlan,[x,y]=coord(e);
  drag=null;hoverPlan=null;
  if(a.run){
    planNote=a.error||"";
    if(proposal&&a.delta){
      checkpoint();
      if(phaseBuild)draft=proposal;else wallInk=proposal;
      planNote="已调整 · "+area(phaseBuild?draft:measure())+" ㎡";
    }
    redraw();return;
  }
  if(phaseBuild===0){
    if(a.shape&&!proposal)return redraw();
    if(!a.shape&&!a.moved&&!pointStart){pointStart=a.at;planNote="再点另一端，或对角点围合";return redraw()}
    checkpoint();wallInk=proposal;pointStart=null;planNote="";redraw();
  }else if(phaseBuild===1){
    if(y>=draft.h-1.4&&y<=draft.h+.3)placeDoor(Math.floor(x));
    else {planNote="请点靠走廊的绿色加号";redraw()}
  }else if(phaseBuild===3){
    if(!a.moved&&(a.tray||a.found))selectDevice(a.item);
    else if(a.moved&&!proposal&&(x<0||y<0||x>=draft.w||y>=draft.h))redraw();
    else layDevice(proposal,a.item);
  }
};
planner.onpointercancel=planner.onlostpointercapture=e=>{if(e.pointerId===drag?.id)dropGesture()};
globalThis.addEventListener?.("blur",()=>{if(drag)dropGesture()});
globalThis.addEventListener?.("resize",()=>{if(drag)dropGesture();if(planner.open){fitPlot();lastPreview="";paintPlan()}});
// Draft geometry lives in the same world coordinates as the completed clinic.
// Only the renderer sees these meshes. The simulation changes on confirmation.
let priorView=null, draftMeshes=[], obscured=[], lastPreview="";
function plotFrame(){
  const [w,h]=plotSize();
  if(wallTool&&phaseBuild)return {w:draft.hall?4:8,h:draft.hall?5:6,left:draft.hall?-4.95:-10-origin,back:draft.hall?-6.2:-7.2};
  return {w,h,left:landX(phaseBuild?draft:{hall:draft.hall,left:origin}),back:-1.2-h};
}
function fitPlot(){
  const {w,h,left,back}=plotFrame();
  const dock=planner.getBoundingClientRect?.();
  const side=dock && dock.left>5;
  const width=side?dock.left:innerWidth,height=side?innerHeight:dock?.top||innerHeight*.6;
  az=.16;
  const C=Math.cos(az),S=Math.sin(az);
  const unit=Math.min(width/(w*C+h*S+1.4),height/((h*C+w*S)*.648+3.6));
  scale=innerWidth/unit/Math.max(25,20*innerWidth/innerHeight);
  const right=(innerWidth-width)/2/unit, forward=((innerHeight-height)/2/unit-.76)/.648;
  tx=left-w/2-right*C+forward*S;
  tz=back+h/2+right*S+forward*C;
  view();
}
function clearDraft(){
  unmount(9);
  for(const m of draftMeshes)m.dispose();
  draftMeshes=[];lastPreview="";
}
function maskRoom(i){
  for(const m of obscured)if(!m.isDisposed()){
    m.setEnabled?.(true);m.draftHidden=false;
  }
  obscured=i<0?[]:[...(meshes[i]||[]),...Object.values(motors[i]||{}),staff[i]].filter(Boolean);
  for(const m of obscured){m.setEnabled?.(false);m.draftHidden=true}
  revision++;
}
function paintPlan(){
  const {w,h,left,back}=plotFrame();
  const ink=phaseBuild?[]:hoverPlan||wallInk;
  const d=phaseBuild===3&&hoverPlan||draft;
  const painted=scanInk(ink,w,h);
  const rect=bounds(ink), closed=!phaseBuild&&!measure(ink).error;
  const key=JSON.stringify([left,phaseBuild,ink,d,pointStart,pick,brushMode,turn,freePlace,wallTool,drag?.error,drag?.item,!!drag?.moved]);
  if(key===lastPreview)return;
  clearDraft();handles=[];lastPreview=key;
  if(wallTool&&phaseBuild){
    const dx=Math.round(left-landX(d)),dy=h-d.h;
    for(let x=0;x<w;x++)for(let y=0;y<h;y++){
      if(!d.hall&&!openColumn(origin+x))continue;
      box(left-x-.5,.363,back+y+.5,.956,.04,.956,tile(d,x-dx,y-dy)?"a4e1d5":"bfced3");
    }
    wallSet(d,new Set(builtEdges),colors[d.type]);
    manualStation(9,d);furnish(9,d);
    drawHandles(perimeter(d).map(([x,y,u,v])=>[x+dx,y+dy,u+dx,v+dy]),plotFrame());
    draftMeshes=merge();
    if(drag?.run)$("architectHint").textContent=drag.error||area(d)+" ㎡ · 松手应用";
    return;
  }
  const valid=new Set(), active=drag?.item??pick;
  if(phaseBuild===3&&!drag&&!hoverPlan&&!turn&&!freePlace){
    const f=footprint(pick);
    for(let y=0;y<=h-f.h;y++)for(let x=0;x<=w-f.w;x++){
      const test=proposed(x,y,pick);
      if(!test||test.parts[0]&&!accessPath(test))continue;
      for(let i=x;i<x+f.w;i++)for(let j=y;j<y+f.h;j++)valid.add(i+j*w);
    }
  }
  const pieces=phaseBuild===3?fixtures(d):[];
  for(let x=0;x<w;x++)for(let y=0;y<h;y++){
    if(!phaseBuild&&!draft.hall&&!available({left:origin+x,w:1}))continue;
    const item=pieces.find(a=>inside(a,x+.5,y+.5));
    if(phaseBuild&&!tile(d,x,y))continue;
    const filled=(closed||brushMode)&&tile(painted,x,y);
    const color=item?(item.id===active?"ffc664":"a2cddc"):
      valid.has(x+y*w)||filled?"8be0c7":phaseBuild?"d9edf1":"b1d9dc";
    box(left-x-.5,.363,back+y+.5,.956,.04,.956,color);
  }
  const col=colors[d.type]||"008f84";
  if(!phaseBuild){
    if(closed)wallSet({...measure(ink),door:-1},new Set(builtEdges),col,left-rect.l,back+rect.t);
    else for(const [x,y,u,v] of ink)
      wall(left-(x+u)/2,back+(y+v)/2,x===u?.12:1,y===v?.12:1,"ee9751",.74);
    for(let x=0;x<=w;x++)for(let y=0;y<=h;y++){
      if(!d.hall&&![x-1,x].some(k=>k>=0&&k<w&&available({left:origin+k,w:1})))continue;
      const selected=pointStart&&x===pointStart[0]&&y===pointStart[1];
      const size=selected ? .38 : .115;
      box(left-x,.406,back+y,size,.046,size,selected?"ff9f24":"147a80");
    }
  }else{
    wallSet(d,new Set(builtEdges),col);
    if(phaseBuild===1)for(let x=1;x<w-1;x++){
      if(!doorSlot(d,x))continue;
      const mid=cellX(d,x),z=back+h-.57;
      box(mid,.414,z,.88,.048,.85,x===d.door?"ffac35":"008879");
      box(mid,.45,z,.43,.022,.09,white);
      box(mid,.45,z,.09,.023,.47,white);
    }
    if(phaseBuild===3){
      for(const [x,y] of accessPath(d)||[])tube(cellX(d,x),.403,back+y+.5,.19,.03,.19,"00836d");
      manualStation(9,d);furnish(9,d);
      const a=pieces.find(p=>p.id===active);
      if(a){
        const q=axes(a),px=left-q.x,pz=back+q.y;
        for(const s of [-1,1]){
          box(px+s*q.w*q.c,.409,pz+s*q.w*q.s,.055,.04,a.h,"ff9d22").rotation.y=-radians(a);
          box(px+s*q.h*q.s,.409,pz-s*q.h*q.c,a.w,.04,.055,"ff9d22").rotation.y=-radians(a);
        }
        box(px+q.s*q.h,.426,pz+q.c*q.h,.48,.05,.12,"00716b").rotation.y=-radians(a);
      }
    }
  }
  if(wallTool&&closed)drawHandles(ink,plotFrame());
  draftMeshes=merge();
  const info=$("architectHint");
  if(info&&drag?.moved)info.textContent=drag.error||(!phaseBuild?
    (rect?rect.w+" × "+rect.h+" 格 · ":"")+(measure(ink).error||"松手完成围墙"):
    phaseBuild===1?"点走廊旁的绿色加号设置入口":hoverPlan?"松手放置":"此处不能放置");
}
function redraw(){
  const d=draft,[w,h]=plotSize(),stage=phaseBuild;
  const done=d.parts.filter(Boolean).length,valid=stage===3&&validLayout(d,d.hall);
  const price=stage===3?changeCost():0;
  const insufficient=price>g.money;
  const label=["画墙","留门","定科室","摆设备"];
  const action=(name,cmd,cls="",off=false)=>'<button class="'+cls+'" '+(off?'disabled ':'')+'onclick="'+cmd+'">'+name+'</button>';
  const namesOfKit=stage===3?kit(d.type):[];
  const sub=stage===0&&!d.hall&&firstPlot()<0?"西翼已无连续 4 格空地":stage===0?(brushMode&&!wallInk.length?"点或拖动地砖增减面积，至少 12 ㎡":measure().error||area(measure())+" ㎡ · 设置入口时贴齐走廊"):stage===1?"点走廊旁的绿色加号设置入口":
    stage===2?"选择科室，再逐件配置必需设备":done<3?"点地面或拖入设备 · 还需 "+(3-done)+" 件":!valid?"通道被挡住了，请给主设备正前方留出通路":
    insufficient?"资金不足，请减少可选家具":"通道可达 · 拖动可调整，点设备可移除";
  let s='<header class="draftTop"><b>'+(remodel>=0?"调整布局":stage===3?names[d.type]:"空间设计")+'</b><span>¥'+g.money.toLocaleString()+'</span>'+
    action("×","planner.close()","exitPlan")+'</header>';
  if(remodel<0)s+='<div class="steps12">'+label.map((n,k)=>'<b class="'+(k===stage?'current':k<stage?'past':'')+'">'+(k<stage?'✓':k+1)+' '+n+'</b>').join("")+'</div>';
  s+='<section class="draftBody">';
  if(!stage&&!wallTool){
    s+='<div class="toolrow">'+action("西翼","resetPlot(false);redraw()",!d.hall?"chosen":"")+
      action("大厅旁","resetPlot(true);redraw()",d.hall?"chosen":"",g.rooms[3]>=0)+
      action(brushMode?"✓ 加减格":"加减格","brushMode=!brushMode;pointStart=null;planNote='';redraw()",brushMode?"chosen":"")+
      (savedPlan?action("继续建造","restoreDrawing(savedPlan);planUndo=[];redraw()","bare"):"")+'</div>';
    if(!d.hall)s+='<div class="plotstrip">'+action("‹","movePlot(-1)","",origin===0)+
      '<div title="西翼位置">'+Array.from({length:20},(_,k)=>'<i class="'+(!available({left:k,w:1})?"built ": "")+(k>=origin&&k<origin+8?"area":"")+'"></i>').join("")+'</div>'+
      action("›","movePlot(1)","",origin===12)+'</div>';
  }
  if(wallTool)s+='<div class="toolrow">'+action("整段拖墙","changeWallTool(1)",wallTool===1?"chosen":"")+action("局部推拉","changeWallTool(2)",wallTool===2?"chosen":"")+action("完成","changeWallTool(0)","bare")+'</div>';
  s+='<div id="architectHint" role="status">'+(planNote||(wallTool?(wallTool===2?"拖动墙顶任意一格，做出凹口或凸角":"拖动绿色把手，整段墙会跟随移动"):sub))+'</div>';
  if(stage!==2){
    s+='<div class="toolrow minor">'+action("撤销","rewind()","",!planUndo.length&&!pointStart);
    if(!wallTool&&(stage===3||!stage&&!measure().error))s+=action("拖墙","changeWallTool(1)","bare");
    if(!stage&&!wallTool)s+=action("清空","checkpoint();wallInk=[];pointStart=null;planNote=\'\';redraw()","",!wallInk.length)+'<small>'+(!measure().error?measure().w+' × '+measure().h:d.hall?'最大 4 × 5':'最大 8 × 6')+' 格</small>';
    if(stage)s+='<small>'+area(d)+' ㎡</small>';
    if(stage===3&&!wallTool)s+=action(freePlace?"自由摆放":"网格吸附","freePlace=!freePlace;planNote='';redraw()",freePlace?"chosen":"");
    s+='</div>';
  }else{
    s+='<div class="departments">'+(d.hall?[0,1,2,3]:[8,9,10,11,4,5,6,7,0,1,2,3]).map(k=>
      action('<b style="border-color:#'+colors[k]+'">'+names[k]+'</b><small>¥'+quote({...d,type:k})+' · '+kit(k)[0].name+'</small>',"chooseKit("+k+")")).join("")+'</div>';
  }
  if(stage===3&&!wallTool){
    s+='<div class="toolrow">'+action("必需 "+done+"/3","selectDevice(Math.max(0,draft.parts.findIndex(p=>!p)))",extras?"":"chosen")+
      action("家具","selectDevice(-1)",extras?"chosen":"")+action("移除","removeDevice()","warn",!fixtures(d).some(p=>p.id===pick))+'</div>';
    s+='<div class="angles">'+action("↶ 90°","setAngle(turn-90)")+'<input aria-label="旋转角度" type="range" min="0" max="359" value="'+turn+'" oninput="previewAngle(this)" onpointercancel="redraw()" onchange="setAngle(+this.value)"><b>'+turn+'°</b>'+action("90° ↷","setAngle(turn+90)")+'</div>';
    s+='<div class="devices">'+(extras?fittings:namesOfKit).map((a,j)=>{
      const k=extras?-j-1:j;
      return '<button data-kit="'+k+'" class="'+(pick===k?'held':'')+'" onclick="if(!event.detail)selectDevice('+k+')">'+
        (k>=0&&d.parts[k]?'✓ ':'')+a.name+'<small>'+(extras?'¥'+a.cost+' '+a.effect:a.w+'×'+a.h+' · ¥'+componentCost(d.type,j))+'</small></button>';
    }).join("")+'</div>';
  }
  s+='</section><div class="draftBottom">'+(stage&&remodel<0&&!wallTool?action("上一步","planBack()"):action("关闭","planner.close()"));
  if(stage<2)s+=action(stage?"选择科室":"设置入口","nextBuild()","go",stage?d.door<0:!!measure().error);
  if(stage===2)s+='<small>'+area(d)+' ㎡ · 含墙体及设备</small>'+(planUndo.at(-1)?.phaseBuild===3?action("恢复布局","rewind()"):"");
  if(stage===3&&wallTool)s+=action("返回设备 · "+area(d)+" ㎡","changeWallTool(0)","go");
  if(stage===3&&!wallTool)s+=action((remodel>=0?"保存布局":done<3?"当前造价":"确认开诊")+"　"+(price<0?"返还 ":"")+"¥"+Math.abs(price).toLocaleString(),"construct()","go",!valid||insufficient||conflict);
  planner.innerHTML=s+'</div>';
  if(planner.open){
    maskRoom(remodel>=0?remodel:d.hall?3:-1);
    fitPlot();paintPlan();
  }
  stamp=performance.now();
}
function movePlot(delta){
  if(wallInk.length)checkpoint();
  origin=Math.max(0,Math.min(12,origin+delta));pointStart=null;planNote="";redraw();
}
function construct(){
  if(!planner.open||phaseBuild!==3||drag||!validLayout(draft,draft.hall)||
     performance.now()-stamp<320)return;
  if(stalePage()){planNote="其他页面已保存，请先关闭并另存进度";return redraw()}
  const d=structuredClone(draft);
  if(remodel>=0&&busyPlan(remodel)){planNote="科室正在接诊，请稍后调整";return redraw()}
  if(remodel<0&&(d.hall?g.rooms[3]!==-1:!available(d))){
    planNote="这块地已被占用，请返回画墙";return redraw();
  }
  const old=structuredClone(g);
  if(!pay(changeCost()))return;
  let i=remodel>=0?remodel:d.hall?3:g.rooms.findIndex((r,n)=>n>=4&&r<0);
  if(i<0)i=g.rooms.length;
  if(i===3)g.annex=d;else g.wing[i]=d;
  g.rooms[i]=d.type;
  if(remodel<0){g.levels[i]=1;delete g.soil[i]}
  if(!save()){
    g=old;
    planNote="保存失败，未扣款。请检查存储空间或存档冲突";
    return redraw();
  }
  maskRoom(-1);clearDraft();
  if(i===3)room(i);
  else{
    meshes[i]?.forEach(m=>m.dispose());staff[i]?.dispose();
    west(i);
  }
  if(remodel<0){wallInk=[];savedPlan=null}
  planner.close();
  focusWing(centers[i]);tz=-1.2-d.h/2;
  scale=Math.max(.32,(d.w+2.6)/Math.max(25,20*innerWidth/innerHeight));view();
  toast(names[d.type]+(remodel<0?"已开放":"布局已更新"));
}

function focusWing(x = -19.8) {
  release();
  tx = x;
  tz = -2.1;
  az = 0.23;
  scale = 0.95;
  view();
  closePanel();
}
function undoWest(i) {
  if(g.crew.some(m=>m.to===i))return toast("请等待机动人员离开");
  let d = g.wing[i];
  if (
    !d ||
    g.used?.[i] ||
    queue(i).length ||
    g.p.some(
      (p) => p.plan.slice(p.stage).includes(d.type) && g.rooms.filter((r) => r === d.type).length === 1,
    )
  )
    return toast("已有患者预约，无法撤销");
  let cost = quote(d) + fittingCost(d.furniture) + refundStaff(i);
  g.money += cost;
  g.spent -= cost;
  g.rooms[i] = -1;
  g.levels[i] = 0;
  delete g.soil[i];delete g.wing[i];rebuildWalls();
  delete centers[i];
  meshes[i].forEach((m) => m.dispose());
  staff[i].dispose();
  delete staff[i];
  unmount(i);
  tags = tags.filter((t) => t.el !== nodes[i]);
  nodes[i].remove();
  delete nodes[i];
  save();
  closePanel();
  toast("已退回 ¥" + cost);
}

function closePanel() {
  mode = "";
  panel.style.display = "none";
}
const family = [
  "林",
  "周",
  "秦",
  "苏",
  "钱",
  "白",
  "沈",
  "陈",
  "夏",
  "许",
  "陆",
  "温",
  "邵",
  "何",
  "方",
  "顾",
  "蒋",
];
const given = ["言", "望舒", "沐阳", "珂", "子衿", "然", "雨", "明远", "柠", "禾", "秋", "淮"];
function fullName(id) {
  return family[id % family.length] + given[(id * 7 + Math.floor(id / 17)) % given.length];
}
function patientLabel(id) {
  return String(id + 1).padStart(4, "0") + " " + fullName(id);
}
function stageName(r) {
  return r === -1 ? "挂号" : r === -2 ? "离院" : names[r];
}
function seatName(n) {
  const a = seats[n];
  if (!a) return "";
  if (a.x < -10) return "西翼 " + (n - 11) + " 号";
  const num = Math.round((Math.abs(a.x) - 3.7) / 0.95) + (a.z > 4 ? 6 : 1);
  return (a.x > 0 ? "绿区 " : "蓝区 ") + num + " 号";
}
function patientStatus(p) {
  if (p.slot === -2) return "离院中";
  if(p.slot>=0&&!doctorOnDuty(p.slot)&&!p.walk&&!ahead(p))return "等待医生";
  if (p.task > 0) return "接诊中";
  if (p.rise > 0) return "叫号起身";
  if (p.sitting) return "就座候诊";
  if (p.seat != null && !p.called) return "前往座位";
  if (p.called && p.walk) return "叫号返回";
  return p.walk ? "前往" : "等候";
}
function waitBoard(row, act) {
  const waiting = g.p.filter(p => p.slot >= 0 && !p.task && p.wait > 0)
    .sort((a,b) => b.wait - a.wait || a.order - b.order);
  const seated = waiting.filter(p => p.sitting);
  let out = '<div class="focus"><small>候诊 ' + waiting.length + ' 人 · 已就座 ' + seated.length +
    ' 人</small><h2>' + (waiting.length ? '最长等待 ' + Math.floor(waiting[0].wait) + ' 秒' : '暂无排队') +
    '</h2><p>按本环节已等待时间排序，含在途患者。</p></div>';
  const rooms = new Set(waiting.map(p => p.slot));
  for (const i of rooms) {
    const group = waiting.filter(p => p.slot === i);
    out += row('<span>' + names[g.rooms[i]] + ' · ' + group.length + ' 人<small>' +
      (i < 4 ? "主楼" : "西翼") + ' ' + (i + 1) + ' 室 · 最长 ' + Math.floor(group[0].wait) + ' 秒</small></span>',
      act("排班", "openPanel(&quot;排班&quot;," + i + ")"));
  }
  if (waiting.length) out += '<h4>候诊名单</h4>';
  for (const p of waiting) {
    out += row('<span>' + patientLabel(p.id) + ' · ' + Math.floor(p.wait) + ' 秒<small>' +
      patientStatus(p) + ' · ' + (p.seat == null ? names[g.rooms[p.slot]] : seatName(p.seat)) +
      '</small></span>', act("跟随", "follow(" + p.id + ")"));
  }
  return out + act("全部患者", "openPanel('患者')");
}
function details(id, row, act) {
  let p = g.p.find((p) => p.id === id);
  if (!p)
    return "<p>" + fullName(id) + " 已完成就诊并离开医院。</p>" + act("查看其他患者", "openPanel('患者')");
  let index = queue(p.slot).indexOf(p);
  return (
    '<div class="focus"><small>门诊号 ' +
    String(id + 1).padStart(4, "0") +
    "</small><h2>" +
    fullName(id) +
    "</h2><p>" +
    patientStatus(p) +
    " · " +
    stageName(p.plan[p.stage]) +
    "</p></div>" +
    (p.seat != null ? row("候诊座位", seatName(p.seat)) : "") +
    row("前方等候", Math.max(0, index) + " 人") +
    row("本环节已等待", Math.floor(p.wait) + " 秒") +
    row("已支付", "¥" + (p.paid ?? p.plan.slice(0, p.stage).reduce((v, r) => v + (fees[r] || 0), 0))) +
    '<div class="journey">' +
    p.plan
      .map(
        (r, k) =>
          '<span class="' +
          (p.stage === k ? "here" : "") +
          '">' +
          (k < p.stage ? "✓ " : "") +
          stageName(r) +
          "</span>",
      )
      .join("") +
    "</div>" +
    act("跟随患者", "follow(" + id + ")") +
    " " +
    act("查看队列", "openPanel('患者')")
  );
}
const careSteps = [
  "全科问诊","样本分析","配药核对","病床护理","扫描床进给","儿科问诊",
  "口腔检查","步态训练","心电监测","视力检查","超声扫查","耳鼻喉检查"
];
let watching = null;
function careStatus(i,p) {
  if(i>=0&&!doctorOnDuty(i))return "等待医生";
  if (!p) return queue(i).length ? "等待入室" : "待诊";
  const f = progressOf(i,p);
  if(i>=0 && i<3 && f>.47 && f<.88)return ["核对病历","核对样本","发放药品"][i]+" "+Math.floor(f*100)+"%";
  return (f < 0.2 ? "准备" : f >= 0.8 ? "收尾" : careSteps[g.rooms[i]]) + " " + Math.floor(f*100) + "%";
}
function observeRoom(i) {
  if (g.rooms[i] == null || g.rooms[i] < 0) return;
  release();
  closePanel();
  watching = {i, tx, tz, az, scale};
  tx = centers[i];
  tz = g.wing[i] ? -1.2 - g.wing[i].h/2 : -3.8;
  az = 0.32;
  scale = Math.max(0.26, ((g.wing[i]?.w || 4.6) + 1.7) / Math.max(25,20*innerWidth/innerHeight));
  pin.style.display = "flex";
  view();
  track();
}
function stopWatching() {
  const was = watching;
  release();
  if (!was) return;
  ({tx, tz, az, scale} = was);
  view();
  openPanel("房间",was.i);
}
let tracking = null;
const pin = $("follow");
function follow(id) {
  sceneDirty = true;
  closePanel();
  tracking = id;
  scale = innerWidth < 650 ? 0.37 : 0.48;
  pin.style.display = "flex";
}
function release() {
  sceneDirty = true;
  watching = null;
  tracking = null;
  pin.style.display = "none";
}
pin.onclick = stopWatching;
function track() {
  if (watching) {
    const i = watching.i;
    const p = queue(i).find(a => a.task > 0);
    const label = names[g.rooms[i]] + " · " + careStatus(i,p) + "　×";
    if (pin.textContent !== label) {
      pin.textContent = label;
      pin.ariaLabel = label.slice(0,-1) + "返回房间";
    }
    return;
  }
  if (tracking === null) return;
  if(tracking<=-100){
    const k=-100-tracking,m=g.crew[k];
    if(!m)return release();
    tx=m.x;tz=m.z;view();
    pin.textContent=jobs[m.role]+fullName(71+k)+" · "+crewStatus(m)+"　×";
    pin.ariaLabel="结束跟随";return;
  }
  let p = g.p.find((a) => a.id === tracking);
  if (!p) {
    release();
    toast("本次就诊结束");
    return;
  }
  const actor = people.get(p.id);
  tx = actor?.position.x ?? p.x;
  tz = actor?.position.z ?? p.z;
  view();
  const label = patientLabel(p.id) + " · " + patientStatus(p) + " · " +
    (p.seat == null ? stageName(p.plan[p.stage]) : seatName(p.seat)) + "　×";
  if (pin.textContent !== label) {
    pin.textContent = label;
    pin.ariaLabel = label.slice(0, -1) + "结束跟随";
  }
}
function pickPerson(e) {
  let closest = null,
    best = Math.max(17, (innerWidth / W) * 0.52);
  for (let [id, m] of people) {
    let a = V.Project(
        m.position.add(new V(0, 0.79, 0)),
        B.Matrix.IdentityReadOnly,
        sc.getTransformMatrix(),
        new B.Viewport(0, 0, innerWidth, innerHeight),
      ),
      dist = Math.hypot(a.x - e.x, a.y - e.y);
    if (dist < best) {
      best = dist;
      closest = id;
    }
  }
  if (closest === null) return false;
  openPanel("就诊详情", closest);
  return true;
}
function openPanel(m, i = -1) {
  if(m==="建造")return launchPlan(i===3);
  panelHold = false;
  release();
  mode = m;
  selected = i;
  panel.style.display = "block";
  draw();
  panel.scrollTop = 0;
}
function draw() {
  let s = selected,
    r = g.rooms[s],
    v = "<h3>" + (mode === "房间" ? names[r] : mode) + '<button onclick="closePanel()">×</button></h3>',
    row = (a, b) => "<div class=row><strong>" + a + "</strong>" + b + "</div>",
    act = (a, b) => '<button class=primary onclick="' + b + '">' + a + "</button>";
  if (mode === "布置") {
    let list = [...(g.annex?[3]:[]),...Object.keys(g.wing).map(Number)];
    v +=
      "<p>选择科室调整设备和家具。药品柜与护理车合计最多提升 20% 效率，舒适度可提升医院评分。</p>" +
      list
        .map((i) =>
          row(
            names[g.rooms[i]] + " · " + area(planned(i)||g.wing[i]) + " ㎡",
            act(planned(i)?"调整布局":"布置家具", "decorate(" + i + ")"),
          ),
        )
        .join("") +
      act("新建科室", "openPanel('建造')");
  }
  if(mode==="环境卫生")v+=sanitationUI(row,act);
  if (mode === "人员") v += crewUI(row, act);
  if (mode === "排班") v += rosterUI(s, act, row);
  if (mode === "三日挑战") v += projectsUI(act);
  if (mode === "确认挑战") v += confirmProjectUI(s,act);
  if (mode === "运营") v += finances(row, act);
  if (mode === "目标") v += goalUI(act, row);
  if (mode === "运营计划") v += planDay(act, row);
  if (mode === "就诊详情") v += details(s, row, act);
  if (mode === "候诊调度") v += waitBoard(row, act);
  if (mode === "患者")
    v +=
      row("实时队列", act("候诊调度", "openPanel('候诊调度')")) +
      "<p>在院 " +
      g.p.length +
      " 人 · 就座 " +
      g.p.filter((p) => p.sitting).length +
      " 人 · 含在途和接诊中</p>" +
      [-1, ...g.rooms.keys()]
        .map((i) =>
          i >= 0 && g.rooms[i] < 0
            ? ""
            : row(i < 0 ? "挂号接待" : names[g.rooms[i]], queue(i).length + " 人"),
        )
        .join("") +
      row("离院途中", queue(-2).length + " 人") +
      "<h4>在院名单</h4>" +
      g.p
        .map((p) =>
          row(
            patientLabel(p.id) + " · " + stageName(p.plan[p.stage]),
            act("详情", "openPanel(&quot;就诊详情&quot;," + p.id + ")"),
          ),
        )
        .join("");
  if (mode === "房间")
    v +=
      row(careStatus(s,queue(s).find(p=>p.task>0)),act("观察诊疗","observeRoom("+s+")")) +
      row("洁净度 "+cleanScore(s),g.soil[s]?act("清扫 ¥75","cleanRoom("+s+")"):act("环境卫生","openPanel(&quot;环境卫生&quot;)")) +
      row("当前分配", queue(s).length + " 人") +
      row("当班员工", g.levels[s] + " 人") +
      row("单次收入", "¥" + serviceFee(r)) +
      row("累计服务 / 营收", (g.visits[s] || 0) + " 人次 · ¥" + (g.turnover[s] || 0)) +
      (s >= 4
        ? row(
            "西翼 · " + area(g.wing[s]) + " ㎡ · 效率 +" + bonus(g.wing[s]) + "%",
            g.used?.[s] ? "已投入运营" : act("撤销建造", "undoWest(" + s + ")"),
          )
        : "") +
      (s >= 4 || planned(s) ? act(planned(s)?"调整布局":"布置家具", "decorate(" + s + ")") + " " : "") +
      act("调配人员", "openPanel(&quot;排班&quot;," + s + ")") + " " +
      act("候诊调度", "openPanel('候诊调度')") +
      (s === 3 && !g.used?.[s] ? ' <button onclick="undo()">撤销建造</button>' : "");
  if (panel.lastHTML !== v) {
    panel.lastHTML = v;
    panel.innerHTML = v;
  }
}
function pay(n) {
  if (g.money < n) {
    toast("资金不足");
    return false;
  }
  g.money -= n;
  g.spent += n;
  return true;
}
function hire(i) {
  recruit(i, 0);
}
function undo() {
  if(g.crew.some(m=>m.to===3))return toast("请等待机动人员离开");
  if (
    g.used?.[3] ||
    queue(3).length ||
    (g.rooms[3] === 3 && g.p.some((p) => p.plan.slice(p.stage).includes(3)))
  )
    return toast("已有患者预约，无法撤销");
  let n = (g.annex ? quote(g.annex)+fittingCost(g.annex.furniture) : prices[g.rooms[3]]) + refundStaff(3);
  delete g.soil[3];delete g.annex;
  g.money += n;
  g.spent -= n;
  g.rooms[3] = -1;
  g.levels[3] = 0;
  room(3);
  save();
  closePanel();
  toast("已退回 ¥" + n);
}
const pts = new Map();
let start = null, pinch = null, multi = false;
function clearGesture() {
  pts.clear();
  start = pinch = drag = null;
  multi = false;
}
globalThis.addEventListener?.("blur", clearGesture);
globalThis.addEventListener?.("pagehide", () => { clearGesture(); save(); });
function pair() {
  const [a, b] = pts.values();
  return {
    x: (a.x + b.x) / 2, y: (a.y + b.y) / 2,
    distance: Math.hypot(a.x - b.x, a.y - b.y),
    angle: Math.atan2(a.y - b.y, a.x - b.x),
  };
}
function panTo(anchor, point) {
  const after = floorPick(point).pickedPoint;
  if(campusEnabled){tx=Math.max(-24,Math.min(24,tx+anchor.x-after.x));tz=Math.max(-16,Math.min(17,tz+anchor.z-after.z));view();return}
  tx = Math.max(-31, Math.min(13, tx + anchor.x - after.x));
  tz = Math.max(-10, Math.min(10, tz + anchor.z - after.z));
  view();
}
c.onpointerdown = (e) => {
  if(planner.open)return planner.onpointerdown(e);
  if (e.button != null && e.button !== 0) return;
  c.setPointerCapture(e.pointerId);
  pts.set(e.pointerId, e);
  multi ||= pts.size > 1;
  start = multi ? null : e;
  pinch = pts.size === 2 ? pair() : null;
};
c.onpointermove = (e) => {
  if(planner.open)return planner.onpointermove(e);
  const old = pts.get(e.pointerId);
  if (!old) return;
  pts.set(e.pointerId, e);
  if (multi) {
    if (pts.size !== 2) return;
    const prev = pinch;
    pinch = pair();
    if (!prev || Math.min(prev.distance, pinch.distance) < 14) return;
    release();
    const anchor = floorPick(prev).pickedPoint;
    const turn = pinch.angle - prev.angle;
    az -= Math.atan2(Math.sin(turn), Math.cos(turn));
    zoom(prev.distance / pinch.distance);
    panTo(anchor, pinch);
    return;
  }
  if (start && Math.hypot(e.x - start.x, e.y - start.y) < 7) return;
  release();
  panTo(floorPick(start || old).pickedPoint, e);
  start = null;
};
c.onpointercancel = c.onlostpointercapture = (e) => {
  if(planner.open)return planner.onpointercancel(e);
  if (pts.has(e.pointerId)) clearGesture();
};
c.onpointerup = (e) => {
  if(planner.open)return planner.onpointerup(e);
  if (!pts.delete(e.pointerId)) return;
  const tap = !multi && start && Math.hypot(e.x - start.x, e.y - start.y) < 7;
  start = null;
  pinch = pts.size === 2 ? pair() : null;
  if (!pts.size) multi = false;
  if (!tap) return;
  const label = tagAt(e);
  if (label) {
    if(["员工餐厅","洗手间"].includes(label.textContent))return openPanel("人员");
    const i = nodes.indexOf(label);
    return openPanel(i < 0 ? "患者" : g.rooms[i] < 0 ? "建造" : "房间", i);
  }
  if (pickPerson(e)) return;
  let hit = soft ? floorPick(e) : sc.pick(e.x, e.y);
  if (hit.hit) {
    let { x, z } = hit.pickedPoint,
      i = centers.findIndex((a, k) => Math.abs(x - a) < (k >= 4 ? g.wing[k]?.w / 2 : 2.32));
    if (x < -9.6 && z < -1 && z >= -7.4 && i < 0) return openPanel("建造");
    if (z < -1 && z > -7.4 && i >= 0) return openPanel(g.rooms[i] === -1 ? "建造" : "房间", i);
    if (Math.abs(x) < 2.8 && z > 1 && z < 6) return openPanel("患者");
  }
  closePanel();
};
c.onwheel = (e) => {
  e.preventDefault();
  if(planner.open)return;
  zoom(e.deltaY > 0 ? 1.1 : 0.91);
};
const ctx = soft ? c.getContext("2d",{alpha:false}) : null;
function floorPick(e) {
  let a = ((innerWidth / 2 - e.x) * W) / innerWidth,
    b = ((e.y - innerHeight / 2) * H) / innerHeight / 0.648 - 0.3;
  return {
    hit: true,
    pickedPoint: { x: tx + a * Math.cos(az) + b * Math.sin(az), z: tz - a * Math.sin(az) + b * Math.cos(az) },
  };
}
const paletteCache = new Map();
function tint(col, f) {
  let key = col + f;
  if (paletteCache.has(key)) return paletteCache.get(key);
  let a = parseInt(col, 16);
  let str = "rgb(" + [a >> 16, (a >> 8) & 255, a & 255].map((x) => Math.round(x * f)).join(",") + ")";
  paletteCache.set(key, str);
  return str;
}
// Rasterize each actor as a depth-tested skinned mesh. The canvas path shares the
// bind positions, indices, normals and pose matrices with the WebGL renderer.
function avatarImage(root, unit) {
  const a = root.raster,
    v = a.v;
  const u = Math.min(145, Math.max(24, Math.ceil(unit * root.scaling.x * 1.35)));
  const width = Math.ceil(u * 3.2),
    height = Math.ceil(u * 3.3);
  const yaw = az - root.rotation.y;
  if (!a.dirty && a.unit === u && (a.yaw === yaw ||
      (a.resting && scale>.48 && Math.abs(a.yaw-yaw)<.035 && a.camera===az))) return a.canvas;
  a.camera=az;
  a.yaw = yaw;
  a.unit = u;
  a.dirty = false;
  if (!a.canvas) {
    a.canvas = document.createElement("canvas");
    a.screen = new Float32Array((v.positions.length / 3) * 6);
  }
  if (a.canvas.width !== width || a.canvas.height !== height) {
    a.canvas.width = width;
    a.canvas.height = height;
    a.ctx = a.canvas.getContext("2d");
    a.image = a.ctx.createImageData(width, height);
    a.depth = new Float32Array(width * height);
  }
  let depth = a.depth,
    rgba = a.image.data,
    screen = a.screen;
  depth.fill(-Infinity);
  rgba.fill(0);
  let sin = Math.sin(az - root.rotation.y),
    cos = Math.cos(az - root.rotation.y);
  let matrices = a.mesh.skeleton.getTransformMatrices(a.mesh);
  for (let j = 0, b = 0, t = 0; j < v.positions.length; j += 3, b += 4, t += 6) {
    const x = v.positions[j],
      y = v.positions[j + 1],
      z = v.positions[j + 2];
    const nx = v.normals[j],
      ny = v.normals[j + 1],
      nz = v.normals[j + 2];
    let X = 0,
      Y = 0,
      Z = 0,
      NX = 0,
      NY = 0,
      NZ = 0;
    for (let k = b; k < b + 2; k++) {
      let w = v.matricesWeights[k];
      if (!w) continue;
      let i = v.matricesIndices[k] * 16,
        m = matrices;
      X += w * (m[i] * x + m[i + 4] * y + m[i + 8] * z + m[i + 12]);
      Y += w * (m[i + 1] * x + m[i + 5] * y + m[i + 9] * z + m[i + 13]);
      Z += w * (m[i + 2] * x + m[i + 6] * y + m[i + 10] * z + m[i + 14]);
      NX += w * (m[i] * nx + m[i + 4] * ny + m[i + 8] * nz);
      NY += w * (m[i + 1] * nx + m[i + 5] * ny + m[i + 9] * nz);
      NZ += w * (m[i + 2] * nx + m[i + 6] * ny + m[i + 10] * nz);
    }
    let forward = X * sin + Z * cos;
    screen[t] = width * 0.5 + (Z * sin - X * cos) * u;
    screen[t + 1] = height * 0.61 + (0.648 * forward - 0.762 * Y) * u;
    screen[t + 2] = 0.762 * forward + 0.648 * Y;
    let light =
      0.71 +
      0.38 * Math.max(0, 0.82 * NY + 0.38 * (NX * cos - NZ * sin) + 0.42 * (NX * sin + NZ * cos)) +
      0.065 * NY;
    for (let c = 0; c < 3; c++) screen[t + 3 + c] = v.colors[b + c] * 255 * light;
  }
  for (let k = 0; k < v.indices.length; k += 3) {
    const A = v.indices[k] * 6,
      B = v.indices[k + 1] * 6,
      C = v.indices[k + 2] * 6;
    const ax = screen[A],
      ay = screen[A + 1],
      bx = screen[B],
      by = screen[B + 1],
      cx = screen[C],
      cy = screen[C + 1];
    const dx = bx - ax,
      dy = by - ay,
      ex = cx - ax,
      ey = cy - ay,
      det = dx * ey - ex * dy;
    if (det >= -0.001) continue;
    let lo = Math.max(0, Math.ceil(Math.min(ax, bx, cx))),
      hi = Math.min(width - 1, Math.floor(Math.max(ax, bx, cx)));
    let top = Math.max(0, Math.ceil(Math.min(ay, by, cy))),
      bottom = Math.min(height - 1, Math.floor(Math.max(ay, by, cy)));
    for (let y = top; y <= bottom; y++)
      for (let x = lo; x <= hi; x++) {
        let u = ((x - ax) * ey - (y - ay) * ex) / det,
          r = (dx * (y - ay) - dy * (x - ax)) / det,
          s = 1 - u - r;
        if (u < -0.0001 || r < -0.0001 || s < -0.0001) continue;
        let i = y * width + x,
          z = s * screen[A + 2] + u * screen[B + 2] + r * screen[C + 2];
        if (z < depth[i]) continue;
        depth[i] = z;
        i *= 4;
        for (let j = 0; j < 3; j++)
          rgba[i + j] = s * screen[A + 3 + j] + u * screen[B + 3 + j] + r * screen[C + 3 + j];
        rgba[i + 3] = 255;
      }
  }
  a.ctx.putImageData(a.image, 0, 0);
  return a.canvas;
}

function paint() {
  sc.setTransformMatrix(cam.getViewMatrix(), cam.getProjectionMatrix());
  let C = Math.cos(az),
    S = Math.sin(az),
    u = c.width / W,
    Y = 0.648,
    X = 0.762;
  let list = [];
  if (items.length > 3800 || revision !== paint.rev) {
    items = items.filter((o) => !o.m.isDisposed());
    paint.rev = revision;
  }
  let key = [tx, tz, az, W, H, c.width, c.height, revision].join("/");
  let stable = paint.key === key;
  if (!stable) {
    paint.key = key;
    paint.fixed = [];
  }
  let culled = new Set();
  for (let m of cast) {
    let x = m.position.x - tx,
      z = m.position.z - tz;
    if (Math.abs(z * S - x * C) > W / 2 + 1 || Math.abs((x * S + z * C) * Y) > H / 2 + 2) culled.add(m);
  }
  for (let o of items) {
    let { m, k, parent, w, h, d, col } = o;
    if (m.draftHidden || (parent && culled.has(parent)) || (!parent && stable && !m.dynamic) || m.isDisposed()) continue;
    let { x, y, z } = m.position,
      rot = m.rotation.y||0;
    if (parent) {
      let t = parent.parent || parent;
      rot = t.rotation.y;
      if (parent.parent) {
        let co = Math.cos(parent.rotation.x),
          si = Math.sin(parent.rotation.x);
        [x, y, z] = [
          x + parent.position.x,
          y * co - z * si + parent.position.y,
          z * co + y * si + parent.position.z,
        ];
      }
      let f = t.scaling.x;
      [x, y, z] = [
        t.position.x + f * (x * Math.cos(rot) + z * Math.sin(rot)),
        t.position.y + f * y,
        t.position.z + f * (z * Math.cos(rot) - x * Math.sin(rot)),
      ];
      w *= f;
      h *= f;
      d *= f;
    }
    if (m.rotation.x > 1) [d, h] = [h, d];
    let a = x - tx,
      b = z - tz,
      l = a * S + b * C,
      px = c.width / 2 + u * (b * S - a * C),
      py = c.height / 2 + u * (l * Y - (y - 0.6) * X),
      r = u * (w + d + h);
    if (px < -r || py < -r || px > c.width + r || py > c.height + r) continue;
    let depth = l + Math.min(parent && cast.has(parent) ? 2.5 : 1, y) * 0.65;
    if (y + h / 2 < 0.46) depth = -500 + y * 300;
    else if (Math.abs(z) > 7.9 && Math.abs(z) < 12 && y > 0) depth = l + y * 1.8;
    else if (w > 3 || d > 3) depth += Math.abs(w * S) * 0.18 + Math.abs(d * C) * 0.18;
    if (h < 0.06 && parent) depth = l - 0.8;
    if (m.overhead) depth = l + 2.1;
    if (m.backPanel) depth=l+.08;
    if(m.gripLayer)depth=200+m.gripLayer;
    if(m.deskTop)depth=l+1.08+(y-1.37)*2;
    if(m.screenPart||m.finish==="monitor"||m.finish==="sonar")depth=l+1.23;
    if(m.labPart)depth=l+1.52+y*.24;
    if (m.ctSupport) depth=l-.52;
    if (m.trayOffset!=null) depth=l+1.13+2*(y-1.4);
    if (k === 3) depth = l + 0.88;
    let entry = {
      px,
      py,
      w: (w * u) / 2,
      h: (h * u) / 2,
      d: (d * u) / 2,
      finish:m.finish,mould:m.mould,col: m.material.name || col,
      k,
      depth,
      rot,
    };
    if (!parent && !m.dynamic) paint.fixed.push(entry);
    else list.push(entry);
  }
  for (const actor of cast) {
    if (actor.draftHidden || culled.has(actor)) continue;
    const x = actor.position.x - tx,
      z = actor.position.z - tz,
      l = x * S + z * C,
      y = actor.position.y;
    list.push({
      actor,
      px: c.width / 2 + u * (z * S - x * C),
      py: c.height / 2 + u * (l * Y - (y - 0.6) * X),
      depth: l + y * 0.65 + 0.56,
      unit: u,
    });
  }
  if (!stable) paint.fixed.sort((a, b) => a.depth - b.depth);
  if (!stable) {
    paint.base ??= document.createElement("canvas");
    paint.base.width = c.width;
    paint.base.height = c.height;
    let bg = paint.base.getContext("2d");
    bg.fillStyle = "#a2d490";
    bg.fillRect(0, 0, c.width, c.height);
    drawSorted(
      bg,
      paint.fixed.filter((o) => o.depth < -100),
    );
    paint.fixed = paint.fixed.filter((o) => o.depth >= -100);
  }
  ctx.drawImage(paint.base, 0, 0);
  list.push(...paint.fixed);
  drawSorted(
    ctx,
    list.sort((a, b) => a.depth - b.depth),
  );
}
// Cache the projected silhouette and surface highlights of a mould at each view.
const mouldSprites=new Map();
let spritePixels=0;
function drawMould(ctx,name,kind,px,py,w,h,d,co,si,col){
  const key=[name,kind,Math.round(w*4),Math.round(h*4),Math.round(d*4),co.toFixed(3),si.toFixed(3),col].join("/");
  let sprite=mouldSprites.get(key);
  if(!sprite){
    const a=Math.ceil(w+d+3),b=Math.ceil(h*.762+(w+d)*.648+4);
    sprite=document.createElement("canvas");sprite.width=2*a;sprite.height=2*b;
    const pen=sprite.getContext("2d");
    const rows=profile(name).rings.map(r=>r.map(([x,y,z])=>[
      a+2*(-x*w*co+z*d*si),b+2*((x*w*si+z*d*co)*.648-y*h*.762),x*w*si+z*d*co]));
    const sides=[];
    for(let j=1;j<rows.length;j++){
      const lower=rows[j-1],upper=rows[j];
      for(let i=0;i<lower.length;i++){
        const n=(i+1)%lower.length;
        const q=[lower[i],lower[n],upper[n],upper[i]];
        const dx=q[1][0]-q[0][0],dy=q[1][1]-q[0][1],dz=q[1][2]-q[0][2];
        if(dx*(q[3][1]-q[0][1])-dy*(q[3][0]-q[0][0])>0)continue;
        const f=.82+.16*dz/Math.max(.001,Math.hypot(dx*.5,dz))+.20*(j/(rows.length-1)-.5);
        sides.push({q,f,z:q[0][2]+q[1][2]+j*h*.28});
      }
    }
    function path(q){
      pen.beginPath();for(const p of q)pen.lineTo(p[0],p[1]);pen.closePath();
    }
    for(const {q,f} of sides.sort((a,b)=>a.z-b.z)){
      path(q);pen.fillStyle=pen.strokeStyle=tint(col,f);pen.fill();pen.lineWidth=.7;pen.stroke();
    }
    path(rows.at(-1));
    const spec=pen.createLinearGradient(a-w,b-h,a+w,b+h);
    spec.addColorStop(0,tint(col,1.15));spec.addColorStop(.5,tint(col,1.03));spec.addColorStop(1,tint(col,.89));
    pen.fillStyle=spec;pen.fill();pen.lineWidth=.8;pen.strokeStyle="rgba(255,255,255,.62)";pen.stroke();
    const tex=surfaceMap(kind).canvas;
    if(tex){
      pen.globalCompositeOperation="source-atop";pen.globalAlpha=kind==="oak" ? .53:.18;
      pen.drawImage(tex,0,0,2*a,2*b);
    }
    if(spritePixels>5000000){mouldSprites.clear();spritePixels=0}
    spritePixels+=4*a*b;mouldSprites.set(key,sprite);
  }
  ctx.drawImage(sprite,px-sprite.width/2,py-sprite.height/2);
}


function drawSorted(ctx, list) {
  const X = 0.762,
    Y = 0.648;
  for (let { px, py, w, h, d, col, k, rot, actor, unit, mould, finish } of list) {
    if (actor) {
      let image = avatarImage(actor, unit),
        width = 3.2 * unit * actor.scaling.x,
        height = 3.3 * unit * actor.scaling.x;
      ctx.drawImage(image, px - width * 0.5, py - height * 0.61, width, height);
      continue;
    }
    let co = Math.cos(az - rot),
      si = Math.sin(az - rot);
    if(finish==="shade"){
      const img=surfaceMap(finish).canvas;
      if(img){
        ctx.save();ctx.translate(px,py);ctx.transform(co,-si*Y,si,co*Y,0,0);
        ctx.globalAlpha=.88;ctx.drawImage(img,-w,-d,2*w,2*d);ctx.restore();
      }
      continue;
    }
    if(mould){drawMould(ctx,mould,finish,px,py,w,h,d,co,si,col);continue}
    if (k === 1) {
      ctx.beginPath();
      let rx = Math.hypot(co * w, si * d),
        ry = Math.hypot(h * X, Math.hypot(si * w, co * d) * Y);
      ctx.ellipse(px, py, rx, ry, 0, 0, 7);
      let gr = ctx.createLinearGradient(px - rx * 0.4, py - ry, px + rx * 0.4, py + ry);
      gr.addColorStop(0, tint(col, 1.12));
      gr.addColorStop(1, tint(col, 0.77));
      ctx.fillStyle = gr;
      ctx.fill();
      continue;
    }
    if (k === 3) {
      // Sweep the bore along its projected axis. Bounded layers avoid gaps
      // near side-on views without adding dozens of scene entries.
      const u=w/1.08, side=Math.sign(co)||1, slices=Math.min(48,Math.ceil(d*1.5));
      ctx.save();
      ctx.translate(px,py);
      const ring=(z,outer,inner,color)=>{
        ctx.save();
        ctx.translate(z*si*u,z*co*Y*u);
        ctx.transform(-Math.max(.045,Math.abs(co))*side*u,si*Y*u,0,-X*u,0,0);
        ctx.beginPath();
        ctx.arc(0,0,outer,0,2*Math.PI);
        ctx.moveTo(inner,0);
        ctx.arc(0,0,inner,0,2*Math.PI);
        ctx.fillStyle=color;
        ctx.fill("evenodd");
        ctx.restore();
      };
      for(let n=0;n<=slices;n++){
        const z=.38*(2*n/slices-1);
        ring(z*side,gantryProfile[2][0]-Math.max(0,Math.abs(z)-.31),.65,tint(col,.83));
      }
      ring(.38*side,1.01,.71,tint(col,1.02));
      if(side>0) ring(.385,.79,.696,tint(mint,1.04));
      ctx.restore();
      continue;
    }
    function face(f, ...pts) {
      ctx.beginPath();
      for (let [i, j, v] of pts)
        ctx.lineTo(px - i * w * co + j * d * si, py + (i * w * si + j * d * co) * Y - v * h * X);
      ctx.closePath();
      ctx.fillStyle = tint(col, f);
      ctx.fill();
      if(finish){
        const display=finish==="monitor"||finish==="sonar";
        const top=pts[0][2]===1;
        const front=pts[0][1]===pts[1][1]&&pts[1][1]===pts[2][1];
        const image=surfaceMap(finish).canvas;
        if(image&&((display&&front)||(!display&&(top||front)))){
          ctx.save();ctx.clip();
          ctx.translate(px,py);
          if(top)ctx.transform(co,-si*Y,si,co*Y,0,-h*X);
          else ctx.transform(co,-si*Y,0,X,j*d*si,j*d*co*Y);
          if(!display){ctx.globalCompositeOperation="multiply";ctx.globalAlpha=finish==="stone" ? .61:.85}
          ctx.drawImage(image,-w,top?-d:-h,2*w,2*(top?d:h));
          ctx.restore();
        }
      }
      ctx.strokeStyle = ctx.fillStyle;
      ctx.lineWidth = 0.45;
      ctx.stroke();
    }
    let i = Math.sign(si) || 1,
      j = Math.sign(co) || 1;
    face(0.76, [i, -1, -1], [i, 1, -1], [i, 1, 1], [i, -1, 1]);
    face(0.9, [-1, j, -1], [1, j, -1], [1, j, 1], [-1, j, 1]);
    face(1.025, [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]);
  }
}
let prev = 0;
const goalButton = $("goal");
goalButton.onclick = () => openPanel("目标");
function updateGoal() {
  let [title, hint, total, read] = mission(),
    value = Math.min(total, read());
  goalButton.innerHTML =
    "<span>" +
    (value === total ? "✓" : "✦") +
    "</span> " +
    title +
    "　" +
    (value === total ? "领取奖励" : value + " / " + total);
  goalButton.className = value === total ? "earned" : "";
}
if(!campusEnabled){
  btn("zoom", null, "西翼", () => focusWing()).style.color = "#008e83";
  if(typeof createCampus==="function")btn("zoom",null,"湖畔",()=>switchMap("lake")).style.color="#008e83";
}
function switchMap(name){
  if(!save()||!writeLocal("tomorrow-map",name))return toast("请检查浏览器存储空间");
  location.reload();
}
let poseTime = g.t-1;
function animateStaff(dt) {
  for (let { car, x, dir } of traffic) car.position.x = ((x + 56 + dir * ((g.t * 2.45) % 84) + 84) % 84) - 42;
  for (let m of receptionists) m.pose(false, queue(-1).length > 0, false, dt);
  staff.forEach((m, i) => {
    if (!m) return;
    let active = queue(i).find((p) => p.task > 0);
    equipment(i, active);
    if(i<3&&!present(g.crew[i],i)){poseCrew(g.crew[i],i,dt);return}
    if(i<3)m.position.set(centers[i]-.15,.38,-4.43);
    const position=planned(i)&&anchors(planned(i));
    const facingPoint=position&&turnPoint(pivot(planned(i),0),position.x,position.z+1.6);
    const side = position && ![0,1,2,5].includes(g.rooms[i]) ?
      Math.atan2(facingPoint[0]-m.position.x,facingPoint[1]-m.position.z) :
      [6,7,9,10,11].includes(g.rooms[i]) ? -0.8 : 0;
    const phase=progressOf(i,active);
    const counter=i<=2 ? smooth(phase*6)*smooth((.8-phase)*5) : 0;
    m.rotation.y = active ? side + Math.sin(g.t + i)*(i<=2 ? .035 : .14) : Math.sin(g.t + i)*0.36;
    if(position&&[0,1,2,5].includes(g.rooms[i]))m.rotation.y+=pivot(planned(i),0)?.angle||0;
    m.pose(false, active, false, dt,(i<3||!!position&&[0,1,2,5].includes(g.rooms[i]))&&!counter,0,0,0, counter);
  });
  for(let k=3;k<g.crew.length;k++)poseCrew(g.crew[k],k,dt);
}
// Resolve labels in screen space, independently of the camera rotation.
// Keep the front row close to its doors and lift labels behind it.
function arrangeLabels(projected) {
  const shown = [];
  const narrow = innerWidth <= 700;
  for (const item of projected.sort((a, b) => b.y - a.y)) {
    const { el, x, y } = item;
    if (watching) {
      el.style.visibility = "hidden";
      continue;
    }
    const width = narrow ? 74 : 96;
    let top = y;
    if (x < -width / 2 || x > innerWidth + width / 2 || y > innerHeight - 75) {
      el.style.visibility = "hidden";
      continue;
    }
    for (const prev of shown) {
      if (Math.abs(prev.x - x) < width) top = Math.min(top, prev.top - (narrow ? 32 : 36));
    }
    if (top < 85 || y - top > 68) {
      el.style.visibility = "hidden";
      continue;
    }
    shown.push({ x, top });
    el.style.left = x + "px";
    el.style.top = top + "px";
    el.style.visibility = "visible";
    el.style.setProperty?.("--stem", Math.round(y - top) + "px");
  }
}
function tagAt(e) {
  let match = null, best = Infinity;
  for (const {el} of tags) {
    if (el.style.visibility === "hidden") continue;
    const b = el.getBoundingClientRect();
    const dx = Math.abs(e.x - b.x - b.width / 2);
    const dy = Math.abs(e.y - b.y - b.height / 2);
    if (dx > Math.max(24, b.width / 2) || dy > 22) continue;
    // A visible label always wins over its neighbour's extended hit area.
    const score = Math.max(0, dx - b.width / 2, dy - b.height / 2);
    if (score < best) {
      match = el;
      best = score;
    }
  }
  return match;
}
function renderHospital() {
  drawDirt();
  let dt = g.t - poseTime;
  poseTime = g.t;
  animateStaff(dt);
  for (let p of g.p) {
    let m = people.get(p.id);
    if (!m) {
      m = human(["e87562", "f5ae39", "426cb5", "9c75ba", "319e8b"][p.id % 5], p.id);
      people.set(p.id, m);
      m.rotation.y = p.rot || 0;
    }
    m.position.set(p.x, 0.36, p.z);
    attend(m, p, dt);
  }
  track();
  if (soft) paint();
  else sc.render();
  const projection = sc.getTransformMatrix(), viewport = new B.Viewport(0, 0, innerWidth, innerHeight);
  arrangeLabels(tags.map(t => {
    const { x, y } = V.Project(new V(t.x, t.y, t.z), B.Matrix.IdentityReadOnly, projection, viewport);
    return { el: t.el, x, y };
  }));
}
function frame() {
  if(document.hidden){last=0;return}
  let now = performance.now(),
    delta = last ? Math.min(0.25, (now - last) / 1000) * speed : 0;
  last = now;
  while (delta > 0) {
    tick(Math.min(0.05, delta));
    delta -= 0.05;
  }
  // Paused dialogs need no fresh skinning, sorting or draw calls. Keep
  // the UI clock independent so disk conflicts and purchases still update.
  // Conflict and dialog pauses can arrive between the first render and
  // WebGL shader readiness. Always settle one frame on that transition.
  if (!soft && !speed && previousFrameActive) invalidateScene();
  previousFrameActive = !!speed;
  if (!soft && !speed && readyCheck && now>=readyCheck) {
    if(sc.isReady())sceneDirty=true;
    else readyCheck=now+300;
  }
  if (sceneDirty || speed || poseTime !== g.t) {
    sceneDirty=false;
    renderHospital();
    // A pause during shader compilation must not freeze a partially drawn
    // first frame. Only check readiness while settling a paused WebGL scene.
    readyCheck=!speed && !soft && !sc.isReady() ? now+120 : 0;
  }
  if (now - prev > 300) {
    prev = now;
    updateGoal();
    stats[0].textContent = "¥" + g.money.toLocaleString();
    stats[1].textContent = g.p.length;
    stats[2].textContent = Math.max(
      1,
      4.3 - Math.max(0,80-hygiene())*.015 +
        Math.min(0.4, g.done * 0.01) +
        Math.min(0.3, Object.values(g.wing).reduce((n, d) => n + comfort(d.furniture), comfort(g.annex?.furniture)) * 0.025) -
        (g.lost / Math.max(1, g.count + g.lost)) * 3,
    ).toFixed(1);
    let mins = Math.floor((g.t % 240) * 3) + 480;
    $("clock").innerHTML =
      "<small>第 " +
      (1 + (g.day || 0)) +
      " 天</small>" +
      String(Math.floor(mins / 60)).padStart(2, "0") +
      ":" +
      String(mins % 60).padStart(2, "0");
    nodes.forEach((el, i) => {
      let r = g.rooms[i];
      el.textContent = r < 0 ? "＋ 扩建" : names[r] + (!doctorOnDuty(i)?" · 等医生":cleanScore(i)<55?" · 待清扫":" · "+queue(i).length);
      el.style.background = r < 0 ? "#008e83" : cleanScore(i)<55?"#9b471e":"";
    });
    if (
      (mode === "人员" || mode === "环境卫生" || mode === "三日挑战" || mode === "候诊调度" || mode === "就诊详情" || mode === "目标" || mode === "房间" || mode === "患者" || mode === "运营") &&
      !panelHold && now >= resumeListAt && !panel.matches(":active")
    ) {
      let st = panel.scrollTop;
      draw();
      panel.scrollTop = st;
    }
  }
}
if(campusEnabled){
  campus=createCampus();
  frame=campus.frame;
}
if (soft)
  setInterval(() => {
    if (!document.hidden) frame();
  }, 40);
else eng.runRenderLoop(frame);
if(!campusEnabled)toast(loadedManually ? "已读取存档 · 点击右下角继续" : usedBackup ? "已从上次有效备份恢复进度" : "拖动浏览院区 · 点击房间管理", 4000);
