import bpy, bmesh, json, math, numpy as np
from mathutils import Vector, Matrix, Quaternion
D='mh/makehuman/data/'
V0=[];F=[];FG=[];g=''
for l in open(D+'3dobjs/base.obj'):
    if l.startswith('v '): V0.append([float(x) for x in l.split()[1:4]])
    elif l.startswith('g '): g=l[2:].strip()
    elif l.startswith('f '): F.append([int(p.split('/')[0])-1 for p in l.split()[1:]]); FG.append(g)
V0=np.array(V0)
RIG=json.load(open(D+'rigs/default.mhskel')); WGT=json.load(open(D+'rigs/default_weights.mhw'))['weights']
def target(V,name,w):
    for l in open(D+'targets/'+name+'.target'):
        if l[0]=='#' or not l.strip(): continue
        a=l.split(); V[int(a[0])]+=w*np.array([float(x) for x in a[1:4]])
def shape(sex='male',muscle={'maxmuscle':.5,'averagemuscle':.5},weight='averageweight',extra=()):
    V=V0.copy()
    for r in('african','asian','caucasian'): target(V,f'macrodetails/{r}-{sex}-young',1/3)
    for m,w in muscle.items():
        target(V,f'macrodetails/universal-{sex}-young-{m}-{weight}',w)
        try: target(V,f'macrodetails/proportions/{sex}-young-{m}-{weight}-idealproportions',w*.8)
        except FileNotFoundError: pass
    for n,w in extra: target(V,n,w)
    P=np.c_[V[:,0],-V[:,2],V[:,1]]*.1
    body=sorted({i for f,k in zip(F,FG) if k=='body' for i in f}); P[:,2]-=P[body,2].min(); return P
