# La casa del reto de 7 días (30/12/2026), hecha con Blender (sin coste ni servicios de fuera).
#   python3 -m venv v && v/bin/pip install bpy
#   v/bin/python reto-casa.py <carpeta> 1080 48 casa,trabajo@2.6,super@2.6,medico@2.6,colegio@2.6,familia@2.6,amigos@2.6,cartas@3.6
# Saca cada cuarto encendido y apagado, y rects.json con su sitio (`lib/nawar/casa/escena.ts`).
# Luego, a webp como public/reto-<cuarto>-<on|off>.webp (la casa a 1080 px; los cuartos, 1240 como mucho).
import bpy, math, random, sys
from mathutils import Vector
random.seed(4)
a=sys.argv[1:]; modo='on'; DIR=a[0]; W=int(a[1]); S=int(a[2]); QUE=a[3].split(',')
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
# ---- materiales
def mat(n,c,r=.6,met=0,ruido=.0,esc=8,bump=.0,emi=0,trans=0,estira=None):
    m=bpy.data.materials.new(n); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=r; b.inputs['Metallic'].default_value=met
    if emi: b.inputs['Emission Color'].default_value=(*c,1); b.inputs['Emission Strength'].default_value=emi
    if trans: b.inputs['Transmission Weight'].default_value=trans
    if ruido or bump:
        tc=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); no=nt.nodes.new('ShaderNodeTexNoise')
        no.inputs['Scale'].default_value=esc; no.inputs['Detail'].default_value=8
        if estira: mp.inputs['Scale'].default_value=estira
        nt.links.new(tc.outputs['Object'],mp.inputs[0]); nt.links.new(mp.outputs[0],no.inputs[0])
        if ruido:
            cr=nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position=.3; cr.color_ramp.elements[1].position=.72
            cr.color_ramp.elements[0].color=(*[x*(1-ruido) for x in c],1); cr.color_ramp.elements[1].color=(*[min(1,x*(1+ruido*.6)) for x in c],1)
            nt.links.new(no.outputs[0],cr.inputs[0]); nt.links.new(cr.outputs[0],b.inputs['Base Color'])
        if bump:
            bu=nt.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=bump; bu.inputs['Distance'].default_value=.02
            nt.links.new(no.outputs[0],bu.inputs['Height']); nt.links.new(bu.outputs[0],b.inputs['Normal'])
    return m
def ladrillo(n,c1,c2,mort,esc=5.2):
    m=mat(n,c1,.85); nt=m.node_tree; b=nt.nodes['Principled BSDF']
    tc=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value=(math.pi/2,0,0)
    br=nt.nodes.new('ShaderNodeTexBrick'); br.inputs['Scale'].default_value=esc; br.inputs['Color1'].default_value=(*c1,1); br.inputs['Color2'].default_value=(*c2,1); br.inputs['Mortar'].default_value=(*mort,1); br.inputs['Mortar Size'].default_value=.014; br.inputs['Brick Width'].default_value=.62; br.inputs['Row Height'].default_value=.2
    no=nt.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=3; mx=nt.nodes.new('ShaderNodeMixRGB'); mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=.55
    nt.links.new(tc.outputs['Object'],mp.inputs[0]); nt.links.new(mp.outputs[0],br.inputs[0]); nt.links.new(br.outputs[0],mx.inputs[1]); nt.links.new(no.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],b.inputs['Base Color'])
    bu=nt.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.5; bu.inputs['Distance'].default_value=.015; bu.invert=True
    nt.links.new(br.outputs[1],bu.inputs['Height']); nt.links.new(bu.outputs[0],b.inputs['Normal']); return m
