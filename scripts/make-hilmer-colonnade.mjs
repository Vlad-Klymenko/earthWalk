import fs from 'node:fs';
import clip from 'polygon-clipping';
import * as THREE from '../dist/vendor/three.module.js';
import {CAMPUS as RAW} from '../dist/campus-data.js';
import {CAMPUS} from '../dist/campus-enhancements.js';
import {pathGeometry} from '../dist/path-materials.js';
import {mallPathKey} from '../dist/mall-landscape-data.js';
import {CATHERINE_REMNANTS} from '../dist/catherine-court-parts.js';
import {AGSM_COURT_REMNANTS} from '../dist/agsm-court-parts.js';
import {WEBSTER_REMNANTS} from '../dist/webster-entry-parts.js';
import {SCIENTIA_STEP_REMNANTS} from '../dist/scientia-steps-parts.js';
import {OLD_MAIN_FRONT_REMNANTS} from '../dist/old-main-front-parts.js';
import {CHANCELLOR_REMNANTS} from '../dist/chancellors-garden-parts.js';
import {OLD_NORTH_REMNANTS} from '../dist/old-main-north-parts.js';
import {OLD_MAIN_ENTRY_REMNANTS} from '../dist/old-main-entry-parts.js';
import {ENGINEERING_REMNANTS} from '../dist/engineering-street-parts.js';
import {MALL_REMNANTS} from '../dist/mall-landscape-parts.js';
import {SOUTHERN_REMNANTS} from '../dist/southern-drive-parts.js';
import {hilmerFacadeGeometry,HILMER_DETAIL} from '../dist/hilmer-facade-data.js';
import {terrainHeight,TERRAIN_GRID as grid} from '../dist/terrain.js';

