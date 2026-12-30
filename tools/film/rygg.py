# Ryggøvelsene. Leses av anim.py etter bryst.py, og bruker hjelpefunksjonene derfra.
UP=V3(0,0,1); st01=lambda t:(lambda u:u*u*(3-2*u))(min(1,max(0,t))); TB=.4526
def skulder(S,s,opp=0,bak=0,RL=0):
    """løfter skulderen mot øret og trekker skulderbladet bakover, i grader. RL: hvor langt overkroppen er lent fram"""
    D,Fr=retn(RL); x=V3(s,0,0)
    if opp: p.rot('clavicle.'+S,x.cross(D),opp)
    if bak: p.rot('clavicle.'+S,x.cross(-Fr),bak)
def trinse(y,z): return syl((-.012,y,z),(.012,y,z),.048,M1,.003)
def vhandtak():
    """V-håndtak: to grep langs y, kabelen går ut langs z"""
    L=[]
    for s in(1,-1):
        L.append(syl((s*.068,-.085,0),(s*.068,.085,0),.0150,M3,.003))
        for y in(-.080,.080): L+=[syl((s*.068,y,-.002),(s*.060,y,.055),.0070,M1),syl((s*.060,y,.053),(s*.010,y*.2,.150),.0070,M1)]
    L.append(syl((0,0,.138),(0,0,.175),.016,M1,.004)); return samle(L)
def latstang(b=.42):
    L=[syl((-b,0,0),(b,0,0),.0145,M1,.002),syl((0,0,0),(0,0,.055),.012,M1)]
    if b>.35:
        for s in(1,-1): L.append(syl((s*(b-.004),0,.002),(s*(b+.13),0,-.055),.0145,M1,.002))
    return samle(L)
def fortaarn(t,h,py,pz=None,b=.24):
    """vektmagasin foran brukeren, med arm og trinse i py"""
    BY['ty']=t-.06; taarn(h,b); pz=pz or h-.10
    if pz>h-.3: boks(0,(t+py)/2,h-.03,.055,abs(py-t)+.10,.055,M2); boks(0,py,h-.075,.040,.06,.05,M2)
    else: boks(0,t+.075,pz,.10,.10,.13,M2)
    trinse(py,pz); BY['trinse']=V3(0,py,pz); BY['kabel']=ror(.0050,M1)
def kabel_til(x): strekk(BY['kabel'],BY['trinse']-V3(0,0,.046) if BY['trinse'].z>1.3 else BY['trinse'],x)
def flatfot(S,s,Q,toe=0):
    rf=p.pb['foot.'+S].bone; rd=(rf.tail_local-rf.head_local).normalized(); p.aim('foot.'+S,Q@rd,side=Q@UP,restside=(0,0,1))
_maal=maal
def maal(RL,HP):
    """som før, men beina under en framoverbøyd kropp teller ikke med"""
    _maal(RL,HP); D,Fr=retn(RL); V=netting()-np.array(HP); al,ut=V@np.array(D),V@np.array(Fr); T=BY['T']; x=abs(V[:,0]); BY['bryst']=lambda a,b=.06:ut[(x<b)&(abs(al-a*T)<.018)&(ut<.20)].max()
# ---------- nedtrekk
def nedtrekkpos(RL):
    HP=V3(0,0,AN.z+LS*1.03); kropp0(RL,HP,look=RL*.3-2)
    for S,s in SI: p.leg(S,V3(s*.155,-LL*.90,AN.z),(s*.18,-1,.5),(s*.22,-1,0))
    if 'T' not in BY:
        maal(RL,HP); zs=HP.z+BY['sete']+.004; pute(V3(0,-.045,zs-.036),.34,.36,.068,V3(0,.02,1),M3,.03); t=-.98
        ben((0,-.03,.05),(0,-.03,zs-.06),.06,M2); boks(0,(t+.16)/2,.045,.06,.16-t,.05,M2); boks(0,.14,.025,.44,.06,.045,M2)
        zl=HP.z+.070+.050; ben((0,-.30,.05),(0,-.30,zl),.045,M2); syl((-.25,-.30,zl),(.25,-.30,zl),.013,M1)
        for s in(1,-1): syl((s*.050,-.30,zl),(s*.240,-.30,zl),.050,M3,.014)
        BY['yb']=PY0; fortaarn(t,1.94,PY0)
    return HP
