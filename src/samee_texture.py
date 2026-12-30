# Samee texture-yo dabiici u eg oo is-haysta (tileable). Dhammaan waa la xisaabiyay, sawir cid kale leedahay kuma jiraan.
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as gf, distance_transform_edt as edt
N=1024;rng=np.random.default_rng(7)
Y,X=np.mgrid[0:N,0:N]/N
def noise(beta=2.,lo=1,hi=512,sx=1,sy=1,seed=None):
    r=np.random.default_rng(seed) if seed is not None else rng
    fy=np.fft.fftfreq(N)*N*sy;fx=np.fft.fftfreq(N)*N*sx;f=np.hypot(*np.meshgrid(fx,fy));f[0,0]=1
    a=f**(-beta/2);a[(f<lo)|(f>hi)]=0
    n=np.fft.ifft2(np.fft.fft2(r.normal(size=(N,N)))*a).real;return (n-n.mean())/n.std()
def W(a,s):return gf(a,s,mode='wrap')
def col(*c):return np.array(c)/255.
def ss(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def mix(a,b,t):t=t[...,None] if np.ndim(t)==2 else t;return a*(1-t)+b*t
def save(name,rgb,h,k,q=84,size=N):
    gx=(np.roll(h,-1,1)-np.roll(h,1,1))*k;gy=(np.roll(h,-1,0)-np.roll(h,1,0))*k
    n=np.dstack([-gx,gy,np.ones_like(h)]);n/=np.linalg.norm(n,axis=2,keepdims=True)
    i=Image.fromarray((np.clip(rgb,0,1)*255).astype('uint8'));m=Image.fromarray(((n*.5+.5)*255).astype('uint8'))
    if size!=N:i=i.resize((size,size),3);m=m.resize((size,size),3)
    i.save(f'site/t/{name}.jpg',quality=q);m.save(f'site/t/{name}_n.jpg',quality=86)
def blocks(rows,wmin,wmax,joint,jit=.0):
    """id, masaafada cidhifka, tirooyinka dhagax kasta"""
    ids=np.zeros((N,N),int);d=np.zeros((N,N));k=0;H=N//rows
    for r in range(rows):
        xs=[0]
        while xs[-1]<N-wmin*N*.9:
            xs.append(min(N,xs[-1]+int(rng.uniform(wmin,wmax)*N)))
        xs[-1]=N;off=rng.integers(0,N)
        row_id=np.zeros(N,int);dx=np.zeros(N)
        for a,b in zip(xs,xs[1:]):
            p=np.arange(a,b);q=(p+off)%N;row_id[q]=k;dx[q]=np.minimum(p-a,b-1-p);k+=1
        dy=np.minimum(np.arange(H),H-1-np.arange(H))
        ids[r*H:(r+1)*H]=row_id;d[r*H:(r+1)*H]=np.minimum(dx[None],dy[:,None])
    return ids,d,rng.random(k),rng.random(k)
fine=noise(1.2,20,512,seed=1);med=noise(2,6,300,seed=2);big=noise(3,1,40,seed=3)
# dhagax la jaray
ids,d,a,b=blocks(8,.16,.3,4);wob=d+W(noise(1.6,12,200,seed=4),1)*1.6;m=ss(1.5,6,wob)
pits=ss(1.35,2.3,noise(1.1,25,260,seed=5));h=m*(1+.10*(a[ids]-.5))+.05*med*m+.025*fine-.22*pits*m
c=mix(col(222,214,199),col(243,238,228),a[ids]);c=mix(c,col(214,190,158),.45*ss(.55,1,b[ids]));c*=(1+.05*med+.035*fine+.05*big)[...,None];c=mix(c*.66,c,m);c=mix(c,c*.62,pits*.75)
save('dhagax',c,W(h,.7),5)
# leben
ids,d,a,b=blocks(16,.11,.14,3);m=ss(1,5,d+W(noise(1.4,20,300,seed=6),1)*1.3);h=m*(1+.18*(a[ids]-.5))+.05*med*m+.03*fine
c=mix(col(214,196,170),col(245,226,198),a[ids]);c=mix(c,col(196,158,120),.55*ss(.6,1,b[ids]));c*=(1+.06*med+.05*fine)[...,None];c=mix(np.ones_like(c)*col(205,196,180)*(1+.05*fine)[...,None],c,m);save('leben',c,W(h,.6),5)
# dhagax shacaab / qallafsan
P=rng.random((190,2))*N;from scipy.spatial import cKDTree
Q=np.concatenate([P+np.array([i,j])*N for i in(-1,0,1) for j in(-1,0,1)]);t=cKDTree(Q);pt=np.dstack([X*N+W(noise(2,3,60,seed=8),2)*7,(Y*N+W(noise(2,3,60,seed=9),2)*7)*1.25%(1.25*N)/1.25]).reshape(-1,2)
dd,ii=t.query(pt,2);e=(dd[:,1]-dd[:,0]).reshape(N,N);idv=(ii[:,0]%190).reshape(N,N);a=rng.random(190);m=ss(3,17,e);holes=ss(.9,2,noise(1,30,220,seed=10))
h=m*(.8+.4*a[idv])+.12*med*m-.35*holes*m+.05*fine;c=mix(col(205,194,174),col(243,236,222),a[idv])*(1+.07*med+.05*fine)[...,None];c=mix(c*.58,c,m);c=mix(c,c*.55,holes*.8);save('shacaab',c,W(h,.8),6)
# malaas (plaster)
cr=np.abs(noise(2.2,3,120,seed=11));crack=ss(.035,.0,cr)*ss(.4,1.4,noise(3,1,8,seed=12));st=noise(2.6,1,60,sx=1,sy=.25,seed=13);h=.25*med+.10*fine-.9*crack+.2*W(noise(2.4,3,80,seed=14),2)
c=col(238,232,220)*(1+.035*big+.03*med+.02*fine)[...,None];c=mix(c,c*col(222,205,180)/1.0*1.05,.35*ss(.2,2,st));c=mix(c,c*.6,crack);save('malaas',c,W(h,1),1.6)
# marmar
w1=noise(3,1,30,seed=15);w2=noise(3,1,30,seed=16)
from scipy.ndimage import map_coordinates as mc
def warp(f,s):return mc(f,[(Y*N+w1*s)%N,(X*N+w2*s)%N],order=1,mode='wrap')
v=np.abs(warp(noise(2.6,2,40,seed=17),46));vn=ss(.10,0,v)*.8+ss(.6,0,v)*.25;v2=ss(.05,0,np.abs(warp(noise(2.4,4,80,seed=18),30)))*.4
ids,d,a,b=blocks(4,.24,.26,1);j=ss(.2,1.8,d);c=col(246,243,238)*(1+.02*big+.05*(a[ids]-.5))[...,None];c=mix(c,col(168,166,168),np.clip(vn*.42+v2*.5,0,.6));c=mix(c*.72,c,j);save('marmar',c,W(j*1.+.006*fine,.6),1.6)
# dhoobo
sw=np.zeros((N,N))
for _ in range(900):
    x0,y0=rng.random(2)*N;an=rng.random()*3.14;L=rng.integers(8,30);tt=np.arange(L);sw[((y0+np.sin(an)*tt)%N).astype(int),((x0+np.cos(an)*tt)%N).astype(int)]=1
sw=W(sw,.6);lum=noise(2.2,3,90,seed=19);hand=noise(2.4,2,40,sx=.35,sy=1,seed=20);h=.35*lum+.3*hand+.08*fine+.5*sw;c=col(226,205,176)*(1+.06*lum+.05*hand+.05*fine)[...,None];c=mix(c,col(246,228,190),np.clip(sw*1.2,0,.7));ck=ss(.03,0,np.abs(noise(2,5,120,seed=21)))*ss(.2,1.2,big);c=mix(c,c*.6,ck);save('dhoobo',c,W(h-1.*ck,1),2.2)
# ciid
rp=np.sin((Y*22+.35*noise(3,1,14,seed=22))*6.283)*ss(-1,1,noise(3,1,6,seed=23));gr=noise(.3,100,512,seed=24);h=.5*rp+.3*med+.12*gr;c=col(232,214,184)*(1+.03*rp+.05*big+.03*med+.05*gr)[...,None];peb=ss(2.5,3.1,noise(.9,30,200,seed=25));c=mix(c,col(160,140,115),peb*.7);save('ciid',c,W(h+1.6*peb,.8),1.5)
# sagxad dhagax
ids,d,a,b=blocks(8,.12,.25,2);m=ss(.8,4.5,d+W(noise(1.5,15,200,seed=26),1));c=mix(col(205,200,190),col(236,232,224),a[ids])*(1+.05*med+.03*fine+.05*big)[...,None];c=mix(c*.55,c,m);save('sagxad',c,W(m+.05*med*m+.02*fine,.8),3)
# saqaf dhoobo guduudan (tiles)
R=14;C=16;u=(X*C)%1;vv=(Y*R)%1;arc=np.sqrt(np.clip(1-(2*u-1)**2,0,1));h=arc*.9+(1-vv)*.45;tid=((X*C).astype(int)+(Y*R).astype(int)*C);a=rng.random(R*C);c=mix(col(176,92,58),col(222,142,98),a[tid])*(1+.07*med+.05*fine)[...,None];c*=(.45+.55*ss(0,.6,arc))[...,None]*(.6+.4*ss(0,.13,vv))[...,None];c=mix(c,col(128,122,100),.35*ss(.7,2.2,big+med*.5));save('saqaf',c,W(h,1),7)
# rasaas (qubbadaha)
u=(X*6)%1;se=np.minimum(u,1-u);sm=np.exp(-(se/.022)**2);vv=(Y*3)%1;hs=np.exp(-(np.minimum(vv,1-vv)/.012)**2);h=sm+.5*hs+.12*W(noise(2.4,3,60,seed=27),2);c=col(196,204,208)*(1+.07*big+.07*med+.02*fine)[...,None];c=mix(c,col(226,230,230),.4*ss(.3,2,noise(2.4,2,80,sx=1,sy=.2,seed=28)));c*=(1-.25*np.maximum(sm,hs))[...,None];save('rasaas',c,W(h,1.2),4,size=512)
# alwaax
g=noise(2,4,400,sx=.06,sy=1,seed=29);k=(Y*8)%1;ed=np.minimum(k,1-k);j=ss(.0,.03,ed);a=rng.random(8);c=mix(col(150,104,66),col(196,146,98),a[(Y*8).astype(int)])*(1+.13*g+.04*fine)[...,None];c=mix(c*.3,c,j);save('alwaax',c,W(j+.12*g,.7),3,size=512)
# cows iyo ciid
bl=noise(.4,60,512,seed=30);c=mix(col(92,112,48),col(148,158,82),ss(-1.5,1.5,bl));c=mix(c,col(168,150,104),.55*ss(.4,1.6,noise(2.6,2,60,seed=31)));c*=(1+.08*big+.10*med)[...,None];save('cows',c,W(bl*.5+.4*med,.8),2)
# buur
r1=np.abs(noise(2.4,3,300,seed=32));h=1.4*np.clip(r1,0,2)+.3*med;c=col(196,174,148)*(1+.10*med+.07*fine+.12*big)[...,None];c*=(.6+.4*ss(0,.5,r1))[...,None];save('buur',c,W(h,.8),3)
# noise RGBA (cimilada iyo daruuraha)
q=np.dstack([noise(2.4,1,120,seed=40),noise(2.4,2,200,seed=41),noise(2.6,1,200,seed=42)]);Image.fromarray((np.clip(q/6+.5,0,1)*255).astype('uint8')).resize((512,512),3).save('site/t/buuq.png')
