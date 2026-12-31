# Skulderøvelsene. Leses av anim.py etter bein.py, og bruker hjelpefunksjonene i bryst.py, rygg.py og bein.py.
# Øvelsen skulder heter skulderpress her, siden skulder() er hjelpefunksjonen i rygg.py. NAVN i anim.py kobler dem sammen.
def mot(a,b,u): return Vector(a).lerp(Vector(b),u)
def bue(u): return math.sin(math.pi*u)
FING={2:((22,24),(-15,17),(-23,14)),3:((18,30),(-17,23),(-26,3)),4:((14,25),(-7,25),(-22,5)),5:((17,7),(7,12),(-4,20))}   # retningen til hvert fingerledd: langs hånda og ut av håndflaten
def grip(S,*a,**k):
    """som tak, men fingrene legges utenpå håndtaket. Med tak går lillefingeren tvers gjennom og stikker ut på andre siden"""
    h,P=tak(S,*a,**k)
    for f,L in FING.items():
        for j,(x,y) in enumerate(L): p.aim(f'finger{f}-{j+1}.{S}',h*x+P*y)
    return h,P
def staa(lean=1,look=0,fx=.105,yaw=9,fy=(0,0),k=.990,y=.012):
    """står rett. fy: hvor langt bak hver fot står"""
    h=V3(0,AN.y+y+sum(fy)/2,0); h.z=min(strakhoyde(h.y-f,max(0,fx-.10),k) for f in fy); kropp(lean,h,look=look)
    for i,(S,s) in enumerate(SI): beinet(S,V3(s*fx,AN.y+fy[i],AN.z),(s*.12,-1,0),s*yaw)
    return hofte(),skuldre()
def loftet(opp,bak=(0,0),RL=0,S_=SI):
    for S,s in S_: skulder(S,s,opp,bak[0],RL)
    return skuldre()
if OV in('skulder','arnold','sidehev','fronthev','omvendtmanual'): DB=[manual(),manual()]
if OV in('militar','opptrekk'):   # små skiver, så skuldrene synes
    ST=stang(V3(0,0,0),(M1,M2),r=.165); S0=[Vector(q.location) for q in ST]
    def flytt(b):
        for q,l in zip(ST,S0): q.location=l+V3(0,b.y,b.z)
# ---------- press
def pressbenk(RL,look=-3):
    HP=V3(0,0,AN.z+LS*1.0); kropp0(RL,HP,look=look)
    for S,s in SI: beinet(S,V3(s*.225,-LL*.93,AN.z),(s*.26,-1,.8),s*17)
    if 'T' not in BY:
        maal(RL,HP); D,Fr=retn(RL); r=BY['rygg']-.006; pute(HP+D*.345-Fr*(r+.035),.29,.66,.07,Fr,M3,.03); zs=HP.z+BY['sete']+.004; pute(V3(0,-.075,zs-.036),.32,.30,.066,V3(0,.05,1),M3,.030)
        yb=.44; yf=-.38; boks(0,(yb+yf)/2,.055,.055,yb-yf,.05,M2); boks(0,yb,.025,.50,.06,.045,M2); boks(0,yf,.025,.36,.06,.045,M2)
        ben((0,-.03,.06),(0,-.03,zs-.06),.055,M2); a=HP+D*.06-Fr*(r+.085); b=HP+D*.60-Fr*(r+.085); ben(a,b,.045,M2); q=HP+D*.40-Fr*(r+.10); ben((0,yb-.06,.06),q,.045,M2); ben((0,-.03,zs-.075),(0,a.y,zs-.075),.045,M2)
        [skulder(S,s,OPP,0,RL) for S,s in SI]; BY['oppe']=skuldre(); return pressbenk(RL,look)
    return HP,skuldre()
OPP=25
def topp(sh,x,y,k=.982):
    """høyden på håndtaket når armene er nesten strake over skuldrene i sh"""
    return sh.z+math.sqrt((LA*k+.076)**2-(x-.1706)**2-(y-sh.y)**2)
