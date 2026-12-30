# Brystøvelsene. Leses av anim.py, som har musklene og vinkelen for hver av dem.
# DR: langs ryggen mot hodet, FR: ut av brystet. RL er hvor langt ryggen er lent bak fra loddrett (-90 er flat benk)
BY={}; V3=lambda x,y,z:Vector((x,y,z)); RX=lambda g:Matrix.Rotation(math.radians(g),3,'X')
def retn(RL): r=math.radians(RL); return V3(0,-math.sin(r),math.cos(r)),V3(0,-math.cos(r),-math.sin(r))
def pute(m,dx,dy,dz,z,mt,b=.012):
    """boks med midten i m, tykkelsen dz langs z (i yz-planet) og dy på tvers"""
    q=boks(0,0,0,dx,dy,dz,mt,b); z=Vector(z).normalized(); q.matrix_world=Matrix.Translation(m)@Matrix((V3(1,0,0),V3(0,z.z,-z.y),z)).transposed().to_4x4(); return q
def ben(a,b,t,mt): a,b=Vector(a),Vector(b); return pute((a+b)/2,t,t,(b-a).length,b-a,mt,.010)
def syl(a,b,r,mt,bev=0):
    q=ror(r,mt); strekk(q,a,b)
    if bev: q.scale=(1,1,1); q.data.transform(Matrix.Diagonal((1,1,(Vector(b)-Vector(a)).length,1))); w=q.modifiers.new('b','BEVEL'); w.width=bev; w.segments=3; w.limit_method='ANGLE'; q.modifiers.move(1,0)
    return q
def samle(L):
    e=bpy.data.objects.new('grp',None); sc.collection.objects.link(e); p.up()
    for q in L: q.parent=e
    return e
def sett(e,m,z,y=None):
    """flytter en samling: midten i m, z-aksen langs z"""
    z=Vector(z).normalized(); y=Vector(y) if y else (V3(0,0,1) if abs(z.z)<.9 else V3(0,1,0)); y=(y-z*y.dot(z)).normalized(); e.matrix_world=Matrix.Translation(m)@Matrix((y.cross(z),y,z)).transposed().to_4x4()
def manual(r=.066,l=.070):
    L=[syl((0,0,-.11),(0,0,.11),.0150,M1)]
    for s in(1,-1): L+=[syl((0,0,s*.073),(0,0,s*(.073+l)),r,M2,.009),syl((0,0,s*.067),(0,0,s*.075),.027,M1),syl((0,0,s*(.073+l)),(0,0,s*(.078+l)),r*.55,M3,.002)]
    return samle(L)
hofte=lambda:(p.head('upperleg01.L')+p.head('upperleg01.R'))/2
skuldre=lambda:(p.head('upperarm01.L')+p.head('upperarm01.R'))/2
def netting(): 
    p.up(); dg=bpy.context.evaluated_depsgraph_get(); e=o.evaluated_get(dg); me=e.to_mesh(); V=np.zeros(len(me.vertices)*3); me.vertices.foreach_get('co',V); e.to_mesh_clear(); return V.reshape(-1,3)
def kropp0(RL,HP,look=None,k=.98):
    nullstill(); p.rot('root',(1,0,0),RL*k); p.move(HP-hofte()); spine(p,RL,look=RL if look is None else look); p.move(HP-hofte())
def maal(RL,HP):
    """avstanden fra hofta til ryggflaten, lengden til skuldrene og brystflaten"""
    D,Fr=retn(RL); V=netting()-np.array(HP); al,ut=V@np.array(D),V@np.array(Fr); T=(skuldre()-HP).dot(D); x=abs(V[:,0])
    BY['rygg']=-ut[(x<.09)&(al>.10)&(al<T)].min(); BY['T']=T; BY['bryst']=lambda a,b=.06:ut[(x<b)&(abs(al-a*T)<.018)].max(); BY['sete']=V[(x<.15)&(abs(V[:,1])<.10)][:,2].min()
LA=p.L('upperarm01.L','upperarm02.L')+p.L('lowerarm01.L','lowerarm02.L'); LO1=p.L('upperarm01.L','upperarm02.L'); LU=LA-LO1; LL=p.L('upperleg01.L','upperleg02.L'); LS=p.L('lowerleg01.L','lowerleg02.L')
def albue(S,w,pole,t=None,k=.05):
    """retningen til albuen. t: underarmen skal helst peke den veien"""
    if t is None: return Vector(pole)
    a=p.head('upperarm01.'+S); t=Vector(t).normalized(); u=(w-a).normalized(); q=Vector(pole); q=(q-u*q.dot(u)).normalized(); b=None
    for i in range(-60,61):
        r=Matrix.Rotation(math.radians(i*2),3,u)@q; e=p.ik(a,None,None,w,r,LO1,LU); f=w-e; c=(f-t*f.dot(t)).length-k*r.dot(q)
        if b is None or c<b[0]: b=(c,r)
    return b[1]
