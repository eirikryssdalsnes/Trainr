# python3 anim.py <ovelse> <mappe> <res> <samples> <bilder: alle|0,17,35>
import sys
OV,UTM,RESA,SMPA,BI=sys.argv[1:6]
MUS={'beinpress':('forside,sete','innside'),'kneboy':('forside,sete,innside','korsrygg'),'benk':('bryst','fremreskulder,triceps'),'kabelrotasjon':('skramage','mage'),
     **dict.fromkeys(('benkmanual','skra','skrastang','decline','brystpress','skramaskin','pushup'),('bryst','fremreskulder,triceps')),**dict.fromkeys(('pecdeck','kabelflyes','kabelflyesned','flyes'),('bryst','fremreskulder')),
     'pullover':('bryst','bredrygg'),
     **dict.fromkeys(('nedtrekk','nedtrekksmal','pullup','ringpull'),('bredrygg','ovrerygg,biceps')),**dict.fromkeys(('nedtrekkunder','chinup'),('bredrygg,biceps','ovrerygg')),
     **dict.fromkeys(('roing','roingmaskin','manualroing','brystroing','omvendtroing'),('bredrygg,ovrerygg','biceps,bakreskulder')),**dict.fromkeys(('stangroing','tbar'),('bredrygg,ovrerygg','biceps,bakreskulder,korsrygg')),
     'strakenedtrekk':('bredrygg',''),'mark':('korsrygg,sete','bakside,forside,ovrerygg,underarm'),'rygghev':('korsrygg,bakside','sete'),**dict.fromkeys(('shrugs','shrugsstang'),('ovrerygg','')),
     'frontboy':('forside,sete','innside,korsrygg'),**dict.fromkeys(('goblet','utfall','bulgarsk'),('forside,sete','innside')),'stepup':('sete,forside','innside'),**dict.fromkeys(('rumensk','ettbeinsrdl'),('bakside,sete','korsrygg')),
     'sumomark':('sete,korsrygg','forside,bakside,innside,ovrerygg,underarm'),'trapbar':('sete,korsrygg','forside,bakside,ovrerygg,underarm'),'kbsving':('sete,bakside','korsrygg'),**dict.fromkeys(('hipthrust','seteloft'),('sete','')),'nordic':('bakside',''),**dict.fromkeys(('tahev','tahevsitt','tahevpress'),('legger','')),
     **dict.fromkeys(('smithboy','hack'),('forside,sete','innside')),**dict.fromkeys(('setekabel','abduksjon'),('sete','')),'legextension':('forside',''),**dict.fromkeys(('legcurl','legcurlsitt'),('bakside','')),'adduksjon':('innside',''),
     **dict.fromkeys(('skulder','militar','skuldermaskin','arnold'),('fremreskulder,sideskulder','triceps,ovrerygg')),**dict.fromkeys(('sidehev','sidehevkabel'),('sideskulder','fremreskulder,ovrerygg')),'fronthev':('fremreskulder','sideskulder'),
     **dict.fromkeys(('omvendtkabel','omvendtmanual','omvendtmaskin','facepull'),('bakreskulder','ovrerygg')),'opptrekk':('sideskulder,ovrerygg','fremreskulder,biceps'),
     # armer.py
     **dict.fromkeys(('sittcurl','curl','stangcurl','kabelcurl','skracurl','scottcurl','konsentrasjon'),('biceps','')),**dict.fromkeys(('hammer','hammerkabel'),('biceps','underarm')),'omvendtcurl':('underarm','biceps'),'handledd':('underarm',''),
     **dict.fromkeys(('triceps','tricepsmanual','tricepskabel','fransk','kickback'),('triceps','')),'smalbenk':('bryst,triceps','fremreskulder'),'benkdips':('triceps','fremreskulder'),
     # mage.py
     **dict.fromkeys(('planke','situps','crunch','kabelcrunch','beinhevheng','knehev','beinhevligg','magehjul','deadbug'),('mage','skramage')),**dict.fromkeys(('sideplanke','russisk','pallof'),('skramage','mage')),'sykkelcrunch':('mage,skramage',''),
     # hjemme.py
     **dict.fromkeys(('kneboyfri','splittboy'),('forside,sete','innside')),'ettbeinsbro':('sete','bakside'),'glidecurl':('bakside','sete'),'pike':('fremreskulder','sideskulder,triceps'),'ryggstrekk':('korsrygg','sete'),'gulvpress':('bryst','fremreskulder,triceps'),'kbpress':('fremreskulder,sideskulder','triceps,ovrerygg'),
     **dict.fromkeys(('diamant','dips'),('bryst,triceps','fremreskulder'))}[OV]
