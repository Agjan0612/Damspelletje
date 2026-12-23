# lessenkaart: vijf eilanden, elk met een eigen sfeer
IS=[(-8.6,-4.2,3.3,'strand'),(-3.4,3.6,3.3,'bos'),(1.2,-4.4,3.2,'berg'),(5.6,3.2,3.1,'snoep'),(9.7,-3.9,2.9,'kasteel')]
G={'strand':('#ffe6ad','#ffdf9a'),'bos':('#ffe6ad','#7fd06a'),'berg':('#d9d3cb','#9fc98a'),'snoep':('#ffe3ef','#ffb3d4'),'kasteel':('#ffe6ad','#8ed672')}
NX,NY=620,480; X=np.linspace(-15,15,NX); Y=np.linspace(-12,12,NY); xx,yy=np.meshgrid(X,Y)
best=np.full(xx.shape,9.); col=np.zeros((*xx.shape,3)); hh=np.full(xx.shape,-3.)
for i,(x,y,r,k) in enumerate(IS):
    a=np.arctan2(yy-y,xx-x); R=r*(1+.09*np.sin(a*3+i*2)+.06*np.sin(a*5+i)+.03*np.sin(a*9)); t=np.hypot(xx-x,(yy-y)*1.05)/R
    m=t<best; best=np.where(m,t,best)
    sand,top=[np.array(lin(c)) for c in G[k]]; g=np.clip((.86+.03*np.sin(a*17)-t)/.05,0,1)[...,None]
    hh=np.where(m,-.95*np.clip(t,0,2.5)**4+.28*np.clip((.86-t)/.06,0,1),hh); col=np.where(m[...,None],sand*(1-g)+top*g,col)
def vmesh(z,c,mt):
    v=np.stack([xx,yy,z],-1).reshape(-1,3); f=[(j*NX+i,j*NX+i+1,(j+1)*NX+i+1,(j+1)*NX+i) for j in range(NY-1) for i in range(NX-1)]
    o=mesh('g',v,f,mt); at=o.data.color_attributes.new('c','FLOAT_COLOR','POINT'); at.data.foreach_set('color',np.concatenate([c,np.ones((*c.shape[:2],1))],-1).reshape(-1).astype('f'))
    vc=mt.node_tree.nodes.new('ShaderNodeVertexColor'); vc.layer_name='c'; mt.node_tree.links.new(vc.outputs[0],mt.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
vmesh(np.maximum(hh,-2),col,mat('land',rough=.85))
t=best; ang=np.arctan2(yy,xx); wob=.03*np.sin(xx*4+yy*1.5)+.025*np.sin(yy*6-xx*2)
c0,c1,c2=[np.array(lin(c)) for c in('#9df3e0','#2fd0d2','#1391cf')]
k=np.clip((t-.95)/.25,0,1)[...,None]; k2=np.clip((t-1.2)/.7,0,1)[...,None]; sc=(c0*(1-k)+c1*k)*(1-k2)+c2*k2
fo=np.maximum(np.exp(-((t+wob-.985)/.018)**2),.7*np.exp(-((t+wob*1.6-1.1)/.012)**2)*(np.sin(xx*3)+np.sin(yy*4)>-.4)); sc=sc*(1-fo[...,None])+fo[...,None]
vmesh(-.88+.02*np.sin(xx*2.2+yy)+.015*np.sin(yy*3.1-xx*1.3),sc,mat('sea',rough=.12,coat=.6))
Z=.28; wood=noisy(mat('wd',rough=.55),[(.3,'#c98449'),(.7,'#8a4d22')],(1.2,9,9),'wood',bump=.2)
# strand
for a in((-10.9,-3.2,2.0,(-.4,.3),.85,1),(-10.2,-2.5,1.6,(.3,.4),.7,2),(-6.2,-5.7,1.5,(.4,-.1),.7,3)): palm(*a)
box((-8.0,-2.0,Z),(.9,.6,.5),wood,.05,(0,0,12)); 
# bos: ronde bomen en dennen
def tree(x,y,s,i):
    lathe([(1e-4,0),(.13*s,0),(.1*s,.7*s),(1e-4,.7*s)],trunk,(x,y,Z-.1),20)
    if i%3: 
        for (dx,dy,dz,r) in((0,0,1.05,.55),(.32,.1,.85,.36),(-.3,-.08,.88,.38),(.02,-.25,.8,.34)): rock((x+dx*s,y+dy*s,Z+dz*s),r*s,leafs[i%2],i*7+int(r*50),.9)
    else:
        for q in range(4): lathe([(1e-4,.62),(.1,.5),(.58-.12*q,0),(1e-4,.06)],leafs[0],(x,y,Z+(.35+q*.34)*s),28).scale=(s,)*3
r3=random.Random(4)
for i,(x,y) in enumerate(((-5.5,4.4),(-5.0,5.2),(-4.0,5.7),(-2.9,5.8),(-1.9,5.3),(-1.0,4.6),(-5.7,3.3),(-.8,3.5),(-3.4,3.9))): tree(x,y,r3.uniform(.85,1.15),i)
# berg met sneeuw
sn=mat('sn','#ffffff',.5,sss=.2); gm=noisy(mat('gm',rough=.85),[(.3,'#a89c94'),(.7,'#73686b')],(1.4,1.4,1.4),bump=.7)
for (x,y,r,h,sd) in((1.0,-3.0,1.35,2.5,1),(2.5,-3.4,1.0,1.7,2),(-.3,-3.5,.85,1.3,3)):
    rs=np.random.RandomState(sd); V=[];F=[];n=60;m_=26
    for j in range(m_):
        u=j/(m_-1)
        for i in range(n):
            a=2*math.pi*i/n; w=r*(1-u)**1.05*(1+.13*math.sin(a*5+sd+u*3)+.07*math.sin(a*9+u*8)); V.append((w*math.cos(a),w*math.sin(a),h*u+.05*math.sin(a*7+u*20)*(1-u)))
    for j in range(m_-1):
        for i in range(n): F.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i))
    o=mesh('mt',V,F,gm); o.data.materials.append(sn); o.location=(x,y,Z-.1)
    for p in o.data.polygons:
        j=p.index//n; i=p.index%n
        if j/(m_-1)>.56+.09*math.sin(i*6*math.pi/n*2+sd): p.material_index=1
