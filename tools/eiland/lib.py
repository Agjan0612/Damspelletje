import bpy, math, random, sys, os
import numpy as np
from mathutils import Vector, Euler
TILT=math.radians(30)
os.makedirs(os.path.join(os.path.dirname(os.path.abspath(__file__)),'out'),exist_ok=True)
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene
    s.render.engine='CYCLES'; c=s.cycles
    c.device='CPU'; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'
    c.max_bounces=6; c.caustics_reflective=False; c.caustics_refractive=False
    s.view_settings.view_transform='Khronos PBR Neutral'
    s.world=bpy.data.worlds.new('w')
    return s
def bg(col,strength):
    w=bpy.context.scene.world; w.use_nodes=True; n=w.node_tree.nodes
    b=n.get('Background') or n.new('ShaderNodeBackground')
    o=n.get('World Output') or n.new('ShaderNodeOutputWorld')
    w.node_tree.links.new(b.outputs[0],o.inputs[0])
    b.inputs[0].default_value=(*lin(col),1); b.inputs[1].default_value=strength
def lin(h):
    if not isinstance(h,str): return h
    h=h.lstrip('#'); v=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in v)
def sun(rot,strength,col='#fff1d8',angle=6):
    l=bpy.data.lights.new('sun','SUN'); l.energy=strength; l.color=lin(col); l.angle=math.radians(angle)
    o=bpy.data.objects.new('sun',l); o.rotation_euler=Euler([math.radians(a) for a in rot]); link(o); return o
def area(loc,size,power,col='#ffffff',target=(0,0,0)):
    l=bpy.data.lights.new('a','AREA'); l.energy=power; l.size=size; l.color=lin(col)
    o=bpy.data.objects.new('a',l); o.location=loc; o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); link(o); return o
def link(o): bpy.context.scene.collection.objects.link(o); return o
def cam(scale,res,tilt=TILT,target=(0,0,0)):
    c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=scale; c.clip_end=200
    o=bpy.data.objects.new('c',c); d=Vector((0,-math.sin(tilt),math.cos(tilt)))
    o.location=Vector(target)+d*60; o.rotation_euler=(tilt,0,0); link(o)
    s=bpy.context.scene; s.camera=o; s.render.resolution_x,s.render.resolution_y=res if isinstance(res,tuple) else (res,res)
def render(path,samples,transparent=False):
    s=bpy.context.scene; s.cycles.samples=samples; s.render.film_transparent=transparent
    s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA' if transparent else 'RGB'
    s.render.filepath=path; bpy.ops.render.render(write_still=True)
# --- materials
def mat(name,col='#ffffff',rough=.5,metal=0,coat=0,emit=0,ecol=None,sss=0,trans=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*lin(col),1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.12
    if emit: b.inputs['Emission Color'].default_value=(*lin(ecol or col),1); b.inputs['Emission Strength'].default_value=emit
    if sss: b.inputs['Subsurface Weight'].default_value=sss; b.inputs['Subsurface Radius'].default_value=(.1,.06,.03)
    if trans: b.inputs['Transmission Weight'].default_value=trans
    return m
def noisy(m,cols,scale=(3,3,3),kind='noise',detail=6,dist=0,bump=0,bscale=None,coord='Object',rough=.6):
    """kleur uit ruis (cols = [(pos,hex)...]) en optioneel reliëf"""
    nt=m.node_tree; N=nt.nodes; L=nt.links; b=N['Principled BSDF']
    tc=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=scale
    info=N.new('ShaderNodeObjectInfo'); add=N.new('ShaderNodeVectorMath'); mul=N.new('ShaderNodeVectorMath'); mul.operation='SCALE'; mul.inputs['Scale'].default_value=37
    cmb=N.new('ShaderNodeCombineXYZ')
    for i in range(3): L.new(info.outputs['Random'],cmb.inputs[i])
    L.new(cmb.outputs[0],mul.inputs[0]); L.new(tc.outputs[coord],add.inputs[0]); L.new(mul.outputs[0],add.inputs[1]); L.new(add.outputs[0],mp.inputs[0])
    if kind=='wood':
        t=N.new('ShaderNodeTexNoise'); t.inputs['Detail'].default_value=8; t.inputs['Distortion'].default_value=dist or .6
    else:
        t=N.new('ShaderNodeTexNoise'); t.inputs['Detail'].default_value=detail; t.inputs['Distortion'].default_value=dist
    t.inputs['Scale'].default_value=1; t.inputs['Roughness'].default_value=rough
    L.new(mp.outputs[0],t.inputs['Vector'])
    r=N.new('ShaderNodeValToRGB'); e=r.color_ramp.elements
    while len(e)<len(cols): e.new(.5)
    for el,(p,c) in zip(e,cols): el.position=p; el.color=(*lin(c),1)
    L.new(t.outputs['Fac'] if 'Fac' in t.outputs else t.outputs[0],r.inputs[0])
    h=N.new('ShaderNodeHueSaturation'); mr=N.new('ShaderNodeMapRange'); mr.inputs[3].default_value=.88; mr.inputs[4].default_value=1.1
    L.new(info.outputs['Random'],mr.inputs[0]); L.new(mr.outputs[0],h.inputs['Value']); L.new(r.outputs[0],h.inputs['Color']); L.new(h.outputs[0],b.inputs['Base Color'])
    if bump:
        bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=.04
        L.new(t.outputs[0],bp.inputs['Height']); L.new(bp.outputs[0],b.inputs['Normal'])
    return m
# --- vormen
def mesh(name,v,f,m=None,smooth=True):
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(map(float,p)) for p in v],[],f); me.update()
    if smooth: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    o=bpy.data.objects.new(name,me); link(o)
    if m: me.materials.append(m)
    return o
