import {HTH_SIGNS} from '../dist/hth-signs.js';
import {HTH_LOWER_TERRACES,HTH_LOWER_VIEW} from '../dist/hth-lower-terraces.js';
import {HTH_PLAZA,HTH_PLAZA_VIEW} from '../dist/hth-plaza-data.js';
import {pathGeometry} from '../dist/path-materials.js';
import {HTH_APPROACH} from '../dist/hth-approach-data.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import clipping from 'polygon-clipping';
import {CAMPUS} from '../dist/campus-enhancements.js';
import {CAMPUS as RAW} from '../dist/campus-data.js';
import {HTH_ID,HTH_VIEW,HTH_BRIDGE,HTH_PLAN,hthPoint,hthLocal,hthFacadeStyle} from '../dist/hth-data.js';
import {HTH_ENTRY,HTH_ENTRY_STEPS,HTH_ENTRY_VIEW} from '../dist/hth-entry-data.js';
import {walkingSurfaceHeight} from '../dist/walking-surfaces.js';
import {HTH_PARTS} from '../dist/hth-parts.js';
import {buildHealthTranslationHub} from '../dist/hth-model.js';
import {buildingBase,terrainHeight,TERRAIN_GRID} from '../dist/terrain.js';
import {tubeFaces} from '../dist/structure-data.js';
const b=CAMPUS.buildings.find(b=>b.id===HTH_ID),raw=RAW.buildings.find(b=>b.id===HTH_ID);
const poly=p=>[p.points,...(p.holes||[])].map(r=>r.map(p=>[p.x,p.z]));
const area=m=>m.reduce((s,p)=>s+p.reduce((n,r,i)=>n+(i?-1:1)*Math.abs(r.reduce((a,p,i)=>{const q=r[(i+1)%r.length];return a+p[0]*q[1]-q[0]*p[1];},0))/2,0),0);
const union=parts=>clipping.union(...parts.map(poly));

test('C29 preserves original geometry and distinguishes planned RL from model height',()=>{
 assert.deepEqual(b.points,raw.points);assert.deepEqual(b.holes,raw.holes);assert.deepEqual(b.tags,raw.tags);assert.equal(b.levels,null);
 assert.equal(b.previousEstimate,9.6);assert.equal(b.campusRef,'C29');assert.equal(b.campus,true);
 assert.ok(Math.abs(b.height+buildingBase(b.points)-125.07)<1e-9);
 assert.ok(Math.abs(HTH_PLAN.topRL-HTH_PLAN.groundRL-68.83)<1e-9);
 assert.match(b.heightNote,/Mod4/);assert.match(b.heightNote,/not an as-built survey/);assert.match(b.heightNote,/model span differs/);
});

test('podiums exactly partition source envelope and both roofs exclude their tower',()=>{
 const main=union(HTH_PARTS.main),wing=union(HTH_PARTS.wing),tower=union(HTH_PARTS.tower);
 assert.ok(area(clipping.xor(clipping.union(main,wing),poly(raw)))<1e-6);
 assert.ok(area(clipping.intersection(main,wing))<1e-6);
 for(const key of ['tower','lowerTower','ground'])assert.ok(area(clipping.difference(union(HTH_PARTS[key]),poly(raw)))<1e-6,key+' inside source');
 assert.ok(area(clipping.xor(clipping.union(union(HTH_PARTS.terrace),clipping.intersection(main,tower)),main))<1e-6);
 assert.ok(area(clipping.xor(clipping.union(union(HTH_PARTS.wingRoof),clipping.intersection(wing,tower)),wing))<1e-6);
 assert.ok(area(clipping.intersection(union(HTH_PARTS.terrace),tower))<1e-6);
});

test('new playable extent stays on real DEM and destination faces the tower',()=>{
 assert.ok(CAMPUS.bounds.maxX<TERRAIN_GRID.x0+(TERRAIN_GRID.cols-1)*TERRAIN_GRID.dx);
 assert.ok(CAMPUS.bounds.maxX>Math.max(...b.points.map(p=>p.x))+20);
 const target=hthPoint(15,35),dx=target.x-HTH_VIEW.x,dz=target.z-HTH_VIEW.z;
 assert.ok((Math.sin(HTH_VIEW.heading)*dx-Math.cos(HTH_VIEW.heading)*dz)/Math.hypot(dx,dz)>.9999);
 assert.ok(HTH_VIEW.x<CAMPUS.bounds.maxX-2);
});

