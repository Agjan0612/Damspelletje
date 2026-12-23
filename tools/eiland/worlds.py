from lib import *
W=sys.argv[1]; WHAT=sys.argv[2]; Q=float(sys.argv[3]) if len(sys.argv)>3 else 1
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'out')
s=reset(); rnd=random.Random(7)
gold=lambda: mat('gold','#ffc02e',.22,1)
# schijven per wereld
def piece_mats():
    if W=='hout':
        a=noisy(mat('pw',rough=.35,coat=.5),[(.3,'#fff3d9'),(.7,'#f0d6a4')],(2,14,2),'wood')
        b=noisy(mat('pb',rough=.3,coat=.6),[(.3,'#1d1310'),(.75,'#46302a')],(2,14,2),'wood')
    elif W=='eiland':
        a=noisy(mat('pw',rough=.22,coat=1,sss=.15),[(.35,'#fffdf6'),(.7,'#ffeed6')],(2,2,2))
        b=noisy(mat('pb',rough=.22,coat=1),[(.35,'#1c2230'),(.7,'#343d52')],(2,2,2))
    else:
        a=noisy(mat('pw',rough=.4,coat=.4),[(.3,'#e6e6f2'),(.6,'#ffffff')],(5,5,5),bump=.4); a.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value=(1,.97,.9,1); a.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=.28
        b=noisy(mat('pb',rough=.12,coat=1),[(.35,'#0b0c18'),(.7,'#23213f')],(3,3,3))
    return a,b
def lights():
    if W=='hout':
        bg('#fff1e0',.75); sun((38,-34,0),4.0,'#ffeac6',2)
    elif W=='eiland':
        bg('#bfe6ff',.75); sun((34,-34,0),4.2,'#fff0cf',4)
    else:
        bg('#6a5cff',.35); sun((36,-32,0),3.2,'#ffe9ff',5); area((7,3,6),6,420,'#2fd8ff'); area((-8,-5,5),6,260,'#ff5fc4')
if WHAT=='sprites':
    lights(); a,b=piece_mats(); g=gold(); gem=mat('gem','#ff4d6d',.1,coat=1)
    cam(1.7,int(340*Q),target=(0,.0,.15))
    def shot(name,build):
        old=set(bpy.data.objects); build(); new=[o for o in bpy.data.objects if o not in old]
        render(f'{OUT}/{W}-{name}.png',int(96*Q)+16,True)
        for o in new: bpy.data.objects.remove(o)
    def ring(z):
        if W=='ruimte': lathe([(.402,z+.085),(.412,z+.09),(.412,z+.11),(.402,z+.115)],mat('glow','#39e6ff',emit=5))
    shot('w',lambda:disc(a)); shot('b',lambda:(disc(b),ring(0)))
    shot('wk',lambda:(disc(a),disc(a,z=.205),crown(.41,g,gem,R=.185,h=.2,loc=(0,.17),rot=.3)))
    shot('bk',lambda:(disc(b),ring(0),disc(b,z=.205),ring(.205),crown(.41,g,gem,R=.185,h=.2,loc=(0,.17),rot=.3)))
    def sh():
        d=disc(a); d.visible_camera=False
        p=mesh('p',[(-3,-3,0),(3,-3,0),(3,3,0),(-3,3,0)],[(0,1,2,3)]); p.is_shadow_catcher=True
    shot('s',sh); sys.exit()
# ---- de wereld zelf
if W=='kaart':
    W='eiland'; lights(); W='kaart'; cam(26,(int(2100*Q),int(1330*Q)))
