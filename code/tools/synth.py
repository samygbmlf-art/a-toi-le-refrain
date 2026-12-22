"""Banque d'instruments : 100 % synthèse, aucun échantillon tiers."""
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
SR=44100
rng=np.random.default_rng(7)
def T(d): return np.arange(int(d*SR))/SR
def flt(x,kind,f,o=2):
    f=np.clip(np.asarray(f,float),20,SR*.47)
    return sosfilt(butter(o,f,kind,fs=SR,output='sos'),x)
def env(n,a,d,s,r,hold):
    t=np.arange(n)/SR
    e=np.where(t<a,t/max(a,1e-4),s+(1-s)*np.exp(-(t-a)/max(d,1e-3)))
    rel=t>hold
    e[rel]*=np.exp(-(t[rel]-hold)/max(r,1e-3)*3)
    return e
def saw(f,t,ph=0):
    p=(f*t+ph)%1; dt=f/SR; y=2*p-1
    a=p<dt; x=p[a]/dt; y[a]-=x+x-x*x-1
    b=p>1-dt; x=(p[b]-1)/dt; y[b]-=x*x+x+x+1
    return y
def pulse(f,t,w=.5,ph=0): return (saw(f,t,ph)-saw(f,t,ph+w))*.7
def fsweep(x,hi,lo,dec):
    """filtre balayé par fondu entre trois filtres fixes"""
    t=np.arange(len(x))/SR; k=np.exp(-t/dec)
    m=(hi*lo)**.5
    A,B,C=flt(x,'low',hi),flt(x,'low',m),flt(x,'low',lo)
    w1=np.clip(k*2-1,0,1); w3=np.clip(1-k*2,0,1); return A*w1+B*(1-w1-w3)+C*w3
# ---------- mélodiques : (f, durée) -> mono
def bass(f,d):
    t=T(d+.12); x=saw(f,t)*.6+pulse(f,t,.4)*.3+np.sin(2*np.pi*f*t)*.8
    return fsweep(x,1500,320,.16)*env(len(t),.004,.35,.65,.09,d)
def subbass(f,d):
    t=T(d+.15); return np.tanh(1.6*np.sin(2*np.pi*(f*t+ .35*(1-np.exp(-t*40)))))*env(len(t),.005,.9,.5,.12,d)
def upright(f,d):
    t=T(d+.2); x=sum(np.sin(2*np.pi*f*k*t)*np.exp(-t*(2.2+k*1.6))/k**1.2 for k in range(1,8))
    return x*env(len(t),.004,2,.8,.12,d)+flt(rng.normal(0,.12,len(t)),'low',900)*np.exp(-t*70)
def piano(f,d):
    t=T(min(d+.5,3.2)); y=0
    for k in range(1,13):
        fk=f*k*np.sqrt(1+.00035*k*k)
        if fk>13000: break
        a=1/k**1.25*(1-.6*abs(np.sin(np.pi*k/7.5))**8)
        y=y+a*(np.exp(-t*(.7+.38*k)*(f/260)**.45)*.65+.35*np.exp(-t*(2.4+k)))*np.sin(2*np.pi*fk*t+k)
    y+=flt(rng.normal(0,.25,len(t)),'band',[300,3000])*np.exp(-t*110)
    return y*env(len(t),.002,9,1,.22,d)
def epiano(f,d):
    t=T(min(d+.4,3)); m=np.sin(2*np.pi*f*14*t)*np.exp(-t*14)*.35+np.sin(2*np.pi*f*t)*np.exp(-t*2.2)*1.1
    return np.sin(2*np.pi*f*t+m)*np.exp(-t*1.1)*(1+.12*np.sin(2*np.pi*5.2*t))*env(len(t),.003,9,1,.25,d)
_ks={}
def pluck(f,d,bright=.5,decay=.996):
    k=(round(f,1),bright,decay)
    if k not in _ks:
        n=int(2.6*SR); P=SR/f; N=int(P); 
        ex=flt(rng.uniform(-1,1,N+1),'low',2200+9000*bright,1)
        y=np.zeros(n); y[:N+1]=ex; fr=P-N
        # Karplus-Strong par blocs d'une période
        i=N+1
        while i<n:
            m=min(N-1,n-i); s=np.arange(i,i+m)
            a=y[s-N]*(1-fr)+y[s-N-1]*fr; b=y[s-N+1]*(1-fr)+y[s-N]*fr if N>1 else a
            y[s]=decay*(.5*a+.5*b)*1; i+=m
        _ks[k]=y-np.mean(y)
    y=_ks[k][:int((d+.25)*SR)].copy(); return y*env(len(y),.001,9,1,.14,d)
