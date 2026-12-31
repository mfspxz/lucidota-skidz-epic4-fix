import json, re, sys
from PIL import Image, ImageDraw
ROOT='/home/hatch/workspace/skidzontheblock/client/'
ops=json.load(open(sys.argv[1] if len(sys.argv)>1 else '/home/hatch/workspace/skidzontheblock/receipts/visual-2026-12-31/frame-ops.json'))
out=sys.argv[2] if len(sys.argv)>2 else '/home/hatch/workspace/skidzontheblock/receipts/visual-2026-12-31/frame.png'
img=Image.new('RGBA',(960,540),(0,0,0,255)); d=ImageDraw.Draw(img,'RGBA')
def blend(draw_fn):
    global img,d
    ov=Image.new('RGBA',(960,540),(0,0,0,0)); od=ImageDraw.Draw(ov,'RGBA'); draw_fn(od)
    img.alpha_composite(ov); d=ImageDraw.Draw(img,'RGBA')
cache={}
import sys; sys.path.insert(0,'/home/hatch/workspace/skidzontheblock/receipts/visual-2026-12-31'); from svg_patch import render_svg
def color(s,alpha=1):
    if not isinstance(s,str): return (255,0,255,255)
    m=re.match(r'#([0-9a-f]{6})',s)
    if m: h=m.group(1); return (int(h[0:2],16),int(h[2:4],16),int(h[4:6],16),int(255*alpha))
    m=re.match(r'rgba?\(([^)]+)\)',s)
    if m:
        p=[float(x) for x in m.group(1).split(',')]
        a=p[3] if len(p)>3 else 1
        return (int(p[0]),int(p[1]),int(p[2]),int(255*a*alpha))
    return (200,200,200,int(255*alpha))
def scr(o,x,y): t=o['t']; return (t['x']+x*t['sx'], t['y']+y*t['sy'])
stats={'drawImage_onscreen':0,'drawImage_painted':0,'fillRect_onscreen':0}
for o in ops:
    t=o['t']
    if o['op']=='fillRect':
        if o['style']=='[object Object]': continue  # gradient light pool, transparent in browser
        x,y=scr(o,o['x'],o['y']); w,h=o['w']*t['sx'],o['h']*t['sy']
        if x+w<0 or y+h<0 or x>960 or y>540: continue
        stats['fillRect_onscreen']+=1
        blend(lambda od: od.rectangle([min(x,x+w),min(y,y+h),max(x,x+w),max(y,y+h)],fill=color(o['style'],o.get('alpha',1))))
    elif o['op'] in ('fill','stroke') and o.get('path'):
        pts=[]
        for seg in o['path']:
            if seg[0] in ('m','l'): pts.append(scr(o,seg[1],seg[2]))
            elif seg[0]=='r':
                x,y=scr(o,seg[1],seg[2]); blend(lambda od: od.rectangle([x,y,x+seg[3]*t['sx'],y+seg[4]*t['sy']],fill=color(o['style'],o.get('alpha',1))))
            elif seg[0] in ('a','e'):
                x,y=scr(o,seg[1],seg[2]); rx=abs(seg[3]*t["sx"]); ry=abs((seg[4] if len(seg)>4 else seg[3])*t["sy"])
                blend(lambda od: od.ellipse([x-rx,y-ry,x+rx,y+ry],fill=color(o['style'],o.get('alpha',1))))
        if len(pts)>=3 and o['op']=='fill': blend(lambda od: od.polygon(pts,fill=color(o['style'],o.get('alpha',1))))
        elif len(pts)>=2: blend(lambda od: od.line(pts,fill=color(o['style'],o.get('alpha',1)),width=2))
    elif o['op']=='drawImage':
        a=o['args']
        if len(a)>=8: x,y,w,h=a[4],a[5],a[6],a[7]
        elif len(a)>=4: x,y,w,h=a[:4]
        elif len(a)>=2: x,y,w,h=a[0],a[1],o['nw'],o['nh']
        else: continue
        sx,sy=scr(o,x,y); sw,sh=w*t['sx'],h*t['sy']
        if sx+sw<0 or sy+sh<0 or sx>960 or sy>540 or sw<=0 or sh<=0: continue
        stats['drawImage_onscreen']+=1
        src=o['src']
        if src=='(canvas)': continue  # relief overlay: semi-transparent, note separately
        if src not in cache:
            try: cache[src]=render_svg(ROOT+src) if src.endswith('.svg') else Image.open(ROOT+src).convert('RGBA')
            except Exception: cache[src]=None
        im=cache[src]
        if im is None: continue
        im2=im.resize((max(1,int(abs(sw))),max(1,int(abs(sh)))))
        img.alpha_composite(im2,(int(sx),int(sy))); d=ImageDraw.Draw(img,'RGBA')
        stats['drawImage_painted']+=1
    elif o['op']=='fillText':
        x,y=scr(o,o['x'],o['y'])
        if 0<=x<960 and 0<=y<540: d.text((x,y),o['text'][:40],fill=color(o['style']))
img.convert('RGB').save(out)
# pixel stats
px=img.convert('RGB')
colors=px.getcolors(960*540)
print(out, stats, 'unique_colors', len(colors) if colors else '>max')
