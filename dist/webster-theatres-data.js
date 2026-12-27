// G15 identity and height come from the retained public university label layer.
// Photographs corroborate a tall hall, but crop its roof and cannot measure it.
export const WEBSTER_THEATRES_ID='osm-way-45488789';
export const WEBSTER_THEATRES_HEIGHT={height:18.78,reportedFloors:4,objectId:41,url:'https://gis.unsw.edu.au/server/rest/services/Kensington_Campus/MapServer/18',title:'Public UNSW G15 Building Height field',linkLabel:'Height source · UNSW GIS',note:'Retained Building Labels Feb2023 record explicitly names G15 Robert Webster Theatres and reports Building Height 18.78 m / four floors. The component, base and roof-reference definitions are unspecified. G14 separately has the same height and five floors. This model applies the G15 value above its existing western DEM anchor; that reference choice remains reconstructed. Original OSM two-level tag and previous 6.4 m estimate are retained. Cropped exterior photographs do not independently verify the overall height.'};

export function websterTheatresFacade(length,low,height,{west=false}={}){
  const openings=[];
  if(west&&length>8){
    // The north-looking passage photo places glazing in the northern connection
    // context. Exact attachment is unresolved; this local bay is a fitted choice.
    // These are photo-fitted apertures, not a floor-count-derived window grid.
    openings.push({x0:length-4.05,x1:length-.28,y0:.18,y1:8.05,kind:'entrance'},
      {x0:.35,x1:length-4.35,y0:5.35,y1:6.2,kind:'slot'},
      {x0:.35,x1:length-.35,y0:11.85,y1:12.8,kind:'slot'});
  }
  const xs=[...new Set([0,length,...openings.flatMap(p=>[p.x0,p.x1])])].sort((a,b)=>a-b),ys=[...new Set([low,3.2,height,...openings.flatMap(p=>[p.y0,p.y1])])].sort((a,b)=>a-b),walls=[];
  for(let i=1;i<xs.length;i++)for(let j=1;j<ys.length;j++){
    const x0=xs[i-1],x1=xs[i],y0=ys[j-1],y1=ys[j],x=(x0+x1)/2,y=(y0+y1)/2;
    if(!openings.some(p=>x>p.x0&&x<p.x1&&y>p.y0&&y<p.y1))walls.push({x0,x1,y0,y1});
  }
  return {openings,walls,recess:.24,reconstructed:true};
}
