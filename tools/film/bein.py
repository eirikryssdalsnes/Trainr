# Beinøvelsene. Leses av anim.py etter rygg.py, og bruker hjelpefunksjonene i bryst.py og rygg.py.
RZ=lambda g:Matrix.Rotation(math.radians(g),3,'Z'); DOWN=V3(0,0,-1); TUPP=[f'toe{f}-1.' for f in range(1,6)]
BALL={S:p.pb['toe2-1.'+S].bone.head_local-p.pb['foot.'+S].bone.head_local for S,_ in SI}; BZH_=p.pb['toe2-1.L'].bone.head_local.z
FR0={S:math.degrees(math.atan2((lambda b:(b.tail_local-b.head_local).x)(p.pb['foot.'+S].bone),-(lambda b:(b.tail_local-b.head_local).y)(p.pb['foot.'+S].bone))) for S,_ in SI}
def fotvri(S,yaw,vipp): return RZ(yaw)@RX(vipp)@RZ(-FR0[S])
def ankel(S,tb,yaw=0,vipp=0,P=Matrix.Identity(3)):
    """hvor ankelen er når tåballen står i tb (z er underlaget) og hælen er løftet vipp grader. P: hvordan underlaget er vridd"""
    return Vector(tb)+P@(V3(0,0,BZH_)-fotvri(S,yaw,vipp)@BALL[S])
def tb_av(S,ank,yaw=0): q=Vector(ank)+RZ(yaw-FR0[S])@BALL[S]; return V3(q.x,q.y,q.z-BZH_)
def beinet(S,ank,pole,yaw=0,vipp=0,taer=0,P=None):
    """som p.leg, men forsiden av låret og leggen følger alltid veien kneet bøyer seg, så beinet aldri vrir seg.
    taer: vinkelen på tærne mot underlaget. None: tærne følger foten. P: hvordan underlaget er vridd, når foten ikke står på gulvet"""
    ank=Vector(ank)+(V3(0,0,.004) if P is None else V3(0,0,0)); P=P or Matrix.Identity(3); h=p.head('upperleg01.'+S); k=p.ik(h,None,None,ank,pole,LL,LS); u=(ank-h).normalized(); q=Vector(pole); q=(q-u*q.dot(u)).normalized()
    for ledd,t in(('upperleg',k-h),('lowerleg',ank-k)):
        t=t.normalized(); a,b=t.dot(u),t.dot(q); f=q*a-u*b
        for n in('01.','02.'): p.aim(ledd+n+S,t,side=f,restside=(0,-1,0))
    M=P@fotvri(S,yaw,vipp); b=p.pb['foot.'+S].bone; p.aim('foot.'+S,M@(b.tail_local-b.head_local).normalized(),side=M@UP,restside=UP)
    if taer is not None and(vipp or taer):
        M=P@fotvri(S,yaw,taer)
        for n in TUPP: b=p.pb[n+S].bone; p.aim(n+S,M@(b.tail_local-b.head_local).normalized(),side=M@UP,restside=UP)
    return k
def kropp(RL,maal_,paa='hofte',look=0,k=.94):
    nullstill(); p.rot('root',(1,0,0),RL*k); f=hofte if paa=='hofte' else skuldre; p.move(maal_-f()); spine(p,RL,look=look); p.move(maal_-f()); return hofte(),skuldre()
def strakhoyde(y,x=0,k=.990): return AN.z+math.sqrt(((LL+LS)*k)**2-(y-AN.y)**2-x*x)
def stanggrep(b,G,hd,pm,pole,s_=(1,-1)):
    hd=Vector(hd).normalized(); pm=Vector(pm).normalized(); off=hd*.078+pm*.022
    for S,s in SI: w=b+V3(s*G,0,0)-off; p.arm(S,w,(s*pole[0],pole[1],pole[2]),hand=hd,palm=pm,curl=1); tommel(S,hd,pm)
def heng_i(i,S,s,d,db,k=.992):
    """manualen henger i en rett arm som peker langs d"""
    a=p.head('upperarm01.'+S); d=Vector(d).normalized(); G=a+d*(LA*k+.075); ax=V3(0,1,0); tak(S,G,ax,V3(-s,0,0),V3(s*.3,1,0)); sett(db,G,ax)
def framside(z,b=.022,x=.24,bak=False):
    """hvor langt fram beina er i høyden z"""
    V=netting(); m=(abs(V[:,2]-z)<b)&(abs(V[:,0])<x)&BY['beinpkt']; return V[m][:,1].min()
if OV in('rumensk','sumomark'): BY['beinpkt']=vekt_i_mesh(('upperleg','lowerleg'))
def undervri(S,hd,pm):
    """vrir underarmen etter hånda. Når håndleddet er bøyd omtrent 90 grader, peker håndflaten langs underarmen, og p.arm vet ikke hvilken vei den skal vende"""
    p.up(); W=p.pb['wrist.'+S]; M=W.matrix.copy(); b=p.pb['lowerarm02.'+S]; f=(W.head-b.head).normalized(); B=W.bone; w0=B.head_local; k2,k5=p.pb['finger2-1.'+S].bone.head_local,p.pb['finger5-1.'+S].bone.head_local; q=(k2-w0).cross(k5-w0).normalized(); q=-q if q.dot(V3(-1 if S=='L' else 1,0,-.3))<0 else q
    p.aim('lowerarm02.'+S,f,side=Vector(hd).cross(Vector(pm)).cross(f),restside=q); W.matrix=M; p.up()
# ---------- knebøy
def boy_(u,lean,dyp,fx,yaw,knut,vekt,midt=None):
    """vekt(D,Fr): hvor vekten er. Den holdes over midten av foten"""
    hz=mix(AN.z+(LL+LS)*.990,AN.z+LS*dyp,u); hy=BY.get('hy',AN.y+.05*u); 
    for i in range(4): h,sh=kropp(lean,V3(0,hy,hz),look=mix(0,5,u)); D,Fr=retn(lean); b=(midt or vekt)(D,Fr); hy+=AN.y-.055-b.y
    h,sh=kropp(lean,V3(0,hy,hz),look=mix(0,5,u)); b=vekt(D,Fr)
    for S,s in SI: beinet(S,V3(s*fx,AN.y,AN.z),(s*knut,-1,0),s*yaw)
    return D,Fr,b
