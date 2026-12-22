import sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
f=TTFont(sys.argv[1]); gs=f.getGlyphSet(); cm=f.getBestCmap(); u=f['head'].unitsPerEm
def path(t,size,x,y,track=0):
    s=size/u; p=SVGPathPen(gs,lambda v:f"{v:.1f}".rstrip('0').rstrip('.'))
    for c in t:
        g=gs[cm[ord(c)]]; g.draw(TransformPen(p,(s,0,0,-s,x,y))); x+=g.width*s+track
    return p.getCommands(),x-track
w=path("LE REFRAIN !",150,0,0,3)[1]; W=w+120
a=path("LE REFRAIN !",150,60,262,3)[0]; w2=path("À TOI",92,0,0,5)[1]; b=path("À TOI",92,(W-w2)/2,92,5)[0]
print(f"export const LW={W:.0f},LH=316,ATOI='{b}',REFRAIN='{a}',ATOI_X={(W-w2)/2:.0f},ATOI_W={w2:.0f};")