const source=fs.readFileSync(new URL('../dist/game.js',import.meta.url),'utf8');
const cut=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
const make=new Function('THREE','terrainHeight','tubeFaces',cut('class Batch {','function ribbon(')+cut('  function wallPanel(','  function ceramicScreen(')+'return {Batch,polygon,wallPanel,batchPipe,batchBeam};');
const runtime=make(THREE,terrainHeight,tubeFaces),world=new THREE.Group(),colliders=[],groundPatches=[];
buildHealthTranslationHub({THREE,...runtime,world,groundPatches,style:(c,o)=>new THREE.MeshStandardMaterial({color:c,...o}),addCollider:c=>colliders.push(c)});
const collision=new Function('const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));'+cut('function inPolygon','function extent')+'return {inPolygon,circleTouchesPolygon,nearestOnSegment};')();
const routeSegments=CAMPUS.paths.flatMap(path=>path.points.slice(1).map((b,i)=>({a:path.points[i],b,...pathGeometry(path)}))).filter(s=>Math.max(s.a.x,s.b.x)>690&&Math.min(s.a.x,s.b.x)<835&&Math.max(s.a.z,s.b.z)>-170&&Math.min(s.a.z,s.b.z)<20);
const walking=p=>{
 let offset=0;
 for(const s of routeSegments){const q=collision.nearestOnSegment(p.x,p.z,s.a,s.b);if(Math.hypot(p.x-q.x,p.z-q.z)<=s.width/2)offset=Math.max(offset,s.height);}
 return walkingSurfaceHeight(terrainHeight(p.x,p.z)+offset,groundPatches,p.x,p.z,terrainHeight(p.x,p.z),collision.inPolygon);
};
const colliderTop=new Function('terrainHeight',cut('  function colliderTop(','  function colliderBottom(')+'return colliderTop;')(terrainHeight);
const blocked=(p,y=walking(p))=>colliders.some(c=>{return y<colliderTop(c,p.x,p.z)-(c.stepHeight??.1)&&y+1.65>c.bottom+.03&&(c.points?collision.circleTouchesPolygon(p.x,p.z,.34,c.points,c.holes):Math.hypot(p.x-c.x,p.z-c.z)<c.radius+.34);});

test('actual generated Three.js model is finite, bounded and has upward roof faces',()=>{
 let triangles=0,maximum=-Infinity,topFaces=0;
 for(const mesh of world.children){const p=mesh.geometry.getAttribute('position'),n=mesh.geometry.getAttribute('normal');
  assert.ok(Array.from(p.array).every(Number.isFinite));assert.ok(Array.from(n.array).every(Number.isFinite));triangles+=p.count/3;
  for(let i=0;i<p.count;i++)maximum=Math.max(maximum,p.getY(i));
  for(let i=0;i<p.count;i+=3)if([i,i+1,i+2].every(j=>Math.abs(p.getY(j)-HTH_PLAN.roofFFL)<.0001)){assert.ok(n.getY(i)>.99);topFaces++;}
 }
 assert.ok(topFaces>0);assert.ok(Math.abs(maximum-125.07)<.0001);assert.ok(triangles<75000,'building plus landscaped plaza stay within a bounded low-poly mesh');
 assert.ok(colliders.every(c=>Number.isFinite(c.top)&&Number.isFinite(c.bottom)&&c.top>c.bottom));
 for(const c of colliders.filter(c=>c.radius&&c.top===64.8))for(let i=0;i<16;i++)assert.ok(c.bottom<terrainHeight(c.x+Math.cos(i*Math.PI/8)*c.radius,c.z+Math.sin(i*Math.PI/8)*c.radius)-.1,'column embedded on downhill side');
 console.log('HTH actual meshes:',world.children.length,'triangles:',triangles,'colliders:',colliders.length);
});

