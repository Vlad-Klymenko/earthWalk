import test from 'node:test';
import assert from 'node:assert/strict';
import clipping from 'polygon-clipping';
import { CAMPUS } from '../dist/campus-enhancements.js';
import { CAMPUS as SOURCE } from '../dist/campus-data.js';
import { QUADRANGLE_ID, quadrangleGeometry } from '../dist/quadrangle-data.js';
import { QUADRANGLE_PARTS, QUADRANGLE_FOODCOURT_DECK } from '../dist/quadrangle-parts.js';
import { quadrangleFoodcourtGeometry } from '../dist/quadrangle-foodcourt-data.js';
import { websterTheatresGeometry } from '../dist/modernism-data.js';
import { frameRectangle } from '../dist/geometry.js';
import { terrainHeight } from '../dist/terrain.js';

const building=CAMPUS.buildings.find(b=>b.id===QUADRANGLE_ID),raw=SOURCE.buildings.find(b=>b.id===QUADRANGLE_ID);
const g=quadrangleGeometry(building),food=quadrangleFoodcourtGeometry(building,g);
const poly=(points,holes=[])=>[points,...holes].map(r=>r.map(p=>[p.x,p.z]));
const ringArea=r=>Math.abs(r.reduce((s,p,i)=>{const q=r[(i+1)%r.length];return s+p[0]*q[1]-q[0]*p[1];},0))/2;
const area=m=>m.reduce((s,p)=>s+ringArea(p[0])-p.slice(1).reduce((s,h)=>s+ringArea(h),0),0);
const near=(a,b,message,tolerance=1e-8)=>assert.ok(Math.abs(a-b)<tolerance,`${message}: ${a} versus ${b}`);
const circle=(p,r=.35)=>poly(Array.from({length:48},(_,i)=>({x:p.x+Math.cos(i*Math.PI/24)*r,z:p.z+Math.sin(i*Math.PI/24)*r})));
const covered=clipping.union(...food.terrace.map(p=>poly(p.points)),poly(food.landing.points));
const theatre=SOURCE.buildings.find(b=>b.id==='osm-way-45488789'),theatreGeometry=websterTheatresGeometry(theatre);
const canopy=poly(frameRectangle(theatreGeometry.frame,theatreGeometry.canopy.depth,theatreGeometry.canopy.length,theatreGeometry.west-theatreGeometry.canopy.depth/2,(theatreGeometry.canopy.start+theatreGeometry.canopy.end)/2));
const contains=(p,ring)=>{
  let inside=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const a=ring[i],b=ring[j];
    if((a.z>p.z)!==(b.z>p.z)&&p.x<(b.x-a.x)*(p.z-a.z)/(b.z-a.z)+a.x)inside=!inside;
  }
  return inside;
};
const pathPolygon=path=>{
  const pieces=[];
  for(let i=0;i<path.points.length-1;i++){
    const a=path.points[i],b=path.points[i+1],length=Math.hypot(b.x-a.x,b.z-a.z),nx=(b.z-a.z)/length*path.width/2,nz=-(b.x-a.x)/length*path.width/2;
    pieces.push(poly([{x:a.x+nx,z:a.z+nz},{x:b.x+nx,z:b.z+nz},{x:b.x-nx,z:b.z-nz},{x:a.x-nx,z:a.z-nz}]));
  }
  return clipping.union(...pieces,...path.points.map(p=>circle(p,path.width/2)));
};

