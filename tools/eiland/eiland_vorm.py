"""De vorm van Dammies eiland, op één plek: het 3D-beeld en de golven gebruiken allebei deze kustlijn.
Alles in bordmaat: 1 vakje = 1, midden van het bord = (0,0), y omhoog, z omhoog."""
import json, math, os
import numpy as np
SEA=-.9
def smin(a,b,k):
    h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def circ(x,y,cx,cy,r,sx=1,sy=1): return (np.hypot((x-cx)/sx,(y-cy)/sy)-r)*min(sx,sy)
BEELD={'l':(21,15),'p':(16,21)}   # breedte x hoogte van het plaatje, in vakjes
LAYOUT={
 'l':dict(rand=1.25,land=[(-6.7,-.9,1.35,1.15,1),(5.6,-.6,1.0,1,2.2),(5.7,-3.6,1.1),(-6.2,-6.9,1.2,1.5,1)],baai=(-6.9,-4.0,1.25,1.2,1),
   palm=(5.55,-1.7,2.9,(.25,3.1),.8,1), palmen=[(8.6,5.4,2.2,(.6,.2),1,3)],
   rotsen=[(-8.3,1.9,.42),(-7.75,1.65,.25),(8.6,2.6,.6),(-9.6,-5.4,.6),(7.3,-5.6,.4),(-5.2,6.6,.4)],
   kist=(5.6,-3.7), kistdraai=-14, sterren=[(-5.35,1.5,-.24,.24,'#ff5d86',1),(5.35,3.6,-.24,.26,'#ffb23e',.5),(3.0,-5.15,-.2,.24,'#ff7a4d',.3)],
   schelpen=[(-5.3,-1.9,'#ffd3dd'),(-5.15,-2.3,'#e8d4ff'),(5.2,2.9,'#ffffff')],
   kaal=lambda side,u:(side==3 and -2.8<u<.6) or (side==2 and u<-1.2) or side==1),
 'p':dict(rand=1.25,land=[(-5.8,.6,1.3,1,1.5),(3.4,-5.6,1.35,1.3,1),(1,-5.3,.9,2.2,1),(-4.1,-10.7,1.5,1.7,.9)],baai=(-4.6,-6.0,1.15,1.7,1),
   palm=(-5.7,.2,2.9,(-.2,3.1),.8,1), palmen=[(9.6,5.4,2.2,(.6,.2),1,3)],
   rotsen=[(8.4,.4,.4),(-8.6,.4,.5),(5.2,-9.4,.4),(4.6,-9.75,.25),(-7.6,-4.2,.4),(8.6,-2,.6)],
   kist=(3.3,-6.0), kistdraai=-12, sterren=[(-2.6,5.2,-.2,.26,'#ff5d86',1),(5.15,1.5,-.24,.22,'#ffb23e',.5),(-5.1,-2.9,-.3,.22,'#ff7a4d',.3)],
   schelpen=[(-4.95,-1.2,'#ffd3dd'),(-5.1,-1.6,'#e8d4ff'),(-2.2,-10.4,'#ffffff')],
   kaal=lambda side,u:(side==3 and -2<u<3.4) or side==1),
}
def shore(x,y,v):
    """afstand tot de waterlijn: < 0 is land, > 0 is zee"""
    L=LAYOUT[v]; a=np.arctan2(y,x)
    d=np.hypot(np.maximum(np.abs(x)-4.2,0),np.maximum(np.abs(y)-4.2,0))+np.minimum(np.maximum(np.abs(x)-4.2,np.abs(y)-4.2),0)
    d=d-(L['rand']+.17*np.sin(a*3+1)+.13*np.sin(a*5+2)+.07*np.sin(a*9))
    for c in L['land']: d=smin(d,circ(x,y,*c),.9)
    b=circ(x,y,*L['baai']); d=-smin(-d,b,.7)
    return d+.05*np.sin(x*2.3+y*1.1)+.04*np.sin(y*3.1-x*.7)
def height(x,y,v):
    d=shore(x,y,v); return np.where(d<0,SEA+.76*(1-np.exp(np.minimum(d,0)/.55)),SEA-.9*d)+.025*np.sin(x*3+np.sin(y*2))*np.clip(-d,0,1)
def export(v,palm,out):
    """Voor de app: per punt van het beeld (8 metingen per vakje) de afstand tot het water, en waar de palmstam loopt."""
    C,S=math.cos(math.radians(30)),.5; bw,bh=BEELD[v]; W,H=bw*8+1,bh*8+1
    sx,sy=np.meshgrid(np.linspace(-bw/2,bw/2,W),np.linspace(bh/2,-bh/2,H)); D=np.full(sx.shape,9.); done=np.zeros(sx.shape,bool)
    for z in np.arange(.1,SEA-.0001,-.005):
        y=(sy-z*S)/C; hit=~done&((height(sx,y,v)>=z)|(z<=SEA+.004)); D=np.where(hit,shore(sx,y,v),D); done|=hit
    pts=[[round(p[0],3),round(-(p[1]*C+p[2]*S),3)] for p in palm]
    json.dump(dict(size=[bw,bh],w=W,h=H,d=[int(q) for q in np.clip(np.round(D*100),-400,400).reshape(-1)],palm=pts),open(os.path.join(out,f'eiland-{v}.json'),'w'),separators=(',',':'))
