# Figur B: glatt hode uten ansikt, og de samme 17 muskelfeltene som i appen. python3 figur.py <staa|boy> <vinkel> <ut.png> <res> <primær,..> <sekundær,..> [samples]
import sys
A=sys.argv[1:]; W0,VIN,UT,RES0=A[0],float(A[1]),A[2],A[3]; PRI=[x for x in A[4].split(',') if x]; SEK=[x for x in (A[5] if len(A)>5 else '').split(',') if x]; SMP=int(A[6]) if len(A)>6 else 64
sys.argv=['stil','figur',W0,RES0]; exec(open('stil.py').read()); VINKEL=VIN; FASIT='fasit' in PRI
def appform(P):
    """Kroppen formes etter omrisset i js/data/body.js (420 høy, midten på 0)"""
    P=P.copy(); bi=np.array(sorted({i for f,k in zip(F,FG) if k=='body' for i in f})); H=P[bi,2].max(); k=420/H; Y=428-P[:,2]*k; X=P[:,0]*k; D=P[:,1]*k; sg=np.sign(X); X=abs(X)
    wa=np.zeros(len(P))
    for b,ws in WGT.items():
        if b.startswith(('upperarm','lowerarm','wrist','finger','metacarpal','shoulder')):
            for i,w in ws: wa[i]+=w
    har=np.zeros(len(P),bool); har[bi]=True; kd=KDTree(len(bi)); [kd.insert(P[i],int(i)) for i in bi]; kd.balance()
    for v in RIG['joints'].values():
        c=Vector(P[v].mean(0)); i=kd.find(c)[1]
        for q in v:
            if not har[q]: wa[q]=wa[i]
    y1=np.interp(Y,[8,62,80,93,155,232,303.5,410,428],[8,59,83,98,166,234,316,410,428])
    s=np.interp(Y,[60,75,93,115,136,155,172,196,220,232],[1,.90,.83,.84,.98,.96,.88,.94,.945,.93])
    # beina: innside og utside følger omrisset
    E=np.array(list({tuple(sorted((f[a],f[a-1]))) for f,q in zip(F,FG) if q=='body' for a in range(len(f))})); E=E[(wa[E]<.3).all(1)&(np.minimum(P[E[:,0],0],P[E[:,1],0])>-.002)]
    lo=[];hi=[];dm=[];yb=np.arange(234,408,3.)
    for y in yb:
        a,b=Y[E[:,0]],Y[E[:,1]]; m=(a-y)*(b-y)<0; t=((y-a)/(b-a+1e-12))[m]; x=X[E[m,0]]*(1-t)+X[E[m,1]]*t; d=D[E[m,0]]*(1-t)+D[E[m,1]]*t; lo.append(x.min()); hi.append(x.max()); dm.append((d.min()+d.max())/2)
    gl=lambda v:np.convolve(np.pad(v,2,'edge'),np.ones(5)/5,'valid')
    dm=gl(dm)
    ut_y=[232,240,264,288,304,312,320,336,344,360,376,392,408]; ut_i=[-2.5,-2,-.5,2.5,5.4,7.5,7.8,6.7,6.6,7.4,9,11.1,13]; ut_u=[42.3,42.7,41.9,39.2,36.7,35.5,35.7,37.6,37.8,36.3,33.4,29.9,27]
    a,b=np.interp(Y,yb,lo),np.interp(Y,yb,hi); a2,b2=np.interp(y1,ut_y,ut_i),np.interp(y1,ut_y,ut_u); rr=(b2-a2)/(b-a); xl=a2+(X-a)*rr
    fot=np.clip((Y-396)/10,0,1); an=np.interp(402,yb,(np.array(lo)+np.array(hi))/2); xl=xl*(1-fot)+(X-an+20)*fot; dl=np.interp(Y,yb,dm); Dl=dl+(D-dl)*np.where(Y<400,np.clip(rr,.8,1.3)**.6,1)
    t=np.clip((Y-229)/8,0,1); x=X*s*(1-t)+xl*t; d=D*(1-t)+Dl*t
    Sj=P[RIG['joints'][RIG['bones']['upperarm01.L']['head']]].mean(0); sx,sy=Sj[0]*k,428-Sj[2]*k; sy1=np.interp(sy,[8,62,93,155],[8,59,97,166]); L=.94
    xa=sx*.83+(X-sx)*L; ya=sy1+1+(Y-sy)*L; da=Sj[1]*k+(D-Sj[1]*k)*L
    x=x*(1-wa)+xa*wa; y1=y1*(1-wa)+ya*wa; d=d*(1-wa)+da*wa
    return np.c_[sg*x/k,d/k,(428-y1)/k]
