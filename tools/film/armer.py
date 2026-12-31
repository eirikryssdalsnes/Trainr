# Biceps- og tricepsøvelsene. Leses av anim.py etter bein.py, og bruker hjelpefunksjonene i bryst.py, rygg.py og bein.py.
# armboy holder overarmen stille og bøyer albuen, så albuen aldri flytter seg uten at øvelsen sier det.
def armboy(S,s,ov,th,fi=90,b=0,gx=None,fram=(0,-1,0),ut=0,aapen=0,kurl=1):
    """ov: veien overarmen peker. th: hvor mye albuen er bøyd. fram: veien underarmen bøyer seg. fi: håndflaten, 90 er opp (mot skulderen), 0 er inn, -90 er ned.
    b: håndleddet bøyd mot håndflaten. gx: hvor langt fra midten hånda er. ut: underarmen peker litt utover, i grader. aapen: stanga ligger ute i fingrene. Gir midten av grepet og retningen på håndtaket"""
    a=p.head('upperarm01.'+S); ov=Vector(ov).normalized(); E=a+ov*LO1; fr=Vector(fram); fr=(fr-ov*fr.dot(ov)).normalized(); r=lambda g:ov*math.cos(math.radians(g))+fr*math.sin(math.radians(g)); f=r(th)
    if gx is None: f=(f+V3(s*math.tan(math.radians(ut)),0,0)).normalized(); hd=(r(th+b)+V3(s*math.tan(math.radians(ut)),0,0)).normalized()
    else: x=(s*gx-E.x)/LU; q=V3(0,f.y,f.z).normalized()*math.sqrt(1-x*x); f=V3(x,q.y,q.z); q=r(th+b); hd=V3(0,q.y,q.z).normalized()
    w=E+f*LU; op=r(th+b+90); op=(op-hd*op.dot(hd)).normalized(); inn=op.cross(hd); inn=inn if inn.x*s<0 else -inn; c=math.radians(fi); pm=(op*math.sin(c)+inn*math.cos(c)).normalized()
    p.arm(S,w,ov,hand=hd,palm=pm,curl=kurl); tommel(S,hd,pm); BY['v'+S]=(hd,pm,w,E); return w+hd*(.078+.022*aapen)+pm*(.022+.006*aapen),hd.cross(pm).normalized()
def fingre(S,hd,pm,A,spre=.35):
    """de fire fingrene rett fram langs hånda, bøyd A grader i hvert ledd mot håndflaten. spre: hvor mye av den naturlige spredningen som er igjen"""
    p.up(); hd=Vector(hd).normalized(); pm=Vector(pm); pm=(pm-hd*pm.dot(hd)).normalized(); si=hd.cross(pm)
    for f in range(2,6):
        d=(p.pb[f'finger{f}-1.{S}'].tail-p.pb[f'finger{f}-1.{S}'].head).normalized(); x=max(-.25,min(.25,d.dot(si)))*spre; g=0
        for j in(1,2,3): g+=A[j-1]; c=math.radians(g); p.aim(f'finger{f}-{j}.{S}',hd*math.cos(c)+pm*math.sin(c)+si*x)
def tykke(S,k=1.2):
    """litt tykkere fingre, til filmer der hendene vises tett på"""
    p.up()
    for f in range(2,6):
        for j in(1,2,3): b=p.pb[f'finger{f}-{j}.{S}']; b.bone.inherit_scale='NONE'; b.scale=(k,1,k)
    p.up()
def sta(RL=1,fx=.105,yaw=10,hy=None,look=0,k=.990,kn=.14):
    hy=AN.y+.012 if hy is None else hy; h,sh=kropp(RL,V3(0,hy,strakhoyde(hy,0,k)),look=look)
    for S,s in SI: beinet(S,V3(s*fx,AN.y,AN.z),(s*kn,-1,0),s*yaw)
    return h,sh
