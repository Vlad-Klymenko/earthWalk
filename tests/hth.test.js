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
const collision=new Function('const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));'+cut('function inPolygon','function extent')+'return {inPolygon,circleTouchesPolygon};')();
const walking=p=>walkingSurfaceHeight(terrainHeight(p.x,p.z),groundPatches,p.x,p.z,terrainHeight(p.x,p.z),collision.inPolygon);
const blocked=p=>colliders.some(c=>{const y=walking(p);return y<c.top-(c.stepHeight??.1)&&y+1.65>c.bottom+.03&&(c.points?collision.circleTouchesPolygon(p.x,p.z,.34,c.points,c.holes):Math.hypot(p.x-c.x,p.z-c.z)<c.radius+.34);});

test('actual generated Three.js model is finite, bounded and has upward roof faces',()=>{
 let triangles=0,maximum=-Infinity,topFaces=0;
 for(const mesh of world.children){const p=mesh.geometry.getAttribute('position'),n=mesh.geometry.getAttribute('normal');
  assert.ok(Array.from(p.array).every(Number.isFinite));assert.ok(Array.from(n.array).every(Number.isFinite));triangles+=p.count/3;
  for(let i=0;i<p.count;i++)maximum=Math.max(maximum,p.getY(i));
  for(let i=0;i<p.count;i+=3)if([i,i+1,i+2].every(j=>Math.abs(p.getY(j)-HTH_PLAN.roofFFL)<.0001)){assert.ok(n.getY(i)>.99);topFaces++;}
 }
 assert.ok(topFaces>0);assert.ok(Math.abs(maximum-125.07)<.0001);assert.ok(triangles<60000,'bounded low-poly mesh');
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
   if(Math.abs(pa.v-pb.v)<.6&&Math.max(pa.v,pb.v)<11){assert.equal(t.count,role==='podium'?4:5);treatments.push(role);}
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