test('bridge clears Botany Street and both north columns leave the approach open',()=>{
 const br=HTH_BRIDGE;let sampled=0;
 for(let i=0;i<=100;i++){
  const t=i/100,p={x:br.a.x+(br.b.x-br.a.x)*t,z:br.a.z+(br.b.z-br.a.z)*t};
  assert.ok(br.soffit-terrainHeight(p.x,p.z)>7,'road under bridge has real terrain clearance');
  if(p.x>719&&p.x<738){assert.equal(blocked(p),false);sampled++;}
 }
 assert.ok(sampled>40);
 for(let u=5;u<=17;u+=.25)assert.equal(blocked(hthPoint(u,4)),false,'open northern approach');
 assert.equal(blocked(HTH_VIEW),false,'search arrival is outside the building');
});

test('north facade uses the observed broad hood counts and the mapped atrium stays plain below Level4',()=>{
 const treatments=[];
 for(const [role,parts] of [['podium',HTH_PARTS.main],['tower',HTH_PARTS.tower]])for(const p of parts){
  const r=p.points;for(let i=0;i<r.length;i++){
   const a=r[i],b=r[(i+1)%r.length],t=hthFacadeStyle(a,b,role),pa=hthLocal(a),pb=hthLocal(b);
   if(Math.abs(pa.v-pb.v)<.6&&Math.max(pa.v,pb.v)<11){assert.equal(t.count,3);treatments.push(role);}
   if(t.atrium){assert.ok((pa.u+pb.u)/2>-2&&(pa.u+pb.u)/2<2.5);treatments.push('atrium');}
  }
 }
 assert.deepEqual(treatments.sort(),['atrium','atrium','atrium','podium','tower']);
 const p=world.children[0].geometry.getAttribute('position');let opaqueAtriumFaces=0;
 for(let i=0;i<p.count;i+=3){
  const v=[0,1,2].map(j=>({x:p.getX(i+j),y:p.getY(i+j),z:p.getZ(i+j)}));
  const centre=hthLocal({x:v.reduce((s,p)=>s+p.x,0)/3,z:v.reduce((s,p)=>s+p.z,0)/3});
  if(centre.u>-.3&&centre.u<2.5&&centre.v>42&&centre.v<54&&v.every(p=>p.y>65.25&&p.y<74.19))opaqueAtriumFaces++;
 }
 assert.equal(opaqueAtriumFaces,0,'no repeated opaque hood panels across atrium');
});

test('tapered corner treads share edges without overlaps and reach the planned terrace',()=>{
 const all=[...HTH_ENTRY_STEPS,{points:HTH_ENTRY.terrace}],total=all.reduce((s,p)=>s+area([poly(p)]),0);
 assert.ok(Math.abs(total-area(union(all)))<1e-6,'no overlapping tread or terrace areas');
 assert.equal(HTH_ENTRY_STEPS.length,8);assert.ok(Math.abs(HTH_ENTRY_STEPS.at(-1).height-HTH_PLAN.groundRL)<1e-8);
 for(let i=1;i<HTH_ENTRY_STEPS.length;i++)assert.ok(Math.abs(HTH_ENTRY_STEPS[i].height-HTH_ENTRY_STEPS[i-1].height-.17)<1e-8);
 for(const u of [6,8,13]){let last;
  for(let v=-2;v<=8;v+=.025){const p=hthPoint(u,v),y=walking(p);assert.equal(blocked(p),false,`north stair clear at ${u},${v}`);if(last!==undefined)assert.ok(Math.abs(y-last)<.241,'walkable rise without hidden tall collision');last=y;}
  assert.ok(Math.abs(last-HTH_ENTRY.floor)<1e-8);
 }
 assert.equal(blocked(HTH_ENTRY_VIEW),false,'new destination on terrace is clear');
 assert.equal(walking(HTH_ENTRY_VIEW),HTH_ENTRY_VIEW.walkFloor);
 for(const v of [.2,1,1.8])assert.equal(blocked(hthPoint(11,v)),true,'sloping rail blocks passage between posts');
});


