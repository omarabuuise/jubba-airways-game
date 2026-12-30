# Dhawaaq dabiici ah oo keliya: dabayl, shimbiro, hirar, ciid iyo hawo. Ma jiraan qalab, garaac ama laxan.
import numpy as np,sys
from scipy.signal import butter,sosfilt
from scipy.io import wavfile
sr=44100;rng=np.random.default_rng(7)
f=lambda x,lo,hi:sosfilt(butter(2,[lo,hi],'band',fs=sr,output='sos'),x)
def make(out,END,cuts,rises,birds,sea,taps=()):
    N=int(sr*END);t=np.arange(N)/sr;o=np.zeros((N,2))
    def slow(s,d):k=rng.normal(size=int(END/d)+4);return np.interp(t/d+s,np.arange(len(k)),k)
    for c in(0,1):
        w=f(rng.normal(size=N),90,520);w/=w.std();g=np.clip(.55+.28*slow(c*.2,2.6),.15,1.3);o[:,c]+=.030*w*g
        w=f(rng.normal(size=N),700,2100);w/=w.std();o[:,c]+=.0065*w*np.clip(.5+.4*slow(c*.3,1.7),0,1.4)**2
    def add(x,a,v,pan=0):
        i=int(a*sr);
        if i<0:x=x[-i:];i=0
        n=min(len(x),N-i)
        if n>0:o[i:i+n,0]+=x[:n]*v*(1-max(0,pan));o[i:i+n,1]+=x[:n]*v*(1+min(0,pan))
    for a,b in sea:  # hirar
        i=a
        while i<b:
            d=rng.uniform(3.2,4.6);q=np.arange(int(sr*d))/sr;x=f(rng.normal(size=len(q)),220,3600);x/=x.std();add(x*np.sin(np.pi*q/d)**2.2,i,.035,rng.uniform(-.4,.4));i+=d*.62
    for a,b in birds:  # shimbiro: ciyo gaagaaban oo aan laxan lahayn
        i=a+rng.uniform(0,.5)
        while i<b:
            p=rng.uniform(-.7,.7);v=rng.uniform(.010,.024);k=i
            for _ in range(rng.integers(1,5)):
                d=rng.uniform(.045,.11);q=np.arange(int(sr*d))/sr;f0=rng.uniform(2900,5200);sw=rng.uniform(-9000,9000)
                add(np.sin(2*np.pi*(f0*q+sw*q*q/2))*np.sin(np.pi*q/d)**2,k,v,p);k+=d+rng.uniform(.03,.12)
            i+=rng.uniform(.5,1.7)
    for c in cuts:  # hawo dhaqaaqda
        d=.85;q=np.arange(int(sr*d))/sr;x=f(rng.normal(size=len(q)),260,2600);x/=x.std();add(x*(np.sin(np.pi*np.minimum(1,q/d))**3),c-.45,.075,rng.uniform(-.2,.2))
    for a,d in rises:  # ciid iyo dhagax isu tagaya
        q=np.arange(int(sr*d))/sr;x=f(rng.normal(size=len(q)),500,4200);x/=x.std();gr=(rng.random(len(q))<.0016*np.sin(np.pi*q/d))*rng.normal(size=len(q))*26;gr=f(gr,600,3400);add((x*.35*np.sin(np.pi*q/d)**2+gr),a,.05)
        y=f(rng.normal(size=len(q)),45,150);y/=y.std();add(y*np.sin(np.pi*q/d)**2,a,.05)
    for a in taps:
        q=np.arange(int(sr*.05))/sr;add(f(rng.normal(size=len(q)),900,3200)*np.exp(-q*110),a,.30)
    e=np.minimum(1,t/.5)*np.minimum(1,(END-t)/1.2);o*=e[:,None];pk=np.abs(o).max();o*=.5/pk if pk>.5 else 1
    wavfile.write(out,sr,(o*32767).astype('int16'));print(out,np.sqrt((o**2).mean()),np.abs(o).max())
make('dab_film.wav',55.4,[5.25,6.05,6.85,7.65,8.5,9.3,10.3,15.05,19.75,26.2,31.15,33.45,49.75],[(10.6,2.9),(20,5.6),(33.6,3)],[(5.3,15),(20,31),(33.6,49)],[(31.2,49.5)])
make('dab_tus.wav',39.0,[3.2,7,11,15.6,21.4,26.6,29.2,33.6],[(16.2,3.1)],[(16.5,33)],[(16,33)],[12.3,14.7,22.3,27.4,29.9,31.3,32.6])
make('dab_v1.wav',28.5,[6.7,9.1,11.6,13.7,16.1,18.2,20.6,23.9],[(6.8,1.6),(9.2,1.6),(11.7,1.6),(13.8,1.6),(16.2,1.6),(18.3,1.6),(20.7,1.6)],[(6.8,23.8)],[(9.1,11.6)])