sys.argv=['figur','staa','0','x.png','1',*MUS,SMPA]; exec(open('figur.py').read().split("if __name__=='__main__'")[0])
import os; os.makedirs(UTM,exist_ok=True); NB={'deadbug':50,'sykkelcrunch':40,'russisk':36,'situps':42,'beinhevheng':42,'beinhevligg':38,'knehev':36,'kabelcrunch':34,'magehjul':36}.get(OV,30); RP=int(RESA)
KAM={'beinpress':(-102,16,2.12,(0,-.33,.735)),'kneboy':(-58,8,1.98,(0,.0,.87)),'benk':(-155,42,2.04,(.02,.12,.66)),'kabelrotasjon':(-16,9,2.12,(.44,0,.90)),
     'benkmanual':(-155,42,1.75,(.02,.10,.62)),'flyes':(-155,42,1.80,(.0,.10,.62)),'pullover':(-122,24,1.90,(0,.17,.66)),'skra':(-38,24,1.95,(0,.02,.70)),'skrastang':(-38,24,2.12,(0,.06,.74)),'decline':(-142,32,2.06,(0,.02,.62)),
     'brystpress':(-40,14,1.95,(0,.02,.78)),'skramaskin':(-40,14,2.12,(0,.12,.86)),'pecdeck':(-24,16,1.98,(0,.02,.80)),'kabelflyes':(-18,10,2.42,(0,.38,.92)),'kabelflyesned':(-18,10,2.42,(0,.38,.92)),
     **dict.fromkeys(('nedtrekk','nedtrekksmal','nedtrekkunder'),(148,14,2.28,(0,-.36,.95))),**dict.fromkeys(('pullup','chinup'),(156,8,2.32,(0,0,1.08))),'ringpull':(156,8,2.50,(0,0,1.15)),
     'roing':(138,18,1.98,(0,-.42,.62)),'roingmaskin':(142,16,2.0,(0,-.32,.72)),'stangroing':(142,20,2.05,(0,0,.66)),'manualroing':(-125,20,1.90,(0,-.20,.62)),'brystroing':(142,20,1.75,(0,.0,.62)),'tbar':(138,22,2.1,(0,.30,.60)),
     'omvendtroing':(146,3,1.95,(0,-.05,.62)),'strakenedtrekk':(140,12,2.30,(0,-.42,1.0)),'mark':(145,12,2.15,(0,0,.85)),'rygghev':(132,14,1.95,(0,.05,.72)),'shrugs':(160,8,1.95,(0,0,.88)),'shrugsstang':(155,10,2.1,(0,0,.88)),
     'frontboy':(-52,8,1.98,(0,0,.87)),'goblet':(-48,8,1.98,(0,0,.87)),'utfall':(-112,8,2.0,(0,-.30,.85)),'bulgarsk':(-112,8,2.0,(0,0,.85)),'stepup':(-118,8,2.36,(0,0,1.05)),
     'rumensk':(125,10,2.1,(0,0,.85)),'ettbeinsrdl':(118,10,2.14,(0,.12,.86)),'sumomark':(150,12,2.1,(0,0,.85)),'trapbar':(142,14,2.1,(0,0,.85)),'kbsving':(118,8,2.1,(0,-.1,.85)),'hipthrust':(-70,3,1.7,(0,-.15,.42)),'seteloft':(-60,5,1.68,(0,.03,.29)),'nordic':(118,9,1.85,(0,-.27,.60)),'tahev':(150,4,.95,(0,-.02,.42)),
     'smithboy':(-52,8,2.2,(0,.05,.95)),'hack':(-62,12,2.1,(0,-.02,.74)),'setekabel':(118,9,2.2,(0,-.28,.92)),'legextension':(-55,12,1.95,(0,-.12,.74)),'legcurl':(118,20,1.95,(0,.05,.55)),'legcurlsitt':(-78,5,1.95,(0,-.14,.72)),
     'abduksjon':(138,20,1.8,(0,-.18,.66)),'adduksjon':(-16,24,1.9,(0,-.06,.70)),'tahevsitt':(118,5,1.3,(0,-.41,.42)),'tahevpress':(-98,4,1.4,(0,-.58,1.02)),
     'skulder':(-22,20,2.0,(0,-.03,.79)),'arnold':(-22,20,2.0,(0,-.03,.79)),'militar':(-22,15,2.4,(0,0,1.07)),'skuldermaskin':(-26,18,2.12,(0,.05,.80)),
     'sidehev':(-22,27,2.0,(0,0,.86)),'sidehevkabel':(20,20,2.16,(-.22,-.03,.88)),'fronthev':(-30,23,1.88,(.12,-.19,.86)),'omvendtkabel':(162,20,2.48,(.13,-.39,.95)),'omvendtmanual':(158,36,1.8,(0,0,.68)),'omvendtmaskin':(148,18,2.1,(0,-.25,.80)),'facepull':(148,6,2.3,(0,-.43,.95)),'opptrekk':(-28,25,2.05,(0,0,.86)),
     # armer.py
     'hammer':(-38,10,1.75,(0,-.05,.66)),'sittcurl':(-38,10,1.75,(0,-.05,.66)),'curl':(-25,8,1.95,(0,0,.88)),'stangcurl':(-24,8,2.0,(0,0,.88)),'omvendtcurl':(-32,12,2.0,(0,0,.88)),'kabelcurl':(-50,10,2.15,(0,-.42,.94)),'hammerkabel':(-48,10,2.15,(0,-.44,.94)),
     'skracurl':(-42,14,1.85,(0,.05,.66)),'scottcurl':(-26,24,1.85,(.02,-.14,.64)),'konsentrasjon':(24,12,1.6,(0,-.15,.58)),'handledd':(-32,30,1.05,(0,-.40,.56)),
     'triceps':(128,10,2.3,(0,-.40,1.0)),'tricepskabel':(-60,8,2.4,(0,.20,1.02)),'tricepsmanual':(-66,10,1.9,(0,.0,.80)),'fransk':(-38,28,1.95,(-.03,.14,.66)),'smalbenk':(-38,28,2.1,(0,.10,.66)),'kickback':(-76,30,1.75,(0,.02,.62)),'benkdips':(-134,18,1.65,(0,-.12,.60)),
     # mage.py
     'planke':(-48,1,1.62,(0,.0,.26)),'sideplanke':(-14,9,1.95,(-.02,0,.32)),**dict.fromkeys(('situps','crunch'),(-58,24,1.62,(0,.12,.33))),'beinhevligg':(-60,20,2.0,(0,-.05,.46)),'deadbug':(-66,20,2.2,(0,.10,.38)),'sykkelcrunch':(-62,20,1.8,(0,-.12,.30)),'russisk':(-34,28,1.45,(0,-.12,.36)),
     **dict.fromkeys(('beinhevheng','knehev'),(-46,9,2.55,(0,-.10,1.14))),'magehjul':(-62,2,2.2,(0,-.42,.42)),'kabelcrunch':(-62,7,2.35,(0,-.38,.98)),'pallof':(-36,9,2.15,(.38,-.10,.90)),
     # hjemme.py
     'kneboyfri':(-52,8,1.98,(0,-.10,.87)),'splittboy':(-112,8,1.95,(0,.02,.84)),'ettbeinsbro':(-60,7,1.75,(0,-.05,.32)),'glidecurl':(-72,3,1.95,(0,-.06,.32)),'pike':(-34,4,1.62,(0,-.12,.44)),'ryggstrekk':(138,38,1.8,(0,.06,.12)),'gulvpress':(-140,38,1.75,(0,.14,.34)),'kbpress':(-24,14,2.4,(0,0,1.07)),
     'pushup':(-35,4,1.45,(0,.06,.30)),'diamant':(-35,4,1.45,(0,.06,.30)),'dips':(-55,8,2.1,(0,.02,.93))}[OV]