test('approach ramps have continuous shared levels, upward tops and clear paths through the raised landing',()=>{
 const A=HTH_APPROACH;
 assert.equal(A.north.high,A.bend.height);assert.equal(A.east.low,A.bend.height);assert.equal(A.east.high,A.landing.height);
 for(const r of [A.north,A.east])assert.ok(Math.abs(r.length/(r.high-r.low)-22)<1e-8);
 assert.notEqual(A.bend.height,55.67,'fitted bend is not silently assigned the superseded Mod2 RL');
 for(const part of [A.north,A.bend,A.east,A.landing]){
  assert.ok(area(clipping.intersection(poly(part),union(HTH_PARTS.ground)))<1e-6,'outside occupied lobby');
  assert.ok(area(clipping.intersection(poly(part),union(HTH_ENTRY_STEPS)))<1e-6,'no covering the existing corner stairs');
 }
 // Simulate collision against the PREVIOUS frame height, as movePlayer does.
 const routes=[
  [hthPoint(-8,-4),hthPoint(0,-4),{x:(A.toe.points[0].x+A.toe.points[1].x)/2,z:(A.toe.points[0].z+A.toe.points[1].z)/2},A.north.from,A.north.to,A.east.from,A.east.to,hthPoint(31.4,14.5),hthPoint(28,14.5),hthPoint(23,8),hthPoint(18,8),HTH_ENTRY_VIEW],
  [hthPoint(13,-4),hthPoint(13,8)]
 ];
 for(const route of routes)for(const path of [route,[...route].reverse()]){
  let previous=walking(path[0]);
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i],length=Math.hypot(b.x-a.x,b.z-a.z),steps=Math.ceil(length/.025);
   for(let j=0;j<=steps;j++){
    const t=j/steps,p={x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t},height=walking(p);
    assert.equal(blocked(p,previous),false,'continuous route at '+JSON.stringify(hthLocal(p)));
    assert.ok(Math.abs(height-previous)<.241,'no hidden vertical jump');previous=height;
   }
  }
 }
 const p=world.children[3].geometry.getAttribute('position'),n=world.children[3].geometry.getAttribute('normal');let rampTopFaces=0;
 for(let i=0;i<p.count;i+=3){
  const x=(p.getX(i)+p.getX(i+1)+p.getX(i+2))/3,z=(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2))/3;
  const r=[A.north,A.east].find(r=>collision.inPolygon(x,z,r.points));
  if(r&&[0,1,2].every(j=>Math.abs(p.getY(i+j)-r.heightAt(p.getX(i+j),p.getZ(i+j)))<.0001)){
   assert.ok(n.getY(i)>.99,'ramp top faces sky');rampTopFaces++;
  }
 }
 assert.equal(rampTopFaces,4,'both real rendered ramp tops were inspected');
 const side=hthPoint(32.6,16);assert.equal(blocked(side,terrainHeight(side.x,side.z)),true,'raised landing is solid from low outside ground');
});


test('fitted toe is flush at both joins and corten beds stay outside walking surfaces',()=>{
 const A=HTH_APPROACH;
 for(let i=0;i<=20;i++){
  const t=i/20;
  for(const [a,b,isTop] of [[A.toe.points[0],A.toe.points[1],false],[A.toe.points[3],A.toe.points[2],true]]){
   const p={x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t},y=A.toe.heightAt(p.x,p.z);
   assert.ok(Math.abs(y-(isTop?A.north.low:terrainHeight(p.x,p.z)+.06))<.006,'toe aligns with ramp or terrain apron');
  }
 }
 for(const garden of A.gardens)for(const part of [A.toe,A.north,A.bend,A.east,A.landing,{points:HTH_ENTRY.terrace},...HTH_ENTRY_STEPS])
  assert.ok(area(clipping.intersection(poly(garden),poly(part)))<1e-6,'planting does not occupy a walking route');
 for(const r of [A.east])for(const t of [.2,.5,.8]){
  const a=r.points[1],b=r.points[2],p={x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t};
  assert.equal(blocked(p,r.heightAt(p.x,p.z)),true,'outer handrail blocks walking through the high edge');
 }
 const geometry=world.children[3].geometry,positions=geometry.getAttribute('position');let checked=0;
 for(let i=0;i<positions.count;i+=3){
  const x=[0,1,2].reduce((s,j)=>s+positions.getX(i+j),0)/3,z=[0,1,2].reduce((s,j)=>s+positions.getZ(i+j),0)/3;
  if(collision.inPolygon(x,z,A.toe.points)&&[0,1,2].every(j=>Math.abs(positions.getY(i+j)-A.toe.heightAt(positions.getX(i+j),positions.getZ(i+j)))<.0001)){
   const y=[0,1,2].reduce((s,j)=>s+positions.getY(i+j),0)/3;
   assert.ok(Math.abs(y-A.toe.heightAt(x,z))<.0001,'rendered triangle and walking interpolation agree');checked++;
  }
 }
 assert.equal(checked,2);
});


