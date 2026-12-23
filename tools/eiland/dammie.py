from lib import *
Q=float(sys.argv[1]); OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'out')
for pose in ('sta','juich'):
    reset(); bg('#eaf4ff',.8); sun((48,-30,0),3.2,'#fff0d6',12); area((4,-5,1),5,160,'#ffd0a0'); area((-3,3,4),4,260,'#bfe4ff')
    cam(3.3,int(760*Q),tilt=math.radians(80),target=(0,0,1.32))
    body=noisy(mat('bo',rough=.28,coat=.8,sss=.2),[(.3,'#fffaf0'),(.7,'#ffeccd')],(1,1,1)); rim=noisy(mat('ri',rough=.32,coat=.6),[(.3,'#c5733a'),(.7,'#8f4a22')],(1.5,1.5,7),'wood')
    glove=mat('gl','#ffffff',.35,coat=.4,sss=.2); shoe=mat('sh','#ff5a4d',.2,coat=1); sole=mat('so','#fff4e2',.5); limb=mat('li','#8f4a22',.5)
    z=1.42
    lathe([(1e-4,.20),(.93,.20)]+arc(.93,.09,.11,.11,90,-90,10)+[(1e-4,-.02)],rim,(0,.02,z),160,(90,0,0))
    lathe([(1e-4,.0),(.80,.0)]+arc(.80,.10,.10,.10,-90,90,10)+[(.70,.205),(.67,.175),(.635,.175),(.61,.20),(1e-4,.23)],body,(0,-.12,z),160,(90,0,0))
    lathe(arc(.915,.20,.045,.045,0,360,14),mat('bead','#e39a55',.3,coat=.6),(0,.0,z),160,(90,0,0))
    up=pose=='juich'
    for x in(-1,1):
        kx=x*.36; fy=-.12
        tube([(kx,0,.52),(kx*1.02,-.03,.35),(kx*1.05,-.03,.18)],.085,limb)
        ball((kx*1.12,fy-.08,.15),.24,shoe,(.95,1.35,.72)); ball((kx*1.12,fy-.08,.055),.24,sole,(1.0,1.42,.25))
        a=(x*.92,0,z-.05); h=(x*1.33,-.18,z+.72) if up else ((x*1.3,-.22,z-.48) if x<0 else (x*1.36,-.2,z+.42)); mid=(x*1.38,-.02,z+.1) if h[2]>z else (x*1.32,0,z-.12)
        tube([a,mid,h],.075,limb); ball(h,.185,glove); sg=1 if h[2]>z else -1
        lathe(arc(.12,0,.045,.045,0,360,12),glove,(h[0]-(h[0]-mid[0])*.22,h[1]+.03,h[2]-sg*.15),32,(0,x*8,0))
        for k in(-1,0,1): ball((h[0]+k*.1,h[1]-.02,h[2]+sg*.17),.075,glove,(1,1,1.5))
        ball((h[0]-x*.17,h[1]-.05,h[2]+sg*.03),.07,glove,(1.4,1,1))
    render(f'{OUT}/dammie-{pose}.png',48,True)
