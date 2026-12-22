"""Bruitages, public et générique : synthèse intégrale."""
import numpy as np, subprocess
from synth import *; from render import save, hz
r=np.random.default_rng(11); O='../public/sfx/'
def st(x): return x if x.ndim==2 else np.stack([x,x])
def rv(x,s=1.8,w=.35,tail=1.): x=st(x); x=np.pad(x,((0,0),(0,int(tail*SR)))); return x+reverb(x,s)*w
def out(n,x,g=.9,kb='80k',fade=.05):
    x=st(x); x=x/np.percentile(np.abs(x),99.9)*g; f=int(fade*SR); 
    if f: x[:,-f:]*=np.linspace(1,0,f)
    save(np.tanh(x),O+n+'.mp3',kb,False)
def mix(sec): return np.zeros((2,int(sec*SR)))
def put(b,x,t,g=1,p=0):
    i=int(t*SR); x=np.asarray(x); 
    if x.ndim==1: x=np.stack([x*np.cos((p+1)*np.pi/4),x*np.sin((p+1)*np.pi/4)])
    e=min(b.shape[1],i+x.shape[1]); 
    if e>i: b[:,i:e]+=x[:,:e-i]*g
claps=[]
for k in range(60):
    t=T(.06); f=r.uniform(700,2400); claps.append(flt(r.normal(0,1,len(t)),'band',[f*.7,f*1.7])*np.exp(-t*r.uniform(70,170)))
def applause(sec,n,a=.25,rel=2.):
    b=mix(sec)
    for _ in range(n):
        p=r.uniform(3.6,5.6); t=r.uniform(0,a*2); g=r.uniform(.15,1)**1.5; pan=r.uniform(-1,1); stop=sec-r.uniform(.1,rel); c=claps[r.integers(60)]
        while t<stop: put(b,c,t,g*r.uniform(.7,1),pan); t+=1/p*r.uniform(.88,1.12)
    b+=reverb(b,1.6,7000)*.7; e=np.clip(np.arange(b.shape[1])/SR/a,0,1); f=np.clip((sec-np.arange(b.shape[1])/SR)/rel,0,1)**1.3; return b*e*f
def crowd(sec,n,f0,f1,t0,t1,v='O',pitch=(150,420)):
    b=mix(sec)
    for _ in range(n):
        t=r.uniform(t0,t1); d=r.uniform(.7,1.7); f=r.uniform(*pitch); m=int((d)*SR); tt=np.arange(m)/SR
        gl=f*(f0+(f1-f0)*(tt/d)); ph=np.cumsum(gl)/SR; F3=F[v]; x=0
        for k in range(1,16):
            fk=gl*k; x=x+sum(a*np.exp(-((fk-q)/w)**2) for q,a,w in zip(F3,(1,.6,.25),(160,220,300)))*np.sin(2*np.pi*ph*k)
        put(b,x*np.sin(np.pi*np.clip(tt/d,0,1))**.7,t,r.uniform(.2,.7),r.uniform(-1,1))
    return b+reverb(b,2)*.8
