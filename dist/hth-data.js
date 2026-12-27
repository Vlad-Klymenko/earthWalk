// C29: source-supported identity of the retained OSM outline. Component
// boundaries and facade details are fitted; the 2023 approved RLs are NOT an
// as-built survey. December 2024 elevations supersede these drawings.
export const HTH_ID='osm-way-1464300709';
export const HTH_PHOTO='https://architectus.com.au/projects/health-translation-hub/';
export const HTH_PLAN={name:'HTH approved Mod 2 north elevation DA2001 C, 19 September 2023',url:'https://cms.plenary.com/wp-content/uploads/2023/10/A22-a-1-SSD-10822510-Mod-2-Approved-Plans-5.pdf',groundRL:56.24,roofFFL:123.82,topRL:125.07,quantity:'Planned parapet / top of wall, AHD',status:'Provisional historical approved levels; later Mod 4 elevations not verified'};
export const HTH_LEVELS=[56.24,60.7,65.2,69.7,74.2,78.7,83.2,87.4,92.9,97.12,101.34,105.56,109.78,114,118.42,123.82];
const norm=Math.hypot(.985,.17);
export const HTH_FRAME={x:755.54,z:-118.779,u:{x:.985/norm,z:.17/norm},v:{x:-.17/norm,z:.985/norm}};
export function hthPoint(u,v){const f=HTH_FRAME;return{x:f.x+u*f.u.x+v*f.v.x,z:f.z+u*f.u.z+v*f.v.z};}
export const HTH_TOWER_FIT=[[2,10],[21,10],[34.5,44],[34.5,88],[2,92]].map(([u,v])=>hthPoint(u,v));
export const HTH_GROUND_FIT=[[1,11],[20,11],[34,43],[34,73],[46,73],[46,93],[20,96],[1,98]].map(([u,v])=>hthPoint(u,v));
export const HTH_COLUMNS=[[2,3.4],[20,3.4]].map(([u,v])=>hthPoint(u,v));
export function hthLocal(p){const f=HTH_FRAME,dx=p.x-f.x,dz=p.z-f.z;return{u:dx*f.u.x+dz*f.u.z,v:dx*f.v.x+dz*f.v.z};}
// Completed frontal photographs supersede the earlier oblique-photo count.
// Three broad aperture groups on the SHORT north face; unequal end bays
// alternate between rows. Dimensions/stations are visual fits, not survey data.
export function hthFacadeStyle(a,b,role){
 const length=Math.hypot(b.x-a.x,b.z-a.z),nx=(b.z-a.z)/length,nz=-(b.x-a.x)/length;
 const north=nx*HTH_FRAME.v.x+nz*HTH_FRAME.v.z<-.9;
 const p=hthLocal({x:(a.x+b.x)/2,z:(a.z+b.z)/2});
 const northFace=north&&p.v<11,pa=hthLocal(a),pb=hthLocal(b);
 const eastFace=(role==='podium'||role==='tower')&&pa.u>20&&pb.u>30&&pa.v<11&&pb.v>30&&pb.v<45;
 return{northFace,eastFace,role,count:eastFace?6:northFace&&(role==='podium'||role==='tower')?3:Math.max(1,Math.round(length/3.25)),atrium:role==='podium'&&p.u>-2&&p.u<2.5&&p.v>40&&p.v<55};
}
// Endpoints fitted to the two independently mapped shells, not georeferenced
// drawing coordinates. The source's 31.110 m dimension remains separate.
export const HTH_BRIDGE={a:{x:711.1,z:-65.7},b:hthPoint(1.1,60),width:3.2,clearWidth:2.8,plannedSpan:31.11,westFloor:65.53,eastFloor:65.2,roof:68.773,soffit:64.702};
const view=hthPoint(32,-17),target=hthPoint(15,35);
export const HTH_VIEW={id:'health-translation-hub',name:'Health Translation Hub',code:'C29',kind:'building',...view,heading:Math.atan2(target.x-view.x,view.z-target.z),pitch:.55,showSign:false,description:'C29 · Completed 2025. Stepped research tower and sculpted white window hoods. Public 2023 planned parapet RL125.07 m AHD; later revised elevations and as-built levels unverified. Detailed geometry reconstructed from Architectus photographs.'};

// Ratios run NW→NE (+u), reversing photo-left→right when looking south.
// Podium row0 is L2→L3; tower row6 is the taller top band in the model.
export function hthNorthBays(length,row,role){
 const stations=role==='tower'?(row%2?[0,.40,.81,1]:[0,.28,.65,1]):(row%2?[0,.40,.82,1]:[0,.25,.62,1]);
 return stations.slice(0,-1).map((t,i)=>({start:t*length,width:(stations[i+1]-t)*length}));
}

// Completed aerial: six groups on these two angled eastern segments only,
// including the narrow southern bend opening. Alternation is observed;
// these station fractions compensate visually for perspective, not survey.
export function hthEastBays(length,row){
 const stations=row%2?[0,.22,.42,.61,.78,.94,1]:[0,.14,.33,.52,.71,.92,1];
 return stations.slice(0,-1).map((t,i)=>({start:t*length,width:(stations[i+1]-t)*length}));
}