if os.environ.get('KAMV'): KAM=eval(os.environ['KAMV'])
VINKEL=KAM[0]; p,o=lag_figur(); lys(); gulv()
def kam(az,el,sk,mal):
    c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=sk; k=bpy.data.objects.new('c',c); sc.collection.objects.link(k); sc.camera=k; a,e=math.radians(az),math.radians(el); m=Vector(mal)
    k.location=m+5*Vector((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e))); k.rotation_euler=(m-k.location).to_track_quat('-Z','Y').to_euler(); sc.render.resolution_x=sc.render.resolution_y=RP
kam(*KAM)
M1,M2,M3=mat('s1','#8d827b',.35,spec=.5),mat('s2','#3a302c',.6),mat('s3','#4a403c',.8)
def boks(x,y,z,dx,dy,dz,m,b=.012):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z)); q=bpy.context.object; q.scale=(dx,dy,dz); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); f=q.modifiers.new('b','BEVEL'); f.width=b; f.segments=4; q.data.materials.append(m); q.data.shade_smooth(); q.modifiers.new('w','WEIGHTED_NORMAL'); return q
def ror(r,m):
    bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=r,depth=1); q=bpy.context.object; q.data.shade_smooth(); q.data.materials.append(m); q.modifiers.new('e','EDGE_SPLIT'); return q
