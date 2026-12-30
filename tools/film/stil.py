from kropp import *
import sys, os
from mathutils.kdtree import KDTree
from mathutils import noise
N=sys.argv[1]; W=sys.argv[2]; RES=float(sys.argv[3]) if len(sys.argv)>3 else 1
def lin(h): 
    c=[int(h[i:i+2],16)/255 for i in(1,3,5)]; return tuple((x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for x in c)+(1,)
AKS='#d9a08b'
clear(); sc=bpy.context.scene
# ---------- muskelkart i hvilestilling
def felt(p,fine=False):
    """gir liste (navn, verdi-funksjon) der verdi>0 er inne i muskelen"""
    J={k:np.array(p.pb[b].bone.head_local if e=='h' else p.pb[b].bone.tail_local) for k,b,e in(('H','upperleg01.L','h'),('K','lowerleg01.L','h'),('A','foot.L','h'),('S','upperarm01.L','h'),('E','lowerarm01.L','h'),('W','wrist.L','h'))}
    def syl(a,b,tc,ta,pc,pa,pw=2.4):
        A,B=J[a],J[b]; ax=B-A; Ln=np.linalg.norm(ax); ax/=Ln; fr=np.array([0,-1,0.]); fr-=ax*fr.dot(ax); fr/=np.linalg.norm(fr); si=np.cross(fr,ax); 
        if si[0]<0 or (a in'SE' and si[2]<0): si=-si
        def g(q):
            d=q-A; t=d.dot(ax)/Ln; r=d-ax*d.dot(ax); ph=math.degrees(math.atan2(r.dot(si),r.dot(fr))); dp=(ph-pc+180)%360-180
            return 1-((abs(t-tc)/ta)**pw+(abs(dp)/pa)**pw)**(1/pw)
        return g
    zS,zH=J['S'][2],J['H'][2]; T=zS-zH; xS=J['S'][0]
    def plan(xc,zc,xa,za,back,skew=0,pw=2.6):
        def g(q,n):
            if (n[1]>.12)!=back and abs(n[1])>.12: return -1
            x=(q[0]-xc*xS)/(xa*xS); z=(q[2]-(zH+zc*T))/(za*T); x-=skew*z; return 1-(abs(x)**pw+abs(z)**pw)**(1/pw)
        return g
    hips=J['H']
    def sete(q,n):
        d=(q-(hips+np.array([.012,.075,-.012])))/np.array([.088,.095,.098]); return (1-np.linalg.norm(d)) if n[1]>-.25 else -1
    M=[('forside',syl('H','K',.50,.45,18,74,2.3)),('sete',sete)]
    if fine:
        M=[('forside',syl('H','K',.45,.42,4,25)),('forside',syl('H','K',.5,.42,60,29)),('forside',syl('H','K',.74,.2,-48,26)),('sete',sete),
           ('x',syl('H','K',.32,.3,-88,28)),('x',syl('H','K',.56,.38,148,24)),('x',syl('H','K',.56,.38,-156,24)),
           ('x',syl('K','A',.38,.34,28,24)),('x',syl('K','A',.25,.22,152,34)),('x',syl('K','A',.28,.25,-142,36)),('x',syl('K','A',.42,.34,82,20)),
           ('x',syl('S','E',.12,.42,62,42)),('x',syl('S','E',.10,.40,-14,32)),('x',syl('S','E',.10,.40,150,38)),('x',syl('S','E',.63,.29,-10,46)),('x',syl('S','E',.62,.32,172,50)),
           ('x',syl('E','W',.27,.27,25,42)),('x',syl('E','W',.33,.33,-65,34)),('x',syl('E','W',.33,.33,130,48)),
           ('b',plan(.50,.80,.47,.135,False,.12)),
           *[('b',plan(.165,z,.135,.052,False,0,3.5)) for z in(.605,.485,.365)],('b',plan(.15,.19,.12,.105,False,.12)),
           ('b',plan(.56,.36,.20,.20,False,.10)),('b',plan(.62,.60,.17,.085,False,-.5)),
           ('b',plan(.30,.93,.29,.23,True,-.35)),('b',plan(.60,.70,.33,.09,True,-.4)),('b',plan(.52,.45,.36,.20,True,.35)),('b',plan(.16,.20,.14,.20,True,0))]
    def verdi(q,n):
        q=np.array(q); n=np.array(n)
        if q[0]<0: q=q*[-1,1,1]; n=n*[-1,1,1]
        out=[]
        for nm,g in M:
            v=g(q,n) if g.__code__.co_argcount==2 else g(q); out.append((nm,v))
        return out
    return verdi
def vekt_i(o,navn):
    """andel av punktet som styres av bein med disse navnene"""
    ids={g.index for g in o.vertex_groups if any(g.name.startswith(x) for x in navn)}; out=[]
    for v in o.data.vertices:
        s=sum(g.weight for g in v.groups) or 1; out.append(sum(g.weight for g in v.groups if g.group in ids)/s)
    return out
def merk(o,p,fine=False):
    ck=f'mrk_{N}_{o.name}_{len(o.data.vertices)}.npy'
    if os.path.exists(ck):
        d=np.load(ck); [o.data.attributes.new(k,'FLOAT','POINT').data.foreach_set('value',d[i]) for i,k in enumerate(('mus','alle'))]; return
    f=felt(p,fine); me=o.data; a=me.attributes.new('mus','FLOAT','POINT'); b=me.attributes.new('alle','FLOAT','POINT')
    ben=vekt_i(o,('upperleg','pelvis','root','spine05','lowerleg')); lar=vekt_i(o,('upperleg','pelvis','root','spine05')); legg=vekt_i(o,('lowerleg','foot')); arm=vekt_i(o,('upperarm','shoulder','clavicle')); ua=vekt_i(o,('lowerarm','wrist')); bol=vekt_i(o,('spine','breast','clavicle','shoulder','root','pelvis','neck','upperarm'))
    for i,v in enumerate(me.vertices):
        vs=f(v.co,v.normal); hit=[-1]; al=[]
        for j,(nm,x) in enumerate(vs):
            if nm in('forside','sete'): x=x if ben[i]>.5 else -1; hit.append(x)
            elif fine:
                k=j-4; x=x if (k<3 and lar[i]>.5) or (3<=k<7 and legg[i]>.5) or (7<=k<12 and arm[i]>.35 and abs(v.co.x)>.12) or (12<=k<15 and ua[i]>.5) or (nm=='b' and bol[i]>.6 and arm[i]<.9) else -1
            al.append(x)
        al.sort(); a.data[i].value=max(hit); b.data[i].value=al[-1]-max(al[-2],0)*.95 if len(al)>1 else al[-1]
    d=np.zeros((2,len(me.vertices)),'f'); a.data.foreach_get('value',d[0]); b.data.foreach_get('value',d[1]); np.save(ck,d)
# ---------- materialer
def klipp(m,ut):
    nt=m.node_tree; o=[n for n in nt.nodes if n.type=='OUTPUT_MATERIAL'][0]; a=nt.nodes.new('ShaderNodeAttribute'); a.attribute_name='klipp'; g=nt.nodes.new('ShaderNodeMath'); g.operation='GREATER_THAN'; g.inputs[1].default_value=0; nt.links.new(a.outputs['Fac'],g.inputs[0]); t=nt.nodes.new('ShaderNodeBsdfTransparent'); x=nt.nodes.new('ShaderNodeMixShader'); nt.links.new(g.outputs[0],x.inputs[0]); nt.links.new(t.outputs[0],x.inputs[1]); nt.links.new(ut,x.inputs[2]); nt.links.new(x.outputs[0],o.inputs[0])
def mat(navn,farge,rough=.75,mus=None,kant=.03,spec=.25,sss=0,linjer=None):
    m=bpy.data.materials.new(navn); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=rough; b.inputs['Specular IOR Level'].default_value=spec; b.inputs['Base Color'].default_value=lin(farge)
    if sss: b.inputs['Subsurface Weight'].default_value=sss; b.inputs['Subsurface Radius'].default_value=(.02,.008,.005); b.inputs['Subsurface Scale'].default_value=.5
    col=None
    def bland(attr,fra,til,lo,hi):
        at=nt.nodes.new('ShaderNodeAttribute'); at.attribute_name=attr; r=nt.nodes.new('ShaderNodeMapRange'); r.interpolation_type='SMOOTHSTEP'; r.inputs[1].default_value=lo; r.inputs[2].default_value=hi; nt.links.new(at.outputs['Fac'],r.inputs[0])
        x=nt.nodes.new('ShaderNodeMix'); x.data_type='RGBA'; nt.links.new(r.outputs[0],x.inputs[0])
        if isinstance(fra,str): x.inputs[6].default_value=lin(fra)
        else: nt.links.new(fra,x.inputs[6])
        x.inputs[7].default_value=lin(til); return x.outputs[2]
    if linjer: col=bland('alle',farge,linjer,0,kant*2)
    if mus: col=bland('mus',col if col else farge,mus,0,kant)
    if col: nt.links.new(col,b.inputs['Base Color'])
    if navn=='topp': klipp(m,b.outputs[0])
    if navn=='sko':
        g=nt.nodes.new('ShaderNodeNewGeometry'); x=nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(g.outputs['Position'],x.inputs[0]); l=nt.nodes.new('ShaderNodeMath'); l.operation='LESS_THAN'; l.inputs[1].default_value=.020; nt.links.new(x.outputs[2],l.inputs[0]); q=nt.nodes.new('ShaderNodeMix'); q.data_type='RGBA'; q.inputs[6].default_value=lin(farge); q.inputs[7].default_value=lin('#e6dbd5'); nt.links.new(l.outputs[0],q.inputs[0]); nt.links.new(q.outputs[2],b.inputs['Base Color'])
    return m
def lys(key=105,fyll=22,kant=150,verden=.17,storl=2.2):
    def a(loc,e,s,til=(0,0,.95)):
        l=bpy.data.lights.new('l','AREA'); l.energy=e; l.size=s; o=bpy.data.objects.new('l',l); sc.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(til)-o.location).to_track_quat('-Z','Y').to_euler()
    v=math.radians(VINKEL); R=lambda x,y,z:(x*math.cos(v)+y*math.sin(v)*1.0,-x*math.sin(v)+y*math.cos(v),z)
    a(R(-1.7,-2.6,3.1),key,storl); a(R(2.6,-2.2,1.2),fyll,3); a(R(1.9,2.4,2.6),kant,1.2); a(R(-2.4,2.0,1.8),kant*.6,1.2)
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(1,.93,.89,1); w.node_tree.nodes['Background'].inputs[1].default_value=verden
VINKEL=-38 if W=='staa' else -61
def kamera(px=900,py=1000,skala=2.12,mz=.93):
    c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=skala; o=bpy.data.objects.new('c',c); sc.collection.objects.link(o); sc.camera=o
    a=math.radians(VINKEL); o.location=(4*math.sin(a),-4*math.cos(a),mz+.42); o.rotation_euler=(Vector((0,0,mz))-o.location).to_track_quat('-Z','Y').to_euler(); o.location.x+=0
    if W=='boy': o.location+=Vector((math.cos(a),math.sin(a),0))*0
    sc.render.resolution_x=int(px*RES); sc.render.resolution_y=int(py*RES); return o
