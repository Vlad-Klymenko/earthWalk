import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import clipping from 'polygon-clipping';
import {CAMPUS} from '../dist/campus-enhancements.js';
import {CAMPUS as RAW} from '../dist/campus-data.js';
import {WEBSTER_THEATRES_ID as ID,WEBSTER_THEATRES_HEIGHT as H,websterTheatresFacade} from '../dist/webster-theatres-data.js';
import {websterTheatresGeometry,modernFacadeFrame} from '../dist/modernism-data.js';
import {terrainHeight} from '../dist/terrain.js';
import {framePoint,frameRectangle} from '../dist/geometry.js';
const b=CAMPUS.buildings.find(b=>b.id===ID),raw=RAW.buildings.find(b=>b.id===ID),g=websterTheatresGeometry(b),anchor=framePoint(g.frame,g.west,0),base=terrainHeight(anchor.x,anchor.z);
const poly=(p)=>[p.map(p=>[p.x,p.z])],area=m=>m.reduce((s,p)=>s+p.reduce((n,r,i)=>n+(i?-1:1)*Math.abs(r.reduce((a,p,i)=>{const q=r[(i+1)%r.length];return a+p[0]*q[1]-q[0]*p[1];},0))/2,0),0);
const rectangle=p=>[[[p.x0,p.y0],[p.x1,p.y0],[p.x1,p.y1],[p.x0,p.y1]]];

test('G15 height follows its own reported record while retaining the original estimate and tags',()=>{
 const source=JSON.parse(fs.readFileSync(new URL('../sources/unsw-gis-label-height-fields.json',import.meta.url)));
 const record=source.features.find(f=>f.attributes.OBJECTID===H.objectId).attributes;
 assert.equal(record.egdb_ES_14,'G15');assert.equal(record.egdb_ES_26,b.height);assert.equal(b.height,18.78);assert.equal(b.reportedLevels,record.egdb_ES_18);
 assert.equal(b.heightSource,'reported');assert.equal(b.previousEstimate,raw.height);assert.equal(raw.height,6.4);
 assert.deepEqual(b.tags,raw.tags);assert.equal(b.levels,2);assert.deepEqual(b.points,raw.points);assert.deepEqual(b.holes,raw.holes);
 assert.match(b.heightNote,/component, base and roof-reference definitions are unspecified/);
});

test('west facade openings and opaque rectangles exactly partition the wall without hidden glass backing',()=>{
 const frame=modernFacadeFrame(b);let checked=0;
 for(let i=0;i<b.points.length;i++){
  const a=b.points[i],c=b.points[(i+1)%b.points.length],e=frame.classify(a,c),f=websterTheatresFacade(e.length,-.4,b.height,{west:e.u<-.8});
  const wall=f.walls.map(rectangle),open=f.openings.map(rectangle),all=clipping.union(...wall,...open),expected=rectangle({x0:0,x1:e.length,y0:-.4,y1:b.height});
  assert.ok(area(clipping.xor(all,expected))<1e-7,'no facade gaps or spill');
  assert.ok(Math.abs([...wall,...open].reduce((s,p)=>s+area([p]),0)-area(all))<1e-7,'no double-covered region');
  if(open.length){assert.ok(area(clipping.intersection(clipping.union(...wall),clipping.union(...open)))<1e-8);assert.equal(f.openings.filter(p=>p.kind==='slot').length,2);assert.ok(f.recess>.2);checked++;}
 }
 assert.equal(checked,1,'only photo-supported long west wall receives the complete aperture layout');
});

test('local entrance bay is at the northern end of the long west wall, separate from both slots',()=>{
 const a=b.points[1],c=b.points[2],length=Math.hypot(c.x-a.x,c.z-a.z),f=websterTheatresFacade(length,0,b.height,{west:true}),door=f.openings.find(p=>p.kind==='entrance');
 const x=(door.x0+door.x1)/2,p={x:a.x+(c.x-a.x)*x/length,z:a.z+(c.z-a.z)*x/length},v=(p.x-g.frame.x)*g.frame.v.x+(p.z-g.frame.z)*g.frame.v.z;
 assert.ok(v<g.canopy.start,'fitted bay lies in northern connection context');
 for(const opening of f.openings.filter(p=>p!==door))assert.ok(area(clipping.intersection(rectangle(opening),rectangle(door)))<1e-8);
 assert.ok(door.y1<9,'local tall bay does not become a full-height curtain wall');
});

test('canopy leaves step northward independently of whole-building height and preserve ground headroom',()=>{
 assert.equal(g.panels.length,4);
 for(let i=0;i<g.panels.length;i++){
  const p=g.panels[i],v=(p.start+p.end)/2;
  if(i){assert.ok(g.panels[i-1].end<p.start);assert.ok(g.panels[i-1].height>p.height);}
  for(let j=0;j<=10;j++){
   const t=j/10,q=framePoint(g.frame,g.canopy.west+t*g.canopy.depth,v),h=g.roofHeight(t,v);
   assert.ok(base+p.height-.21-terrainHeight(q.x,q.z)>2.3,'conservative collider underside clears walker');
   assert.ok(h<b.height/2,'independent low roof remains below main volume');
  }
 }
 const old=websterTheatresGeometry({...b,height:6.4});
 assert.deepEqual(g.panels,old.panels);assert.deepEqual(g.posts,old.posts);assert.deepEqual(g.paving,old.paving);
});

test('canopy panels and post attachments fit the retained exterior passage',()=>{
 for(const p of g.panels){const roof=poly(frameRectangle(g.frame,g.canopy.depth,p.end-p.start,g.west-g.canopy.depth/2,(p.start+p.end)/2));
  for(const room of CAMPUS.buildings)assert.ok(area(clipping.intersection(roof,poly(room.points)))<1e-6,`canopy clear of ${room.id}`);
 }
 for(const post of g.posts){const v=(post.x-g.frame.x)*g.frame.v.x+(post.z-g.frame.z)*g.frame.v.z;assert.ok(g.panels.some(p=>v>=p.start&&v<=p.end),'post is beneath an actual leaf');assert.ok(base+g.roofHeight(.3/g.canopy.depth,v)-g.canopy.frameDrop>terrainHeight(post.x,post.z)+2.8);}
});
