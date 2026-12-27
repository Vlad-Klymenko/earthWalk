import { CAMPUS } from './campus-data.js?v=5b3aba6df9c9';
import { orientedFrame, framePoint, frameRectangle } from './geometry.js?v=5b3aba6df9c9';
import { terrainHeight, buildingBase } from './terrain.js?v=5b3aba6df9c9';
export const QUADRANGLE_ID='osm-way-45229649';
export const QUADRANGLE_PHOTO={title:'Sardaka · Quadrangle sundial and courtyard, March 2019',url:'https://commons.wikimedia.org/wiki/File:(1)UNSW_Quadrangle_002.jpg',linkLabel:'Height · photograph-led tower estimate'};

// Metres along a photographed courtyard face. The bay rhythm and levels are
// retained fits; narrow slots, V braces and paired posts follow the photographs.
export function quadrangleGalleryFacade(length,{bottom,deck,galleryTop,clerestory,top},supports=[]){
  if(length<=3||clerestory<=galleryTop)return null;
  const bays=Math.max(1,Math.round(length/3.1)),pitch=length/bays,windows=[],balconies=[],panels=[];
  for(let k=0;k<bays;k++)if(k%6===3&&length>12){
    const centre=(k+.5)*pitch,half=Math.min(2.6,pitch*1.2),d0=Math.max(0,centre-half),d1=Math.min(length,centre+half);
    balconies.push({d0,d1,level:galleryTop+.12,hood:clerestory-.05});
    windows.push({d0:d0+.12,d1:d1-.12,low:galleryTop+.17,high:clerestory-.2,depth:.22,kind:'door'});
  }
  for(let k=0;k<bays;k++){
    const centre=(k+.5)*pitch,width=Math.min(1.08,pitch*.45),d0=centre-width/2,d1=centre+width/2;
    if(balconies.some(b=>d1>b.d0-.12&&d0<b.d1+.12))continue;
    windows.push({d0,d1,low:Math.max(galleryTop+.55,bottom+.3),high:clerestory-.45,depth:.22,kind:k%4===2?'window':'louvre'});
  }
  windows.sort((a,b)=>a.d0-b.d0);
  const levels=[...new Set([galleryTop,clerestory,...windows.flatMap(w=>[w.low,w.high])])].sort((a,b)=>a-b);
  const panel=(d0,d1,low,high)=>{if(d1-d0>1e-9&&high-low>1e-9)panels.push({d0,d1,low,high});};
  for(let i=0;i<levels.length-1;i++){
    const low=levels[i],high=levels[i+1],cuts=windows.filter(w=>w.low<high&&w.high>low);let d=0;
    for(const w of cuts){panel(d,w.d0,low,high);d=w.d1;}panel(d,length,low,high);
  }
  const braceCount=Math.max(1,Math.round(length/6.2)),braces=Array.from({length:braceCount},(_,i)=>{
    const centre=(i+.5)*length/braceCount,half=Math.min(1.55,length/braceCount*.38);
    return {centre,left:centre-half,right:centre+half,low:clerestory+.12,high:top-.19};
  });
  // Project existing ground-pier centres onto each source face instead of
  // starting a new support grid at every clipped facade segment.
  const postPairs=[...new Set(supports.filter(d=>d>.45&&d<length-.45).map(d=>+d.toFixed(5)))].sort((a,b)=>a-b).map(d=>({centre:d,left:d-.14,right:d+.14,low:deck+.62,high:galleryTop+.08}));
  return {length,bays,pitch,windows,balconies,panels,braces,postPairs,front:.025,railHeights:[.85,1.05,1.25,1.45].map(h=>deck+h),hood:{back:-.05,front:.85,low:galleryTop+.06,high:galleryTop+.14},reconstructed:true};
}

