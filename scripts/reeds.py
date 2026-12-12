# Draws src/app/marsh/reeds.svg: reeds, cattails, a far shore and dead trees, from a fixed seed.
# Usage: python3 scripts/reeds.py src/app/marsh/reeds.svg (then the colours were darkened by hand in the SVG).
import random, sys
random.seed(7)
W,H=1600,220
def reeds(n, hmin, hmax, colour, width):
    out=[]
    for _ in range(n):
        x=random.uniform(0,W); h=random.uniform(hmin,hmax); lean=random.uniform(-28,28)
        w=random.uniform(width*0.6,width*1.3)
        cx=x+lean*0.4; tx=x+lean
        out.append(f'<path d="M{x-w:.1f} {H} Q{cx:.1f} {H-h*0.55:.1f} {tx:.1f} {H-h:.1f} Q{cx+w*0.4:.1f} {H-h*0.5:.1f} {x+w:.1f} {H} Z" fill="{colour}"/>')
        if random.random()<0.22:
            # cattail head near the top
            hx=x+lean*0.85; hy=H-h*0.86
            out.append(f'<rect x="{hx-2.6:.1f}" y="{hy-14:.1f}" width="5.2" height="22" rx="2.6" fill="{colour}" transform="rotate({lean*0.6:.1f} {hx:.1f} {hy:.1f})"/>')
    return out
parts=[]
# far shore: low ridge and a few dead trees
pts=' '.join(f'{x},{H-40-18*__import__("math").sin(x/170)-10*__import__("math").sin(x/53):.1f}' for x in range(0,W+20,20))
parts.append(f'<polygon points="0,{H} {pts} {W},{H}" fill="#0f1a12" opacity="0.55"/>')
for x in (240, 980, 1390):
    parts.append(f'<path d="M{x} {H-50} L{x+3} {H-130} L{x-14} {H-160} M{x+2} {H-112} L{x+22} {H-140} L{x+30} {H-138} M{x+1} {H-90} L{x-18} {H-104}" stroke="#0f1a12" stroke-width="4" fill="none" stroke-linecap="round" opacity="0.6"/>')
parts+=reeds(70,50,120,'#0b140d',3)
parts+=reeds(90,30,170,'#060b07',4)
svg=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" preserveAspectRatio="none">'+''.join(parts)+'</svg>'
open(sys.argv[1],'w').write(svg)
