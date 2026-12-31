# Hjemmeøvelsene. Leses av anim.py etter mage.py, og bruker hjelpefunksjonene fra de andre filene.
def hengarm(S,s,d,f=.97):
    """armen henger avslappet i retning d"""
    d=Vector(d).normalized(); a=p.head('upperarm01.'+S); p.arm(S,a+d*LA*f,(s*.3,1,0),hand=d,palm=(-s,.2,0),curl=.3)
def kneboyfri(u):
    # armene holdes rett fram hele veien, så de balanserer kroppen
    lean=mix(2,40,u); boy_(u,lean,.80,.170,24,.46,lambda D,Fr:skuldre()-D*mix(.30,.17,u)+Fr*mix(.06,.075,u)); [skulder(S,s,3,-8,lean) for S,s in SI]
    for S,s in SI:
        d=V3(-s*.05,-1,mix(-.03,.10,u)).normalized(); w=p.head('upperarm01.'+S)+d*LA*.982; p.arm(S,w,V3(s*.6,0,-1),hand=d,palm=(0,0,-1),curl=.10)
        undervri(S,d,(V3(0,0,-1)-d*V3(0,0,-1).dot(d)).normalized())
    p.up()
def splittboy(u):
    # begge føttene står i ro. Høyre bein er foran og jobber, nærmest kamera
    X=.095; kz=.085; vL=mix(34,60,u); tb=V3(X,.50,0); aL=ankel('L',tb,0,vL); aL1=ankel('L',tb,0,60); ky=aL1.y-math.sqrt(LS**2-(aL1.z-kz)**2); hz1=kz+LL*math.cos(math.radians(3)); hy1=ky-LL*math.sin(math.radians(3)); fy=hy1-LL*.93
    if 'h0' not in BY:
        a0=ankel('L',tb,0,34); aR=V3(-X,fy,AN.z); y=(a0.y+aR.y)/2-.02; BY['h0']=(y,min(a0.z+math.sqrt(((LL+LS)*.975)**2-(a0.y-y)**2),AN.z+math.sqrt(((LL+LS)*.985)**2-(aR.y-y)**2)))
    hy=mix(BY['h0'][0],hy1,u); hz=mix(BY['h0'][1],hz1,u); kropp(mix(2,8,u),V3(0,hy,hz),look=0); beinet('L',aL,(.08,-1,-.05),3,vL); beinet('R',V3(-X,fy,AN.z),(-.08,-1,0),-5)
    for S,s in SI: hengarm(S,s,(s*.22,-.03,-1))
    p.up()
def liggebro(th,look=-90):
    """skuldrene ligger i gulvet, og hofta er løftet th grader. gir hofta"""
    RL=-90-th; kropp(RL,V3(0,0,.12),look=look,k=1.0); a=(p.head('spine01')+p.head('spine02'))/2; p.move(V3(0,BY.setdefault('ay0',.30)-a.y,0)); z=flate(lambda c:c.y>.10 and abs(c.x)<.12,min); p.move((0,0,.002-z)); return hofte()
def broarmer():
    for S,s in SI: a=p.head('upperarm01.'+S); w=V3(s*.285,BY.setdefault('wy',a.y-LA*.955),.047); p.arm(S,w,(s*.9,0,-.25),hand=(s*.05,-1,-.05),palm=(0,0,-1),curl=.05); flat(S,s,(.05,-1,0))
def ettbeinsbro(u):
    # høyre bein jobber, nærmest kamera. Venstre lår holdes ved siden av, med strakt kne
    h=liggebro(mix(-.6,23,u)); BY.setdefault('fy',h.y-LL*.80); hr=p.head('upperleg01.R'); k=beinet('R',V3(-.095,BY['fy'],AN.z),(-.04,-.4,1),-5); t=(k-hr).normalized(); g=math.degrees(math.atan2(t.y,-t.z)); strekkbein('L',g,3,.100,2,16); broarmer(); p.up()
def handkle(bx,by):
    """et håndkle som ligger litt bølgete på gulvet"""
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=60,y_subdivisions=40,size=1); q=bpy.context.object
    for v in q.data.vertices: x,y=v.co.x,v.co.y; v.co=(x*bx+.006*math.sin(y*17),y*by+.007*math.sin(x*13),.017+.0022*(math.sin(x*21+y*6)+math.sin(y*25-x*7))*(.4+1.6*max(abs(x),abs(y))))
    w=q.modifiers.new('t','SOLIDIFY'); w.thickness=.007; w.offset=-1; q.data.shade_smooth(); q.data.materials.append(mat('handkle','#a3938a',.95,spec=.1)); return q
def glidecurl(u):
    # hofta holdes oppe hele veien, og hælene glir på et håndkle
    T=.014; h=liggebro(mix(24,9.5,u)); r=LL+LS; vf=-34; az=BY.get('az',.075); fy0=h.y-LL*.80
    if 'st' not in BY: BY['st']=handkle(.46,.30)
    L=mix(0,1,u); dz=h.z-az; ymax=h.y-math.sqrt((r*.978)**2-dz*dz); y=mix(BY.setdefault('y0',fy0),BY.get('y1',ymax),u)
    if u>.999 or 'y1' not in BY: BY['y1']=liggmaal(9.5,az,r); h=liggebro(mix(24,9.5,u)); y=mix(BY['y0'],BY['y1'],u)
    for S,s in SI: beinet(S,V3(s*.095,y,az),(s*.04,-.3,1),s*4,vf,None)
    if 'az' not in BY: BY['az']=az-flate(lambda c:c.y<y+.12,min)+T+.001-.004; return glidecurl(u)
    BY['st'].location.y=y+.03; broarmer(); p.up()