LAD=ladrillo('lad',(.13,.045,.03),(.2,.075,.045),(.16,.14,.12)); LAD2=ladrillo('lad2',(.05,.035,.035),(.08,.05,.045),(.06,.06,.06))
BLANCO=mat('blanco',(.75,.73,.68),.5,ruido=.12,bump=.05); ROBLE=mat('roble',(.32,.17,.075),.45,ruido=.45,esc=3,bump=.08,estira=(1,9,9)); NOGAL=mat('nogal',(.13,.06,.028),.4,ruido=.5,esc=3,bump=.08,estira=(1,9,9))
SUELO=mat('suelo',(.24,.125,.06),.35,ruido=.5,esc=2.5,bump=.08,estira=(1,14,1)); NEGRO=mat('negro',(.018,.018,.02),.4); METAL=mat('metal',(.55,.55,.56),.28,1); LATON=mat('laton',(.75,.5,.2),.25,1)
PAPEL=mat('papel',(.86,.83,.76),.8); VERDE=mat('verde',(.05,.16,.1),.5); CREMA=mat('crema',(.62,.52,.38),.8,ruido=.08,esc=4,bump=.05); AZULP=mat('azulp',(.17,.27,.4),.8,ruido=.12,esc=4,bump=.05); SALVIA=mat('salvia',(.3,.36,.28),.8,ruido=.1,esc=4,bump=.05); TERRA=mat('terra',(.5,.22,.12),.8,ruido=.12,esc=4,bump=.05); MOSTA=mat('mosta',(.62,.4,.13),.8,ruido=.1,esc=4,bump=.05); AZUL=mat('azulm',(.06,.03,.3),.45); CELE=mat('cele',(.16,.42,.75),.5); ROJO=mat('rojo',(.5,.04,.03),.4); NARAN=mat('naran',(.8,.25,.04),.5); TELA=mat('tela',(.55,.56,.58),.95,ruido=.1,esc=30,bump=.15); PIZARRA=mat('piz',(.025,.05,.045),.75,ruido=.5,esc=3); HOJA=mat('hoja',(.05,.16,.05),.6)
# ---- formas
def caja(x,y,z,dx,dy,dz,m,b=.012,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z),rotation=rot); o=bpy.context.object; o.scale=(dx,dy,dz); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if b: q=o.modifiers.new('b','BEVEL'); q.width=min(b,min(dx,dy,dz)*.3); q.segments=2
    o.data.materials.append(m); return o
def cil(x,y,z,r,h,m,r2=None,rot=(0,0,0),v=24):
    if r2 is None: bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=h,location=(x,y,z),rotation=rot,vertices=v)
    else: bpy.ops.mesh.primitive_cone_add(radius1=r,radius2=r2,depth=h,location=(x,y,z),rotation=rot,vertices=v,end_fill_type='NOTHING')
    o=bpy.context.object; o.data.materials.append(m); bpy.ops.object.shade_smooth_by_angle(); return o
def barra(p,q,r,m):
    p,q=Vector(p),Vector(q); d=q-p; bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=d.length,location=(p+q)/2,vertices=12); o=bpy.context.object; o.rotation_mode='QUATERNION'; o.rotation_quaternion=d.to_track_quat('Z','Y'); o.data.materials.append(m); return o
def silla(x,y,z,m,rz=0,e=1.0):
    s=.34*e; c,sn=math.cos(rz),math.sin(rz)
    def p(a,b): return x+a*c-b*sn, y+a*sn+b*c
    X,Y=p(0,0); caja(X,Y,z+.36*e,s,s,.035,m,rot=(0,0,rz))
    for i in(-1,1):
        for j in(-1,1):
            X,Y=p(i*s*.42,j*s*.42); cil(X,Y,z+.18*e,.014,.36*e,m,v=8)
        X,Y=p(i*s*.42,s*.45); cil(X,Y,z+.54*e,.014,.36*e,m,v=8)
    X,Y=p(0,s*.45); caja(X,Y,z+.63*e,s,.025,.14*e,m,rot=(0,0,rz))
def mesa(x,y,z,dx,dy,h,m,g=.04):
    caja(x,y,z+h,dx,dy,g,m)
    for i in(-1,1):
        for j in(-1,1): caja(x+i*(dx/2-.05),y+j*(dy/2-.05),z+h/2,.045,.045,h,m,.005)
