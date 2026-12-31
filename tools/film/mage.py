# Mageøvelsene. Leses av anim.py etter de andre, og bruker hjelpefunksjonene i bryst.py, rygg.py, bein.py og skuldre.py.
# Øvelsen planke heter plankehold her, siden planke() er hjelpefunksjonen for armhevinger. NAVN i anim.py kobler dem sammen.
RYGG=('spine05','spine04','spine03','spine02','spine01'); NAKKE=(('neck01',.75),('neck02',.5),('neck03',.35),('head',.2))
RY=lambda g:Matrix.Rotation(math.radians(g),3,'Y'); pek=lambda g:RX(g)@DOWN     # 0: rett ned, -90: framover, -180: rett opp
def hvil(b): q=p.pb[b].bone; d=q.tail_local-q.head_local; return math.degrees(math.atan2(-d.y,d.z))
def krum(R0,L,HP,look,paa='hofte',k=1.0):
    """som kropp, men hver ryggvirvel har sin egen vinkel. R0: bekkenet, L: fem vinkler nedenfra og opp"""
    d=lambda a:V3(0,-math.sin(math.radians(a)),math.cos(math.radians(a))); f=hofte if paa=='hofte' else skuldre; nullstill(); p.rot('root',(1,0,0),R0*k)
    for b,a in zip(RYGG,L): p.aim(b,d(hvil(b)*.85+a))
    for b,w in NAKKE: p.aim(b,d(hvil(b)+look+(L[4]-look)*w))
    p.move(HP-f()); return hofte(),skuldre()
def vri(g,L,hode=.0):
    """vrir ryggen g grader mot venstre rundt sin egen akse. hode: hvor mye av vridningen hodet tar igjen"""
    for b,a in zip(RYGG,L): p.rot(b,retn(a)[0],g/5)
    if hode: [p.rot(b,retn(L[4])[0],-g*hode/4) for b,_ in NAKKE]
def strekkbein(S,g1,kb,x=None,yaw=0,vipp=22):
    """låret peker g1 grader fra loddrett, og kneet er bøyd kb grader"""
    s=1 if S=='L' else -1; h=p.head('upperleg01.'+S); dx=0 if x is None else s*x-h.x; a=pek(g1); b=pek(g1+kb); v=a*LL+b*LS*.999; v=v*math.sqrt(max(0,1-(dx/v.length)**2)); return beinet(S,h+v+V3(dx,0,0),RX(g1)@V3(0,-1,0),s*yaw,vipp,None,RX(g1+kb))
HODEPKT=np.array([v.co for v in o.data.vertices if v.groups and o.vertex_groups[max(v.groups,key=lambda g:g.weight).group].name=='head']); HC=Vector((HODEPKT.min(0)+HODEPKT.max(0))/2)
def hodet():
    p.up(); b=p.pb['head']; M=b.matrix@b.bone.matrix_local.inverted(); return M@HC,M.to_3x3().normalized()
def ved_hodet(S,s,pole,w=(.136,-.030,-.040),hd=(-.30,.86,.40),pm=(-1,-.18,0)):
    """fingrene lett bak øret, albuen ut til siden"""
    c,R=hodet(); h=(R@V3(s*hd[0],hd[1],hd[2])).normalized(); m=R@V3(s*pm[0],pm[1],pm[2]); m=(m-h*m.dot(h)).normalized(); w=c+R@V3(s*w[0],w[1],w[2]); p.arm(S,w,pole,hand=h,palm=m,curl=.27); undervri(S,h,m)
    p.up(); [p.aim(f'finger1-{j}.{S}',h*(.9)+(R@V3(0,-.05,-.28))+m*.1) for j in(1,2,3)]
def ned_paa_gulvet(fra,til=.45,b=.17):
    """hvor mye kroppen må flyttes for å ligge på gulvet"""
    h=hofte().y; return .002-flate(lambda c:abs(c.x)<b and h-fra<c.y<h+til,min)
def armer_ned(x=.285):
    for S,s in SI: a=p.head('upperarm01.'+S); w=V3(s*x,a.y-LA*.955,.047); p.arm(S,w,(s*.9,0,-.25),hand=(s*.05,-1,-.05),palm=(0,0,-1),curl=.05); flat(S,s,(.05,-1,0))
def bøydebein(h,fx=.105,k=.86):
    for S,s in SI: beinet(S,V3(s*fx,h-LL*k,AN.z),(s*.06,-.4,1),s*7)