def sittbenk(RL=2,fx=.125,yaw=8,look=0,y0=-.20,y1=.62,fy=.985,kn=.05):
    """sitter på enden av en flat benk"""
    HP=V3(0,0,AN.z+LS*1.005); kropp(RL,HP,look=look)
    if 'zs' not in BY:
        BY['zs']=zs=setehoyde(); boks(0,(y0+y1)/2,zs-.035,.29,y1-y0,.07,M3,.03)
        for y in(y0+.15,y1-.15): boks(0,y,(zs-.07+.03)/2,.05,.05,zs-.09,M2); boks(0,y,.02,.44,.06,.04,M2)
        kropp(RL,HP,look=look)
    for S,s in SI: beinet(S,V3(s*fx,-LL*fy,AN.z),(s*kn,-.5,1),s*yaw)
    return HP,skuldre()
def kortstang(b=.75,r=.15,k=.0145):
    """stang med små skiver"""
    L=[syl((-b,0,0),(b,0,0),k,M1,.002)]
    for s in(1,-1): L+=[syl((s*(b-.17),0,0),(s*b,0,0),.024,M1,.003),syl((s*(b-.150),0,0),(s*(b-.108),0,0),r,M2,.008),syl((s*(b-.104),0,0),(s*(b-.076),0,0),r*.72,M2,.006)]
    return samle(L)
# ---------- tau
def slange(r=.0125,n=30,m=14):
    me=bpy.data.meshes.new('tau'); me.from_pydata([(0,0,i*.01+j*1e-4) for i in range(n) for j in range(m)],[],[(i*m+j,i*m+(j+1)%m,(i+1)*m+(j+1)%m,(i+1)*m+j) for i in range(n-1) for j in range(m)]); q=bpy.data.objects.new('tau',me); sc.collection.objects.link(q); me.materials.append(M3); me.shade_smooth(); q['r'],q['n'],q['m']=r,n,m; return q
def slangeform(q,P):
    r,n,m=q['r'],q['n'],q['m']; T=[(P[min(i+1,n-1)]-P[max(i-1,0)]).normalized() for i in range(n)]; a=V3(1,.1,.1); V=[]
    for i in range(n):
        a=(a-T[i]*a.dot(T[i])).normalized(); c=T[i].cross(a)
        for j in range(m): g=2*math.pi*j/m; V+=[*(P[i]+a*math.cos(g)*r+c*math.sin(g)*r)]
    q.data.vertices.foreach_set('co',V); q.data.update(); q.update_tag()
def lagtau(): BY['tau']=[(slange(),syl((0,0,-.016),(0,0,.016),.0215,M2,.005)) for _ in SI]; BY['feste']=syl((0,0,-.018),(0,0,.018),.017,M1,.004)
def armtau(g,mot,L=.235):
    """g: midten av grepet og veien tauet går ut av hånda, for hver hånd. mot: trinsa. Gir enden av kabelen"""
    M=(g[0][0]+g[1][0])/2+(g[0][1]+g[1][1])*.028; M.x=0; x=abs(g[0][0].x); v=(Vector(mot)-M).normalized(); F=M+v*math.sqrt(max(L*L-x*x,.01))
    for (G,t),(q,k) in zip(g,BY['tau']):
        t=t.normalized(); A=G-t*.062; B=G+t*.050; C=F+V3(math.copysign(.006,G.x),0,0); l=(C-B).length; P=[A.lerp(B,i/9) for i in range(9)]+[((1-z)**3)*B+3*z*(1-z)**2*(B+t*l*.38)+3*z*z*(1-z)*(C-v*l*.38)+z**3*C for z in(j/20 for j in range(21))]; slangeform(q,P); sett(k,A,t,(1,0,0))
    sett(BY['feste'],F,v,(1,0,0)); kabel_til(F); return F
def lofteter(x):
    """vektene løftes like langt som kabelen trekkes ut"""
    l=(BY['trinse']-x).length; BY.setdefault('l0',l); loft(max(0,min(.62,l-BY['l0'])))