# snoep
for i,(x,y,c,h) in enumerate(((3.6,4.3,'#ff5d86',1.4),(4.6,5.2,'#39c6e8',1.7),(7.5,4.6,'#ffb23e',1.5),(6.4,5.4,'#8d6bff',1.3))):
    lathe([(1e-4,0),(.05,0),(.05,h),(1e-4,h)],mat('stk','#ffffff',.3),(x,y,Z-.1),16)
    lathe([(1e-4,-.1),(.5,-.1)]+arc(.5,0,.1,.1,-90,90,8)+[(1e-4,.1)],mat('lo',c,.12,coat=1),(x,y,Z+h+.35),60,(65,0,0))
    pts=[(x+.055*a*math.cos(a),y-.1*.9-.055*a*math.sin(a)*.42,Z+h+.38+.055*a*math.sin(a)*.9) for a in np.linspace(.5,7.6,30)]; tube(pts,.035,mat('sw','#ffffff',.2,coat=1),res=3)
for x,y,c in((7.7,2.4,'#7be0a0'),(3.5,2.3,'#ffd34d'),(7.9,3.3,'#ff8fb8')): ball((x,y,Z+.15),.36,mat('gd',c,.15,coat=1,sss=.4),(1,1,.75))
# kasteel
wl=noisy(mat('wl',rough=.7),[(.3,'#f7ecd9'),(.7,'#d9c6a8')],(2,2,2),bump=.2); rf=mat('rf','#e8506a',.35,coat=.5); C=(9.8,-2.9)
box((C[0],C[1],Z+.55),(1.9,1.2,1.2),wl,.04)
for i in range(6): box((C[0]-.8+i*.32,C[1]-.55,Z+1.25),(.18,.16,.2),wl,.02)
box((C[0],C[1]-.6,Z+.35),(.5,.1,.8),wood,.04); ball((C[0],C[1]-.6,Z+.72),.26,wood,(1,.2,1))
for x,y,h in((-1.05,-.5,1.7),(1.05,-.5,1.7),(-1.05,.5,2.0),(1.05,.5,2.0),(0,.3,2.7)):
    lathe([(1e-4,0),(.36,0),(.34,h),(.41,h+.02),(.41,h+.16),(1e-4,h+.16)],wl,(C[0]+x,C[1]+y,Z-.1),40); lathe([(.47,0),(1e-4,.95)],rf,(C[0]+x,C[1]+y,Z+h+.04),40)
    ball((C[0]+x,C[1]+y,Z+h+1.0),.06,gold(),seg=16)
# rotsen in zee
for i,(x,y,r) in enumerate(((-12,3.4,.5),(-11.4,3.9,.3),(1.4,1.6,.4),(5.6,-6.3,.45),(11.3,3.8,.5),(-4.4,-6.4,.4))): rock((x,y,-.8),r,st,i)
# het pad: 20 schijven, met stapstenen ertussen
P=[(-10.6,-5.2),(-9.1,-6.2),(-7.5,-5.0),(-8.9,-3.7),(-5.1,1.9),(-3.2,1.35),(-1.7,2.4),(-3.3,3.0),(-.8,-5.3),(.7,-6.4),(2.3,-6.1),(3.4,-4.9),(1.2,-5.0),(4.1,1.1),(5.9,.95),(7.1,2.0),(5.3,2.9),(8.1,-4.7),(9.7,-5.8),(11.4,-4.8)]
import json; json.dump([[.5+x/26,.5-(y*math.cos(TILT)+(Z+.22)*.5)/(26*1330/2100)] for x,y in P],open(f'{OUT}/kaart.json','w'))
wh=noisy(mat('nw',rough=.22,coat=1,sss=.15),[(.35,'#fffdf6'),(.7,'#ffeed6')],(2,2,2)); nx=mat('nn','#ffc02e',.2,.6,coat=1); 
for i,p in enumerate(P):
    d=disc(nx if i==5 else wh,z=0); d.location=(*p,Z); d.scale=(1.25,)*3
    if i==5: lathe(arc(.72,.03,.05,.05,0,360,10),mat('hl','#fff3a8',emit=3),(*p,Z),64)
    if i<19:
        q=P[i+1]; L=math.dist(p,q); n=max(1,int(L/.52)-1)
        for j in range(1,n+1):
            u=j/(n+1)
            if L*u<.62 or L*(1-u)<.62: continue
            bend=.35*math.sin(u*math.pi)*(1 if i%2 else -1); x=p[0]+(q[0]-p[0])*u-(q[1]-p[1])/L*bend; y=p[1]+(q[1]-p[1])*u+(q[0]-p[0])/L*bend
            ix=int((x+15)/30*(NX-1)); iy=int((y+12)/24*(NY-1)); zz=max(-.84,hh[iy,ix]); lathe([(1e-4,0),(.13,0)]+arc(.13,.05,.05,.04,-90,90,6)+[(1e-4,.09)],mat('sp','#fff1cf' if zz>-.8 else '#e8d3b0',.6),(x,y,zz),20)