def liggmaal(th,az,r): h=liggebro(th); return h.y-math.sqrt((r*.975)**2-(h.z-az)**2)
def pike(u):
    # hofta er høyt. Hodet går ned og litt foran hendene, og hofta følger med fram
    az=BY.get('az',.135); ank=V3(0,.50,az); R=(LL+LS)*.992; hy=-.52; HX=.235; wz=BY.get('wz',.055)
    if 'S0' not in BY:
        T=TB+math.sqrt((LA*.975)**2-(HX-.1706)**2); a=V3(0,hy+.03,wz); v=ank-a; d=v.length; x=(T*T-R*R+d*d)/(2*d); q=math.sqrt(T*T-x*x); e=v.normalized(); n=V3(0,-e.z,e.y); n=n if n.z>0 else -n; H0=a+e*x+n*q; BY['S0']=a+(H0-a)*((T-TB)/T)
    S1=V3(0,hy-.055,.285); sh=BY['S0'].lerp(S1,u); v=sh-ank; d=v.length; x=(R*R-TB*TB+d*d)/(2*d); q=math.sqrt(max(0,R*R-x*x)); e=v.normalized(); n=V3(0,-e.z,e.y); n=n if n.z>0 else -n; H=ank+e*x+n*q; t=sh-H; RL=math.degrees(math.atan2(-t.y,t.z)); RL=RL if RL>0 else RL+360
    kropp(RL,H,look=mix(RL+2,RL-26,u),k=1.0); g=ank-H; ga=math.degrees(math.atan2(g.y,-g.z))
    for S,s in SI: beinet(S,ank+V3(s*.095,0,0),RX(ga)@V3(0,-1,0),s*3,mix(48,56,u),12)
    if 'az' not in BY: BY['az']=az-flate(lambda c:c.y>.25,min)+.005; del BY['S0']; return pike(u)
    hd=V3(-.06,-1,-.05)
    for S,s in SI: skulder(S,s,mix(16,6,u),0,RL)
    for S,s in SI: p.arm(S,V3(s*HX,hy+.03,wz),V3(s*.80,.75,.30),hand=(s*hd.x,hd.y,hd.z),palm=(0,0,-1),curl=0); flat(S,s,hd)
    if 'wz' not in BY: V=netting(); hv=vekt_i_mesh(('wrist','finger','metacarpal')); BY['wz']=wz-V[hv][:,2].min()+.001; del BY['S0']; return pike(u)
    p.up()
def ryggstrekk(u):
    L=[mix(90,x,u) for x in(88,81,73,66,60)]; HP=V3(0,0,BY.get('z',.12)); krum(90,L,HP,mix(84,62,u)); [skulder(S,s,0,mix(0,12,u),L[4]) for S,s in SI]
    for S,s in SI: strekkbein(S,90.5,1,.075,2,64)
    if 'z' not in BY: BY['z']=.122-flate(lambda c:c.y>-.60,min); return ryggstrekk(u)
    D,Fr=retn(L[4])
    for S,s in SI: a=p.head('upperarm01.'+S); d=(-D+V3(s*.24,0,0)-Fr*mix(-.02,.10,u)).normalized(); w=a+d*LA*.97; w.z=max(w.z,.050); p.arm(S,w,V3(s*1,0,.3),hand=d,palm=V3(-s*.25,0,0)+Fr,curl=.12)
    p.up()
if OV=='gulvpress': DB=[manual(),manual()]
def gulvpress(u):
    HP=V3(0,0,BY.get('z',.12)); krum(-90,FLAT,HP,-90)
    if 'z' not in BY: BY['z']=.12+ned_paa_gulvet(.02); return gulvpress(u)
    bøydebein(0); sh=skuldre(); a=math.radians(52); ez=.050; e=V3(p.head('upperarm01.L').x+LO1*math.sin(a)*.985,sh.y-LO1*math.cos(a)*.985,ez); manualpress(u,sh,V3(e.x-.012,e.y,ez+LU+.074),V3(.185,sh.y-.02,toppunkt(sh,.185)),RX(0),mm=30); p.up()
if OV=='kbpress': DB=[kettlebell(.088)]
def kbpress(u):
    # høyre arm presser. Kettlebellen ligger mot utsiden av underarmen, og hånda dreier fram på veien opp
    staa(mix(0,-1,u),look=0,fx=.125); skulder('R',-1,mix(2,24,u),0); a=p.head('upperarm01.R')
    G0=V3(a.x+.012,a.y-.175,a.z-.005); r=LA*.982+.076
    if 'G1' not in BY: skulder('R',-1,24-mix(2,24,u),0); b=p.head('upperarm01.R'); BY['G1']=b+V3(-.02,-.02,1).normalized()*r; BY['a0']=1; return kbpress(u)
    G=G0.lerp(BY['G1'],u)+V3(-.045,0,0)*bue(u); f=math.radians(mix(12,84,st01(u*1.1))); pm=V3(math.cos(f),-math.sin(f),0); ax=V3(math.sin(f),math.cos(f),0)
    h,P=grip('R',G,ax,pm,mot((-.30,-.45,-1),(-1,-.25,-.2),u),t=(0,0,1),vri=0); W=p.head('wrist.R'); q=(p.head('lowerarm01.R')-W).normalized(); n=(-P-q*(-P).dot(q)).normalized(); b=q*.50+n*.866; sett(DB[0],G,-b,h)
    hengarm('L',1,(.24,-.04,-1)); p.up()
p.biceps={'kbpress':.35,'pike':.35}.get(OV,p.biceps)
if OV in('pike','ryggstrekk','kbpress'): o.modifiers['arm'].use_deform_preserve_volume=False