def lavtaarn(t,py):
    """trinsa nede, på en arm ut fra tårnet. Da blir kabelen lengre helt fra start når hendene løftes"""
    fortaarn(t,1.90,py,.12); boks(0,(t+py)/2-.01,.040,.07,py-t+.06,.05,M2)
# ---------- stående curl
if OV in('hammer','sittcurl','curl','skracurl'): DB=[manual(.060,.062),manual(.060,.062)]
if OV in('konsentrasjon','kickback'): DB=[manual(.060,.062)]
if OV=='tricepsmanual': DB=[manual(.078,.050)]
if OV in('stangcurl','omvendtcurl','fransk'): DB=[kortstang(.86 if OV!='fransk' else .66)]
if OV=='smalbenk': ST=stang(V3(0,0,0),(M1,M2)); S0=[Vector(q.location) for q in ST]
def flyttstang(b):
    for q,l in zip(ST,S0): q.location=l+V3(0,b.y,b.z)
def curl(u):
    sta(); th=mix(9,138,u)
    for i,(S,s) in enumerate(SI): G,ax=armboy(S,s,(s*.15,.03,-1),th,mix(8,90,st01((u-.25)/.55)),ut=mix(7.5,0,st01(u*1.8))); sett(DB[i],G,ax,BY['v'+S][0])
    p.up()
def stangcurl_(u,fi,gx,t1,t0=13,fr=.01):
    sta(); th=mix(t0,t1,u)
    for S,s in SI: G,ax=armboy(S,s,(s*.10,fr,-1),th,fi,gx=gx)
    sett(DB[0],V3(0,G.y,G.z),UP,(0,1,0)); p.up()
def stangcurl(u): stangcurl_(u,90,.205,136)
def omvendtcurl(u): stangcurl_(u,-90,.205,126,21,-.05)
def kabelcurl(u):
    sta()
    if 'st' not in BY: BY['st']=latstang(.27); lavtaarn(-.96,-.48)
    for S,s in SI: G,ax=armboy(S,s,(s*.10,.01,-1),mix(13,134,u),90,gx=.205)
    B=V3(0,G.y,G.z); v=(BY['trinse']-B).normalized(); sett(BY['st'],B,v,V3(0,v.z,-v.y)); kabel_til(B+v*.05); lofteter(B); p.up()
def hammerkabel(u):
    sta(RL=-2)
    if 'st' not in BY: BY['st']=1; lagtau(); lavtaarn(-1.02,-.50)
    g=[]
    for S,s in SI: G,ax=armboy(S,s,(s*.10,-.17,-1),mix(14,128,u),0,mix(30,0,u),gx=mix(.18,.11,u)); hd=BY['v'+S][0]; g.append((G,V3(0,-hd.z,hd.y)))
    F=armtau(g,BY['trinse']); lofteter(F); p.up()
# ---------- sittende curl
def hammer(u):
    sittbenk(fx=.088,kn=0); th=mix(9,134,u)
    for i,(S,s) in enumerate(SI): G,ax=armboy(S,s,(s*.16,.02,-1),th,0,ut=mix(5,-2,u)+2*math.sin(math.pi*u)); sett(DB[i],G,ax,BY['v'+S][0])
    p.up()
def sittcurl(u):
    sittbenk(fx=.088,kn=0); th=mix(9,136,u)
    for i,(S,s) in enumerate(SI): G,ax=armboy(S,s,(s*.16,.02,-1),th,mix(0,90,st01((u-.50)/.48)),ut=mix(5,0,u)+3*math.sin(math.pi*u)); sett(DB[i],G,ax,BY['v'+S][0])
    p.up()
def skracurl(u):
    HP,sh=skraakropp(-36); th=mix(8,124,u)
    for S,s in SI: p.leg(S,V3(s*.125,-.505,AN.z),(s*.10,-1,.8),(s*.16,-1,0))
    for i,(S,s) in enumerate(SI): G,ax=armboy(S,s,(s*.20,.02,-1),th,mix(5,76,st01((u-.68)/.32)),ut=mix(5,0,u)+6*math.sin(math.pi*u)); sett(DB[i],G,ax,BY['v'+S][0])
    p.up()