def strekk(q,a,b): a,b=Vector(a),Vector(b); q.location=(a+b)/2; q.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler(); q.scale=(1,1,(b-a).length)
def nullstill():
    for b in p.pb: b.matrix_basis=Matrix.Identity(4)
    p.up()
mix=lambda a,b,u:a+(b-a)*u
def flate(vel,f):
    dg=bpy.context.evaluated_depsgraph_get(); e=o.evaluated_get(dg); me=e.to_mesh(); r=f(v.co[2] for v in me.vertices if vel(v.co)); e.to_mesh_clear(); return r
AN=p.pb['foot.L'].bone.head_local.copy()
if OV in('kneboy','benk','skrastang','decline','stangroing','mark','shrugsstang','frontboy','rumensk','sumomark','hipthrust','smithboy'):
    ST=stang(Vector((0,0,0)),(M1,M2),r=.15 if OV=='hipthrust' else .225); S0=[Vector(q.location) for q in ST]
    def flytt(b):
        for q,l in zip(ST,S0): q.location=l+Vector((0,b.y,b.z))
def kneboy(u):
    lean=mix(2,41,u); kn=p.L('lowerleg01.L','lowerleg02.L'); th=p.L('upperleg01.L','upperleg02.L'); hz=mix(AN.z+(kn+th)*.992,AN.z+kn*.80,u); hy=AN.y; mf=AN.y-.055
    nullstill(); p.rot('root',(1,0,0),lean*.92); 
    for i in range(3):
        hip=(p.head('upperleg01.L')+p.head('upperleg01.R'))/2; p.move(Vector((0,hy,hz))-hip); spine(p,lean,look=mix(0,6,u)); 
        c7=p.head('neck01'); a=(c7-p.head('spine03')).normalized(); bk=Vector((0,a.z,-a.y)); bk=bk if bk.y>0 else -bk; bar=c7+bk*.060-a*.035; bar.x=0; hy+=mf-bar.y
    bar.y=mf
    hip=(p.head('upperleg01.L')+p.head('upperleg01.R'))/2; p.move(Vector((0,hy,hz))-hip); 
    for S,s in(('L',1),('R',-1)):
        p.leg(S,Vector((s*.165,AN.y,AN.z)),(s*.42,-1,.25),(s*.36,-1,0))
        g=lean-41; ro=Matrix.Rotation(math.radians(-g),3,'X') if False else Matrix.Rotation(math.radians(g),3,'X')
        p.arm(S,bar+Vector((s*.37,0,0))+ro@Vector((0,.045,-.075)),Vector((s*.25,mix(.55,1,u),-1.1)),hand=ro@Vector((-s*.12,-.35,.9)),palm=ro@Vector((0,-1,-.35)),curl=1)
    p.up(); flytt(bar)