def tak(S,G,ax,pm,pole,t=None,vri=0,curl=1,hd=None,n=4):
    """hånda rundt et håndtak med midten i G og retning ax. pm: veien håndflaten peker. vri: håndleddet bøyd bakover, i grader"""
    ax=Vector(ax).normalized(); pm=Vector(pm); pm=(pm-ax*pm.dot(ax)).normalized(); h=Vector(hd).normalized() if hd else None; w=G-pm*.022; a=p.head('upperarm01.'+S)
    for _ in range(n):
        q=albue(S,w,pole,t); e=p.ik(a,None,None,w,q,LO1,LU); f=w-e
        if hd is None: h=(f-ax*f.dot(ax)).normalized()
        P=ax.cross(h); P=P if P.dot(pm)>0 else -P
        if hd is None and vri: c=math.radians(vri); h,P=(h*math.cos(c)-P*math.sin(c)),(P*math.cos(c)+h*math.sin(c))
        w=G-h*.078-P*.022
    p.arm(S,w,q,hand=h,palm=P,curl=curl); tommel(S,h,P); return h,P
SI=(('L',1),('R',-1))
def tommel(S,h,P,d=((.60,.20,.75),(.85,-.10,.45),(.70,-.45,-.45))):
    """tommelen rundt håndtaket. d: retning for hvert ledd langs hånda, mot tommelsiden og ut av håndflaten"""
    p.up(); h=Vector(h).normalized(); P=Vector(P).normalized(); A=p.pb['finger2-1.'+S].head-p.pb['finger5-1.'+S].head; A=(A-h*A.dot(h)-P*A.dot(P)).normalized()
    for j,(a,b,c) in enumerate(d): p.aim(f'finger1-{j+1}.{S}',h*a+A*b+P*c)
# ---------- flat benk
if OV in('benkmanual','flyes','pullover'):
    boks(0,.10,BZ-.035,.29,1.22,.07,M3,.03)
    for y in(-.36,.56): boks(0,y,.20,.05,.05,.36,M2); boks(0,y,.02,.44,.06,.04,M2)
    DB=[manual()] if OV=='pullover' else [manual(),manual()]
def flatt(ys=.30):
    nullstill(); p.rot('root',(1,0,0),-90); spine(p,-90,look=-90); p.move(V3(0,ys,.56)-skuldre())
    if 'lo' not in BY: BY['lo']=BZ-flate(lambda c:abs(c.x)<.10 and ys-.40<c.y<ys+.04,min)-.004
    p.move((0,0,BY['lo'])); h=hofte()
    if 'topp' not in BY: BY['topp']=flate(lambda c:abs(c.x)<.06 and abs(c.y-.20)<.03,max)
    for S,s in SI: p.leg(S,V3(s*.25,h.y-.36,AN.z),(s*.25,-1,1.2),(s*.35,-1,0))
    return skuldre()
def manualpress(u,sh,bunn,topp,Rb,mm=22):
    """u 0: strake armer, 1: nede"""
    for i,(S,s) in enumerate(SI):
        G=V3(s*mix(topp.x,bunn.x,u**.85),mix(topp.y,bunn.y,u),mix(topp.z,bunn.z,u)); a=math.radians(mm); pm=V3(-s*math.sin(a),-math.cos(a),0); ax=V3(-s*math.cos(a),math.sin(a),0)
        tak(S,G,ax,pm,Rb@V3(s*.85,-.6,-1),t=(0,0,1),vri=6); sett(DB[i],G,ax)
def toppunkt(sh,x,k=.985):
    return sh.z+math.sqrt((LA*k+.076)**2-(x-abs(p.head('upperarm01.L').x))**2)
def benkmanual(u):
    sh=flatt(); manualpress(u,sh,V3(.385,sh.y-.10,BY['topp']-.005),V3(.175,sh.y-.015,toppunkt(sh,.175)),RX(0)); p.up()
def flyes(u):
    sh=flatt(); L=math.sqrt(LO1**2+LU**2+2*LO1*LU*math.cos(math.radians(27))); th=math.radians(mix(-6.4,79,u)); fot=mix(.03,.10,u)
    for i,(S,s) in enumerate(SI):
        a=p.head('upperarm01.'+S); d=V3(s*math.sin(th),-fot,math.cos(th)).normalized(); ut=V3(s*math.cos(th),-.25,-math.sin(th)); w=a+d*L; e=p.ik(a,None,None,w,ut,LO1,LU); f=(w-e).normalized(); pm=V3(0,1,0).cross(f); pm=pm if pm.dot(ut)<0 else -pm
        G=w+f*.078+pm*.022; ax=(V3(0,1,0)-f*f.y).normalized(); tak(S,G,ax,pm,ut); sett(DB[i],G,ax)
    p.up()