def skulderpress(u):
    RL=-11; HP,_=pressbenk(RL); T=BY['oppe']; loftet(mix(5,OPP,u),RL=RL); g0=V3(.395,-.055,HP.z+.735); g1=V3(.205,-.005,topp(T,.205,-.005)); w=u**1.15
    for i,(S,s) in enumerate(SI):
        G=V3(s*(mix(g0.x,g1.x,w)+.022*bue(u)),mix(g0.y,g1.y,u),mix(g0.z,g1.z,u)); a=math.radians(mix(14,8,u)); pm=V3(-s*math.sin(a),-math.cos(a),0); ax=V3(-s*math.cos(a),math.sin(a),0)
        grip(S,G,ax,pm,mot((s*.75,-.42,-.75),(s*1,-.30,-.20),u),vri=mix(10,4,u)); sett(DB[i],G,ax)
    p.up()
def arnold(u):
    # hendene dreies jevnt fra håndflatene mot ansiktet til håndflatene fram
    RL=-11; HP,_=pressbenk(RL); T=BY['oppe']; loftet(mix(2,OPP,u),(mix(-7,0,u),0),RL); g0=V3(.158,-.265,HP.z+.655); g1=V3(.205,-.005,topp(T,.205,-.005))
    for i,(S,s) in enumerate(SI):
        G=V3(s*(mix(g0.x,g1.x,u)+.150*bue(u)),mix(g0.y,g1.y,st01(u*1.15)),mix(g0.z,g1.z,u)); f=math.radians(mix(0,172,u)); pm=V3(-s*math.sin(f),math.cos(f),0); ax=V3(s*math.cos(f),math.sin(f),0)
        grip(S,G,ax,pm,mot((s*.18,-.75,-1),(s*1,-.30,-.20),st01(u*1.2)),vri=mix(0,4,u)); sett(DB[i],G,ax)
    p.up()
def militar(u):
    # hodet trekkes litt bak mens stanga går forbi ansiktet, og fram igjen etterpå
    G=.262; forbi=st01(u/.16)*(1-st01((u-.58)/.34)); 
    if 'oppe' not in BY: staa(0); BY['oppe']=loftet(OPP)
    T=BY['oppe']; lean=mix(-2,0,u)-3*forbi; staa(lean,look=-15*forbi-2*(1-u)); loftet(mix(4,OPP,u),RL=lean); b=V3(0,mix(-.156,-.020,st01((u-.52)/.48))-.030*forbi,mix(1.418,topp(T,G,-.02),u))
    for S,s in SI: grip(S,b+V3(s*G,0,0),(1,0,0),(0,-1,0),mot((s*.95,-1.05,-1),(s*1,-.25,-.2),st01(u*1.1)),vri=mix(24,5,st01(u*1.3)))
    p.up(); flytt(b)
def skuldermaskin(u):
    RL=-8; HP,_=sitt(RL,look=-2); GX=.355; XA=.505; LX=.030
    if 'oppe' not in BY:
        BY['oppe']=loftet(OPP,RL=RL); T=BY['oppe']; z0=HP.z+.735; y=-.050; z1=topp(T,GX,y); Pv=V3(0,BY['ty']-.02,(z0+z1)/2); v0=V3(0,y,z0)-Pv; BY['Pv'],BY['v0'],BY['f1']=Pv,v0,-2*math.atan2((z1-z0)/2,-v0.y)
        taarn(1.62,.27); boks(0,Pv.y,Pv.z,.80,.06,.06,M2); L=[]
        for s in(1,-1): syl((s*.39,Pv.y,Pv.z),(s*(XA+.032),Pv.y,Pv.z),.036,M1,.004); a=V3(s*XA,0,0); L+=[ben(a-v0.normalized()*.05,a+v0+v0.normalized()*.03,.046,M2),syl(v0+V3(s*(GX-.075),0,0),v0+V3(s*(XA+.006),0,0),.0165,M3,.004),syl(v0+V3(s*(GX-.080),0,0),v0+V3(s*(GX-.074),0,0),.0185,M1)]
        BY['arm']=samle(L); return skuldermaskin(u)
    loftet(mix(5,OPP,u),RL=RL); f=BY['f1']*u; M=Matrix.Rotation(f,3,'X'); G=BY['Pv']+M@BY['v0']; BY['arm'].matrix_world=Matrix.Translation(BY['Pv'])@M.to_4x4(); loft(.26*u)
    for S,s in SI: grip(S,G+V3(s*GX,0,0),(1,0,0),(0,-1,0),mot((s*.75,-.40,-.75),(s*1,-.30,-.20),u),vri=mix(10,4,u))
    p.up()