else: lights(); cam(21,(int(2352*Q),int(1680*Q)))
leafs=[noisy(mat('lf',rough=.45,coat=.2),[(.3,a),(.7,b)],(2,2,2)) for a,b in(('#3fbf5a','#239548'),('#63d15c','#35a850'))]
trunk=noisy(mat('tr',rough=.8),[(.3,'#c98d55'),(.7,'#94602f')],(3,3,14),bump=.6); coco=mat('co','#6d3f21',.6)
def palm(x,y,h,lean,s=1,seed=0):
    r=random.Random(seed); pts=[]
    for i in range(12):
        u=i/11; px=x+lean[0]*u**1.8; py=y+lean[1]*u**1.8; pz=-.7+h*u
        lathe([(1e-4,0),(.2*s*(1-.35*u),0),(.26*s*(1-.35*u),h/11*.9),(1e-4,h/11)],trunk,(px,py,pz),24,(-lean[1]*12*u,lean[0]*12*u,0)); pts=(px,py,pz+h/11)
    for i in range(9):
        a=2*math.pi*i/9+r.uniform(-.15,.15); L=(1.75+r.uniform(-.2,.2))*s; V=[];F=[];n=26
        for j in range(n):
            u=j/(n-1); rr=L*u; z=.35*s*math.sin(u*2.0)-1.15*s*u**2.3; w=.42*s*math.sin(min(1,u*1.12+.06)*math.pi)**.7*(1 if j%2 else .62)
            for sd in(-1,0,1): V.append((pts[0]+rr*math.cos(a)-sd*w*math.sin(a),pts[1]+rr*math.sin(a)+sd*w*math.cos(a),pts[2]+z-abs(sd)*w*.45))
        for j in range(n-1):
            for q in(0,1): F.append((j*3+q,(j+1)*3+q,(j+1)*3+q+1,j*3+q+1))
        o=mesh('leaf',V,F,leafs[i%2]); so=o.modifiers.new('s','SOLIDIFY'); so.thickness=.03
    for i in range(3): ball((pts[0]+.2*math.cos(i*2.1),pts[1]+.2*math.sin(i*2.1)-.1,pts[2]-.12),.16*s,coco,seg=24)