def frontboy(u):
    lean=mix(1,19,u); D,Fr,b=boy_(u,lean,.86,.165,24,.42,lambda D,Fr:skuldre()+D*.058+Fr*.118)
    [skulder(S,s,7,-13,lean) for S,s in SI]; Q=RX(lean); hd=(Q@V3(0,.30,.95)).normalized(); pm=(Q@V3(0,-.95,.30)).normalized()
    for S,s in SI: w=b+V3(s*.275,0,0)-hd*.088-pm*.024; pl=Q@V3(-s*.25,-1,-.12); p.arm(S,w,pl,hand=hd,palm=pm,curl=.75); undervri(S,hd,pm); tommel(S,hd,pm)
    p.up(); flytt(b)
if OV=='goblet': DB=[manual(.072,.070)]
def goblet(u):
    lean=mix(2,27,u)
    def v(D,Fr): return skuldre()-D*.165+Fr*.205
    D,Fr,c=boy_(u,lean,.80,.175,27,.50,v,lambda D,Fr:skuldre()+Fr*mix(.045,.030,u))
    for S,s in SI:
        hd=(D*.88+V3(s*.30,0,0)+Fr*.10).normalized(); pm=(V3(-s*.86,0,0)+D*.40-Fr*.10); pm=(pm-hd*pm.dot(hd)).normalized(); P=c+D*.085+V3(s*.066,0,0); w=P-hd*.070-pm*.026
        p.arm(S,w,V3(s*.42,0,-1)+Fr*.1,hand=hd,palm=pm,curl=.18); undervri(S,hd,pm)
    sett(DB[0],c,D); p.up()
# ---------- utfall. Beinet som jobber er høyre, nærmest kamera
if OV in('utfall','bulgarsk','stepup'): DB=[manual(),manual()]
def utfall(u):
    X=.095; st_=st01(u/.80); ned=st01((u-.22)/.78); tbL=tb_av('L',V3(X,AN.y,AN.z)); vL=mix(0,58,st01((u-.08)/.85)); aL=ankel('L',tbL,0,vL); aLs=ankel('L',tbL,0,58)
    kz=.078; hz1=kz+LL*math.cos(math.radians(4)); ky=aLs.y-math.sqrt(LS**2-(aLs.z-kz)**2); hy1=ky-LL*math.sin(math.radians(4)); fy1=hy1-LL*.985
    hy=mix(AN.y+.005,hy1,mix(st_,u,.35)); hz=mix(AN.z+(LL+LS)*.990,hz1,ned); r=V3(X,hy,0)-V3(aL.x,aL.y,0); hz=min(hz,aL.z+math.sqrt(((LL+LS)*.992)**2-r.y**2))
    kropp(mix(1,7,u),V3(0,hy,hz),look=0); beinet('L',aL,(.10,-1,-.05),4,vL)
    lf=math.sin(math.pi*st_)*.075; beinet('R',V3(-X,mix(AN.y,fy1,st_),AN.z+lf),(-.10,-1,0),-5,-9*math.sin(math.pi*st_)*(1 if u>.3 else .6),0 if lf<.004 else None)
    for i,(S,s) in enumerate(SI): heng_i(i,S,s,(s*.20,-.015,-1),DB[i])
    p.up()
def bulgarsk(u):
    H=.42; hy=mix(-.02,.035,u); hz=mix(strakhoyde(0,0,.945),AN.z+LS*1.0+.02,u); 
    if 'bk' not in BY:
        BY['bk']=1; boks(0,.63,H-.035,1.05,.29,.07,M3,.03)
        for x in(-.40,.40): boks(x,.63,H/2-.03,.05,.05,H-.08,M2); boks(x,.63,.02,.06,.42,.04,M2)
    kropp(mix(5,17,u),V3(0,hy,hz),look=2); fy=-.40+0*u; beinet('R',V3(-.10,fy+.02,AN.z),(-.10,-1,0),-5); vL=161; beinet('L',V3(.105,.468,H+.050),(.06,-1,-.35),0,vL,None)
    for i,(S,s) in enumerate(SI): heng_i(i,S,s,(s*.20,0,-1),DB[i])
    p.up()
def stepup(u):
    H=.40; yk=.075; X=.095
    if 'ka' not in BY: BY['ka']=1; boks(0,yk-.27,H/2,.56,.54,H,M3,.018)
    aR=V3(-X,yk-.235,H+AN.z); y0=.315; tL=tb_av('L',V3(X,y0,AN.z)); lo=st01((u-.02)/.68); fr=st01((u-.46)/.54); vL=mix(0,38,st01(u/.26))*(1-st01((u-.70)/.30))
    hz=mix(.880,H+AN.z+(LL+LS)*.990,st01(u)*.5+u*.5); hy=mix(.135,aR.y+.012,st01(u/.85)); tz=mix(0,H+.055*math.sin(math.pi*min(1,lo))**1+0,lo); t=V3(X,mix(tL.y,tL.y-(y0-aR.y),fr),tz); t.z+=.075*math.sin(math.pi*fr)*(1 if u>.46 else 0); t.y+=.080*math.sin(math.pi*min(1,u/.68))**2
    kropp(mix(19,2,st01(u)),V3(0,hy,hz),look=mix(6,0,u)); beinet('R',aR,(-.10,-1,0),-5); aL=ankel('L',t,4,vL); beinet('L',aL,(.10,-1,-.1),4,vL,vL*st01((t.z if u<.7 else t.z-H)/.05))
    for i,(S,s) in enumerate(SI): heng_i(i,S,s,(s*.20,0,-1),DB[i])
    p.up()