PY0=-.115
def nedtrekk_(u,G,pm,v=False,pole=(.7,.35,-1),lean=(-4,-17),hvor=.97,vri=0,fri=False):
    RL=mix(*lean,st01(u*1.6)); HP=nedtrekkpos(RL); D,Fr=retn(RL)
    if 'st' not in BY: BY['st']=vhandtak() if v else latstang()
    for S,s in SI: skulder(S,s,mix(19,-4,u),mix(0,9,u),RL)
    sh=skuldre(); r=LA*.985+.078; x=G-abs(p.head('upperarm01.L').x); zt=sh.z+math.sqrt(max(r*r-x*x-(PY0-sh.y)**2,.01))
    if 'zb' not in BY: q=retn(lean[1]); h=HP+q[0]*hvor*TB; BY['zb']=h.z; BY['zt']=zt if u==0 else 1.47
    z=mix(BY['zt'],BY['zb'],u); B=V3(0,PY0,z); sett(BY['st'],B,UP,(0,1,0)); kabel_til(B+V3(0,0,.17 if v else .05)); loft((BY['zt']-z)*.62)
    for S,s in SI:
        ax=V3(0,1,0) if v else V3(1,0,0); tak(S,B+V3(s*G,0,0),ax,V3(-s,0,0) if v else V3(0,pm,0),V3(s*pole[0],*pole[1:]),t=None if fri else UP if not v else (V3(-s*.25,-.10,1)),vri=vri)
    p.up()
def nedtrekk(u): nedtrekk_(u,.33,-1,pole=(.55,.25,-1),fri=True)
def nedtrekkunder(u): nedtrekk_(u,.185,1,pole=(.25,.5,-1),hvor=.92)
def nedtrekksmal(u): nedtrekk_(u,.068,0,True,pole=(.55,.45,-1),lean=(-5,-22),hvor=.90)
# ---------- kroppsheving
def stativ(h,b=.62,y=.0):
    for s in(1,-1): boks(s*b,y,h/2,.06,.06,h,M2); boks(s*b,y,.025,.08,.80,.05,M2)
def heng(u,GX0,GX1,zb,pmf,pole,ringer=False,t=None):
    BZH=zb; lean=mix(0,-10,st01(u*1.7)); nullstill(); p.rot('root',(1,0,0),lean*.9); spine(p,lean,look=mix(-6,-10,u))
    p.move(V3(0,0,1.2)-skuldre()); [skulder(S,s,mix(22,-2,u),mix(0,8,u),lean) for S,s in SI]
    ax=abs(p.head('upperarm01.L').x); r=LA*.985+.078; x=GX0-ax; z0=zb-math.sqrt(r*r-x*x); z1=zb-.105; sh=skuldre(); mål=V3(0,mix(.012,.135,st01(u*1.9)),mix(z0,z1,u)); p.move(mål-sh); h=hofte()
    a=math.radians(mix(2,-6,u)); kn=V3(0,-math.sin(a+.10),-math.cos(a+.10)); b=math.radians(82 if ringer else 60)
    for S,s in SI:
        k=h+V3(s*.075,0,0)+kn*LL; ank=k+V3(-s*.012,math.sin(b),-math.cos(b))*LS*.99; p.leg(S,ank,(s*.08,-1,-.1),(0,-1,-.3)); flatfot(S,s,RX(92))   # låret peker nesten rett ned, så forsiden må styres framover
    G=mix(GX0,GX1,u)
    for i,(S,s) in enumerate(SI):
        pm=pmf(s,u).normalized(); a_=pm.cross(UP).normalized(); P=V3(s*G,0,zb); tak(S,P,a_,pm,V3(s*pole[0],*pole[1:]),t=t)
        if ringer:
            e,k1=BY['ring'][i]; sett(e,P+V3(0,0,.100),pm,a_); strekk(k1,P+V3(0,0,.205),V3(s*GX0,0,2.23))
    p.up()