def pullover(u):
    sh=flatt(.385); th=math.radians(mix(-8,97,u)); dr=lambda t:V3(0,math.sin(t),math.cos(t)); rh=LA*.950; f0=math.radians(mix(-11,9,u)); ax=dr(f0); q=dr(f0+math.pi/2); H=sh+dr(th)*rh+q*.040+ax*.021; fr=dr(th-math.pi/2)
    for S,s in SI:
        hd=(ax*.16+V3(-s*.42,0,0)+q*.80).normalized(); pm=(ax-hd*ax.dot(hd)).normalized(); w=H+V3(s*.088,0,0)-q*.040-ax*(.030 if s>0 else .012); p.arm(S,w,V3(s*.9,0,0)+fr*.8,hand=hd,palm=pm,curl=.05)
        c=V3(-s*.75,0,0)-ax*.12-q*.35; p.up(); [p.aim(f'finger1-{j}.{S}',c+q*(.35*(j-1))) for j in(1,2,3)]
    sett(DB[0],H-ax*.046,ax); p.up()
# ---------- skråbenk
def skraabenk(RL,HP):
    D,Fr=retn(RL); r=BY['rygg']-.006; pute(HP+D*.42-Fr*(r+.035),.29,.86,.07,Fr,M3,.03)
    zs=HP.z+BY['sete']+.004; pute(V3(0,HP.y-.075,zs-.036),.30,.29,.065,V3(0,.06,1),M3,.030)
    yb=.62; yf=-.42; boks(0,(yb+yf)/2,.055,.055,yb-yf,.05,M2); boks(0,yb,.025,.50,.06,.045,M2); boks(0,yf,.025,.40,.06,.045,M2)
    ben((0,HP.y-.03,.06),(0,HP.y-.03,zs-.06),.055,M2); q=HP+D*.52-Fr*(r+.085); ben((0,q.y+.04,.06),q,.05,M2); ben(HP+D*.08-Fr*(r+.085),HP+D*.70-Fr*(r+.085),.045,M2)
def skraakropp(RL=-60):
    HP=V3(0,0,AN.z+LS*1.0); kropp0(RL,HP,look=RL+6)
    for S,s in SI: p.leg(S,V3(s*.235,-LL*.93,AN.z),(s*.28,-1,.8),(s*.32,-1,0))
    if 'T' not in BY: maal(RL,HP); skraabenk(RL,HP)
    return HP,skuldre()
def skrastang(u):
    RL=-60; HP,sh=skraakropp(RL); stangpress(u,RL,HP,sh,.86)
def stangpress(u,RL,HP,sh,hvor,G=.36,mott=.02):
    D,Fr=retn(RL); hd=V3(0,.10,1).normalized(); pm=V3(0,-1,.10).normalized(); off=hd*.078+pm*.022; k=HP+D*hvor*BY['T']+Fr*(BY['bryst'](hvor)+.019)
    zt=sh.z+math.sqrt((LA*.985)**2-(G-abs(p.head('upperarm01.L').x))**2)+off.z; b=V3(0,mix(sh.y-mott,k.y,u),mix(zt,k.z,u))
    for S,s in SI: w=b+V3(s*G,0,0)-off; p.arm(S,w,albue(S,w,RX(RL+90)@V3(s*.75,-.55,-1),(0,0,1)),hand=hd,palm=pm,curl=1); tommel(S,hd,pm)
    p.up(); flytt(b)
if OV=='skra': DB=[manual(),manual()]
def skra(u):
    RL=-60; HP,sh=skraakropp(RL); D,Fr=retn(RL); b=HP+D*.90*BY['T']+Fr*(BY['bryst'](.86)-.02)
    manualpress(1-u,sh,V3(.375,b.y,b.z),V3(.175,sh.y-.02,toppunkt(sh,.175)),RX(RL+90)); p.up()
def decline(u):
    RL=-106; HP=V3(0,-.12,.68); kropp0(RL,HP); D,Fr=retn(RL); a=math.radians(27); lt=V3(0,-math.cos(a),math.sin(a)); a=math.radians(68); ls=V3(0,-math.cos(a),-math.sin(a))
    for S,s in SI:
        ank=HP+lt*LL+ls*LS*.995+V3(s*.125,0,0); p.leg(S,ank,(s*.12,-.3,1),(s*.12,-1,0)); rf=p.pb['foot.'+S].bone; rd=(rf.tail_local-rf.head_local).normalized(); p.aim('foot.'+S,RX(8)@rd,side=RX(8)@V3(0,0,1),restside=(0,0,1))
    if 'T' not in BY:
        maal(RL,HP); r=BY['rygg']-.006; pute(HP+D*.34-Fr*(r+.035),.29,1.00,.07,Fr,M3,.03)
        kn=HP+lt*LL; fs=V3(0,ls.z,-ls.y); fs=fs if fs.y<0 else -fs; R1=kn-lt*.124+ls*.134; an=HP+lt*LL+ls*LS*.86; R2=an+fs*.098
        for m in(R1,R2):
            for s in(1,-1): syl(m+V3(s*.045,0,0),m+V3(s*.225,0,0),.052,M3,.014)
            syl(m-V3(.24,0,0),m+V3(.24,0,0),.014,M1)
        ben(R1,R2,.034,M2); b0=HP-D*.10-Fr*(r+.085); ben(b0,R1,.05,M2); ben(b0,HP+D*.74-Fr*(r+.085),.05,M2)
        q=HP+D*.66-Fr*(r+.10); g=HP-D*.02-Fr*(r+.10); ben((0,g.y-.03,.04),g,.055,M2); ben((0,q.y,.04),q,.055,M2); boks(0,(g.y-.03+q.y)/2,.05,.05,abs(q.y-g.y)+.03,.045,M2); boks(0,g.y-.03,.025,.52,.06,.045,M2); boks(0,q.y,.025,.44,.06,.045,M2)
    stangpress(u,RL,HP,skuldre(),.70)
