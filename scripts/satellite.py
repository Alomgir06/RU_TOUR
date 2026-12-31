"""Turns open satellite-derived data into data/satellite/derived.json.
Inputs (made once by the download steps described in NOTES.md, kept outside the site):
  fused.npz  1 m local grid: chm = canopy height (Meta/WRI v1, 2009-2020 imagery), h/pres = building height/presence (Google Open Buildings Temporal, 2023)
  ob.pkl     building outlines (Google Open Buildings v3), local metres;  s2.npy  Sentinel-2 true colour, on the same local grid at 10 m
usage: python3 scripts/satellite.py <dir with the inputs>"""
import json,pickle,sys,os,numpy as np,xml.etree.ElementTree as ET
from shapely.geometry import Polygon,shape,MultiPolygon,Point,LineString
from shapely.ops import unary_union
from shapely.strtree import STRtree
from shapely import affinity
import rasterio.features as F
from rasterio.transform import from_origin
from scipy import ndimage as nd
D=sys.argv[1]; R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
m=json.load(open(R+'/src/data/scene.json'))['meta']; la0,lo0=m['origin']['lat'],m['origin']['lon']; ML,MO=m['metresPerDegree']['lat'],m['metresPerDegree']['lon']
r=ET.parse(R+'/data/osm-campus.xml').getroot(); N={n.get('id'):((float(n.get('lon'))-lo0)*MO,(float(n.get('lat'))-la0)*ML) for n in r.iter('node')}
tg=lambda e:{x.get('k'):x.get('v') for x in e.findall('tag')}
W={w.get('id'):(tg(w),[N[n.get('ref')] for n in w.findall('nd') if n.get('ref') in N]) for w in r.iter('way')}
X0,Y1=-1050,1300; T=from_origin(X0,Y1,1,1); z=np.load(D+'/fused.npz'); chm=z['chm'].astype('float32'); h=z['h']; pres=z['pres']; SH=chm.shape
camp=Polygon(W['204853987'][1]); zone=camp.buffer(70)
PHOTO={'553976143','553976144','553976145','553976136','553499543','553499545','204839300','204833652','553682530','204840413'}
mask=lambda g:F.geometry_mask([g],SH,T,invert=True)
rnd=lambda c:[[round(x,1),round(y,1)] for x,y in list(c)[:-1]]
OB=[(c,g) for c,g in pickle.load(open(D+'/ob.pkl','rb')) if c>.7]; tr=STRtree([g for _,g in OB]); used=set()
solid=(h>2.5)&(pres>.35)
def rect(m0,ang,cell=2.0):
  """axis-aligned outline of a raster blob in its own rotated frame"""
  ys,xs=np.nonzero(m0); px=X0+xs+.5; py=Y1-ys-.5; cx,cy=px.mean(),py.mean(); c,s=np.cos(-ang),np.sin(-ang); u=(px-cx)*c-(py-cy)*s; v=(px-cx)*s+(py-cy)*c
  u0,v0=u.min()-4,v.min()-4; nx=int((u.max()-u0+8)/cell); ny=int((v.max()-v0+8)/cell); gu,gv=np.meshgrid(u0+(np.arange(nx)+.5)*cell,v0+(np.arange(ny)+.5)*cell)
  wx=gu*np.cos(ang)-gv*np.sin(ang)+cx; wy=gu*np.sin(ang)+gv*np.cos(ang)+cy; f=nd.map_coordinates(m0.astype('float32'),[Y1-wy-.5,wx-X0-.5],order=1)
  q=f>.5; q=nd.binary_opening(nd.binary_closing(np.pad(q,2),np.ones((2,2))),np.ones((3,3)))[2:-2,2:-2]
  g=unary_union([shape(s) for s,v in F.shapes(q.astype('uint8'),q,connectivity=4) if v]) if q.any() else None
  if g is None: return None
  g=g.simplify(.6); g=affinity.affine_transform(g,[cell,0,0,cell,u0,v0]); g=affinity.affine_transform(g,[np.cos(ang),-np.sin(ang),np.sin(ang),np.cos(ang),cx,cy]); return g
def angle(g):
  c=list(g.minimum_rotated_rectangle.exterior.coords); a=np.arctan2(c[1][1]-c[0][1],c[1][0]-c[0][0]); return (a+np.pi/4)%(np.pi/2)-np.pi/4
def parts(g): return [p for p in (g.geoms if hasattr(g,'geoms') else [g]) if p.geom_type=='Polygon']
def clean(p,hole=12): return Polygon(p.exterior,[q for q in p.interiors if Polygon(q).area>hole]).simplify(.35)
def hgt(g):
  k=mask(g)&(pres>.35); return round(float(np.percentile(h[k],75)),1) if k.sum()>6 else None