st=noisy(mat('st',rough=.8),[(.3,'#c9b9a8'),(.7,'#93857b')],(2,2,2),bump=.5)
if W=='hout':
    ml=noisy(mat('l',rough=.38,coat=.35),[(.25,'#f8e2b6'),(.55,'#eecb8f'),(.8,'#d9ab68')],(1.4,16,3),'wood',bump=.05)
    md=noisy(mat('d',rough=.36,coat=.4),[(.25,'#a4653a'),(.55,'#85492a'),(.8,'#5d2f1b')],(1.4,16,3),'wood',bump=.05)
    fr=noisy(mat('f',rough=.3,coat=.6),[(.25,'#7a3f22'),(.6,'#552815'),(.85,'#34160b')],(2.5,2.5,9),'wood',bump=.06)
    tiles(ml,md,gap=.012,bev=.02,jit=.004); frame(fr,bev=.13)
    inl=mat('inl','#e9b95a',.25,1)
    for q in(-1,1): box((0,q*4.16,.095),(8.45,.05,.02),inl,.005); box((q*4.16,0,.095),(.05,8.37,.02),inl,.005)
    for x in(-1,1):
        for y in(-1,1): box((x*4.32,y*4.32,.05),(.62,.62,.14),inl,.04); ball((x*4.32,y*4.32,.12),.1,inl,(1,1,.6),24)
    tb=noisy(mat('t',rough=.42,coat=.25),[(.2,'#f2dcbc'),(.5,'#e3c49a'),(.8,'#cba676')],(.5,9,1),'wood',bump=.08)
    for i in range(-7,8): box((0,i*1.7+.4,-.56),(40,1.67,.3),tb,.04)
    # raam: spijlen en bladeren die schaduw geven
    dirv=Vector((0,0,1)); dirv.rotate(Euler((math.radians(38),math.radians(-34),0))); k=Vector(dirv)*22
    bl=mat('blk','#000000')
    for x in(-10,-1.6,6.8,15): box((k.x+x,k.y,k.z),(.55,40,.1),bl,0).visible_camera=False
    for y in(-11,-.5,10): box((k.x,k.y+y,k.z),(60,.5,.1),bl,0).visible_camera=False
    rr=random.Random(5)
    for i in range(34):
        o=ball((k.x+rr.uniform(-13,-4),k.y+rr.uniform(2,12),k.z+rr.uniform(-2,2)),1,bl,(.9,.35,.03),12,(rr.uniform(-20,20),0,rr.uniform(0,180))); o.visible_camera=False
    # beker chocomel
    cer=mat('cer','#ff6f59',.18,coat=1); cof=noisy(mat('cho',rough=.25,coat=.4),[(.3,'#6b3a20'),(.6,'#8a4f2c')],(3,3,3))
    M=(6.35,3.6,-.41); lathe([(1e-4,0),(.72,0)]+arc(.72,.12,.12,.12,-90,0,6)+[(.88,1.2)]+arc(.83,1.2,.05,.05,0,180,6)+[(.76,.3),(1e-4,.25)],cer,M)
    lathe([(1e-4,1.0),(.79,1.0)],cof,M); tube([(M[0]+.82,M[1]-.1,M[2]+.95),(M[0]+1.35,M[1]-.2,M[2]+1.0),(M[0]+1.4,M[1]-.22,M[2]+.4),(M[0]+.82,M[1]-.1,M[2]+.25)],.1,cer)
    mm=mat('mm','#fff6ee',.7,sss=.3)
    for x,y in((-.25,.15),(.2,.3),(.1,-.25)): box((M[0]+x,M[1]+y,M[2]+1.04),(.3,.28,.24),mm,.08,(8,5,30*x*9))
    # koekjes op een bordje
    pl=mat('pl','#cfe8ee',.15,coat=1); P=(-6.5,-3.7,-.41)
    lathe([(1e-4,.05),(.8,.05),(1.2,.18),(1.24,.2),(1.22,.22),(.8,.1),(1e-4,.1)],pl,P)
    ck=noisy(mat('ck',rough=.8),[(.3,'#e8b26a'),(.7,'#b97835')],(5,5,5),bump=.6); chp=mat('chp','#3a1d10',.3)
    for i,(x,y,z) in enumerate(((-.3,.2,.2),(.38,-.12,.24),(-.02,-.35,.36))):
        ball((P[0]+x,P[1]+y,P[2]+z),.52,ck,(1,1,.22))
        for j in range(7): a=j*2.4+i; q=.12+.05*j; ball((P[0]+x+q*math.cos(a),P[1]+y+q*math.sin(a),P[2]+z+.1),.06,chp,seg=12)
    # krijtjes, blokken
    for i,(c,x,y,r) in enumerate((('#2f9be0',-6.6,3.9,24),('#ffb21f',-6.1,3.2,52),('#3fb56b',-7.0,2.9,5))):
        m1=mat('kr',c,.45); a=math.radians(r); o=lathe([(1e-4,0),(.05,0),(.14,.3),(.14,1.75),(.1,1.8),(1e-4,1.8)],m1,(x,y,-.27),24,(90,0,r)) 
    for c,x,y,z,r in(('#ffb21f',6.3,-3.6,-.05,14),('#3aa6d8',7.2,-3.1,-.05,-22),('#ef5b5b',6.6,-3.35,.67,33)):
        box((x,y,z),(.72,.72,.72),noisy(mat('bk',rough=.4,coat=.3),[(.3,c),(.8,c)],(2,2,2)),.08,(0,0,r))
elif W=='kaart':
    exec(open(os.path.join(os.path.dirname(__file__),'kaart.py')).read())