KROPP=appform(shape('male',{'maxmuscle':.8,'averagemuscle':.2}))
def polys():
    """polygoner i kart: kart, muskel, punkter (vinkel, andel)"""
    P=[]; a=lambda k,m,*p:P.append((k,m,p))
    a('B','bryst',(3,1.0),(30,1.05),(58,1.02),(67,.94),(64,.81),(42,.70),(3,.71))
    for z1,z0 in((.665,.555),(.54,.43),(.415,.305)): a('B','mage',(3,z1),(25,z1),(25,z0),(3,z0))
    a('B','mage',(3,.29),(25,.29),(24,.12),(14,-.03),(3,-.10))
    a('B','skramage',(31,.67),(50,.665),(76,.73),(84,.56),(90,.36),(112,.25),(112,.13),(86,.15),(58,.09),(31,-.02),(30,.3))
    a('B','ovrerygg',(177,1.40),(150,1.32),(120,1.17),(118,1.08),(140,.97),(153,.80),(168,.52),(177,.44))
    a('B','ovrerygg',(139,.92),(127,.99),(115,.97),(112,.89),(130,.81),(147,.83))
    a('B','ovrerygg',(58,1.07),(84,1.09),(100,1.17),(88,1.32),(58,1.33),(44,1.22))
    a('B','bredrygg',(149,.78),(126,.765),(100,.84),(86,.80),(89,.58),(104,.38),(134,.27),(153,.40),(166,.54))
    a('B','korsrygg',(177,.40),(170,.44),(156,.32),(140,.265),(144,.225),(158,.195),(177,.11))
    a('T','forside',(-13,.09),(17,.07),(23,.38),(15,.74),(0,.78),(-10,.70),(-19,.40))
    a('T','forside',(27,.05),(58,.10),(92,.30),(92,.62),(64,.90),(34,.86),(24,.70),(31,.4))
    a('T','forside',(-25,.42),(-50,.50),(-72,.74),(-58,.95),(-28,.95),(-9,.86),(-17,.70))
    a('T','innside',(-27,.13),(-50,.12),(-104,.17),(-108,.40),(-86,.60),(-66,.50),(-42,.36),(-30,.24))
    a('T','bakside',(104,.285),(130,.27),(176,.285),(176,.62),(158,.95),(122,.95),(101,.62))
    a('T','bakside',(184,.285),(222,.265),(240,.30),(246,.62),(232,.97),(200,.97),(184,.62))
    a('K','legger',(108,.10),(140,.03),(176,.06),(176,.40),(152,.50),(116,.44),(100,.26))
    a('K','legger',(184,.06),(220,.03),(252,.10),(262,.28),(244,.48),(208,.53),(184,.42))
    a('K','legger',(120,.51),(150,.565),(184,.50),(210,.60),(240,.54),(228,.72),(206,.88),(158,.88),(134,.72))
    a('K','ro',(8,.10),(38,.09),(44,.36),(30,.70),(8,.86),(4,.45))
    a('K','legger',(56,.12),(86,.12),(92,.36),(80,.60),(62,.56),(52,.34))
    a('A','fremreskulder',(-34,-.10),(-4,-.22),(34,-.26),(44,.05),(46,.30),(30,.44),(4,.30),(-22,.12))
    a('A','sideskulder',(50,-.30),(108,-.30),(112,.0),(102,.30),(80,.50),(58,.42),(51,.1))
    a('A','bakreskulder',(118,-.26),(160,-.20),(196,-.02),(176,.16),(136,.32),(110,.38),(118,.05))
    a('A','biceps',(-52,.36),(-18,.34),(14,.44),(44,.58),(40,.88),(2,.99),(-46,.94),(-62,.65))
    a('A','triceps',(96,.50),(136,.38),(148,.34),(150,.62),(140,.90),(106,.94),(88,.72))
    a('A','triceps',(157,.32),(196,.24),(232,.36),(240,.66),(222,.90),(188,.94),(154,.90),(158,.6))
    a('U','underarm',(18,.0),(58,-.06),(84,.04),(78,.42),(54,.74),(32,.70),(20,.4))
    a('U','underarm',(-96,.12),(-50,.10),(10,.11),(12,.42),(-8,.76),(-54,.76),(-92,.45))
    a('U','underarm',(94,.02),(140,.02),(208,.07),(200,.44),(166,.74),(116,.78),(88,.46))
    return P
