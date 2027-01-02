import sys; A0=sys.argv[1:]; sys.argv=['x']; exec('\n'.join(open(f).read().split("if __name__")[0] for f in ('bake.py','people_def.py','chars.py')))
from scipy.ndimage import gaussian_filter as gf
nz=lambda v:np.asarray(v,float)/np.linalg.norm(v)
def rot(ax,deg):
    a=np.radians(deg); x,y,z=nz(ax); K=np.array([[0,-z,y],[z,0,-x],[-y,x,0]]); return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
def fr(d,n): d=nz(d); n=np.asarray(n,float); n=nz(n-d*(n@d)); return np.stack([d,n,np.cross(d,n)],1)
BI={n:i for i,n in enumerate(BN)}
PAR=dict(spine='pelvis',chest='spine',neck='chest',head='neck',armR='chest',armL='chest',foreR='armR',foreL='armL',handR='foreR',handL='foreL',thighR='pelvis',thighL='pelvis',calfR='thighR',calfL='thighL',footR='calfR',footL='calfL')
PJ=dict(pelvis='pelvis',spine='spine-3',chest='spine-2',neck='neck',head='head',armR='r-shoulder',armL='l-shoulder',foreR='r-elbow',foreL='l-elbow',handR='r-hand',handL='l-hand',thighR='r-upper-leg',thighL='l-upper-leg',calfR='r-knee',calfL='l-knee',footR='r-ankle',footL='l-ankle')
class Pose:
    def __init__(s,m,off,pel): s.m=m; s.J=m.j; s.R={'pelvis':pel}; s.O={'pelvis':np.array(off,float)}; s.X={}
    def at(s,b,x): # rest point -> posed by bone b
        R=s.R[b]; return (np.asarray(x)-s.J[PJ[b]])@R.T+s.pos(b)
    def pos(s,b):
        if b=='pelvis': return s.J['pelvis']+s.O['pelvis']
        return s.at(PAR[b],s.J[PJ[b]])+s.X.get(b,0)
    def limb(s,a,b,tgt,pole,c=None):
        """two-bone: a,b bones, tgt for the end joint"""
        J=s.J; A,B=J[PJ[a]],J[PJ[b]]; C=J[PJ[c]]; l1=np.linalg.norm(B-A); l2=np.linalg.norm(C-B); S=s.pos(a); D=np.asarray(tgt,float)-S; d=min(np.linalg.norm(D),(l1+l2)*.998); D=nz(D); x=(l1*l1-l2*l2+d*d)/(2*d); h=np.sqrt(max(0,l1*l1-x*x)); p=np.asarray(pole,float); p=nz(p-D*(p@D)); E=S+D*x+p*h; W=S+D*d
        u0=B-A; f0=C-B; n0=np.cross(u0,f0); leg=a[0]=='t'
        if leg: n0=np.array([1.,0,0]) # the knee bends about the x axis
        n1=np.cross(E-S,W-E); n1=n1 if not leg else n1
        s.R[a]=fr(E-S,n1)@fr(u0,n0).T; s.R[b]=fr(W-E,n1)@fr(f0,n0).T
    def dirs(s,a,b,d1,d2): J=s.J; S=s.pos(a); l1=np.linalg.norm(J[PJ[b]]-J[PJ[a]]); c='hand'+a[-1]; l2=np.linalg.norm(J[PJ[c]]-J[PJ[b]]); u0=J[PJ[b]]-J[PJ[a]]; f0=J[PJ[c]]-J[PJ[b]]; n0=np.cross(u0,f0); n1=np.cross(d1,d2); s.R[a]=fr(d1,n1)@fr(u0,n0).T; s.R[b]=fr(d2,n1)@fr(f0,n0).T
    def palm(s,sd): # rest frame of the hand: finger direction, palm normal
        k=sd.lower(); J=s.J; d=nz(J[k+'-finger-3-1']-J[k+'-hand']); w=J[k+'-finger-5-1']-J[k+'-finger-2-1']; n=nz(np.cross(d,w))*(1 if sd=='L' else -1)
        t=J[k+'-finger-3-4']-J[k+'-finger-3-1']; n=n if n@t>0 else -n; return d,n
    def hand(s,sd,d,n): a,b=s.palm(sd); s.R['hand'+sd]=fr(d,n)@fr(a,b).T
    def grip(s,sd,G,ax,d,pole,r=.42):
        ax=nz(ax); d=np.asarray(d,float); d=nz(d-ax*(d@ax)); n=np.cross(ax,d); 
        if n@np.asarray(s.pn)<0: n=-n
        k=sd.lower(); J=s.J; L=np.linalg.norm(J[k+'-finger-3-1']-J[k+'-hand']); w=np.asarray(G)-n*r-d*L*.86; s.limb('arm'+sd,'fore'+sd,w,pole,'hand'+sd); s.hand(sd,d,n)
    def skin(s,P,W):
        o=np.zeros_like(P)
        for b,i in BI.items():
            if b[:4]=='fore' and 'hand'+b[4:] in s.R: # the turn of the wrist is shared out along the forearm
                h='hand'+b[4:]; A=s.J[PJ[b]]; C=s.J[PJ[h]]; ax=nz(C-A); Q=s.R[b].T@s.R[h]; tw=2*np.arctan2(np.array([Q[2,1]-Q[1,2],Q[0,2]-Q[2,0],Q[1,0]-Q[0,1]])@ax,1+np.trace(Q)); f=np.clip(((P-A)@ax)/np.linalg.norm(C-A),0,1)
                an=tw*f; D=P-A; c,sn=np.cos(an)[:,None],np.sin(an)[:,None]; D=D*c+np.cross(ax,D)*sn+ax*(D@ax)[:,None]*(1-c); o+=s.at(b,A+D)*W[:,i:i+1]; print(b,round(np.degrees(tw)))
            else: o+=s.at(b,P)*W[:,i:i+1]
        return o