# ---------- hofteledd
def langs_beina(u,RL,hy,hz,fx,yaw,knut,G,z,kfri=.016,look=0):
    """stanga følger framsiden av beina, og armene henger rett ned til den"""
    h,sh=kropp(RL,V3(0,hy,hz),look=look)
    for S,s in SI: beinet(S,V3(s*fx,AN.y,AN.z),(s*knut,-1,0),s*yaw)
    y=framside(z)-.0145-kfri; return h,sh,y
def rumensk(u):
    RL=mix(2,72,u); hy=mix(AN.y+.012,.205,u); hz=strakhoyde(hy,0,mix(.990,.972,min(1,u*3))); G=.265; hd=V3(0,-.03,-1); r=LA*.992; z=.80
    h,sh=kropp(RL,V3(0,hy,hz),look=mix(0,RL-22,u))
    for S,s in SI: skulder(S,s,0,4,RL); beinet(S,V3(s*.105,AN.y,AN.z),(s*.12,-1,0),s*10)
    a=p.head('upperarm01.L')
    for _ in range(5): y=framside(z)-.031; z=a.z-math.sqrt(max(r*r-(G-a.x)**2-(y-.022-a.y)**2,.05))-.078
    b=V3(0,y,z); stanggrep(b,G,(0,0,-1),(0,1,0),(.4,1,0)); p.up(); flytt(b)
if OV=='ettbeinsrdl': DB=[manual()]
def ettbeinsrdl(u):
    # står på venstre bein, og holder vekten i høyre hånd
    RL=mix(1,80,u); X=.055; hy=mix(AN.y+.010,.150,u); hz=strakhoyde(hy,.03,mix(.990,.970,min(1,u*3))); h,sh=kropp(RL,V3(X-.075,hy,hz),look=mix(0,RL-18,u)); D,Fr=retn(RL)
    beinet('L',V3(X,AN.y,AN.z),(.06,-1,0),3); a=math.radians(mix(-4,78,u)); hp=p.head('upperleg01.R'); d=V3(0,math.sin(a),-math.cos(a)); ank=hp+d*(LL+LS)*(mix(.985,.992,u)-.090*math.sin(math.pi*min(1,u/.72)**.70)**2); vR=mix(0,82,u)
    ank.x=mix(hp.x+.0,hp.x,u); beinet('R',ank,V3(-.05,-math.cos(a),-math.sin(a)),-3,vR,None)
    a=p.head('upperarm01.R'); d=V3(mix(-.20,.05,st01((u-.40)/.60)),mix(-.03,-.02,u),-1).normalized(); G=a+d*(LA*.992+.075); ax=V3(0,1,0).lerp(V3(1,0,0),st01(u*.0)); tak('R',G,ax,V3(1,0,0),V3(-.3,1,0)); sett(DB[0],G,ax)
    a=p.head('upperarm01.L'); d=V3(.22,mix(-.02,.06,u),-1).normalized(); d=(d+V3(.35,0,0)*u).normalized(); w=a+d*LA*.975; p.arm('L',w,(.3,1,0),hand=(d+V3(0,-.10,0)),palm=(-1,.15,-.1),curl=.30); p.up()
# ---------- markløft
def loft_(u,RL0,G,yb,z0,fx,yaw,knut,hd,pm,fri=.030,x_=None,sy0=-.02,kryss=None):
    """fra gulvet til stående, med strake armer. gir hvor stanga er"""
    r=LA*.990; x=G-.1706; sz=math.sqrt(r*r-x*x)+.078; hs=strakhoyde(AN.y+.012,max(0,fx-.102),.990); z1=hs+TB-sz-.010; z=mix(z0,z1,u); RL=mix(RL0,RL0*.80,st01(u/.42)) if u<.42 else mix(RL0*.80,0,st01((u-.42)/.58)*.35+(u-.42)/.58*.65)
    sy=mix(yb+sy0,AN.y-.014,st01((u-.25)/.75)); D,Fr=retn(RL); sh=V3(0,sy,z+math.sqrt(sz*sz-(sy-yb-.022)**2)); kropp(RL,sh,'skulder',look=mix(RL-24,0,u))
    for S,s in SI: beinet(S,V3(s*fx,AN.y,AN.z),(s*knut,-1,0),s*yaw)
    BY['info']=(round(hofte().z,3),round(hs,3),round(hofte().y,3)); return z,RL
def sumomark(u):
    G=.175; yb=AN.y-.068; z,RL=loft_(u,54,G,yb,.225,.36,42,1.0,0,0,sy0=.0); b=V3(0,yb-.064*st01((u-.28)/.45),z); stanggrep(b,G,(0,0,-1),(0,1,0),(.35,1,0)); p.up(); flytt(b)
def trapbar(u):
    G=.315; ZH=.085; yb=AN.y-.045
    if 'tb' not in BY:
        c=.0155; P=[(.60,0),(.27,-.36),(-.27,-.36),(-.60,0),(-.27,.36),(.27,.36)]; L=[syl(V3(*P[i],0),V3(*P[(i+1)%6],0),c,M1,.002) for i in range(6)]
        for s in(1,-1):
            for e in(1,-1): L+=[syl((s*G,e*.105,-.0),(s*G,e*.105,ZH),.010,M1)]
            L+=[syl((s*G,-.312,0),(s*G,.312,0),.012,M1),syl((s*G,-.112,ZH),(s*G,.112,ZH),.0165,M3,.003),syl((s*.60,0,0),(s*.98,0,0),.024,M1,.003),syl((s*.6775,0,0),(s*.7225,0,0),.225,M2,.008),syl((s*.733,0,0),(s*.763,0,0),.162,M2,.006)]
        BY['tb']=samle(L)
    z,RL=loft_(u,54,G,yb,.226+ZH,.115,10,.14,0,0,sy0=-.01); b=V3(0,mix(yb,-.02,st01(u)),z); 
    for S,s in SI: tak(S,b+V3(s*G,0,0),(0,1,0),V3(-s,0,0),V3(s*.3,1,0))
    sett(BY['tb'],b-V3(0,0,ZH),UP,(0,1,0)); p.up()
