import { CAMPUS as SOURCE } from './campus-data.js?v=00f351f3a006';
import { orientedFrame, framePoint, frameRectangle } from './geometry.js?v=00f351f3a006';
import { buildingBase, terrainHeight } from './terrain.js?v=00f351f3a006';

export const MATHEWS_ID='mathews';
export const MATHEWS_SHARED_LANE={id:'osm-way-1384227356',renderWidth:5.8,url:'https://www.google.com/maps/@?api=1&map_action=pano&pano=Xg7JfVHtHLbiVeBYlHBtkg&heading=350&pitch=20'};
export const MATHEWS_PHOTO={title:'Mathews · façade engineering photograph, 20 June 2014',url:'https://images.squarespace-cdn.com/content/v1/53c62e33e4b0b5f8dc88ebe8/1408358912728-WCO519PQRMNXIA2E97X2/Mathews%2BBuilding%2BUNSW%2B%2B.JPG'};
export const MATHEWS_FRAME=orientedFrame(SOURCE.buildings.find(b=>b.id===MATHEWS_ID).points,{x:-.16,z:1});

// Photo / aerial-led internal subdivisions, never surveyed building parts.
// The source L-shaped outer perimeter and reported 54 m maximum stay intact.
export function mathewsGeometry(b){
  const frame=MATHEWS_FRAME,base=buildingBase(b.points),local=p=>({u:(p.x-frame.x)*frame.u.x+(p.z-frame.z)*frame.u.z,v:(p.x-frame.x)*frame.v.x+(p.z-frame.z)*frame.v.z});
  const tower={points:frameRectangle(frame,56.7,15.1,10.15,7.75),top:51.4,reconstructed:true};
  const plant={points:frameRectangle(frame,25,14,7.6,7.75),top:54,reconstructed:true};
  const entry={points:frameRectangle(frame,3.0,7.5,-38.0,-2.3),ceiling:5.35,posts:[-6.4,1.8].map(v=>({...framePoint(frame,-38.8,v),u:-38.8,v})),reconstructed:true};
  const entryApron=frameRectangle(frame,7.9,7.5,-40.45,-2.3);
  const towerRows=[{low:3.95,high:6.5},...Array.from({length:13},(_,i)=>({low:7.6+i*3.35,high:8.9+i*3.35}))];
  const podiumRows=Array.from({length:4},(_,i)=>({low:5.8+i*3.2,high:8.25+i*3.2}));
  const towerBays=[[-14.7,7.25],[13.05,35.0]].flatMap(([left,right])=>Array.from({length:3},(_,i)=>({left:left+(right-left)*i/3+.3,right:left+(right-left)*(i+1)/3-.3})));
  const planters=[[-28,15],[-11,15]].map(([u,width])=>({points:frameRectangle(frame,width,2.3,u,29.5),height:.58,reconstructed:true}));
  const palms=[-32,-24,-15,-7].map((u,i)=>({...framePoint(frame,u,29.5),u,v:29.5,height:4.5+(i%2)*.8,reconstructed:true}));
  const arrival=framePoint(frame,-55,37),target=framePoint(frame,5,8),courtArrival=framePoint(frame,7,-34),courtTarget=framePoint(frame,7,7),entryArrival=framePoint(frame,-42.1,-2.3),entryTarget=framePoint(frame,-36.8,-2.3);
  const heading=(a,c)=>Math.atan2(c.x-a.x,a.z-c.z);
  return {frame,base,local,tower,plant,entry,entryApron,towerRows,podiumRows,towerBays,planters,palms,podiumHeight:18.3,arrival,target,heading:heading(arrival,target),courtArrival,courtTarget,courtHeading:heading(courtArrival,courtTarget),entryArrival,entryTarget,entryHeading:heading(entryArrival,entryTarget),entryFloor:p=>terrainHeight(p.x,p.z)+.22,reconstructed:true};
}
export function inMathewsForecourt(x,z){const f=MATHEWS_FRAME,u=(x-f.x)*f.u.x+(z-f.z)*f.u.z,v=(x-f.x)*f.v.x+(z-f.z)*f.v.z;return u>-41&&u<43&&v>26.5&&v<42;}