def curl(m,V,amt,long_=False):
    """fist / grip: fingers bent further, per side"""
    jc=lambda n:V[JV['joint-'+n]].mean(0)
    for s in 'lr':
        d0=jc(f'{s}-finger-3-1')-jc(f'{s}-hand'); pn=np.cross(jc(f'{s}-finger-2-1')-jc(f'{s}-finger-5-1'),d0)
        for f,nm in ((2,'index'),(3,'middle'),(4,'ring'),(5,'pinky'),(1,'thumb')):
            d=jc(f'{s}-finger-{f}-4')-jc(f'{s}-finger-{f}-1'); ax=nz(np.cross(d,pn)) if f>1 else nz(d0)*(1 if s=='l' else -1); M=np.eye(4); N=V.copy(); acc=np.zeros(len(V)); out=np.zeros_like(V); sg=(1 if s=='l' else -1) if f>1 else 1
            for k in (1,2,3):
                ang=(amt[s]*(1.18 if s=='l' and long_ else 1) if f>1 else amt[s]*(.5 if long_ else .2))*(1.05 if k==2 else .85)
                p=jc(f'{s}-finger-{f}-{k}'); R=rot(ax,np.degrees(ang*sg)); Q=np.eye(4); Q[:3,:3]=R; Q[:3,3]=p-R@p; M=M@Q
                a=np.array(W0[f'{nm}_0{k}_{s}']); i=a[:,0].astype(int); out[i]+=(V[i]@M[:3,:3].T+M[:3,3])*a[:,1:]; acc[i]+=a[:,1]
            V=out+V*(1-acc[:,None]); jc=lambda n,V=V:V[JV['joint-'+n]].mean(0)
    return V
def tri(q): return np.concatenate([q[:,[0,1,2]],q[:,[0,2,3]]])
def compact(P,T): u,i=np.unique(T,return_inverse=True); return P[u],i.reshape(-1,3)
def noise3(P,f,seed=0):
    r=np.random.default_rng(seed); o=0
    for i in range(5): k=r.normal(size=3)*f; o=o+np.sin(P@k+r.uniform(0,6.28))
    return o/5