# ---------- hev
def bøyd(g): return math.sqrt(LO1**2+LU**2+2*LO1*LU*math.cos(math.radians(g)))   # skulder til håndledd når albuen er bøyd g grader
def sidehev(u):
    staa(); loftet(mix(-1,13,u)); th=math.radians(mix(11,88,u)); fr=math.radians(mix(9,17,u)); L=bøyd(mix(14,20,u))+.075
    for i,(S,s) in enumerate(SI):
        ut=V3(s*math.cos(fr),-math.sin(fr),0); d=ut*math.sin(th)-UP*math.cos(th); n=-ut*math.cos(th)-UP*math.sin(th); G=p.head('upperarm01.'+S)+d*L; ax=V3(s*math.sin(fr),math.cos(fr),0); grip(S,G,ax,n,ax-n*mix(.1,.45,u)); sett(DB[i],G,ax)
    p.up()
def haandtak(): return [ror(.0050,M1),ror(.0145,M3),ror(.0045,M1),ror(.0045,M1)]
def vis_haandtak(H,G,ax,P,l=.125):
    """bøyle med kabel til trinsa i P"""
    v=(P-G).normalized(); v=(v-ax*v.dot(ax)*.25).normalized(); k,g,b1,b2=H; x=G+v*l; strekk(g,G-ax*.068,G+ax*.068); strekk(b1,G-ax*.063,x); strekk(b2,G+ax*.063,x); strekk(k,x,P)
def soyle(s,TX,TY,TZ,h=2.02):
    """søyle med trinse"""
    boks(s*(TX+.10),TY,h/2,.09,.11,h,M3,.015); boks(s*(TX+.09),TY,.03,.28,.42,.06,M2,.02); boks(s*(TX+.04),TY,TZ,.09,.13,.13,M2,.02); syl((s*(TX-.02),TY-.012,TZ),(s*(TX-.02),TY+.012,TZ),.045,M1); return V3(s*(TX-.02),TY,TZ)
def sidehevkabel(u):
    # høyre side mot trinsa. Venstre arm jobber, og kabelen går foran beina
    if 'P' not in BY: BY['P']=soyle(-1,.80,-.27,.17,1.86); BY['H']=haandtak()
    staa(fx=.125,yaw=11); loftet(mix(-2,13,u),S_=SI[:1]); th=math.radians(mix(-10,90,u)); fr=math.radians(mix(38,18,st01(u*1.3))); L=bøyd(mix(14,20,u))+.075; a=p.head('upperarm01.L')
    ut=V3(math.cos(fr),-math.sin(fr),0); fo=V3(0,-1,0)*.36*(1-st01(u*1.5)); d=(ut*math.sin(th)-UP*math.cos(th)+fo).normalized(); ax=V3(math.sin(fr),math.cos(fr),0); ax=(ax-d*ax.dot(d)).normalized(); n=ax.cross(d); n=n if n.dot(-ut*math.cos(th)-UP*math.sin(th))>0 else -n
    G=a+d*L; grip('L',G,ax,n,ax-n*mix(.1,.45,u)); vis_haandtak(BY['H'],G,ax,BY['P'])
    a=p.head('upperarm01.R'); d=V3(-.20,-.03,-1).normalized(); p.arm('R',a+d*LA*.97,(-.3,1,0),hand=d,palm=(1,.2,0),curl=.3); p.up()
def fronthev(u):
    staa(); loftet(mix(-1,9,u),(mix(0,-6,u),0)); th=math.radians(mix(21,88,u)); L=bøyd(mix(12,14,u))+.075; X=.185
    for i,(S,s) in enumerate(SI):
        a=p.head('upperarm01.'+S); d=V3(0,-math.sin(th),-math.cos(th)); n=V3(0,math.cos(th),-math.sin(th)); G=a+d*L; G.x=s*X; grip(S,G,(1,0,0),n,V3(s*.75,0,0)-n*.5); sett(DB[i],G,(1,0,0))
    p.up()
# ---------- omvendt flyes
def omvendtkabel(u):
    # høyre hånd holder venstre kabel, og omvendt
    if 'P' not in BY: BY['P']=[soyle(s,.80,-.95,1.40,1.84) for s in(1,-1)]; BY['H']=[haandtak(),haandtak()]
    staa(3,look=2,fx=.12,fy=(-.10,.14),k=.975); loftet(mix(4,8,u),(mix(-12,3,u),0),3); L=bøyd(18)+.075; th=math.radians(mix(-4,86,u))
    for i,(S,s) in enumerate(SI):
        a=p.head('upperarm01.'+S); d=V3(s*math.sin(th),-math.cos(th),mix(.05*s,-.02,st01(u*1.4))).normalized(); n=V3(-s*math.cos(th),-math.sin(th),0); n=(n-d*n.dot(d)).normalized(); ax=n.cross(d); ax=ax if ax.z>0 else -ax; G=a+d*L; grip(S,G,ax,n,-n+V3(0,0,-.55)); vis_haandtak(BY['H'][i],G,ax,BY['P'][1-i])
    p.up()