def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)
class Person:
    def __init__(s,P):
        s.P=P; s.J={k:Vector(P[v].mean(0)) for k,v in RIG['joints'].items()}
        arm=bpy.data.armatures.new('rig'); s.rig=bpy.data.objects.new('rig',arm); bpy.context.collection.objects.link(s.rig)
        bpy.context.view_layer.objects.active=s.rig; bpy.ops.object.mode_set(mode='EDIT')
        for n,b in RIG['bones'].items():
            e=arm.edit_bones.new(n); e.head=s.J[b['head']]; e.tail=s.J[b['tail']]
            if e.length<1e-4: e.tail=e.head+Vector((0,0,.01))
        for n,b in RIG['bones'].items():
            if b['parent']: arm.edit_bones[n].parent=arm.edit_bones[b['parent']]
        bpy.ops.object.mode_set(mode='POSE'); s.pb=s.rig.pose.bones
        for b in s.pb: b.rotation_mode='QUATERNION'
        s.parts=[]
    def part(s,name,keep,P=None,sub=1,edit=None,extra_offset=0):
        """del av kroppen: keep(face-senter i hvile, gruppe) -> bool"""
        P=s.P if P is None else P; fs=[f for f,k in zip(F,FG) if keep(P[f].mean(0),k)]
        used=sorted({i for f in fs for i in f}); mp={v:i for i,v in enumerate(used)}
        me=bpy.data.meshes.new(name); me.from_pydata([tuple(P[v]) for v in used],[],[[mp[i] for i in f] for f in fs]); me.update()
        o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o)
        for b,ws in WGT.items():
            vg=o.vertex_groups.new(name=b)
            for i,w in ws:
                if i in mp: vg.add([mp[i]],w,'REPLACE')
        if edit:
            bm=bmesh.new(); bm.from_mesh(me); edit(bm); bm.normal_update(); bm.to_mesh(me); bm.free()
        a=me.attributes.new('rest','FLOAT_VECTOR','POINT')
        for i,v in enumerate(me.vertices): a.data[i].vector=v.co
        me.shade_smooth()
        m=o.modifiers.new('arm','ARMATURE'); m.object=s.rig; m.use_deform_preserve_volume=True
        if sub: q=o.modifiers.new('sub','SUBSURF'); q.levels=q.render_levels=sub
        s.parts.append(o); return o
    # --- stilling
    def up(s): bpy.context.view_layer.update()
    def head(s,b): s.up(); return s.pb[b].head.copy()
    def tail(s,b): s.up(); return s.pb[b].tail.copy()
    def aim(s,b,d,side=None,restside=None):
        s.up(); p=s.pb[b]; M=p.matrix.copy(); h=M.translation.copy(); R=M.to_3x3().normalized(); d=Vector(d).normalized()
        R=R.col[1].rotation_difference(d).to_matrix()@R
        if side is not None:
            loc=p.bone.matrix_local.to_3x3().normalized().inverted()@Vector(restside); cur=R@loc
            a=(cur-d*cur.dot(d)).normalized(); t=Vector(side); t=(t-d*t.dot(d)).normalized(); an=a.angle(t); an*=1 if a.cross(t).dot(d)>0 else -1
            R=Matrix.Rotation(an,3,d)@R
        N=R.to_4x4(); N.translation=h; p.matrix=N; s.up()
    def rot(s,b,axis,deg):
        s.up(); p=s.pb[b]; M=p.matrix.copy(); h=M.translation.copy(); N=(Matrix.Rotation(math.radians(deg),3,Vector(axis))@M.to_3x3()).to_4x4(); N.translation=h; p.matrix=N; s.up()
    def move(s,delta):
        s.up(); p=s.pb['root']; M=p.matrix.copy(); M.translation+=Vector(delta); p.matrix=M; s.up()
    def ik(s,a,b,end,goal,pole,L1b,L2b):
        """a: ledd (posisjon), goal: endepunkt, pole: retningen mellomleddet peker"""
        goal=Vector(goal); L1,L2=L1b,L2b; v=goal-a; d=min(v.length,(L1+L2)*.999); u=v.normalized()
        x=(L1*L1-L2*L2+d*d)/(2*d); h=math.sqrt(max(L1*L1-x*x,0)); p=Vector(pole); p=(p-u*p.dot(u)).normalized(); return a+u*x+p*h
    def L(s,b1,b2): return (s.pb[b1].bone.head_local-s.pb[b2].bone.tail_local).length
    def leg(s,S,ankle,pole,toe):
        h=s.head('upperleg01.'+S); k=s.ik(h,None,None,ankle,pole,s.L('upperleg01.'+S,'upperleg02.'+S),s.L('lowerleg01.'+S,'lowerleg02.'+S))
        fwd=Vector((0,-1,0))
        t=Vector(k-h).normalized(); side=Vector(toe)
        for b in('upperleg01.','upperleg02.'): s.aim(b+S,k-h,side=(side if abs(t.dot(side.normalized()))<.8 else Vector((0,0,1))),restside=fwd)
        for b in('lowerleg01.','lowerleg02.'): s.aim(b+S,Vector(ankle)-k,side=side,restside=fwd)
        rf=s.pb['foot.'+S].bone; rd=(rf.tail_local-rf.head_local).normalized(); yaw=math.atan2(toe[0],-toe[1]); r0=math.atan2(rd.x,-rd.y)
        s.aim('foot.'+S,Matrix.Rotation(yaw-r0,3,'Z')@rd,side=(0,0,1),restside=(0,0,1)); return k
    def arm(s,S,wrist,pole,hand=None,palm=None,curl=0):
        a=s.head('upperarm01.'+S); e=s.ik(a,None,None,wrist,pole,s.L('upperarm01.'+S,'upperarm02.'+S),s.L('lowerarm01.'+S,'lowerarm02.'+S))
        # biceps over 0: forsiden av overarmen vender dit albuen bøyer seg. Uten den kan armen vri seg når den går over hodet
        f=Vector(wrist)-e; t=(e-a).normalized(); f=f-t*f.dot(t); bi=getattr(s,'biceps',False)
        for b in('upperarm01.','upperarm02.'): s.aim(b+S,e-a)
        if bi:   # øverste del av overarmen tar bare en del av vridningen, så skulderen ikke klemmes sammen
            R=s.pb['upperarm02.'+S].matrix.to_3x3().normalized()@s.pb['upperarm02.'+S].bone.matrix_local.to_3x3().normalized().inverted(); n=R@Vector((0,-1,0)); n=(n-t*n.dot(t)).normalized(); v=math.atan2(n.cross(f.normalized()).dot(t),n.dot(f.normalized()))
            s.vri=math.degrees(v); s.rot('upperarm01.'+S,t,s.vri*bi); s.rot('upperarm02.'+S,t,s.vri*(1-bi))
        J=s.J; sg=1 if S=='L' else -1; B=s.pb['wrist.'+S].bone
        k2=s.pb['finger2-1.'+S].bone.head_local; k5=s.pb['finger5-1.'+S].bone.head_local; w0=B.head_local; hd0=((k2+k5)/2-w0).normalized(); pn0=(k2-w0).cross(k5-w0).normalized()*(1 if S=='L' else -1)
        if pn0.dot(Vector((-sg,0,-.3)))<0: pn0=-pn0
        for b in('lowerarm01.','lowerarm02.'): s.aim(b+S,Vector(wrist)-e)
        if hand is not None:
            # vri underarmen halvveis med hånda
            s.aim('lowerarm02.'+S,Vector(wrist)-e,side=palm,restside=pn0); s.aim('wrist.'+S,hand,side=palm,restside=pn0)
        s.up(); R=s.pb['wrist.'+S].matrix.to_3x3().normalized()@B.matrix_local.to_3x3().normalized().inverted(); hd=(R@hd0).normalized(); pn=(R@pn0).normalized(); ax=hd.cross(pn).normalized()
        for f in range(2,6):
            for j,q in zip((1,2,3),(62,85,55)): s.rot(f'finger{f}-{j}.{S}',ax,q*curl)
        for j,q in zip((1,2,3),(18,30,35)): s.rot(f'finger1-{j}.{S}',(ax*.35+hd*.9*(-1 if S=='L' else 1)).normalized(),q*curl)
        return e
