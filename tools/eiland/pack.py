from PIL import Image; import os,shutil,sys
os.chdir(os.path.dirname(os.path.abspath(__file__)))
o='../../proef/eiland/img/'; tot=0
def sv(src,dst,size=None,q=84):
    if not os.path.exists(src): print('mist',src); return
    im=Image.open(src)
    if size: im=im.resize(size,Image.LANCZOS)
    im.save(o+dst,'WEBP',quality=q,method=6)
for w in('hout','eiland','ruimte'):
    sv(f'out/{w}-plate.png',f'{w}.webp')
    for k in('w','b','wk','bk','s'): sv(f'out/{w}-{k}.png',f'{w}-{k}.webp',q=88)
sv('out/kaart-plate.png','kaart.webp'); shutil.copy('out/kaart.json',o)
for p in('sta','juich'): sv(f'out/dammie-{p}.png',f'dammie-{p}.webp',q=88)
print({f:os.path.getsize(o+f)//1024 for f in sorted(os.listdir(o))}, sum(os.path.getsize(o+f) for f in os.listdir(o))//1024)
