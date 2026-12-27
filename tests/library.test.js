import test from 'node:test';
import assert from 'node:assert/strict';
import clip from 'polygon-clipping';
import { CAMPUS as SOURCE } from '../dist/campus-data.js';
import { CAMPUS } from '../dist/campus-enhancements.js';
import { BUILDING_PARTS } from '../dist/building-parts.js';
import { libraryGeometry, libraryFacadeRing, libraryTowerFacade, libraryConcreteUV } from '../dist/library-data.js';
import { tubeFaces } from '../dist/structure-data.js';
import { terrainHeight } from '../dist/terrain.js';
import { buildingAppearance, VISUAL_REFERENCES } from '../dist/visual-data.js';

const raw=SOURCE.buildings.find(b=>b.id==='library'),g=libraryGeometry(raw);
const poly=ps=>[ps.map(p=>[p.x,p.z])];
const area=m=>m.reduce((s,p)=>s+p.reduce((s,r,i)=>s+(i?-1:1)*Math.abs(r.reduce((a,v,k)=>{const q=r[(k+1)%r.length];return a+v[0]*q[1]-q[0]*v[1];},0))/2,0),0);
const disc=(p,r)=>poly(Array.from({length:24},(_,i)=>({x:p.x+Math.cos(i*Math.PI/12)*r,z:p.z+Math.sin(i*Math.PI/12)*r})));
const distance=(p,a,c)=>{const dx=c.x-a.x,dz=c.z-a.z,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz)));return Math.hypot(p.x-a.x-dx*t,p.z-a.z-dz*t);};

test('Library retains source evidence and reported maximum independently of photo window rows',()=>{
  const b=CAMPUS.buildings.find(b=>b.id==='library');
  assert.deepEqual(b.points,raw.points);assert.deepEqual(b.tags,raw.tags);assert.deepEqual(b.holes,raw.holes);
  assert.equal(b.height,57.74);assert.equal(b.mappedHeight,60);assert.equal(b.levels,14);assert.equal(b.heightSource,'reported');assert.equal(b.photoNorthRows,8);
  assert.match(b.heightNote,/unseen elevations remain approximate/i);assert.equal(buildingAppearance(b).source,'library-entry-exterior');
  for(const id of ['library-entry-exterior','library-entry-detail','library-scientia-entry','library-2024-exterior','library-lawn-panorama'])assert.ok(VISUAL_REFERENCES.some(r=>r.id===id));
});

test('Library component roofs preserve all five mapped part outlines and differing heights',()=>{
  assert.equal(g.parts.length,5);assert.deepEqual(g.parts,BUILDING_PARTS.filter(p=>p.parent==='library'));
  assert.deepEqual(g.parts.map(p=>p.height),[57.74,16,12,4,4]);
  assert.equal(g.annexes.length,2);for(const annex of g.annexes){const b=CAMPUS.buildings.find(b=>b.id===annex.id);assert.equal(b.modelledWith,'library');assert.deepEqual(b.points,annex.points);assert.deepEqual(b.tags,annex.tags);assert.equal(b.height,annex.height);}
  for(const part of g.parts){
    const simplified=libraryFacadeRing(part.points);
    const difference=area(clip.xor([poly(part.points)],[poly(simplified)]));
    assert.ok(difference<2,'façade vertex simplification remains within the survey line tolerance');
    for(const p of simplified)assert.ok(part.points.some(q=>q.x===p.x&&q.z===p.z));
  }
});

test('Flared Library canopy clears the sloping DEM and its supports avoid source walking routes',()=>{
  const lowest=Math.min(...g.canopy.points.map(g.canopy.heightAt))-g.canopy.thickness;
  for(let i=0;i<g.canopy.points.length;i++){
    const a=g.canopy.points[i],c=g.canopy.points[(i+1)%g.canopy.points.length];
    for(let k=0;k<=20;k++){const p={x:a.x+(c.x-a.x)*k/20,z:a.z+(c.z-a.z)*k/20};assert.ok(g.base+g.canopy.heightAt(p)-g.canopy.thickness-terrainHeight(p.x,p.z)-.22>3.2,'curved soffit clears the actual ground at this point');assert.ok(g.base+lowest-terrainHeight(p.x,p.z)-.22>2.4,'conservative collision plane still clears a standing player');}
  }
  for(const col of g.columns){
    for(const path of SOURCE.paths)for(let i=0;i<path.points.length-1;i++)for(const p of col.points)assert.ok(distance(p,path.points[i],path.points[i+1])>(path.width||3)/2+.45,`support clears ${path.id}`);
    for(const b of SOURCE.buildings.filter(b=>!b.walkableUnder&&b.building!=='roof'))assert.ok(area(clip.intersection([poly(col.points)],[poly(b.points)]))<1e-7,`support clears ${b.id}`);
  }
  for(const post of g.portal.posts)for(const path of SOURCE.paths)for(let i=0;i<path.points.length-1;i++)for(const p of post.points)assert.ok(distance(p,path.points[i],path.points[i+1])>(path.width||3)/2+.45,`portal clears ${path.id}`);
});