def nylon(f,d): return flt(pluck(f,d,.22,.9965),'low',4200)*1.2
def steel(f,d): return pluck(f,d,.75,.9975)
def dist(f,d,mute=False):
    t=T(d+.1); x=0
    for m,dt in((1,1.002),(1,.998),(1.4983,1.001),(2,.9995)): x=x+saw(f*m*dt,t,rng.random())*(.8 if m<2 else .5)
    x=np.tanh(flt(x,'high',90)*3.2)
    x=flt(flt(x,'low',3600 if not mute else 1700,3),'high',80)+.35*flt(x,'band',[1800,3400])
    return x*env(len(t),.004,.07 if mute else 5,.15 if mute else .95,.05,d)
def pad(f,d):
    t=T(d+.7); x=sum(saw(f*(1+c),t,rng.random()) for c in(-.006,-.002,.003,.007))
    return flt(x*.35,'low',1700)*env(len(t),.28,3,.85,.6,d)
def strings(f,d):
    t=T(d+.5); v=1+.0035*np.sin(2*np.pi*5.4*t)*np.clip(t*3,0,1)
    ph=np.cumsum(f*v)/SR; x=0
    for c in(-.004,0,.005):
        for k in range(1,14):
            if f*k>9000:break
            x=x+np.sin(2*np.pi*ph*k*(1+c)+k*c*900)/k*.4
    return flt(x,'low',4200)*env(len(t),.12,3,.9,.4,d)
def brass(f,d):
    t=T(d+.12); x=sum(saw(f*(1+c),t,rng.random()) for c in(-.004,0,.004))*.4
    e=np.clip(t/.05,0,1); return (flt(x,'low',900)*(1-e*.7)+flt(x,'low',3400)*e*.8)*env(len(t),.025,.25,.75,.08,d)
def organ(f,d):
    t=T(d+.1); w=1+.002*np.sin(2*np.pi*6.3*t); ph=np.cumsum(f*w)/SR
    return sum(a*np.sin(2*np.pi*ph*k) for k,a in((.5,.5),(1,.8),(1.5,.35),(2,.6),(3,.35),(4,.3),(6,.12),(8,.12)))*.5*env(len(t),.012,9,1,.06,d)
def accordion(f,d):
    t=T(d+.12); x=sum(pulse(f*(1+c),t,.32,rng.random()) for c in(-.0045,0,.0048))*.4+pulse(f*2.004,t,.3)*.14
    return flt(flt(x,'low',4800),'high',160)*env(len(t),.035,9,.95,.07,d)*(1+.05*np.sin(2*np.pi*5*t))
def bell(f,d):
    t=T(1.8); return sum(a*np.sin(2*np.pi*f*r*t)*np.exp(-t*q) for r,a,q in((1,1,2.4),(2.76,.45,5),(5.4,.22,9),(8.9,.08,14)))
def mbox(f,d):
    t=T(1.6); return sum(a*np.sin(2*np.pi*f*r*t)*np.exp(-t*q) for r,a,q in((1,1,3.2),(4.02,.28,9),(9.1,.08,18)))
def supersaw(f,d):
    t=T(d+.18); x=sum(saw(f*(1+c),t,rng.random()) for c in(-.011,-.006,-.0025,0,.003,.0065,.0105))*.3
    return flt(x,'high',140)*env(len(t),.006,.5,.7,.13,d)
def polysyn(f,d):
    t=T(d+.2); x=(saw(f*1.003,t,.2)+saw(f*.997,t,.7)+pulse(f,t,.35))*.4
    return fsweep(x,5200,900,.22)*env(len(t),.004,.3,.5,.15,d)
def sqarp(f,d):
    t=T(d+.15); return fsweep(pulse(f,t,.25),4800,900,.09)*env(len(t),.002,.12,.35,.12,d)
