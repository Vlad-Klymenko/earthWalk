import {CAMPUS} from './campus-data.js?v=a74430cc0b5f';
import {TREE_INVENTORY} from './tree-inventory-data.js?v=a74430cc0b5f';
import {QUADRANGLE_ID,quadrangleGeometry} from './quadrangle-data.js?v=a74430cc0b5f';
import {framePoint,frameRectangle} from './geometry.js?v=a74430cc0b5f';
import {terrainHeight} from './terrain.js?v=a74430cc0b5f';

// ATG's completed-project exterior informs forms and materials, not surveyed
// furniture coordinates. Retain the public inventory tree; fit the seat to it.
const g=quadrangleGeometry(CAMPUS.buildings.find(b=>b.id===QUADRANGLE_ID));
export const QUAD_COURT_TREE=TREE_INVENTORY.find(t=>t.id==='unsw-tree-101164');
export const quadCourtPoint=(u,v)=>framePoint(g.frame,u,v);
export const quadCourtHeight=(x,z)=>terrainHeight(x,z)+.22;
export const QUAD_COURT_OUTLINE=[[-65,24],[-53,27],[-43,33],[-29,33],[-29,39.6],[-45,43],[-65,43]].map(p=>quadCourtPoint(...p));
export const QUAD_COURT_TABLES=[[-39.7,37.9],[-34.6,37.8]].map(([u,v],i)=>{
  const p=quadCourtPoint(u,v),frame={...g.frame,...p};
  const points=frameRectangle(frame,2.6,1.8),feet=[[-.92,-.7],[.92,-.7],[-.92,.7],[.92,.7]].map(p=>framePoint(frame,...p));
  const base=Math.max(...feet.map(p=>quadCourtHeight(p.x,p.z)));
  const surfaces=[{points:frameRectangle(frame,2.6,.78),height:base+.79},{points:frameRectangle(frame,2.6,.32,0,-.74),height:base+.47},{points:frameRectangle(frame,2.6,.32,0,.74),height:base+.47}];
  return {id:`quad-court-table-${i+1}`,frame,points,feet,base,surfaces,angle:Math.atan2(-g.frame.u.z,g.frame.u.x),reconstructed:true};
});
const tree=QUAD_COURT_TREE;
export const QUAD_COURT_SEAT_FRAME={...g.frame,x:tree.x,z:tree.z};
// Round the corners of an asymmetric triangle. The opening lies near its
// narrow end; this is not a circular bench placed concentrically at the trunk.
const controls=[[-3.7,-1.05],[.85,-.62],[.35,1.12]];
const outline=[];
for(let i=0;i<3;i++){
  const a=controls[(i+2)%3],b=controls[i],c=controls[(i+1)%3],mix=(p,q,t)=>p.map((n,k)=>n+(q[k]-n)*t);
  const start=mix(b,a,.19),end=mix(b,c,.19);
  for(let j=0;j<=8;j++){const t=j/8;outline.push(framePoint(QUAD_COURT_SEAT_FRAME,...start.map((n,k)=>(1-t)**2*n+2*(1-t)*t*b[k]+t*t*end[k])));}
}
const hole=frameRectangle(QUAD_COURT_SEAT_FRAME,.64,.64);
const feet=[[-2.6,-.65],[-1.2,0],[.53,.05]].map(p=>framePoint(QUAD_COURT_SEAT_FRAME,...p));
const base=Math.max(...feet.map(p=>quadCourtHeight(p.x,p.z)));
export const QUAD_COURT_SEAT={points:outline,holes:[hole],feet,base,top:base+.46,reconstructed:true,treeId:tree.id};
export const QUAD_COURT_PIT=Array.from({length:32},(_,i)=>({x:tree.x+Math.cos(i*Math.PI/16)*.66,z:tree.z+Math.sin(i*Math.PI/16)*.66}));