// Relative tower coordinates: u across the frontage, v behind its mapped nose,
// y above the retained courtyard ground. Dimensions are archival-photo fits.
export function quadrangleTowerDetail(){
  const solids=[],panels=[],beams=[];
  const solid=(u,width,front,back,low,high,kind='brick')=>({u,width,front,back,low,high,kind});
  solids.push(solid(0,6.6,.85,7.2,8.3,15.9),solid(0,6.0,.85,7.2,15.9,17.7),solid(0,5.1,.85,7.2,17.7,22.8));
  for(const side of [-1,1])solids.push(solid(side*2.82,.36,.40,.85,8.3,17.7));
  const openings=[
    {id:'lower-window',width:1.1,low:9.1,high:11.3,front:0,back:.30,columns:1,rows:1},
    {id:'middle-louvre',width:1.3,low:16.7,high:17.85,front:0,back:.30,columns:1,rows:1},
    {id:'upper-louvres',width:2.8,low:19.25,high:22.0,front:.50,back:.75,columns:2,rows:2}
  ];
  const shell=(width,front,low,high,cuts)=>{
    const levels=[...new Set([low,high,...cuts.flatMap(w=>[w.low,w.high])])].sort((a,b)=>a-b);
    for(let i=0;i<levels.length-1;i++){
      const lo=levels[i],hi=levels[i+1],w=cuts.find(w=>w.low<hi&&w.high>lo);
      const strips=w?[[-width/2,-w.width/2],[w.width/2,width/2]]:[[-width/2,width/2]];
      for(const [a,c] of strips)panels.push(solid((a+c)/2,c-a,front,.85,lo,hi));
    }
  };
  shell(3.4,0,8.3,18.4,openings.slice(0,2));shell(5.1,.50,17.7,22.8,openings.slice(2));
  const ledges=[solid(0,6.6,.79,7.2,15.85,16.02,'stone'),solid(0,6.0,.34,7.2,17.64,17.82,'stone'),solid(0,5.1,.44,7.2,22.72,22.9,'stone'),
    ...[8.3,11.6,15.65,18.35].map(y=>solid(0,3.55,-.06,.88,y,y+.14,'stone'))];
  const crown=[];for(const u of [-1.95,1.95])for(const v of [1.10,6.60])crown.push(solid(u,1.2,v-.6,v+.6,22.8,26.95));
  // Broad I-section cross-members: one front head, rear head and lower rear tie.
  for(const [v,low] of [[.52,26.65],[6.6,26.65],[6.6,24.6]]){
    beams.push(solid(0,5.2,v-.125,v+.125,low,low+.045,'steel-flange'),solid(0,5.2,v-.035,v+.035,low+.045,low+.285,'steel-web'),solid(0,5.2,v-.125,v+.125,low+.285,low+.33,'steel-flange'));
  }
  for(const u of [-2.4,2.4])beams.push(solid(u,.18,.50,7.2,26.72,26.94,'steel-web'));
  const circle={centreY:6.425,radius:1.55,halfWidth:2.1,low:4.55,high:8.3,front:-.02,back:.28,segments:64};
  const circlePanels=[],circleReveals=[];
  for(let i=0;i<circle.segments;i++){
    const a=-Math.PI/2+Math.PI*i/circle.segments,c=-Math.PI/2+Math.PI*(i+1)/circle.segments;
    const x0=Math.sin(a)*circle.radius,x1=Math.sin(c)*circle.radius,h0=Math.cos(a)*circle.radius,h1=Math.cos(c)*circle.radius;
    circlePanels.push([[x0,circle.low],[x1,circle.low],[x1,circle.centreY-h1],[x0,circle.centreY-h0]],[[x0,circle.centreY+h0],[x1,circle.centreY+h1],[x1,circle.high],[x0,circle.high]]);
  }
  for(const [a,c] of [[-circle.halfWidth,-circle.radius],[circle.radius,circle.halfWidth]])circlePanels.push([[a,circle.low],[c,circle.low],[c,circle.high],[a,circle.high]]);
  // Match both semicircle face boundaries exactly; otherwise the coarser
  // reveal chords leave small gaps along the opening.
  for(let i=0;i<circle.segments*2;i++){
    const a=i*Math.PI/circle.segments,c=(i+1)*Math.PI/circle.segments;
    circleReveals.push([[Math.cos(a)*circle.radius,circle.centreY+Math.sin(a)*circle.radius],[Math.cos(c)*circle.radius,circle.centreY+Math.sin(c)*circle.radius]]);
  }
  return {solids,panels,openings,ledges,crown,beams,circle,circlePanels,circleReveals,dial:{width:3.1,centreY:14.0,front:-.025},reconstructed:true};
}
export function quadrangleGeometry(b){
  const frame=orientedFrame(b.points,{x:-.16,z:1}),base=buildingBase(b.points);
  const local=p=>({u:(p.x-frame.x)*frame.u.x+(p.z-frame.z)*frame.u.z,v:(p.x-frame.x)*frame.v.x+(p.z-frame.z)*frame.v.z});
  // The small northward projection is the actual mapped sundial-tower base.
  const u=(local(b.points[11]).u+local(b.points[13]).u)/2,northV=(local(b.points[11]).v+local(b.points[13]).v)/2;
  const towerPoint=framePoint(frame,u,northV),courtRL=terrainHeight(towerPoint.x,towerPoint.z);
  const tower={u,v:northV+3.6,northV,width:6.6,depth:7.2,ground:courtRL,height:27,reconstructed:true};
  const roofRL=courtRL+15,ceilingRL=courtRL+4.25,galleryTopRL=courtRL+7.7,clerestoryRL=courtRL+11.55;
  // Continuous meeting of the three shallow roof planes. The old v=2 switch
  // left a height jump at courtyard corners and split roof-mounted details.
  const roofAt=p=>{const q=local(p);return roofRL-Math.min(Math.max(0,23-q.v),Math.max(0,q.u+48),Math.max(0,69.7-q.u))*.045;};
  const central=frameRectangle(frame,4.2,25.5,u,12),westRoute=['osm-way-45488658','osm-way-45488661'].map(id=>CAMPUS.paths.find(p=>p.id===id));
  const wa=westRoute[0].points[0],wc=westRoute.at(-1).points.at(-1),wl=Math.hypot(wc.x-wa.x,wc.z-wa.z),wx=(wc.x-wa.x)/wl,wz=(wc.z-wa.z)/wl;
  const westArrival={x:wa.x-wx*6,z:wa.z-wz*6},westTarget={x:wc.x+wx*4,z:wc.z+wz*4};
  const eastRoute=CAMPUS.paths.find(p=>p.id==='osm-way-280268479');
  const ea=eastRoute.points[0],ec=eastRoute.points.at(-1),el=Math.hypot(ec.x-ea.x,ec.z-ea.z),ex=(ec.x-ea.x)/el,ez=(ec.z-ea.z)/el;
  const eastArrival={x:ec.x+ex*6,z:ec.z+ez*6},eastTarget={x:ea.x-ex*4,z:ea.z-ez*4};
  const eastBottom=Math.max(...eastRoute.points.map(p=>terrainHeight(p.x,p.z)))+3.4;
  const column=(u,v)=>({...framePoint(frame,u,v),u,v,width:.48,reconstructed:true});
  const columns=[];
  for(let x=-28;x<51;x+=4.4)if(x<u-4.7||x>u+4.7)columns.push(column(x,5.65));
  for(let z=-41;z<4;z+=4.4)columns.push(column(-30.35,z));
  for(let z=-35.5;z<4;z+=4.4)columns.push(column(54.1,z));
  // Keep the west diagonal through-link and the eastern road portal clear.
  const nearSegment=(p,a,c)=>{const dx=c.x-a.x,dz=c.z-a.z,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz)));return Math.hypot(p.x-a.x-dx*t,p.z-a.z-dz*t);};
  const freeColumns=columns.filter(p=>![...westRoute,eastRoute].some(route=>route.points.some((a,i)=>i&&nearSegment(p,route.points[i-1],a)<(route.width||3)/2+.65)));
  const arrival=framePoint(frame,10,-24),target=framePoint(frame,u,7),portalArrival=framePoint(frame,u,-2.5),portalTarget=framePoint(frame,u,28);
  const basserRoute=CAMPUS.paths.find(p=>p.id==='osm-way-588521806');
  const basserFloor=p=>{
    const q=local(p);let index=basserRoute.points.length-2;
    for(let i=0;i<basserRoute.points.length-1;i++)if(q.u<=local(basserRoute.points[i+1]).u){index=i;break;}
    const a=basserRoute.points[index],c=basserRoute.points[index+1],u0=local(a).u,u1=local(c).u,t=Math.max(0,Math.min(1,(q.u-u0)/(u1-u0)));
    return terrainHeight(a.x,a.z)+(terrainHeight(c.x,c.z)-terrainHeight(a.x,a.z))*t+.17;
  };
  const basser={startU:51.8,endU:82,centreV:-42,width:4.8,leaves:4,clearance:3.2,rise:.85,reconstructed:true,arrival:framePoint(frame,48.4,-41.3),target:framePoint(frame,84.5,-41.3),floorAt:basserFloor};
  basser.roofAt=p=>{const v=local(p).v,q=(v-basser.centreV)/(basser.width/2);return basser.floorAt(p)+basser.clearance+basser.rise*(1-q*q);};
  basser.supports=Array.from({length:basser.leaves+1},(_,i)=>[basser.centreV-basser.width/2,basser.centreV+basser.width/2].map(v=>{const u=basser.startU+(basser.endU-basser.startU)*i/basser.leaves;return {...framePoint(frame,u,v),u,v,reconstructed:true};})).flat();
  return {frame,base,local,tower,courtRL,roofRL,roofAt,ceilingRL,galleryTopRL,clerestoryRL,maximumRL:tower.ground+tower.height,central,westRoute,eastRoute,eastBottom,westArrival,westTarget,westHeading:Math.atan2(westTarget.x-westArrival.x,westArrival.z-westTarget.z),eastArrival,eastTarget,eastHeading:Math.atan2(eastTarget.x-eastArrival.x,eastArrival.z-eastTarget.z),columns:freeColumns,arrival,target,
    heading:Math.atan2(target.x-arrival.x,arrival.z-target.z),portalArrival,portalTarget,portalHeading:Math.atan2(portalTarget.x-portalArrival.x,portalArrival.z-portalTarget.z),basser,reconstructed:true};
}