# ---------- apparater man sitter i
def sitt(RL,look=0,fy=1.02,hz=1.02,dyp=0,vipp=.03):
    HP=V3(0,0,AN.z+LS*hz); kropp0(RL,HP,look)
    for S,s in SI: p.leg(S,V3(s*.20,-LL*fy,AN.z),(s*.22,-1,.5),(s*.28,-1,0))
    if 'T' not in BY:
        maal(RL,HP); D,Fr=retn(RL); r=BY['rygg']-.006; zs=HP.z+BY['sete']+.004
        pute(HP+D*.375-Fr*(r+.035),.30,.62,.07,Fr,M3,.03); pute(V3(0,-.085-dyp/2,zs-.036),.34,.33+dyp,.068,V3(0,vipp,1),M3,.03)
        t=BY['ty']=max((HP-Fr*(r+.10)).y,(HP+D*.62-Fr*(r+.10)).y)+.17
        ben((0,-.06,.05),(0,-.06,zs-.06),.06,M2); boks(0,(t-.36)/2,.045,.06,t+.36,.05,M2); boks(0,-.36,.025,.42,.06,.045,M2)
        for a in(.20,.56): q=HP+D*a-Fr*(r+.07); ben(q,(0,t,q.z),.045,M2)
    return HP,skuldre()
def taarn(h,b=.24):
    """vektmagasin bak ryggen. Gir den delen som løftes"""
    t=BY['ty']+.06; boks(0,t,.025,2*b+.12,.34,.05,M2)
    for s in(1,-1): boks(s*b,t,h/2-.006,.055,.075,h-.012,M2); syl((s*.10,t,.05),(s*.10,t,h-.04),.009,M1)
    boks(0,t,h-.025,2*b+.065,.085,.05,M2); boks(0,t-.035,h*.5,.045,.03,h-.1,M2)
    for i in range(6): boks(0,t+.02,.075+i*.036,.34,.13,.032,M3,.005)
    L=[boks(0,t+.02,.075+i*.036,.34,.13,.032,M3,.005) for i in range(6,11)]; k=syl((0,t+.02,.46),(0,t+.02,h-.05),.006,M1); BY['vz']=[q.location.z for q in L]; BY['vekt']=L; BY['kab']=(k,t+.02,h-.05); return t
def loft(x):
    for q,z in zip(BY['vekt'],BY['vz']): q.location.z=z+x
    k,y,h=BY['kab']; strekk(k,(0,y,.45+x),(0,y,h))
def brystpress(u):
    HP,sh=sitt(-6); GX=.325; zg=HP.z+.83*BY['T']; Pv=V3(0,-.19,.20)
    y0=-BY['bryst'](.83)-.035; r=math.hypot(zg-Pv.z,y0-Pv.y); f0=math.atan2(-(y0-Pv.y),zg-Pv.z)
    if 'f1' not in BY:
        f=f0; ax=abs(p.head('upperarm01.L').x)
        while True:
            g=V3(GX,Pv.y-r*math.sin(f),Pv.z+r*math.cos(f)); 
            if (g-V3(ax,sh.y,sh.z)).length>LA*.965+.074: break
            f+=.004
        BY['f1']=f
        t=taarn(1.56); boks(0,Pv.y,Pv.z,.76,.06,.06,M2)
        for s in(1,-1): boks(s*.36,Pv.y,.10,.05,.055,.20,M2); ben((s*.36,Pv.y,.03),(s*.27,t,.03),.05,M2); syl((s*.36,Pv.y,Pv.z),(s*.47,Pv.y,Pv.z),.034,M1,.004)
        L=[]
        for s in(1,-1): L+=[ben((s*.438,0,-.03),(s*.438,0,r+.03),.046,M2),syl((s*(GX-.075),0,r),(s*.445,0,r),.0165,M3,.004),syl((s*(GX-.080),0,r),(s*(GX-.074),0,r),.0185,M1)]
        BY['arm']=samle(L)
    f=mix(f0,BY['f1'],u); G=Pv+V3(0,-math.sin(f)*r,math.cos(f)*r); BY['arm'].matrix_world=Matrix.Translation(Pv)@Matrix.Rotation(f,4,'X'); loft(.26*u)
    for S,s in SI: tak(S,G+V3(s*GX,0,0),(1,0,0),(0,-.1,-1),(s*.9,.5,-.55),t=(0,-1,0),vri=8)
    p.up()