def spine(p,lean,look=0,yaw=0):
    """lean: grader framover fra loddrett"""
    d=lambda a:(0,-math.sin(math.radians(a)),math.cos(math.radians(a)))
    rest={b:math.degrees(math.atan2(-(p.pb[b].bone.tail_local-p.pb[b].bone.head_local).y,(p.pb[b].bone.tail_local-p.pb[b].bone.head_local).z)) for b in('spine05','spine04','spine03','spine02','spine01','neck01','neck02','neck03','head')}
    for b in('spine05','spine04','spine03','spine02','spine01'): p.aim(b,d(rest[b]*.85+lean))
    for b,w in(('neck01',.75),('neck02',.5),('neck03',.35),('head',.2)): p.aim(b,d(rest[b]+look+(lean-look)*w))
def staa(p):
    spine(p,0)
    for S,sg in(('L',1),('R',-1)):
        a=p.pb['foot.'+S].bone.head_local.copy(); a.x=sg*.088
        p.leg(S,a,(sg*.05,-1,0),(sg*.15,-1,0))
        sh=p.head('upperarm01.'+S); p.arm(S,sh+Vector((sg*.115,-.04,-p.L('upperarm01.'+S,'upperarm02.'+S)-p.L('lowerarm01.'+S,'lowerarm02.'+S)+.022)),(sg*.35,1,0),hand=(sg*.02,-.12,-1),palm=(-sg,.25,0),curl=.32)
    fot(p)
def fot(p):
    p.up(); z=min(p.pb['toe1-1.L'].tail.z,1) if 'toe1-1.L' in p.pb else 0
def boy(p,dybde=.0,lean=43):
    J=p.pb; r=J['root'].bone; kn=p.L('lowerleg01.L','lowerleg02.L'); an=J['foot.L'].bone.head_local
    hip0=(J['upperleg01.L'].bone.head_local+J['upperleg01.R'].bone.head_local)/2
    p.rot('root',(1,0,0),lean*.92)
    hip=(p.head('upperleg01.L')+p.head('upperleg01.R'))/2
    goal=Vector((0,an.y+.235,an.z+kn*.80+dybde)); p.move(goal-hip)
    spine(p,lean,look=4)
    for S,sg in(('L',1),('R',-1)):
        p.leg(S,Vector((sg*.185,an.y,an.z)),(sg*.42,-1,.25),(sg*.42,-1,0))
    c7=p.head('neck01'); u=(p.head('neck01')-p.head('spine03')).normalized(); back=Vector((0,u.z,-u.y)); back=back if back.y>0 else -back
    bar=c7+back*.058-u*.035; bar.x=0
    for S,sg in(('L',1),('R',-1)):
        for b in('clavicle.','shoulder01.'): pass
        w=bar+Vector((sg*.40,.045,-.075)); p.arm(S,w,(sg*.25,1,-1.1),hand=(-sg*.12,-.35,.9),palm=(0,-1,-.35),curl=1)
    p.up(); return bar
def stang(bar,mats,r=.225):
    def cyl(x,l,rad,m,bev=.004):
        bpy.ops.mesh.primitive_cylinder_add(vertices=96,radius=rad,depth=l,location=(x,bar.y,bar.z),rotation=(0,math.pi/2,0)); o=bpy.context.object; o.data.shade_smooth()
        b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=3; b.limit_method='ANGLE'; o.data.materials.append(m); return o
    out=[cyl(0,1.5,.0145,mats[0])]
    for sg in(1,-1): out+=[cyl(sg*.86,.24,.025,mats[0]),cyl(sg*.80,.045,r,mats[1],.008),cyl(sg*.848,.03,r*.72,mats[1],.006)]
    return out
