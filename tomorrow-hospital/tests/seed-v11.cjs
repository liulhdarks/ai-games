// Keep the original simulation baselines comparable with pre-editor saves.
// Only fixtures can create an old-style furnished room. Production requires
// a closed shell, door, all three devices and a clear route.
module.exports=({g,draft,available,pay,quote,west,planner,save,focusWing,centers})=>{
  if(!planner.open||!available(draft)||!pay(quote(draft)))return;
  let i=g.rooms.findIndex((r,n)=>n>=4&&r===-1);
  if(i<0)i=g.rooms.length;
  g.wing[i]={...draft};
  g.rooms[i]=draft.type;
  g.levels[i]=1;
  west(i);
  planner.close();
  save();
  focusWing(centers[i]);
};