def omvendtmanual(u):
    RL=80; hy=.33; kropp(RL,V3(0,hy,hoyde(hy,.950)),look=RL-14)
    for S,s in SI: beinet(S,V3(s*.125,AN.y,AN.z),(s*.18,-1,0),s*12)
    loftet(mix(0,2,u),(mix(-9,6,u),0),RL); D,Fr=retn(RL); th=math.radians(mix(-4,86,u)); L=bøyd(mix(14,20,u))+.075
    for i,(S,s) in enumerate(SI):
        a=p.head('upperarm01.'+S); f=V3(0,0,-1).lerp(Fr,.5).normalized(); d=(V3(s,0,0)*math.sin(th)+f*math.cos(th)+D*.05).normalized(); ax=(D-d*D.dot(d)).normalized(); n=ax.cross(d); r=V3(-s*math.cos(th),0,0)+f*math.sin(th); n=n if n.dot(r)>0 else -n; G=a+d*L; grip(S,G,ax,n,-n-D*.55); sett(DB[i],G,ax)
    p.up()
def omvendtmaskin(u):
    RL=5; HP=V3(0,.10,AN.z+LS*1.05); kropp0(RL,HP,look=0)
    for S,s in SI: beinet(S,V3(s*.215,HP.y-LL*.90,AN.z),(s*.24,-1,.5),s*17)
    if 'T' not in BY:
        maal(RL,HP); D,Fr=retn(RL); zs=HP.z+BY['sete']+.004; f=HP.y-BY['bryst'](.72)-.72*TB*math.sin(math.radians(5)); pute(V3(0,HP.y+.01,zs-.036),.34,.34,.068,UP,M3,.03); pute(V3(0,f-.036,HP.z+.66*TB),.24,.34,.07,V3(0,1,.06),M3,.03)
        t=-.86; boks(0,(t+.24)/2,.045,.06,.24-t,.05,M2); ben((0,HP.y,.05),(0,HP.y,zs-.05),.06,M2); boks(0,.22,.025,.44,.06,.045,M2); ben((0,f-.10,.05),(0,f-.10,HP.z+.66*TB),.05,M2); boks(0,f-.08,HP.z+.66*TB,.05,.06,.05,M2); BY['ty']=t-.06
    loftet(4,(mix(-12,5,u),0),RL); sh=skuldre(); 
    if 'Q' not in BY: BY['Q']=V3(.1706,sh.y+.01,sh.z-.035)
    Q=BY['Q']; ax_=Q.x; R=bøyd(20)+.068; th=math.radians(mix(-7,97,u)); ZB=HP.z+1.02
    if 'arm' not in BY:
        t=taarn(ZB+.09); BY['arm']=[]
        for s in(1,-1):
            boks(s*ax_,(t+Q.y)/2,ZB+.045,.05,Q.y-t+.06,.05,M2); syl((s*ax_,Q.y,ZB-.045),(s*ax_,Q.y,ZB+.075),.032,M1,.004)
            BY['arm'].append(samle([ben((0,0,-.012),(0,-R,-.012),.044,M2),syl((0,-R,.008),(0,-R,Q.z-ZB+.06),.0125,M1,.003),syl((0,-R,Q.z-ZB-.075),(0,-R,Q.z-ZB+.075),.0170,M3,.004)]))
        boks(0,Q.y-.10,ZB+.045,2*ax_,.05,.05,M2)
    loft(.24*u)
    for i,(S,s) in enumerate(SI):
        BY['arm'][i].matrix_world=Matrix.Translation((s*ax_,Q.y,ZB))@Matrix.Rotation(s*th,4,'Z'); d=V3(s*math.sin(th),-math.cos(th),0); inn=V3(-s*math.cos(th),-math.sin(th),0); grip(S,V3(s*ax_,Q.y,Q.z)+d*R,UP,inn,-inn+V3(0,0,-.55))
    p.up()
