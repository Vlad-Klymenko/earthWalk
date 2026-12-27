import {campusTerrainHeight as existingTerrain} from './electrical-landscape.js?v=d275b9dde48f';
import {spiralGroundHeight} from './spiral-data.js?v=d275b9dde48f';

// The source NSW grid is unchanged. Only the explicitly bounded Grad Shop
// lower passage / approach is reconstructed beneath the coarse terrain.
export function campusTerrainHeight(x,z){return spiralGroundHeight(x,z)??existingTerrain(x,z);}
