import test from 'node:test';
import assert from 'node:assert/strict';
import clipping from 'polygon-clipping';
import { CAMPUS } from '../dist/campus-enhancements.js';
import { CAMPUS as SOURCE } from '../dist/campus-data.js';
import { QUADRANGLE_ID, quadrangleGeometry } from '../dist/quadrangle-data.js';
import { quadrangleRoofGeometry } from '../dist/quadrangle-roof-data.js';

const building=CAMPUS.buildings.find(b=>b.id===QUADRANGLE_ID);
const source=SOURCE.buildings.find(b=>b.id===QUADRANGLE_ID);
const g=quadrangleGeometry(building),roof=quadrangleRoofGeometry(building,g);
const polygon=points=>[points.map(p=>[p.x,p.z])];
const ringArea=ring=>Math.abs(ring.reduce((sum,p,i)=>{const q=ring[(i+1)%ring.length];return sum+p[0]*q[1]-q[0]*p[1];},0))/2;
const area=multi=>multi.reduce((sum,p)=>sum+ringArea(p[0])-p.slice(1).reduce((n,h)=>n+ringArea(h),0),0);
const near=(a,b,message,tolerance=1e-8)=>assert.ok(Math.abs(a-b)<tolerance,`${message}: ${a} versus ${b}`);
const bounds=entry=>[[entry.u0,entry.v0],[entry.u1,entry.v0],[entry.u1,entry.v1],[entry.u0,entry.v1]].map(([u,v])=>roof.at(u,v));
const footprint=polygon(source.points);

test('all solar rows and the curved roof fit the retained mapped building outline',()=>{
  for(const entry of [...roof.rows,roof.barrel]){
    assert.ok(area(clipping.difference(polygon(entry.points),footprint))<1e-7,`${entry.id||'barrel'} stays on the building`);
  }
  for(const panel of roof.panels){
    const row=roof.rows.find(r=>r.id===panel.rowId);
    assert.ok(area(clipping.difference(polygon(panel.points),polygon(row.points)))<1e-8,'module stays within its source-fitted row');
    assert.ok(area(clipping.difference(polygon(panel.inner),polygon(panel.points)))<1e-8,'glass fits inside frame');
    assert.ok(area([polygon(panel.inner)])>0,'glass is not collapsed by its frame');
  }
  assert.ok(area(clipping.difference(polygon(bounds(roof.equipment)),polygon(roof.barrel.points)))<1e-8,'equipment treatment stays on raised roof');
  assert.ok(area(clipping.difference(polygon(bounds(roof.equipment.unit)),polygon(bounds(roof.equipment))))<1e-8,'equipment unit fits its visible treatment');
});

test('aerial row pattern preserves tower and service gaps, staggered ends, and separate modules',()=>{
  // These counts and gaps are visible in the source aerial, not a module census.
  const fields=roof.fields;
  assert.equal(fields.filter(r=>r.id.startsWith('southwest')).length,3);
  assert.equal(fields.filter(r=>r.id.startsWith('southeast')).length,3);
  assert.equal(fields.filter(r=>r.id.startsWith('east-upper')).length,2);
  const lower=fields.filter(r=>r.id.startsWith('east-lower')).sort((a,b)=>a.u0-b.u0);
  assert.equal(lower.length,3);
  assert.ok(lower[0].v1<lower[1].v1&&lower[1].v1<lower[2].v1,'three eastern lower strips end progressively farther south');
  const westUpper=fields.filter(r=>r.id.startsWith('west-upper'));
  const westLower=fields.filter(r=>r.id.startsWith('west-lower'));
  assert.equal(westUpper.length,2);assert.equal(westLower.length,2);
  assert.ok(Math.min(...westLower.map(r=>r.v0))-Math.max(...westUpper.map(r=>r.v1))>.8,'western transverse service break remains open');
  for(const row of roof.rows.filter(r=>r.id.startsWith('southwest'))){
    assert.ok(row.u1<=-8.8||row.u0>=-8.1,'shared southwest service break remains open');
  }
  for(const row of roof.rows.filter(r=>r.id.startsWith('south'))){
    assert.ok(row.u1<g.tower.u-g.tower.width/2-4||row.u0>g.tower.u+g.tower.width/2+4,'southern arrays leave generous room around tower');
  }
  for(let i=0;i<roof.rows.length;i++)for(let j=i+1;j<roof.rows.length;j++){
    assert.ok(area(clipping.intersection(polygon(roof.rows[i].points),polygon(roof.rows[j].points)))<1e-8,'different array rows never overlap');
  }
  for(const row of roof.rows){
    assert.ok(area(clipping.intersection(polygon(row.points),polygon(roof.barrel.points)))<1e-8,'solar rows clear raised roof');
    for(let i=1;i<row.panels.length;i++){
      const a=row.panels[i-1],b=row.panels[i];
      assert.ok((row.axis==='u'?b.u0-a.u1:b.v0-a.v1)>.04,'individual modules have a visible separation');
    }
  }
});

