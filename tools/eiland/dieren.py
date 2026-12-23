"""De dieren van het eiland. krab / aap / aapje: strook van beeldjes, zelfde camera als het bord.
vis / haai: één plaatje recht van boven; de app draait ze en laat de staart kwispelen (leven.js)."""
from lib import *
WHO=sys.argv[1]; Q=float(sys.argv[2]) if len(sys.argv)>2 else 1; SM=int(sys.argv[3]) if len(sys.argv)>3 else 40
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'out')
s=reset(); bg('#bfe6ff',.85); sun((34,-34,0),3.8,'#fff0cf',8)
dark=mat('dk','#2b1a12',.15,coat=1); white=mat('wt','#ffffff',.2,coat=1)
def clear():
    for o in list(bpy.data.objects):
        if o.type in('MESH','CURVE','EMPTY'): bpy.data.objects.remove(o)
def eye(p,r,look=(0,-1,0),pr=.62):
    ball(p,r,white,seg=24); l=Vector(look).normalized(); q=Vector(p)+l*r*.55; ball(q,r*pr,dark,seg=24); q2=Vector(p)+(l+Vector((-.25,0,.35))).normalized()*r*1.02; ball(q2,r*.2,white,seg=12)
def ground():
    o=mesh('g',[(-9,-9,0),(9,-9,0),(9,9,0),(-9,9,0)],[(0,1,2,3)],mat('gr','#f6cf86',.9)); o.is_shadow_catcher=True
if WHO=='krab':
    red=noisy(mat('kr',rough=.3,coat=.7),[(.3,'#ff6a4a'),(.7,'#ee4530')],(3,3,3)); lt=mat('kl','#ffb08f',.4,coat=.3)
    cam(1.95,(int(340*Q),int(230*Q)),target=(.08,0,.24))
    def crab(ph,snip,walk):
        clear(); ground(); bob=.02*math.sin(ph*2)*walk
        ball((0,0,.25+bob),.31,red,(1.18,.82,.62)); ball((0,-.14,.2+bob),.2,lt,(1.1,.7,.5))
        for x in(-1,1):
            for i in range(3):
                p=ph+i*2.1+(x>0)*math.pi; dx=.07*math.sin(p)*walk; up=.07*max(0,math.cos(p))*walk; y=.13-.13*i
                tube([(x*.26,y,.24+bob),(x*(.46+.02*i)+dx*.5,y*1.5,.33+up),(x*(.6-.03*i)+dx,y*2.0,.02+up)],.035,red,res=4)
            tube([(x*.12,-.12,.36+bob),(x*.14,-.15,.56+bob)],.03,red,res=4); eye((x*.14,-.17,.6+bob),.11,(0,-.62,.78),.6)
            U=Vector((0,.82,.57)); A=Vector((x*.6,-.2,.34+bob+.05*snip)); R=Vector((x,0,0))
            tube([(x*.28,-.16,.25+bob),(x*.46,-.3,.22+bob),A],.05,red,res=4); ball(A,.125,red,(1,.95,.85),24)
            for sg in(-1,1):   # twee kromme vingers; snip=1 is open
                o=sg*(.03+.16*snip); P=[A+U*.05+R*sg*.06,A+U*.17+R*(sg*.11+o),A+U*.31+R*(sg*.01+o*.9)]
                for k in range(7):
                    t=k/6; p=P[0]*(1-t)**2+P[1]*2*t*(1-t)+P[2]*t*t; ball(p,.075*(1-.62*t),red,seg=16)
        tube([(-.09,-.235,.33+bob),(0,-.285,.27+bob),(.09,-.235,.33+bob)],.017,dark,res=3)
    fr=[(2*math.pi*i/8,0,1) for i in range(8)]+[(0,.35,0),(0,1,0),(0,0,0)]
    for i,f in enumerate(fr): crab(*f); render(f'{OUT}/krab-{i:02d}.png',SM,True)
