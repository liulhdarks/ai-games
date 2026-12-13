// The lakeside campus shares the hospital renderer but owns its map and simulation.
function createCampus(){
  const key="tomorrow-lake-1",gate=372;
  const X=n=>24-2*(n%24),Z=n=>2*Math.floor(n/24)-16;
  const valid=n=>Number.isInteger(n)&&n>=0&&n<384;
  function cell(x,z){
    const u=Math.round((24-x)/2),v=Math.round((z+16)/2);
    return u>=0&&u<24&&v>=0&&v<16?v*24+u:-1;
  }
  const adjacent=n=>[n-24,n+24,n%24?n-1:-1,n%24<23?n+1:-1].filter(valid);
  const dist=(a,b)=>Math.hypot(X(a)-X(b),Z(a)-Z(b));
  const catalog={
    walk:["林荫步道",45],tile:["院内地砖",65],deck:["木栈道",85],desk:["挂号台",950],
    seat:["候诊椅",220],bin:["分类垃圾箱",160],water:["饮水机",280],rest:["休息长椅",260],cafe:["员工餐厅",650],wc:["洗手间",550],
    flowers:["花境",130],tree:["遮荫树",180],light:["庭院灯",110],pond:["喷泉",520]
  };
  names.forEach((n,i)=>catalog["r"+i]=[n,prices[i]]);
  const room=t=>/^r\d+$/.test(t),road=t=>["walk","tile","deck"].includes(t);
  const lot=(t,n,a=0)=>({t,n,a,extra:[]});
  const cost=b=>b.baseRoad&&road(b.t)?0:catalog[b.t][1]+90*b.extra.length;
  // One central approach joins two loops. The floor and perimeter never occupy lots.
  function starterRoads(){
    const ids=new Set();
    for(let row=6;row<15;row++)ids.add(row*24+12);
    for(const row of [6,11])for(let col=2;col<=21;col++)ids.add(row*24+col);
    for(const col of [2,21])for(let row=7;row<11;row++)ids.add(row*24+col);
    return [...ids].map(n=>({...lot("tile",n),baseRoad:true}));
  }
  function point(b,x,z){
    for(let i=0;i<b.a;i++)[x,z]=[z,-x];
    return [X(b.n)+x,Z(b.n)+z];
  }
  const front=b=>cell(...point(b,0,2));
  function footprint(b){
    if(!room(b.t))return [b.n];
    const ids=[];
    for(let x=-2;x<=2;x+=2)for(let z=0;z>=-4;z-=2)ids.push(cell(...point(b,x,z)));
    return ids.concat(b.extra);
  }
  function restore(raw){
    try{
      const s=JSON.parse(raw);
      if(!s||![s.cash,s.t,s.done,s.dirt,s.seq,s.next].every(Number.isFinite)||!Array.isArray(s.lots)||s.lots.length>383||
        !s.lots.every(b=>valid(b.n)&&Object.hasOwn(catalog,b.t)&&between(b.a,0,3)&&Array.isArray(b.extra)&&b.extra.length<384&&footprint(b).every(valid))||
        !Array.isArray(s.persons)||s.persons.length>40||!s.persons.every(p=>between(p.role,0,2)&&valid(p.n)&&Array.isArray(p.path)&&p.path.every(valid)&&[p.x,p.z,p.id,p.time].every(Number.isFinite)))return;
      const ids=s.lots.flatMap(footprint);
      if(new Set(ids).size!==ids.length||ids.includes(gate))return;
      return s;
    }catch{return}
  }
  let baseline=readLocal(key),locked=false,rate=0;
  const s=restore(baseline)||restore(readLocal(key+"-backup"))||
    {lots:[],cash:42000,t:0,done:0,dirt:0,seq:0,next:0,persons:[]};
  // A previous visit may have auto-saved an untouched V17 field.
  if(!s.infrastructure){
    if(!s.lots.length&&!s.persons.length&&!s.seq&&!s.t)s.lots=starterRoads();
    s.infrastructure=1;
  }
  function save(){
    if(locked)return false;
    if(readLocal(key)!==baseline){locked=true;rate=0;toast("其他页面已更新，刷新后继续",60000);return false}
    const raw=JSON.stringify(s);
    if(raw===baseline)return true;
    if(baseline&&restore(baseline)&&!writeLocal(key+"-backup",baseline))return false;
    if(!writeLocal(key,raw))return false;
    baseline=raw;return true;
  }
  const map=new Map(),network=new Set(),env=new Map(),actors=new Map(),history=[];
  let active=[],built=[],ghost=[],preview=[],labels=[],extension=null,tab="科室",tool="desk",angle=0;
  const openLots=t=>active.filter(b=>b.t===t);
  function index(){
    map.clear();network.clear();env.clear();
    for(const b of s.lots)for(const n of footprint(b))map.set(n,b);
    network.add(gate);
    for(const n of network)for(const k of adjacent(n))if(road(map.get(k)?.t))network.add(k);
    active=s.lots.filter(b=>{
      b.access=road(b.t)?b.n:room(b.t)?front(b):adjacent(b.n).find(n=>network.has(n))??-1;
      return network.has(b.access)||["flowers","tree","pond","light"].includes(b.t);
    });
    for(const n of network){
      const types=new Set(active.filter(b=>dist(b.n,n)<=5).map(b=>b.t));
      let score=48;
      for(const t of types)score+=({flowers:8,tree:9,pond:13,light:4,water:7,deck:5,bin:3}[t]||0);
      env.set(n,{guest:score+(types.has("seat")?12:0),staff:score+(types.has("rest")?14:0),bin:types.has("bin")});
    }
  }
  const comfort=(n,staff=false)=>Math.max(5,Math.min(100,(env.get(n)?.[staff?"staff":"guest"]??48)-Math.round(s.dirt*.36)));
  const average=staff=>Math.round([...network].reduce((sum,n)=>sum+comfort(n,staff),0)/network.size);
  function route(from,to){
    const prev=new Map([[from,-1]]),queue=[from];
    for(const n of queue){
      if(n===to){
        const path=[];
        for(let k=n;k!==from;k=prev.get(k))path.push(k);
        return path.reverse();
      }
      for(const k of adjacent(n))if(network.has(k)&&!prev.has(k)){prev.set(k,n);queue.push(k)}
    }
    return null;
  }
  function validate(b){
    const ids=footprint(b);
    if(ids.some(n=>!valid(n)))return "超出地块边界";
    if(ids.includes(gate))return "正门需留空";
    if(ids.some(n=>map.has(n)))return "此处已有建筑或设施";
    if(room(b.t)&&(!valid(front(b))||map.has(front(b))&&!road(map.get(front(b)).t)))return "请为科室留出门前道路";
    if(!road(b.t)&&s.lots.some(a=>room(a.t)&&ids.includes(front(a))))return "请保留科室入口";
    return "";
  }
  function change(edit,price,record=true){
    if(locked)return;
    if(price>s.cash&&price>0)return toast("资金不足");
    const old=JSON.stringify(s.lots);
    edit();index();
    if(s.persons.some(p=>!network.has(p.n)||p.path.some(k=>!network.has(k))||
        [p.dest,p.clinic].some(n=>n>=0&&!active.includes(map.get(n))))){
      s.lots=JSON.parse(old);index();toast("正在使用，请保留通道和设施");return false;
    }
    if(record){history.push([old,price]);if(history.length>30)history.shift()}
    s.cash-=price;refresh();return true;
  }
  function undo(){
    if(!history.length)return toast("没有可撤销的建造");
    const [raw,price]=history.at(-1);
    if(change(()=>s.lots=JSON.parse(raw),-price,false))history.pop();
  }
  function landscape(){
    box(0,-.32,0,145,.52,125,"90c692");
    box(1,.08,-1,48.18,.3,32.18,"94acb1");
    for(let n=0;n<384;n++){
      const x=X(n),z=Z(n);
      const band=(n%24+Math.floor(n/24))%2;
      surface("stone",x,.247,z,1.977,.055,1.977,band?"eceee9":"e5e9e5");
    }
    // Short panels keep the cutaway readable from both sides in Canvas.
    function fence(x,z,horizontal,span,height){
      const w=horizontal?span:.23,d=horizontal?.23:span;
      surface("stone",x,.27+height/2,z,w,height,d,"f5f5eb");
      box(x,.27+height*.69,z,w+.025,.17,d+.025,"47978e");
      surface("steel",x,.3+height,z,w+.1,.1,d+.1,"78969b");
    }
    function post(x,z,h){
      box(x,.34+h/2,z,.44,h+.15,.44,"b6cbd0");
      box(x,h+.45,z,.53,.11,.53,"527d85");
      box(x,h+.56,z,.34,.12,.34,"ffeca9");
    }
    for(let j=0;j<24;j++){
      const x=X(j);
      fence(x,-17.17,true,2,1.26);
      if(x)fence(x,15.17,true,Math.abs(x)===2?1.8:2,.7);
      if(j%2)tree(x,-19.3,.98+Math.sin(j)*.24);
      if(j%3===0){post(x+1,-17.17,1.26);post(x+1,15.17,.7)}
    }
    for(const x of [-23.17,25.17]){
      for(let i=0;i<16;i++)fence(x,-16+i*2,false,2,1);
      for(let z=-13;z<=11;z+=4)post(x,z,1);
    }
    post(-23,-17.17,1.26);post(-23,15.17,.7);
    for(const side of [-24,26])for(let j=-8;j<8;j++){
      box(side,.17,j*2,1.8,.21,1.97,"d8d9bd");
      if(j%2)tree(side+Math.sign(side)*1.45,j*2,1.16);else plant(side,j*2,.75);
    }
    box(-31,.02,0,5,.12,76,"69bfc3");
    for(let i=0;i<30;i++)box(-31+1.6*Math.sin(i*8),.09,i*1.46-20,.13,.015,.73,"9fdada");
    box(1,.015,19,90,.12,4.7,"708793");box(1,.15,15.92,90,.29,1.66,"e0ddcf");
    for(let x=-32;x<=32;x+=3)if(Math.abs(x)>2)box(x,.09,19,1.3,.025,.09,white);
    for(let j=-4;j<=4;j++)box(0,.1,19+j*.47,2.24,.02,.23,white);
    for(const k of [-1,1]){
      sculpt("casing","stone",k*1.46,1.06,15.62,.65,1.7,.65,"167971");
      cross(k*1.46,1.37,15.97,white,.45);plant(k*2.26,15.58);
      for(let i=0;i<9;i++)tree(k*(3+i*2.9),22.85,.81+i%3*.15);
    }
    surface("stone",0,.305,14,1.98,.05,2.04,"1d978d");
    for(const k of [-1,1])box(k*.22,.34,14,.64,.03,.14,white).rotation.y=-k*.7;
    box(0,.34,14.3,.15,.03,.74,white);merge();
  }
  function drawLot(b,seen,trial=false){
    const {t,n}=b,x=X(n),z=Z(n),ids=footprint(b);
    if(room(t)){
      const r=+t.slice(1),tone=colors[r];
      for(const id of ids){
        const u=X(id),v=Z(id);
        surface("stone",u,.315,v,1.99,.064,1.99,["d3e8eb","e3e1f5","ceede7","f5e8da"][r%4]);
        for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]]){
          const k=cell(u+2*i,v+2*j),key=(u+i)+"/"+(v+j);
          if(ids.includes(k)||seen.has(key)||id===n&&k===front(b))continue;
          seen.add(key);wall(u+i,v+j,i?.13:2,j?.13:2,tone,j===-1?1.84:.78);
        }
      }
      const start=batch.length;
      specialtyStation(90,r,tone,0,-4.58,1.28,-1.28,false);
      if(r!==3&&r!==7)chair([0,1,2,5].includes(r)?1.28:-1.28,-3.34,"236673");
      if(r===1)monitor(-1.28,1.35,-1.92,.77,.45);
      plant(2.42,-.14,.84);if(r!==3)shelf(.08,-4.59);
      box(0,.377,.97,1.87,.042,.22,tone);
      for(const m of batch.slice(start)){
        [m.position.x,m.position.z]=point(b,m.position.x,m.position.z);
        m.rotation.y+=b.a*Math.PI/2;
      }
      if(trial)box(X(front(b)),.37,Z(front(b)),1.42,.045,1.42,"45ca98");
    }else if(road(t)){
      surface(t==="deck"?"oak":"stone",x,.311,z,1.99,.061,1.99,t==="deck"?"dba671":t==="tile"?"acd9d6":"e7dbc1");
      if(t==="tile"){
        for(const [i,j] of [[-1,0],[1,0],[0,-1],[0,1]]){
          const k=cell(x+2*i,z+2*j);
          if(k===gate||road(map.get(k)?.t)||trial&&preview.some(a=>a.n===k))continue;
          box(x+i*.922,.348,z+j*.922,i?.074:1.92,.012,j?.074:1.92,"408e8b");
        }
      }
      if(t==="deck")for(let j=-2;j<=2;j++)box(x,.349,z+.4*j,1.99,.01,.023,"b38663");
      if(!trial&&!network.has(n))box(x,.355,z,.27,.02,.27,"e58550");
    }else{
      const start=batch.length;
      if(!["pond","flowers","tree"].includes(t))surface("stone",x,.312,z,1.975,.06,1.975,"e2e8df");
      if(t==="desk"){clinicalDesk(x,z,mint);cross(x,.88,z+.45,white,.4)}
      if(t==="seat"||t==="rest"){
        chair(x,z,t==="seat"?"477fbe":"c9894b");
        for(const j of [-1,1])sculpt("tray","oak",x+.57*j,.81,z,.27,.11,.58,wood);
      }
      if(["water","bin","light"].includes(t))furnish(0,{left:-10.5-x,h:-.7-z,furniture:[{kind:{water:5,bin:6,light:4}[t],x:0,y:0}]});
      if(t==="tree"){tube(x,.329,z,1.63,.12,1.63,"698e6a");tree(x,z,.94)}
      if(t==="flowers"){
        sculpt("tray","stone",x,.45,z,1.86,.35,1.72,"fff0d6");
        for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
          orb(x+i*.52,.7,z+j*.45,.67,.48,.63,i?"64ad68":"42895e");
          orb(x+i*.52+.05,.94,z+j*.45,.27,.21,.29,["fc9e90","ffe797","fff0d6"][j+1]);
        }
      }
      if(t==="pond"){
        tube(x,.46,z,1.91,.37,1.91,"ece5d1");tube(x,.662,z,1.65,.08,1.65,"51bdd1");
        tube(x,.97,z,.22,.59,.22,white);tube(x,1.28,z,.92,.12,.92,"c3e5ee");
        for(let j=0;j<8;j++)orb(x+.44*Math.sin(j*.785),.966,z+.44*Math.cos(j*.785),.06,.59,.06,"92e2f3");
        orb(x,1.47,z,.21,.4,.21,"adeaf3");
      }
      if(t==="cafe"){
        chair(x,z-.44,mint);tube(x,.84,z+.36,.19,.98,.19,ink);
        sculpt("tray","oak",x,1.32,z+.36,1.66,.12,.72,wood);
        for(let j=-1;j<=1;j++)orb(x+.2*j,1.47,z+.38,.24,.19,.23,["e88149","92b949","ffdb68"][j+1]).deskTop=true;
      }
      if(t==="wc"){
        wall(x,z-.93,1.88,.12,blue,2);for(const j of [-1,1])wall(x+j*.91,z,.12,1.85,blue,1.51);
        orb(x,.7,z-.35,.86,.64,1.03,white);orb(x,.97,z-.35,.59,.71,.71,glass);
        box(x,1.14,z+.86,1.77,1.6,.1,"83b6c8");cross(x,1.59,z+.95,white,.43);
      }
      for(const m of batch.slice(start))spinMesh(m,{x,z,angle:b.a*Math.PI/2,c:Math.cos(b.a*Math.PI/2),s:-Math.sin(b.a*Math.PI/2)});
    }
    if(trial)for(const id of ids)for(const j of [-1,1]){
      box(X(id)+j*.94,.388,Z(id),.09,.04,1.94,"119d81");
      box(X(id),.388,Z(id)+j*.94,1.94,.04,.09,"119d81");
    }
  }
  function discard(list){for(const m of list)m.dispose();sceneDirty=true}
  function refresh(){
    clearPreview();discard(built);labels.forEach(l=>l.el.remove());labels=[];
    index();
    const seen=new Set();
    function label(text,n,y){const el=document.createElement("span");el.textContent=text;$("tags").append(el);labels.push({el,n,y})}
    label("正门",gate,1.1);
    for(const b of s.lots){
      drawLot(b,seen);
      if(room(b.t)||["wc","cafe","desk"].includes(b.t))label(catalog[b.t][0]+(active.includes(b)?"":" · 未通路"),b.n,2.3);
    }
    built=merge();uiUpdate();if(!save())toast("无法保存，请检查存储或其他页面");
  }
  function spawn(role){
    const id=++s.seq;
    const p={role,id,n:gate,x:0,z:14,yaw:Math.PI,path:[],time:0,mode:"idle",dest:-1,clinic:-1,
      hunger:id*19%55,wc:id*13%49,fatigue:0,wait:0};
    s.persons.push(p);return p;
  }
  const line=n=>s.persons.filter(p=>!p.role&&p.clinic===n);
  function send(p,b,mode){
    p.path=route(p.n,b?.access??gate)||[];
    const old=map.get(p.dest);
    p.via=old&&room(old.t)&&p.role?[point(old,0,p.role===1?-3.34:-.54),point(old,0,0)]:[];
    p.mode=mode;p.dest=b?.n??-1;p.time=0;p.ready=false;p.returning=true;
    p.inside=b&&room(b.t)&&p.role?[point(b,0,0),point(b,0,p.role===1?-3.34:-.54)]:[];
  }
  function target(p){
    const b=map.get(p.dest);
    if(!b||b.t==="desk")return [X(p.n),Z(p.n)];
    if(room(b.t)){
      const r=+b.t.slice(1);
      if(p.mode==="wait")return [X(p.n)+(p.id%3-1)*.48,Z(p.n)+(Math.floor(p.id/3)%3-1)*.47];
      if(!p.role)return point(b,0,-.48);
      if(p.role===2)return point(b,-1.74,-.54);
      return point(b,[3,7].includes(r)?0:[0,1,2,5].includes(r)?1.28:-1.28,-3.34);
    }
    return point(b,0,b.t==="cafe"?-.44:0);
  }
  function walk(p,dt){
    if(p.ready)return;
    const n=p.returning?p.n:p.path[0];
    const [x,z]=p.via?.[0]??(n!=null?[X(n),Z(n)]:p.inside?.[0]??target(p));
    const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
    const step=dt*(map.get(p.n)?.t==="tile"?3.55:2.8);
    if(d>.001)p.yaw=Math.atan2(dx,dz);
    if(d>step){p.x+=step*dx/d;p.z+=step*dz/d;return}
    p.x=x;p.z=z;
    if(p.via?.length)p.via.shift();
    else if(p.returning)p.returning=false;
    else if(n!=null)p.n=p.path.shift();
    else if(p.inside?.length)p.inside.shift();
    else{
      p.ready=true;
      p.yaw=(map.get(p.dest)?.a||0)*Math.PI/2+(!p.role&&p.mode!=="sit"?Math.PI:0);
    }
  }
  function work(p,dt,rooms){
    p.hunger+=dt*.71;p.wc+=dt*.92;p.fatigue=Math.min(110,p.fatigue+dt*(1.27-comfort(p.n,true)*.009));
    if(!p.ready&&p.mode!=="idle")return;
    if(p.mode==="break"){
      if((p.time+=dt)<5)return;
      const kind=map.get(p.dest).t;
      if(kind==="cafe")p.hunger=0;
      if(kind==="wc")p.wc=0;
      p.fatigue=0;send(p,null,"return");return;
    }
    if(p.mode==="return")p.mode="idle";
    if(p.mode==="work"&&line(p.dest).some(q=>q.mode==="visit"&&q.time>0))return;
    const free=t=>openLots(t).find(b=>!s.persons.some(a=>a!==p&&a.dest===b.n));
    const stop=(p.wc>=95&&free("wc"))||(p.hunger>=90&&free("cafe"))||(p.fatigue>=83&&free("rest"));
    if(stop){send(p,stop,"break");return}
    const weight=b=>line(b.n).length*10+(p.dest===b.n?2:0)-dist(p.n,b.access)*.03;
    const choice=rooms.filter(b=>!s.persons.some(a=>a!==p&&a.role===p.role&&a.dest===b.n))
      .sort((a,b)=>weight(b)-weight(a))[0];
    if(choice&&p.dest!==choice.n)send(p,choice,"work");
    else if(!choice&&p.mode==="idle"&&free("rest"))send(p,free("rest"),"lounge");
  }
  function visit(p,dt,rooms){
    if(p.mode==="exit"){
      if(p.ready){actors.get(p.id)?.dispose();actors.delete(p.id);s.persons.splice(s.persons.indexOf(p),1)}
      return;
    }
    if(p.mode==="check"){
      if(!p.ready||(p.time+=dt)<1.5)return;
      const b=rooms.slice().sort((a,b)=>line(a.n).length-line(b.n).length||((a.n+p.id)%7)-((b.n+p.id)%7))[0];
      if(!b){send(p,null,"exit");return}
      p.clinic=b.n;
      const seat=line(b.n).length>1&&openLots("seat").find(b=>!s.persons.some(a=>a.dest===b.n));
      send(p,seat||b,seat?"sit":"wait");
    }
    const b=map.get(p.clinic);
    if(!b)return;
    const doctor=s.persons.find(a=>a.role===1&&a.mode==="work"&&a.ready&&a.dest===b.n);
    if(p.mode!=="visit"){
      p.wait+=dt*(p.mode==="sit"&&p.ready ? .28 : 1)*(1.4-comfort(p.n)/100);
      if(line(b.n)[0]===p&&doctor&&p.ready)send(p,b,"visit");
      return;
    }
    if(!p.ready||!doctor)return;
    const support=s.persons.some(a=>a.role===2&&a.ready&&a.dest===b.n);
    const tired=doctor.fatigue>=95||doctor.hunger>=100||doctor.wc>=100;
    p.time+=dt*(support?1.45:1)*(tired ? .71 : 1)*(.67+comfort(b.access,true)/145);
    const r=+b.t.slice(1);
    if(p.time<times[r]+1)return;
    s.done++;s.cash+=Math.round((fees[r]+80)*(.78+comfort(b.access)/200-Math.min(.23,p.wait/200)));
    s.dirt=Math.min(100,s.dirt+(env.get(b.access)?.bin ? .4 : 3));
    p.clinic=-1;send(p,null,"exit");
  }
  function advance(dt){
    const rooms=active.filter(b=>room(b.t)),reception=openLots("desk")[0];
    const day=Math.floor(s.t/240);
    s.t+=dt;
    if(day!==Math.floor(s.t/240))for(const p of s.persons)if(p.role)s.cash-=p.role===1?720:390;
    if(rooms.length&&reception&&s.t>=s.next&&s.persons.some(p=>p.role===1)&&s.persons.filter(p=>!p.role).length<18){
      send(spawn(0),reception,"check");s.next=s.t+5;
    }
    for(const p of s.persons.slice()){
      walk(p,dt);
      if(p.role)work(p,dt,rooms);else visit(p,dt,rooms);
    }
  }
  function render(dt){
    g.t=s.t;
    for(const p of s.persons){
      if(!actors.has(p.id))actors.set(p.id,human(p.role===1?white:p.role===2?mint:[pink,blue,"ea9933","9771bb"][p.id%4],p.id,!!p.role));
      const m=actors.get(p.id),b=map.get(p.dest);
      m.position.set(p.x,.38,p.z);m.rotation.y=p.yaw;
      const seated=p.ready&&(p.mode==="sit"||["rest","cafe"].includes(b?.t)||p.role===1&&p.mode==="work"&&![3,7].includes(+b.t.slice(1)));
      m.pose(!p.ready,p.ready&&["work","visit"].includes(p.mode),!!seated,dt,!!seated);
    }
    if(soft)paint();else sc.render();
    const viewport=new B.Viewport(0,0,innerWidth,innerHeight);
    arrangeLabels(labels.map(l=>{
      const {x,y}=V.Project(new V(X(l.n),l.y,Z(l.n)),B.Matrix.IdentityReadOnly,sc.getTransformMatrix(),viewport);
      return {el:l.el,x,y};
    }));
  }
  const menus={
    "道路":["walk","tile","deck"],"科室":["desk",...names.map((_,i)=>"r"+i)],
    "设施":["seat","bin","water","rest","cafe","wc"],"景观":["flowers","tree","pond","light"],
    "编辑":["pan","expand","erase"],"运营":["doctor","nurse","clean","pine"]
  };
  const actions={pan:["浏览地图","拖动平移"],expand:["扩建轮廓","¥90 / 格"],erase:["拆除","返还造价"],
    doctor:["招聘医生","¥1800"],nurse:["招聘护士","¥900"],clean:["全院清扫","¥95"],pine:["松林院区","切回原地图"]};
  const hints={walk:"点选或拖动铺路",tile:"地砖可加快通行",deck:"木栈道提升舒适度",desk:"在道路旁选择一格",
    seat:"候诊就座，减轻等待压力",bin:"减少 5 米内科室的垃圾",water:"提升周围舒适度",rest:"医护休息，恢复精力",
    cafe:"员工用餐",wc:"员工如厕",pan:"拖动浏览 · 双指缩放",erase:"点选拆除，可撤销",manage:"医生日薪 ¥720 · 护士 ¥390"};
  const icons={"道路":"M4 21 8 3m8 0 4 18M12 4v3m0 4v3m0 4v3","科室":paths.build,"设施":paths.sofa,
    "景观":"M4 18C0 5 15 7 20 3c2 15-7 19-16 15Zm0 3 10-10","编辑":"M4 16 16 4l4 4L8 20H4Zm10-9 4 4","运营":paths.user};
  const ui=document.createElement("div");ui.id="lake";document.body.append(ui);document.body.className="lake";
  ui.innerHTML='<div id="lakeTop"><button data-k="运营"><b>✚　湖畔院区</b><small>48 × 32 米　▾</small></button><div id="lakeStats"></div><button id="runLake" data-k="run"></button></div>'+
    '<div id="lakeNote"></div><div id="lakeCamera"></div><div id="lakeDock"><div id="lakeActions"></div><div id="lakeChoices"></div><nav id="lakeTabs"></nav></div>';
  const button=(k,v,on=false)=>'<button data-k="'+k+'" class="'+(on?'on':'')+'">'+v+'</button>';
  $("lakeCamera").innerHTML=[["in","plus","放大"],["out","minus","缩小"],["turn","rotate","旋转视角"],["home","home","正门"]].map(([k,i,title])=>
    '<button data-k="'+k+'" aria-label="'+title+'">'+icon(i)+'</button>').join("")+button("all","全图")+button("pan","平移");
  function stats(){
    $("lakeStats").innerHTML='<strong>¥'+s.cash.toLocaleString()+'</strong><span>舒适 · 患 '+average(false)+'　医 '+average(true)+'　洁净 '+Math.round(100-s.dirt)+'</span>';
    $("runLake").textContent=rate?rate+"× 暂停":"▶ 营业";
    const staff=s.persons.filter(p=>p.role),missing=[];
    let text=network.size<2?"从正门向院内拖动铺路":!openLots("desk").length?"在路边放置挂号台":!active.some(b=>room(b.t))?"让科室门口的绿格接上道路":!staff.some(p=>p.role===1)?"在运营中招聘医生":!rate?"准备就绪，点击营业":"营业中";
    if(staff.some(p=>p.hunger>=90)&&!openLots("cafe").length)missing.push("缺餐厅");
    if(staff.some(p=>p.wc>=95)&&!openLots("wc").length)missing.push("缺洗手间");
    if(staff.some(p=>p.fatigue>=83)&&!openLots("rest").length)missing.push("缺休息椅");
    if(s.dirt>45)missing.push("需清扫");
    if(rate&&missing.length)text=missing.join(" · ");
    $("lakeNote").textContent=tab==="运营"?"第 "+(Math.floor(s.t/240)+1)+" 天 · 医生 "+staff.filter(p=>p.role===1).length+"　护士 "+staff.filter(p=>p.role===2).length+"　接诊 "+s.done+"　"+text:
      text+"　·　"+(383-map.size)+" 格可用";
  }
  function controls(){
    const sum=preview.reduce((v,b)=>v+cost(b),0);
    const hint=tool==="expand"?(extension?"点相邻空格扩建":"点选要扩建的科室"):hints[tool]||(room(tool)?"6 × 6 米 · 点选门的位置":"改善 5 米内环境");
    $("lakeActions").innerHTML=preview.length?button("cancel","取消")+(!road(tool)?button("rotate","转向 ↻"):"")+button("ok","确认建造 ¥"+sum,true):
      '<span>'+hint+'</span>'+(tab==="道路"?button("spine","补齐路网"):"")+(tab==="运营"?button("fast","速度 ×"+(rate||1)):button("undo","撤销"));
  }
  function uiUpdate(){
    stats();controls();
    $("lakeTabs").innerHTML=Object.keys(menus).map(k=>button(k,'<svg viewBox="0 0 24 24"><path d="'+icons[k]+'"/></svg>'+k,k===tab)).join("");
    const scroller=$("lakeChoices"),pos=scroller.scrollLeft;
    scroller.innerHTML=menus[tab].map(k=>{
      const [name,price]=catalog[k]||actions[k];
      const tone=room(k)?colors[+k.slice(1)]:({walk:"cfa762",deck:"a4734a",tile:"86afbf",bin:"378389",seat:"4c8bcc",flowers:"ef8b79",pond:"46b7ce",light:"e9aa49",rest:"cb8352",wc:"608ec1"}[k]||"1c9688");
      return button(k,'<i style="background:#'+tone+'"></i>'+name+'<small>'+(catalog[k]?"¥"+price:price)+'</small>',k===tool);
    }).join("");scroller.scrollLeft=pos;
  }
  function clearPreview(){discard(ghost);preview=[];ghost=[];controls()}
  function show(list){
    clearPreview();
    if(!list.length)return;
    for(const b of list){const why=validate(b);if(why)return toast(why)}
    preview=list;
    const seen=new Set();
    for(const b of list)drawLot(b,seen,true);
    ghost=merge();controls();
  }
  function home(all=false){
    az=all?.08:.22;tx=all?1:0;tz=all?1:7;
    const ratio=innerWidth/innerHeight;
    scale=(all?Math.max(55,ratio*40):Math.max(innerWidth<620?17:26,ratio*25))/Math.max(25,20*ratio);
    view();
  }
  function command(k){
    if(k==="in")return zoom(.8);
    if(k==="out")return zoom(1.24);
    if(k==="turn"){az+=Math.PI/2;return view()}
    if(k==="home"||k==="all")return home(k==="all");
    if(k==="ok"){
      if(preview.length)change(()=>s.lots.push(...preview),preview.reduce((a,b)=>a+cost(b),0));
      return;
    }
    if(k==="rotate"&&preview.length){
      for(let i=1;i<=4;i++){
        const b=lot(tool,preview[0].n,(angle+i)%4);
        if(!validate(b)){angle=b.a;return show([b])}
      }
      return;
    }
    if(k==="spine"){
      tool="tile";uiUpdate();
      const missing=starterRoads().filter(b=>!map.has(b.n));
      if(!missing.length){clearPreview();return toast("预设道路已铺满或被占用")}
      return show(missing);
    }
    if(k==="run"||k==="fast"){
      if(locked)return;
      if(!rate&&(!openLots("desk").length||!active.some(b=>room(b.t))||!s.persons.some(p=>p.role===1)))return toast("请接通挂号台、科室并招聘医生");
      rate=k==="run"?(rate?0:1):rate>=4?1:Math.max(1,rate*2);last=0;uiUpdate();return;
    }
    clearPreview();extension=null;
    if(k==="cancel")return;
    if(k==="undo")return undo();
    if(k==="pine")return switchMap("pine");
    if(["doctor","nurse","clean"].includes(k)){
      const price={doctor:1800,nurse:900,clean:95}[k];
      if(locked||s.cash<price)return toast("资金不足或存档已锁定");
      if(k==="clean"){
        if(!s.dirt)return toast("院区已洁净");
        s.dirt=0;
      }else{
        if(s.persons.filter(p=>p.role).length>=16)return toast("医护已满 16 人");
        spawn(k==="doctor"?1:2);
      }
      s.cash-=price;sceneDirty=true;save();return uiUpdate();
    }
    if(menus[k]){tab=k;tool=tab==="运营"?"manage":menus[k][0];$("lakeChoices").scrollLeft=0}
    else{tool=k;if(k==="pan")tab="编辑"}
    angle=0;uiUpdate();
  }
  ui.onclick=e=>{const key=e.target.closest("button")?.dataset.k;if(key)command(key)};
  function select(n){
    if(!valid(n))return toast("请选择院区内的地板");
    const b=map.get(n);
    if(tool==="erase"){
      if(!b)return toast("这里没有可拆除的设施");
      return change(()=>s.lots.splice(s.lots.indexOf(b),1),-cost(b));
    }
    if(tool==="expand"){
      if(b&&room(b.t)){extension=b.n;return controls()}
      const r=map.get(extension);
      if(!r||b||n===gate||!adjacent(n).some(id=>map.get(id)===r)||s.lots.some(a=>room(a.t)&&front(a)===n))return toast("请选择科室相邻的空格，避开入口");
      return change(()=>r.extra.push(n),90);
    }
    if(!catalog[tool]){
      if(b)toast(catalog[b.t][0]+" · "+(active.includes(b)?"可用":"未通路")+" · 舒适 "+comfort(b.access));
      return;
    }
    if(preview.length===1&&n===preview[0].n)return command("ok");
    if(room(tool)){
      const options=Array.from({length:4},(_,i)=>lot(tool,n,(angle+i)%4)).filter(b=>!validate(b));
      const best=options.find(b=>network.has(front(b)))||options[0];
      if(best)angle=best.a;
    }
    show([lot(tool,n,angle)]);
  }
  function pave(from,to){
    if(!valid(from)||!valid(to))return;
    const ids=[from];
    let n=from;
    while(n%24!==to%24){n+=Math.sign(to%24-n%24);ids.push(n)}
    while(n!==to){n+=Math.sign(to-n)*24;ids.push(n)}
    if(ids.some(n=>map.has(n)&&!road(map.get(n).t))){clearPreview();return toast("道路不能穿过建筑")}
    show(ids.filter(n=>n!==gate&&!map.has(n)).map(n=>lot(tool,n)));
  }
  const pick=e=>{const p=floorPick(e).pickedPoint;return cell(p.x,p.z)};
  const down=c.onpointerdown,move=c.onpointermove,up=c.onpointerup;
  let from=null,hover=-1;
  c.onpointerdown=e=>{down(e);from=multi?null:pick(e);hover=from};
  c.onpointermove=e=>{
    if(!pts.has(e.pointerId))return;
    if(multi||!catalog[tool]||from==null)return move(e);
    const n=pick(e);
    if(n===hover||!valid(n))return;
    hover=n;start=null;
    if(road(tool))pave(from,n);else show([lot(tool,n,angle)]);
  };
  c.onpointerup=e=>{
    if(!pts.has(e.pointerId))return;
    const tap=!multi&&start&&Math.hypot(e.x-start.x,e.y-start.y)<7;
    start=null;up(e);from=null;
    if(tap)select(pick(e));
  };
  let accum=0;
  function loop(){
    if(document.hidden){last=0;return}
    const now=performance.now(),dt=last?Math.min(.25,(now-last)/1000)*rate:0;
    last=now;
    for(let left=dt;left>0;left-=.05)advance(Math.min(left,.05));
    if(sceneDirty||dt||!soft){sceneDirty=false;render(dt)}
    accum+=dt;if(accum>.5){stats();accum=0}
  }
  $("msg").textContent="";landscape();home(innerWidth>=720&&!s.persons.length);refresh();
  return {frame:loop,save,state:s,command,select,advance,route,render,pave,average,network,validate,lot,footprint,openLots};
}