# ---------- kettlebell swing. Start: på toppen. Snuing: bak mellom beina
def kettlebell(r=.092):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64,ring_count=32,radius=r); q=bpy.context.object; q.data.shade_smooth(); q.data.materials.append(M2); q.location=(0,0,-.175); q.scale=(1,1,.96); L=[q,syl((0,0,-.175-r*.99),(0,0,-.175-r*.70),r*.62,M2,.004)]
    pk=[(-.062,-.105),(-.082,-.050),(-.080,-.016),(-.062,0),(.062,0),(.080,-.016),(.082,-.050),(.062,-.105)]; cu=bpy.data.curves.new('h','CURVE'); cu.dimensions='3D'; sp=cu.splines.new('NURBS'); sp.points.add(len(pk)-1); sp.use_endpoint_u=True; sp.order_u=3; cu.bevel_depth=.0155; cu.bevel_resolution=8; cu.resolution_u=12
    for a,(x,z) in zip(sp.points,pk): a.co=(x,0,z,1)
    e=bpy.data.objects.new('h',cu); sc.collection.objects.link(e); p.up(); me=bpy.data.meshes.new_from_object(e.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(e); h=bpy.data.objects.new('hm',me); sc.collection.objects.link(h); me.materials.clear(); me.materials.append(M1); me.shade_smooth(); L.append(h); return samle(L)
if OV=='kbsving': DB=[kettlebell()]
def kbsving(u):
    hl=st01((u-.30)/.70); RL=mix(-1,66,hl); hy=mix(AN.y+.008,.245,hl); hz=mix(AN.z+math.sqrt(((LL+LS)*.990)**2-.05**2),AN.z+LS*1.62,hl); fx=.235
    h,sh=kropp(RL,V3(0,hy,hz),look=mix(0,RL-26,hl)); D,Fr=retn(RL)
    for S,s in SI: beinet(S,V3(s*fx,AN.y,AN.z),(s*.46,-1,0),s*24)
    a=math.radians(mix(84,-38,u)); d=V3(0,-math.sin(a),-math.cos(a)); X=.041; r=LA*.990; ax=abs(p.head('upperarm01.L').x)-X; G=skuldre()+d*(math.sqrt(r*r-ax*ax)+.070); n=V3(0,-d.z,d.y)
    n=-n if n.dot(V3(0,0,-1).lerp(V3(0,1,0),st01(u*2)))<0 else n
    for S,s in SI: tak(S,G+V3(s*X,0,0),(1,0,0),n,V3(s*1,0,0)-n*.2,n=3)
    e=math.radians(mix(80,-46,u)); d2=V3(0,-math.sin(e),-math.cos(e)); sett(DB[0],G,-d2,n); p.up()
# ---------- hofteløft
def hipthrust(u):
    H=.40; yb=.0; 
    if 'bk' not in BY:
        BY['bk']=1; boks(0,yb+.145,H-.035,1.15,.29,.07,M3,.03); BY['pad']=syl((-.17,0,0),(.17,0,0),.046,M3,.010)
        for x in(-.42,.42): boks(x,yb+.145,H/2-.03,.05,.05,H-.08,M2); boks(x,yb+.145,.02,.06,.42,.04,M2)
    RL=mix(-43,-89,u); D,Fr=retn(RL); kp=V3(0,yb+.030,H+.004); ry=BY.get('ry',.105); HP=kp-D*.335+Fr*ry; h,sh=kropp(RL,HP,look=mix(-22,-52,u),k=1.0)
    if 'ry' not in BY: V=netting()-np.array(HP); al,ut=V@np.array(D),V@np.array(Fr); BY['ry']=-ut[(abs(V[:,0])<.10)&(abs(al-.335)<.03)].min()-.004; return hipthrust(u)
    if 'fy' not in BY: D1,F1=retn(-89); BY['fy']=(kp-D1*.335+F1*ry).y-LL*.985
    for S,s in SI: beinet(S,V3(s*.165,BY['fy'],AN.z),(s*.16,-.5,1),s*14)
    V=netting(); V=V[(abs(V[:,0])<.17)&(abs(V[:,1]-HP.y)<.35)][:,1:]; b=HP+D*mix(.045,-.015,u)+Fr*.05; n=(Fr+D*mix(.45,0,u)).normalized()
    for _ in range(40): b+=n*max(0,.041-float(np.sqrt(((V-np.array((b.y,b.z)))**2).sum(1)).min()))+n*(.002 if _<20 else 0)
    BY['info']=round(b.z,3)
    hd=V3(0,-.62,-.55).lerp(V3(0,-1,-.12),u).normalized(); pm=V3(0,hd.z,-hd.y); pm=pm if pm.z<0 else -pm; stanggrep(b,.33,hd,pm,(1,.35,-.15)); strekk(BY['pad'],b-V3(.17,0,0),b+V3(.17,0,0)); BY['pad'].scale=(1,1,1); p.up(); flytt(b)
def seteloft(u):
    th=mix(-.6,23,u); RL=-90-th; kropp(RL,V3(0,0,.12),look=-90,k=1.0); D,Fr=retn(RL); a=(p.head('spine01')+p.head('spine02'))/2
    if 'a' not in BY: BY['ay']=a.y
    p.move(V3(0,BY.setdefault('ay0',.30)-a.y,0)); z=flate(lambda c:c.y>.10 and abs(c.x)<.12,min); p.move((0,0,.002-z)); h=hofte()
    if 'fy' not in BY: BY['fy']=h.y-LL*.86
    for S,s in SI: beinet(S,V3(s*.105,BY['fy'],AN.z),(s*.06,-.4,1),s*8)
    for S,s in SI: a=p.head('upperarm01.'+S); w=V3(s*.285,BY.setdefault('wy',a.y-LA*.955),.047); p.arm(S,w,(s*.9,0,-.25),hand=(s*.05,-1,-.05),palm=(0,0,-1),curl=.05); flat(S,s,(.05,-1,0))
    p.up()
# ---------- nordic
def nordic(u):
    KZ=.062+.045; K=V3(0,0,KZ)
    if 'bk' not in BY:
        BY['bk']=1; boks(0,.17,.0225,.52,.86,.045,M3,.018); y=.335
        for s in(1,-1): syl((s*.035,y,.045+.172),(s*.215,y,.045+.172),.050,M3,.014); boks(s*.245,y,.125,.045,.05,.25,M2)
        syl((-.245,y,.217),(.245,y,.217),.014,M1); boks(0,y+.0,.022,.62,.07,.044,M2)
    t=mix(2,69,u); a=math.radians(t); d=V3(0,-math.sin(a),math.cos(a)); HP=K+d*LL*.999; RL=t+mix(0,3,u); h,sh=kropp(RL,HP,look=RL-10*u,k=1.0); D,Fr=retn(RL)
    for S,s in SI: beinet(S,V3(s*.105,LS*.985,.045+.058),V3(0,-math.cos(a)-.3,-math.sin(a)-.3),0,158,None)
    q=st01((u-.20)/.80)
    for S,s in SI:
        a_=p.head('upperarm01.'+S); w0=a_+V3(s*.045,0,0)-D*.12+Fr*.19; w1=V3(s*.255,BY.get('hy',-.93),.050); w=w0.lerp(w1,q); r=(w-a_).length/LA; w=a_+(w-a_)*(1 if r<.80 else (.80+.14*(1-math.exp(-(r-.80)/.14)))/r)
        hd=(D*.95-Fr*.05+V3(-s*.10,0,0)).lerp(V3(-s*.06,-1,-.05),q).normalized(); pm=Fr.lerp(V3(0,0,-1),q); p.arm(S,w,V3(s*.8,0,0)-D*mix(1,.5,q)-Fr*.1,hand=hd,palm=pm,curl=mix(.12,0,q)); undervri(S,hd,(pm-hd*pm.dot(hd)).normalized())
        if q>.6: flat(S,s,(-.06,-1,-.05))
    BY['info']=(round(sh.y,3),round(sh.z,3)); p.up()
# ---------- tåhev
def tahev(u):
    H=.16
    if 'ka' not in BY: BY['ka']=1; boks(0,-.215,H/2,.62,.36,H,M3,.014)
    v=mix(-24,40,u); hy=0
    for S,s in SI: a=ankel(S,V3(s*.085,-.055,H),s*6,v); BY[S]=a
    a=BY['L']; hy=a.y+.012; kropp(1,V3(0,hy,a.z+math.sqrt(((LL+LS)*.993)**2-.03**2)),look=0)
    for S,s in SI: beinet(S,BY[S],(s*.06,-1,0),s*6,v,0)
    for S,s in SI: d=V3(s*.2,-.05,-1).normalized(); a=p.head('upperarm01.'+S); p.arm(S,a+d*LA*.97,(s*.3,1,0),hand=d,palm=(-s,.2,0),curl=.3)
    p.up()
# ---------- apparater
def smithboy(u):
    # stanga går rett opp og ned, og føttene står litt foran den
    yb=.0; fy=-.095; lean=mix(3,24,u); hz=mix(AN.z+(LL+LS)*.985,AN.z+LS*.88,u); hy=BY.get('hy',.0)
    for i in range(5):
        kropp(lean,V3(0,hy,hz),look=mix(0,5,u)); c7=p.head('neck01'); a=(c7-p.head('spine03')).normalized(); bk=V3(0,a.z,-a.y); bk=bk if bk.y>0 else -bk; b=c7+bk*.060-a*.035; b.x=0; hy+=yb-b.y
    kropp(lean,V3(0,hy,hz),look=mix(0,5,u)); b.y=yb; ro=RX(lean-41)
    for S,s in SI:
        beinet(S,V3(s*.165,fy,AN.z),(s*.42,-1,0),s*24); hd=ro@V3(-s*.12,-.35,.9); pm=ro@V3(0,-1,-.35); p.arm(S,b+V3(s*.37,0,0)+ro@V3(0,.045,-.075),(s*.25,mix(.55,1,u),-1.1),hand=hd,palm=pm,curl=1)
    if 'bk' not in BY:
        BY['bk']=[]
        for s in(1,-1):
            syl((s*.655,yb,.05),(s*.655,yb,1.90),.0135,M1); boks(s*.655,yb+.17,.97,.06,.06,1.88,M2); boks(s*.655,yb+.02,.025,.07,.80,.05,M2)
            for z in(.075,1.88): boks(s*.655,yb+.08,z,.05,.20,.04,M2)
            BY['bk'].append(boks(s*.655,yb,1,.062,.066,.12,M3,.012))
        boks(0,yb+.17,1.89,1.31,.055,.055,M2); boks(0,yb+.38,.025,1.31,.055,.05,M2)
    for q in BY['bk']: q.location.z=b.z
    p.up(); flytt(b)
def hack(u):
    RL=-40; D,Fr=retn(RL); A=V3(0,-.62,.335); TI=26; P=RX(-TI); c=mix(math.sqrt(((LL+LS)*.980)**2-.17**2),.455,u); H=A+D*c-Fr*.17; H0=A+D*math.sqrt(((LL+LS)*.980)**2-.17**2)-Fr*.17
    kropp(RL,H,look=-14); 
    if 'rygg' not in BY:
        maal(RL,H); r=BY['rygg']-.006; n=P@UP; pl=A-n*(AN.z+.002); pute(pl+P@V3(0,-.045,-.014),.62,.44,.028,n,M3,.010); m=pl+P@V3(0,-.045,-.05)
        for x in(-.24,.24): e=m+V3(x,0,0); pute(e,.05,.42,.05,n,M2); ben((x,(e+P@V3(0,-.17,0)).y,.03),e+P@V3(0,-.17,0),.045,M2)
        f=lambda k,x:H0+D*k-Fr*(r+.155)+V3(x,0,0); k0=-(f(0,0).z-.05)/D.z
        for x in(-.27,.27):
            syl(f(k0,x),f(.86,x),.020,M1); t=f(.80,x)-Fr*.03; ben((x,t.y+.02,.03),t,.05,M2); q=f(k0,x); boks(x,(t.y+.02+A.y-.24)/2,.028,.055,t.y+.02-A.y+.24+.05,.05,M2)
        boks(0,f(.80,0).y+.02,.028,.60,.05,.045,M2); boks(0,A.y-.24,.028,.60,.05,.045,M2); g=f(.84,0); pute(g-Fr*.0,.60,.05,.05,D,M2)
        L=[pute(H0+D*.37-Fr*(r+.040),.34,.86,.08,Fr,M3,.034)]; sh=skuldre()-H+H0
        for x in(-.13,.13): L+=[ben(H0+D*.02-Fr*(r+.10)+V3(x,0,0),H0+D*.76-Fr*(r+.10)+V3(x,0,0),.045,M2)]
        for k in(.10,.66): L+=[pute(H0+D*k-Fr*(r+.135),.64,.06,.05,Fr,M2)]+[pute(H0+D*k-Fr*(r+.155)+V3(x,0,0),.075,.12,.065,Fr,M3,.012) for x in(-.27,.27)]
        for S,s in SI:
            t=sh+V3(s*.135,0,0)+D*BY.setdefault('sk',.112)
            L+=[pute(t-Fr*.0,.10,.19,.060,D,M3,.024),ben(t-Fr*(r+.09)+D*.03,t+Fr*.03+D*.045,.030,M2),syl(sh+V3(s*.250,0,0)+D*.150+Fr*.035,sh+V3(s*.250,0,0)+D*.150+Fr*.185,.0160,M3,.003),syl(t-Fr*.05+D*.040,sh+V3(s*.250,0,0)+D*.150+Fr*.045,.012,M2)]
            L+=[syl(H0+D*.46-Fr*(r+.135)+V3(s*.30,0,0),H0+D*.46-Fr*(r+.135)+V3(s*.50,0,0),.022,M1)]
            for x in(.375,.425): L+=[syl(H0+D*.46-Fr*(r+.135)+V3(s*(x-.021),0,0),H0+D*.46-Fr*(r+.135)+V3(s*(x+.021),0,0),.18,M2,.008)]
        BY['slede']=samle(L)
    BY['slede'].location=H-H0
    for S,s in SI: beinet(S,A+V3(s*.150,0,0),V3(s*.30,0,0)+Fr,s*13,0,0,P)
    sh=skuldre()
    for S,s in SI: tak(S,sh+V3(s*.250,0,0)+D*.150+Fr*.120,Fr,V3(-s,0,0),V3(s*.45,0,0)-D+Fr*.35)
    p.up()
# ---------- kabel
def setekabel(u):
    # venstre bein jobber, nærmest kamera
    RL=mix(17,20,u); t=-.92; zb=1.08; yb=-.47; HP=V3(0,AN.y+.015,strakhoyde(AN.y+.015,.0,.985)); kropp(RL,HP,look=4)
    beinet('R',V3(-.085,AN.y,AN.z),(-.06,-1,0),-6); a=mix(-30,14,u); kb=mix(24,23,u)+15*math.sin(math.pi*min(1,u/1.15))**2; d=lambda g:V3(0,math.sin(math.radians(g)),-math.cos(math.radians(g))); h=p.head('upperleg01.L'); sk=d(a+kb); ank=h+d(a)*LL+sk*LS*.999; P=RX(a+kb)
    beinet('L',ank,V3(.05,-math.cos(math.radians(a)),-math.sin(math.radians(a))),4,-14,None,P)
    if 'st' not in BY:
        BY['st']=syl((0,0,-.028),(0,0,.028),.049,M3,.008); fortaarn(t,1.86,t+.13,.115); syl((-.27,yb,zb),(.27,yb,zb),.0155,M1,.003); BY['l0']=None
        for s in(1,-1): ben((s*.24,yb,zb),(s*.24,t+.03,zb),.034,M2)
    m=ank-sk*.050; sett(BY['st'],m,sk); e=m+V3(0,-.047,-.012); kabel_til(e); l=(e-BY['trinse']).length; BY['l0']=BY['l0'] or l; loft(max(0,l-BY['l0'])*.9)
    for S,s in SI: tak(S,V3(s*.19,yb,zb),(1,0,0),V3(0,-.3,-1),(s*.8,.2,-.8))
    p.up()
# ---------- kneleddet i apparat
def spak(x,y,zr,side,zl=None):
    """arm som svinger om kneet, med to ruller i y foran (minus) eller bak leggen. x: siden armen er på"""
    L=[syl((x-.035,0,0),(x+.035,0,0),.052,M1,.004),ben((x,0,0),(x,y*.55,zr),.042,M2),syl((x,y,zr),(-math.copysign(.215,x),y,zr),.013,M1),ben((x,y*.4,zr),(x,y,zr),.034,M2)]
    for s in(1,-1): L.append(syl((s*.035,y,zr),(s*.205,y,zr),.044,M3,.013))
    return samle(L)
def svingbein(fx,lv,fi,yaw=4,vipp=10,fram=True):
    """lårene ligger lv grader over vannrett, og leggene peker fi grader fram fra loddrett"""
    P=RX(-fi); d=P@V3(0,0,-1); l=math.radians(lv)
    for S,s in SI:
        h=p.head('upperleg01.'+S); dx=s*fx-h.x; t=V3(dx,-math.sqrt(LL*LL-dx*dx)*math.cos(l),LL*math.sin(l)); k=h+t; beinet(S,k+d*LS*.9985,V3(0,-math.sin(l),math.cos(l))-d*.0+V3(0,-.35,0)*(fi<60),s*yaw,vipp,None,P)
    return V3(0,k.y,k.z),P
def grepstang(zg,y=.0,x=.255):
    for s in(1,-1): syl((s*x,y-.075,zg),(s*x,y+.075,zg),.0160,M3,.003); ben((s*x,y,zg-.01),(s*x,y,zg-.13),.028,M2); syl((s*(x+.014),y,zg-.12),(0,y,zg-.12),.014,M2)
def hold(zg,y=.0,x=.255):
    for S,s in SI: tak(S,V3(s*x,y,zg),(0,1,0),V3(-s,0,0),(s*.6,1,-.1))
def legextension(u):
    HP,sh=sitt(-14,look=-2,hz=1.36,dyp=.08,vipp=.17); fi=mix(-14,86,u); K,P=svingbein(.115,2,fi); zg=HP.z+.015
    if 'sp' not in BY: BY['sp']=spak(.265,-.088,-LS*.905,1); grepstang(zg); boks(.265,K.y,K.z/2,.05,.06,K.z-.07,M2); boks(.265,(K.y-.02)/2,.03,.05,-K.y+.05,.05,M2); boks(.13,-.02,.03,.30,.05,.05,M2); taarn(1.45)
    BY['sp'].matrix_world=Matrix.Translation(K)@P.to_4x4(); hold(zg); loft(.26*u); p.up()
def legcurlsitt(u):
    HP,sh=sitt(-6,look=-2,hz=1.36,dyp=-.04,vipp=.17); fi=mix(82,-26,u); K,P=svingbein(.115,2,fi,vipp=-4); zg=HP.z+.015
    if 'sp' not in BY:
        BY['sp']=spak(.265,.094,-LS*.89,1); grepstang(zg); boks(.265,K.y,K.z/2,.05,.06,K.z-.07,M2); boks(.265,(K.y-.02)/2,.03,.05,-K.y+.05,.05,M2); boks(.13,-.02,.03,.30,.05,.05,M2); taarn(1.45)
        V=netting(); m=(abs(V[:,1]+.335)<.02)&(abs(V[:,0])<.2); z=V[m][:,2].max()+.034; [syl((s*.03,-.335,z),(s*.215,-.335,z),.046,M3,.014) for s in(1,-1)]; syl((-.222,-.335,z),(.265,-.335,z),.013,M1); ben((.265,-.335,z),(.265,-.335,.04),.036,M2)
    BY['sp'].matrix_world=Matrix.Translation(K)@P.to_4x4(); hold(zg); loft(.26*u); p.up()
def legcurl(u):
    RL=90; ZT=.60; kropp(RL,V3(0,0,ZT+.12),look=78,k=1.0)
    if 'dz' not in BY: V=netting(); BY['dz']=ZT-V[(abs(V[:,0])<.12)&(V[:,1]<.05)&(V[:,1]>-.45)][:,2].min()-.012
    HP=V3(0,0,ZT+.12+BY['dz']); kropp(RL,HP,look=78,k=1.0); fi=mix(4,112,u); d=V3(0,math.cos(math.radians(fi)),math.sin(math.radians(fi))); P=RX(90+fi); lv=math.radians(-3)
    for S,s in SI: h=p.head('upperleg01.'+S); k=h+V3(s*.115-h.x,LL*.999*math.cos(lv),LL*math.sin(lv)); beinet(S,k+d*LS*.9985,V3(0,math.sin(math.radians(fi/2)),-math.cos(math.radians(fi/2))),s*3,-2,None,P)
    K=V3(0,k.y,k.z)
    if 'sp' not in BY:
        pute(V3(0,(LL-.075-.64)/2,ZT-.035),.40,LL-.075+.64,.07,UP,M3,.03); y0=-.50; y1=.26
        for y in(y0,y1): boks(0,y,ZT/2-.04,.055,.055,ZT-.10,M2); boks(0,y,.025,.50,.06,.05,M2)
        boks(0,(y0+K.y+.10)/2,.028,.055,K.y+.10-y0,.05,M2); boks(-.265,K.y,K.z/2-.02,.05,.06,K.z-.08,M2); boks(-.13,K.y,.028,.32,.055,.05,M2)
        BY['sp']=spak(-.265,.094,-LS*.89,1); BY['g']=(-.52,ZT-.13)
        for s in(1,-1): syl((s*.235,-.60,ZT-.13),(s*.235,-.44,ZT-.13),.0160,M3,.003); syl((s*.235,-.50,ZT-.13),(s*.10,-.50,ZT-.06),.012,M2)
    BY['sp'].matrix_world=Matrix.Translation(K)@P.to_4x4()
    for S,s in SI: tak(S,V3(s*.235,*BY['g']),(0,1,0),V3(-s,0,0),(s*1,.5,.2))
    p.up()
# ---------- hofta ut og inn
def setehoyde():
    """hvor setet skal være når lårene ligger vannrett"""
    for S,s in SI: h=p.head('upperleg01.'+S); beinet(S,h+V3(0,-LL*.99,-LS*.99),(0,-1,1))
    V=netting(); return V[(abs(V[:,0])<.15)&(abs(V[:,1])<.10)][:,2].min()+.006
def sitt_fram(RL):
    """sitter lent fram og holder i et håndtak på en stolpe mellom beina"""
    HP=V3(0,0,AN.z+LS*1.20); kropp(RL,HP,look=8)
    if 'T' not in BY:
        BY['T']=1; zs=setehoyde(); pute(V3(0,-.065,zs-.036),.36,.34,.068,V3(0,.10,1),M3,.03); ben((0,-.05,.05),(0,-.05,zs-.05),.06,M2); boks(0,(-.62+.22)/2,.045,.06,.84,.05,M2)
        for y in(.20,-.60): boks(0,y,.025,.46 if y>0 else .30,.06,.045,M2)
        zg=HP.z+.31; ben((0,-.56,.05),(0,-.56,zg+.02),.05,M2); ben((0,-.56,zg),(0,-.43,zg),.034,M2); syl((-.20,-.43,zg),(.20,-.43,zg),.0160,M3,.003)
    return HP,skuldre()
def hofteapp(u,a0,a1,RL,ute):
    HP,sh=sitt(RL,look=RL*.3,hz=1.20,vipp=.10) if RL<0 else sitt_fram(RL); psi=mix(a0,a1,u); zg=HP.z+.02; sk=RX(-10)@V3(0,0,-1)
    ny='sider' not in BY
    if ny: BY['sider']=[]; RL<0 and (grepstang(zg,.02,.265),taarn(1.45))
    for i,(S,s) in enumerate(SI):
        h=p.head('upperleg01.'+S); Q=RZ(s*psi); k=h+Q@V3(0,-LL*.9995,.012); beinet(S,k+Q@sk*LS*.9985,Q@V3(0,-1,.6),s*(psi+3),0,0,Matrix.Identity(3))
        if ny:
            x=s*(.090 if ute else -.094); zf=(Q@sk*LS).z+.012-AN.z-.014; zl=-.185
            BY['sider'].append((samle([pute(V3(x,-LL*.86,.0),.042,.20,.15,UP,M3,.018),ben((x+s*(.030 if ute else -.0),-LL*.86,.0),(x+s*(.030 if ute else -.0),-LL*.86,zl-.02),.034,M2),syl((0,.0,zl),(x+s*(.030 if ute else 0),-LL*.86-.017,zl),.022,M2),syl((0,0,zl-.035),(0,0,zl+.035),.034,M2,.004),
                ben((x+s*(.030 if ute else 0),-LL*.86,zl),(x+s*(.030 if ute else 0),-LL*1.03,zf-.03),.032,M2),boks(0,-LL*1.0-.12,zf,.115,.27,.024,M3,.008),syl((x+s*(.03 if ute else 0),-LL*1.03,zf-.026),(0,-LL*1.03,zf-.026),.014,M2)]),h.copy()))
        e,h0=BY['sider'][i]; e.matrix_world=Matrix.Translation(h0)@Q.to_4x4()
    if RL<0: hold(zg,.02,.265); loft(.22*u)
    else:
        for S,s in SI: tak(S,V3(s*.13,-.43,HP.z+.31),(1,0,0),V3(0,-.3,-1),(s*.9,.4,-.6))
    p.up()
def abduksjon(u): hofteapp(u,3,40,20,True)
def adduksjon(u): hofteapp(u,42,3,-8,False)
# ---------- tåhev i apparat
def tahevsitt(u):
    H=.13; HP=V3(0,0,H+AN.z+LS*1.0); kropp(6,HP,look=6); v=mix(-24,30,u); yk=-LL*.985
    if 'bk' not in BY:
        zs=setehoyde(); BY['bk']=1; pute(V3(0,.035,zs-.044),.34,.32,.07,UP,M3,.03); ben((0,.03,.05),(0,.03,zs-.06),.06,M2); boks(0,.14,.025,.44,.06,.045,M2); boks(0,(-.95+.17)/2,.045,.06,1.12,.05,M2); boks(0,-.95,.025,.40,.06,.045,M2); boks(0,yk-.155,H/2+.02,.46,.22,H-.04,M3,.014); boks(0,-.92,.27,.05,.05,.44,M2)
    for S,s in SI: tb=V3(s*.105,yk-.075,H); BY[S]=beinet(S,ankel(S,tb,s*5,v),(s*.0,-.5,1),s*5,v,0)
    k=BY['L']; V=netting(); yp=k.y+.075; m=(abs(V[:,1]-yp)<.065)&(abs(V[:,0])<.18)&(V[:,2]<k.z+.14); zp=V[m][:,2].max()+.050; Pv=V3(0,-.92,.47); a=V3(0,yp,zp)
    if 'arm' not in BY:
        n=(a-Pv).length; BY['n']=n; L=[boks(0,n,0,.36,.12,.070,M3,.026),ben((0,0,.0),(0,n*.55,.075),.045,M2),ben((0,n*.55,.075),(0,n,.055),.045,M2),syl((-.05,0,0),(.05,0,0),.036,M1,.004),ben((0,n-.02,.05),(0,n-.03,.17),.032,M2),syl((-.17,n-.03,.175),(.17,n-.03,.175),.0155,M3,.003),syl((-.17,n*.42,.06),(.17,n*.42,.06),.020,M1)]
        for s in(1,-1): L.append(syl((s*.060,n*.42,.06),(s*.102,n*.42,.06),.155,M2,.008))
        BY['arm']=samle(L)
    d=(a-Pv).normalized(); X=Matrix((V3(1,0,0),d,V3(1,0,0).cross(d))).transposed(); BY['arm'].matrix_world=Matrix.Translation(Pv)@X.to_4x4(); g=Pv+X@V3(0,BY['n']-.03,.175)
    for S,s in SI: tak(S,g+V3(s*.125,0,0),(1,0,0),V3(0,-.4,-1),(s*.7,.6,-.5))
    p.up()
def tahevpress(u):
    beinpress(0); P=RX(-135); v=mix(-26,34,u); r=(LL+LS)*.986; to=PLT-.165
    for S,s in SI:
        h=p.head('upperleg01.'+S); q=ankel(S,V3(0,0,0),s*5,v,P); x=s*.115-h.x+q.x*0; t=TR*(to)+q; w=t-SR*t.dot(SR); dn=math.sqrt(r*r-w.dot(TR)**2-x*x)-q.dot(SR)
        ank=V3(s*.115,HP.y,HP.z)+SR*dn+TR*to+V3(0,q.y,q.z); beinet(S,ank,TR+V3(s*.1,0,0),s*5,v,0,P)
    p.up(); PL=HP+SR*(dn+.003)+TR*PLT
    for q,l in BYGD['pl']: q.location=PL+l