def hairy(m,V,long,band):
    c=(m.j['l-eye']+m.j['r-eye'])/2+[0,.15,-.95]; D=V-c; ey=m.j['l-eye'][1]; fy=D[:,1]; z=V[:,2]; x=np.abs(V[:,0]); head=WB[:,4]>.6
    part=.35 if long else -.3; th=np.arctan2(V[:,0]-part,V[:,2]-c[2]+.2); fr_=.62+.10*np.sin(V[:,0]*6+1)+.16*np.abs(V[:,0]-part) # hairline over the forehead, swept from a parting
    top=ss(fr_-.10,fr_+.10,V[:,1]-ey); front=c[2]+(.16 if long else .02)-.22*np.clip(ey-V[:,1],0,2); side=ss(.16,-.16,V[:,2]-front); low=ey-(1.45 if long else .25)+(.10*np.sin(V[:,0]*5)); ms=np.maximum(top,side*ss(low-.14,low+.14,V[:,1]))*(WB[:,4]+WB[:,3]>.5)
    E=np.array([1.03,1.40,1.28])*(1.0 if long else .965); d=D/np.linalg.norm(D,axis=1,keepdims=True); R=1/np.sqrt(((d/E)**2).sum(1)); R=R*np.where(D[:,1]<0,1+(.16 if long else .02)*np.clip(-D[:,1],0,2),1)
    sweep=np.where(D[:,1]>.2, V[:,2]*5.5+1.2*D[:,1]*np.sign(V[:,0]-part), V[:,2]*6.5+.9*np.sin(D[:,1]*1.6)); g=.075*np.sin(sweep)+.045*np.sin(sweep*2.1+1)+.07*noise3(V,2.2,3)-.10*np.exp(-((V[:,0]-part)/.07)**2)*(D[:,1]>.5)
    r=np.linalg.norm(D,axis=1); nr=np.where(long&(np.abs(V[:,0])>.72)&(V[:,1]<ey+.75),R+g+.05,np.maximum(r+.06,R+g+.05)); P=c+d*nr[:,None]; return V+(P-V)*ms[:,None]
shape0=shape
def shape(c): # broader in the shoulder, narrower in the hip, flatter chest
    V=shape0(c); x,y,z=V.T.copy(); up=ss(2.6,4.6,y); V[:,0]+=np.sign(x)*.46*ss(.5,2.0,np.abs(x))*up*(y<6.6); V[:,0]*=1-.085*ss(3.4,2.2,y)*ss(-3.5,0,y)
    i=(z>.1)&(np.abs(x)<2.2)&(y<6)&(y>2.8); d=np.exp(-((np.abs(x)-1.05)**2/.55+(y-4.25)**2/.5)); V[i,2]-=.30*d[i]; V[i,2]+=.13*np.exp(-((np.abs(x)-1.15)**2/1.2+(y-5.0)**2/.35))[i]; return V