def stangrigg():
    if 'st' not in BY: BY['st']=1; stativ(1.97); syl((-.62,0,1.92),(.62,0,1.92),.0165,M1)
def pullup(u): stangrigg(); heng(u,.315,.315,1.92,lambda s,u:V3(0,-1,0),(.8,.15,-1))
def chinup(u): stangrigg(); heng(u,.185,.185,1.92,lambda s,u:V3(0,1,0),(.25,-.6,-1))
def ringpull(u):
    if 'st' not in BY:
        BY['st']=1; stativ(2.235); boks(0,0,2.25,1.30,.06,.06,M2); BY['ring']=[]
        for s in(1,-1):
            bpy.ops.mesh.primitive_torus_add(major_radius=.100,minor_radius=.0145,major_segments=64,minor_segments=16); q=bpy.context.object; q.data.shade_smooth(); q.data.materials.append(M1); k=ror(.009,M3); BY['ring'].append((samle([q]),k))
    heng(u,.235,.215,1.82,lambda s,u:V3(-s*math.sin(math.radians(mix(12,88,u))),-math.cos(math.radians(mix(12,88,u))),0),(.7,.1,-1),True)
# ---------- sittende roing
def roing(u):
    RL=mix(13,-7,u); HP=V3(0,.18,.43); kropp0(RL,HP,look=mix(4,-4,u)); an=V3(0,HP.y-math.sqrt((LL+LS)**2*.965**2-.10**2),.33)
    for S,s in SI: p.leg(S,an+V3(s*.135,0,0),(s*.35,-.2,1),(s*.16,-.2,1)); flatfot(S,s,Matrix.Rotation(math.radians(s*-6),3,'Y')@RX(-72)); skulder(S,s,0,mix(-9,20,u),RL)
    if 'st' not in BY:
        BY['T']=TB; V=netting(); zs=V[(abs(V[:,0])<.15)&(abs(V[:,1]-HP.y)<.10)][:,2].min(); pute(V3(0,HP.y+.02,zs-.030),.32,.42,.068,UP,M3,.03); BY['st']=vhandtak(); t=-1.22
        boks(0,(t+.36)/2,.045,.07,.36-t,.06,M2); ben((0,HP.y+.04,.05),(0,HP.y+.04,zs-.05),.06,M2); boks(0,.34,.025,.44,.06,.045,M2)
        n=V3(0,-math.sin(math.radians(72)),-math.cos(math.radians(72)))
        for S,s in SI: m=an+V3(s*.145,0,0)+n*(AN.z+.014)+V3(0,-.02,.055); pute(m,.115,.27,.022,-n,M3,.008); ben((0,m.y-.01,.06),m+n*.02+V3(-s*.03,0,-.06),.032,M2)
        fortaarn(t,1.36,t+.13,.70)
    D,Fr=retn(-7); y1=(V3(0,HP.y,HP.z)+Fr*.125).y-.050; sh=skuldre(); r=LA*.985+.078; z=.70
    if 'y0' not in BY: BY['y0']=sh.y-math.sqrt(r*r-(sh.z-z)**2-.10**2) if u==0 else -.49
    B=V3(0,mix(BY['y0'],y1,u),z); sett(BY['st'],B,(0,-1,0),(0,0,1)); kabel_til(B-V3(0,.17,0)); loft((B.y-BY['y0'])*.75)
    for S,s in SI: tak(S,B+V3(s*.068,0,0),UP,V3(-s,0,0),V3(s*.85,.5,-.7),t=V3(-s*.45,-1,.0))
    p.up()