elif WHO in('aap','aapje'):
    a=WHO=='aap'; fur=noisy(mat('fu',rough=.6),[(.3,'#87492a' if a else '#a8623a'),(.7,'#5f2f18' if a else '#7f4424')],(5,5,5),bump=.25); skin=mat('sk','#ffd9ae',.45,sss=.1); pink=mat('pi','#ff9d8a',.5)
    cam(1.9,(int(320*Q),int(340*Q)),target=(.2,.35,.33)); TL=math.radians(-42); R0=.2 if a else .27   # met de stam mee naar achteren; R0 = dikte van de stam
    hold=mat('ho'); lerp=lambda p,q,t: p+(q-p)*t
    def group(objs_before,parent,loc,yaw,roll=0):
        q=bpy.data.objects.new('g',None); link(q); q.location=loc; q.rotation_euler=(0,roll,yaw); q.parent=parent
        for o in set(bpy.data.objects)-objs_before-{q}: o.parent=q
        return q
    def ape(yaw,x0,y0,hands,feet,headyaw,roll=0,tail=0,elbow=None,lift=0):
        """yaw: 0 = gezicht naar ons, pi = rug naar ons. hands/feet: waar ze zijn, gemeten vanaf de stam (L, R van de AAP)"""
        clear(); root=bpy.data.objects.new('q',None); link(root); z0=.34+lift
        rot=lambda px,py: (px*math.cos(yaw)-py*math.sin(yaw), px*math.sin(yaw)+py*math.cos(yaw))
        old=set(bpy.data.objects)
        ball((0,0,0),.23,fur,(1,.85,1.2)); ball((0,-.1,-.01),.17,skin,(.95,.75,1.15))
        tube([(0,.14,-.16),(.1,.3,-.32),(.34+tail*.05,.3,-.24),(.46+tail*.08,.28,.02),(.34+tail*.08,.28,.12)],.036,fur,res=5)
        group(old,root,(x0,y0,z0),yaw,roll); old=set(bpy.data.objects)
        ball((0,0,0),.27,fur,(1.05,.95,.98))
        for x in(-1,1): ball((x*.29,.04,.02),.1,fur,(.8,.5,1),24); ball((x*.3,.0,.02),.065,skin,(.8,.5,1),24); ball((x*.095,-.18,.055),.12,skin,(1,.6,1.1),24)
        ball((0,-.18,-.08),.15,skin,(1.2,.75,.8))
        for x in(-1,1): ball((x*.09,-.255,.05),.045,dark,(1,.6,1.25),20); ball((x*.09-.012,-.285,.075),.015,white,seg=10); ball((x*.19,-.22,-.05),.04,pink,(1,.5,.7),16); ball((x*.028,-.295,-.035),.012,dark,seg=8)
        tube([(-.08,-.285,-.085),(0,-.295,-.13),(.08,-.285,-.085)],.015,dark,res=3)
        for i in(-1,0,1): tube([(i*.03,-.01,.24),(i*.05,-.03,.31),(i*.1,-.06,.33)],.02,fur,res=3)
        group(old,root,(x0+roll*.4,y0,z0+.44),headyaw,roll*.6); old=set(bpy.data.objects)
        for i,sd in enumerate((-1,1)):
            sx,sy=rot(sd*.17,-.02); h=Vector(hands[i]); p=Vector((x0+sx,y0+sy,z0+.17)); ox,oy=rot(sd*.2,-.02)
            m=elbow if (elbow and i==1) else (p+h)/2+Vector((ox,oy,.0))
            tube([p,m,h],.058,fur,res=5); ball(h,.08,skin,seg=20)
            sx,sy=rot(sd*.12,-.03); f=Vector(feet[i]); p=Vector((x0+sx,y0+sy,z0-.16)); ox,oy=rot(sd*.24,-.04)
            tube([p,(p+f)/2+Vector((ox,oy,.05)),f],.066,fur,res=5); ball(f,.088,skin,(1,1,1.1),20)
        for o in set(bpy.data.objects)-old: o.parent=root
        t=lathe([(1e-4,-3),(R0,-3),(R0,3),(1e-4,3)],hold,(0,0,0),48); t.is_holdout=True; t.visible_shadow=False; t.parent=root   # achter de stam = onzichtbaar
        root.rotation_euler=(TL,0,0)
    A=.13; side=lambda x,z,q=-.35: (x*(R0+.045),R0*q,z)
    def climbing(ph):
        c=math.sin(ph); b=.02*math.cos(ph*2)
        # rug naar ons: links van de aap is links op het scherm gespiegeld, dus hand 0 zit rechts
        ape(math.pi,0,-R0-.2,(side(1,.92+A*c),side(-1,.92-A*c)),(side(1,.02-A*c),side(-1,.02+A*c)),math.pi,roll=.07*c,tail=c,lift=b)
    n=12
    for i in range(n): climbing(2*math.pi*i/n); render(f'{OUT}/{WHO}-{i:02d}.png',SM,True)
    f=(0,-R0-.05,-.02)
    X=R0+.3; yaw=math.radians(-90)
    ape(yaw,X-.06,-.14,((.06,-R0-.03,1.02),(.1,-R0-.02,.6)),((.02,-R0-.05,.0),(.1,-R0-.04,.16)),yaw); render(f'{OUT}/{WHO}-12.png',SM,True)   # opzij, onderweg
    yaw=math.radians(-34)
    for j,w in enumerate((None,-1,0,1)):
        h=(X+.24,-.36,.2) if w is None else (X+.4+.09*w,-.3,.98-abs(w)*.03); e=(X+.3,-.3,.4) if w is None else (X+.37,-.28,.6)
        ape(yaw,X,-.16,((.03,-R0-.03,.8),h),((.0,-R0-.05,-.02),(.12,-R0-.06,.12)),math.radians(-8),roll=.12+(w or 0)*.025,tail=(w or 0)*.6,elbow=Vector(e)); render(f'{OUT}/{WHO}-{13+j}.png',SM,True)
