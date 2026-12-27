import {campusTerrainHeight as existingTerrain} from './electrical-landscape.js?v=1ccd9d7ad9ab';
import {spiralGroundHeight} from './spiral-data.js?v=1ccd9d7ad9ab';

// The source NSW grid is unchanged. Only the explicitly bounded Grad Shop
// lower passage / approach is reconstructed beneath the coarse terrain.
export function campusTerrainHeight(x,z){return spiralGroundHeight(x,z)??existingTerrain(x,z);}