def skramaskin(u):
    RL=-25; HP,sh=sitt(RL,look=-14); D,Fr=retn(RL); GX=.325; el=math.radians(51); t=V3(0,-math.cos(el),math.sin(el)); n=V3(0,math.sin(el),math.cos(el)); st=HP+D*.93*BY['T']+Fr*(BY['bryst'](.88)+.020)
    r=.86; ha=math.radians(14); Pv=st+(n*math.cos(ha)+t*math.sin(ha))*r; v0=st-Pv; ax=abs(p.head('upperarm01.L').x); g=lambda f:Pv+Matrix.Rotation(f,3,'X')@v0
    if 'f1' not in BY:
        f=0
        while (g(-f)+V3(GX,0,0)-V3(ax,sh.y,sh.z)).length<LA*.965+.074: f+=.004
        BY['f1']=-f if g(-.1).z>g(.1).z else f
        BY['ty']=max(BY['ty'],Pv.y-.06); T=taarn(Pv.z+.03,.27); boks(0,Pv.y,Pv.z,.76,.06,.06,M2); L=[]
        for s in(1,-1):
            syl((s*.36,Pv.y,Pv.z),(s*.47,Pv.y,Pv.z),.036,M1,.004)
            a=V3(s*.438,0,0); L+=[ben(a-v0.normalized()*.05,a+v0*1.03,.046,M2),syl(v0+V3(s*(GX-.075),0,0),v0+V3(s*.445,0,0),.0165,M3,.004),syl(v0+V3(s*(GX-.080),0,0),v0+V3(s*(GX-.074),0,0),.0185,M1)]
        BY['arm']=samle(L)
    f=BY['f1']*u; G=g(f); BY['arm'].matrix_world=Matrix.Translation(Pv)@Matrix.Rotation(f,4,'X'); loft(.26*u)
    for S,s in SI: tak(S,G+V3(s*GX,0,0),(1,0,0),-n,D*-.7+V3(s*.9,.4,0),t=t,vri=8)
    p.up()
def pecdeck(u):
    HP,sh=sitt(-5); L=math.sqrt(LO1**2+LU**2+2*LO1*LU*math.cos(math.radians(26)))+.072; ax=abs(p.head('upperarm01.L').x); zg=sh.z-.075; R=math.sqrt(L*L-.075**2); th=math.radians(mix(97,-math.degrees(math.asin((ax-.042)/R)),u)); ZB=HP.z+.98
    if 'arm' not in BY:
        t=taarn(ZB+.09); BY['arm']=[]
        for s in(1,-1):
            boks(s*ax,(t+sh.y)/2-.03,ZB+.045,.05,t-sh.y+.10,.05,M2); syl((s*ax,sh.y,ZB-.045),(s*ax,sh.y,ZB+.075),.032,M1,.004)
            BY['arm'].append(samle([ben((0,0,0),(0,-R,0),.044,M2),syl((0,-R,.02),(0,-R,zg-ZB-.10),.0125,M1,.003),syl((0,-R,zg-ZB-.075),(0,-R,zg-ZB+.075),.0170,M3,.004)]))
        boks(0,sh.y+.10,ZB+.045,2*ax,.05,.05,M2)
    loft(.24*u)
    for i,(S,s) in enumerate(SI):
        e=BY['arm'][i]; e.matrix_world=Matrix.Translation((s*ax,sh.y,ZB))@Matrix.Rotation(s*th,4,'Z'); d=V3(s*math.sin(th),-math.cos(th),0); inn=V3(-s*math.cos(th),-math.sin(th),0)
        tak(S,V3(s*ax,sh.y,zg)+d*R,(0,0,1),inn,-inn+V3(0,0,-.55))
    p.up()
# ---------- kabel
if OV in('kabelflyes','kabelflyesned'):
    TX,TY=.96,.42; TZ=1.90 if OV=='kabelflyes' else .24; KB=[]
    for s in(1,-1):
        boks(s*(TX+.10),TY,1.01,.09,.11,2.02,M3,.015); boks(s*(TX+.09),TY,.03,.28,.42,.06,M2,.02); boks(s*(TX+.04),TY,TZ,.09,.13,.13,M2,.02); syl((s*(TX-.02),TY-.012,TZ),(s*(TX-.02),TY+.012,TZ),.045,M1)
        KB.append([ror(.0050,M1),ror(.0145,M3),ror(.0045,M1),ror(.0045,M1)])