FLAT=(-90,)*5
# ---------- på ryggen
def crunch(u):
    L=[mix(-90,x,u) for x in(-89,-83,-74,-63,-54)]; HP=V3(0,0,BY.get('z',.12)); krum(-90,L,HP,mix(-90,-44,u))
    if 'z' not in BY: krum(-90,FLAT,HP,-90); BY['z']=.12+ned_paa_gulvet(.02); return crunch(u)
    bøydebein(0)
    for S,s in SI: ved_hodet(S,s,V3(s,0,0)+retn(L[4])[1]*.30+retn(L[4])[0]*.25)
    p.up()
def situps(u):
    r=lambda a,t0,t1:mix(-90,a,st01((u-t0)/(t1-t0))); L=[r(-29,.22,1),r(-19,.14,.97),r(-8,.08,.94),r(2,.03,.90),r(9,0,.86)]; R0=r(-35,.27,1); lk=r(10,0,.88); HP=V3(0,0,.12)
    for _ in range(3): krum(R0,L,HP,lk); bøydebein(0); HP=HP+V3(0,0,ned_paa_gulvet(.03,.40))
    krum(R0,L,HP,lk); bøydebein(0)
    for S,s in SI: ved_hodet(S,s,V3(s,0,0)+retn(L[4])[1]*.30+retn(L[4])[0]*.25)
    p.up()
def beinhevligg(u):
    HP=V3(0,0,BY.get('z',.12)); krum(-90,FLAT,HP,-90)
    if 'z' not in BY: BY['z']=.12+ned_paa_gulvet(.02); return beinhevligg(u)
    for S,s in SI: strekkbein(S,mix(-91.5,-177,u),mix(2,6,u),.062,4,24)
    armer_ned(); p.up()
def to_sider(u):
    """fra den ene siden til den andre med en liten stopp i midten. gir hvor mye hver side er ute"""
    v=2*u-1; w=abs(v)**1.35; return (w if v<0 else 0),(w if v>0 else 0)
def deadbug(u):
    # først høyre arm og venstre bein, så venstre arm og høyre bein
    HP=V3(0,0,BY.get('z',.12)); krum(-90,FLAT,HP,-90)
    if 'z' not in BY: BY['z']=.12+ned_paa_gulvet(.02); return deadbug(u)
    a,b=to_sider(u)
    for S,s in SI:
        bein,arm=(a,b) if S=='L' else (b,a); strekkbein(S,mix(-180,-97,bein),mix(88,4,bein),.095,3,mix(6,22,bein)); g=mix(-180,-262,arm); d=pek(g)+V3(s*.10,0,0); d.normalize(); w=p.head('upperarm01.'+S)+d*LA*.982; n=V3(-s,0,0); p.arm(S,w,V3(s*.5,0,0)-RX(g)@V3(0,-1,0)*.8,hand=d,palm=n,curl=.10)
    p.up()
def sykkelcrunch(u):
    # først høyre skulder mot venstre kne, så motsatt
    v=2*u-1; v=math.copysign(abs(v)**.9,v); L=(-88,-81,-71,-60,-51); HP=V3(0,0,BY.get('z',.12)); krum(-90,FLAT if 'z' not in BY else L,HP,-41)
    if 'z' not in BY: BY['z']=.125+ned_paa_gulvet(.02); return sykkelcrunch(u)
    vri(v*-36,L,.25)
    for S,s in SI: t=.5+.5*s*-v; strekkbein(S,mix(-101,-158,t),mix(5,103,t),.085,2,mix(24,14,t))
    D,Fr=retn(L[4]); Q=Matrix.Rotation(math.radians(v*-36),3,D)
    for S,s in SI: ved_hodet(S,s,Q@(V3(s,0,0)+Fr*.22+D*.25))
    p.up()
# ---------- sittende
def ball(r):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64,ring_count=32,radius=r); q=bpy.context.object; q.data.shade_smooth(); q.data.materials.append(M2); t=[q]
    for a in(0,90): bpy.ops.mesh.primitive_torus_add(major_radius=r*.995,minor_radius=.0032,major_segments=96,minor_segments=8,rotation=(math.radians(90),0,math.radians(a))); k=bpy.context.object; k.data.shade_smooth(); k.data.materials.append(M1); t.append(k)
    return samle(t)