def rund(p,n=2):
    p=np.array(p,float)
    for _ in range(n): q=np.roll(p,-1,0); p=np.stack([p*.8+q*.2,p*.2+q*.8],1).reshape(-1,2)
    return p
def avst(U,p):
    """avstand til kanten, + inne"""
    d=np.full(len(U),9.); inn=np.zeros(len(U),bool)
    for a,b in zip(p,np.roll(p,-1,0)):
        e=b-a; w=U-a; t=np.clip((w@e)/(e@e+1e-12),0,1); d=np.minimum(d,np.linalg.norm(w-t[:,None]*e,axis=1)); c=(a[1]>U[:,1])!=(b[1]>U[:,1]); inn^=c&(U[:,0]<(b[0]-a[0])*(U[:,1]-a[1])/(b[1]-a[1]+1e-12)+a[0])
    return np.where(inn,d,-d)
def felt17(o,p):
    n=len(o.data.vertices); Q=np.zeros(n*3); o.data.vertices.foreach_get('co',Q); Q=Q.reshape(-1,3); Q[:,0]=abs(Q[:,0])
    J={k:np.array(p.pb[b].bone.head_local) for k,b in(('H','upperleg01.L'),('K','lowerleg01.L'),('F','foot.L'),('S','upperarm01.L'),('E','lowerarm01.L'),('W','wrist.L'))}
    nm=[g.name for g in o.vertex_groups]; S={k:np.zeros(n) for k in'BTKAU'}; tot=np.zeros(n)
    typ={}
    for i,x in enumerate(nm): typ[i]='T' if x.startswith('upperleg') else 'K' if x.startswith(('lowerleg','foot','toe')) else 'A' if x.startswith(('upperarm','shoulder')) else 'U' if x.startswith(('lowerarm','wrist','finger','metacarpal')) else 'B'
    for v in o.data.vertices:
        for g in v.groups: S[typ[g.group]][v.index]+=g.weight; tot[v.index]+=g.weight
    tot[tot==0]=1; S={k:x/tot for k,x in S.items()}
    zH,T=J['H'][2],J['S'][2]-J['H'][2]; zb=np.linspace(zH-.1*T,zH+1.45*T,40); kj=(S['B']>.55)&(Q[:,0]<J['S'][0]*.9)
    ym=[]; 
    for z in zb:
        m=kj&(abs(Q[:,2]-z)<.02); ym.append((Q[m,1].min()+Q[m,1].max())/2 if m.sum()>5 else np.nan)
    ym=np.array(ym); ok=~np.isnan(ym); ym=np.interp(zb,zb[ok],ym[ok]); yc=np.interp(Q[:,2],zb,ym)
    kart={'B':(np.degrees(np.arctan2(Q[:,0],-(Q[:,1]-yc)*1.25)),(Q[:,2]-zH)/T,.0024,T)}
    def syl(a,b,rad):
        ax=J[b]-J[a]; L=np.linalg.norm(ax); ax/=L; fr=np.array([0,-1,0.]); fr-=ax*fr.dot(ax); fr/=np.linalg.norm(fr); si=np.cross(fr,ax); si=-si if si[0]<0 else si; d=Q-J[a]; t=d@ax; r=d-t[:,None]*ax; return np.degrees(np.arctan2(r@si,r@fr)),t/L,rad*np.pi/180,L
    kart|={'T':syl('H','K',.078),'K':syl('K','F',.052),'A':syl('S','E',.052),'U':syl('E','W',.038)}
    kr={'B':(S['A']+S['U']<.85)&(S['T']<.75),'T':(S['T']+S['B']>.5)&(S['T']>.12),'K':S['K']>.5,'A':(S['A']>.12)&(S['U']<.6),'U':S['U']+S['A']*.6>.5}
    ut={}
    lag=[]
    for k,m,pt in polys():
        w,t,sw,L=kart[k]; best=np.full(n,-9.); r=rund(pt); r=r*[sw,L]
        for sh in(-360,0,360): best=np.maximum(best,avst(np.c_[(w+sh)*sw,t*L],r))
        xS=J['S'][0]
        if m=='innside': best=np.minimum(best,Q[:,0]-.007)
        if m.endswith('skulder'): best=np.minimum(best,(Q[:,0]-.80*xS)+.25*(J['S'][2]+.03-Q[:,2]))
        if m=='ovrerygg': best=np.minimum(best,.70*xS-Q[:,0]+(.35*xS if min(w for w,_ in pt)>105 and max(t for _,t in pt)<1.05 else 0))
        lag.append((m,np.where(kr[k],best,-9.)))
    h=J['H']; d=(Q-(h+np.array([.010,.080,-.012])))/np.array([.104,.105,.108]); g=(1-(abs(d)**2.3).sum(1)**(1/2.3))*.10; g=np.minimum(np.minimum(g,Q[:,0]-.004),Q[:,1]-h[1]-.004); lag.append(('sete',g))
    M=np.stack([x for _,x in lag]); srt=np.sort(M,0); alle=srt[-1]-np.maximum(srt[-2],0); hvem=M.argmax(0); navn=[m for m,_ in lag]; return M,alle,hvem,navn