def roingmaskin(u):
    RL=mix(5,3,u); HP=V3(0,.10,AN.z+LS*1.05); kropp0(RL,HP,look=0)
    for S,s in SI: p.leg(S,V3(s*.215,HP.y-LL*.90,AN.z),(s*.24,-1,.5),(s*.30,-1,0)); skulder(S,s,0,mix(-9,20,u),RL)
    GX=.235; zg=HP.z+.62*TB; Pv=V3(0,-.17,.17); sh=skuldre(); r=LA*.985+.076
    if 'st' not in BY:
        BY['st']=1; maal(5,HP); zs=HP.z+BY['sete']+.004; f=HP.y-BY['bryst'](.72)*1.0-.72*TB*math.sin(math.radians(5)); pute(V3(0,HP.y+.01,zs-.036),.34,.34,.068,UP,M3,.03); pute(V3(0,f-.036,HP.z+.70*TB),.26,.30,.07,V3(0,1,.06),M3,.03)
        t=-1.02; boks(0,(t+.24)/2,.045,.06,.24-t,.05,M2); ben((0,HP.y,.05),(0,HP.y,zs-.05),.06,M2); boks(0,.22,.025,.44,.06,.045,M2); ben((0,f-.10,.05),(0,f-.10,HP.z+.70*TB),.05,M2); boks(0,f-.08,HP.z+.70*TB,.05,.06,.05,M2)
        BY['ty']=t-.06; taarn(1.50); boks(0,Pv.y,Pv.z,.78,.06,.06,M2); boks(0,Pv.y,.10,.05,.05,.12,M2); BY['zg']=zg; BY['y0']=sh.y-math.sqrt(r*r-(sh.z-zg)**2-(GX-abs(p.head('upperarm01.L').x))**2) if u==0 else -.42; L=[]
        BY['R']=math.hypot(zg-Pv.z,BY['y0']-Pv.y); BY['f0']=math.atan2(-(BY['y0']-Pv.y),zg-Pv.z)
        R=BY['R']
        for s in(1,-1):
            syl((s*.37,Pv.y,Pv.z),(s*.47,Pv.y,Pv.z),.034,M1,.004)
            L+=[ben((s*.435,0,-.03),(s*.435,0,R+.09),.046,M2),syl((s*(GX-.004),0,R+.075),(s*.44,0,R+.075),.0150,M1,.003),syl((s*GX,0,R+.080),(s*GX,0,R-.070),.0165,M3,.004)]
        BY['arm']=samle(L)
    y1=HP.y-.125; f1=math.asin(-(y1-Pv.y)/BY['R']); f=mix(BY['f0'],f1,u); M=Matrix.Rotation(f,3,'X'); BY['arm'].matrix_world=Matrix.Translation(Pv)@M.to_4x4(); loft(.26*u); ax=M@UP
    for S,s in SI: tak(S,Pv+M@V3(s*GX,0,BY['R']),ax,V3(-s,0,0),V3(s*.5,.5,-.8),t=V3(0,-1,0))
    p.up()
# ---------- foroverbøyd
def staa_(RL,maal_,paa='hofte',fx=.13,toe=.22,kn=.25,look=None,fy=(0,0)):
    nullstill(); p.rot('root',(1,0,0),RL*.94); spine(p,RL,look=RL-14 if look is None else look); p.move(maal_-(hofte() if paa=='hofte' else skuldre())); 
    for i,(S,s) in enumerate(SI): p.leg(S,V3(s*fx,AN.y+fy[i],AN.z+.005),(s*kn,-1,.1),(s*toe,-1,0))
    return hofte(),skuldre()
def hoyde(y,k=.965): return AN.z+math.sqrt(((LL+LS)*k)**2-(y-AN.y)**2)
def stangroing(u):
    RL=76; hy=.345; h,sh=staa_(RL,V3(0,hy,hoyde(hy,.955)),fx=.135); [skulder(S,s,0,mix(-8,20,u),RL) for S,s in SI]; D,Fr=retn(RL)
    if 'T' not in BY: maal(RL,h)
    G=.31; sh=skuldre(); r=LA*.985; hd=V3(0,.06,-1).normalized(); pm=V3(0,1,.06).normalized(); off=hd*.078+pm*.022; x=G-abs(p.head('upperarm01.L').x); a=V3(0,sh.y+.005,0); 
    if 'z0' not in BY: BY['z0']=sh.z-math.sqrt(r*r-x*x)-.076; BY['ya']=a.y
    q=h+D*.36*TB+Fr*(BY['bryst'](.40)+.020); b=V3(0,mix(BY['ya'],q.y-.055,u)-.030*math.sin(math.pi*u),mix(BY['z0'],q.z,u))
    for S,s in SI: w=b+V3(s*G,0,0)-off; p.arm(S,w,albue(S,w,(s*.55,.5,1),(0,0,-1)),hand=hd,palm=pm,curl=1); tommel(S,hd,pm)
    p.up(); flytt(b)