def figure(kind):
    c=dict(g='male',race=dict(caucasian=.7,asian=.1,african=.2),body={('max','average'):1} if kind=='B' else {('max','average'):.7,('max','min'):.3},t={'chin/chin-width-incr':.9,'chin/chin-bones-incr':.5,'cheek/*-cheek-bones-incr':.5,'nose/nose-hump-incr':.5,'nose/nose-scale-horiz-incr':.25,'head/head-rectangular':.5,'head/head-age-incr':.45,'eyebrows/eyebrows-angle-up':.2},k=0,curl=1)
    V=shape(c); m=Man(c); V=curl(m,V,dict(l=1.32,r=.95) if kind=='A' else dict(l=.9,r=.95),kind=='A'); V=hairy(m,V,kind=='A',0); I=np.eye(3); out=[]
    if kind=='A':
        p=Pose(m,[0,0,0],rot([0,1,0],6)); p.R['spine']=rot([0,1,0],4)@rot([0,0,1],-2); p.R['chest']=rot([0,1,0],0)@rot([0,0,1],-5)@rot([1,0,0],-4); p.R['neck']=rot([0,1,0],8); p.R['head']=rot([0,1,0],20)@rot([1,0,0],-7)
        p.limb('thighR','calfR',[-1.5,-7.46,1.1],[-.1,0,1],'footR'); p.limb('thighL','calfL',[1.7,-7.46,1.9],[.1,0,1],'footL'); p.R['footR']=rot([0,1,0],-14); p.R['footL']=rot([0,1,0],10)
        p.X['armL']=np.array([-.25,.55,0]); p.dirs('armL','foreL',[.93,.30,.12],[-.24,.96,.1]); p.hand('L',[-.15,.98,-.1],[-.35,-.05,1])
        ax=nz([.88,.42,.16]); G=np.array([-1.7,1.55,2.75]); p.pn=[0,-.45,-.9]; p.grip('R',G,ax,[.25,-.75,.3],[-1,-.1,-.5]); rf=(G,ax,3.0,5.6)
    else:
        p=Pose(m,[0,-1.25,.9],rot([0,1,0],-8)@rot([1,0,0],8)); p.R['spine']=rot([0,1,0],0)@rot([1,0,0],17); p.R['chest']=rot([0,1,0],6)@rot([1,0,0],24); p.R['neck']=rot([0,1,0],12)@rot([1,0,0],8); p.R['head']=rot([0,1,0],22)@rot([1,0,0],-4)
        p.limb('thighR','calfR',[-1.3,-7.46,3.7],[-.15,.1,1],'footR'); p.limb('thighL','calfL',[3.1,-7.46,-1.7],[.35,0,1],'footL'); p.R['footR']=rot([0,1,0],-8); p.R['footL']=rot([0,1,0],32)
        ax=nz([.87,.36,.34]); G=np.array([-1.0,.35,4.0]); p.pn=[-.2,.3,.9]; p.grip('R',G,ax,[.1,-.9,.1],[-1,.25,-.55]); H=G+ax*4.5; p.pn=[0,1,-.25]; p.grip('L',H,ax,[-.35,.2,.9],[1,-.6,-.2]); rf=(G,ax,1.9,8.0)
    B=p.skin(V,WB); q=F['body'][:,0]; out.append([*compact(B,tri(q)),'skin']) if 0 else None
    # eyes: closed shells in the sockets, pupils cut in
    for sd in 'lr':
        h=F[f'helper-{sd}-eye'][:,0]; u=np.unique(h); e=V[u].mean(0); X=V.copy(); X[u]=e+(V[u]-e)*1.0; f=np.abs(X[u]-(e+[0,0,.0])); dd=np.hypot(X[u,0]-e[0],X[u,1]-e[1]); X[u,2]-=np.where(X[u,2]>e[2],.10*ss(.10,.05,dd),0); W=np.zeros((len(V),17)); W[:,4]=1; out.append([*compact(p.skin(X,W),tri(h)),'eye'])
    leg=WB[:,[11,12,13,14,15,16]].sum(1); Y=V[:,1]
    if kind=='A':
        # lungi: a loft round both legs with falling folds
        L=B[leg>.35]; L=np.concatenate([L,B[(WB[:,0]+WB[:,1]>.5)&(WB[:,5:11].sum(1)<.01)]]); n=96; rows=40; th=np.arange(n)/n*2*np.pi; d=np.stack([np.cos(th),np.sin(th)],1); ys=np.linspace(2.55,-6.75,rows); PP=[]
        keep=None
        for j,y in enumerate(ys):
            b=L[np.abs(L[:,1]-y)<.9][:,[0,2]]; cc=np.array([.05,.35]) ; sup=(b@d.T).max(0) # support of the hull
            r=sup-cc@d.T; cs=np.cos(th[:,None]-th[None]); rr=np.where(cs>.05,r[None]/np.maximum(cs,.05),99).min(1); rr=gf(np.r_[rr,rr,rr],2.5)[n:2*n]; keep=rr if keep is None else np.maximum(keep*.9+rr*.1,rr*.985); v=d*keep[:,None]
            t=j/(rows-1); w=.14+.25*t; fo=(.5+.5*np.sin(th*13+1.3*np.sin(th*3+y*.18)+y*.07))**2*.52*(.12+.88*t**.8)+.16*t*np.sin(th*23+y*.3)+.05*np.sin(y*2.1+th*4)*(1-t)
            if j<4: w+=.13*np.sin(np.pi*(j+.5)/4)
            bu=np.exp(-((th-1.35)/.16)**2)*(.35*(1-t)+.12)*ss(0,.03,t); hem=.22*np.sin(th*5+1)*t**6
            vv=v+d*(w+fo+bu)[:,None]; PP.append(np.stack([vv[:,0]+cc[0],np.full(n,y)+hem,vv[:,1]+cc[1]],1))
        PP=np.array(PP); T=[]; idx=lambda j,k:j*n+k%n
        for j in range(rows-1):
            for k in range(n): T+= [[idx(j,k),idx(j,k+1),idx(j+1,k)],[idx(j,k+1),idx(j+1,k+1),idx(j+1,k)]]
        P2=PP.reshape(-1,3); cb=len(P2); P2=np.concatenate([P2,[[.05,-6.35,.4],[.05,2.5,.3]]]); T+= [[idx(rows-1,k),idx(rows-1,k+1),cb] for k in range(n)]+[[idx(0,k+1),idx(0,k),cb+1] for k in range(n)]; out.append([P2,np.array(T),'cloth'])
        hid=(leg>.5)&(Y>-6.2)|((WB[:,0]>.5)&(Y<2.3))
    else:
        # trousers: the leg part of the mesh, widened and creased
        Nn=normals(V,np.concatenate([F['body'][:,0],F['helper-tights'][:,0]])); bot=np.where(V[:,0]<0,-5.6,-6.3); q2=F['helper-tights'][:,0]; yy=V[:,1]; ok=(yy[q2].max(1)<2.75)&(yy[q2].min(1)>np.where(V[q2[:,0],0]<0,-6.0,-6.9)); q2=q2[ok]; t=ss(1.5,-6,yy); wr=.10*np.sin(yy*3.1+V[:,0]*2.3+np.sin(V[:,2]*3))*ss(2.5,0,np.abs(yy+3.2))+.07*np.sin(yy*1.7+V[:,2]*4)+.10*noise3(V,1.5,5); X=V+Nn*(.22+.26*t+wr)[:,None]
        WT=WB.copy(); out.append([*compact(p.skin(X,WT),tri(q2)),'cloth']); hid=(leg>.5)&(Y>-5.4)|((WB[:,0]>.5)&(Y<2.0))
    q=q[~hid[q].all(1)]; out.insert(0,[*compact(B,tri(q)),'skin'])
    # rifle: barrel, fore-end, flattened butt
    G,ax,bk,fw=rf; up=nz(np.array([0,1,0])-ax*ax[1]); sdv=np.cross(ax,up); prof=[(-bk,.10,.02,-.45),(-bk,.72,.27,-.42),(-bk+.25,.80,.30,-.40),(-bk*.55,.58,.30,-.25),(-bk*.2,.40,.31,-.04),(0,.36,.33,0),(1.3,.47,.36,.0),(2.2,.47,.36,.02),(4.4,.40,.34,.05),(5.0,.36,.32,.06),(5.05,.28,.27,.1),(fw-.35,.27,.26,.1),(fw-.33,.33,.31,.1),(fw,.33,.31,.1),(fw,.17,.16,.1),(fw-.5,.15,.14,.1)]; prof=[x for x in prof if x[0]<=fw]
    n=20; th=np.arange(n)/n*2*np.pi; P=[]; T=[]
    for (s0,h,w,o) in prof:
        ce=np.abs(np.cos(th))**.75*np.sign(np.cos(th)); si=np.abs(np.sin(th))**.75*np.sign(np.sin(th)); P.append(G+ax*s0+up*o+ce[:,None]*w*sdv+si[:,None]*h*up)
    for j in range(len(prof)-1):
        for k in range(n): a,b=j*n+k,j*n+(k+1)%n; T+=[[a,a+n,b],[b,a+n,b+n]]
    P=np.concatenate(P); ct=len(P); P=np.concatenate([P,[G+ax*-bk+up*-.45]]); T+=[[k,(k+1)%n,ct] for k in range(n)]; T=np.array(T); out.append([P,T,'gun'])
    return out,p