def kabel(u,aapen,lukket,bøy,lean,pole0,pole1,pm0,pm1,hx=.032):
    nullstill(); p.rot('root',(1,0,0),lean*.9); h=V3(0,-.02,AN.z+(LL+LS)*.945); p.move(h-hofte()); spine(p,lean,look=2); p.move(h-hofte())
    for S,s in SI: fr=S=='R'; p.leg(S,V3(s*.125,h.y+(-.27 if fr else .24),AN.z+.005),(s*.15,-1,.1),(s*.18,-1,0))
    L=math.sqrt(LO1**2+LU**2+2*LO1*LU*math.cos(math.radians(bøy)))+.076; A,B=Vector(aapen).normalized(),Vector(lukket)
    for i,(S,s) in enumerate(SI):
        a=p.head('upperarm01.'+S); m=V3(s,1,1); b=V3(s*hx,0,0)-V3(a.x,0,0); b=V3(b.x,B.y,B.z); r=math.sqrt(max(L*L-b.x**2,.01)); q=V3(0,b.y,b.z).normalized()*r; b=V3(b.x,q.y,q.z).normalized(); a0=V3(s*A.x,A.y,A.z); d=a0.slerp(b,u); G=a+d*L
        pl=(V3(s*pole0[0],*pole0[1:])).lerp(V3(s*pole1[0],*pole1[1:]),u); pm=(V3(s*pm0[0],*pm0[1:])).lerp(V3(s*pm1[0],*pm1[1:]),u).normalized(); pm=(pm-d*pm.dot(d)).normalized(); ax=pm.cross(d).normalized(); tak(S,G,ax,pm,pl)
        P=V3(s*(TX-.02),TY,TZ); v=(P-G).normalized(); v2=(v-ax*v.dot(ax)*.25).normalized(); k,g,b1,b2=KB[i]; x=G+v*.125; strekk(g,G-ax*.060,G+ax*.060); strekk(b1,G-ax*.056,x); strekk(b2,G+ax*.056,x); strekk(k,x,P)
    p.up()
def kabelflyes(u): kabel(u,(.96,.10,.02),(0,-1,-.13),24,9,(.2,.75,-.65),(.55,.0,-1),(0,-1,-.12),(-1,0,0))
def kabelflyesned(u): kabel(u,(.62,.10,-.78),(0,-1,.42),22,5,(.65,.55,.1),(.75,.0,-.75),(-.1,-1,.1),(-.12,.45,.9),.072)
# ---------- armhevinger
def planke(b,hand,HX,toe,pole,hdx=0,vri=0,albt=None):
    """b: hvor bratt kroppen står, i grader. hand: hvor hendene står fra hofta, tåa står fast"""
    r=math.radians(b); D=V3(0,-math.cos(r),math.sin(r)); az=BY.get('az',.135); ank=V3(0,.80,az); LB=(LL+LS)*.996; HP=ank+D*LB; kropp0(90-b,HP,look=90-b-9,k=1.0)
    for S,s in SI:
        p.leg(S,ank+V3(s*.085,0,0),(0,-.2,-1),(s*.03,-.1,-1)); rf=p.pb['foot.'+S].bone; rd=(rf.tail_local-rf.head_local).normalized(); Q=RX(74); p.aim('foot.'+S,Q@rd,side=Q@V3(0,0,1),restside=(0,0,1))
        for f in range(1,6): t=p.pb[f'toe{f}-1.{S}'].bone; q=RX(12)@(t.tail_local-t.head_local).normalized(); p.aim(f'toe{f}-1.{S}',q,side=(0,0,1),restside=(0,0,1))
    return HP,D
def armheving(u,HX,hy,hd,pole,bunn,uttak=.985):
    if 'az' not in BY:
        BY['az']=.135; planke(10,0,0,0,0); z=flate(lambda c:c.y>.62,min); BY['az']=.135-z+.001
        # hendene: finn hvor høyt håndleddet er når håndflaten ligger på gulvet
        planke(12,0,0,0,0); s0=skuldre(); BY['wz']=.05
        w=V3(HX,s0.y+hy,.05); p.arm('L',w,pole,hand=hd,palm=(0,0,-1),curl=0); flat('L',1,hd); V=netting(); hv=vekt_i_mesh(('wrist','finger','metacarpal')); BY['wz']=.05-V[hv][:,2].min()+.001
        # nederst: brystet rett over gulvet eller hendene
        for b in np.arange(16,1,-.25):
            planke(b,0,0,0,0); z=flate(lambda c:c.y<skuldre_y()+.30 and abs(c.x)<.16 and c.y>skuldre_y()-.02,min)
            if z<bunn: break
        BY['b1']=b; planke(b,0,0,0,0); BY['hy']=skuldre().y+hy
        for b in np.arange(b,45,.1):
            r=math.radians(b)
            sh=V3(0,.80,BY['az'])+V3(0,-math.cos(r),math.sin(r))*((LL+LS)*.996)+BYSH(b)
            if (sh+V3(abs(p.head('upperarm01.L').x),0,0)-V3(HX,BY['hy'],BY['wz'])).length>LA*uttak: break
        BY['b0']=b
    planke(mix(BY['b0'],BY['b1'],u),0,0,0,0)
    for S,s in SI: p.arm(S,V3(s*HX,BY['hy'],BY['wz']),(s*pole[0],pole[1],pole[2]),hand=(s*hd[0],hd[1],hd[2]),palm=(0,0,-1),curl=0); flat(S,s,hd)
    p.up()