def merk17(o,p):
    M,alle,hvem,navn=felt17(o,p); G=.0024; srt=np.sort(M,0); j1=M.argmax(0); andre=np.where(np.arange(len(M))[:,None]==j1,srt[-2],srt[-1]); X=np.minimum(M,(M-andre)/2)-G
    for k,L in(('alle',set(navn)),('mus',PRI),('hjelp',SEK)):
        i=[j for j,m in enumerate(navn) if m in L]; x=X[i].max(0) if i else np.full(M.shape[1],-1.)
        o.data.attributes.new(k,'FLOAT','POINT').data.foreach_set('value',np.clip(x,-1,1).astype('f'))
HODE=os.environ.get('HODE','A')
def hodevri(q,c,R):
    """Egget formes til et hode uten ansikt. A: svak hake og kjeve, B: tydeligere"""
    if HODE=='0': return q
    k=1 if HODE=='A' else 1.7; d=q-c; nx,ny,nz=d.x/R[0],d.y/R[1],d.z/R[2]; st=lambda t:(lambda u:u*u*(3-2*u))(min(1,max(0,t)))
    ned=st(-nz/.85); hals=1-st((-nz-.88)/.55); g=ned*hals; fr=st(.5-ny*.9)
    x=d.x*(1+(.21*math.exp(-((nz+.80)/.27)**2)-.02*math.exp(-((nz+.15)/.35)**2))*(1 if k==1 else 1.5)*fr-.06*k*g*(1-fr))*(1-.045*k*min(1,abs(nx))**4)
    y=d.y-(.013*fr+.004*(1-fr))*k*g
    if ny<0: y+=.007*k*min(1,-ny)**4*st((nz+.9)/.5)*(1-.6*ned)      # flatere foran
    z=d.z-.005*k*g*fr
    return c+Vector((x,y,z))