if OV in('manualroing',): DB=[manual()]
if OV in('brystroing','shrugs'): DB=[manual(),manual()]
def manualroing(u):
    RL=66; hy=.30; h,sh=staa_(RL,V3(0,hy,hoyde(hy,.95)),fx=.135,fy=(-.02,.36)); skulder('R',-1,0,mix(-9,20,u),RL); D,Fr=retn(RL)
    if 'T' not in BY:
        maal(RL,h); boks(.175,-.71,BZ-.035,.29,1.10,.07,M3,.03)
        for y in(-1.10,-.36): boks(.175,y,.20,.05,.05,.36,M2); boks(.175,y,.02,.40,.06,.04,M2)
    a=p.head('upperarm01.L'); w=V3(a.x+.005,a.y-.045,BZ+.034); p.arm('L',w,(.6,.8,.1),hand=(.05,-1,-.05),palm=(0,0,-1),curl=0); flat('L',1,(.05,-1,0))
    a=p.head('upperarm01.R'); r=LA*.985+.076; 
    if 'g0' not in BY: BY['g0']=V3(a.x-.03,a.y,a.z-r) if u==0 else V3(-.2,-.1,.4)
    q=h+D*.20*TB; G=V3(mix(BY['g0'].x,-.262,u),mix(BY['g0'].y,q.y-.035,u),mix(BY['g0'].z,q.z-.055,u))+V3(-.045,-.075,0)*math.sin(math.pi*u); ax=V3(0,1,mix(0,.10,u)); tak('R',G,ax,V3(1,0,0),V3(-.25,.6,1),t=V3(0,-.12,-1)); sett(DB[0],G,ax); p.up()
def brystroing(u):
    RL=51; HP=V3(0,.0,.735); kropp0(RL,HP,look=RL-14); D,Fr=retn(RL); r=(LL+LS)*.985; az=BY.get('az',.12); ank=V3(0,math.sqrt(r*r-(HP.z-az)**2),az)
    for S,s in SI:
        p.leg(S,ank+V3(s*.13,0,0),(s*.12,-1,-.3),(s*.12,-1,-.8)); Q=RX(42); flatfot(S,s,Q)
        for f in range(1,6): t=p.pb[f'toe{f}-1.{S}'].bone; p.aim(f'toe{f}-1.{S}',RX(8)@(t.tail_local-t.head_local).normalized(),side=UP,restside=(0,0,1))
        skulder(S,s,0,mix(-8,20,u),RL)
    if 'az' not in BY: BY['az']=az-flate(lambda c:c.y>.25 and c.z<.3,min)+.001; return brystroing(u)
    if 'T' not in BY:
        kropp0(RL,HP); maal(RL,HP); f=max(BY['bryst'](a,.05) for a in(.35,.55,.75))-.008; pute(HP+D*.30+Fr*(f+.035),.27,.72,.07,Fr,M3,.03); c=lambda a,k=.085:HP+D*a+Fr*(f+k); ben(c(0),c(.56),.045,M2)
        yf=c(.50).y-.05; yb=c(.0).y+.08; ben((0,yf,.05),c(.50),.05,M2); ben((0,yb,.05),c(.04),.05,M2); boks(0,(yf+yb)/2,.05,.05,yb-yf,.045,M2); boks(0,yf,.025,.56,.06,.045,M2); boks(0,yb,.025,.26,.06,.045,M2)
        return brystroing(u)
    sh=skuldre(); R=LA*.985+.076; GX=.235
    if 'g0' not in BY: BY['g0']=V3(GX,sh.y,sh.z-math.sqrt(R*R-(GX-abs(p.head('upperarm01.L').x))**2))
    q=HP+D*.42*TB; g1=V3(.265,q.y,q.z-.045)
    for i,(S,s) in enumerate(SI): G=BY['g0'].lerp(g1,u); G=V3(s*G.x,G.y,G.z); ax=V3(0,1,mix(0,-.12,u)); tak(S,G,ax,V3(-s,0,0),V3(s*.4,.6,1),t=V3(0,-.05,-1)); sett(DB[i],G,ax)
    p.up()