skuldre_y=lambda:BYS()
def BYS(): return (p.pb['upperarm01.L'].head.y+p.pb['upperarm01.R'].head.y)/2
def BYSH(b):
    if 'shl' not in BY: planke(10,0,0,0,0); v=skuldre()-hofte(); BY['shl']=Matrix.Rotation(math.radians(10),3,'X')@v
    return Matrix.Rotation(math.radians(-b),3,'X')@BY['shl']
def vekt_i_mesh(navn,gr=.5):
    dg=bpy.context.evaluated_depsgraph_get(); e=o.evaluated_get(dg); me=e.to_mesh(); ids={g.index for g in o.vertex_groups if g.name.startswith(navn)}; r=np.array([sum(g.weight for g in v.groups if g.group in ids)>gr for v in me.vertices]); e.to_mesh_clear(); return r
def flat(S,s,hd):
    """tommelen ut til siden, i samme høyde som håndflaten"""
    h=V3(s*hd[0],hd[1],0).normalized(); A=V3(-s,0,0); A=(A-h*A.dot(h)).normalized(); p.up(); [p.aim(f'finger1-{j}.{S}',h*(.55+.12*j)+A*.75+V3(0,0,-.10)) for j in(1,2,3)]
def pushup(u): armheving(u,.265,.115,V3(-.06,-1,-.05),(.75,.75,.35),.045)
def diamant(u): armheving(u,.126,.190,V3(-.52,-1,-.06),(.95,.9,.1),.078)
if OV in('pushup','diamant'):   # brystet vender ned, så det trenger litt lys lavt foran
    l=bpy.data.lights.new('lav','AREA'); l.energy=16; l.size=1.4; k=bpy.data.objects.new('lav',l); sc.collection.objects.link(k); k.location=(-1.3,-2.3,.35); k.rotation_euler=(V3(0,-.45,.35)-k.location).to_track_quat('-Z','Y').to_euler()
# ---------- dips
def dips(u):
    BH,BX=1.02,.265; lean=mix(14,33,u); sh=V3(0,mix(-.055,-.235,u),mix(BH+LA*.985+.055,BH+.055+LU*.985+.012,u)); nullstill(); p.rot('root',(1,0,0),lean*.9); spine(p,lean,look=mix(4,16,u)); p.move(sh-skuldre()); h=hofte()
    a=math.radians(mix(6,14,u)); kn=V3(0,-math.sin(a),-math.cos(a))
    for S,s in SI:
        k=h+V3(s*.075,0,0)+kn*LL; b=math.radians(mix(70,62,u)); ank=k+V3(-s*.02,math.sin(b),-math.cos(b))*LS*.99; p.leg(S,ank,(s*.08,-1,-.1),(0,-.4,-1)); rf=p.pb['foot.'+S].bone; rd=(rf.tail_local-rf.head_local).normalized(); Q=RX(100); p.aim('foot.'+S,Q@rd,side=Q@V3(0,0,1),restside=(0,0,1))
        hd=V3(s*.72,0,-.69); pm=V3(-s*.69,0,-.72); G=V3(s*BX,0,BH); w=G-hd.normalized()*.070-pm.normalized()*.030; p.arm(S,w,albue(S,w,(s*.45,1,.1),(0,0,-1)),hand=hd,palm=pm,curl=1); tommel(S,hd,pm)
    if 'st' not in BY:
        BY['st']=1
        for s in(1,-1):
            syl((s*BX,-.36,BH),(s*BX,.36,BH),.0175,M1,.004)
            for y in(-.34,.34): boks(s*(BX+.0),y,BH/2,.045,.045,BH+.02,M2)
            boks(s*BX,0,.025,.06,.98,.045,M2)
        boks(0,.46,.025,2*BX+.10,.06,.045,M2)
    p.up()