BZ=.44
if OV=='benk':
    boks(0,.10,BZ-.035,.29,1.22,.07,M3,.03)
    for y in(-.36,.56): boks(0,y,.20,.05,.05,.36,M2); boks(0,y,.02,.44,.06,.04,M2)
    LO=[None]
def benk(u):
    nullstill(); p.rot('root',(1,0,0),-90); spine(p,-90,look=-90)
    sh=(p.head('upperarm01.L')+p.head('upperarm01.R'))/2; p.move(Vector((0,.30,.56))-sh)
    if LO[0] is None:
        bak=flate(lambda c:abs(c.x)<.10 and -.10<c.y<.34,min); LO[0]=BZ-bak-.004; p.move((0,0,LO[0])); ys=.30-.125; LO.append(flate(lambda c:abs(c.x)<.06 and abs(c.y-ys)<.02,max))
    else: p.move((0,0,LO[0]))
    sh=(p.head('upperarm01.L')+p.head('upperarm01.R'))/2; hip=(p.head('upperleg01.L')+p.head('upperleg01.R'))/2; G=.36; R=(p.L('upperarm01.L','upperarm02.L')+p.L('lowerarm01.L','lowerarm02.L'))*.985
    hd=Vector((0,.10,1)).normalized(); pm=Vector((0,-1,.10)).normalized(); off=hd*.078+pm*.022
    top=sh.z+math.sqrt(R*R-(G-abs(p.head('upperarm01.L').x))**2)+off.z; bar=Vector((0,mix(sh.y-.02,sh.y-.125,u),mix(top,LO[1]+.018,u)))
    for S,s in(('L',1),('R',-1)):
        p.leg(S,Vector((s*.25,hip.y-.36,AN.z)),(s*.25,-1,1.2),(s*.35,-1,0))
        p.arm(S,bar+Vector((s*G,0,0))-off,(s*.75,-.55,-1),hand=hd,palm=pm,curl=1)
    p.up(); flytt(bar)
if OV=='kabelrotasjon':
    TX=1.13; PY=-.34; PZ=1.24
    boks(TX+.09,PY,.90,.09,.11,1.80,M3,.015); boks(TX+.09,PY,.03,.26,.42,.06,M2,.02); boks(TX+.03,PY,PZ,.09,.15,.14,M2,.02)
    tr=ror(.045,M1); strekk(tr,(TX-.02,PY-.012,PZ),(TX-.02,PY+.012,PZ)); kab=ror(.0055,M1); hnd=ror(.0125,M3)
def kabelrotasjon(u):
    yt=mix(58,-52,u); yh=mix(24,-26,u); lean=6; nullstill(); p.rot('root',(0,0,1),yh)
    hip=(p.head('upperleg01.L')+p.head('upperleg01.R'))/2; Lb=p.L('lowerleg01.L','lowerleg02.L')+p.L('upperleg01.L','upperleg02.L'); p.move(Vector((mix(.03,-.03,u),AN.y+.02,AN.z+Lb*.945))-hip)
    for b in('spine05','spine04','spine03','spine02','spine01'): p.rot(b,(0,0,1),(yt-yh)/5)
    for b in('neck01','neck02','neck03','head'): p.rot(b,(0,0,1),-(yt-yh)*.10)
    for S,s in(('L',1),('R',-1)):
        ty=(mix(14,-42,u) if S=='L' else mix(20,-14,u)); a0=Vector((s*.20,AN.y,AN.z)); ball=a0+Vector((0,-.13,0)); d=Matrix.Rotation(math.radians(ty),3,'Z')@Vector((0,-1,0)); an=ball-d*.13; an.z=AN.z; 
        k=Matrix.Rotation(math.radians(yh*.6),3,'Z')@Vector((s*.18,-1,0)); p.leg(S,an,k,d)
    sl,sr=p.head('upperarm01.L'),p.head('upperarm01.R'); m=(sl+sr)/2; ly=(sl-sr); ly.z=0; ly.normalize(); fr=Vector((ly.y,-ly.x,0)); 
    grep=m+fr*.53+Vector((0,0,-.07))
    for S,s in(('L',1),('R',-1)):
        hd=(fr-ly*s*.12).normalized(); w=grep-hd*.08+ly*s*.034+Vector((0,0,s*.012)); p.arm(S,w,(ly*s*.25+Vector((0,0,-1))),hand=hd,palm=-ly*s,curl=.95)
        tx=Vector((0,0,1)).cross(fr).normalized()
        for jn,gr in((1,22),(2,38),(3,34)): p.rot(f'finger1-{jn}.{S}',tx,gr)
    p.up(); strekk(hnd,grep+Vector((0,0,-.07)),grep+Vector((0,0,.07))); strekk(kab,(TX-.02,PY,PZ+.0),grep+fr*.03)