def fix(P,T,nm): # outward facing
    c=P.mean(0); n=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); return T if (n*(P[T].mean(1)-c)).sum()>0 else T[:,::-1]
SC=.2529
def place(kind,dx,dz):
    o,p=figure(kind); r=[]
    for P,T,n in o: r.append(((P-[0,-8.18,0])*SC+[dx,0,dz],fix(P,T,n),n))
    return r
def thin(P,T,g):
    c=g(P) if callable(g) else np.full(len(P),g); lv=np.round(np.log2(c/.008)*2).astype(int); c=.008*2**(lv/2); k=np.c_[np.floor(P/c[:,None]).astype(int),lv]; u,i=np.unique(k,axis=0,return_inverse=True); i=i.reshape(-1); n=np.bincount(i); Q=np.stack([np.bincount(i,P[:,a])/n for a in range(3)],1); T=i[T]; T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])]; return compact(Q,T)
def render(parts,yaw,pitch,W,H,s,cx,cy,out):
    Ps=[];Ns=[]; rg=np.random.default_rng(1)
    for P,T,_ in parts:
        n=np.zeros_like(P); f=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); [np.add.at(n,T[:,k],f) for k in range(3)]; n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12; ar=np.linalg.norm(f,axis=1)/2; m=np.minimum(400,np.ceil(ar*s*s*3).astype(int)+1); i=np.repeat(np.arange(len(T)),m); a=rg.random((len(i),2)); fl=a.sum(1)>1; a[fl]=1-a[fl]; w=np.c_[1-a.sum(1),a]; Ps.append((P[T[i]]*w[...,None]).sum(1)); Ns.append((n[T[i]]*w[...,None]).sum(1))
    P=np.concatenate(Ps); N=np.concatenate(Ns); R=rot([1,0,0],pitch)@rot([0,1,0],yaw); P=P@R.T; L=nz([-.45,.75,.55]); l=np.clip(N@L,0,1)*.75+.25+.1*N[:,1]; x=((P[:,0]-cx)*s+W/2).astype(int); y=(H/2-(P[:,1]-cy)*s).astype(int); k=(x>=0)&(x<W)&(y>=0)&(y<H)&((N@R.T)[:,2]>-.05); x,y,z,l=x[k],y[k],P[k,2],l[k]; o=np.argsort(z); im_=np.zeros((H,W,3),np.uint8)+np.array([150,175,205],np.uint8); im_[y[o],x[o]]=(np.clip(l[o,None]*np.array([190,105,82])*1.1,0,255)).astype(np.uint8); Image.fromarray(im_).save(out)