test('each solar module remains planar and follows the roof with uniform mounting clearance',()=>{
  assert.ok(roof.mountOffset>roof.frameDepth&&roof.frameDepth>0,'frame bottom clears roof');
  for(const p of roof.panels){
    const [a,b,c,d]=p.topRL;
    near(a+c,b+d,`${p.rowId} has coplanar rectangular corners`);
    for(let i=0;i<4;i++){
      near(p.topRL[i]-p.bottomRL[i],roof.frameDepth,'frame depth');
      near(p.bottomRL[i]-g.roofAt(p.points[i]),roof.mountOffset-roof.frameDepth,'frame clearance');
    }
    // Interior probes detect a module spanning a roof hip even if its corner
    // heights accidentally form a plane, which would leave it floating.
    for(const s of [.2,.5,.8])for(const t of [.2,.5,.8]){
      const at=roof.at(p.u0+(p.u1-p.u0)*s,p.v0+(p.v1-p.v0)*t);
      const plane=a*(1-s)*(1-t)+b*s*(1-t)+c*s*t+d*(1-s)*t;
      near(plane-g.roofAt(at),roof.mountOffset,`${p.rowId} mounting contact across module`);
    }
  }
});

test('roof is continuous across courtyard hips and the former v=2 branch',()=>{
  const height=(u,v)=>g.roofAt(roof.at(u,v)),epsilon=1e-5;
  const probes=[];
  for(let u=-39;u<=-30;u+=.5)probes.push([u,-u-25]);
  for(let u=53;u<=63;u+=.5)probes.push([u,u-46.7]);
  for(const u of [-45,-35,-31,54,58,67])probes.push([u,2]);
  for(const [u,v] of probes){
    for(const [du,dv] of [[epsilon,0],[0,epsilon]]){
      assert.ok(Math.abs(height(u+du,v+dv)-height(u-du,v-dv))<epsilon,'no seam-height discontinuity');
    }
    assert.ok(height(u,v)<=g.roofRL+1e-8,'roof never exceeds retained maximum');
  }
  assert.ok(height(-40,-20)>height(-31,-20),'western roof rises away from lawn');
  assert.ok(height(64,-10)>height(54,-10),'eastern roof rises away from lawn');
  assert.ok(height(0,18)>height(0,7),'southern roof rises away from lawn');
});

test('curved roof profile closes above the old roof and stays below the retained tower envelope',()=>{
  const barrel=roof.barrel;
  near(barrel.heightAt(barrel.v0),barrel.eaveRL,'north eave');
  near(barrel.heightAt(barrel.v1),barrel.eaveRL,'south eave');
  near(barrel.heightAt(barrel.centreV),barrel.eaveRL+barrel.rise,'curved crown');
  assert.ok(barrel.profile.length>16,'curve has sufficient profile resolution');
  for(const point of barrel.profile){
    assert.ok(Number.isFinite(point.rl)&&point.rl>=barrel.eaveRL-1e-8);
    near(point.rl,barrel.heightAt(point.v),'profile follows arch');
    near(point.rl,barrel.heightAt(2*barrel.centreV-point.v),'arch is symmetric');
    for(const u of [barrel.u0,barrel.u1])assert.ok(point.rl-g.roofAt(roof.at(u,point.v))>.3,'end closure has positive height all along the arch');
  }
  for(let i=0;i<=40;i++)for(const v of [barrel.v0,barrel.v1]){
    const u=barrel.u0+(barrel.u1-barrel.u0)*i/40;
    assert.ok(barrel.eaveRL-g.roofAt(roof.at(u,v))>.3,'side closure meets underlying roof without reversing');
  }
  assert.deepEqual(building.points,source.points,'source footprint retained');
  assert.deepEqual(building.tags,source.tags,'source height evidence retained');
  assert.equal(g.tower.height,27);assert.equal(g.tower.width,6.6);assert.equal(g.tower.depth,7.2);
  near(g.maximumRL,g.tower.ground+27,'retained tower elevation');
  assert.ok(Math.max(...roof.panels.flatMap(p=>p.topRL),...barrel.profile.map(p=>p.rl),roof.equipment.unit.topRL)<g.maximumRL-8,'roof details remain well below tower crown');
});
