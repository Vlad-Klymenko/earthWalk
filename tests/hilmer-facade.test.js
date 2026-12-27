import test from 'node:test';
import assert from 'node:assert/strict';
import clip from 'polygon-clipping';
import {CAMPUS as RAW} from '../dist/campus-data.js';
import {CAMPUS} from '../dist/campus-enhancements.js';
import {hilmerFacadeGeometry,HILMER_DETAIL,HILMER_FIN_PROFILE,HILMER_FIN_CAPS,HILMER_VIEWS} from '../dist/hilmer-facade-data.js';
import {HILMER_COLONNADE,HILMER_LOWER,HILMER_FLOOR_TRIANGLES,HILMER_REMNANTS} from '../dist/hilmer-colonnade-parts.js';
import {hilmerColonnadeHeight} from '../dist/hilmer-colonnade-ground.js';
import {SCIENCE_HEIGHT_REPORT,scienceLabGeometry,scienceLinks} from '../dist/science-precinct-data.js';
import {framePoint} from '../dist/geometry.js';
import {terrainHeight} from '../dist/terrain.js';
import {TREE_INVENTORY} from '../dist/tree-inventory-data.js';
import {mallPathKey} from '../dist/mall-landscape-data.js';
import {pathGeometry} from '../dist/path-materials.js';
const raw=RAW.buildings.find(b=>b.id==='hilmer'),b=CAMPUS.buildings.find(b=>b.id===raw.id),g=hilmerFacadeGeometry(b),poly=p=>[p.points,...p.holes||[]].map(r=>r.map(p=>[p.x,p.z])),ringArea=r=>Math.abs(r.reduce((s,p,i)=>{const q=r[(i+1)%r.length];return s+p[0]*q[1]-q[0]*p[1];},0))/2,area=m=>m.reduce((s,p)=>s+ringArea(p[0])-p.slice(1).reduce((s,r)=>s+ringArea(r),0),0),shape=ps=>clip.union(...ps.map(poly)),colon=shape(HILMER_COLONNADE),lower=shape(HILMER_LOWER),circle=(p,r=.34)=>[Array.from({length:32},(_,i)=>[p.x+Math.cos(i*Math.PI/16)*r,p.z+Math.sin(i*Math.PI/16)*r])];
const ribbon=(a,c,w)=>{const dx=c.x-a.x,dz=c.z-a.z,L=Math.hypot(dx,dz),x=-dz/L*w/2,z=dx/L*w/2;return{points:[{x:a.x+x,z:a.z+z},{x:c.x+x,z:c.z+z},{x:c.x-x,z:c.z-z},{x:a.x-x,z:a.z-z}]};};
test('Hilmer source geometry / tags and planning-derived height remain distinct from fitted components',()=>{
 assert.deepEqual(b.points,raw.points);assert.deepEqual(b.tags,raw.tags);assert.equal(b.levels,raw.levels);assert.equal(b.heightSource,'derived');assert.ok(Math.abs(b.height+g.base-SCIENCE_HEIGHT_REPORT.parapetRL)<1e-8);assert.equal(g.maximumRL,68.9);assert.equal(g.mainRL,65.10000000000001);assert.equal(g.bands.length,7);assert.equal(g.bands.at(-1).high,g.mainHeight);
 const prior=scienceLabGeometry(raw);assert.equal(g.foyerTop,prior.foyerTop);assert.deepEqual(g.plant,prior.plant);const seb=RAW.buildings.find(b=>b.id==='science-engineering');assert.deepEqual(scienceLinks(seb,b),scienceLinks(seb,raw));
});
test('occupied ground and open colonnade partition the original upper footprint exactly',()=>{
 assert.ok(area(clip.intersection(lower,colon))<1e-7);assert.ok(area(clip.xor(poly(raw),clip.union(lower,colon)))<1e-7);assert.ok(area(colon)>400&&area(colon)<430);
 const sum=HILMER_FLOOR_TRIANGLES.reduce((s,points)=>s+area([poly({points})]),0);assert.ok(Math.abs(sum-area(colon))<.0001);
 for(const ps of HILMER_FLOOR_TRIANGLES){const[a,b,c]=ps;assert.ok(ps.every(p=>Object.values(p).every(Number.isFinite)));assert.ok((b.z-a.z)*(c.x-a.x)-(b.x-a.x)*(c.z-a.z)>1e-10);}
});
test('walking heights exactly match rendered floor triangle interiors',()=>{
 for(const ps of HILMER_FLOOR_TRIANGLES)for(const w of [[.2,.3,.5],[.6,.3,.1]]){const q=ps.reduce((p,q,i)=>({x:p.x+q.x*w[i],y:p.y+q.y*w[i],z:p.z+q.z*w[i]}),{x:0,y:0,z:0});assert.ok(Math.abs(hilmerColonnadeHeight(q.x,q.z)-q.y)<1e-7);assert.ok(g.base+g.foyerTop-.10-q.y>2.3);}
});
test('source footway through the upper outline remains open across its full width',()=>{
 const route=RAW.paths.find(p=>p.id==='osm-way-767998739');assert.equal(route.width,2.1);const strip=poly(ribbon(...route.points,route.width)),inside=clip.intersection(strip,poly(raw));assert.ok(area(inside)>100);assert.ok(area(clip.difference(inside,colon))<1e-7);assert.ok(area(clip.intersection(strip,lower))<1e-7);
 for(const item of [...g.columns,...g.groundFins])for(const path of RAW.paths)for(let i=1;i<path.points.length;i++){const a=path.points[i-1],c=path.points[i];if(Math.hypot(a.x-c.x,a.z-c.z)<1e-6)continue;assert.ok(area(clip.intersection(poly(item),poly(ribbon(a,c,path.width))))<1e-7,path.id);}
 for(const path of RAW.paths)assert.ok(CAMPUS.paths.some(p=>p.id===path.id&&p.width===path.width&&JSON.stringify(p.points)===JSON.stringify(path.points)),path.id);
});
test('edge-return cap rectangles exactly cover the concave blade section without overlap',()=>{
 const profile=[HILMER_FIN_PROFILE],caps=HILMER_FIN_CAPS.map(p=>[p]),union=clip.union(...caps);assert.ok(area(clip.xor(profile,union))<1e-10);assert.ok(Math.abs(caps.reduce((s,p)=>s+area([p]),0)-area(union))<1e-10);
 for(const f of g.faces)for(const fin of f.fins){assert.ok(fin.top>fin.bottom);assert.ok(fin.bottom>=g.foyerTop);assert.ok(fin.top<=g.mainHeight);assert.ok(fin.points.every(p=>Object.values(p).every(Number.isFinite)));for(const p of fin.points){const normal=(p.x-f.a.x)*f.nx+(p.z-f.a.z)*f.nz;assert.ok(normal>.02&&normal<1.05);}}
 const north=g.faces.find(f=>f.mode==='north');assert.equal(north.fins.find(p=>p.row===1&&p.t<.2).angle,.06);assert.equal(north.fins.find(p=>p.row===1&&p.t>.6).angle,1.32);assert.equal(north.fins.find(p=>p.row===3&&p.t>.4&&p.t<.5).angle,.06);
});
test('ground screen stays inside the colonnade and a clear route remains behind it',()=>{
 for(const fin of g.groundFins){assert.ok(area(clip.difference(poly(fin),colon))<1e-7);assert.ok(fin.top>fin.bottom);for(const p of fin.points)assert.ok(g.base+fin.bottom>=hilmerColonnadeHeight(p.x,p.z)-.001);}
 for(let u=-38;u<=38;u+=.5){const p=framePoint(g.frame,u,g.northBack-.75),body=circle(p);assert.ok(area(clip.intersection(body,lower))<1e-7);for(const obstacle of [...g.columns,...g.groundFins])assert.ok(area(clip.intersection(body,poly(obstacle)))<1e-7);assert.ok(g.base+g.foyerTop-.10-hilmerColonnadeHeight(p.x,p.z)>2.3);}
 for(const col of g.columns)for(const tree of TREE_INVENTORY)assert.ok(Math.hypot(col.x-tree.x,col.z-tree.z)>.65);
});
test('overview and colonnade arrivals are searchable and clear their occupied geometry',()=>{
 for(const p of HILMER_VIEWS){assert.ok(CAMPUS.landmarks.some(q=>q.id===p.id));assert.ok(p.x>CAMPUS.bounds.minX&&p.x<CAMPUS.bounds.maxX&&p.z>CAMPUS.bounds.minZ&&p.z<CAMPUS.bounds.maxZ);const player=circle(p,.4);for(const room of CAMPUS.buildings.filter(q=>q.id!==raw.id&&!q.walkableUnder))assert.ok(area(clip.intersection(player,poly(room)))<1e-7,room.id);assert.ok(area(clip.intersection(player,lower))<1e-7);for(const obstacle of [...g.columns,...g.groundFins])assert.ok(area(clip.intersection(player,poly(obstacle)))<1e-7);}
 const p=HILMER_VIEWS[1];assert.ok(area(clip.difference(circle(p,.4),colon))<1e-7);
});

