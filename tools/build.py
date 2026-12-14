from PIL import Image
import numpy as np
from scipy import ndimage
cells=np.load('cells.npy',allow_pickle=True).item()
def clean(c,keep=0.04):
  m=c[:,:,3]>60;lab,n=ndimage.label(m,structure=np.ones((3,3)));
  if n==0:return c
  ar=ndimage.sum(m,lab,range(1,n+1));big=ar.max();ok=np.isin(lab,[i+1 for i,a in enumerate(ar) if a>=big*keep])
  c=c.copy();c[~ok]=0;ys,xs=np.where(ok);return c[ys.min():ys.max()+1,xs.min():xs.max()+1]
WALKF=54/142
def scale(c,f):
  c=clean(c);h,w=c.shape[:2];nw,nh=max(1,round(w*f)),max(1,round(h*f))
  a=c.astype(float);al=a[:,:,3:4]/255;pre=np.concatenate([a[:,:,:3]*al,al*255],2)
  im=Image.fromarray(pre.clip(0,255).astype(np.uint8),'RGBA').resize((nw,nh),Image.BOX)
  b=np.asarray(im).astype(float);al=b[:,:,3:4]/255;rgb=np.where(al>0,b[:,:,:3]/np.maximum(al,1e-3),0)
  out=np.zeros((nh,nw,4),np.uint8);on=b[:,:,3]>110;out[on,:3]=rgb[on].clip(0,255);out[on,3]=255;return out
def place(s,W=48,Hh=56,mirror=False,dy=0):
  if mirror:s=s[:,::-1]
  h,w=s.shape[:2];f=np.zeros((Hh,W,4),np.uint8)
  # 발 기준: 아래 1/4 영역의 무게중심을 가로 중앙(24)에
  top=s[:min(h,20),:,3]>0;xs=np.where(top)[1];cx=int(round(xs.mean())) if len(xs) else w//2
  x0=24-cx;y0=Hh-1-h+dy
  for y in range(h):
    yy=y0+y
    if yy<0 or yy>=Hh:continue
    for x in range(w):
      xx=x0+x
      if 0<=xx<W and s[y,x,3]:f[yy,xx]=s[y,x]
  return f
C=cells;F=WALKF
idle=[scale(C['idle'][i],54/226) for i in range(4)]
walk={0:[scale(C['walk0'][i],F) for i in [0,1,3,4]],1:[scale(C['walk1'][i],F) for i in [0,1,3,4]],2:[scale(C['walk2'][i],F) for i in [0,1,3,4]]}
run={0:[scale(C['run0'][i],F) for i in [0,1,2,1]],1:[scale(C['run1'][i],F) for i in [0,1,2,1]],2:[scale(C['run2'][i],F) for i in [0,1,2,1]]}
hurt=[scale(C['hurt'][0],F),scale(C['hurt'][1],F)]
slp=scale(C['other'][2],F*.95)
cheer=scale(C['act'][3],F*.84)
ANIMS=[('idle',2),('walk',4),('run',4),('gather',4),('attack',4),('hit',2),('tool',4),('sleep',2),('cheer',2)]
base={0:0,1:1,2:2,3:1}
idleD={0:idle[0],1:idle[3][:,::-1],2:idle[2],3:idle[1]}
sheet=np.zeros((56*len(ANIMS)*4,48*4,4),np.uint8)
for a,(an,n) in enumerate(ANIMS):
  for d in range(4):
    mir=d==1;b=base[d]
    for f in range(n):
      if an=='idle':fr=place(idleD[d],mirror=mir,dy=f)
      elif an=='walk':fr=place(walk[b][f],mirror=mir)
      elif an=='run':fr=place(run[b][f],mirror=mir)
      elif an=='gather':fr=place(walk[b][0],mirror=mir,dy=[2,3,2,3][f])
      elif an in('attack','tool'):fr=place(idleD[d],mirror=mir,dy=[0,-1,1,1][f])
      elif an=='hit':fr=place(hurt[0] if d==0 else hurt[1] if d in(1,3) else idleD[2],mirror=mir)
      elif an=='cheer':fr=place(cheer,mirror=mir,dy=[0,-1][f])
      else:fr=place(slp,dy=-2+f) if True else None
      sheet[(a*4+d)*56:(a*4+d+1)*56,f*48:(f+1)*48]=fr
    # 줄 단위 보정: 머리 정렬(떨림 없음)은 유지하고, 줄 평균 몸 중심을 24로
    row=sheet[(a*4+d)*56:(a*4+d+1)*56,:n*48];cs=[]
    for f in range(n):
      xs=np.where(row[:,f*48:(f+1)*48,3]>0)[1]
      if len(xs):cs.append(xs.mean())
    k=int(round(24-np.mean(cs))) if cs else 0
    if k:
      for f in range(n):
        fr=row[:,f*48:(f+1)*48].copy();row[:,f*48:(f+1)*48]=np.roll(fr,k,axis=1)
from PIL import ImageEnhance
img=Image.fromarray(sheet,'RGBA');al=np.asarray(img)[:,:,3]
rgb=ImageEnhance.Color(img.convert('RGB')).enhance(1.25);rgb=ImageEnhance.Contrast(rgb).enhance(1.12)
out=np.dstack([np.asarray(rgb),al]);out[al==0]=0;Image.fromarray(out,'RGBA').save('/home/user/lost-island/assets/hero_sheet.png')
big=Image.fromarray(out,'RGBA').resize((48*4*3,56*32*3),Image.NEAREST) if False else None
if False:bg=Image.new('RGBA',big.size,(106,154,90,255));bg.alpha_composite(big);bg.save('herosheet_prev.png')
print(out.shape)