def box(loc,size,m,bev=.05,rot=(0,0,0),seg=4):
    x,y,z=[s/2 for s in size]
    v=[(sx*x,sy*y,sz*z) for sx in(-1,1) for sy in(-1,1) for sz in(-1,1)]
    f=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
    o=mesh('box',v,f,m); o.location=loc; o.rotation_euler=[math.radians(a) for a in rot]
    if bev: b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=seg; b.limit_method='NONE'; 
    o.modifiers.new('wn','WEIGHTED_NORMAL'); return o
def lathe(prof,m,loc=(0,0,0),seg=96,rot=(0,0,0)):
    v=[];f=[];n=len(prof)
    for i in range(seg):
        a=2*math.pi*i/seg
        for r,z in prof: v.append((r*math.cos(a),r*math.sin(a),z))
    for i in range(seg):
        for j in range(n-1):
            a=i*n+j; b=((i+1)%seg)*n+j; f.append((a,b,b+1,a+1))
    o=mesh('lathe',v,f,m); o.location=loc; o.rotation_euler=[math.radians(a) for a in rot]; return o
def ball(loc,r,m,scale=(1,1,1),seg=48,rot=(0,0,0)):
    p=[(max(1e-4,math.sin(math.pi*i/24))*r,-math.cos(math.pi*i/24)*r) for i in range(25)]
    o=lathe(p,m,loc,seg,rot); o.scale=scale; return o
def tube(pts,r,m,close=False,res=8):
    c=bpy.data.curves.new('t','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=res; c.use_fill_caps=True; c.resolution_u=16
    s=c.splines.new('NURBS'); s.points.add(len(pts)-1); s.order_u=min(4,len(pts)); s.use_endpoint_u=not close; s.use_cyclic_u=close
    for p,q in zip(s.points,pts): p.co=(*q,1)
    o=bpy.data.objects.new('t',c); c.materials.append(m); link(o); return o
def arc(cx,cz,r0,r1,a0,a1,n=8):
    return [(cx+r0*math.cos(math.radians(a0+(a1-a0)*i/n)),cz+r1*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)]
def disc(m,m2=None,z=0,R=.4,H=.2,loc=(0,0)):
    """damschijf met ronde rand en een verdiepte ring"""
    b=.055
    p=[(1e-4,0),(R-b,0)]+arc(R-b,b,b,b,-90,0)+arc(R-b,H-b,b,b,0,90)
    p+=[(R*.80,H),(R*.775,H-.018),(R*.73,H-.022),(R*.705,H-.004),(R*.68,H),(R*.4,H+.004),(1e-4,H+.006)]
    return lathe(p,m,(loc[0],loc[1],z),128)
def crown(z,m,gem=None,R=.2,h=.2,loc=(0,0),rot=0):
    n=5;seg=100;v=[];f=[]
    for i in range(seg):
        a=2*math.pi*i/seg; t=(i*n/seg)%1; peak=1-abs(t*2-1)
        top=h*(.45+.55*peak**1.2); fl=1+.18*(top/h)
        for r,zz in ((R,0),(R*fl,top),(R*fl-.03,top),(R-.03,.02)): v.append((r*math.cos(a),r*math.sin(a),zz))
    for i in range(seg):
        for j in range(4):
            a=i*4+j;b=((i+1)%seg)*4+j;a2=i*4+(j+1)%4;b2=((i+1)%seg)*4+(j+1)%4; f.append((a,b,b2,a2))
    o=mesh('crown',v,f,m); o.location=(*loc,z); o.rotation_euler=(0,0,rot)
    s=o.modifiers.new('s','BEVEL'); s.width=.006
    for i in range(n):
        a=2*math.pi*(i+.5)/n+rot; ball((loc[0]+R*1.18*math.cos(a),loc[1]+R*1.18*math.sin(a),z+h+.015),.035,gem or m,seg=24)
    return o
def rock(loc,r,m,seed=0,sq=.7):
    rnd=np.random.RandomState(seed); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4,radius=r,location=loc); o=bpy.context.object
    ks=rnd.normal(size=(7,3))*2.2/r; ph=rnd.uniform(0,6,7)
    for vv in o.data.vertices:
        p=np.array(vv.co); d=sum(math.sin(k@p+h) for k,h in zip(ks,ph))*.045; vv.co=vv.co*(1+d); vv.co.z*=sq
    o.data.materials.append(m); o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons)); return o
def tiles(ml,md,n=8,gap=.02,h=.3,bev=.035,jit=.012,z=0,seed=3):
    rnd=random.Random(seed)
    for r in range(n):
        for c in range(n):
            dark=(r+c)%2==1
            box((c-n/2+.5,n/2-r-.5,z-h/2+rnd.uniform(-jit,jit*.2)),(1-gap,1-gap,h),md if dark else ml,bev)
def frame(m,n=8,w=.55,h=.5,z=.09,bev=.1):
    L=n/2+w/2+.02
    for s in(-1,1):
        box((0,s*L,z-h/2),(n+2*w+.04,w,h),m,bev); box((s*L,0,z-h/2),(w,n+.02,h),m,bev)