if OV=='russisk': DB=[ball(.098)]
def russisk(u):
    v=2*u-1; L=(-40,-38,-34,-30,-26); HP=V3(0,0,BY.get('z',.11)); krum(-38,L,HP,-6); g=-v*50 if 'z' in BY else 0; hv=g*.30; p.rot('root',UP,hv); p.rot('root',V3(0,1,0),g*.07); p.move(HP+V3(-.012*v*-1,0,.004*v*v)-hofte())
    for S,s in SI: beinet(S,V3(s*.135,-LL*1.13,AN.z),V3(s*.06+math.sin(math.radians(g))*.32,-.4,1),s*7)     # føttene står, mens bekkenet og knærne følger med
    if 'z' not in BY: BY['z']=.11+ned_paa_gulvet(.05,.30); BY['n']=BY.get('n',0)+1; return russisk(u)
    for b,a,w in zip(RYGG,L,(.10,.14,.20,.27,.29)): p.rot(b,retn(a)[0],(g-hv)*w)
    [p.rot(b,retn(L[4])[0],-g*.35/4) for b,_ in NAKKE]; D,Fr=retn(-30); Q=Matrix.Rotation(math.radians(g),3,D); a,b=p.head('upperarm01.L'),p.head('upperarm01.R'); m=(a+b)/2; tv=(a-b).normalized(); f=Matrix.Rotation(math.radians(g*.55),3,D)@(Q@Fr); c=m+f*mix(.345,.37,v*v)-D*mix(.02,.27,abs(v)**1.8); r=.098
    for S,s in SI:
        x=(Matrix.Rotation(math.radians(g*.35),3,D)@tv)*s; h=(f*.88-D*.10-x*.10).normalized(); n=(-x-h*(-x).dot(h)).normalized(); w=c-n*(r+.020)-h*.085; p.arm(S,w,x*.55-D*1.0,hand=h,palm=n,curl=.20); undervri(S,h,n)
    sett(DB[0],c,D,f); p.up()
# ---------- planke
def plankehold(u):
    # starter i planken. Knærne senkes til gulvet og løftes igjen
    az=BY.get('az',.135); EZ=.063; ank=V3(0,.80,az); kn=st01(u); zs=EZ+LO1*.985; Y=(LL+LS)*.996+TB; b=math.asin((zs-az)/Y); D=V3(0,-math.cos(b),math.sin(b)); K0=ank+D*LS*.996; zk=mix(K0.z,.066,kn); K=V3(0,ank.y-math.sqrt((LS*.996)**2-(zk-az)**2),zk); sh=ank+D*Y; sh.y=min(sh.y+.0,1e9)
    v=sh-K; l=(LL+TB)*.9995
    if v.length>l: sh=V3(0,K.y-math.sqrt(l*l-(zs-zk)**2),zs); v=sh-K
    HP=K+v.normalized()*LL*1.0; x=(LL**2-TB**2+v.length_squared)/(2*v.length); h=math.sqrt(max(0,LL**2-x*x)); n=V3(0,v.z,-v.y).normalized(); HP=K+v.normalized()*x+n*h; e=sh-HP; RL=math.degrees(math.atan2(-e.y,e.z)); kropp(RL,HP,look=RL-9,k=1.0)
    for S,s in SI:
        k=V3(s*.085,K.y,K.z); beinet(S,ank+V3(s*.085,0,0),V3(0,-.15,-1),s*2,78,14)
    if 'az' not in BY: z=flate(lambda c:c.y>.62,min); BY['az']=.135-z+.001; BY['ey']=skuldre().y-.0; return plankehold(u)
    for S,s in SI:
        E=V3(s*.185,BY['ey'],EZ); w=V3(s*.120,BY['ey']-math.sqrt(LU**2-.065**2),.046); hd=V3(-s*.10,-1,-.03); p.arm(S,w,V3(s*.25,.9,-.6),hand=hd,palm=(0,0,-1),curl=0); flat(S,s,(-.10,-1,0))
    p.up()