test('Library viewpoints are outside occupied footprints and the upper glazing stays below the fascia',()=>{
  for(const p of [g.arrival,g.westArrival,g.coveredArrival])for(const b of SOURCE.buildings.filter(b=>!b.walkableUnder&&b.building!=='roof'))assert.ok(area(clip.intersection([disc(p,.6)],[poly(b.points)]))<1e-7,`viewpoint clears ${b.id}`);
  assert.equal(g.northRows.length,8);assert.ok(g.northRows[0].low>16);assert.ok(g.northRows.at(-1).high<g.fasciaBottom);assert.ok(g.fasciaBottom<g.tower.height);
});

const ring=libraryFacadeRing(g.tower.points);
if(ring.reduce((s,p,i)=>{const q=ring[(i+1)%ring.length];return s+p.x*q.z-q.x*p.z;},0)<0)ring.reverse();
const observed=ring.map((a,i)=>libraryTowerFacade(a,ring[(i+1)%ring.length],g)).filter(Boolean);
test('photographed Library faces have real openings without concrete behind their inset glass',()=>{
  const rect=p=>[[p.d0,p.low],[p.d1,p.low],[p.d1,p.high],[p.d0,p.high],[p.d0,p.low]];
  for(const face of observed){
    const parts=[...face.panels,...face.windows].map(p=>[rect(p)]),whole=[[rect({d0:0,d1:face.length,low:0,high:g.fasciaBottom})]],joined=clip.union(...parts);
    assert.ok(area(clip.xor(whole,joined))<1e-7,'panels and openings cover the original facade');
    const sum=parts.reduce((s,p)=>s+area([p]),0);assert.ok(Math.abs(sum-face.length*g.fasciaBottom)<1e-7,'facade regions do not overlap');
    for(const w of face.windows){
      assert.ok(w.low>0&&w.high<g.fasciaBottom&&w.d0>0&&w.d1<face.length);
      assert.ok(w.depth>.2&&w.depth<.6,'fitted glass is genuinely inset');
      for(const panel of face.panels)assert.ok(area(clip.intersection([rect(w)],[rect(panel)]))<1e-8,'no wall occludes the glazing');
    }
  }
});
test('wide Lawn reference resolves eight narrow bands in four bays, independent of storeys and rear guesses',()=>{
  const north=observed.filter(f=>f.north);assert.equal(north.length,1);
  const face=north[0];assert.equal(face.windows.length,32);assert.equal(face.piers.length,5);
  assert.equal(new Set(face.windows.map(w=>w.low)).size,8);
  const bays=[...new Set(face.windows.map(w=>w.d0))];assert.equal(bays.length,4);
  for(const d0 of bays){
    const rows=face.windows.filter(w=>w.d0===d0).sort((a,b)=>a.low-b.low);
    for(let i=1;i<rows.length;i++)assert.ok(rows[i].low-rows[i-1].high>3,'broad concrete spandrel dominates each floor band');
    for(const w of rows)assert.ok(w.high-w.low<1,'narrow ribbon, not the previous 3.35 m glass field');
  }
  const glazed=face.windows.reduce((s,w)=>s+(w.d1-w.d0)*(w.high-w.low),0);
  assert.ok(glazed/(face.length*(g.fasciaBottom-16))<.2,'concrete dominates the exposed tower');
  assert.equal(g.illustrativeRearRows.length,7,'northern photograph is not silently applied to unseen rear');
  assert.equal(SOURCE.buildings.find(b=>b.id==='library').levels,14);
});

test('tower piers meet their facade and vertical concrete grain has noncollapsed UVs',()=>{
  for(let i=0;i<ring.length;i++){
    const a=ring[i],c=ring[(i+1)%ring.length],face=libraryTowerFacade(a,c,g);if(!face)continue;
    const dx=(c.x-a.x)/face.length,dz=(c.z-a.z)/face.length,nx=dz,nz=-dx;
    for(const pier of face.piers){
      const x=a.x+dx*pier.d+nx*pier.offset,z=a.z+dz*pier.d+nz*pier.offset;
      const sides=tubeFaces([x,pier.low,z],[x,pier.high,z],pier.width,4,false);
      const offsets=sides.flat().map(p=>(p[0]-a.x)*nx+(p[2]-a.z)*nz);
      assert.ok(Math.min(...offsets)<0&&Math.max(...offsets)>0,'pier intersects the wall plane rather than floating in front');
      for(const side of sides){
        const uv=libraryConcreteUV(side),us=uv.map(p=>p[0]),vs=uv.map(p=>p[1]);
        assert.ok(Math.max(...us)-Math.min(...us)>.1);
        assert.ok(Math.abs(Math.max(...vs)-Math.min(...vs)-(pier.high-pier.low)/2)<1e-8);
      }
    }
    for(const w of face.windows){
      const x=a.x+dx*w.d0,z=a.z+dz*w.d0;
      const uv=libraryConcreteUV([[x,w.low,z],[x,w.high,z],[x-nx*w.depth,w.high,z-nz*w.depth],[x-nx*w.depth,w.low,z-nz*w.depth]]);
      assert.ok(Math.abs(uv[1][1]-uv[0][1]-(w.high-w.low)/2)<1e-8);
      assert.ok(Math.abs(uv[2][0]-uv[1][0]-w.depth/2)<1e-8);
    }
  }
});