test('western apron blends into the existing footpath height rather than adding a curb',()=>{
 const a=hthPoint(-8,-4),b=hthPoint(5,-4);let last=walking(a);
 for(let i=1;i<=650;i++){
  const t=i/650,p={x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t},y=walking(p);
  assert.ok(Math.abs(y-last)<.005,'continuous footway/apron grade');last=y;
 }
 const p=hthPoint(-7.5,0);assert.ok(Math.abs(HTH_APPROACH.apronHeightAt(p.x,p.z)-terrainHeight(p.x,p.z)-.22)<1e-8);
});

test('eastern plaza fits the site, excludes the occupied shell and meets the entrance landing',()=>{
 const A=HTH_PLAZA;
 assert.ok(area(clipping.intersection(poly(A),union(HTH_PARTS.ground)))<1e-6,'no paving through occupied ground rooms');
 assert.ok(area(clipping.xor(union(A.parts.map(points=>({points}))),poly(A)))<1e-6,'grade parts exactly partition the court');
 for(const p of [...A.points,...A.lawn.points,...A.beds.flatMap(b=>b.points)]){
  assert.ok(hthLocal(p).u<=63.00001,'bounded within historical eastern site edge fit');
  assert.ok(p.x<CAMPUS.bounds.maxX&&p.x<TERRAIN_GRID.x0+(TERRAIN_GRID.cols-1)*TERRAIN_GRID.dx);
 }
 for(const [u,v] of [[30,16.36],[25,16.89]]){const p=hthPoint(u,v);assert.equal(A.heightAt(p.x,p.z),HTH_ENTRY.floor);}
 const a=hthPoint(48,45),b=hthPoint(58,45);assert.ok(Math.abs((A.heightAt(b.x,b.z)-A.heightAt(a.x,a.z))/.25-1)<1e-9,'east rising / west draining 1:40 fitted plane');
 assert.equal(A.lawn.height,56.8);assert.equal(A.steps.at(-1).height,A.lawn.height);
 for(const bed of A.beds){assert.ok(area(clipping.difference(poly(bed),poly(A)))<1e-6);assert.ok(area(clipping.intersection(poly(bed),poly(A.lawn)))<1e-6);}
});

test('walk from north entrance through the court and up the lawn stair in both directions',()=>{
 const routes=[
  [[28,14.5],[30,16.5],[35,20],[40,28],[44,35],[46,43],[45,60],[48,70],[55,72]],
  [[40,23],[44,23],[46,23],[50,23]],
  [[46,43],[58,43],[58,47]]
 ];
 for(const coords of routes)for(const route of [coords,[...coords].reverse()]){
  let previous=walking(hthPoint(...route[0]));
  for(let i=1;i<route.length;i++){
   const a=hthPoint(...route[i-1]),b=hthPoint(...route[i]),n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.02);
   for(let j=0;j<=n;j++){
    const p={x:a.x+(b.x-a.x)*j/n,z:a.z+(b.z-a.z)*j/n},height=walking(p);
    assert.equal(blocked(p,previous),false,'clear route '+JSON.stringify(hthLocal(p)));
    assert.ok(Math.abs(height-previous)<.241,'walkable step / slope');previous=height;
   }
  }
 }
 assert.equal(blocked(HTH_PLAZA_VIEW),false);assert.equal(walking(HTH_PLAZA_VIEW),HTH_PLAZA_VIEW.walkFloor);
 assert.ok(CAMPUS.landmarks.some(p=>p.id===HTH_PLAZA_VIEW.id));
 for(const [u,v] of [[50,17],[39,51],[43.9,21.05],[45,18]])assert.equal(blocked(hthPoint(u,v)),true,'tree, bed, rail and bench are solid');
});