def clar(f,d):
    t=T(d+.08); v=1+.003*np.sin(2*np.pi*5*t)*np.clip(t*4-.6,0,1); ph=np.cumsum(f*v)/SR
    return sum(a*np.sin(2*np.pi*ph*k) for k,a in((1,1),(2,.08),(3,.42),(5,.2),(7,.08),(9,.04)))*.6*env(len(t),.03,9,1,.05,d)
def whistle(f,d):
    t=T(d+.1); v=1+.004*np.sin(2*np.pi*5.5*t)*np.clip(t*4-.4,0,1); ph=np.cumsum(f*v)/SR
    return (np.sin(2*np.pi*ph)+.12*np.sin(4*np.pi*ph))*env(len(t),.03,9,1,.06,d)+flt(rng.normal(0,.05,len(t)),'band',[f*.9,min(f*1.2,9000)])*env(len(t),.03,9,1,.06,d)
def lead(f,d):
    t=T(d+.2); v=1+.004*np.sin(2*np.pi*5.6*t)*np.clip(t*3-.5,0,1); ph=np.cumsum(f*v)/SR
    x=2*(ph%1)-1+.7*(2*((ph*1.004+.3)%1)-1); return flt(x,'low',2900)*.5*env(len(t),.008,.4,.7,.16,d)
# ---------- percussions
def kick(p=1.):
    t=T(.42); return np.tanh(1.7*np.sin(2*np.pi*(48*t*p+ 9*(1-np.exp(-t*38)))) )*np.exp(-t*8.5)+flt(rng.normal(0,.5,len(t)),'high',2500)*np.exp(-t*320)
def k808():
    t=T(.9); return np.tanh(2*np.sin(2*np.pi*(43*t+7*(1-np.exp(-t*30)))))*np.exp(-t*3.6)
def snare():
    t=T(.28); return .55*np.sin(2*np.pi*(185*t+3*(1-np.exp(-t*50))))*np.exp(-t*24)+flt(rng.normal(0,.8,len(t)),'band',[900,9500])*np.exp(-t*17)
def gated():
    t=T(.36); x=snare(); y=np.zeros(len(t)); y[:len(x)]+=x; n=flt(rng.normal(0,.55,len(t)),'band',[400,7000])*np.where(t<.2,1,np.exp(-(t-.2)*45)); return y+n*.6
def clap():
    t=T(.26); e=sum(np.where(t>=o,np.exp(-(t-o)*q),0) for o,q in((0,260),(.011,260),(.022,260),(.032,22))); return flt(rng.normal(0,.9,len(t)),'band',[900,5200])*e
def hat(o=False):
    t=T(.3 if o else .07); x=flt(rng.normal(0,.7,len(t)),'high',7600); return x*np.exp(-t*(11 if o else 65))
def shaker():
    t=T(.1); return flt(rng.normal(0,.5,len(t)),'band',[4500,11000])*np.sin(np.pi*np.clip(t/.09,0,1))**1.5
def tamb():
    t=T(.22); return (flt(rng.normal(0,.6,len(t)),'high',6500)+.15*sum(np.sin(2*np.pi*f*t) for f in(5200,6870,8110)))*np.exp(-t*20)
def sleigh():
    t=T(.25); return sum(np.sin(2*np.pi*f*t+f) for f in(4180,4870,5610,6420,7350))*.12*np.exp(-t*15)+flt(rng.normal(0,.12,len(t)),'high',7000)*np.exp(-t*25)
def crash():
    t=T(2.2); return flt(rng.normal(0,.6,len(t)),'high',3800)*np.exp(-t*2.1)
def tom(f=110):
    t=T(.4); return np.sin(2*np.pi*(f*t+4*(1-np.exp(-t*25))))*np.exp(-t*9)
def brush():
    t=T(.2); return flt(rng.normal(0,.5,len(t)),'band',[1500,8000])*np.exp(-t*20)*np.clip(t*60,0,1)
def ride():
    t=T(.5); return (flt(rng.normal(0,.3,len(t)),'high',7000)+.12*sum(np.sin(2*np.pi*f*t) for f in(3140,4270,5630)))*np.exp(-t*8)
