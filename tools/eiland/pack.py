"""Maakt van de Blender-plaatjes (out/) kleine webp-bestanden voor de app (map eiland/ in de hoofdmap)."""
from PIL import Image; import os,shutil,sys
os.chdir(os.path.dirname(os.path.abspath(__file__)))
o='../../eiland/'
import json, glob
from PIL import ImageFilter, ImageEnhance
def sv(src,dst,size=None,q=86):
    if not os.path.exists(src): print('mist',src); return
    im=Image.open(src)
    if size: im=im.resize(size,Image.LANCZOS)
    im.save(o+dst,'WEBP',quality=q,method=6)
# het eiland: liggend (l) en staand (p), met masker, kruin van de apenpalm en kustlijn
for v in 'lp':
    sv(f'out/eiland-{v}-plate.png',f'{v}.webp')
    if not os.path.exists(f'out/eiland-{v}.json'): continue
    Image.open(f'out/eiland-{v}-mask.png').getchannel('A').convert('L').save(o+f'{v}-masker.webp','WEBP',quality=60,method=6)
    k=Image.open(f'out/eiland-{v}-kruin.png'); box=k.getchannel('A').point(lambda a:255*(a>8)).getbbox(); k.crop(box).save(o+f'{v}-kruin.webp','WEBP',quality=88,method=6)
    d=json.load(open(f'out/eiland-{v}.json')); d['kruin']=[round(q/112-d['size'][i%2]/2,3) for i,q in enumerate(box)]
    json.dump(d,open(o+f'{v}.json','w'),separators=(',',':'))
def strook(naam):
    fr=[Image.open(f) for f in sorted(glob.glob(f'out/{naam}-[0-9][0-9].png'))]
    if not fr: return
    w,h=fr[0].size; per=(len(fr)+1)//2 if naam!='krab' else len(fr); S=Image.new('RGBA',(w*per,h*-(-len(fr)//per)))
    for i,f in enumerate(fr):
        f.putalpha(f.getchannel('A').point(lambda a:0 if a<20 else min(255,int((a-20)*255/235)))); S.paste(f,(i%per*w,i//per*h))   # < 20 = ruis van de schaduwvanger
    S.save(o+naam+'.webp','WEBP',quality=86,method=6)
for n in('krab','aap','aapje'): strook(n)
# onder water: iets waziger en gemengd met de kleur van de zee
def onder(naam,kleur,mix,blur):
    if not os.path.exists(f'out/{naam}.png'): return
    im=Image.open(f'out/{naam}.png'); a=im.getchannel('A').filter(ImageFilter.GaussianBlur(blur)); c=im.convert('RGB').filter(ImageFilter.GaussianBlur(blur))
    c=ImageEnhance.Color(c).enhance(1.5); c=Image.blend(c,Image.new('RGB',im.size,kleur),mix); c.putalpha(a); c.save(o+naam+'.webp','WEBP',quality=88,method=6)
onder('vis-0','#4fe0dc',.15,1.4); onder('vis-1','#4fe0dc',.15,1.4); onder('haai','#1a86bd',.36,1.2)
# alleen het bord, voor 6x6 en 10x10 (8x8 zit al in het eiland): 8,08 x 8,08 vakjes uit het midden
for n in(6,10):
    if os.path.exists(f'out/eiland-bord-{n}.png'):
        im=Image.open(f'out/eiland-bord-{n}.png'); w,h=im.size; a,b=4.04*112,4.04*112*.8660254; im.crop((round(w/2-a),round(h/2-b),round(w/2+a),round(h/2+b))).save(o+f'bord-{n}.webp','WEBP',quality=86,method=6)
for k in('w','b','wk','bk','s'): sv(f'out/eiland-{k}.png',f'stuk-{k}.webp',q=88)
for p in('sta','juich'): sv(f'out/dammie-{p}.png',f'dammie-{p}.webp',q=88)
print({f:os.path.getsize(o+f)//1024 for f in sorted(os.listdir(o))}, sum(os.path.getsize(o+f) for f in os.listdir(o))//1024)