ON=modo=='on'
def luz(x,y,z,w,r=.07,col=(1,.62,.3)):
    if not ON: return
    l=bpy.data.lights.new('l','POINT'); l.energy=w; l.color=col; l.shadow_soft_size=r; o=bpy.data.objects.new('l',l); o.location=(x,y,z); sc.collection.objects.link(o)
BOMB=mat('bomb',(1,.72,.42),.5,emi=22 if ON else .0); PANT=mat('pant',(.9,.68,.42) ,.9,emi=1.6 if ON else 0)
def colgante(x,y,ztecho,l,m,r=.13,P=24):
    cil(x,y,ztecho-l/2,.006,l,NEGRO,v=6); cil(x,y,ztecho-l-.05,r,.11,m,r2=.03); bpy.ops.mesh.primitive_uv_sphere_add(radius=.035,location=(x,y,ztecho-l-.07)); bpy.context.object.data.materials.append(BOMB); luz(x,y,ztecho-l-.12,P)
def flexo(x,y,z):
    cil(x,y,z+.01,.06,.02,LATON); barra((x,y,z+.02),(x-.05,y,z+.24),.008,LATON); barra((x-.05,y,z+.24),(x+.08,y-.03,z+.32),.008,LATON); cil(x+.1,y-.03,z+.3,.07,.08,LATON,r2=.025); luz(x+.1,y-.03,z+.25,10,.04)
def libros(x0,x1,y,z,h=.2):
    x=x0
    while x<x1-.02:
        w=random.uniform(.018,.04); hh=h*random.uniform(.75,1); caja(x+w/2,y,z+hh/2,w,.12,hh,random.choice([AZUL,ROJO,VERDE,CREMA,PAPEL,TERRA,CELE,NOGAL,MOSTA]),.002); x+=w+.002
def planta(x,y,z,e=1):
    cil(x,y,z+.08*e,.08*e,.16*e,TERRA,r2=.1*e); 
    for i in range(16):
        t=i*2.4; r=.05+random.random()*.12; bpy.ops.mesh.primitive_uv_sphere_add(radius=.07*e,location=(x+math.cos(t)*r*e,y+math.sin(t)*r*e,z+(.24+random.random()*.26)*e),segments=10,ring_count=6); o=bpy.context.object; o.scale=(.45,1,.2); o.rotation_euler=(random.random()*2,random.random()*2,t); o.data.materials.append(HOJA)
# ---- casa: 2 habitaciones por planta
RW,RH,D,G,F=2.5,1.95,2.3,.24,.16
def hx(i): return (-1 if i==0 else 1)*(RW/2+G/2)
def hz(p): return p*(RH+F)
TOT=3*(RH+F)
paredes=[(MOSTA,SALVIA),(CREMA,TERRA),(AZULP,CREMA)]
for p in range(3):
    for i in range(2):
        m=paredes[p][i]; x,z=hx(i),hz(p)
        caja(x,D+.03,z+RH/2,RW,.06,RH,m,0); caja(x,D/2,z-.02,RW,D,.04,SUELO,0); caja(x,D/2,z+RH-.01,RW,D,.02,BLANCO,0)
        for s in(-1,1): caja(x+s*(RW/2-.008),D/2,z+RH/2,.016,D,RH,m,0)
        caja(x,D-.015,z+.07,RW,.03,.14,BLANCO,.004)
for s in(-1,0,1): caja(s*(RW+G),D/2-.02,TOT/2-.08,G-.03 if s==0 else G,D+.1,TOT+.1,LAD,.01)
for p in range(4): caja(0,D/2-.03,hz(p)-F/2-.02,2*RW+3*G+(.1 if p in(0,3) else .0),D+.14,F-.03,BLANCO if p in(0,3) else LAD,.015)
# frontón escalonado con el ático
z0=TOT; an=RW+G*1.5
pas=5; hs=.36
for k in range(pas):
    w=an*(1-k*.165); zc=z0+hs*(k+.5)
    if k<4:
        for s in(-1,1):
            e=1.02; caja(s*(e+(w-e)/2),D/2-.02,zc,w-e,D*.8,hs,LAD,.005)
    else: caja(0,D/2-.02,zc,2*w,D*.8,hs,LAD,.005)
    for s in(-1,1): caja(s*(w-.13),D/2-.05,z0+hs*(k+1)+.03,.34,D*.8+.06,.07,BLANCO,.01)
