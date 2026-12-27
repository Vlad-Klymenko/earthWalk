import {pavilionGeometry} from './pavilion-data.js?v=65b1482a2c1b';
import {PAVILION_BALCONY,PAVILION_LANDING} from './pavilion-parts.js?v=65b1482a2c1b';
export function pavilionDeckPatches(g=pavilionGeometry()){
 return [...PAVILION_BALCONY,...PAVILION_LANDING].map(p=>({...p,minimumY:g.floorRL-.42,heightAt:()=>g.floorRL+.02}));
}