sc.render.use_persistent_data=True; sc.cycles.max_bounces=4
if os.environ.get('RASK','1')=='1':   # halve tiden, malt mot fasit 29.12.2026
    o.modifiers['sub'].levels=o.modifiers['sub'].render_levels=1; c=sc.cycles; c.max_bounces=2; c.diffuse_bounces=1; c.glossy_bounces=1; c.use_adaptive_sampling=False; c.denoising_prefilter='FAST'; c.denoising_quality='BALANCED'; SMPA=12
if OV in('beinpress','tahevpress'):
    # 45 graders beinpress. SR: veien sleden går, TR: langs plata (opp), DR: langs ryggen, BR: ut av ryggen
    SR=Vector((0,-1,1)).normalized(); TR=Vector((0,1,1)).normalized(); RL=-52; DR=Vector((0,-math.sin(math.radians(RL)),math.cos(math.radians(RL)))); BR=Vector((0,DR.z,-DR.y)); HP=Vector((0,0,.47)); BYGD={}; PLT=.15 if OV=='tahevpress' else 0   # hvor mye høyere plata står
    def skraboks(m,dx,dy,dz,z,mt,b=.012):
        """boks med midten i m, tykkelsen dz langs z (i yz-planet) og dy på tvers"""
        q=boks(0,0,0,dx,dy,dz,mt,b); z=Vector(z).normalized(); y=Vector((0,z.z,-z.y)); q.matrix_world=Matrix.Translation(m)@Matrix((Vector((1,0,0)),y,z)).transposed().to_4x4(); return q
    def stag(a,b,t,mt):
        a,b=Vector(a),Vector(b); return skraboks((a+b)/2,t,t,(b-a).length,b-a,mt,.010)