out={'buildings':{},'extra':[],'drop':[],'trees':[],'meta':{}}; polys=[]; rows=[]; seen=[]
for i,(g,p) in W.items():
  if g.get('building','no')=='no' or len(p)<4: continue
  P=Polygon(p).buffer(0)
  if P.is_empty or not zone.contains(P.centroid): continue
  if any(P.area>100 and P.intersection(q).area>.9*P.area and q.area<1.1*P.area for q in seen): out['drop'].append(i); continue
  seen.append(P); near=tr.query(P); obs=[OB[j][1] for j in near if OB[j][1].intersection(P).area>.5*OB[j][1].area]; k=mask(P); cov=(solid&k).sum()/max(1,k.sum()); oc=unary_union(obs).area/P.area if obs else 0
  if P.area>300 and cov<.05 and oc<.12 and i not in PHOTO: out['drop'].append(i); continue
  for j in near:
    if OB[j][1].intersection(P).area>.3*OB[j][1].area: used.add(j)
  src='osm'; G=P
  if P.area>700 and i not in PHOTO and cov<.78:
    zone2=P.buffer(9); blob=solid&mask(zone2); lab,n=nd.label(blob); keep=np.zeros_like(blob)
    for q in range(1,n+1):
      c=lab==q
      if c.sum()>120 and (c&mask(P.buffer(3))).sum()>.5*c.sum(): keep|=c
    U=unary_union([o.buffer(.9,join_style=2) for o in obs]).buffer(-.9,join_style=2) if obs else None; ra=keep.sum()
    if U is not None and ra and .72<U.area/ra<1.25: G=U; src='google'
    elif ra>200: G=rect(keep,angle(P),3.5 if i=='1095670073' else 2.0); src='height raster'
    if G is None or G.is_empty: G=P; src='osm'
    for j in near: used.add(j)
  hh=hgt(G); ps=[clean(q) for q in parts(G) if q.area>25]; polys+=ps
  out['buildings'][i]={'h':hh,'src':src,**({'polys':[[rnd(q.exterior.coords)]+[rnd(c.coords) for c in q.interiors] for q in ps]} if src!='osm' else {})}; rows.append((round(P.area),i,src,hh,g.get('name','')[:30],len(ps),sum(len(q.exterior.coords) for q in ps)))
# buildings that OpenStreetMap does not have
road=unary_union([LineString(p).buffer(5 if g['highway'] in('trunk','primary','secondary','tertiary') else 2) for i,(g,p) in W.items() if 'highway' in g and len(p)>1 and g['highway'] not in('path','footway')]); wat=unary_union([Polygon(p).buffer(0) for g,p in W.values() if g.get('natural')=='water' and len(p)>3]); allp=unary_union([p.buffer(.5) for p in polys]); stad=Polygon(W['204840413'][1])
lab,n=nd.label(solid&~mask(allp.buffer(4))&mask(camp)); 
for q,sl in enumerate(nd.find_objects(lab),1):
  c=np.zeros(SH,bool); c[sl]=lab[sl]==q
  if c.sum()<170 or np.percentile(h[c],80)<4.5: continue
  hull=unary_union([shape(s) for s,v in F.shapes(c.astype('uint8'),c,transform=T) if v]); 
  if hull.intersection(road).area>.4*hull.area or stad.contains(hull.centroid): continue
  obs=[j for j in tr.query(hull) if OB[j][1].intersection(hull.buffer(4)).area>.6*OB[j][1].area]; U=unary_union([OB[j][1].buffer(.9,join_style=2) for j in obs]).buffer(-.9,join_style=2) if obs else None
  g,src=(U,'google') if U is not None and .7<U.area/c.sum()<1.3 else (rect(c,angle(hull)),'height raster')
  if g is None or g.is_empty: continue
  used|=set(obs); H=round(float(np.percentile(h[c],80)),1); ps=[clean(q) for q in parts(g) if q.area>40]; polys+=ps; cc=hull.centroid
  if ps: out['extra'].append({'id':f'x{round(cc.x)}_{round(cc.y)}','h':H,'src':src,'polys':[[rnd(q.exterior.coords)]+[rnd(e.coords) for e in q.interiors] for q in ps]}); print('extra',round(cc.x),round(cc.y),int(c.sum()),H,src)
allp=unary_union([p.buffer(.8) for p in polys]); ns=0
for j,(c,g) in enumerate(OB):
  if j in used or not zone.contains(g.centroid) or g.area<14 or c<.72 or g.geom_type!='Polygon': continue
  if g.intersection(road).area>.12*g.area or g.intersection(allp).area>.15*g.area or g.intersection(wat).area>.3*g.area or stad.contains(g.centroid): continue
  k=mask(g); 
  if chm[k].size and np.median(chm[k])>7: continue
  polys.append(g); ns+=1; cc=g.centroid; out['extra'].append({'id':f's{round(cc.x)}_{round(cc.y)}','h':hgt(g),'src':'google','polys':[[rnd(g.simplify(.3).exterior.coords)]]})