elif W=='eiland':
    # sokkel van zand: hoogte uit de afstand tot het bord
    N=260; X=np.linspace(-11,11,N); xx,yy=np.meshgrid(X,X)
    q=np.maximum(np.abs(xx)-4.2,0); p=np.maximum(np.abs(yy)-4.2,0); d=np.hypot(q,p)
    ang=np.arctan2(yy,xx); edge=1.55+.32*np.sin(ang*3+1)+.22*np.sin(ang*5+2)+.12*np.sin(ang*9)
    edge=edge+np.where((xx<-3)&(yy>2),1.1,0)*np.clip((-xx-3)/2,0,1)*np.clip((yy-2)/2,0,1)
    t=d/edge; hh=-.12-1.0*np.clip(t,0,3)**2.2; hh+=.03*np.sin(xx*3+np.sin(yy*2))*np.clip(1.2-t,0,1)
    v=np.stack([xx,yy,np.maximum(hh,-2.2)],-1).reshape(-1,3)
    f=[(j*N+i,j*N+i+1,(j+1)*N+i+1,(j+1)*N+i) for j in range(N-1) for i in range(N-1)]
    sand=noisy(mat('sand',rough=.9),[(.3,'#ffe6ad'),(.7,'#f6cf86')],(1.4,1.4,1.4),bump=.35,detail=10); mesh('isl',v,f,sand)
    # zee: ondiep = turkoois, diep = blauw, met schuimrand (kleur per punt)
    N=420; X=np.linspace(-13,13,N); xx,yy=np.meshgrid(X,X)
    q=np.maximum(np.abs(xx)-4.2,0); p=np.maximum(np.abs(yy)-4.2,0); d=np.hypot(q,p); ang=np.arctan2(yy,xx)
    edge=1.55+.32*np.sin(ang*3+1)+.22*np.sin(ang*5+2)+.12*np.sin(ang*9); edge=edge+np.where((xx<-3)&(yy>2),1.1,0)*np.clip((-xx-3)/2,0,1)*np.clip((yy-2)/2,0,1)
    t=d/edge; wob=.05*np.sin(xx*4+yy*1.5)+.04*np.sin(yy*6-xx*2)+.03*np.sin(xx*11+yy*7)
    c0,c1,c2=[np.array(lin(c)) for c in('#9df3e0','#2fd0d2','#1391cf')]
    k=np.clip((t-.9)/.55,0,1)[...,None]; k2=np.clip((t-1.4)/1.5,0,1)[...,None]
    col=(c0*(1-k)+c1*k)*(1-k2)+c2*k2
    foam=np.maximum(np.exp(-((t+wob-.93)/.035)**2),.75*np.exp(-((t+wob*1.6-1.17)/.025)**2)*(np.sin(ang*13)+np.sin(ang*7+1)>-.3)); foam=np.maximum(foam,.4*np.exp(-((t+wob*2-1.45)/.02)**2)*(np.sin(ang*9+2)>0))
    col=col*(1-foam[...,None])+foam[...,None]*1.0
    v=np.stack([xx,yy,-.9+.02*np.sin(xx*2.2+yy)+.015*np.sin(yy*3.1-xx*1.3)],-1).reshape(-1,3)
    f=[(j*N+i,j*N+i+1,(j+1)*N+i+1,(j+1)*N+i) for j in range(N-1) for i in range(N-1)]
    m=mat('sea',rough=.12,coat=.6); o=mesh('sea',v,f,m); at=o.data.color_attributes.new('c','FLOAT_COLOR','POINT'); at.data.foreach_set('color',np.concatenate([col,np.ones((*col.shape[:2],1))],-1).reshape(-1).astype('f'))
    nt=m.node_tree; vc=nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name='c'; nt.links.new(vc.outputs[0],nt.nodes['Principled BSDF'].inputs['Base Color'])
    tn=nt.nodes.new('ShaderNodeTexNoise'); tn.inputs['Scale'].default_value=1.6; tn.inputs['Detail'].default_value=3; bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.35; bp.inputs['Distance'].default_value=.25
    tcx=nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tcx.outputs['Object'],tn.inputs['Vector']); nt.links.new(tn.outputs[0],bp.inputs['Height']); nt.links.new(bp.outputs[0],nt.nodes['Principled BSDF'].inputs['Normal'])
    ml=noisy(mat('l',rough=.6),[(.3,'#fff0cd'),(.7,'#f3d7a0')],(2.5,2.5,2.5),bump=.12)
    md=noisy(mat('d',rough=.35,coat=.4),[(.3,'#2fa79a'),(.7,'#1c8286')],(2,2,2),bump=.1)
    fr=noisy(mat('f',rough=.55),[(.25,'#d98f4e'),(.6,'#b56d33'),(.85,'#8a4d22')],(1.2,9,9),'wood',bump=.25)
    fr2=noisy(mat('f2',rough=.55),[(.25,'#d98f4e'),(.6,'#b56d33'),(.85,'#8a4d22')],(9,1.2,9),'wood',bump=.25)
    tiles(ml,md,gap=.035,bev=.06,jit=.03)
    for q in(-1,1):
        for i in range(4): box((-3.3+i*2.2+rnd.uniform(-.03,.03),q*4.29,-.12+rnd.uniform(-.02,.03)),(2.14,.5,.5),fr,.09); box((q*4.29,-3.0+i*2.0,-.12+rnd.uniform(-.02,.03)),(.5,1.95,.5),fr2,.09)
    rope=noisy(mat('rope',rough=.8),[(.3,'#fbe3b0'),(.7,'#d8b06a')],(9,9,9),bump=.5)
    for x in(-1,1):
        for y in(-1,1):
            lathe([(1e-4,-.5),(.3,-.5),(.33,.2)]+arc(.2,.34,.13,.13,0,90,6)+[(1e-4,.48)],fr2,(x*4.35,y*4.35,0),40)
            for z in(.08,.18): lathe(arc(.34,z,.055,.055,-90,90,8),rope,(x*4.35,y*4.35,0),40)
    palm(-6.0,4.6,2.6,(-.5,.3),1.15,1); palm(-5.3,5.6,2.0,(.35,.5),.9,2); palm(5.9,4.9,2.2,(.6,.2),1.0,3); palm(6.0,-3.0,1.5,(.9,-.2),.8,4)
    for i,(x,y,r) in enumerate(((9.3,3.6,.55),(-9.4,2.6,.6),(-9.0,-4.4,.45),(-6.9,-1.2,.5),(-7.4,-.6,.32),(5.4,5.9,.45),(7.4,1.6,.6),(8.1,1.1,.35),(-2.3,-6.6,.4),(-7.6,-6.2,.7))): rock((x,y,-.75),r,st,i)
    # schatkist
    cw=noisy(mat('cw',rough=.45,coat=.2),[(.3,'#a85a2a'),(.7,'#74381a')],(1,10,10),'wood',bump=.2); g=gold(); C=(-5.62,-3.9)
    def T(dx,dy): a=math.radians(18); return C[0]+dx*math.cos(a)-dy*math.sin(a),C[1]+dx*math.sin(a)+dy*math.cos(a)
    box((*C,-.02),(1.35,.9,.62),cw,.05,(0,0,18)); 
    for dx in(-.5,.5): box((*T(dx,0),-.02),(.14,.95,.67),g,.03,(0,0,18))
    x,y=T(0,.55); box((x,y,.55),(1.35,.2,.72),cw,.09,(-22,0,18))
    for dx in(-.5,.5): x,y=T(dx,.55); box((x,y,.55),(.14,.25,.77),g,.03,(-22,0,18))
    r2=random.Random(2)
    for i in range(60): x,y=T(r2.uniform(-.55,.55),r2.uniform(-.33,.33)); lathe([(1e-4,0),(.11,0),(.11,.03),(1e-4,.035)],g,(x,y,.3+r2.uniform(0,.1)),20,(r2.uniform(-35,35),r2.uniform(-35,35),0))
    ball((*T(.2,-.05),.42),.1,mat('ru','#ff3d6e',.05,coat=1),seg=8); ball((*T(-.25,.08),.42),.09,mat('em','#30c6ff',.05,coat=1),seg=8)
    # steiger en bootje
    for i in range(5): box((5.15+i*.5,-.6+rnd.uniform(-.04,.04),-.42),(.44,1.15,.12),fr2,.03,(0,0,rnd.uniform(-2,2)))
    for x in(5.7,7.3):
        for y in(-1.2,0): lathe([(1e-4,-1.2),(.11,-1.2),(.12,.0),(1e-4,.02)],fr2,(x,y,-.2),20)
    V=[];F=[];n=24
    for i in range(n):
        u=i/(n-1)*2-1; w=.52*(1-abs(u)**2.6)+.01; lift=.22*u*u
        for a in np.linspace(math.pi,2*math.pi,11): V.append((w*math.cos(a),u*1.05,.42*math.sin(a)+lift))
    for i in range(n-1):
        for j in range(10): F.append((i*11+j,(i+1)*11+j,(i+1)*11+j+1,i*11+j+1))
    o=mesh('boat',V,F,mat('bo','#ff6b57',.3,coat=.8)); so=o.modifiers.new('s','SOLIDIFY'); so.thickness=.07; o.location=(8.75,-.2,-.66); o.rotation_euler=(0,0,.35)
    # vlag, zeesterren, schelpen
    def star(x,y,z,r,c,a=0):
        V=[(0,0,.09)];n=60
        for i in range(n): t=2*math.pi*i/n; q=r*(.62+.38*math.cos(5*t)); V.append((q*math.cos(t+a),q*math.sin(t+a),0))
        for i in range(n): t=2*math.pi*i/n; q=r*(.62+.38*math.cos(5*t))*.55; V.append((q*math.cos(t+a),q*math.sin(t+a),.07))
        F=[(1+i,1+(i+1)%n,1+n+(i+1)%n,1+n+i) for i in range(n)]+[(1+n+i,1+n+(i+1)%n,0) for i in range(n)]
        o=mesh('st',V,F,noisy(mat('ss',rough=.7),[(.3,c),(.8,c)],(6,6,6),bump=.4)); o.location=(x,y,z)
    star(-1.9,-5.25,-.24,.32,'#ff7a4d',.3); star(3.1,5.2,-.2,.26,'#ff5d86',1); star(5.15,2.5,-.22,.28,'#ffb23e',.5)
    for x,y,c in((1.6,-5.2,'#ffd3dd'),(2.1,-5.35,'#fff'+'fff'),(-5.1,1.0,'#ffd3dd'),(-5.3,.6,'#e8d4ff')): ball((x,y,-.24),.13,mat('sh',c,.3,coat=.5),(1,.8,.6),16)
    gr=leafs[1]
    for i in range(70):
        a=rnd.uniform(0,6.28); side=rnd.choice([0,1,2,3]); u=rnd.uniform(-4.8,4.8); o4=rnd.uniform(4.68,4.95); x,y=[(u,o4),(u,-o4),(o4,u),(-o4,u)][side]
        if side in(0,2,3) and abs(u)<4.8 and not(side==3 and u<-2.4) and not(side==2 and -1.6<u<.4):
            for k in range(4): b=a+k*1.6; tube([(x,y,-.25),(x+.05*math.cos(b),y+.05*math.sin(b),-.05),(x+.16*math.cos(b),y+.16*math.sin(b),.08+rnd.uniform(0,.1))],.018,gr,res=2)