caja(0,D/2-.02,z0+hs*5+.18,.75,D*.5,.36,LAD,.01); caja(0,D/2-.05,z0+hs*5+.39,.86,D*.5+.08,.08,BLANCO,.01)
barra((0,.3,z0+hs*4.5),(0,-.75,z0+hs*4.5),.045,NOGAL); cil(0,-.65,z0+hs*4.5-.12,.05,.03,METAL,rot=(math.pi/2,0,0)); barra((0,-.65,z0+hs*4.5-.16),(0,-.65,z0+hs*4.5-.45),.008,NEGRO)
caja(0,D*.72,z0+.72,2.04,.05,1.44,CREMA,0); caja(0,.95,z0+.0,2.04,1.8,.04,SUELO,0)
# ático: tú, la mesa con las cartas
mesa(-.1,1.0,z0+.02,.95,.45,.5,ROBLE); silla(-.1,.65,z0+.02,NOGAL,math.pi); flexo(.22,1.08,z0+.54)
for k in range(9): caja(-.35+random.random()*.45,.95+random.random()*.12,z0+.545+k*.004,.14,.09,.003,random.choice([PAPEL,PAPEL,CELE]),0,rot=(0,0,random.random()*2))
caja(.75,1.35,z0+.35,.4,.25,.7,NOGAL); libros(.57,.93,1.33,z0+.7,.16); caja(-.55,1.62,z0+.98,.34,.02,.44,NOGAL); caja(-.55,1.605,z0+.98,.28,.01,.38,AZULP,0)
# 0 izq: el súper
x,z=hx(0),hz(0)
for n in range(4):
    caja(x-.35,D-.2,z+.28+n*.36,1.6,.28,.03,BLANCO,.004); xx=x-1.1
    while xx<x+.4:
        t=random.random(); c=random.choice([ROJO,NARAN,VERDE,CELE,MOSTA,PAPEL,AZUL,CREMA])
        if t<.5: w=random.uniform(.07,.12); caja(xx+w/2,D-.24,z+.3+n*.36+.09,w-.01,.12,random.uniform(.13,.2),c,.004)
        else: w=.075; cil(xx+w/2,D-.24,z+.3+n*.36+.075,.03,.15,c,v=14)
        xx+=w+.006
