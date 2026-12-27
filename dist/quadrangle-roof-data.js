import { framePoint } from './geometry.js?v=00f351f3a006';

// Aerial-fitted roof details, separate from mapped building and height evidence.
// NSW imagery gives plan context, not surveyed component positions or levels.
export function quadrangleRoofGeometry(b,g){
  const at=(u,v)=>framePoint(g.frame,u,v);
  const rect=(u0,u1,v0,v1)=>[[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(([u,v])=>at(u,v));
  // Manual image fits preserve the visible row count, stepped ends, service
  // breaks and large tower gap. They do not encode a surveyed module inventory.
  const fields=[
    ['west-upper-outer','v',-34.7,-33.1,-42.5,-21.1],['west-upper-inner','v',-32.5,-30.9,-42.5,-21.1],
    ['west-lower-outer','v',-34.8,-33.2,-19.9,7.5],['west-lower-inner','v',-32.5,-30.9,-19.9,4.6],
    ['southwest-1','u',-29.7,13,6,7.5],['southwest-2','u',-31.7,13,8.2,9.8],['southwest-3','u',-33.7,13,10.6,12.2],
    ['southeast-1','u',40.9,52.9,6.2,7.8],['southeast-2','u',40.9,54.9,8.5,10],['southeast-3','u',40.9,55.9,10.8,12.3],
    ['east-upper-inner','v',53.4,55,-22.7,-8.7],['east-upper-outer','v',55.7,57.3,-22.7,-8.7],
    ['east-lower-inner','v',53.4,55,-8.2,5.7],['east-lower-middle','v',55.7,57.2,-8.2,7.8],['east-lower-outer','v',58,59.6,-8.2,10]
  ].map(([id,axis,u0,u1,v0,v1])=>({id,axis,u0,u1,v0,v1,reconstructed:true}));
  const rows=fields.flatMap(field=>field.id.startsWith('southwest')?[{...field,id:field.id+'-west',u1:-8.8},{...field,id:field.id+'-east',u0:-8.1}]:[field]);
  const panels=[],mountOffset=.11,frameDepth=.045,frameWidth=.035;
  for(const row of rows){
    const start=row.axis==='u'?row.u0:row.v0,end=row.axis==='u'?row.u1:row.v1;
    const count=Math.max(1,Math.floor((end-start)/1.03)),pitch=(end-start)/count;
    row.points=rect(row.u0,row.u1,row.v0,row.v1);row.panels=[];
    for(let i=0;i<count;i++){
      const d0=start+i*pitch+.03,d1=start+(i+1)*pitch-.03;
      const u0=row.axis==='u'?d0:row.u0,u1=row.axis==='u'?d1:row.u1,v0=row.axis==='v'?d0:row.v0,v1=row.axis==='v'?d1:row.v1;
      const points=rect(u0,u1,v0,v1),inner=rect(u0+frameWidth,u1-frameWidth,v0+frameWidth,v1-frameWidth);
      const panel={rowId:row.id,axis:row.axis,u0,u1,v0,v1,points,inner,topRL:points.map(p=>g.roofAt(p)+mountOffset),bottomRL:points.map(p=>g.roofAt(p)+mountOffset-frameDepth),reconstructed:true};
      panels.push(panel);row.panels.push(panel);
    }
  }
  const barrel={u0:-70,u1:-36.5,v0:-26.3,v1:-12.5,eaveRL:g.roofRL+.35,rise:1.65,segments:40,reconstructed:true};
  barrel.centreV=(barrel.v0+barrel.v1)/2;barrel.halfWidth=(barrel.v1-barrel.v0)/2;
  barrel.radius=(barrel.halfWidth**2+barrel.rise**2)/(2*barrel.rise);
  barrel.heightAt=v=>barrel.eaveRL+Math.sqrt(Math.max(0,barrel.radius**2-(v-barrel.centreV)**2))-(barrel.radius-barrel.rise);
  barrel.points=[[barrel.u0,barrel.v0],[barrel.u1,barrel.v0],[barrel.u1,barrel.v1],[barrel.u0,barrel.v1]].map(([u,v])=>at(u,v));
  barrel.profile=Array.from({length:barrel.segments+1},(_,i)=>{const v=barrel.v0+(barrel.v1-barrel.v0)*i/barrel.segments;return {v,rl:barrel.heightAt(v)};});
  // The aerial shows a rectangular equipment area and two circular forms.
  // A shallow surface treatment avoids asserting an unverified deep roof well.
  const equipment={u0:-68,u1:-42,v0:-22,v1:-16,unit:{u0:-57,u1:-48.4,v0:-20.7,v1:-17.2,topRL:barrel.eaveRL+barrel.rise+.45},reconstructed:true};
  return {barrel,equipment,fields,rows,panels,mountOffset,frameDepth,frameWidth,at,reconstructed:true};
}
