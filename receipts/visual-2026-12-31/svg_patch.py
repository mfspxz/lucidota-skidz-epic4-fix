import re
from PIL import Image, ImageDraw
def render_svg(path, size=256):
    s=open(path).read()
    im=Image.new('RGBA',(size,size),(0,0,0,0)); d=ImageDraw.Draw(im,'RGBA')
    vb=re.search(r'viewBox="([\d. ]+)"',s); W=float(vb.group(1).split()[2]) if vb else 32
    k=size/W
    def col(c):
        m=re.match(r'#([0-9a-f]{6})',c or '')
        return tuple(int(m.group(1)[i:i+2],16) for i in (0,2,4))+(255,) if m else (200,200,200,255)
    for m in re.finditer(r'<rect ([^>]+)/>',s):
        a=dict(re.findall(r'(\w+)="([^"]+)"',m.group(1)))
        x,y,w,h=[float(a.get(q,0))*k for q in ('x','y','width','height')]
        d.rectangle([x,y,x+w,y+h],fill=col(a.get('fill')))
    for m in re.finditer(r'<path fill="([^"]+)" d="([^"]+)"',s):
        fill,dd=col(m.group(1)),m.group(2)
        # tokenise M/h/v/H/V/z with numbers, fill polygon per subpath approx as rects for h/v runs
        toks=re.findall(r'[MmhvHVzZ]|-?\d+\.?\d*',dd); i=0; x=y=0; pts=[]
        def flush():
            if len(pts)>=3: d.polygon(pts,fill=fill)
        while i<len(toks):
            t=toks[i]
            if t in 'Mm': flush(); pts=[]; x,y=float(toks[i+1])*k,float(toks[i+2])*k; pts.append((x,y)); i+=3
            elif t=='h': x+=float(toks[i+1])*k; pts.append((x,y)); i+=2
            elif t=='v': y+=float(toks[i+1])*k; pts.append((x,y)); i+=2
            elif t=='H': x=float(toks[i+1])*k; pts.append((x,y)); i+=2
            elif t=='V': y=float(toks[i+1])*k; pts.append((x,y)); i+=2
            elif t in 'zZ': flush(); pts=[]; i+=1
            else: i+=1
        flush()
    return im