test('food court replaces exactly its mapped low projection while all Quadrangle parts still partition the source',()=>{
  assert.deepEqual(building.points,raw.points);
  assert.deepEqual(food.arc,raw.points.slice(25,35),'curved frontage retains mapped vertices');
  const pieces=QUADRANGLE_PARTS.map(p=>poly(p.points,p.holes)),all=clipping.union(...pieces);
  const capParts=QUADRANGLE_PARTS.filter(p=>p.kind==='foodcourt'),cap=clipping.union(...capParts.map(p=>poly(p.points,p.holes)));
  assert.ok(capParts.length>0);
  assert.ok(area(clipping.difference(poly(food.cap),cap))<1e-7,'no missing low-cap area');
  assert.ok(area(clipping.difference(cap,poly(food.cap)))<1e-7,'cap does not consume background wing');
  for(const p of QUADRANGLE_PARTS.filter(p=>p.kind!=='foodcourt'))assert.ok(area(clipping.intersection(cap,poly(p.points,p.holes)))<1e-7,'main-height parts do not cover low food-court roof');
  assert.ok(area(clipping.difference(poly(raw.points),all))<1e-7);
  assert.ok(area(clipping.difference(all,poly(raw.points)))<1e-7);
  near(pieces.reduce((sum,p)=>sum+area([p]),0),area(all),'partition has no overlapping area',1e-6);
});

test('food-court levels preserve two occupied levels and the open crown below the background wing',()=>{
  assert.ok(food.deckRL-food.lowerRL>3&&food.deckRL-food.lowerRL<4.5,'terrace stands one storey above lower frontage');
  near(food.deckRL,g.courtRL+.24,'upper terrace connects to courtyard datum');
  assert.ok(food.soffitRL-food.deckRL>3,'upper dining area has standing and jumping clearance');
  assert.ok(food.roofRL>food.soffitRL&&food.roofRL-food.soffitRL<.4,'thin roof/fascia');
  assert.ok(food.shadeRL>food.soffitRL&&food.shadeRL<food.roofRL);
  assert.ok(food.crownRL>food.roofRL+1.5&&food.crownRL<g.galleryTopRL,'separate upper crown remains below background classroom datum');
});

test('outer terrace and landing clear mapped occupied buildings and the Webster Theatres canopy',()=>{
  assert.ok(area(clipping.intersection(covered,poly(raw.points)))<1e-7,'terrace attaches at curved wall without overlapping occupied cap');
  assert.ok(area(clipping.intersection(covered,canopy))<1e-7,'no low-headroom terrace under G15 canopy');
  for(const other of SOURCE.buildings.filter(b=>b.id!==QUADRANGLE_ID))assert.ok(area(clipping.intersection(covered,poly(other.points,other.holes)))<1e-7,`terrace clears ${other.id}`);
  assert.ok(area(clipping.intersection(poly(food.landing.points),clipping.union(...food.terrace.map(p=>poly(p.points)))))>.2,'landing has a real connection to terrace');
  const total=food.terrace.reduce((sum,p)=>sum+area([poly(p.points)]),0);
  near(total,area(clipping.union(...food.terrace.map(p=>poly(p.points)))),'individual terrace sectors never overlap');
});

test('stair treads form a contiguous flight with a full-width level landing connection',()=>{
  const s=food.stair,flight=poly(frameRectangle(s.frame,s.width,s.run));
  const union=clipping.union(...s.treads.map(t=>poly(t.points)));
  assert.ok(area(clipping.difference(flight,union))<1e-7,'no missing tread area');
  assert.ok(area(clipping.difference(union,flight))<1e-7);
  near(s.treads.reduce((n,t)=>n+area([poly(t.points)]),0),area(union),'treads do not overlap');
  const rise=(s.h1-s.h0)/s.count;
  assert.ok(rise>0&&rise<=.17&&s.run/s.count>.28,'walkable riser and tread dimensions');
  near(s.treads[0].height-s.h0,rise,'first riser');
  for(let i=1;i<s.treads.length;i++)near(s.treads[i].height-s.treads[i-1].height,rise,'successive riser');
  near(s.treads.at(-1).height,food.landing.height,'top tread meets landing');
  for(const cross of [-s.width/2+.01,0,s.width/2-.01]){
    const before={x:s.b.x+s.frame.u.x*cross-s.frame.v.x*.01,z:s.b.z+s.frame.u.z*cross-s.frame.v.z*.01};
    const after={x:s.b.x+s.frame.u.x*cross+s.frame.v.x*.01,z:s.b.z+s.frame.u.z*cross+s.frame.v.z*.01};
    assert.ok(contains(before,s.treads.at(-1).points)&&contains(after,food.landing.points),'whole stair width joins landing without a gap');
  }
  for(const t of s.treads){
    if(t.height<food.deckRL-1e-6)assert.ok(area(clipping.intersection(poly(t.points),covered))<1e-7,'raised deck never buries lower treads');
    assert.ok(area(clipping.intersection(poly(t.points),poly(raw.points)))<1e-7,'stair remains outside occupied food court');
    assert.ok(area(clipping.intersection(poly(t.points),canopy))<1e-7,'stair has no theatre canopy overhead');
    for(const p of t.points)assert.ok(t.height>terrainHeight(p.x,p.z),'treads clear underlying sloping ground');
  }
});