# ---------- kontroll: KONTROLL=1 skriver hva som går gjennom hva
def kontroll(i):
    from mathutils.bvhtree import BVHTree
    dg=bpy.context.evaluated_depsgraph_get(); e=o.evaluated_get(dg); me=e.to_mesh(); V=[v.co.copy() for v in me.vertices]; nm=[g.name for g in o.vertex_groups]
    def del_(v):
        n=nm[max(v.groups,key=lambda g:g.weight).group] if v.groups else '?'
        return next((k for a,k in(('finger','hånd'),('wrist','hånd'),('metac','hånd'),('lowerarm','underarm'),('upperarm','overarm'),('shoulder','skulder'),('clav','skulder'),('head','hode'),('neck','hode'),('upperleg','lår'),('lowerleg','legg'),('foot','fot'),('toe','fot'),('spine','rygg/bryst'),('breast','rygg/bryst'),('root','hofte'),('pelvis','hofte')) if n.startswith(a)),n)
    K=[del_(v) for v in me.vertices]; ut=[]; z={}
    for v,k in zip(V,K): z[k]=min(z.get(k,9),v.z)
    ut+=[f'gulv: {k} {z[k]*100:.1f} cm' for k in z if z[k]<-.004]
    kb=BVHTree.FromPolygons(V,[tuple(q.vertices) for q in me.polygons]); fk=[K[q.vertices[0]] for q in me.polygons]
    for q in bpy.data.objects:
        if q.type!='MESH' or q in(o,) or q.is_shadow_catcher: continue
        qe=q.evaluated_get(dg); qm=qe.to_mesh(); W=q.matrix_world; bv=BVHTree.FromPolygons([W@v.co for v in qm.vertices],[tuple(f.vertices) for f in qm.polygons]); bb=[W@Vector(c) for c in q.bound_box]; lo=[min(b[a] for b in bb)-.01 for a in range(3)]; hi=[max(b[a] for b in bb)+.01 for a in range(3)]; d={}
        for v,k in zip(V,K):
            if all(lo[a]<v[a]<hi[a] for a in range(3)):
                c,n,_,_=bv.find_nearest(v)
                if c and (v-c).dot(n)<0: d[k]=max(d.get(k,0),(v-c).length)
        for f in qm.edges:
            a,b=W@qm.vertices[f.vertices[0]].co,W@qm.vertices[f.vertices[1]].co
            for t in np.linspace(0,1,max(2,int((b-a).length/.02))):
                x=a.lerp(b,t); c,n,j,l=kb.find_nearest(x,.12)
                if c and (x-c).dot(n)<0 and kb.ray_cast(x,V3(.01,.02,1).normalized())[1] and kb.ray_cast(x,V3(.01,.02,1).normalized())[1].dot(V3(0,0,1))>0: d[fk[j]]=max(d.get(fk[j],0),l)
        qe.to_mesh_clear(); c=q.matrix_world.translation
        ut+=[f'{k} i utstyr ({c.x:.2f},{c.y:.2f},{c.z:.2f}) {m*100:.1f} cm' for k,m in d.items() if m>(.022 if k=='hånd' else .008)]
    arm={'hånd','underarm'}
    # utstyr mot utstyr, og hopp fra bilde til bilde
    los={x for e in [*globals().get('DB',[]),*([BY['arm']] if isinstance(BY.get('arm'),bpy.types.Object) else BY.get('arm',[]))] for x in e.children}|set(globals().get('ST',[])); tre={}
    for q in bpy.data.objects:
        if q.type=='MESH' and q!=o and not q.is_shadow_catcher: qe=q.evaluated_get(dg); qm=qe.to_mesh(); tre[q]=BVHTree.FromPolygons([q.matrix_world@v.co for v in qm.vertices],[tuple(f.vertices) for f in qm.polygons]); qe.to_mesh_clear()
    for a in los:
        for b in tre:
            if a!=b and a.parent!=b.parent or (a in los and b not in los): 
                if tre[a].overlap(tre[b]): ut.append('utstyr i utstyr '+str([tuple(round(x,2) for x in y.matrix_world.translation) for y in(a,b)]))
    nå={b:p.pb[b].head.copy() for b in('lowerarm01.L','lowerarm01.R','wrist.L','upperarm01.L','lowerleg01.L','foot.L','head')}
    if BY.get('før') and BY['før'][0]==i-1: ut+=[f'hopp {b} {(nå[b]-BY["før"][1][b]).length*100:.1f} cm' for b in nå if (nå[b]-BY['før'][1][b]).length>.055]
    BY['før']=(i,nå); I=[j for j,q in enumerate(me.polygons) if all(K[x] not in arm|{'overarm','skulder'} for x in q.vertices)]; tb=BVHTree.FromPolygons(V,[tuple(me.polygons[j].vertices) for j in I]); d={}
    for v,k in zip(V,K):
        if k in arm:
            c,n,_,l=tb.find_nearest(v,.06)
            if c and (v-c).dot(n)<-.3*l and l<.05: d[k]=max(d.get(k,0),l)
    ut+=[f'{k} i kroppen {m*100:.1f} cm' for k,m in d.items() if m>.008]; vk=[]
    side=lambda v:nm[max(v.groups,key=lambda g:g.weight).group][-1] if v.groups else ''
    x=[min([v.x*s for v,q,k in zip(V,me.vertices,K) if k in arm and side(q)==S]) for S,s in SI]; ut+=[f'hendene krysser midten {x[0]*100:.1f}'] if x[0]<-.002 else []
    for S in'LR':
        a=[p.pb[b+S] for b in('upperarm01.','lowerarm01.','wrist.')]; f=a[2].head-a[1].head; g=a[1].head-a[0].head; h=p.pb['finger3-1.'+S].head-a[2].head; vk.append(f'{S}: albue {math.degrees(g.angle(f)):.0f}, håndledd {math.degrees(f.angle(h)):.0f}')
    ut.append(' | '.join(vk)); e.to_mesh_clear(); [print(f'K {OV} {i:02d}',x) for x in ut]