# ---------- face pull
def tau():
    """tauet: to deler som møtes i en krok, med en knute i hver ende. Hver del er en myk kurve"""
    L=[]
    for _ in SI:
        cu=bpy.data.curves.new('tau','CURVE'); cu.dimensions='3D'; cu.bevel_depth=.0125; cu.bevel_resolution=6; cu.resolution_u=16; sp=cu.splines.new('BEZIER'); sp.bezier_points.add(2); q=bpy.data.objects.new('tau',cu); sc.collection.objects.link(q); cu.materials.append(M3)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,radius=.023); k=bpy.context.object; k.data.shade_smooth(); k.data.materials.append(M2); L.append((q,k))
    return L
def vis_tau(e,C,A,B,ax):
    """fra kroken C, inn i hånda i A, ut i B"""
    q,k=e; b=q.data.splines[0].bezier_points; l=(A-C).length; v=(A-C).normalized()
    for x,m,t0,t1 in((b[0],C,v*l*.33,v*l*.33),(b[1],A,(v+ax).normalized()*l*.30,ax*(B-A).length*.33),(b[2],B,ax*(B-A).length*.33,ax*.01)): x.handle_left_type=x.handle_right_type='FREE'; x.co=m; x.handle_left=m-t0; x.handle_right=m+t1
    k.location=B
def facepull(u):
    staa(mix(3,-3,u),look=mix(3,-1,u),fx=.115,fy=(-.12,.13),k=.975); RL=mix(3,-3,u); loftet(mix(5,11,u),(mix(-12,12,u),0),RL)
    if 'tau' not in BY: BY['tau']=tau(); fortaarn(-1.30,1.92,-1.14,1.60); BY['krok']=syl((0,0,-.030),(0,0,.030),.013,M1,.003)
    sh=skuldre(); r=bøyd(10)+.070; z0=1.50; g0=V3(.075,sh.y-math.sqrt(r*r-(z0-sh.z)**2-.095**2),z0) if u==0 else BY['g0']; BY.setdefault('g0',g0); g1=V3(.240,-.115,1.625); v=st01(u)*.4+u*.6; c=[]
    for S,s in SI:
        G=V3(s*(mix(g0.x,g1.x,u**1.3)+.02*bue(u)),mix(g0.y,g1.y,u),mix(g0.z,g1.z,v)); f=math.radians(mix(28,-20,u)); ax=V3(s*mix(-.10,.25,u),math.cos(math.radians(mix(62,8,u))),math.sin(math.radians(mix(62,8,u)))).normalized(); grip(S,G,ax,(-s,0,0),mot((s*1,.1,-.35),(s*1,.35,-.15),u)); c.append((G,ax))
    lt=.33; A=[G-ax*.052 for G,ax in c]; m=(A[0]+A[1])/2; T=BY['trinse']; q=(T-m); q.x=0; q.normalize(); h=abs(A[0].x-A[1].x)/2; C=m+q*math.sqrt(lt*lt-h*h)
    for e,a,(G,ax) in zip(BY['tau'],A,c): vis_tau(e,C,a,G+ax*.075,ax)
    strekk(BY['krok'],C-q*.012,C+q*.05); BY['krok'].scale=(1,1,1); kabel_til(C+q*.05); BY.setdefault('c0',C.copy()); loft(max(0,(C-T).length-(BY['c0']-T).length)*.6); p.up()
# ---------- opptrekk
def opptrekk(u):
    G=.285; staa(); loftet(mix(-2,13,u)); a=p.head('upperarm01.L')
    if 'z0' not in BY: y=-.170; r=LA*.990+.076; BY['z0']=a.z-math.sqrt(r*r-(G-a.x)**2-(y-a.y)**2)
    b=V3(0,mix(-.168,-.172,u)-.012*bue(u),mix(BY['z0'],1.115,u))
    for S,s in SI: grip(S,b+V3(s*G,0,0),(1,0,0),(0,1,0),mot((s*1,.45,.1),(s*1,.30,.9),st01(u*1.4)))
    p.up(); flytt(b)

p.biceps={'skulder':.35,'arnold':.35,'militar':.35,'skuldermaskin':.35,'facepull':.35,'omvendtmanual':.9}.get(OV,p.biceps)
if OV in('skulder','arnold','militar','skuldermaskin'): o.modifiers['arm'].use_deform_preserve_volume=False