test('rendered plaza tops follow their walking planes and cover the eastern court without inversion',()=>{
 const A=HTH_PLAZA,p=world.children[6].geometry.getAttribute('position'),n=world.children[6].geometry.getAttribute('normal');let checked=0;
 for(let i=0;i<p.count;i+=3){
  const vs=[0,1,2].map(j=>({x:p.getX(i+j),y:p.getY(i+j),z:p.getZ(i+j)}));
  const x=vs.reduce((s,p)=>s+p.x,0)/3,z=vs.reduce((s,p)=>s+p.z,0)/3;
  if(!collision.inPolygon(x,z,A.points))continue;
  if(vs.every(v=>Math.abs(v.y-A.heightAt(v.x,v.z))<.005)){
   assert.ok(n.getY(i)>.99,'paving faces upward');
   assert.ok(Math.abs(vs.reduce((s,p)=>s+p.y,0)/3-A.heightAt(x,z))<.005,'no triangle spans an unsplit grade break');checked++;
  }
 }
 assert.ok(checked>1000,'inspect actual clipped paving mesh, not only source coordinates');
 for(const p of A.points)assert.equal(blocked(p,terrainHeight(p.x,p.z)),true,'raised court has solid retaining sides');
});

test('lower terraces replace the high northern paving without overlapping other walking levels',()=>{
 const L=HTH_LOWER_TERRACES;
 for(const part of [{points:L.lawn.points},...L.upper.triangles,L.lowerLanding,...L.steps,...L.bank]){
  assert.ok(area(clipping.intersection(poly(part),poly(HTH_PLAZA)))<1e-6,'no hidden high plaza above the lower terraces');
  assert.ok(area(clipping.intersection(poly(part),union(HTH_PARTS.ground)))<1e-6,'no occupied building overlap');
 }
 const upper=union(L.upper.triangles),sum=L.upper.triangles.reduce((s,t)=>s+area([poly(t)]),0);
 assert.ok(Math.abs(sum-area(upper))<1e-6,'upper transition triangles partition without overlap');
 assert.ok(area(clipping.xor(upper,poly(L.upper)))<1e-6);
 for(const step of L.steps)assert.ok(area(clipping.intersection(poly(step),upper))<1e-6);
 assert.ok(area(clipping.intersection(poly(L.lawn),upper))<1e-6);
 assert.equal(L.lawn.height,55.3);assert.equal(L.steps.at(-1).height,56.24);
 for(const t of L.bank)for(let i=0;i<3;i++)if(t.heights[i]<55)assert.ok(Math.abs(t.heights[i]-terrainHeight(t.points[i].x,t.points[i].z)-.06)<1e-8);
});

test('lower lawn is walkable from the main plaza via the eastern stair and from the fitted planted slope',()=>{
 const routes=[[[37,12],[40,10],[46,10],[55,10],[61,10],[61,4],[54,2]],[[53,-7],[53,-3],[53,2]]];
 for(const points of routes)for(const path of [points,[...points].reverse()]){
  let previous=walking(hthPoint(...path[0]));
  for(let i=1;i<path.length;i++){
   const a=hthPoint(...path[i-1]),b=hthPoint(...path[i]),n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.02);
   for(let j=0;j<=n;j++){
    const p={x:a.x+(b.x-a.x)*j/n,z:a.z+(b.z-a.z)*j/n},height=walking(p);
    assert.equal(blocked(p,previous),false,'clear lower route '+JSON.stringify(hthLocal(p)));
    assert.ok(Math.abs(height-previous)<.241,'no hidden slab jump '+JSON.stringify({at:hthLocal(p),height,previous}));previous=height;
   }
  }
 }
 assert.equal(walking(HTH_LOWER_VIEW),HTH_LOWER_VIEW.walkFloor);assert.equal(blocked(HTH_LOWER_VIEW),false);
 assert.ok(CAMPUS.landmarks.some(p=>p.id===HTH_LOWER_VIEW.id));
 for(const [u,v] of [[59.08,7],[62.92,7],[52,7],[49,7]])assert.equal(blocked(hthPoint(u,v)),true,'rails, planted separator and tree block passage');
});