def scottcurl(u):
    RL=26; HP=V3(0,.03,AN.z+LS*1.14); kropp(RL,HP,look=6); fx=.15
    if 'st' not in BY:
        zs=setehoyde(); BY['st']=1; pute(V3(0,.05,zs-.036),.34,.30,.07,UP,M3,.03); ben((0,.05,.05),(0,.05,zs-.06),.06,M2); boks(0,.12,.025,.44,.06,.045,M2); kropp(RL,HP,look=6); ny=True
    else: ny=False
    [skulder(S,s,4,-22,RL) for S,s in SI]; A=50; ra=math.radians(A); d=V3(0,-math.cos(ra),-math.sin(ra)); n=V3(0,-math.sin(ra),math.cos(ra)); sh=skuldre()
    if ny:
        DB_.append(kortstang(.74,.13)); c=sh+d*.225-n*(.050+.025); pute(c,.50,.21,.050,n,M3,.020); q=c-n*.04-d*.0; ben((0,q.y,.05),q,.055,M2); boks(0,q.y,.025,.50,.06,.045,M2); boks(0,(q.y+.12)/2,.045,.055,.12-q.y,.05,M2)
    for S,s in SI: beinet(S,V3(s*fx,-.40,AN.z),(s*.12,-.6,1),s*10)
    for S,s in SI: G,ax=armboy(S,s,d+V3(s*.04,0,0),mix(12,126,u),90,gx=.185,fram=n)
    sett(DB_[0],V3(0,G.y,G.z),UP,(0,1,0)); p.up()
DB_=[]
def konsentrasjon(u):
    HP=V3(0,0,AN.z+LS*1.005); RL=44; sittbenk(RL=RL,look=RL-14); [p.move(V3(0,0,.012))]; psi=34
    for S,s in SI: h=p.head('upperleg01.'+S); k=h+RZ(s*psi)@V3(0,-LL*.995,0); beinet(S,V3(k.x,k.y,AN.z),RZ(s*psi)@V3(0,-.3,1),s*(psi+4))
    a=p.head('upperarm01.R'); G,ax=armboy('R',-1,(.02,.04,-1),mix(10,128,u),90,fram=(.10,-1,0),ut=0); sett(DB[0],G,ax,BY['vR'][0])
    h,k=p.head('upperleg01.L'),p.head('lowerleg01.L'); w=h.lerp(k,.74)+V3(.035,.02,.128); hd=(k-h).normalized()*.5+V3(-.9,0,-.12); p.arm('L',w,(1,.25,.25),hand=hd,palm=(0,0,-1),curl=.22); undervri('L',hd.normalized(),V3(0,0,-1)); p.up()
def handledd(u):
    HP,sh=sittbenk(RL=37,look=20,fx=.135); k=p.head('lowerleg01.L'); b=mix(-42,46,u); aa=0
    if 'st' not in BY: BY['st']=1; DB_.append(kortstang(.48,.095))
    for S,s in SI:
        a=p.head('upperarm01.'+S); W=V3(s*.145,k.y-.030,k.z+.105); E=p.ik(a,None,None,W,V3(s*.2,1,-1),LO1,LU); f=(W-E).normalized(); ov=(E-a).normalized(); th=math.degrees(ov.angle(f)); G,ax=armboy(S,s,ov,th,90,b,gx=.145,fram=f,aapen=aa); hd,pm=BY['v'+S][:2]; fingre(S,hd,pm,(58,82,58),.15); tommel(S,hd,pm); tykke(S)
    sett(DB_[0],V3(0,G.y,G.z),UP,(0,1,0)); p.up()
