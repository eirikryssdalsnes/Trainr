import numpy as np,subprocess,sys
from PIL import Image
import os,glob; os.makedirs('side',exist_ok=True)
# farten: bilder i sekundet, og hvor lenge filmen står stille først, i snuingen og til slutt. Svingen er rask i virkeligheten, og vises to ganger på rad
FART={'kbsving':(42,(2,1,1),2),'planke':(24,(34,4,14),1),'sideplanke':(24,(34,4,14),1)}   # plankene holdes lenge
BG=np.array([33,28,26.])
for v in sys.argv[1:]:
    fr=[]
    nb=len(glob.glob(f'f_{v}/*.png'))
    for i in range(nb):
        a=np.array(Image.open(f'f_{v}/{i:02d}.png').convert('RGBA')).astype(float); al=a[...,3:]/255; n=al.shape[0]; X=np.arange(n); k=np.clip(np.minimum(np.minimum(X,n-1-X),70)/70,0,1); m=np.minimum.outer(k,k)[...,None]; sk=(a[...,:3].max(-1,keepdims=True)<6); al=np.where(sk,al*m,al); fr.append((a[...,:3]*al+BG*(1-al)).round().astype('uint8'))
    fps,(a,b,c),n=FART.get(v,(24,(6,5,5),1)); seq=([0]*a+list(range(1,nb))+[nb-1]*b+list(range(nb-2,-1,-1))+[0]*c)*n
    q=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s','640x640','-r',str(fps),'-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv','-c:v','libx264','-crf','21','-preset','veryslow','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',f'side/{v}.mp4'],stdin=subprocess.PIPE)
    [q.stdin.write(fr[i].tobytes()) for i in seq]; q.stdin.close(); q.wait(); Image.fromarray(fr[0]).save(f'side/{v}.jpg',quality=88)
