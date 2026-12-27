import test from 'node:test';
import assert from 'node:assert/strict';
import clipping from 'polygon-clipping';
import {CAMPUS} from '../dist/campus-enhancements.js';
import {TREE_INVENTORY} from '../dist/tree-inventory-data.js';
import {QUADRANGLE_ID,quadrangleGeometry} from '../dist/quadrangle-data.js';
import {quadrangleFoodcourtGeometry} from '../dist/quadrangle-foodcourt-data.js';
import {QUAD_COURT_TREE,QUAD_COURT_OUTLINE,QUAD_COURT_SEAT,QUAD_COURT_SEAT_FRAME,QUAD_COURT_TABLES,QUAD_COURT_PIT,quadCourtHeight} from '../dist/quadrangle-court-data.js';
import {QUAD_COURT_GREEN_REMNANTS,QUAD_COURT_GROUND,QUAD_COURT_PAVING,QUAD_COURT_SLATS} from '../dist/quadrangle-court-parts.js';
import {frameRectangle} from '../dist/geometry.js';
import {terrainHeight} from '../dist/terrain.js';
const poly=(points,holes=[])=>[points,...holes].map(r=>r.map(p=>[p.x,p.z]));
const ringArea=r=>Math.abs(r.reduce((s,p,i)=>{const q=r[(i+1)%r.length];return s+p[0]*q[1]-q[0]*p[1];},0))/2;
const area=m=>m.reduce((s,p)=>s+ringArea(p[0])-p.slice(1).reduce((s,h)=>s+ringArea(h),0),0);
const circle=(p,r)=>poly(Array.from({length:48},(_,i)=>({x:p.x+Math.cos(i*Math.PI/24)*r,z:p.z+Math.sin(i*Math.PI/24)*r})));
const furniture=[QUAD_COURT_SEAT,...QUAD_COURT_TABLES];
const b=CAMPUS.buildings.find(b=>b.id===QUADRANGLE_ID),g=quadrangleGeometry(b),food=quadrangleFoodcourtGeometry(b,g);
const covered=clipping.union(...food.terrace.map(p=>poly(p.points)),poly(food.landing.points),...food.stair.treads.map(p=>poly(p.points)));
const route=(p,extra=0)=>{const w=p.width/2+extra,parts=[];for(let i=1;i<p.points.length;i++){
 const a=p.points[i-1],b=p.points[i],len=Math.hypot(b.x-a.x,b.z-a.z),nx=-(b.z-a.z)/len*w,nz=(b.x-a.x)/len*w;
 parts.push(poly([{x:a.x+nx,z:a.z+nz},{x:a.x-nx,z:a.z-nz},{x:b.x-nx,z:b.z-nz},{x:b.x+nx,z:b.z+nz}]));
}return clipping.union(...parts,...p.points.map(p=>circle(p,w)));};
const nearPaths=CAMPUS.paths.filter(p=>['osm-way-45604615','osm-way-45604616','osm-way-45604675'].includes(p.id));
const ground=clipping.union(...QUAD_COURT_GROUND.map(p=>poly(p.points,p.holes)));

test('courtyard furniture leaves mapped routes, stairs, arrival and buildings clear',()=>{
 for(const f of furniture){const shape=poly(f.points);
  for(const p of nearPaths)assert.ok(area(clipping.intersection(shape,route(p,.4)))<1e-7,`player-width margin at ${p.id}`);
  for(const b of CAMPUS.buildings)assert.ok(area(clipping.intersection(shape,poly(b.points,b.holes)))<1e-7,`building ${b.id}`);
  assert.ok(area(clipping.intersection(shape,covered))<1e-7,'no occupied terrace or stair overlap');
  assert.ok(area(clipping.intersection(shape,circle(food.arrival,.75)))<1e-7,'arrival remains clear');
 }
 const bike={x:176.52,z:-42.921},envelope=frameRectangle({...g.frame,...bike},4.6,1.8);
 for(const f of furniture)assert.ok(area(clipping.intersection(poly(f.points),poly(envelope)))<1e-7,'bike rack and access envelope clear');
});