def gulv():
    bpy.ops.mesh.primitive_plane_add(size=12); g=bpy.context.object; g.is_shadow_catcher=True; g.data.materials.append(mat('g','#888888')); return g
def tegn(fil,samples=72):
    sc.render.engine='CYCLES'; sc.cycles.samples=int(samples); sc.cycles.use_denoising=True; sc.render.film_transparent=True; sc.view_settings.view_transform='Standard'; sc.render.filepath=fil; bpy.ops.render.render(write_still=True)
def hvile(o): return o.data
def skall(p,navn,keep,dx,sub=1,kutt=(),fn=None,glatt=0):
    """klær/hår: kopi av huden, kuttet rent i hvilestilling og flyttet utover"""
    def ed(bm):
        for co,no in kutt: bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=co,plane_no=no,clear_outer=True,dist=1e-5)
        for _ in range(glatt): bmesh.ops.smooth_vert(bm,verts=[v for v in bm.verts if not v.is_boundary],factor=.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)
        bm.normal_update()
        for v in bm.verts: v.co+=v.normal*(dx(v) if callable(dx) else dx)
    o=p.part(navn,keep,sub=sub,edit=ed); s=o.modifiers.new('t','SOLIDIFY'); s.thickness=.006; s.offset=-1; return o
def klaer(p,topp=True,sko=True,kvinne=False,farger=('#4a403c','#2f2826','#e8dcd5')):
    b=lambda n:p.pb[n].bone; H=b('upperleg01.L').head_local; K=b('lowerleg01.L').head_local; S=b('upperarm01.L').head_local; ut=[]
    kr=lambda c,k:k=='body'
    arm=lambda c:abs(c[0])>S.x*1.02
    mid=H.z+(S.z-H.z)*(.36 if not kvinne else .30); hem=K.z+(H.z-K.z)*(.40 if not kvinne else .62)
    bukse=skall(p,'bukse',lambda c,k:k=='body' and hem-.06<c[2]<mid+.05 and abs(c[0])<S.x+.05 and not(c[2]>H.z-.12 and abs(c[0])>H.x+.16),lambda v:.007+(.012*max(0,(H.z-.02-v.co.z)/(H.z-hem)) if not kvinne else 0),kutt=[((0,0,mid),(0,0,1)),((0,0,hem),(0,0,-1))],glatt=2)
    ut.append(('bukse',bukse,farger[0]))
    if topp:
        E=b('lowerarm01.L').head_local; ad=(E-S).normalized(); hud0=[i for f,k in zip(F,FG) if k=='body' for i in f]
        hals=p.P[[i for i in hud0 if abs(p.P[i][2]-(S.z+.10))<.02 and abs(p.P[i][0])<.08]].mean(0); nd=mid-.055 if not kvinne else H.z+(S.z-H.z)*.60
        nc=Vector((0,float(hals[1])-(.012 if not kvinne else .02),S.z+(.075 if not kvinne else .045))); nr=.088 if not kvinne else .098
        def kl(q):
            q=Vector((abs(q[0]),q[1],q[2])); d=min(q.z-nd,(q-nc).length-nr)
            if not kvinne: d=min(d,(S+(E-S)*.50-q).dot(ad) if q.x>S.x*1.0 else 9)
            else:
                a=q-Vector((S.x*1.06,S.y,S.z-.015)); d=min(d,math.sqrt(a.y**2+a.z**2+(a.x*.95)**2)-.082,S.x*1.0-q.x)
            return d
        tr=skall(p,'topp',lambda c,k:k=='body' and nd-.05<c[2]<S.z+.125 and abs(c[0])<S.x+(.22 if not kvinne else .06) and (abs(c[0])<S.x or c[2]>S.z-.26),lambda v:.007 if kvinne else .012,glatt=2,sub=3); ka=tr.data.attributes.new('klipp','FLOAT','POINT')
        for v in tr.data.vertices: ka.data[v.index].value=kl(v.co)*10
        ut.append(('topp',tr,farger[1]))
    if sko:
        A=b('foot.L').head_local; zt=A.z+.012
        for sd in(1,-1):
            o=p.part('sko'+str(sd),lambda c,k:k=='body' and c[2]<zt+.03 and c[0]*sd>0,sub=0,edit=lambda bm:(bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,0,zt),plane_no=(0,.35,1),clear_outer=True),bmesh.ops.holes_fill(bm,edges=[e for e in bm.edges if e.is_boundary],sides=0)))
            d=o.modifiers.new('r','REMESH'); d.mode='VOXEL'; d.voxel_size=.007; d.use_smooth_shade=True
            q=o.modifiers.new('d','DISPLACE'); q.strength=.016; q.mid_level=0
            r=o.modifiers.new('r2','REMESH'); r.mode='VOXEL'; r.voxel_size=.006; r.use_smooth_shade=True
            z=o.modifiers.new('s','SMOOTH'); z.factor=.6; z.iterations=14; ut.append(('sko',o,farger[2]))
    return ut