elif WHO=='vis':
    cam(1.5,(int(240*Q),int(130*Q)),tilt=0)
    for k,(c1,c2,c3) in enumerate((('#ff9a2e','#f4701a','#fffaf0'),('#ffe04a','#f7b91c','#3aa0ff'))):
        clear(); m=noisy(mat('v',rough=.3,coat=.6),[(.3,c1),(.7,c2)],(3,3,3)); st=mat('v2',c3,.3,coat=.5)
        ball((.08,0,0),.26,m,(1.65,.8,.7))
        for x in(.22,-.12): ball((x,0,0),.2,st,(.32,1.02 if x>0 else .98,.94),32)
        for y in(-1,1):
            mesh('t',[(-.3,0,.02),(-.68,y*.2,.02),(-.56,0,.05)],[(0,1,2)],m); mesh('f',[(.12,y*.16,0),(-.1,y*.36,0),(-.12,y*.15,0)],[(0,1,2)],m)
            eye((.36,y*.125,.11),.06,(.4,y*.5,1),.6)
        render(f'{OUT}/vis-{k}.png',SM,True)
elif WHO=='haai':
    cam(2.6,(int(480*Q),int(250*Q)),tilt=0); m=noisy(mat('h',rough=.4,coat=.4),[(.3,'#7fa9c4'),(.7,'#5e8bab')],(2,2,2)); V=[];F=[];n=40
    for i in range(n):
        u=i/(n-1); w=.27*(math.sin(math.pi*min(1,u*.62+.0))**.75 if u<.8 else math.sin(math.pi*.496)**.75*0+.27*0+1)*1 if False else .27*(4*(1-u)*(u+.03))**.55*(1 if u>.45 else (u/.45)**.55*.96+.04); x=-.92+1.95*u
        for j in range(16): t=2*math.pi*j/16; V.append((x,w*math.cos(t),w*.7*math.sin(t)))
    for i in range(n-1):
        for j in range(16): F.append((i*16+j,(i+1)*16+j,(i+1)*16+(j+1)%16,i*16+(j+1)%16))
    mesh('b',V,F,m)
    def fin(p,th=.05): o=mesh('f',p,[tuple(range(len(p)))],m); so=o.modifiers.new('s','SOLIDIFY'); so.thickness=th; bv=o.modifiers.new('b','BEVEL'); bv.width=.02
    for y in(-1,1):
        fin([(.42,y*.2,0),(.1,y*.68,0),(-.02,y*.7,0),(.08,y*.2,0)]); fin([(-.35,y*.12,0),(-.52,y*.32,0),(-.56,y*.1,0)]); eye((.74,y*.175,.1),.06,(.3,y*.6,1),.62)
    ball((-.98,0,.02),.1,m,(2.2,.42,.8),24)
    render(f'{OUT}/haai.png',SM,True)