def sideplanke(u):
    # venstre side ned, og hodet mot høyre i bildet. Starter i planken, og hofta senkes mot gulvet og løftes igjen
    EZ=.050; zs=EZ+LO1*.992; fz=.066; hx=.1706; A=V3(-.80,0,fz); hj=.075     # hj: midtlinja over det nederste beinet
    W=(LL+LS)*.996+TB; b=math.degrees(math.asin((zs+hx*.95-fz-hj)/W)); D=lambda g:V3(math.cos(math.radians(g)),0,math.sin(math.radians(g)))
    S0=A+V3(0,0,hj)+D(b)*W; hz=mix((A+D(b)*(LL+LS)*.996).z+hj,.187,st01(u)); r=(LL+LS)*.990; HP=V3(A.x+math.sqrt(r*r-(hz-fz-hj)**2),0,hz); sx=HP.x+math.sqrt(TB**2-(S0.z-hz)**2); g=math.degrees(math.atan2(S0.z-hz,sx-HP.x)); lg=math.degrees(math.asin((hz-fz-hj)/r))
    nullstill(); spine(p,0); T=g-lg; p.rot('root',(0,1,0),90-lg-T*.35)
    for b_ in RYGG: p.rot(b_,(0,1,0),-T*.65/4*(1 if b_!='spine01' else 0))
    for b_,w in NAKKE: p.rot(b_,(0,1,0),T*.10*w)
    p.move(HP-hofte())
    Q=RY(90-lg)
    for S,s in SI: h=p.head('upperleg01.'+S); a=V3(A.x+(.0 if S=='L' else -.004),-.012 if S=='R' else .012,fz if S=='L' else fz+.078); beinet(S,a,V3(0,-1,0),0,8,None,Q)
    a=p.head('upperarm01.L'); BY.setdefault('ex',a.x); w=V3(BY['ex'],-LU*.998,.040); p.arm('L',w,V3(.0,.35,-1),hand=(0,-1,-.02),palm=(0,0,-1),curl=0)
    p.up(); [p.aim(f'finger1-{j}.L',V3(-.75,-.62-.1*j,-.08)) for j in(1,2,3)]
    # øverste arm ligger langs siden
    a=p.head('upperarm01.R'); t=RY(90-g); d=(t@V3(mix(-.17,-.42,u),-.07,-1)).normalized(); p.arm('R',a+d*LA*.975,t@V3(-.5,.8,0),hand=t@V3(.03,-.14,-1),palm=t@V3(1,.1,0),curl=.18); BY['info']=(b,g,lg); p.up()
# ---------- hengende
def rigg():
    if 'st' not in BY: BY['st']=1; stativ(2.27,.60); syl((-.60,0,2.22),(.60,0,2.22),.0165,M1)
def hengende(u,R0,Lf,g1,kb):
    rigg(); zb=2.22; L=[mix(0,x,u) for x in Lf]; G=.235; krum(mix(0,R0,u),L,V3(0,0,1.5),mix(-3,14,u),'skulder',.95); [skulder(S,s,20,0,0) for S,s in SI]; r=LA*.988+.078; x=G-abs(p.head('upperarm01.L').x); p.move(V3(0,mix(.010,.075,u),zb-math.sqrt(r*r-x*x))-skuldre())
    for S,s in SI: strekkbein(S,mix(2,g1,u),mix(7,kb,u),.075,4,26)
    for S,s in SI: tak(S,V3(s*G,0,zb),(1,0,0),(0,-1,0),V3(s*.8,.3,-.6))
    p.up()
def beinhevheng(u): hengende(u,-40,(-33,-22,-11,-3,2),-104,7)
def knehev(u): hengende(u,-46,(-37,-24,-12,-3,3),-132,112)
# ---------- på knærne
def knele(KZ,fx=.105,y=0,g=0):
    """knærne i (y,KZ), låret lent g grader fram. gir hofta"""
    a=math.radians(g); return V3(0,y-math.sin(a)*LL,KZ+math.cos(a)*LL)
def leggbak(fx,KZ,ua,y=0,g=0):
    for S,s in SI: a=math.radians(g); beinet(S,V3(s*fx,y+LS*.985,ua+.058),V3(0,-math.cos(a)-.3,-math.sin(a)-.3),0,158,None)
def matte(y0,y1,h=.03,b=.52): boks(0,(y0+y1)/2,h/2,b,y1-y0,h,M3,.012)
def magehjul(u):
    H=.03; KZ=H+.060; r=.088; th=mix(-3,63,u); HP=knele(KZ,g=th); rk=LA*.990+.076; G=.125; dy=mix(.07,.505,u); hoy=r+math.sqrt(rk*rk-(G-.1706)**2-dy*dy); RL=BY.get('RL',60)
    if 'st' not in BY:
        BY['st']=1; matte(-.12,.62); L=[syl((-.024,0,0),(.024,0,0),r,M2,.010),syl((-.0275,0,0),(.0275,0,0),r*.60,M3,.004),syl((-.20,0,0),(.20,0,0),.0085,M1)]
        for s in(1,-1): L.append(syl((s*.050,0,0),(s*.200,0,0),.0165,M3,.004))
        BY['hjul']=samle(L)
    k=mix(9,2,u)
    for _ in range(6):   # ryggen lenes så armene akkurat når ned til hjulet
        L=[RL-k*2,RL-k,RL,RL+k,RL+k*2]; krum(RL-k*2.4,L,HP,RL-mix(8,14,u)); [skulder(S,s,mix(0,12,u),0,RL) for S,s in SI]; f=skuldre().z-hoy; RL+=math.degrees(f/TB)*.9
        if abs(f)<.0005: break
    BY['RL']=RL; leggbak(.105,KZ,H,g=th); sh=skuldre(); x=G-abs(p.head('upperarm01.L').x); y=sh.y-math.sqrt(max(0,rk*rk-x*x-(sh.z-r)**2)); BY.setdefault('y0',y); BY['info']=(round(sh.y-y,3),round(sh.z,3))
    c=V3(0,y,r); BY['hjul'].matrix_world=Matrix.Translation(c)@Matrix.Rotation(-(y-BY['y0'])/r,4,'X')
    for S,s in SI: tak(S,c+V3(s*G,0,0),(1,0,0),V3(0,mix(.3,.55,u),-1) if False else V3(0,mix(1,.05,u),mix(-.1,-1,u)),V3(s*1,.25,.35),vri=0)
    p.up()
