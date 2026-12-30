# kopierer filmene inn i appen og lager js/data/film.js
import shutil,hashlib,sys,os,glob
R='../../'; V=sorted({*sys.argv[1:],*(os.path.basename(f)[:-4] for f in glob.glob(R+'film/*.mp4'))}); o=[]
for v in V:
    h=hashlib.sha256()
    for e in('mp4','jpg'):
        f=R+f'film/{v}.{e}'; ny=f'side/{v}.{e}'; shutil.copy(ny,f) if v in sys.argv[1:] else None; h.update(open(f,'rb').read())
    o.append(f"  {v}: '{h.hexdigest()[:8]}',\n")
open(R+'js/data/film.js','w').write("// Øvelsene som har film. Tallet er regnet ut fra filene i film/, så telefonen henter en ny film når den er endret.\n/** @type {Record<string, string>} */\nexport const FILMS = {\n"+''.join(o)+"};\n")