test('colonnade paving follows the source DEM planes without dense resampling',()=>{
 assert.ok(HILMER_FLOOR_TRIANGLES.length<200,'the small colonnade should not need thousands of triangles');
 for(const triangle of HILMER_FLOOR_TRIANGLES)for(const weights of [[.01,.49,.5],[.5,.01,.49],[.49,.5,.01],[1/3,1/3,1/3]]){
  const p=triangle.reduce((p,v,i)=>({x:p.x+v.x*weights[i],y:p.y+v.y*weights[i],z:p.z+v.z*weights[i]}),{x:0,y:0,z:0});
  assert.ok(Math.abs(p.y-terrainHeight(p.x,p.z)-HILMER_DETAIL.floorOffset)<1e-7,'no bridging or sinking across source DEM triangle edges');
 }
});

test('higher source path mesh is removed beneath priority colonnade floor and preserved outside',()=>{
 const path=CAMPUS.paths.find(p=>p.id==='osm-way-767998739'),key=mallPathKey(path),remnant=HILMER_REMNANTS.paths[key],width=pathGeometry(path).width;
 assert.ok(remnant,'source footway needs an explicit rendered replacement beneath the priority floor');
 assert.deepEqual(Object.keys(HILMER_REMNANTS.paths),[key]);
 for(const [layer,w] of [['surface',width],['edge',width+.5]]){
  const original=poly(ribbon(...path.points,w)),remaining=shape(remnant[layer]);
  assert.ok(area(clip.intersection(remaining,colon))<1e-7,'no path mesh above the shared walking floor');
  assert.ok(area(clip.xor(remaining,clip.difference(original,colon)))<1e-7,'unchanged exterior rendered path area');
 }
 const p={x:(path.points[0].x+path.points[1].x)/2,z:(path.points[0].z+path.points[1].z)/2};
 assert.ok(Math.abs(terrainHeight(p.x,p.z)+pathGeometry(path).height-hilmerColonnadeHeight(p.x,p.z)-.1)<1e-7,'regression covers former ten-centimetre surface mismatch');
 assert.deepEqual(HILMER_REMNANTS.greens,{});assert.deepEqual(HILMER_REMNANTS.plazas,{});
});

test('colonnade columns reach visible terrain across their entire sloping footprint',()=>{
 for(const col of g.columns)for(const p of col.points){
  const surface=terrainHeight(p.x,p.z)-.08;
  assert.ok(col.bottom<=surface,'column must not float above terrain outside the fitted paving');
  assert.ok(surface-col.bottom<.3,'foundation embed stays shallow');
 }
});

test('front beam connects exterior columns to the colonnade with usable headroom',()=>{
 const beam=poly(g.frontBeam);
 assert.ok(area(clip.intersection(beam,colon))>10,'beam joins the recessed soffit inside the source outline');
 for(const col of g.columns){
  assert.ok(area(clip.difference(poly(col),beam))<1e-7,'every support footprint bears into the header');
  assert.ok(col.top>=g.base+g.frontBeam.top-1e-8,'column reaches header top');
  assert.ok(col.top>g.base+g.frontBeam.bottom,'positive structural overlap');
 }
 for(const p of g.frontBeam.points)assert.ok(g.base+g.frontBeam.bottom-terrainHeight(p.x,p.z)-.22>2.3,'header clears adjacent walking surfaces');
});