def kabelcrunch(u):
    H=.03; KZ=H+.060; HP=knele(KZ,g=-9); L=[mix(a,b,u) for a,b in zip((8,14,19,22,24),(17,34,52,68,80))]; krum(mix(4,13,u),L,HP,mix(20,78,u)); leggbak(.11,KZ,H,g=-9)
    if 'tau' not in BY: BY['tau']=tau(); matte(-.16,.60); fortaarn(-1.02,2.02,-.84); BY['krok']=syl((0,0,-.030),(0,0,.030),.013,M1,.003)
    c,R=hodet(); T=BY['trinse']-V3(0,0,.046); g=[]
    for S,s in SI:
        # grepet følger hodet, og tauet bøyer seg ut av hånda. Da dreier ikke hendene rundt tauet
        t=math.radians(mix(30,4,u)); X=V3(0,-math.sin(t),math.cos(t)); G=c+R@V3(s*.135,-.070,-.030); ax=R@X; grip(S,G,ax,R@V3(-s,0,0),V3(s*.50,0,0)-retn(L[4])[0]*1.0+retn(L[4])[1]*.45,hd=R@V3(0,X.z,-X.y)); g.append((G,ax))
    A=[G+ax*.052 for G,ax in g]; m=(A[0]+A[1])/2; q=(T-m).normalized(); h=abs(A[0].x-A[1].x)/2; C=m+q*math.sqrt(.30**2-h*h)
    for e,a,(G,ax) in zip(BY['tau'],A,g): vis_tau(e,C,a,G-ax*.075,-ax)
    if os.environ.get('KONTROLL'):   # tauet er en kurve, som kontroll() ikke ser. Under 1 er inne i hodet
        t=[min(math.sqrt((q.x/.0835)**2+(q.y/.098)**2+(q.z/.107)**2) for k in range(41) for q in [R.transposed()@(a.lerp(C,k/40)-c)]) for a in A]; print('tau mot hodet',round(u,2),[round(x,2) for x in t])
    strekk(BY['krok'],C-q*.012,C+q*.05); BY['krok'].scale=(1,1,1); kabel_til(C+q*.05); os.environ.get('KONTROLL') and print('kabel',round((C-T).length,3)); BY.setdefault('c0',(C-T).length); loft(max(0,(C-T).length-BY['c0'])*.8); p.up()
# ---------- stående
def pallof(u):
    if 'P' not in BY: BY['P']=soyle(1,1.02,-.40,1.20,1.80); BY['H']=[ror(.0125,M3),ror(.0055,M1)]
    staa(4,look=1,fx=.165,yaw=9,k=.972); sh=skuldre(); r=mix(.200,LA*.965+.050,u); c=V3(0,sh.y-r,mix(sh.z-.115,sh.z-.085,u))
    for S,s in SI:
        hd=V3(-s*mix(.62,.12,u),-1,mix(.18,0,u)).normalized(); w=c-hd*.080+V3(s*.034,0,s*.012); n=V3(-s,0,0); n=(n-hd*n.dot(hd)).normalized(); p.arm(S,w,V3(s*mix(.75,.35,u),.15,-1),hand=hd,palm=n,curl=.95); undervri(S,hd,n)
        tommel(S,hd,n)
    p.up(); strekk(BY['H'][0],c-V3(0,0,.07),c+V3(0,0,.07)); strekk(BY['H'][1],BY['P'],c+V3(.02,0,0))
if OV in('planke','magehjul'):   # magen vender ned, så den trenger litt lys lavt fra siden
    l=bpy.data.lights.new('lav','AREA'); l.energy=16; l.size=1.4; k=bpy.data.objects.new('lav',l); sc.collection.objects.link(k); k.location=(-2.0,-1.2,.30); k.rotation_euler=(V3(0,-.1,.35)-k.location).to_track_quat('-Z','Y').to_euler()
if OV in('beinhevheng','knehev','magehjul'): o.modifiers['arm'].use_deform_preserve_volume=False; p.biceps=.35
