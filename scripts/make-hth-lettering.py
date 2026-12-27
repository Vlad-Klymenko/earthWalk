"""Create the small outline subset used by HTH's fitted exterior lettering.
Requires fontTools and the freely licensed system DejaVu Sans font.
The derived subset is named Earthwalk Lettering; see dist/vendor/earthwalk-lettering-LICENSE.txt.
"""
import json,pathlib
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen
root=pathlib.Path(__file__).resolve().parents[1]
font=TTFont('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'); gs=font.getGlyphSet(); cmap=font.getBestCmap()
class Outline(BasePen):
 def __init__(self): super().__init__(gs); self.rings=[]
 def _moveTo(self,p): self.rings.append([p])
 def _lineTo(self,p): self.rings[-1].append(p)
 def _qCurveToOne(self,c,p):
  a=self._getCurrentPoint()
  for i in range(1,7):
   t=i/6; self.rings[-1].append(tuple((1-t)**2*a[k]+2*(1-t)*t*c[k]+t*t*p[k] for k in (0,1)))
 def _curveToOne(self,c,d,p):
  a=self._getCurrentPoint()
  for i in range(1,9):
   t=i/8; self.rings[-1].append(tuple((1-t)**3*a[k]+3*(1-t)**2*t*c[k]+3*(1-t)*t*t*d[k]+t**3*p[k] for k in (0,1)))
 def _closePath(self):
  r=self.rings[-1]
  if r[0]==r[-1]:r.pop()
cap=font['glyf'][cmap[ord('H')]].yMax
glyphs={}
for ch in sorted(set('UNSW HEALTH TRANSLATION HUB')):
 name=cmap[ord(ch)]; pen=Outline(); gs[name].draw(pen)
 glyphs[ch]={'advance':round(gs[name].width/cap,6),'rings':[[[round(x/cap,6),round(y/cap,6)] for x,y in ring] for ring in pen.rings]}
(root/'dist/hth-lettering.js').write_text('// Earthwalk Lettering: fitted DejaVu Sans outline subset, not the proprietary UNSW typeface.\n// License: vendor/earthwalk-lettering-LICENSE.txt; regenerate with scripts/make-hth-lettering.py.\nexport const HTH_LETTERING='+json.dumps(glyphs,separators=(',',':'))+';\n')
license=pathlib.Path('/usr/share/doc/fonts-dejavu-core/copyright').read_text().split('Files: debian/*')[0]
(root/'dist/vendor/earthwalk-lettering-LICENSE.txt').write_text('Earthwalk Lettering is a flattened outline subset derived from DejaVu Sans.\n\n'+license)