def ansikt(p,hud,mork='#2a1d18'):
    for sd in 'lr':
        o=p.part('oye'+sd,lambda c,k:k==f'helper-{sd}-eye',sub=1); o.data.materials.append(mat('oye',mork,.25))
def har(p,farge,hale=False,lengde=.009):
    hb=p.pb['head'].bone; h=hb.head_local; t=hb.tail_local; oy=np.mean([p.P[f].mean(0) for f,k in zip(F,FG) if k=='helper-l-eye'],0); kr=[f for f,k in zip(F,FG) if k=='body']
    top=max(p.P[i][2] for f in kr for i in f); fr=min(p.P[i][1] for f in kr for i in f if p.P[i][2]>oy[2])
    pann=oy[2]+(top-oy[2])*.50; cy=float(np.mean([p.P[i][1] for f in kr for i in f if p.P[i][2]>oy[2]+.03]))
    def grense(y): # hårgrense: pannen, ned foran øret, nakken
        d=(y-fr); return pann if d<.028 else pann-(d-.028)*1.9 if d<.075 else max(oy[2]-.052,pann-.047*1.9-(d-.075)*.9)
    def keep(c,k): return k=='body' and c[2]>grense(c[1])-.004 and not (abs(c[0])>.0735 and c[2]<oy[2]+.032)
    def ed(v):
        d=min(1,max(0,(v.co.z-grense(v.co.y))/.03)); return .002+lengde*d*(1+.35*max(0,(v.co.z-pann)/.06))
    o=skall(p,'har',keep,ed,glatt=3,sub=2); o.data.materials.append(mat('har',farge,.6)); ut=[o]
    if hale:
        bpy.context.view_layer.update(); M=p.rig.matrix_world@p.pb['head'].matrix@p.pb['head'].bone.matrix_local.inverted(); a=Vector((0,cy+.098,pann-.005)); g=Vector((0,0,-1))
        pts=[M@(a+Vector((0,-.03,-.004)))]; r0=M.to_3x3(); d=(r0@Vector((0,1,.25))).normalized(); q=M@a; pts.append(q)
        for i in range(7): d=(d+g*.42).normalized(); q=q+d*.036; pts.append(q)
        cu=bpy.data.curves.new('hale','CURVE'); cu.dimensions='3D'; cu.bevel_depth=.026; cu.bevel_resolution=8; cu.resolution_u=12; sp=cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts)-1)
        for i,(bp,q) in enumerate(zip(sp.bezier_points,pts)): bp.co=q; bp.handle_left_type=bp.handle_right_type='AUTO'; bp.radius=(.5,.62,1,1.08,1.05,.95,.75,.48,.12)[i]
        ho=bpy.data.objects.new('hale',cu); sc.collection.objects.link(ho); ho.data.materials.append(o.data.materials[0]); ut.append(ho)
    return ut
def fest(o,bein):
    pass