const building=RAW.buildings.find(b=>b.id==='hilmer');
const geometry=hilmerFacadeGeometry(building);
const polygon=part=>[part.points,...part.holes||[]].map(ring=>ring.map(p=>[p.x,p.z]));
const parts=multi=>multi.map(p=>({
 points:p[0].slice(0,-1).map(([x,z])=>({x,z})),
 holes:p.slice(1).map(r=>r.slice(0,-1).map(([x,z])=>({x,z}))),
 reconstructed:true,
}));
const upper=polygon(building);
const colonnade=clip.intersection(upper,polygon(geometry.colonnadeStrip));
const lower=clip.difference(upper,colonnade);
const vertices=colonnade.flat(2),xs=vertices.map(p=>p[0]),zs=vertices.map(p=>p[1]);
const firstCol=Math.max(0,Math.floor((Math.min(...xs)-grid.x0)/grid.dx));
const lastCol=Math.min(grid.cols-2,Math.ceil((Math.max(...xs)-grid.x0)/grid.dx));
const firstRow=Math.max(0,Math.floor((Math.min(...zs)-grid.z0)/grid.dz));
const lastRow=Math.min(grid.rows-2,Math.ceil((Math.max(...zs)-grid.z0)/grid.dz));
const triangles=[];
// Clip the original DEM triangles, rather than sampling a second 0.5 m grid.
// Each resulting face is planar in the source DEM, so its rendered height and
// walking interpolation agree exactly with terrainHeight + the paving offset.
for(let row=firstRow;row<=lastRow;row++)for(let col=firstCol;col<=lastCol;col++){
 const a=[grid.x0+col*grid.dx,grid.z0+row*grid.dz];
 const b=[a[0]+grid.dx,a[1]],c=[a[0],a[1]+grid.dz],d=[b[0],c[1]];
 for(const cell of [[a,b,c],[b,d,c]])for(const clipped of clip.intersection([cell],colonnade)){
  const rings=clipped.map(r=>r.slice(0,-1));
  const points=rings.flat();
  const faces=THREE.ShapeUtils.triangulateShape(
   rings[0].map(([x,z])=>new THREE.Vector2(x,z)),
   rings.slice(1).map(r=>r.map(([x,z])=>new THREE.Vector2(x,z))),
  );
  for(const face of faces){
   const vertices=[...face].reverse().map(i=>{
    const [x,z]=points[i];return {x,z,y:terrainHeight(x,z)+HILMER_DETAIL.floorOffset};
   });
   const [p,q,r]=vertices;
   if(Math.abs((q.x-p.x)*(r.z-p.z)-(q.z-p.z)*(r.x-p.x))>1e-10)triangles.push(vertices);
  }
 }
}
// Match groundAndPaths' existing precedence before clipping the replacement
// paving. In particular, the mapped footway used to draw 10 cm above the new
// priority walking floor. Preserve its original centreline / width in CAMPUS;
// only replace the rendered portion beneath the colonnade.
const union=ps=>ps.length?clip.union(...ps):[];
const pathLayers=[CATHERINE_REMNANTS,WEBSTER_REMNANTS,SCIENTIA_STEP_REMNANTS,OLD_MAIN_FRONT_REMNANTS,CHANCELLOR_REMNANTS,OLD_NORTH_REMNANTS,ENGINEERING_REMNANTS,MALL_REMNANTS];
const landLayers=[CATHERINE_REMNANTS,AGSM_COURT_REMNANTS,WEBSTER_REMNANTS,SCIENTIA_STEP_REMNANTS,OLD_MAIN_FRONT_REMNANTS,CHANCELLOR_REMNANTS,OLD_NORTH_REMNANTS,OLD_MAIN_ENTRY_REMNANTS,MALL_REMNANTS,SOUTHERN_REMNANTS];
function ribbon(points,width){
 const sampled=[];
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)));
  for(let k=0;k<n;k++)sampled.push({x:a.x+(b.x-a.x)*k/n,z:a.z+(b.z-a.z)*k/n});
 }
 sampled.push(points.at(-1));
 const rows=sampled.map((p,i)=>{
  const a=sampled[Math.max(0,i-1)],b=sampled[Math.min(sampled.length-1,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z)||1,nx=-(b.z-a.z)/l*width/2,nz=(b.x-a.x)/l*width/2;
  return [[p.x+nx,p.z+nz],[p.x-nx,p.z-nz]];
 });
 return rows.slice(1).map((q,i)=>[[rows[i][0],q[0],q[1],rows[i][1]]]);
}
const remnants={paths:{},greens:{},plazas:{}};
for(const path of CAMPUS.paths){
 if(path.kind==='steps'||path.points.length<2)continue;
 const key=mallPathKey(path),prior=pathLayers.map(layer=>layer.paths?.[key]).find(Boolean)||SOUTHERN_REMNANTS.paths[path.id],width=pathGeometry(path).width;
 const edge=prior?union(prior.edge.map(polygon)):union(ribbon(path.points,width+.5));
 if(!clip.intersection(edge,colonnade).length)continue;
 const surface=prior?union(prior.surface.map(polygon)):union(ribbon(path.points,width));
 remnants.paths[key]={edge:parts(clip.difference(edge,colonnade)),surface:parts(clip.difference(surface,colonnade))};
}
for(const key of ['greens','plazas'])for(const item of CAMPUS[key]||[]){
 const prior=landLayers.map(layer=>layer[key]?.[item.id]).find(Boolean)||[item],base=union(prior.map(polygon));
 if(clip.intersection(base,colonnade).length)remnants[key][item.id]=parts(clip.difference(base,colonnade));
}
const data={HILMER_COLONNADE:parts(colonnade),HILMER_LOWER:parts(lower),HILMER_FLOOR_TRIANGLES:triangles,HILMER_REMNANTS:remnants};
fs.writeFileSync(new URL('../dist/hilmer-colonnade-parts.js',import.meta.url),
 '// Fitted northern recess inside the original Hilmer outline; source paths / terrain unchanged.\n'+
 Object.entries(data).map(([key,value])=>'export const '+key+'='+JSON.stringify(value)+';\n').join(''));
console.log({parts:parts(colonnade).length,triangles:triangles.length,paths:Object.keys(remnants.paths).length,plazas:Object.keys(remnants.plazas).length,greens:Object.keys(remnants.greens).length});