# ---------- triceps i kabel
def triceps(u):
    sta(RL=9,hy=.035,look=6,k=.985,kn=.10)
    if 'st' not in BY: BY['st']=latstang(.24); fortaarn(-.98,2.02,-.36,1.93)
    for S,s in SI: G,ax=armboy(S,s,(s*.07,-.02,-1),mix(103,9,u),-90,gx=.175)
    B=V3(0,G.y,G.z); v=(BY['trinse']-V3(0,0,.046)-B).normalized(); sett(BY['st'],B,v,(0,1,0)); kabel_til(B+v*.05); lofteter(B); p.up()
def tricepskabel(u):
    RL=30; hy=-.02; kropp(RL,V3(0,hy,strakhoyde(-.02,0,.955)),look=RL-4); beinet('L',V3(.10,-.30,AN.z),(.10,-1,0),6); tb=tb_av('R',V3(-.10,.26,AN.z)); beinet('R',ankel('R',tb,-6,28),(-.10,-1,0),-6,28)
    if 'st' not in BY:
        BY['st']=1; lagtau(); BY['ty']=.86; t=taarn(2.02); py,pz=.70,1.56; boks(0,t-.09,pz,.10,.14,.13,M2); trinse(py+.03,pz); BY['trinse']=V3(0,py+.03,pz-.0); BY['kabel']=ror(.0050,M1)
    for S,s in SI: skulder(S,s,16,0,RL)
    g=[]; el=math.radians(30); ov=V3(0,-math.sin(el),math.cos(el))
    for S,s in SI: G,ax=armboy(S,s,ov+V3(s*.12,0,0),mix(120,8,u),0,mix(-24,0,u),gx=mix(.125,.15,u),fram=(0,1,-.2)); hd=BY['v'+S][0]; g.append((G,V3(0,hd.z,-hd.y)))   # tauet går alltid ut på tommelsiden
    F=armtau(g,BY['trinse']); lofteter(F); p.up()
# ---------- triceps med manual og stang
def tricepsmanual(u):
    """hendene ligger under den øverste skiva, venstre over høyre. Håndtaket går ned mellom tommel og pekefinger på begge hender, og skiva hviler på hendene"""
    HP,sh=sittbenk(RL=-1,look=4); [skulder(S,s,22 if s>0 else 17,0,-1) for S,s in SI]; th=mix(26,130,u); ax=V3(0,mix(-.02,-.22,u),1).normalized(); q=V3(0,ax.z,-ax.y)
    for S,s in SI[::-1]:   # høyre skulder er litt lavere, siden høyre hånd ligger underst
        a=p.head('upperarm01.'+S); ov=V3(s*.10,.05,1).normalized(); E=a+ov*LO1; fr=(V3(0,1,0)-ov*ov.y).normalized(); f=ov*math.cos(math.radians(th))+fr*math.sin(math.radians(th))
        x=(s*HX-E.x)/LU; g=V3(0,f.y,f.z).normalized()*math.sqrt(1-x*x); w=E+V3(x,g.y,g.z)*LU
        c=math.radians(HV); hd=(V3(-s*math.sin(c),0,0)+q*math.cos(c)).normalized(); pm=(ax-hd*ax.dot(hd)).normalized(); T=V3(-s*math.cos(c),0,0)-q*math.sin(c)
        p.arm(S,w,ov,hand=hd,palm=pm,curl=0); undervri(S,hd,pm); fingre(S,hd,pm,HF,.10); [p.aim(f'finger1-{j}.{S}',hd*h+T*t+pm*k) for j,(h,t,k) in enumerate(HT,1)]; tykke(S,1.15)
    c=math.radians(HV); m=w+hd*.088+T*.046; m=V3(0,m.y,m.z)+ax*.017; sett(DB[0],m-ax*.073,ax,(1,0,0)); p.up()
# hendene i tricepsmanual: avstand fra midten, hvor mye de peker innover, fingrene og tommelen
HX,HV,HF,HT=.104,69,(3,14,30),((.55,.80,.10),(.80,.60,.0),(.95,.10,.05))
if OV in('fransk','smalbenk'):
    boks(0,.10,BZ-.035,.29,1.22,.07,M3,.03)
    for y in(-.36,.56): boks(0,y,.20,.05,.05,.36,M2); boks(0,y,.02,.44,.06,.04,M2)
