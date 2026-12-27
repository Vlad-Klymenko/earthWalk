import {campusTerrainHeight as existingTerrain} from './electrical-landscape.js?v=c21f94edc6ac';
import {spiralGroundHeight} from './spiral-data.js?v=c21f94edc6ac';

// The source NSW grid is unchanged. Only the explicitly bounded Grad Shop
// lower passage / approach is reconstructed beneath the coarse terrain.
export function campusTerrainHeight(x,z){return spiralGroundHeight(x,z)??existingTerrain(x,z);}