// Preserve the existing photo-fitted bays and rows. Only the long tower faces
// have this treatment; end-face detail remains illustrative. Fine depths and
// rectangular pier sections are reconstruction choices, not measured data.
export function mathewsTowerFacade(a,c,g){
  const la=g.local(a),lc=g.local(c),length=Math.hypot(c.x-a.x,c.z-a.z);
  if(Math.abs(lc.u-la.u)<=4)return null;
  const windows=[],panels=[],piers=[],front=.035,depth=.28;
  const minU=Math.min(la.u,lc.u),maxU=Math.max(la.u,lc.u),along=u=>(u-la.u)/(lc.u-la.u)*length;
  for(const bay of g.towerBays){
    const left=Math.max(minU,bay.left),right=Math.min(maxU,bay.right);
    if(right-left<.1)continue;
    const d0=Math.min(along(left),along(right)),d1=Math.max(along(left),along(right));
    for(const [rowIndex,row] of g.towerRows.entries())windows.push({d0,d1,...row,rowIndex,front,depth});
    for(const u of [bay.left-.3,bay.right+.3])if(u>=minU-.01&&u<=maxU+.01){
      const d=along(u);
      if(!piers.some(p=>Math.abs(p.d-d)<1e-6))piers.push({d,low:3.4,high:g.tower.top,width:.68,depth:.6,offset:.15});
    }
  }
  const levels=[...new Set([0,g.tower.top,...windows.flatMap(w=>[w.low,w.high])])].sort((a,b)=>a-b);
  const panel=(d0,d1,low,high)=>{if(d1-d0>1e-8&&high>low)panels.push({d0,d1,low,high});};
  for(let i=0;i<levels.length-1;i++){
    const low=levels[i],high=levels[i+1],cuts=windows.filter(w=>w.low<high&&w.high>low).sort((a,b)=>a.d0-b.d0);
    let d=0;for(const w of cuts){panel(d,w.d0,low,high);d=w.d1;}panel(d,length,low,high);
  }
  return {length,front,windows,panels,piers,reconstructed:true};
}

// The Library Walk photograph supports this long, southern teaching frontage.
// Other podium elevations retain their earlier illustrative window pattern.
export function mathewsPodiumFacade(a,c,g){
  const la=g.local(a),lc=g.local(c),length=Math.hypot(c.x-a.x,c.z-a.z);
  if(Math.min(la.v,lc.v)<=23||Math.abs(lc.u-la.u)<=4)return null;
  const bays=Math.max(1,Math.round(length/7.1)),pitch=length/bays,front=0,depth=.24;
  const rows=g.podiumRows.map(row=>({low:row.high-1.65,high:row.high}));
  const windows=[],panels=[];
  for(let k=0;k<bays;k++)for(const row of rows)windows.push({d0:k*pitch+.55,d1:(k+1)*pitch-.55,...row,front,depth});
  const levels=[...new Set([g.entry.ceiling,g.podiumHeight,...rows.flatMap(row=>[row.low,row.high])])].sort((a,b)=>a-b);
  const panel=(d0,d1,low,high)=>{if(d1-d0>1e-8&&high>low)panels.push({d0,d1,low,high});};
  for(let i=0;i<levels.length-1;i++){
    const low=levels[i],high=levels[i+1],cuts=windows.filter(w=>w.low<high&&w.high>low).sort((a,b)=>a.d0-b.d0);
    let d=0;for(const w of cuts){panel(d,w.d0,low,high);d=w.d1;}panel(d,length,low,high);
  }
  return {length,bays,pitch,rows,front,windows,panels,reconstructed:true};
}