def tbar(u):
    RL=52; hy=.30; h,sh=staa_(RL,V3(0,hy,hoyde(hy,.95)),fx=.20,toe=.25); [skulder(S,s,0,mix(-8,20,u),RL) for S,s in SI]; D,Fr=retn(RL); sh=skuldre(); Pv=V3(0,1.30,.185); H=.105
    if 'T' not in BY:
        maal(RL,h); r=LA*.985+.074; gz=sh.z-math.sqrt(r*r-.10**2); gy=sh.y+.02; q=V3(0,gy,gz)-Pv; BY['R']=q.length; BY['f0']=math.atan2(q.z,-q.y)
        k=h+D*.62*TB+Fr*(BY['bryst'](.62)+.045)-Pv; BY['f1']=math.atan2(k.z,-k.y); R=BY['R']; L=[syl((0,.03,-H),(0,-R-.50,-H),.0145,M1,.003),syl((0,-R-.20,-H),(0,-R-.52,-H),.024,M1,.003),syl((0,-R-.215,-H),(0,-R-.265,-H),.165,M2,.008),syl((0,-R-.268,-H),(0,-R-.305,-H),.125,M2,.006)]
        for s in(1,-1):
            L.append(syl((s*.075,-R-.106,0),(s*.075,-R+.106,0),.0155,M3,.003))
            for y in(-.100,.100): L.append(syl((s*.075,-R+y,0),(0,-R+y,-H+.004),.0085,M1))
        BY['arm']=samle(L); boks(0,1.33,.03,.22,.22,.05,M2,.012); boks(0,1.30,.07,.05,.06,.07,M2)
    f=mix(BY['f0'],BY['f1'],u); M=Matrix.Rotation(-f,3,'X'); BY['arm'].matrix_world=Matrix.Translation(Pv+M@V3(0,0,0))@M.to_4x4()
    for S,s in SI: tak(S,Pv+M@V3(s*.075,-BY['R'],0),M@V3(0,1,0),V3(-s,0,0),V3(s*.9,.6,.8),t=V3(-s*.45,0,-1))
    p.up()
def omvendtroing(u):
    ZB=.98; G=.31
    def bro(b):
        r=math.radians(b); D=V3(0,math.cos(r),math.sin(r)); ank=V3(0,-.86,.09); kropp0(-(90-b),ank+D*(LL+LS)*.997,look=-(90-b)+8,k=1.0)
        for S,s in SI: p.leg(S,ank+V3(s*.075,0,0),(0,-.1,1),(s*.10,-.05,1)); flatfot(S,s,Matrix.Rotation(math.radians(s*-8),3,'Y')@RX(-(76-b)))
        z=flate(lambda c:c.y<-.70,min); p.move((0,0,.002-z)); return skuldre()
    if 'b0' not in BY:
        r=LA*.985+.078; lo,hi=6,50
        for _ in range(9):
            m=(lo+hi)/2; sh=bro(m); V=netting()-np.array(hofte()); q=retn(-(90-m)); al=V@np.array(q[0]); fr=V@np.array(q[1]); c=fr[(abs(V[:,0])<.06)&(abs(al-.80*TB)<.02)].max(); k=hofte()+q[0]*.80*TB+q[1]*(c+.020)
            lo,hi=(m,hi) if k.z<ZB else (lo,m)
        BY['b1']=m; BY['yb']=k.y; lo,hi=2,m
        for _ in range(9):
            m=(lo+hi)/2; sh=bro(m); d=math.sqrt((sh.y-BY['yb'])**2+(ZB-sh.z)**2+(G-.17)**2); lo,hi=(m,hi) if d>r+.022 else (lo,m)
        BY['b0']=m; stang_=syl((-.66,BY['yb'],ZB),(.66,BY['yb'],ZB),.0145,M1)
        for s in(1,-1): boks(s*.62,BY['yb'],.56,.06,.06,1.12,M2); boks(s*.62,BY['yb'],.025,.08,.70,.05,M2); boks(s*.62,BY['yb']-.045,ZB-.030,.05,.05,.03,M2,.006)
        l=bpy.data.lights.new('lav','AREA'); l.energy=22; l.size=1.4; k=bpy.data.objects.new('lav',l); sc.collection.objects.link(k); k.location=(1.5,2.4,.30); k.rotation_euler=(V3(0,.2,.6)-k.location).to_track_quat('-Z','Y').to_euler()
    b=mix(BY['b0'],BY['b1'],u); bro(b); RL=-(90-b); [skulder(S,s,0,mix(-6,20,u),RL) for S,s in SI]; D,Fr=retn(RL)
    for S,s in SI: tak(S,V3(s*G,BY['yb'],ZB),(1,0,0),V3(0,-1,.25),V3(s*.6,0,0)-Fr-D*.5,t=(V3(0,0,1)*.6+Fr*.4))
    p.up()