# ---------- voix-guide à formants
F={'a':(750,1250,2600),'e':(420,2050,2700),'E':(560,1800,2600),'i':(280,2250,3000),'o':(420,800,2500),'O':(560,950,2500),'u':(300,750,2300),'y':(280,1850,2400),'2':(400,1500,2400),'x':(480,1400,2500),'A':(620,1050,2500)}
def voice(events,total,gain_breath=.02):
    """events: (t,d,f,voyelle,attaque) → ligne chantée continue, additive, deux prises désaccordées"""
    hop=128; n=int(total*SR); m=n//hop+2; f0=np.zeros(m); amp=np.zeros(m); fm=np.zeros((m,3)); last=0
    tt=np.arange(m)*hop/SR; prevf=None; noise=np.zeros(n)
    fm[:]=F['a']
    for t,d,f,v,c in events:
        i,j=int(t*SR/hop),int((t+d)*SR/hop); j=max(j,i+4)
        f0[last:j]=f
        if last and i-last<30: f0[last:i]=prevf
        amp[i:j]=1; fm[i:]=F[v]; k=max(1,int(.022*SR/hop)); amp[max(0,j-k):j]*=np.linspace(1,.3,j-max(0,j-k)); 
        if c in 'ptkbdgqc': amp[i:i+max(1,k//2)]=.05
        if c in 'sfvzjxctkp':
            L=int((.075 if c in'sfxzj' else .03)*SR); a=max(0,int(t*SR)-L//2)
            nb=rng.normal(0,1,L)*np.hanning(L); nb=flt(nb,'high',4200 if c in'sz' else 2200); e=min(n,a+L); noise[a:e]+=nb[:e-a]
        last=j; prevf=f
    f0[last:]=prevf or 200
    ker=np.hanning(9); ker/=ker.sum(); g=lambda x,k=ker:np.convolve(np.pad(x,(len(k)//2,)*2,'edge'),k,'valid')
    lf=g(np.log2(np.maximum(f0,40))); amp=g(amp); fm=np.stack([g(fm[:,q],np.hanning(15)/np.hanning(15).sum()) for q in range(3)],1)
    out=np.zeros((2,n)); ts=np.arange(n)/SR
    for ch,(det,vr,vp) in enumerate(((1.0025,5.3,0),(.9972,5.7,1.3))):
        vib=.012*np.sin(2*np.pi*vr*tt+vp)*np.clip(amp,0,1); drift=.004*np.sin(tt*2.1+ch*3)
        ff=2**(lf+vib+drift)*det; ph=np.cumsum(np.interp(ts,tt,ff))/SR; ph=ph%1
        for k in range(1,30):
            fk=ff*k
            G=sum(a*np.exp(-((fk-fm[:,q])/bw)**2) for q,(a,bw) in enumerate(((1,130),(.55,190),(.28,280)))) + .05
            G=G*(k**-.35)*(fk<9000)*amp
            out[ch]+=np.interp(ts,tt,G)*np.sin(2*np.pi*((ph*k)%1))
    out+=noise*.1+0
    return out*.35
def ir(sec,dark=5000,seed=1):
    r=np.random.default_rng(seed); t=T(sec); x=r.normal(0,1,(2,len(t)))*np.exp(-t*6.5/sec); x[:,:int(.012*SR)]=0
    x=flt(flt(x,'low',dark),'high',220); return x/np.sqrt((x**2).sum(1,keepdims=True))
def reverb(x,sec,dark=5000): return np.stack([fftconvolve(x[c],ir(sec,dark)[c])[:x.shape[1]] for c in(0,1)])
class Mix:
    def __init__(s,total): s.n=int(total*SR); s.b={}
    def add(s,bus,x,t,g=1.,pan=0.):
        b=s.b.setdefault(bus,np.zeros((2,s.n))); i=int(t*SR)
        if i<0: x=x[...,-i:]; i=0
        e=min(s.n,i+x.shape[-1]); 
        if e<=i: return
        if x.ndim==1: x=np.stack([x*np.cos((pan+1)*np.pi/4),x*np.sin((pan+1)*np.pi/4)])*1.2
        b[:,i:e]+=x[:,:e-i]*g