def beinpress(u):
    nullstill(); p.rot('root',(1,0,0),RL*.96); hip=lambda:(p.head('upperleg01.L')+p.head('upperleg01.R'))/2; p.move(HP-hip()); spine(p,RL,look=-34); p.move(HP-hip())
    L=p.L('lowerleg01.L','lowerleg02.L')+p.L('upperleg01.L','upperleg02.L'); of=.045; D=mix(math.sqrt((L*.982)**2-of**2),L*.685,u)
    for S,s in(('L',1),('R',-1)):
        ank=HP+SR*D+TR*of+Vector((s*.135,0,0)); p.leg(S,ank,TR+Vector((s*mix(.30,.42,u),0,0)),TR+Vector((s*.22,0,0)))
        rf=p.pb['foot.'+S].bone; rd=(rf.tail_local-rf.head_local).normalized(); r0=math.atan2(rd.x,-rd.y); p.aim('foot.'+S,Matrix.Rotation(math.radians(-135),3,'X')@Matrix.Rotation(math.radians(s*13)-r0,3,'Z')@rd,side=-SR,restside=(0,0,1))
        sh=p.head('upperarm01.'+S); a=Vector((s*.13,-.70,-.70)).normalized(); w=sh+a*.452; p.arm(S,w,(s*.7,.6,-.5),hand=a,palm=Vector((-s,0,0)),curl=1); BYGD['g'+S]=w+a*.082+Vector((-s*.026,0,0))
    p.up(); PL=HP+SR*(D+AN.z+.004)
    if 'pl' not in BYGD:
        dg=bpy.context.evaluated_depsgraph_get(); e=o.evaluated_get(dg); me=e.to_mesh(); V=np.zeros(len(me.vertices)*3); me.vertices.foreach_get('co',V); V=V.reshape(-1,3); e.to_mesh_clear(); q=V-np.array(HP); al,ut=q@np.array(DR),q@np.array(BR); m=(abs(V[:,0])<.09)
        bak=ut[m&(al>.12)&(al<.50)].max()-.006; sete=al[(abs(V[:,0])<.16)&(ut>-.06)&(ut<.10)].min()+.012
        skraboks(HP+DR*.40+BR*(bak+.040),.34,.84,.08,BR,M3,.034); skraboks(HP+DR*(sete-.035-PLT*.22)+BR*(bak-.135),.33,.26,.07,DR,M3,.030)     # rygg og sete
        yb=(HP+DR*.62+BR*(bak+.09)).y
        for x in(-.36,.36):
            A0=HP-TR*(.30-PLT); f=lambda k:Vector((x,(A0+SR*k).y,(A0+SR*k).z)); k0=-(A0.z-.05)/SR.z; stag(f(k0),f(1.30),.055,M2); T=f(1.24); stag((x,T.y,.035),T-Vector((0,0,.012)),.048,M2); boks(x,(T.y+yb)/2,.028,.060,yb-T.y+.075,.050,M2)
        yb=(HP+DR*.62+BR*(bak+.09)).y; boks(0,yb,.028,.70,.052,.042,M2); boks(0,T.y,.028,.70,.052,.042,M2); boks(0,T.y,T.z-.055,.70,.040,.040,M2)
        R1=HP+DR*.62+BR*(bak+.09); stag((0,R1.y,.035),R1,.046,M2); R2=HP+DR*(sete-.045)+BR*(bak-.12); 0; stag((0,R2.y,.035),R2,.046,M2); boks(0,R2.y,.028,.70,.052,.042,M2)
        for S,s in(('L',1),('R',-1)):
            g=BYGD['g'+S]; h=ror(.0135,M1); strekk(h,g-SR*.075,g+SR*.075); k=ror(.012,M2); n=g-SR*.07; strekk(k,n,(s*.36,n.y,.05))
        d=[]
        d.append((skraboks((0,0,0),.60,.50,.030,SR,M3,.012),SR*.015+TR*.06))
        for x in(-.27,.27): d.append((skraboks((0,0,0),.05,.46,.05,SR,M2),SR*.055+TR*.02+Vector((x,0,0))))
        for x in(-.36,.36): d.append((skraboks((0,0,0),.082,.082,.16,SR,M3,.02),SR*.10-TR*.30+Vector((x,0,0))))
        d.append((skraboks((0,0,0),.76,.05,.05,SR,M2),SR*.10-TR*.235))
        ak=ror(.022,M1); ak.rotation_euler=(0,math.pi/2,0); ak.scale=(1,1,1.22); d.append((ak,SR*.32+TR*.02))
        for x in(-.27,.27): d.append((skraboks((0,0,0),.042,.044,.27,SR,M2),SR*.185+TR*.02+Vector((x,0,0))))
        for s in(1,-1):
            for x,rr in((.455,.205),(.505,.205)):
                bpy.ops.mesh.primitive_cylinder_add(vertices=96,radius=rr,depth=.042,rotation=(0,math.pi/2,0)); c=bpy.context.object; c.data.shade_smooth(); b=c.modifiers.new('b','BEVEL'); b.width=.008; b.segments=3; b.limit_method='ANGLE'; c.data.materials.append(M2); d.append((c,SR*.32+TR*.02+Vector((s*x,0,0))))
        BYGD['pl']=d
    for q,l in BYGD['pl']: q.location=PL+l
exec(open('bryst.py').read()); exec(open('rygg.py').read()); exec(open('bein.py').read()); exec(open('skuldre.py').read()); exec(open('armer.py').read()); exec(open('mage.py').read()); exec(open('hjemme.py').read())
NAVN={'skulder':'skulderpress','planke':'plankehold'}   # øvelser der funksjonen heter noe annet enn id-en
ALLE=range(NB) if BI=='alle' else [int(x) for x in BI.split(',')]
for i in ALLE:
    t=i/(NB-1); u=.5-.5*math.cos(math.pi*t); globals()[NAVN.get(OV,OV)](u); kontroll(i) if os.environ.get('KONTROLL') else None; os.environ.get('BARE') or tegn(f'{os.getcwd()}/{UTM}/{i:02d}.png',SMPA)