test('walking beside the stair centreline cannot encounter a hidden landing or terrace step',()=>{
  const s=food.stair,surfaces=[...s.treads,food.landing,...food.terrace.map(t=>({...t,height:food.deckRL}))];
  for(const cross of [-.8,-.4,0,.4,.8]){
    let previous;
    for(let i=0;i<600;i++){
      // Avoid exact tread boundaries, where polygon containment is ambiguous.
      const t=(i+.371)/600,p={x:s.a.x+(s.b.x-s.a.x)*t+s.frame.u.x*cross,z:s.a.z+(s.b.z-s.a.z)*t+s.frame.u.z*cross};
      const height=Math.max(...surfaces.filter(q=>contains(p,q.points)).map(q=>q.height));
      assert.ok(Number.isFinite(height),'walking line stays on the stairs');
      if(previous!==undefined)assert.ok(height>=previous-1e-8&&height-previous<=.17+1e-8,'no unexpected half-metre deck step beside centreline');
      previous=height;
    }
  }
});

test('existing exterior routes stay clear apart from the intentional stair branch at its foot',()=>{
  const stairs=clipping.union(...food.stair.treads.map(t=>poly(t.points))),footConnection=circle(food.stair.a,3.5);
  for(const id of ['osm-way-45604616','osm-way-45604615','osm-way-10203297','osm-way-45558094']){
    const path=SOURCE.paths.find(p=>p.id===id),route=pathPolygon(path);
    assert.ok(area(clipping.intersection(covered,route))<1e-7,`terrace/landing clears ${id}`);
    assert.ok(area(clipping.difference(clipping.intersection(stairs,route),footConnection))<1e-7,`stair clears ${id} outside its branch foot`);
  }
});

test('food-court arrival remains on unobstructed ground outside the terrace and stair',()=>{
  const arrival=circle(food.arrival,.4);
  for(const other of SOURCE.buildings)assert.ok(area(clipping.intersection(arrival,poly(other.points,other.holes)))<1e-7,`arrival clears ${other.id}`);
  assert.ok(area(clipping.intersection(arrival,covered))<1e-7);
  assert.ok(area(clipping.intersection(arrival,canopy))<1e-7);
  for(const tread of food.stair.treads)assert.ok(area(clipping.intersection(arrival,poly(tread.points)))<1e-7);
  assert.ok(Number.isFinite(food.heading)&&Math.hypot(food.target.x-food.arrival.x,food.target.z-food.arrival.z)>5);
});


test('rendered terrace and landing form a single nonoverlapping deck with matching walking coverage',()=>{
  const actual=clipping.union(...QUADRANGLE_FOODCOURT_DECK.map(p=>poly(p.points,p.holes)));
  assert.ok(area(clipping.difference(covered,actual))<1e-7);
  assert.ok(area(clipping.difference(actual,covered))<1e-7);
  near(QUADRANGLE_FOODCOURT_DECK.reduce((sum,p)=>sum+area([poly(p.points,p.holes)]),0),area(actual),'deck meshes never overlap');
});