for s in(-1.16,.46): caja(x+s,D-.2,z+.72,.03,.3,1.44,NOGAL,.004)
caja(x+.2,.85,z+.32,1.5,.42,.64,NOGAL,.02); caja(x+.08,.85,z+.655,1.15,.34,.03,NEGRO,.01); caja(x+.78,.92,z+.72,.24,.26,.12,NEGRO); caja(x+.78,.98,z+.88,.26,.03,.18,NEGRO); cil(x+.78,.98,z+.8,.015,.12,METAL)
for k,(c,w,h) in enumerate([(NARAN,.1,.16),(VERDE,.07,.22),(PAPEL,.14,.1),(ROJO,.08,.13),(MOSTA,.12,.08)]): caja(x-.4+k*.17,.84,z+.67+h/2,w,.1,h,c,.008)
caja(x-.9,.7,z+.16,.5,.4,.3,ROBLE,.01)
for k in range(12): bpy.ops.mesh.primitive_uv_sphere_add(radius=.06,location=(x-1.07+(k%4)*.115,.58+(k//4)*.12,z+.34),segments=14,ring_count=8); bpy.context.object.data.materials.append(random.choice([ROJO,NARAN,VERDE]))
for s in(-.55,.55): colgante(x+s,1.1,z+RH,.38,NEGRO)
# 0 der: la pausa del trabajo
x,z=hx(1),hz(0)
mesa(x+.1,1.15,z,1.45,.65,.56,ROBLE)
for s in(-.45,.0,.5): silla(x+.1+s,.72,z,NEGRO,math.pi+random.uniform(-.2,.2)); silla(x+.1+s,1.62,z,NEGRO,random.uniform(-.15,.15))
for k in range(5): cil(x-.4+k*.26,1.12+.12*(-1)**k,z+.625,.035,.08,random.choice([PAPEL,CELE,NARAN]),v=18)
caja(x-.75,D-.22,z+.42,.85,.38,.84,NOGAL); caja(x-.9,D-.22,z+1.03,.28,.28,.36,NEGRO,.02); caja(x-.9,D-.37,z+.95,.12,.04,.03,METAL); cil(x-.55,D-.25,z+.9,.05,.12,METAL)
caja(x+.55,D-.03,z+1.25,.85,.03,.55,NOGAL); caja(x+.55,D-.05,z+1.25,.78,.01,.48,mat('corcho',(.42,.24,.11),.9,ruido=.3,esc=40),0)
for k in range(13): caja(x+.25+(k%5)*.15,D-.06,z+1.41-(k//5)*.15,.1,.004,.1,random.choice([PAPEL,MOSTA,CELE,PAPEL,NARAN]),0,rot=(0,random.uniform(-.12,.12),0))
for k in range(3): barra((x-1.1+k*.001,D-.03,z+1.5),(x-1.1,D-.1,z+1.5),.008,METAL)
for s in(-.35,.35): colgante(x+.1+s,1.15,z+RH,.5,VERDE,.16)
# 1 izq: el médico
x,z=hx(0),hz(1)
mesa(x-.45,1.25,z,1.05,.55,.56,ROBLE); caja(x-.62,1.35,z+.78,.36,.025,.25,NEGRO); cil(x-.62,1.36,z+.64,.02,.1,METAL); caja(x-.4,1.12,z+.59,.24,.16,.008,PAPEL,0); silla(x-.75,1.75,z,NOGAL); silla(x-.25,.72,z,NOGAL,math.pi-.3); silla(x-.8,.72,z,NOGAL,math.pi+.25); flexo(x-.1,1.32,z+.58)
caja(x+.72,1.5,z+.42,.6,1.35,.12,TELA,.04); caja(x+.72,2.02,z+.55,.56,.4,.12,TELA,.05,rot=(.5,0,0)); caja(x+.72,1.3,z+.485,.45,1.0,.006,PAPEL,0)
for i in(-1,1):
    for j in(.95,2.0): cil(x+.72+i*.25,j,z+.18,.018,.36,METAL)
caja(x-.6,D-.02,z+1.32,.42,.02,.58,BLANCO)
for k,n in enumerate([1,2,3,4,5]):
    for j in range(n): caja(x-.6+(j-(n-1)/2)*(.075-.008*k),D-.035,z+1.53-k*.1,.05-.007*k,.004,.055-.008*k,NEGRO,0)
caja(x+.6,D-.12,z+1.35,.65,.2,.4,BLANCO); caja(x+.6,D-.225,z+1.35,.1,.01,.03,ROJO,0); caja(x+.6,D-.225,z+1.35,.03,.01,.1,ROJO,0); planta(x-1.05,2.0,z,1.3); colgante(x-.45,1.2,z+RH,.42,BLANCO,.17,P=40)
# 1 der: el colegio
x,z=hx(1),hz(1)
caja(x,D-.03,z+1.18,1.7,.03,.75,NOGAL); caja(x,D-.05,z+1.18,1.6,.01,.66,PIZARRA,0); caja(x,D-.08,z+.8,1.6,.07,.025,NOGAL)
cu=bpy.data.curves.new('t','FONT'); cu.body='Goedemorgen!'; cu.size=.2; cu.align_x='CENTER'; to=bpy.data.objects.new('t',cu); to.location=(x,D-.06,z+1.2); to.rotation_euler=(math.pi/2,0,0); cu.materials.append(mat('tiza',(.8,.8,.76),.95,ruido=.3,esc=60)); sc.collection.objects.link(to)
for f in range(2):
    for k in range(3):
        X=x-.72+k*.72; Y=.62+f*.72; mesa(X,Y+.25,z,.5,.32,.38,ROBLE,.03); silla(X,Y-.08,z,[CELE,NARAN,VERDE][(k+f)%3],math.pi,.78); caja(X-.08,Y+.24,z+.405,.16,.12,.012,random.choice([PAPEL,ROJO,CELE]),.002,rot=(0,0,random.random()-.5))
for k in range(7): barra((x-1.15+k*.38,D-.08,z+1.78-.04*math.sin(k*.5)),(x-1.15+(k+1)*.38,D-.08,z+1.78-.04*math.sin((k+1)*.5)),.004,NEGRO)
for k in range(12): caja(x-1.08+k*.195,D-.09,z+1.71,.1,.004,.11,[ROJO,MOSTA,CELE,VERDE][k%4],0,rot=(0,.785,0))
for s in(-.55,.55): colgante(x+s,1.1,z+RH,.32,BLANCO,.16)
# 2 izq: la cena con su familia
x,z=hx(0),hz(2)
mesa(x,1.2,z,1.55,.75,.56,NOGAL)
for s in(-.5,0,.5): silla(x+s,.68,z,ROBLE,math.pi); silla(x+s,1.72,z,ROBLE)
for s in(-.5,0,.5):
    for j in(-.22,.22): cil(x+s,1.2+j,z+.59,.1,.012,PAPEL); cil(x+s+.14,1.2+j*.7,z+.64,.028,.1,mat('vaso',(.9,.95,1),.05,trans=1),v=16)
cil(x,1.2,z+.64,.13,.12,TERRA); cil(x-.27,1.2,z+.7,.035,.24,VERDE,r2=.02)
caja(x-.55,D-.02,z+1.25,.5,.03,.38,LATON); caja(x-.55,D-.04,z+1.25,.44,.01,.32,mat('cuadro',(.2,.3,.36),.8,ruido=.8,esc=4),0); caja(x+.35,D-.02,z+1.3,.3,.03,.4,NOGAL); caja(x+.35,D-.04,z+1.3,.25,.01,.35,TERRA,0)
caja(x+.95,D-.2,z+.4,.5,.34,.8,NOGAL); planta(x+.95,D-.2,z+.8,.8)
colgante(x,1.2,z+RH,.5,LATON,.24,P=62)
# 2 der: el salón, la calle, tus amigos
x,z=hx(1),hz(2)
caja(x-.1,1.65,z+.2,1.4,.6,.24,AZUL,.06); caja(x-.1,1.92,z+.48,1.4,.2,.5,AZUL,.07)
for s in(-1,1): caja(x-.1+s*.72,1.65,z+.33,.16,.6,.36,AZUL,.06)
for s,c in((-.4,MOSTA),(.25,CELE)): caja(x+s,1.75,z+.48,.32,.12,.3,c,.05,rot=(-.3,0,.1))
mesa(x-.1,.95,z,.8,.42,.28,ROBLE,.03); cil(x-.25,.95,z+.34,.032,.08,PAPEL); cil(x+.05,.92,z+.34,.032,.08,NARAN); caja(x+.2,1.0,z+.31,.2,.14,.02,ROJO)
cil(x+.98,1.75,z+.01,.13,.02,NEGRO); cil(x+.98,1.75,z+.6,.012,1.2,NEGRO); cil(x+.98,1.75,z+1.27,.17,.24,PANT,r2=.12); luz(x+.98,1.75,z+1.24,24,.09)
caja(x-.95,D-.16,z+.75,.45,.28,1.5,NOGAL)
for n in range(4): caja(x-.95,D-.32,z+.2+n*.36,.42,.06,.02,ROBLE,.002); libros(x-1.14,x-.77,D-.36,z+.21+n*.36,.22)
caja(x+.15,D-.02,z+1.32,.75,.03,.42,NOGAL); caja(x+.15,D-.04,z+1.32,.69,.01,.36,mat('cuadro2',(.45,.3,.18),.8,ruido=.8,esc=3),0); planta(x+.55,2.05,z,1.1); colgante(x-.1,1.0,z+RH,.3,NEGRO,.13)
# ---- vecinas, muelle, agua
for s,h,m in((-1,6.1,LAD2),(1,5.6,LAD2)):
    X=s*6.15; caja(X,1.3,h/2,5.9,2.4,h,m,0); caja(X,1.25,h+.1,6.05,2.5,.2,BLANCO)
    for p in range(3):
        for k in range(4):
            wx=X+(k-1.5)*1.35; wz=1.05+p*1.8; caja(wx,.08,wz,.78,.06,1.25,BLANCO); vd=mat('v',(.03,.05,.09),.08); caja(wx,.045,wz,.66,.02,1.13,vd,0); caja(wx,.03,wz,.03,.03,1.13,BLANCO,0); caja(wx,.03,wz+.1,.66,.03,.03,BLANCO,0)
adoq=mat('adoq',(.07,.075,.085),.5); nt=adoq.node_tree; b=nt.nodes['Principled BSDF']; tc=nt.nodes.new('ShaderNodeTexCoord'); vo=nt.nodes.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value=6.5; vo.feature='DISTANCE_TO_EDGE'; bu=nt.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.9; bu.inputs['Distance'].default_value=.03; cr=nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[1].position=.12
nt.links.new(tc.outputs['Object'],vo.inputs[0]); nt.links.new(vo.outputs[0],cr.inputs[0]); nt.links.new(cr.outputs[0],bu.inputs['Height']); nt.links.new(bu.outputs[0],b.inputs['Normal']); b.inputs['Roughness'].default_value=.28
caja(0,-.75,-.33,40,1.9,.25,adoq,0); caja(0,-1.75,-.5,40,.22,.55,BLANCO if 0 else mat('piedra',(.16,.16,.17),.7,ruido=.3,bump=.2),.03)
bpy.ops.mesh.primitive_plane_add(size=60,location=(0,-31.8,-1.0)); ag=bpy.context.object; am=mat('agua',(.004,.009,.018),.04); nt=am.node_tree; b=nt.nodes['Principled BSDF']; tc=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1,3.2,1); no=nt.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=1.5; no.inputs['Detail'].default_value=4; bu=nt.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.22; bu.inputs['Distance'].default_value=.12
nt.links.new(tc.outputs['Object'],mp.inputs[0]); nt.links.new(mp.outputs[0],no.inputs[0]); nt.links.new(no.outputs[0],bu.inputs['Height']); nt.links.new(bu.outputs[0],b.inputs['Normal']); ag.data.materials.append(am)
caja(0,-1.8,-1.3,40,.1,1.6,LAD2,0)
# bicicleta y farola
def rueda(x,y,z,r=.31):
    bpy.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=.018,location=(x,y,z),rotation=(math.pi/2,0,0),major_segments=40); bpy.context.object.data.materials.append(NEGRO)
    for k in range(12): t=k*math.pi/6; barra((x,y,z),(x+math.cos(t)*r,y,z+math.sin(t)*r),.002,METAL)
bx,by,bz=-.05,-1.0,.11
rueda(bx-.48,by,bz); rueda(bx+.48,by,bz); A=(bx-.48,by,bz);B=(bx-.04,by,bz-.03);C=(bx-.16,by,bz+.5);Dd=(bx+.32,by,bz+.52);E_=(bx+.48,by,bz)
for p,q in((A,B),(A,C),(B,C),(B,Dd),(C,Dd),(Dd,E_)): barra(p,q,.016,AZUL)
barra(Dd,(bx+.27,by,bz+.72),.014,METAL); barra((bx+.27,by-.24,bz+.74),(bx+.27,by+.24,bz+.74),.013,NEGRO); barra(C,(bx-.19,by,bz+.62),.014,METAL); caja(bx-.2,by,bz+.65,.24,.13,.05,NOGAL,.02); caja(bx+.52,by,bz+.52,.28,.3,.2,ROBLE,.02)
cil(-3.35,-1.25,1.2,.035,2.8,NEGRO); cil(-3.35,-1.25,-.05,.08,.35,NEGRO); cil(-3.35,-1.25,2.72,.13,.26,mat('farol',(1,.75,.45),.4,emi=5),r2=.17,v=6); cil(-3.35,-1.25,2.93,.2,.14,NEGRO,r2=.03,v=6)
fl=bpy.data.lights.new('f','POINT'); fl.energy=20; fl.color=(1,.66,.36); fl.shadow_soft_size=.12; fo=bpy.data.objects.new('f',fl); fo.location=(-3.35,-1.45,2.6); sc.collection.objects.link(fo)
# ---- cielo, luna, cámara
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; nt=w.node_tree; bg=nt.nodes['Background']; tc=nt.nodes.new('ShaderNodeTexCoord'); sp=nt.nodes.new('ShaderNodeSeparateXYZ'); cr=nt.nodes.new('ShaderNodeValToRGB'); e=cr.color_ramp.elements; e[0].position=.0; e[0].color=(.05,.085,.15,1); e[1].position=.55; e[1].color=(.006,.01,.035,1); q=e.new(.18); q.color=(.022,.042,.11,1)
nt.links.new(tc.outputs['Generated'],sp.inputs[0]); nt.links.new(sp.outputs[2],cr.inputs[0]); nt.links.new(cr.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=1.0
su=bpy.data.lights.new('m','AREA'); su.energy=260; su.size=8; su.color=(.45,.62,1); so=bpy.data.objects.new('m',su); so.location=(-7,-11,11); so.rotation_euler=(Vector((0,0,3))-Vector(so.location)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(so)
cd=bpy.data.cameras.new('c'); cam=bpy.data.objects.new('c',cd); sc.collection.objects.link(cam); sc.camera=cam; cam.location=(0,-22,3.6); cam.rotation_euler=(math.pi/2,0,0); cd.sensor_fit='HORIZONTAL'; cd.lens=36*22/7.6; cd.shift_y=.02
r=sc.render; r.engine='CYCLES'; r.resolution_x=W; r.resolution_y=int(W*16/9); r.resolution_percentage=100; c=sc.cycles; c.samples=S; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=5; c.sample_clamp_indirect=4; c.device='CPU'
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=.55

from bpy_extras.object_utils import world_to_camera_view as wc
import json
bpy.context.view_layer.update()
def rect(x0,x1,z0_,z1): 
    p=wc(sc,cam,Vector((x0,-.1,z0_))); q=wc(sc,cam,Vector((x1,-.1,z1))); return [p.x,p.y,q.x,q.y]
R={'casa':[0,0,1,1]}
for n,p,i in(('super',0,0),('trabajo',0,1),('medico',1,0),('colegio',1,1),('familia',2,0),('amigos',2,1)): R[n]=rect(hx(i)-RW/2-.1,hx(i)+RW/2+.1,hz(p)-.1,hz(p)+RH+.08)
R['cartas']=rect(-1.1,1.1,z0-.02,z0+1.5)
json.dump(R,open(DIR+'/rects.json','w'))
r.image_settings.file_format='PNG'
luces=[o for o in sc.objects if o.type=='LIGHT' and o.name.startswith('l')]
for n in QUE:
    nombre,esc=(n.split('@')+['1'])[:2]; r.resolution_percentage=int(float(esc)*100)
    b=R[nombre]; r.use_border=nombre!='casa'; r.use_crop_to_border=r.use_border; r.border_min_x,r.border_min_y,r.border_max_x,r.border_max_y=b
    for on in(1,0):
        for o in luces: o.hide_render=not on
        BOMB.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=22 if on else 0
        PANT.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=1.6 if on else 0
        r.filepath=f'{DIR}/{nombre}-{"on" if on else "off"}.png'; bpy.ops.render.render(write_still=True); print('HECHO',r.filepath,flush=True)