else:
    # nevel en sterren
    m=bpy.data.materials.new('sky'); m.use_nodes=True; nt=m.node_tree; N=nt.nodes; L=nt.links; N.clear()
    tc=N.new('ShaderNodeTexCoord'); n1=N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value=.16; n1.inputs['Detail'].default_value=9; n1.inputs['Distortion'].default_value=1.2; n1.inputs['Roughness'].default_value=.62
    r=N.new('ShaderNodeValToRGB'); e=r.color_ramp.elements
    for _ in range(3): e.new(.5)
    for el,(p,c) in zip(e,((.3,'#0b0a2a'),(.45,'#231565'),(.56,'#5a2aa8'),(.66,'#c844a8'),(.78,'#ff9a76'))): el.position=p; el.color=(*lin(c),1)
    em=N.new('ShaderNodeEmission'); em.inputs[1].default_value=1; oo=N.new('ShaderNodeOutputMaterial'); L.new(tc.outputs['Object'],n1.inputs['Vector']); L.new(n1.outputs[0],r.inputs[0]); L.new(r.outputs[0],em.inputs[0]); L.new(em.outputs[0],oo.inputs[0])
    sk=mesh('sky',[(-18,-14,0),(18,-14,0),(18,14,0),(-18,14,0)],[(0,1,2,3)],m); sk.location=(0,9,-16)
    sm=[mat('s1','#ffffff',emit=6),mat('s2','#a9e4ff',emit=5),mat('s3','#ffd9a8',emit=5)]
    for i in range(430): ball((rnd.uniform(-11,11),rnd.uniform(-1,19),-15),rnd.choice([.018,.02,.03,.045]),rnd.choice(sm),seg=8)
    ml=noisy(mat('l',rough=.25,coat=.8),[(.3,'#efe9ff'),(.7,'#cfc6f7')],(2,2,2))
    md=noisy(mat('d',rough=.22,coat=.9),[(.3,'#7a55dd'),(.7,'#5634b4')],(2,2,2))
    fr=noisy(mat('f',rough=.28,metal=.7),[(.3,'#4a4fa0'),(.7,'#2b2d6e')],(2,2,2)); cy=mat('cy','#39e6ff',emit=6); pk=mat('pk','#ff5fc4',emit=5)
    tiles(ml,md,gap=.05,bev=.07,jit=.0); box((0,0,-.28),(8.2,8.2,.2),mat('u','#39e6ff',emit=1.6),0); frame(fr,bev=.16,w=.6,h=.7)
    for q in(-1,1): box((0,q*4.33,.1),(8.3,.07,.05),cy,.02); box((q*4.33,0,.1),(.07,8.3,.05),cy,.02)
    for x in(-1,1):
        for y in(-1,1): lathe([(1e-4,-.7),(.5,-.7),(.52,.15)]+arc(.42,.15,.1,.1,0,90,6)+[(1e-4,.25)],fr,(x*4.33,y*4.33,0),48); ball((x*4.33,y*4.33,.25),.22,pk,(1,1,.7),32)
    # rots onder het bord
    rk=noisy(mat('rk',rough=.85),[(.3,'#8a7fc9'),(.7,'#4b4290')],(1,1,1),bump=.8)
    for i in range(26):
        a=2*math.pi*i/26; R=4.2+.3*math.sin(i*2.3); x=max(-4.5,min(4.5,R*1.4*math.cos(a))); y=max(-4.5,min(4.5,R*1.4*math.sin(a))); rock((x,y,-1.1-.3*rnd.random()),.75+.35*rnd.random(),rk,i,.95)
    def planet(x,y,z,r,c,ring=None,bands=0):
        ball((x,y,z),r,noisy(mat('pl',rough=.5),c,(.35,.35,2.6) if bands else (1.1,1.1,1.1),dist=.8,bump=.2),seg=96,rot=(25,18,0))
        if ring:
            for i,(a,b,cc) in enumerate(ring): lathe([(r*a,0),(r*b,.01),(r*b,-.02),(r*a,-.02)],mat('rg',cc,.4),(x,y,z),160,(24,-20,0))
    planet(-6.7,5.4,-3,1.55,[(.25,'#ffd28a'),(.5,'#ff9a5c'),(.75,'#e0607a')],[(1.32,1.55,'#ffe0ae'),(1.6,1.85,'#d99ad0')],1)
    planet(6.9,-3.9,-2,1.15,[(.35,'#46c8ff'),(.5,'#2a7de0'),(.56,'#5fd98a'),(.75,'#c8f58c')])
    planet(7.1,5.9,-3,.8,[(.3,'#ffe9f3'),(.7,'#ff93c0')]); planet(-6.9,-5.9,-2,.55,[(.3,'#c9ffe9'),(.7,'#39c9a4')])
    for i,(x,y,r) in enumerate(((-6.4,.4,.42),(-7.3,1.2,.25),(-5.9,-.7,.2),(6.2,1.9,.36),(7.2,1.2,.22),(5.9,.9,.16),(1.8,-7.2,.3),(-2.6,-7.5,.24))): rock((x,y,-1),r,rk,i+40,.85)
    # raket
    rw=mat('rw','#fffaf4',.2,coat=1); rr=mat('rr','#ff4d6d',.2,coat=1); q=bpy.data.objects.new('e',None); link(q); parts=[]
    parts.append(lathe([(1e-4,0),(.34,0),(.46,.45),(.48,.9),(.38,1.45)],rw)); parts.append(lathe([(.385,1.44),(.27,1.8),(.1,2.1),(1e-4,2.16)],rr)); parts.append(lathe([(1e-4,-.22),(.26,-.22),(.32,.02),(1e-4,.02)],fr))
    parts.append(ball((0,-.44,1.0),.2,mat('wi','#35d5ff',.05,coat=1),(1,.45,1))); parts.append(lathe(arc(.21,0,.05,.05,0,360,12),gold(),(0,-.46,1.0),40,(90,0,0)))
    for a in(0,120,240): t=math.radians(a-90+60); o=box((.52*math.cos(t),.52*math.sin(t),.22),(.42,.1,.62),rr,.05,(0,0,math.degrees(t))); parts.append(o)
    parts.append(ball((0,0,-.55),.22,mat('fl','#ffb02e',emit=8),(1,1,2.1))); parts.append(ball((0,0,-.42),.13,mat('f2','#fff3c0',emit=14),(1,1,2)))
    for o in parts: o.parent=q
    q.location=(-6.5,-3.6,-.2); q.rotation_euler=(math.radians(-48),math.radians(24),0); q.scale=(.95,)*3
render(f'{OUT}/{W}-plate.png',int(sys.argv[4]) if len(sys.argv)>4 else 30)
