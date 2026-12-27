import {HILMER_FLOOR_TRIANGLES} from './hilmer-colonnade-parts.js?v=2bef74558025';
import {terrainHeight} from './terrain.js?v=2bef74558025';
import {HILMER_DETAIL} from './hilmer-facade-data.js?v=2bef74558025';
export function hilmerColonnadeHeight(x,z){
 for(const [a,b,c] of HILMER_FLOOR_TRIANGLES){const d=(b.z-c.z)*(a.x-c.x)+(c.x-b.x)*(a.z-c.z),u=((b.z-c.z)*(x-c.x)+(c.x-b.x)*(z-c.z))/d,v=((c.z-a.z)*(x-c.x)+(a.x-c.x)*(z-c.z))/d,w=1-u-v;if(u>=-1e-7&&v>=-1e-7&&w>=-1e-7)return u*a.y+v*b.y+w*c.y;}
 return terrainHeight(x,z)+HILMER_DETAIL.floorOffset;
}
