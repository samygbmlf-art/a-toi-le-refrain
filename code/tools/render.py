import sys,re,json,subprocess,numpy as np
from synth import *; import synth as I
from songs import SONGS
OUT='../public/audio/'
SC={'maj':[0,2,4,5,7,9,11],'min':[0,2,3,5,7,8,10]}
hz=lambda m:440*2**((m-69)/12)
def deg(tok,mode):
    o=tok.count("'")*12-tok.count(',')*12; d=int(re.sub("[,']","",tok))-1; return SC[mode][d%7]+12*(d//7)+o
ROM={'i':0,'ii':1,'iii':2,'iv':3,'v':4,'vi':5,'vii':6}
def chord(c,mode):
    sev=c.endswith('7'); r=c.rstrip('7'); root=SC[mode][ROM[r.lower()]]; mn=r.islower()
    return root,[root,root+(3 if mn else 4),root+7]+([root+10] if sev else [])
def parse(m): 
    out=[]
    for x in m.split():
        tie=x[0]=='~'; x=x.lstrip('~'); n,_,d=x.partition(':'); out.append([n,float(d or .5),tie])
    return out
VOW=[('ou','u'),('oi','a'),('oy','a'),('eau','o'),('au','o'),('œu','x'),('eu','2'),('ain','E'),('ein','E'),('in','E'),('im','E'),('un','E'),('ai','E'),('ei','E'),('on','O'),('om','O'),('an','A'),('en','A'),('am','A'),('em','A'),('é','e'),('è','E'),('ê','E'),('er','e'),('ez','e'),('et','E'),('es','e'),('u','y'),('û','y'),('i','i'),('y','i'),('ô','o'),('o','O'),('â','a'),('à','a'),('a','a'),('e','x')]
def vowel(s,en):
    s=re.sub(r"[^a-zà-ÿœ]","",s.lower())
    if en: s=s.replace('ee','i').replace('igh','ai').replace('ound','a')
    b=None
    for k,v in VOW:
        p=s.find(k)
        if p>=0 and (b is None or p<b[0]): b=(p,v)
    c=s[0] if s else 'a'; 
    if s[:2]=='ch': c='x'
    return (b[1] if b else 'x'),c
def build(sg):
    B=sg.get('beats',4); bt=60/sg['bpm']; half=sg.get('half'); cb=B/2 if half else B
    pk=sg.get('pickup',0); mode=sg['mode']; en=sg.get('lang')=='en'
    pos=0.; notes=[]; lines=[]; bars=[]; secs=[]
    for si,s in enumerate(sg['sections']):
        nb=len(s['chords']); 
        for j,c in enumerate(s['chords']): bars.append((pos+j*cb,cb,c,s['kind'],si,j,nb))
        p=pos-pk; secs.append(dict(kind=s['kind'],t=pos*bt,repeat=bool(s.get('repeat'))))
        for li,l in enumerate(s['lines']):
            if not l: continue
            ws=[w.split('|') for w in l.replace('|',"\x00").replace(' ','\x01').replace('\x00','|').split('\x01')]
            # recoller la ponctuation isolée au mot voisin
            W=[]; pre=''
            for w in ws:
                if re.fullmatch(r'[«:;!?»]+',''.join(w)):
                    if w==['«']: pre='« '
                    else: W[-1][-1]+=' '+w[0]
                else: w[0]=pre+w[0]; pre=''; W.append(w)
            syl=[(wi,x) for wi,w in enumerate(W) for x in w]
            N=parse(s['mel'][li]); nn=[q for q in N if q[0]!='r' and not q[2]]
            if len(nn)!=len(syl):
                print('  !! ajuste',sg['id'],len(syl),'syll /',len(nn),'notes :',l)
                while len(nn)<len(syl):
                    q=max(nn,key=lambda z:z[1]); i=[k for k,z in enumerate(N) if z is q][0]; q[1]/=2; r=[q[0],q[1],False]; N.insert(i+1,r); nn=[q for q in N if q[0]!='r' and not q[2]]
                while len(nn)>len(syl):
                    q=min(nn[1:],key=lambda z:z[1]); i=[k for k,z in enumerate(N) if z is q][0]; N[i-1][1]+=q[1]; N.pop(i); nn=[q for q in N if q[0]!='r' and not q[2]]
            tm=[None]*len(W); k=-1; b=p
            for n,d,tie in N:
                if n!='r':
                    if not tie: k+=1
                    wi,x=syl[k]; m=deg(n,mode)
                    if sg.get('lb') and sg['id']!='stylo' and d>=1: # consonance sur les notes tenues
                        c=[z for z in bars if z[0]<=b+1e-6][-1][2]; ct=[z%12 for z in chord(c,mode)[1]]
                        m=min((m+q for q in(0,1,-1,2,-2)),key=lambda z:(z%12 not in ct,abs(z-m)))
                    v,c=vowel(x,en); notes.append((b*bt,d*bt,m,v,c if not tie else 'a'))
                    if tm[wi] is None: tm[wi]=[b*bt,0]
                    tm[wi][1]=(b+d)*bt
                b+=d
            lines.append(dict(s=si,w=[[round(t0,3),round(t1,3),''.join(w)] for w,(t0,t1) in zip(W,tm)]))
            p+= sg['lb'] if sg.get('lb') else b-p
        want=pos+nb*cb
        if s['lines']!=[''] and abs(p+pk-want)>.01: print('  !! section',sg['id'],si,p+pk,want)
        pos=want
    return bt,cb,bars,notes,lines,secs,pos*bt
def ev(M,bus,x,t,g=1,pan=0): M.add(bus,x,t,g,pan)
def render(sg):
    bt,cb,bars,notes,lines,secs,total=build(sg); key=sg['key']; mode=sg['mode']; st=sg['style']; end=total+2.2
    LEAD=.35 ; end+=LEAD
    M=Mix(end); vary=np.random.default_rng(3)
    vm={}
    C=lambda f,*a: vm.setdefault((f,)+a,f(*a))
    dr=lambda f,t,g,p=0,*a: M.add('dr',C(f,*a),t+LEAD,g,p)
    def nt(bus,f,m,t,d,g,p=0): M.add(bus,C(f,round(hz(m),3),round(d,3)),t+LEAD,g,p)
    for (b0,cb_,c,kind,si,j,nb) in bars:
        t=b0*bt; q=bt; root,ct=chord(c,mode); full=kind in('chorus','break'); low=kind=='intro'; last=kind=='outro' and j==nb-1; H=cb_*q
        r=key+root; bassm=r-24 if r-24>=28 else r-12
        while bassm>45: bassm-=12
        V=[]; 
        for x in ct:
            m=key+x
            while m>key+9: m-=12
            while m<key-5: m+=12
            V.append(m)
        V=sorted(set(V)); up=[v+12 for v in V]
        if last:
            for v in V: nt('pad',dict(rock=dist,musette=accordion,folk=nylon,dixie=brass,ballad=piano,gospel=organ,mbox=mbox,noel=strings,noelswing=bell).get(st,pad),v,t,min(H*1.6,2.4),.22)
            nt('ba',bass,bassm,t,H,.4); dr(crash,t,.18); continue
        if full and j==0: dr(crash,t,.22 if st not in('mbox','folk','gospel','noel') else .06,.3)
        fill= j==nb-1 and kind in('verse','break','intro')
        if st=='synth80':
            for b in range(4):
                if not low or b%2==0: dr(kick,t+b*q,.8 if b%2==0 or full else 0)
                if b%2 and not low: dr(gated,t+b*q,.62)
            for e in range(8): dr(hat,t+e*q/2,.16 if e%2 else .1,.3); nt('ba',bass,bassm+(12 if e%2 else 0),t+e*q/2,q*.42,.42)
            for v in V: nt('pad',pad,v,t,H,.17 if full else .11,-.3)
            ar=(up+[up[0]+12])
            for e in range(16): nt('arp',sqarp,ar[[0,1,2,3,2,1,2,3][e%8]],t+e*q/4,q*.2,.12 if full or low else .06,.5 if e%2 else -.5)
            if full:
                for v in up: nt('st',polysyn,v,t+1.5*q,q*.45,.13); nt('st',polysyn,v,t,q*.7,.13)
            if fill:
                for e,f in enumerate((180,150,120,95)): dr(tom,t+(3+e/4)*q,.6,-.5+e*.3,f)
        elif st=='euro':
            for b in range(4):
                if not(low and j<2): dr(kick,t+b*q,.92)
                dr(hat,t+(b+.5)*q,.26,.1,True)
                if b%2 and not low: dr(clap,t+b*q,.5)
                nt('ba',bass,bassm,t+(b+.5)*q,q*.4,.55); 
                if full: nt('ba',bass,bassm+12,t+(b+.75)*q,q*.2,.3)
            for e in (0,1.5,3) if not full else (0,.75,1.5,2.5,3.25):
                for v in up: nt('st',piano,v,t+e*q,q*.4,.15,-.2)
            if full or low:
                rf=[2,2,1,2,0,2,1,0,2,2,1,2,0,1,2,1]
                for e in range(16):
                    if e%4!=3: nt('arp',supersaw,up[rf[e]%len(up)],t+e*q/4,q*.2,.12,.25)
            for v in V: nt('pad',pad,v,t,H,.1)
        elif st=='rnb':
            for b,g in((0,.9),(1.5,.6),(2.75,.6)): dr(k808,t+b*q,g*.8)
            for b in(1,3):
                if not low: dr(clap,t+b*q,.5); dr(snare,t+b*q,.25)
            for e in range(8): dr(hat,t+(e/2+(.06 if e%2 else 0))*q,.17,.3)
            dr(hat,t+3.75*q,.1,.3)
            nt('ba',subbass,bassm,t,q*1.4,.5); nt('ba',subbass,bassm,t+1.5*q,q,.4); nt('ba',subbass,bassm+7 if not full else bassm+12,t+2.75*q,q*.9,.35)
            for b,d in((0,1.4),(1.75,1.8)):
                for v in V+[V[0]+12]: nt('st',epiano,v,t+b*q,q*d,.16,-.15)
            if full or low:
                for e,x in enumerate((2,1,0,1,2,1)): nt('arp',nylon,up[x],t+(e*.5+.5)*q,q*.6,.2,.45)
            if full:
                for v in up: nt('pad',strings,v,t,H,.07,.2)
        elif st=='edm':
            for b in range(4):
                if full or(kind=='verse' and b%2==0): dr(kick,t+b*q,.9 if full else .55)
                if full: dr(hat,t+(b+.5)*q,.2,.1,True)
                if b%2 and full: dr(clap,t+b*q,.6)
            for e in range(8): dr(shaker,t+e*q/2,.2 if not low else .1,.4)
            for e,x in enumerate((0,2,1,2,0,2,1,2)): nt('st',steel,V[x%len(V)],t+e*q/2,q*.7,.26,-.35)
            if full:
                for e in(0,.75,1.5,2.5,3.25):
                    for v in up: nt('sc',supersaw,v,t+e*q,q*.4,.13)
                nt('ba',bass,bassm,t,q*1.4,.5); nt('ba',bass,bassm,t+1.5*q,q*2.2,.5)
            else: nt('ba',subbass,bassm,t,H*.95,.4)
            for v in V: nt('pad',pad,v,t,H,.12)
            if fill and kind!='intro':
                for e in range(8): dr(snare,t+(2+e/4)*q,.15+.05*e)
        elif st=='urban':
            pat=((0,.95),(1.5,.8),(2.5,.6)) if j%2==0 else ((0,.95),(1.5,.8),(3,.7))
            for b,g in pat:
                if not low: dr(k808,t+b*q,g*.75); 
            for b in(.75,1.5,2.75,3.5) if full else (1.5,3.5):
                if not low: dr(snare,t+b*q,.28 if b%1 else .3,.1)
            for b in(1,3):
                if not low: dr(clap,t+b*q,.35)
            for e in range(8): dr(hat,t+e*q/2,.13,.35)
            if j%2: [dr(hat,t+(3+e/6)*q,.08+.015*e,.35) for e in range(6)]
            nt('ba',subbass,bassm,t,q*1.3,.5); nt('ba',subbass,bassm,t+1.5*q,q*2.2,.45)
            for e,x in enumerate((0,1,2,1,2,0)): nt('st',nylon,up[x],t+(e*.5+(0 if e<3 else .5))*q,q*.9,.27,-.3)
            for v in V: nt('pad',epiano if not full else pad,v,t,H,.13)
            if full: nt('arp',mbox,up[2],t+2*q,q,.1,.5); nt('arp',mbox,up[0]+12,t+3*q,q,.1,-.5)
        elif st=='ballad':
            for e,x in enumerate((0,1,2,1,3,1,2,1)): nt('st',piano,(V+[V[0]+12])[x%(len(V)+1)],t+e*q/2,q*1.1,.26,-.1)
            nt('st',piano,bassm+12,t,H,.32)
            if kind!='intro': nt('ba',upright,bassm,t,q*2,.45); nt('ba',upright,bassm+7 if full else bassm,t+2*q,q*1.9,.35)
            if si>=2:
                for v in V: nt('pad',strings,v,t,H,.11 if full else .06,.25)
                if full: nt('pad',strings,up[1],t,H,.09,-.3)
                for b in(1,3): dr(brush if not full else snare,t+b*q,.28)
                dr(kick,t,.55); dr(kick,t+2*q,.45 if full else 0)
                for e in range(8): dr(hat,t+e*q/2,.07,.3)
        elif st=='musette':
            nt('ba',upright,bassm if j%2==0 else bassm+(7 if bassm+7<48 else -5),t,q*.9,.6)
            for b in(1,2):
                for v in V: nt('st',nylon,v,t+b*q,q*.45,.3,-.4); nt('pad',accordion,v,t+b*q,q*.35,.07,.35)
                dr(brush,t+b*q,.22)
            dr(kick,t,.4)
            if full or low:
                for e,x in enumerate((0,1,2,1,2,1)): nt('arp',accordion,up[x],t+e*q/2,q*.42,.075,.2)
        elif st=='rock':
            for b in range(4):
                if b%2: dr(snare,t+b*q,.85)
            for b in((0,.5,2,2.5) if full else (0,2,2.5)): dr(kick,t+b*q,.9)
            for e in range(8): dr(hat,t+e*q/2,.2 if full else .16,.3,full)
            for pan in(-.75,.75):
                if full or kind=='outro' or low: nt('gt'+str(pan),dist,bassm+12,t,q*1.9,.2,pan); nt('gt'+str(pan),dist,bassm+12,t+2*q,q*1.9,.2,pan)
                else:
                    for e in range(8): nt('gt'+str(pan),dist,bassm+12,t+e*q/2,q*.3,.17,pan)
            for e in range(8): nt('ba',bass,bassm,t+e*q/2,q*.45,.48)
            if kind in('break','intro') and (kind=='break' or j>1):
                for e,x in enumerate((0,1,2,1,2,3,2,1)): nt('arp',lead,(up+[up[0]+12])[x%4 if len(up)>3 else x%(len(up)+1)]+0,t+e*q/2,q*.45,.3,.1)
            if fill: [dr(tom,t+(3+e/4)*q,.7,-.5+e*.3,(170,150,115,90)[e]) for e in range(4)]
        elif st=='boombap':
            s_=.08
            for b,g in((0,1),(.75,.6),(2.5,.9)) if j%2==0 else ((0,1),(1.75,.6),(2.5,.9)): dr(kick,t+b*q,g*.85)
            for b in(1,3): dr(snare,t+b*q,.8)
            for e in range(8): dr(hat,t+(e/2+(s_ if e%2 else 0))*q,.2,.25)
            for b in(0,2.5) if not full else (0,1.5,2.5):
                for v in V+[V[0]+12]: nt('st',epiano,v,t+b*q,q*(1.3 if b else 2),.17,-.2)
            nt('ba',upright,bassm,t,q*1.2,.65); nt('ba',upright,bassm,t+1.75*q,q*.6,.45); nt('ba',upright,bassm+7 if bassm+7<48 else bassm-5,t+2.5*q,q*1.1,.55)
            if full or low:
                for e,x in((0,2),(.75,1),(1.5,2),(3,0)): nt('arp',piano,up[x],t+e*q,q*.8,.17,.4)
            if full:
                for v in up[:2]: nt('pad',strings,v,t,H,.08,.2)
        elif st=='folk':
            n=int(cb_*2)
            for e in range(n): nt('st',nylon,(V+[V[0]+12])[(0,2,1,3,1,2,1,3)[e%8]%(len(V)+1)],t+e*q/2,q*.9,.4,-.3)
            nt('ba',upright,bassm,t,q*cb_*.48,.5)
            if cb_>2: nt('ba',upright,bassm+7 if bassm+7<48 else bassm-5,t+2*q,q*1.8,.42)
            for b in range(int(cb_)): dr(shaker,t+(b+.5)*q,.22,.3); dr(kick,t+b*q,.35 if b%2==0 else 0)
            if full:
                for v in V: nt('pad',accordion,v,t,H*.96,.05,.3)
                for b in range(1,int(cb_),2): dr(tamb,t+b*q,.25,.2)
        elif st=='mbox':
            for e in range(int(cb_*2)): nt('st',mbox,(up+[up[0]+12])[(0,2,1,3)[e%4]%(len(up)+1)],t+e*q/2,q*.5,.16,.4 if e%2 else -.4)
            nt('ba',upright,bassm,t,H*.9,.45)
            for b in range(int(cb_)): 
                dr(brush,t+(b+.5)*q,.14)
            for v in V: nt('pad',strings if full or kind=='break' else organ,v,t,H*.97,.06)
            if kind=='break':
                for e,x in enumerate((0,1,2,3)): nt('arp',piano,(up+[up[0]+12])[x%(len(up)+1)],t+e*q/2,q*.6,.3)
        elif st=='noel':
            for e,x in enumerate((0,1,2,3,2,1)): nt('st',nylon if not full else piano,(V+[V[0]+12])[x%(len(V)+1)],t+e*q/2,q,.28,-.2)
            for v in V: nt('pad',strings,v,t,H,.1 if full else .06,.2)
            nt('ba',upright,bassm,t,H*.9,.45)
            for b in range(3): dr(sleigh,t+b*q,.22 if b==0 else .12,.35)
            nt('arp',bell,up[0]+(12 if j%2 else 0),t,q,.1 if si>1 else .05,.5)
            if low: nt('arp',bell,up[1],t+q,q,.09,-.3); nt('arp',bell,up[2],t+2*q,q,.09,.3)
        elif st=='noelswing':
            for b in range(4):
                dr(sleigh,t+b*q,.25 if b%2==0 else .15,.3)
                if b%2:
                    dr(brush if not full else snare,t+b*q,.35)
                    for v in V: nt('st',piano,v,t+b*q,q*.5,.24,-.2)
            dr(kick,t,.5); dr(kick,t+2*q,.4)
            nt('ba',upright,bassm,t,q*1.6,.6); nt('ba',upright,bassm+7 if bassm+7<48 else bassm-5,t+2*q,q*1.6,.55)
            if full or low:
                for v in V[:3]: nt('pad',brass,v,t+3.5*q-0,q*.4,.09,.3)
                nt('arp',bell,up[0],t,q,.08,.5); nt('arp',bell,up[2],t+2*q,q,.08,-.5)
        elif st=='gospel':
            for v in V: nt('pad',organ,v,t,H*.98,.11 if full else .08,-.2)
            for e,x in enumerate((0,1,2,3,2,1)): nt('st',piano,(V+[V[0]+12])[x%(len(V)+1)],t+e*q/2,q,.24,.15)
            nt('ba',upright,bassm,t,H*.85,.5)
            if si>1: dr(kick,t,.45); dr(brush if not full else clap,t+2*q,.25); [dr(tamb,t+(b+.5)*q,.1,.3) for b in range(3) if full]
            if full:
                for v in up: nt('pad',strings,v,t,H,.055,.3)
        elif st=='dixie':
            nt('ba',upright,bassm,t,q*1.5,.65); nt('ba',upright,bassm+7 if bassm+7<48 else bassm-5,t+2*q,q*1.5,.6)
            for b in range(4):
                dr(ride,t+b*q,.22,.3)
                if b%2:
                    dr(ride,t+(b+.66)*q,.13,.3); dr(snare,t+b*q,.35)
                    for v in V: nt('st',piano,v,t+b*q,q*.4,.22,-.3); nt('st',steel,v+12,t+b*q,q*.3,.1,.4)
            dr(kick,t,.55); dr(kick,t+2*q,.45)
            if full or low:
                for e,x in((.0,0),(.66,1),(1,2),(1.66,1),(2,0),(3,2)): nt('arp',clar,up[x],t+e*q,q*.55,.1,.45)
                for v in V[:2]: nt('pad',brass,v-0,t+1.66*q,q*.9,.1,-.45)
    # mélodie-guide : instrument + voix à formants
    L={'synth80':lead,'euro':lead,'rnb':epiano,'edm':whistle,'urban':mbox,'ballad':strings,'musette':accordion,'rock':lead,'boombap':nylon,'folk':whistle,'mbox':piano,'noel':clar,'noelswing':brass,'gospel':strings,'dixie':brass}[st]
    lg={'boombap':.2,'epiano':.3}.get(st,.21)
    octs=0
    med=np.median([n[2] for n in notes])+key
    while med+octs>70: octs-=12
    while med+octs<56: octs+=12
    for t,d,m,v,c in notes: nt('ld',L,key+m+octs+(12 if L in(whistle,mbox,strings,piano) else 0),t,d*.93,lg)
    vo=octs-12 if med+octs>66 else octs
    M.b['vx']=voice([(t+LEAD,d*.94,hz(key+m+vo),v,c) for t,d,m,v,c in notes],end)
    # mixage
    b=M.b; n=M.n; z=np.zeros((2,n)); g=lambda k:b.get(k,z)
    duck=np.ones(n)
    if st in('euro','edm'):
        for (b0,cb_,c,kind,*_) in bars:
            if kind in('chorus','break') or st=='euro':
                for x in range(4):
                    i=int((b0*bt+x*bt+LEAD)*SR); L_=int(bt*SR*.9); e=min(n,i+L_); w=.35+.65*np.linspace(0,1,L_)**.6; duck[i:e]=np.minimum(duck[i:e],w[:e-i])
    mus=(g('pad')+g('st')*1.05+g('sc')+g('arp'))*duck+g('gt-0.75')+g('gt0.75')
    ld=g('ld'); vx=g('vx')
    vx=flt(vx,'high',140)
    def dly(x,s,fb=.35):
        d=int(s*SR); y=np.zeros_like(x); 
        for k in range(1,4): 
            if d*k<n: y[k%2,d*k:]+=x.mean(0)[:n-d*k]*fb**k
        return y
    wet=reverb(mus*.5+ld*.6+vx*.8+g('dr')*.12,2.4 if st in('ballad','gospel','synth80','edm') else 1.5)
    x=g('dr')*.95+flt(g('ba'),'low',4500)*.95*(duck*.5+.5)+mus*.95+ld*1.0+vx*.62+wet*.33+dly(ld*.5+vx*.35,bt*.75)*.5
    x=flt(x,'high',32); x=x/np.percentile(np.abs(x),99.6)*.75; x=np.tanh(x*1.15)*.92
    f=int(.9*SR); x[:,-f:]*=np.linspace(1,0,f)**1.5
    return x,lines,secs,bt,LEAD,end,[ (b0*bt+LEAD) for b0,*_ in bars]
def save(x,path,kb='96k',norm=True,ch=2):
    a=(np.clip(x,-1,1)*32767).astype('<i2').T.tobytes()
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(SR),'-ac','2','-i','-']+(['-af','loudnorm=I=-15:TP=-1.5:LRA=11','-ar','44100'] if norm else [])+['-ac',str(ch),'-c:a','libmp3lame','-b:a',kb,path],input=a,check=True)
if __name__=='__main__':
    only=sys.argv[1:]
    from concurrent.futures import ProcessPoolExecutor
    def meta(sg,r):
        x,lines,secs,bt,LEAD,end,bb=r
        for l in lines:
            for w in l['w']: w[0]=round(w[0]+LEAD,3); w[1]=round(w[1]+LEAD,3)
        for s in secs: s['t']=round(s['t']+LEAD,3)
        return dict(id=sg['id'],title=sg['title'],artist=sg['artist'],cat=sg['cat'],year=sg['year'],credit=sg['credit'],diff=sg['diff'],lang=sg.get('lang','fr'),bpm=sg['bpm'],beats=sg.get('beats',4),t0=LEAD,dur=round(end,2),sections=secs,lines=lines)
    globals()['meta']=meta
    def job(sg):
        r=render(sg); save(r[0],OUT+sg['id']+'.mp3'); m=meta(sg,r); print(sg['id'],m['dur'],flush=True); return m
    globals()['job']=job
    import multiprocessing as mp
    with mp.get_context('fork').Pool(2) as p: ms=p.map(job,[s for s in SONGS if not only or s['id'] in only],chunksize=1)
    if not only: json.dump(ms,open('../src/songs.json','w'),ensure_ascii=False,separators=(',',':'))