def hode0(p):
    oy=np.mean([p.P[f].mean(0) for f,k in zip(F,FG) if k=='helper-l-eye'],0); kr=[i for f,k in zip(F,FG) if k=='body' for i in f if p.P[i][2]>oy[2]]; ys=p.P[kr][:,1]; c=Vector((0,(ys.min()+ys.max())/2+.002,oy[2]-.004)); R=(.0835,.098,.107)
    def f(bm):
        nm=lambda q:Vector((q.x/R[0],(q.y-c.y)/R[1],(q.z-c.z)/R[2])); z0,z1=c.z-.145,c.z-.080
        bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.z>c.z-.10 and nm(v.co).length<.70 and v.co.y<c.y+.02],context='VERTS')
        bmesh.ops.delete(bm,geom=[v for v in bm.verts if abs(v.co.x)<.036 and c.z-.097<v.co.z<c.z-.040 and v.co.y<c.y-.02],context='VERTS'); bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
        igjen={e for e in bm.edges if e.is_boundary and e.verts[0].co.z>c.z-.14}
        while igjen:   # lukk munn og øyne
            e=igjen.pop(); lk={*e.verts}; st=[e]
            while st:
                x=st.pop()
                for v in x.verts:
                    for y in v.link_edges:
                        if y in igjen: igjen.discard(y); st.append(y); lk|={*y.verts}
            m=sum((v.co for v in lk),Vector())/len(lk); m.y=min(v.co.y for v in lk)-.002; bmesh.ops.pointmerge(bm,verts=list(lk),merge_co=m); igjen={e for e in bm.edges if e.is_boundary and e.verts[0].co.z>c.z-.14}
        for v in list(bm.verts): v.co=v.co.copy()
        bm.verts.index_update(); C0=[v.co.copy() for v in bm.verts]
        def egg(f=1):
            for v in bm.verts:
                t=min(1,max(0,(v.co.z-.35*max(0,v.co.y-c.y)-z0)/(z1-z0))); w=t*t*(3-2*t)
                if w>0: n=nm(v.co); n.normalize(); m=1-.09*max(0,-n.z)**1.5; v.co=C0[v.index].lerp(Vector((n.x*R[0]*m,c.y+n.y*R[1]*m,c.z+n.z*R[2])),w)
        gl=lambda L,n:[bmesh.ops.smooth_vert(bm,verts=L,factor=.5,use_axis_x=True,use_axis_y=True,use_axis_z=True) for _ in range(n)]
        egg(); hv=[v for v in bm.verts if v.co.z>c.z-.15]; mv=[v for v in bm.verts if abs(v.co.x)<.055 and c.z-.13<v.co.z<c.z-.01 and v.co.y<c.y]
        for _ in range(14): gl(mv,4); egg(.8)
        gl(hv,5); hals=[v for v in bm.verts if c.z-.17<v.co.z<c.z-.05 and v.co.y<c.y]; gl(hals,8)
        bmesh.ops.subdivide_edges(bm,edges=bm.edges[:],cuts=1,use_grid_fill=True,smooth=.0)
    return f
