import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import clipping from 'polygon-clipping';
import {CAMPUS} from '../dist/campus-enhancements.js';
import {CAMPUS as RAW} from '../dist/campus-data.js';
import {HTH_ID,HTH_VIEW,HTH_BRIDGE,HTH_PLAN,hthPoint} from '../dist/hth-data.js';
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
const runtime=make(THREE,terrainHeight,tubeFaces),world=new THREE.Group(),colliders=[];
buildHealthTranslationHub({THREE,...runtime,world,style:(c,o)=>new THREE.MeshStandardMaterial({color:c,...o}),addCollider:c=>colliders.push(c)});
const collision=new Function('const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));'+cut('function inPolygon','function extent')+'return {inPolygon,circleTouchesPolygon};')();
const blocked=p=>colliders.some(c=>{const y=terrainHeight(p.x,p.z)+.22;return y<c.top-.1&&y+1.65>c.bottom+.03&&(c.points?collision.circleTouchesPolygon(p.x,p.z,.34,c.points,c.holes):Math.hypot(p.x-c.x,p.z-c.z)<c.radius+.34);});

test('actual generated Three.js model is finite, bounded and has upward roof faces',()=>{
 let triangles=0,maximum=-Infinity,topFaces=0;
 for(const mesh of world.children){const p=mesh.geometry.getAttribute('position'),n=mesh.geometry.getAttribute('normal');
  assert.ok(Array.from(p.array).every(Number.isFinite));assert.ok(Array.from(n.array).every(Number.isFinite));triangles+=p.count/3;
  for(let i=0;i<p.count;i++)maximum=Math.max(maximum,p.getY(i));
  for(let i=0;i<p.count;i+=3)if([i,i+1,i+2].every(j=>Math.abs(p.getY(j)-HTH_PLAN.roofFFL)<.0001)){assert.ok(n.getY(i)>.99);topFaces++;}
 }
 assert.ok(topFaces>0);assert.ok(Math.abs(maximum-125.07)<.0001);assert.ok(triangles<60000,'bounded low-poly mesh');
 assert.ok(colliders.every(c=>Number.isFinite(c.top)&&Number.isFinite(c.bottom)&&c.top>c.bottom));
 for(const c of colliders.filter(c=>c.radius))for(let i=0;i<16;i++)assert.ok(c.bottom<terrainHeight(c.x+Math.cos(i*Math.PI/8)*c.radius,c.z+Math.sin(i*Math.PI/8)*c.radius)-.1,'column embedded on downhill side');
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
 for(let u=5;u<=17;u+=.25)assert.equal(blocked(hthPoint(u,3)),false,'open northern approach');
 assert.equal(blocked(HTH_VIEW),false,'search arrival is outside the building');
});