test('source tree remains in a genuine seat opening without moving or resizing the record',()=>{
 assert.deepEqual(QUAD_COURT_TREE,TREE_INVENTORY.find(t=>t.id==='unsw-tree-101164'));
 assert.ok(area(clipping.difference(circle(QUAD_COURT_TREE,.1),poly(QUAD_COURT_SEAT.holes[0])))<1e-7,'inventory trunk and collision margin fit opening');
 assert.ok(area(clipping.difference(poly(QUAD_COURT_SEAT.holes[0]),poly(QUAD_COURT_SEAT.points)))<1e-7,'opening enclosed by seat');
 assert.ok(area(clipping.intersection(poly(QUAD_COURT_SEAT.points,QUAD_COURT_SEAT.holes),circle(QUAD_COURT_TREE,.1)))<1e-7);
 assert.ok(area(clipping.intersection(ground,poly(QUAD_COURT_PIT)))>1,'tree pit lies in fitted court');
});

test('paving is confined to fitted exterior and never overlays mapped stairs or route surfaces',()=>{
 assert.ok(area(ground)>50&&area(ground)<600);
 assert.ok(area(clipping.difference(ground,poly(QUAD_COURT_OUTLINE)))<1e-7);
 for(const p of nearPaths)assert.ok(area(clipping.intersection(ground,route(p)))<1e-7,`paving clears ${p.id}`);
 assert.ok(area(clipping.intersection(ground,covered))<1e-7);
 for(const p of QUAD_COURT_PAVING)assert.ok(area(clipping.intersection(poly(p.points,p.holes),poly(QUAD_COURT_PIT)))<1e-7,'soil opening is not covered by paving');
 for(const f of furniture)assert.ok(area(clipping.difference(poly(f.points),ground))<1e-7,'furniture fits inside paved exterior');
});

test('level seat and picnic tables are above the terrain with grounded supports',()=>{
 for(const table of QUAD_COURT_TABLES){
  const lows=table.feet.map(p=>quadCourtHeight(p.x,p.z));
  assert.ok(table.base>=Math.max(...lows)-1e-9);
  assert.ok(table.base-Math.min(...lows)<.5,'local ground slope remains below half a metre');
  for(const p of table.points)assert.ok(quadCourtHeight(p.x,p.z)<table.base+.42,'ground does not pierce bench');
  assert.ok(table.surfaces[0].height-table.surfaces[1].height>.3,'table stays above bench');
 }
 for(const p of QUAD_COURT_SEAT.feet)assert.ok(QUAD_COURT_SEAT.top-.12>quadCourtHeight(p.x,p.z),'positive support height');
 for(const p of QUAD_COURT_OUTLINE)assert.ok(Math.abs(quadCourtHeight(p.x,p.z)-terrainHeight(p.x,p.z)-.22)<1e-8,'paving follows DEM rather than flattening');
});

test('seat slats retain the trunk aperture and are disjoint with visible joints',()=>{
 const seat=poly(QUAD_COURT_SEAT.points,QUAD_COURT_SEAT.holes),slats=QUAD_COURT_SLATS.map(p=>poly(p.points,p.holes));
 const union=clipping.union(...slats),sum=slats.reduce((s,p)=>s+area([p]),0);
 assert.ok(Math.abs(sum-area(union))<1e-7,'no overlapping slats');
 assert.ok(area(clipping.difference(union,seat))<1e-7,'slats stay on tray');
 assert.ok(area(union)>area([seat])*.85&&area(union)<area([seat])*.96,'narrow open joints');
});


test('seat supports contact the underside and the rendered green stops at paving',()=>{
 const seat=poly(QUAD_COURT_SEAT.points,QUAD_COURT_SEAT.holes);
 for(const p of QUAD_COURT_SEAT.feet){const foot=poly(frameRectangle({...QUAD_COURT_SEAT_FRAME,...p},.17,.2));assert.ok(area(clipping.difference(foot,seat))<1e-8,'entire support cap under seat');}
 const source=CAMPUS.greens.find(g=>g.id==='osm-way-45488504'),remnants=QUAD_COURT_GREEN_REMNANTS[source.id].map(p=>poly(p.points,p.holes));
 assert.ok(area(clipping.intersection(clipping.union(...remnants),ground))<1e-8,'no grass/paving double surface');
 const replaced=clipping.intersection(poly(source.points,source.holes),ground);
 assert.ok(Math.abs(area(clipping.union(...remnants,replaced))-area([poly(source.points,source.holes)]))<1e-7,'render-only cut preserves full original footprint evidence');
});
