import numpy as np,subprocess,sys
from PIL import Image
import os; os.makedirs('side',exist_ok=True)
BG=np.array([33,28,26.])
for v in sys.argv[1:]:
    fr=[]
    for i in range(30):
        a=np.array(Image.open(f'f_{v}/{i:02d}.png').convert('RGBA')).astype(float); al=a[...,3:]/255; n=al.shape[0]; X=np.arange(n); k=np.clip(np.minimum(np.minimum(X,n-1-X),70)/70,0,1); m=np.minimum.outer(k,k)[...,None]; sk=(a[...,:3].max(-1,keepdims=True)<6); al=np.where(sk,al*m,al); fr.append((a[...,:3]*al+BG*(1-al)).round().astype('uint8'))
    seq=[0]*6+list(range(1,30))+[29]*5+list(range(28,-1,-1))+[0]*5
    q=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s','640x640','-r','24','-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv','-c:v','libx264','-crf','21','-preset','veryslow','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',f'side/{v}.mp4'],stdin=subprocess.PIPE)
    [q.stdin.write(fr[i].tobytes()) for i in seq]; q.stdin.close(); q.wait(); Image.fromarray(fr[0]).save(f'side/{v}.jpg',quality=88)