def strakenedtrekk(u):
    RL=mix(24,16,u); hy=.05; h,sh=staa_(RL,V3(0,hy,hoyde(hy,.975)),fx=.11,toe=.15,look=mix(6,10,u)); D,Fr=retn(RL)
    if 'st' not in BY: BY['st']=latstang(.27); t=-1.12; fortaarn(t,2.02,-.80,1.93); boks(0,-.90,.020,.40,.44,.038,M2)
    [skulder(S,s,mix(12,-3,u),mix(-4,6,u),RL) for S,s in SI]; sh=skuldre(); ax=abs(p.head('upperarm01.L').x); G=.20; R=math.sqrt(LO1**2+LU**2+2*LO1*LU*math.cos(math.radians(17)))+.074; a=math.radians(mix(12,-77,u)); d=V3(0,-math.cos(a),math.sin(a)); B=V3(0,sh.y,sh.z)+d*math.sqrt(R*R-(G-ax)**2)
    v=(BY['trinse']-B).normalized(); sett(BY['st'],B,v,(0,1,0) if abs(v.y)<.7 else UP); kabel_til(B+v*.05)
    if 'l0' not in BY: BY['l0']=(BY['trinse']-B).length if u==0 else .5
    loft(max(0,(BY['trinse']-B).length-BY['l0'])*.40); pm=V3(0,-math.sin(a),-math.cos(a))
    for S,s in SI: tak(S,B+V3(s*G,0,0),(1,0,0),pm,V3(s*1,0,0)-pm*.25)
    p.up()
# ---------- markløft og shrugs
def mark(u):
    G=.285; RL=mix(71,60,st01(u/.42)) if u<.42 else mix(60,-1,st01((u-.42)/.58)*.35+(u-.42)/.58*.65); k=u; hd=V3(0,0,-1); pm=V3(0,1,0); off=hd*.078+pm*.022; yb=AN.y-.092; z0=.225; r=LA*.99; x=G-.1706
    sz=math.sqrt(r*r-x*x)+.078; z1=AN.z+(LL+LS)*.992+TB-sz-.012; sy=yb-.030+st01((u-.30)/.70)*.135; 
    D,Fr=retn(RL); z=mix(z0,z1,u); sh=V3(0,sy,z+math.sqrt(sz*sz-(sy-yb-.022)**2)); hz=(sh-D*TB); mx=AN.z+(LL+LS)*.996
    h,_=staa_(RL,sh,'skulder',fx=.115,toe=.16,kn=.16,look=mix(RL-26,0,u)); b=V3(0,yb,z); BY['info']=(h.z,mx)
    for S,s in SI: w=b+V3(s*G,0,0)-off; p.arm(S,w,(s*.5,1,0),hand=hd,palm=pm,curl=1); tommel(S,hd,pm)
    p.up(); flytt(b)
def shrugpos(u):
    h,sh=staa_(3,V3(0,AN.y+.012,AN.z+(LL+LS)*.990),fx=.10,toe=.18,look=0); sh0=skuldre(); [skulder(S,s,mix(-3,23,u),mix(0,4,u),3) for S,s in SI]
def shrugs(u):
    shrugpos(u)
    for i,(S,s) in enumerate(SI):
        a=p.head('upperarm01.'+S); d=V3(s*.17,-.02,-1).normalized(); G=a+d*(LA*.995+.075); ax=V3(0,1,0); tak(S,G,ax,V3(-s,0,0),V3(s*.3,1,0)); sett(DB[i],G,ax)
    p.up()