test('lower transition surfaces use the actual rendered triangle planes and finite upward normals',()=>{
 const L=HTH_LOWER_TERRACES,p=world.children[6].geometry.getAttribute('position'),n=world.children[6].geometry.getAttribute('normal');
 for(const part of [...L.upper.triangles,...L.bank]){
  const x=part.points.reduce((s,p)=>s+p.x,0)/3,z=part.points.reduce((s,p)=>s+p.z,0)/3;let found=false;
  for(let i=0;i<p.count;i+=3){
   const vs=[0,1,2].map(j=>({x:p.getX(i+j),y:p.getY(i+j),z:p.getZ(i+j)}));
   if(Math.abs(vs.reduce((s,p)=>s+p.x,0)/3-x)>.001||Math.abs(vs.reduce((s,p)=>s+p.z,0)/3-z)>.001)continue;
   if(vs.every(v=>Math.abs(v.y-part.heightAt(v.x,v.z))<.0001)){
    assert.ok(n.getY(i)>.8,'upward transition top');assert.ok(Math.abs(vs.reduce((s,p)=>s+p.y,0)/3-part.heightAt(x,z))<.0001);found=true;break;
   }
  }
  assert.ok(found,'real transition top found');
 }
});

// Sample the built geometry, not just the chosen station arrays. Three clear
// openings must survive on alternate north floors and shift visibly.
test('north hood geometry has three broad apertures that alternate between floors',()=>{
 const pale=world.children[0],ray=new THREE.Raycaster(),frameA=hthPoint(0,0),frameB=hthPoint(0,1),direction=new THREE.Vector3(frameB.x-frameA.x,0,frameB.z-frameA.z);
 pale.updateMatrixWorld(true);
 const apertures=y=>{
  const groups=[];let start=null;
  for(let u=.1;u<=23.3;u+=.05){
   const p=hthPoint(u,-3);ray.set(new THREE.Vector3(p.x,y,p.z),direction);
   const open=!ray.intersectObject(pale).some(hit=>hit.distance<4);
   if(open&&start===null)start=u;
   if(!open&&start!==null){if(u-start>.8)groups.push([start,u]);start=null;}
  }
  if(start!==null&&23.3-start>.8)groups.push([start,23.3]);return groups;
 };
 const first=apertures(67.45),second=apertures(71.95);
 assert.equal(first.length,3,JSON.stringify(first));assert.equal(second.length,3,JSON.stringify(second));
 assert.ok(Math.abs(first[1][0]-second[1][0])>2,'internal hood moves between floors');
});

test('north UNSW lettering faces outwards and remains clear of opaque hood geometry',()=>{
 const metal=world.children[2],p=metal.geometry.attributes.position,n=metal.geometry.attributes.normal,pale=world.children[0],f=hthPoint(0,1),o=hthPoint(0,0),out=new THREE.Vector3(o.x-f.x,0,o.z-f.z),ray=new THREE.Raycaster();let count=0;
 pale.updateMatrixWorld(true);
 for(let i=0;i<p.count;i+=3){
  const vs=[0,1,2].map(j=>new THREE.Vector3().fromBufferAttribute(p,i+j));
  if(!vs.every(q=>q.y>121&&q.y<123.5&&Math.abs(hthLocal({x:q.x,z:q.z}).v-9.9)<.002))continue;
  count++;assert.ok(new THREE.Vector3().fromBufferAttribute(n,i).dot(out)>.99,'letter faces High Street');
  const centre=vs.reduce((a,q)=>a.add(q),new THREE.Vector3()).multiplyScalar(1/3);ray.set(centre,out);
  assert.equal(ray.intersectObject(pale).some(hit=>hit.distance<2),false,'letter remains in visible glass opening');
 }
 assert.ok(count>50,'actual outline triangles generated');
});