def nz(b): return b/np.percentile(np.abs(b),99.9)
if __name__=='__main__':
    out('applaudissements',nz(applause(4.6,110))+.25*nz(crowd(4.6,10,1,1.35,.1,1.6,'a')),.8)
    ov=nz(applause(8,190,.3,3)); ov+=.45*nz(crowd(8,46,1,1.5,.1,4.5,'a',(180,520)))
    for k in range(5):
        t=T(.5); put(ov,np.sin(2*np.pi*np.cumsum(2100+900*np.sin(np.pi*t/.5)**2+r.uniform(-200,200))/SR)*np.sin(np.pi*t/.5),r.uniform(.5,4.5),.08,r.uniform(-1,1))
    out('ovation',ov,.9)
    out('deception',nz(crowd(2.6,40,1.12,.72,.0,.35,'o',(120,330))),.75)
    # rumeur de salle (boucle)
    L=12; b=mix(L+1)
    for _ in range(260):
        t=r.uniform(0,L); d=r.uniform(.12,.4); tt=T(d); f=r.uniform(100,260); v=list(F)[r.integers(len(F))]; ph=f*tt*(1+.05*np.sin(tt*9)); x=sum(sum(a*np.exp(-((f*k-q)/w)**2) for q,a,w in zip(F[v],(1,.5,.2),(130,200,280)))*np.sin(2*np.pi*ph*k) for k in range(1,14)); put(b,x*np.sin(np.pi*tt/d),t,r.uniform(.05,.4),r.uniform(-1,1))
    b=nz(b+reverb(b,1.8,2500)*1.3)+st(flt(r.normal(0,.05,b.shape[1]),'low',700)); n=int(L*SR); k=SR; b[:,:k]=b[:,:k]*np.linspace(0,1,k)+b[:,n:n+k]*np.linspace(1,0,k); out('salle',b[:,:n],.5,'64k',0)
    # suspense (boucle 8 s : battement de cœur + nappe)
    b=mix(9)
    for q in range(9):
        for o,g in((0,1),(.27,.65)): put(b,np.tanh(2*np.sin(2*np.pi*(46*T(.3)+3*(1-np.exp(-T(.3)*30)))))*np.exp(-T(.3)*13),q+o,g)
    t=T(9); dr=sum(np.sin(2*np.pi*f*t+f)*(.5+.5*np.sin(2*np.pi*t*w)) for f,w in((55,.125),(82.5,.25),(110,.125),(116.5,.375),(233,.25)))*.09
    put(b,flt(dr,'low',600),0); put(b,flt(r.normal(0,.35,len(t)),'band',[250,600])*(.5+.5*np.sin(2*np.pi*t/8-1.5)),0,.3)
    for q in range(18): put(b,flt(r.normal(0,1,int(.03*SR)),'band',[3500,6000])*np.exp(-T(.03)*150),q*.5,.12,.4 if q%2 else -.4)
    b[:,:SR]=b[:,:SR]*np.linspace(0,1,SR)+b[:,8*SR:]*np.linspace(1,0,SR); out('suspense',b[:,:8*SR],.75,'80k',0)
    # roulement
    b=mix(2.4); t=0
    while t<2.1: put(b,snare()*np.exp(-T(.28)*8),t,.12+.5*(t/2.1)**1.7,r.uniform(-.2,.2)); t+=.036
    put(b,crash(),2.1,.7); put(b,kick(),2.1,1.2); out('roulement',rv(b,1.5,.3,.8),.85)
    ch=lambda b,F_,ms,t,d,g: [put(b,F_(hz(m),d),t,g,(-.4+.8*i/max(1,len(ms)-1))) for i,m in enumerate(ms)]
    def fan(seq,sec,inst=(brass,supersaw)):
        b=mix(sec)
        for ms,t,d in seq:
            for f,g in zip(inst,(.3,.13)): ch(b,f,ms,t,d,g)
            put(b,bass(hz(ms[0]-24),d),t,.5); put(b,kick(),t,.7)
        return b
    # générique d'ouverture
    b=fan([([57,64,69,72],0,.18),([57,64,69,72],.25,.18),([57,64,69,76],.5,.42),([53,60,69,77],1,.42),([55,62,71,79],1.5,.42),([57,64,73,81],2,2.2)],5)
    for e in range(16): put(b,snare(),e*.125,.12+.03*e)
    for e in range(8): put(b,bell(hz(81+[0,4,7,12,16,12,7,4][e]),1),2+e*.125,.13,(-1)**e*.6)
    put(b,crash(),2,.9); out('generique',rv(b,2.4,.4,1),.95)
    b=fan([([60,64,67,72],0,.14),([60,64,67,72],.16,.14),([60,64,67,72],.32,.14),([65,69,72,77],.48,.3),([67,71,74,79],.8,.3),([60,67,72,76,84],1.12,1.6)],3.4); put(b,crash(),1.12,.8); out('victoire',rv(b,2,.35,.6),.95)
    b=mix(1); [put(b,bell(hz(m),1),i*.07,.4) for i,m in enumerate((76,83,88))]; out('juste',rv(b,1.2,.25,.4),.75,fade=.2)
    t=T(.75); x=np.tanh((saw(98,t)+saw(104,t)+pulse(147,t))*1.2)*env(len(t),.005,9,1,.05,.62); out('faux',rv(flt(x,'low',2400),.8,.15,.3),.75)
    t=T(.5); b=mix(1.4); put(b,flt(r.normal(0,1,len(t)),'band',[600,5000])*np.exp(-t*9),0,.35); put(b,np.sin(2*np.pi*(38*T(1)+16*(1-np.exp(-T(1)*9))))*np.exp(-T(1)*4),0,1.3); put(b,np.sin(2*np.pi*np.cumsum(700*np.exp(-t*7)+60)/SR)*np.exp(-t*6),0,.5); out('coupure',rv(b,2,.4,.5),.95)
    t=T(.05); out('tic',np.sin(2*np.pi*1500*t)*np.exp(-t*110),.5,fade=.01); out('tac',np.pad(np.sin(2*np.pi*2100*t)*np.exp(-t*80)+.5*np.sin(2*np.pi*1050*t)*np.exp(-t*70),(0,2000)),.75,fade=.01)
    t=T(.09); out('clic',np.sin(2*np.pi*(520*t+500*t*t*8))*np.exp(-t*55)+flt(r.normal(0,.3,len(t)),'high',4000)*np.exp(-t*300),.5,fade=.01)
    t=T(.6); u=t/.6; w=flt(r.normal(0,1,len(t)),'band',[300,1200])*(1-u)+flt(r.normal(0,1,len(t)),'band',[1500,7000])*u; out('whoosh',np.stack([w*(1-u*.7),w*(.3+u*.7)])*np.sin(np.pi*u)**2,.55)
    t=T(.8); out('buzzer',rv(np.tanh((pulse(220,t,.3)+pulse(277.2,t,.3)+pulse(330,t,.3))*1.3)*env(len(t),.003,.4,.6,.1,.55),1,.25,.3),.9)
    b=mix(1.4); [put(b,mbox(hz(m),1),i*.055,.3,(-1)**i*.6) for i,m in enumerate((72,76,79,83,84,88,91,96))]; out('joker',rv(b,1.8,.5,.5),.7)
    b=fan([([64,67,72,76],0,.12),([67,71,74,79],.14,.12),([72,76,79,84],.28,.9)],1.6); out('badge',rv(b,1.5,.4,.5),.75)
    b=mix(1); [put(b,polysyn(hz(m),.5),0,.25) for m in(57,64,69)]; t=T(.9);put(b,np.sin(2*np.pi*440*t)*np.exp(-t*5),0,.5); out('decompte',rv(b,1,.25,.3),.7)
    # boucle du menu : 16 mesures à 112
    q=60/112; N=16; L=N*4*q; b=mix(L+2.5); 
    P=[(57,[57,60,64,67]),(53,[57,60,65,69]),(48,[55,60,64,67]),(55,[55,59,62,67])]
    import functools; C=functools.lru_cache(None)(lambda f,*a:f(*a))
    for m in range(N):
        rt,c=P[m%4]; t0=m*4*q
        for v in c: put(b,C(pad,hz(v),4*q),t0,.13,-.3)
        for e in range(16): put(b,C(sqarp,hz(sorted(c)[(0,2,1,3,2,1,3,2)[e%8]]+12),q*.2),t0+e*q/4,.07+.03*(m>7),.6 if e%2 else -.6)
        for x in range(4):
            put(b,C(kick),t0+x*q,.55 if m>3 else .3*(x%2==0)); 
            if m>3 and x%2: put(b,C(clap),t0+x*q,.28)
            put(b,C(hat,True),t0+(x+.5)*q,.1,.2)
        for e in(0,.75,1.5,2.5,3.25): put(b,C(bass,hz(rt-24 if rt>=52 else rt-12),q*.5),t0+e*q,.42)
        if m>7:
            for (d,o,l) in [[(76,0,1.5),(79,1.5,.5),(76,2,1),(74,3,1)],[(72,0,2),(74,2,1),(76,3,1)],[(79,0,1.5),(76,1.5,.5),(74,2,1),(72,3,1)],[(74,0,3),(71,3,1)]][m%4]: put(b,C(brass,hz(d),l*q*.9),t0+o*q,.2,.1); put(b,C(lead,hz(d),l*q*.9),t0+o*q,.13,-.2)
    b=b+reverb(b,1.8)*.3; n=int(L*SR); b[:,:b.shape[1]-n]+=b[:,n:]; out('menu',b[:,:n],.8,'80k',0)
    print('ok')