def shrugsstang(u):
    shrugpos(u); G=.265; a=p.head('upperarm01.L'); r=LA*.995; y=-.150; hd=V3(0,-.10,-1).normalized(); pm=V3(0,1,-.10).normalized(); off=hd*.078+pm*.022; w=y-off.y; z=a.z-math.sqrt(r*r-(G-a.x)**2-(w-a.y)**2); b=V3(0,y,z+off.z)
    for S,s in SI: w=b+V3(s*G,0,0)-off; p.arm(S,w,(s*.4,1,0),hand=hd,palm=pm,curl=1); tommel(S,hd,pm)
    p.up(); flytt(b)
# ---------- rygghev
def rygghev(u):
    A=46; ra=math.radians(A); BD=V3(0,-math.sin(ra),math.cos(ra)); HP=V3(0,0,.86); RL=mix(A-1,114,u); nullstill(); p.rot('root',(1,0,0),mix(A,A+58,u)); p.move(HP-hofte()); spine(p,RL,look=RL-8); p.move(HP-hofte()); ank=HP-BD*(LL+LS)*.992; F0=V3(0,-BD.z,BD.y)
    for S,s in SI: p.leg(S,ank+V3(s*.10,0,0),(s*.05,-1,-.6),(s*.12,-1,-.6)); flatfot(S,s,RX(A-6))
    D,Fr=retn(RL)
    if 'st' not in BY:
        BY['st']=1; V=netting()-np.array(HP); al,ut=V@np.array(BD),V@np.array(F0); f=ut[(abs(al+.20)<.05)&(abs(V[:,0]-.10)<.05)].max()-.010; c=HP-BD*.205+F0*(f+.040)
        for s in(1,-1): m=c+V3(s*.105,0,0); pute(m,.185,.22,.08,F0,M3,.032)
        g=c+F0*.065; pute(g,.30,.10,.05,F0,M2); foot=ank+BD*0-F0*0; n=RX(A-6)@UP; pl=ank-n*(AN.z+.014)+(RX(A-6)@V3(0,-1,0))*.06; pute(pl,.42,.30,.025,n,M3,.008)
        b=ut[(abs(al+(LL+LS)*.90)<.03)].min(); R=HP-BD*(LL+LS)*.90+F0*(b-.046); 
        for s in(1,-1): syl(R+V3(s*.04,0,0),R+V3(s*.20,0,0),.048,M3,.014)
        syl(R-V3(.235,0,0),R+V3(.235,0,0),.013,M1); q=pl-n*.03
        for s in(1,-1): ben(R+V3(s*.225,0,0),V3(s*.225,q.y+.02,q.z-.02),.032,M2)
        ben((0,q.y+.03,.05),q,.055,M2); ben((0,g.y-.10,.05),g,.055,M2); ben(V3(0,q.y,q.z-.02),g-BD*.02,.05,M2); boks(0,(q.y+g.y-.10)/2,.045,.055,abs(q.y-g.y)+.16,.05,M2); boks(0,q.y+.05,.025,.52,.06,.045,M2); boks(0,g.y-.12,.025,.52,.06,.045,M2)
    sh=skuldre()
    for S,s in SI:
        w=sh-D*(.125 if s>0 else .150)+Fr*(.155 if s>0 else .185)+V3(-s*.030,0,0); hd=(V3(-s*.85,0,0)+D*.60-Fr*.12).normalized(); p.arm(S,w,V3(s*.8,0,0)-D*.75+Fr*.35,hand=hd,palm=-Fr,curl=.12)
    p.up()

# Med armene over hodet blåser den volumbevarende bøyingen opp siden av ryggen. Vanlig bøying gir en jevn V-form
if OV in('nedtrekk','nedtrekksmal','nedtrekkunder','strakenedtrekk','pullup','chinup','ringpull'): o.modifiers['arm'].use_deform_preserve_volume=False
p.biceps=.35 if OV=='chinup' else 0   # andelen av vridningen øverst i overarmen
