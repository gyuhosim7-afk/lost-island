from PIL import Image
import numpy as np, json
im=Image.open('assets/hero_src.webp').convert('RGBA');A=np.asarray(im)
def crop(x,y,w,h):
  c=A[y:y+h,x:x+w].copy();m=(c[:,:,3]>60)&~(c[:,:,:3].min(axis=2)>235)
  ys,xs=np.where(m)
  if len(ys)==0:return None
  c=c[ys.min():ys.max()+1,xs.min():xs.max()+1];m=m[ys.min():ys.max()+1,xs.min():xs.max()+1];c[~m]=0;return c
cells={}
cells['idle']=[crop(x,72,w,236) for x,w in [(329,124),(461,124),(593,122),(731,130)]]
for r,y in enumerate([56,203,343]):
  cells['walk%d'%r]=[crop(x,y,97,146) for x in [936,1034,1130,1224,1320,1415]]
for r,y in enumerate([416,551,684,818]):
  cells['run%d'%r]=[crop(x,y,102,136) for x in [325,428,528]]
cells['act']=[crop(*b) for b in [(660,450,150,180),(806,455,130,175),(925,500,150,145),(660,632,110,195),(792,645,110,190),(925,680,170,155)]]
cells['hurt']=[crop(*b) for b in [(1118,572,100,150),(1228,588,112,140),(1350,640,160,85)]]
cells['other']=[crop(*b) for b in [(1105,800,110,170),(1238,800,100,170),(1362,830,140,120)]]
np.save('cells.npy',cells,allow_pickle=True)
# preview sheet of raw crops
W=1600;H=0;rows=[]
for k,v in cells.items():
  hh=max(c.shape[0] for c in v if c is not None);rows.append((k,v,hh));H+=hh+10
o=Image.new('RGBA',(W,H),(90,120,90,255));y=0
for k,v,hh in rows:
  x=0
  for c in v:
    if c is None: x+=60;continue
    o.alpha_composite(Image.fromarray(c),(x,y));x+=c.shape[1]+8
  y+=hh+10
o.save('rawcells.png');print({k:[None if c is None else c.shape[:2] for c in v] for k,v in cells.items()})