// Test the exposed roof detail independently of the source layout arrays.
test('upper terrace furniture and planting stay on the roof while its guard remains transparent',()=>{
 const terrace=union(HTH_PARTS.terrace),roof=world.getObjectByName('HTH L8 terrace details'),clear=world.getObjectByName('HTH L8 clear balustrade');
 assert.ok(roof&&clear);assert.equal(clear.material.transparent,true);assert.ok(clear.material.opacity<=.3);assert.equal(clear.material.depthWrite,false);assert.equal(clear.castShadow,false);
 const positions=roof.geometry.attributes.position;
 for(let i=0;i<positions.count;i++){
  const p={x:positions.getX(i),z:positions.getZ(i)},y=positions.getY(i);
  assert.ok(y>=92.87&&y<93.86,'small details remain on L8, allowing the base shoe to embed20mm');
  assert.ok(HTH_PARTS.terrace.some(part=>collision.circleTouchesPolygon(p.x,p.z,.12,part.points,part.holes)),'detail stays within roof or thin edge hardware allowance');
 }
 const ray=new THREE.Raycaster(),a=hthPoint(10,-2),b=hthPoint(10,-1),direction=new THREE.Vector3(b.x-a.x,0,b.z-a.z);
 world.updateMatrixWorld(true);ray.set(new THREE.Vector3(a.x,93.65,a.z),direction);
 assert.ok(ray.intersectObject(clear).some(h=>h.distance<3),'actual clear pane covers north edge');
 const opaque=world.children.filter(m=>!m.material.transparent);
 assert.equal(ray.intersectObjects(opaque).some(h=>h.distance<8),false,'no old opaque perimeter behind glass');
});

test('angled east geometry has six broad staggered openings and a glazed northeast corner',()=>{
 const r=HTH_PARTS.main[0].points,i=r.findIndex((a,i)=>hthFacadeStyle(a,r[(i+1)%r.length],'podium').eastFace),a=r[i],b=r[(i+1)%r.length],length=Math.hypot(b.x-a.x,b.z-a.z),dx=(b.x-a.x)/length,dz=(b.z-a.z)/length,ray=new THREE.Raycaster(),pale=world.children[0];
 const gaps=y=>{
  let start=null;const groups=[];
  for(let t=.08;t<length-.08;t+=.08){
   ray.set(new THREE.Vector3(a.x+dx*t+dz*2,y,a.z+dz*t-dx*2),new THREE.Vector3(-dz,0,dx));
   const open=!ray.intersectObject(pale).some(h=>h.distance<2.3);
   if(open&&start===null)start=t;
   if(!open&&start!==null){if(t-start>.5)groups.push([start,t]);start=null;}
  }
  if(start!==null)groups.push([start,length-.08]);return groups;
 };
 const first=gaps(67.45),second=gaps(71.95);
 assert.equal(first.length,6,JSON.stringify(first));assert.equal(second.length,6,JSON.stringify(second));
 assert.ok(first[0][0]<.4&&second[0][0]<.4,'northeast opening reaches glazed corner');
 assert.ok(second[0][1]-first[0][1]>2,'larger corner aperture on alternate row');
});

test('eastern two-line lettering faces outward and clears the corrected L7 hood',()=>{
 const sign=HTH_SIGNS[1],out=new THREE.Vector3(-sign.right.z,0,sign.right.x),p=world.children[2].geometry.attributes.position,n=world.children[2].geometry.attributes.normal,ray=new THREE.Raycaster();let letters=0;
 for(let i=0;i<p.count;i+=3){
  const vs=[0,1,2].map(j=>new THREE.Vector3().fromBufferAttribute(p,i+j));
  if(!vs.every(q=>q.y>90.3&&q.y<92&&Math.abs((q.x-sign.x)*out.x+(q.z-sign.z)*out.z)<.002))continue;
  letters++;assert.ok(new THREE.Vector3().fromBufferAttribute(n,i).dot(out)>.99);
  assert.ok(vs[1].clone().sub(vs[0]).cross(vs[2].clone().sub(vs[0])).dot(out)>0,'real glyph winding remains outward');
  const centre=vs.reduce((s,q)=>s.add(q),new THREE.Vector3()).multiplyScalar(1/3);ray.set(centre,out);
  assert.equal(ray.intersectObject(world.children[0]).some(h=>h.distance<2),false,'letter hidden by hood');
 }
 assert.ok(letters>150,'actual glyph outlines, not a backing plate');
});
