from PIL import Image; import os,shutil,sys
os.chdir(os.path.dirname(os.path.abspath(__file__)))
o='../../proef/eiland/img/'; tot=0
def sv(src,dst,size=None,q=84):
    if not os.path.exists(src): print('mist',src); return
    im=Image.open(src)
    if size: im=im.resize(size,Image.LANCZOS)
    im.save(o+dst,'WEBP',quality=q,method=6)
for w in('hout','eiland','ruimte'):
    if w!='eiland': sv(f'out/{w}-plate.png',f'{w}.webp')
    for k in('w','b','wk','bk','s'): sv(f'out/{w}-{k}.png',f'{w}-{k}.webp',q=88)
# het levende eiland: liggend (l) en staand (p), met masker, kruin van de apenpalm en kustlijn
import json, glob
for v in 'lp':
    sv(f'out/eiland-{v}-plate.png',f'eiland-{v}.webp',q=86)
    if not os.path.exists(f'out/eiland-{v}.json'): continue
    Image.open(f'out/eiland-{v}-mask.png').getchannel('A').convert('L').save(o+f'eiland-{v}-masker.webp','WEBP',quality=60,method=6)
    k=Image.open(f'out/eiland-{v}-kruin.png'); box=k.getchannel('A').point(lambda a:255*(a>8)).getbbox(); k.crop(box).save(o+f'eiland-{v}-kruin.webp','WEBP',quality=88,method=6)
    d=json.load(open(f'out/eiland-{v}.json')); d['kruin']=[round(q/k.width*21-(10.5 if i%2==0 else 7.5),3) for i,q in enumerate(box)]
    json.dump(d,open(o+f'eiland-{v}.json','w'),separators=(',',':'))
def strook(naam):
    fr=[Image.open(f) for f in sorted(glob.glob(f'out/{naam}-[0-9][0-9].png'))]
    if not fr: return
    w,h=fr[0].size; per=(len(fr)+1)//2 if naam!='krab' else len(fr); S=Image.new('RGBA',(w*per,h*-(-len(fr)//per)))
    for i,f in enumerate(fr):
        f.putalpha(f.getchannel('A').point(lambda a:0 if a<20 else min(255,int((a-20)*255/235)))); S.paste(f,(i%per*w,i//per*h))   # < 20 = ruis van de schaduwvanger
    S.save(o+naam+'.webp','WEBP',quality=86,method=6)
for n in('krab','aap','aapje'): strook(n)
# onder water: iets waziger en gemengd met de kleur van de zee
from PIL import ImageFilter, ImageEnhance
def onder(naam,kleur,mix,blur):
    if not os.path.exists(f'out/{naam}.png'): return
    im=Image.open(f'out/{naam}.png'); a=im.getchannel('A').filter(ImageFilter.GaussianBlur(blur)); c=im.convert('RGB').filter(ImageFilter.GaussianBlur(blur))
    c=ImageEnhance.Color(c).enhance(1.5); c=Image.blend(c,Image.new('RGB',im.size,kleur),mix); c.putalpha(a); c.save(o+naam+'.webp','WEBP',quality=88,method=6)
onder('vis-0','#4fe0dc',.15,1.4); onder('vis-1','#4fe0dc',.15,1.4); onder('haai','#1a86bd',.36,1.2)
if os.path.exists('out/kaart-plate.png'): sv('out/kaart-plate.png','kaart.webp'); shutil.copy('out/kaart.json',o)
for p in('sta','juich'): sv(f'out/dammie-{p}.png',f'dammie-{p}.webp',q=88)
print({f:os.path.getsize(o+f)//1024 for f in sorted(os.listdir(o))}, sum(os.path.getsize(o+f) for f in os.listdir(o))//1024)