if __name__=='__main__':
    parts=[]
    for o in (place('A',-.72,0),place('B',.52,.55)):
        hy=o[0][0][:,1].max(); hd=lambda P,hy=hy:np.where(P[:,1]>3.75,.0095,.035) if hy>4.7 else np.where(P[:,1]>3.45,.0095,.035)
        for P,T,n in o: parts.append((*thin(P,T,hd if n=='skin' else .012 if n=='eye' else .03 if n=='gun' else .035),n))
    print([(len(p[0]),len(p[1]),p[2]) for p in parts])
    #pickle.dump(parts,open('./st.pkl','wb'))
    for i,(y,pt,s,cx,cy,w,h) in enumerate([(0,-14,150,.2,2.2,760,820),(-55,-8,150,.2,2.2,760,820),(0,-10,380,0,3.75,760,820)]): render(parts,y,pt,w,h,s,cx,cy,f'st{i}.png')
    s=Image.new('RGB',(2280,820)); [s.paste(Image.open(f'st{i}.png'),(760*i,0)) for i in range(3)]; s.save('st.jpg',quality=88)

    import struct,gzip; KI=dict(skin=0,eye=1,cloth=2,gun=3); P=[];T=[];K=[];b=0
    for p,t,n in parts: P.append(p);T.append(t+b);K.append((len(p),KI[n]));b+=len(p)
    P=np.concatenate(P);T=np.concatenate(T); assert len(P)<65536; q=np.round(P/5*32000).astype('<i2'); print(len(P),len(T))
    open('shabash.bin','wb').write(struct.pack('<III',len(P),len(T),len(K))+np.array(K,'<u4').tobytes()+q.tobytes()+T.astype('<u2').tobytes()); print(os.path.getsize('shabash.bin'),len(gzip.compress(open('shabash.bin','rb').read())))