print('small extras',ns)
# trees: crown tops are local maxima of the lightly smoothed canopy height model
g1=nd.gaussian_filter(chm,.9); cm=mask(camp.buffer(8)); bm=mask(unary_union([p.buffer(.6) for p in polys])); wm=mask(wat); rm=mask(road); tz=mask(camp.buffer(130)); T0=[]
for lo,hi,win in [(13,99,9),(7,13,7),(2.6,7,5)]:
  pk=(g1==nd.maximum_filter(g1,footprint=nd.distance_transform_edt(np.pad(np.zeros((1,1)),win//2,constant_values=1))<=win/2 if False else np.hypot(*np.mgrid[-(win//2):win//2+1,-(win//2):win//2+1])<=win/2))&(g1>=lo)&(g1<hi)&tz
  lab,n=nd.label(pk); 
  for y,x in nd.center_of_mass(pk,lab,range(1,n+1)): T0.append((float(chm[max(0,int(y)-1):int(y)+2,max(0,int(x)-1):int(x)+2].max()),x,y))
T0.sort(reverse=True); cell={}; tot=0
for H,x,y in T0:
  yi,xi=int(round(y)),int(round(x)); 
  if bm[yi,xi] or wm[yi,xi] or rm[yi,xi]: continue
  need=5.4 if H>=13 else 4.3 if H>=7 else 3.4; a,b=int(x//6),int(y//6)
  if any((x-p)**2+(y-q)**2<need**2 for i in(-1,0,1) for j in(-1,0,1) for p,q in cell.get((a+i,b+j),())): continue
  cell.setdefault((a,b),[]).append((x,y)); out['trees'].append([round(X0+x+.5,1),round(Y1-y-.5,1),round(H)])
peaks=len(out['trees']); rg=np.random.default_rng(1953); ys,xs=np.nonzero(tz&~bm&~wm&~rm&(chm>=4)); o=np.argsort(-chm[ys,xs]+rg.random(len(ys))*6)
for y,x in zip(ys[o],xs[o]): # closed canopy has few separate tops: fill it so that the wooded area matches
  H=float(chm[y,x]); need=7.2 if H>=13 else 5.8 if H>=7 else 4.8; need*=1 if cm[y,x] else 1.7; a,b=int(x//6),int(y//6); R2=2 if cm[y,x] else 3
  if any((x-p)**2+(y-q)**2<need**2 for i in range(-R2,R2+1) for j in range(-R2,R2+1) for p,q in cell.get((a+i,b+j),())): continue
  cell.setdefault((a,b),[]).append((x,y)); out['trees'].append([round(X0+x+rg.random(),1),round(Y1-y-rg.random(),1),round(H)])
out['meta']={'peaks':peaks}
print('peaks',peaks,'trees',len(out['trees']),np.bincount([t[2]//3*3 for t in out['trees']])[::3])
# ground tint: Sentinel-2 colour of the open ground only (no canopy, no roofs), 10 m cells, gaps filled from neighbours
s2=np.load(D+'/s2.npy').astype('float32'); op=(chm<2)&(pres<.15)&~rm&~wm; Hh,Ww=SH[0]//10,SH[1]//10; w=op[:Hh*10,:Ww*10].reshape(Hh,10,Ww,10).mean((1,3)); w=np.where(w>.55,w,0); acc=np.stack([nd.gaussian_filter(c*w,.6) for c in s2[:,:Hh,:Ww]]); ww=nd.gaussian_filter(w,.6); A2=np.stack([nd.gaussian_filter(c*w,5) for c in s2[:,:Hh,:Ww]]); W2=nd.gaussian_filter(w,5)+1e-6; t=np.where(ww>.25,acc/np.maximum(ww,.01),A2/W2)
from PIL import Image as IM
IM.fromarray(np.clip(t.transpose(1,2,0),0,255).astype('uint8')).save(R+'/data/satellite/ground.png',optimize=True); print('ground',t.mean((1,2)),t.std((1,2)),os.path.getsize(R+'/data/satellite/ground.png'))
json.dump(out,open(R+'/data/satellite/derived.json','w'),separators=(',',':'))
rows.sort(reverse=True); [print(*q) for q in rows[:64]]; print('dropped',out['drop'])
from PIL import Image,ImageDraw
im=np.zeros(SH+(3,),'uint8')+20; im[...,1]=np.clip(20+chm*7,0,255); im[...,0]=np.where(solid,np.clip(h*7+20,0,255),20); I=Image.fromarray(im); d=ImageDraw.Draw(I)
for x,y,H in out['trees']: d.point((x-X0,Y1-y),fill=(255,255,255))
for p in polys:
  d.line([(x-X0,Y1-y) for x,y in p.exterior.coords],fill=(0,255,255))
  for q in p.interiors: d.line([(x-X0,Y1-y) for x,y in q.coords],fill=(255,200,0))
I.save(D+'/derived.png'); I.crop((350,300,1650,1300)).save(D+'/d1.png'); I.crop((1450,300,2750,1300)).save(D+'/d2.png')