def fransk(u):
    flatt(.37); t=math.radians(mix(4,29,u))
    for S,s in SI: G,ax=armboy(S,s,(s*.03,math.sin(t),math.cos(t)),mix(8,101,u),-90,gx=.175,fram=(0,1,0))
    sett(DB[0],V3(0,G.y,G.z),UP,(0,1,0)); p.up()
def smalbenk(u):
    sh=flatt(); G=.195; hd=V3(0,.06,1).normalized(); pm=V3(0,-1,.06).normalized(); off=hd*.078+pm*.022; y1=sh.y-.185
    if 'zb' not in BY: BY['zb']=flate(lambda c:abs(c.x)<.06 and abs(c.y-y1)<.03,max)+.019
    zt=sh.z+math.sqrt((LA*.985)**2-(G-abs(p.head('upperarm01.L').x))**2)+off.z; b=V3(0,mix(sh.y-.03,y1,u),mix(zt,BY['zb'],u))
    for S,s in SI: w=b+V3(s*G,0,0)-off; p.arm(S,w,(s*.30,-.75,-1),hand=hd,palm=pm,curl=1); tommel(S,hd,pm)
    p.up(); flyttstang(b)
def kickback(u):
    RL=70; hy=.30; h,sh=staa_(RL,V3(0,hy,hoyde(hy,.95)),fx=.125,fy=(-.02,.30)); skulder('R',-1,0,12,RL)
    if 'st' not in BY:
        BY['st']=1; boks(.175,-.71,BZ-.035,.29,1.10,.07,M3,.03)
        for y in(-1.10,-.36): boks(.175,y,.20,.05,.05,.36,M2); boks(.175,y,.02,.40,.06,.04,M2)
    a=p.head('upperarm01.L'); w=V3(a.x+.005,a.y-.045,BZ+.034); p.arm('L',w,(.6,.8,.1),hand=(.05,-1,-.05),palm=(0,0,-1),curl=0); flat('L',1,(.05,-1,0))
    G,ax=armboy('R',-1,(-.30,1,.04),mix(90,6,u),0,fram=(0,-.05,-1),ut=7); sett(DB[0],G,ax,BY['vR'][0]); p.up()
def benkdips(u):
    H=.42; ky=0
    if 'st' not in BY:
        BY['st']=1; boks(0,ky+.145,H-.035,1.05,.29,.07,M3,.03)
        for x in(-.40,.40): boks(x,ky+.145,H/2-.03,.05,.05,H-.08,M2); boks(x,ky+.145,.02,.06,.42,.04,M2)
    wz=H+.031; W=lambda s:V3(s*.25,ky+.052,wz); sy=mix(ky-.122,ky-.160,st01(u*2)); th=math.radians(mix(20,99,u)); sz=wz+math.sqrt(LO1**2+LU**2+2*LO1*LU*math.cos(th)-(ky+.052-sy)**2-.08**2); RL=mix(4,2,u); kropp(RL,V3(0,sy,sz),'skulder',look=2)
    for S,s in SI: beinet(S,V3(s*.10,-.64,AN.z),(s*.05,-.3,1),s*7)
    for S,s in SI: p.arm(S,W(s),(s*.10,1,.35),hand=(0,-1,-.10),palm=(0,-.10,-1),curl=.30); undervri(S,V3(0,-1,-.1).normalized(),V3(0,.1,-1).normalized()); flat(S,s,(0,-1,0))
    p.up()
if OV in('tricepsmanual','tricepskabel','fransk'): p.biceps=.35
if OV in('tricepsmanual','tricepskabel'): o.modifiers['arm'].use_deform_preserve_volume=False   # ellers bretter huden seg foran halsen når armene er over hodet