def hode(p):
    if HODE=='0': return hode0(p)
    oy=np.mean([p.P[f].mean(0) for f,k in zip(F,FG) if k=='helper-l-eye'],0); kr=[i for f,k in zip(F,FG) if k=='body' for i in f if p.P[i][2]>oy[2]]; ys=p.P[kr][:,1]; c=Vector((0,(ys.min()+ys.max())/2+.002,oy[2]-.004)); R=(.0835,.098,.107); hg=RIGHODE(p)
    def f(bm):
        """hodet over halsen byttes med en ren form som vokser ut av halsen"""
        n=Vector((0,-.42,1)).normalized(); o=Vector((0,c.y,c.z-.128)); ov=[v for v in bm.verts if v.co.z>c.z-.22 and abs(v.co.x)<.12]; g=ov+list({e for v in ov for e in v.link_edges})+list({q for v in ov for q in v.link_faces})
        bmesh.ops.bisect_plane(bm,geom=g,plane_co=o,plane_no=n,dist=1e-5); bmesh.ops.delete(bm,geom=[v for v in bm.verts if (v.co-o).dot(n)>1e-4 and v.co.z>c.z-.19 and abs(v.co.x)<.2],context='VERTS')
        kant={e for e in bm.edges if e.is_boundary and e.verts[0].co.z>c.z-.22}; lk=[]
        while kant:
            e=kant.pop(); L=[e.verts[0],e.verts[1]]
            while True:
                y=next((x for x in L[-1].link_edges if x in kant),None)
                if y is None: break
                kant.discard(y); L.append(y.other_vert(L[-1]))
            lk.append(L[:-1] if L[-1]==L[0] else L)
        L=max(lk,key=len); dl=bm.verts.layers.deform.active; M=len(L); fi=[math.atan2(v.co.x,-(v.co.y-c.y-.004)) for v in L]; P0=[v.co.copy() for v in L]; W0_=[dict(v[dl].items()) for v in L]
        st=lambda t:(lambda u:u*u*(3-2*u))(min(1,max(0,t))); N=26; forr=L; nye=[]
        for i in range(1,N):
            t=i/N; t1=.17; e=math.radians(-54+144*max(0,t-t1)/(1-t1)); r=[]
            for j in range(M):
                E=c+Vector((math.sin(fi[j])*math.cos(e)*R[0],-math.cos(fi[j])*math.cos(e)*R[1],math.sin(e)*R[2])); q=P0[j].lerp(Vector((P0[j].x*.92,c.y+(P0[j].y-c.y)*.95,c.z-.108)),t/t1) if t<t1 else E; v=bm.verts.new(q); r.append(v); a=st(t/.30)
                for k,x in W0_[j].items(): v[dl][k]=x*(1-a)
                v[dl][hg]=v[dl].get(hg,0)+a
            for j in range(M): bm.faces.new((forr[j],forr[(j+1)%M],r[(j+1)%M],r[j]))
            nye+=r; forr=r
        tp=bm.verts.new(c+Vector((0,0,R[2]))); tp[dl][hg]=1; nye.append(tp)
        for j in range(M): bm.faces.new((forr[j],forr[(j+1)%M],tp))
        gl=lambda L,n:[bmesh.ops.smooth_vert(bm,verts=L,factor=.5,use_axis_x=True,use_axis_y=True,use_axis_z=True) for _ in range(n)]
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
        for v in nye: v.co=hodevri(v.co,c,R)
        nyset=set(nye[:M*8])|{v for v in bm.verts if c.z-.165<v.co.z<c.z-.09 and abs(v.co.x)<.09 and abs(v.co.y-c.y)<.10}
        gl([v for v in nyset if v.is_valid],5); bak=[v for v in bm.verts if c.z-.215<v.co.z<c.z-.075 and abs(v.co.x)<.085 and v.co.y>c.y-.012]; gl(bak,22)
        bmesh.ops.subdivide_edges(bm,edges=bm.edges[:],cuts=1,use_grid_fill=True,smooth=.0)
    return f
def RIGHODE(p): return list(WGT).index('head')
def lag_figur():
    p=Person(KROPP); o=p.part('kropp',lambda c,k:k=='body',sub=2,edit=hode(p)); merk17(o,p); m=mat('hud','#3a302c',.75,None,.0016,.25,linjer='#75625a'); nt=m.node_tree; b=nt.nodes['Principled BSDF']; col=b.inputs['Base Color'].links[0].from_socket
    for k,f in((('hjelp','#8f5f4e'),('mus','#e39a80')) if os.environ.get('FARGE','#a2583e,#eebfaa')=='film' else (('hjelp',os.environ.get('FARGE','#a2583e,#eebfaa').split(',')[1]),('mus',os.environ.get('FARGE','#a2583e,#eebfaa').split(',')[0]))):
        at=nt.nodes.new('ShaderNodeAttribute'); at.attribute_name=k; r=nt.nodes.new('ShaderNodeMapRange'); r.interpolation_type='SMOOTHSTEP'; r.inputs[1].default_value=0; r.inputs[2].default_value=.0032; nt.links.new(at.outputs['Fac'],r.inputs[0]); x=nt.nodes.new('ShaderNodeMix'); x.data_type='RGBA'; nt.links.new(r.outputs[0],x.inputs[0]); nt.links.new(col,x.inputs[6]); x.inputs[7].default_value=lin(f); col=x.outputs[2]
    nt.links.new(col,b.inputs['Base Color']); o.data.materials.append(m); return p,o
if __name__=='__main__' or True:
    p,o=lag_figur(); bar=boy(p) if W0=='boy' else staa(p); lys()
    if bar: stang(bar,(mat('s1','#6f625c',.35,spec=.5),mat('s2','#3a302c',.6)))
    gulv(); kamera(); tegn(os.getcwd()+'/'+UT,SMP)
