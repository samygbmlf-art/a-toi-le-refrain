"""Partitions : syllabes séparées par |, notes = degré[,'][:durée en temps], ~ = même syllabe."""
def S(kind,lines,mel,chords,**k): return dict(kind=kind,lines=[l.strip() for l in lines.strip().split('\n')],mel=mel,chords=chords.split(),**k)
SONGS=[]
def song(**k): SONGS.append(k)
ORIG="Composition originale créée pour l'application"
# ───────────── originales
def std(v1,c,v2,vm,cm,vch,cch,intro=2,brk=0,outro=2,ich=None):
    i=(ich or vch); L=[S('intro','',[],' '.join((i.split()*4)[:intro]))]
    L+=[S('verse',v1,vm,vch),S('chorus',c,cm,cch),S('verse',v2,vm,vch)]
    if brk: L.append(S('break','',[],' '.join((i.split()*4)[:brk])))
    L+=[S('chorus',c,cm,cch,repeat=True),S('outro','',[],' '.join((cch.split())[:outro-1]+[cch.split()[0]]))]; return L
song(id='neon',title='Néon sur la ville',artist='Les Néons',cat='80',year='Esprit années 80',credit=ORIG,diff=2,key=57,mode='min',bpm=118,style='synth80',lb=8,sections=std(
"""Mi|nuit s'al|lume au coin des rues,
Les né|ons bleus dansent dans tes yeux.
La ra|dio joue un air per|du
Et moi je rêve un peu pour deux.""",
"""Né|on sur la ville, em|mène-|moi loin,
On a la nuit jus|qu'au ma|tin.
Né|on sur la ville, al|lume mon cœur,
On dan|se|ra jus|qu'à pas d'heure.""",
"""Les syn|thés chan|tent sur la mer,
Ta veste en jean, mon walk|man rouge.
Le temps s'en|roule tout à l'en|vers
Et sous nos pas la pis|te bouge.""",
["5, 1 1 2 3:1 2 1 5,:1.5","3 3 3 4 5:1 4 3 1:1.5","5, 1 1 2 3:1 4 3 2:1.5","2 2 3 2 1:1 7, 7, 1:2"],
["5 5:1 5 4 3:1 5 6 5 3:1.5","4 4 5 6:1 5 4 3 5:2","5 5:1 5 4 3:1 5 6 5 8:1.5","7 7 6 5:1 4 3 2 1:2"],
"i VI III VII i VI VII i","VI VII i III VI VII i i",intro=4))
song(id='planete',title='Planète Dance',artist='DJ Boréal',cat='90',year='Esprit années 90',credit=ORIG,diff=2,key=57,mode='min',bpm=134,style='euro',lb=8,sections=std(
"""Bas|kets aux pieds, la tête en l'air,
La nuit dé|colle, c'est l'u|ni|vers.
Le son ré|sonne dans le han|gar,
On a ren|dez-|vous quel|que part.""",
"""Lè|ve les mains, tou|che le so|leil,
Pla|nè|te Dance, on se ré|veille.
Lè|ve les mains, sau|te plus haut,
La vie com|mence au tem|po.""",
"""Fu|mée vio|lette et cœur bat|tant,
On est les rois pour un ins|tant.
Le D|J crie, la foule ré|pond,
On fait trem|bler tout l'ho|ri|zon.""",
["1 1 1 3 1 1 7, 1:1","1 1 1 3 4 3 2 1:1","3 3 3 5 3 3 2 3:1","3 3 2 1 2 2 7, 1:1.5"],
["5 5 5 8:1 7 5 5 6 5:1.5","4 4 4 6:1 5 4 4 5:1.5","5 5 5 8:1 7 5 7 8:1.5","8 8 7 5:1 7 7 8:2"],
"i i VI VI III III VII VII","VI VII i i VI VII III i",intro=4,brk=4))
song(id='texto',title='Texto de minuit',artist='Lena Sol',cat='2000',year='Esprit années 2000',credit=ORIG,diff=3,key=62,mode='min',bpm=96,style='rnb',lb=8,sections=std(
"""Trois pe|tits mots sur mon é|cran,
Mon cœur s'em|balle, j'ai pas le temps.
Tu m'as é|crit : « Je pense à toi »
Et de|puis je ne dors plus, moi.""",
"""Tex|to de mi|nuit, ré|ponds-|moi vite,
A|vant que la bat|te|rie s'é|teigne.
Tex|to de mi|nuit, dis-|moi la suite,
Je veux que nos deux vies s'at|teignent.""",
"""J'ai ef|fa|cé dix fois ma phrase,
Un point, un cœur, et puis j'ef|face.
Si tu re|viens, lais|se ton nom,
Au bout du fil, y a ma chan|son.""",
["r 1 1 3 3:.75 2:.25 1 7, 1:1.5","r 1 1 3 4:.75 3:.25 2 1 5,:1.5","r 1 1 3 5:.75 4:.25 3 2 3:1.5","r 3 3 2 1:.75 1:.25 7, 7, 1:2"],
["5 4 3 4 5:1 3 4 5 6:1.5","6 6 5 4 5:1 4 3 2 3:1.5","5 4 3 4 5:1 3 4 5 8:1.5","7 7 6 5 4:1 3 2 1:2"],
"i VI III VII i VI iv V","VI VII i i VI VII III i",intro=2))
song(id='zero',title='On repart de zéro',artist='Horizon Nord',cat='2010',year='Esprit années 2010',credit=ORIG,diff=2,key=60,mode='maj',bpm=122,style='edm',lb=8,sections=std(
"""On a rou|lé tou|te la nuit,
Les fe|nêtres ou|vertes sur la pluie.
On a per|du tous nos ba|gages
Mais on a ga|gné le voy|age.""",
"""On re|part de zé|ro, les bras ou|verts,
Tout est pos|si|ble, tout est clair.
On re|part de zé|ro, le cœur lé|ger,
Rien ne pour|ra nous ar|rê|ter.""",
"""On a co|pié les hi|ron|delles,
Cou|su nos noms des|sus le ciel.
Si le vent tourne, on tourne aus|si,
On n'a be|soin que d'un a|bri.""",
["3 3 3 2 1:1 1 2 3:1.5","3 3 4 5 3:1 3 2 1:1.5","6, 1 1 2 3:1 2 1 2:1.5","2 2 3 4 3:1 2 2 1:2"],
["5 5 6 5 3 5:1 5 6 5 3:1","4 4 3 4 5:1 4 3 2:2","5 5 6 5 3 5:1 5 6 5 8:1","7 7 6 5 6:1 5 7 8:2"],
"I V vi IV I V IV V","I V vi IV I V IV I",intro=4))
song(id='avion',title='Mode avion',artist='Nino Vega',cat='recent',year='Son actuel',credit=ORIG,diff=3,key=59,mode='min',bpm=102,style='urban',lb=8,sections=std(
"""J'ai mis le monde en mode a|vion,
Plus de ré|seau, plus de ques|tions.
Toi et moi sur le toit du bloc,
On re|gar|de pas|ser l'é|poque.""",
"""Mode a|vion, on plane, on plane,
Plus per|sonne pour é|teindre la flamme.
Mode a|vion, de|main on ver|ra,
Ce soir je res|te dans tes bras.""",
"""Les é|toiles n'ont pas de char|geur,
Pour|tant elles brillent à tou|te heure.
Laisse les é|crans dans le ti|roir,
On a mieux à fai|re ce soir.""",
["r 5, 1 1 3:.75 1:.75 1 2 1:1","r 5, 1 1 3:.75 4:.75 3 2 1:1","r 5, 1 1 3:.75 5:.75 4 3 3:1","r 3 3 2 2:.75 1:.75 7, 7, 1:1.5"],
["5 5 8:1.5 7 5:1.5 6 5:1.5","4 4 5 6:.75 5:.75 4 3 5:1.5","5 5 8:1.5 7 7 5 6 8:1.5","8 7 5 7:.75 5:.75 4 7, 1:2"],
"i VI III VII i VI iv VII","VI VII i III VI VII i i",intro=2))
song(id='trains',title='Les trains de nuit',artist='Clara Valmont',cat='variete',year='Chanson',credit=ORIG,diff=3,key=62,mode='maj',bpm=82,style='ballad',lb=8,sections=std(
"""J'ai gar|dé ton é|charpe en laine
Et l'o|deur du ca|fé brû|lant.
Sur le quai, j'at|tends qu'il re|vienne,
Ce|lui qui re|mon|te le temps.""",
"""Les trains de nuit ne s'ar|rêtent pas,
Ils em|por|tent un peu de nous.
Les trains de nuit con|naissent tout bas
Le nom de nos ren|dez-|vous.""",
"""Un con|trô|leur m'a dit bon|soir,
Il a|vait tes yeux, ton sou|rire.
J'ai lais|sé par|tir mon his|toire
Sans pou|voir rien lui in|ter|dire.""",
["5, 1 1 2 3:1 2 1 5,:2","6, 1 1 2 4:1 3 1 2:2","5, 1 1 2 3:1 5 4 3:2","2 2 3 4 3:1 2 7, 1:2"],
["3 5 5 8:1.5 7 6 5 5:2","4 4 5 6:1.5 5 4 3 2:2","3 5 5 8:1.5 7 6 5 6:2","6 5 4 3:1.5 2 7, 1:2.5"],
"I vi IV V I iii IV V","I V vi iii IV I V I",intro=2))
song(id='bal',title='Le bal du quatorze',artist='Orchestre Lampion',cat='variete',year='Valse musette',credit=ORIG,diff=2,key=55,mode='maj',bpm=172,style='musette',beats=3,lb=12,sections=std(
"""Les lam|pions se ba|lancent au vent,
L'ac|cor|dé|on prend son é|lan,
Ta main se po|se dans la mienne
Et la pla|ce de|vient la Seine.""",
"""Tour|ne, tour|ne, le bal du qua|torze,
Tant que l'or|chestre a de la force.
Tour|ne, tour|ne, jus|qu'au ma|tin,
Ma vie com|men|ce dans ta main.""",
"""Le bou|lan|ger dan|se pieds nus,
Ma|dame Ro|se n'en peut plus,
Le maire a per|du son cha|peau
Et la lune est tom|bée dans l'eau.""",
["5,:1 1:1 3:1 5:2 3:1 4:1 3:1 2:3","5,:1 7,:1 2:1 4:2 2:1 3:1 2:1 1:3","5,:1 1:1 3:1 5:2 3:1 6:1 5:1 4:3","4:1 3:1 2:1 5:2 4:1 2:1 7,:1 1:3"],
["5:2 3:1 5:2 3:1 5:1 6:1 5:1 3:1 5:2","4:1 4:1 4:1 6:2 5:1 4:1 3:1 2:3","5:2 3:1 5:2 3:1 5:1 6:1 7:1 8:3","6:1 6:1 5:1 4:2 3:1 2:1 7,:1 1:3"],
"I I V V V V I I I I IV IV V V I I","I I I I IV IV V V I I I I IV V I I",intro=8,outro=4,ich="I I V V V V I I"))
song(id='orage',title="Plus fort que l'orage",artist='Voltage 220',cat='rock',year='Rock',credit=ORIG,diff=3,key=52,mode='min',bpm=146,style='rock',lb=8,sections=std(
"""On a gran|di près des u|sines,
Des gui|ta|res plein les ra|cines.
On nous di|sait : « Bais|sez le son ! »
On a cas|sé le dia|pa|son.""",
"""Plus fort, plus fort que l'o|rage,
On a le ton|nerre en ba|gage.
Plus fort, plus fort que la peur,
Un mur du son à la pla|ce du cœur.""",
"""La route est longue, le ciel est noir,
On joue de|bout jus|qu'au grand soir.
Si l'é|lec|tri|ci|té s'é|teint,
On chan|te|ra a|vec les mains.""",
["8 8 8 7 8:1 7 5 5:1","8 8 8 7 8:1 10 8 7:1","8 8 8 7 8:1 7 5 7:1","7 7 8 7 5:1 4 5 8:1.5"],
["8:1 10:1 8:1 10:1 10 9 8:1.5","7 7 8 9:1 8 7 7 9:1.5","8:1 10:1 8:1 10:1 11 10 12:1.5","12 12 10 8 10 10 9 7 7 8:1.5"],
"i i VI VII i i VI VII","i III VII IV i III VII i",intro=4,brk=4))
song(id='stylo',title='Stylo bille',artist='Marge Haute',cat='rap',year='Rap boom bap',credit=ORIG,diff=4,key=50,mode='min',bpm=92,style='boombap',lb=8,sections=std(
"""Sty|lo bille dans la poche, j'é|cris sur les murs du temps,
Ma grand-|mère di|sait : « Mon grand, prends ton é|lan. »
Un ca|hier, vingt-|qua|tre lignes, et le monde tient de|dans,
J'ai pas be|soin de cou|ronne, j'ai be|soin de mes vingt ans.""",
"""J'é|cris, j'é|cris, jus|qu'à la der|nière goutte d'encre,
Cha|que mot que je pose, c'est un ba|teau que je lance.
J'é|cris, j'é|cris, pour ceux qui n'ont pas la pa|role,
Ma feuille est un ter|rain vague et mes rimes sont une é|cole.""",
"""Dans le bus de sept heures dix, j'ai gra|vé mon pre|mier texte,
Le chauf|feur ho|che la tête, il dit : « Pe|tit, res|te mo|deste. »
Je ré|ponds a|vec le cœur, pas a|vec les mus|cles,
Sty|lo bille, pe|tite é|tin|celle, et la nuit de|vient ma muse.""",
["1 1 3 1 1 1 3 1 1 1 1 3 2 1:1","1 1 3 1 1 1 4:1 3 1 7, 1:1.5","1 1 3 1 1 1 3 1 1 1 1 4 3 1:1","1 1 3 1 1 1 4 3 1 1 3 2 7, 1:1"],
["5 8:1 5 8:1 7 5 5 6 5 4 5:1","3 4 5 5 5 6:.75 4:.25 4 5 6 5 4 3 5:1","5 8:1 5 8:1 7 5 5 6 5 4 4 7:.5","3 4 5 5 5 6:.75 5:.25 5 4 3 2 1 7, 1:1"],
"i VI iv V i VI iv V","VI VII i i VI VII i i",intro=2))
# ───────────── domaine public
PD="Domaine public — arrangement et enregistrement originaux"
lune=["1:1 1:1 1:1 2:1 3:2 2:2","1:1 3:1 2:1 2:1 1:4"]*2+["2:1 2:1 2:1 2:1 6,:2 6,:2","2:1 1:1 7,:1 6,:1 5,:4","1:1 1:1 1:1 2:1 3:2 2:2","1:1 3:1 2:1 2:1 1:4"]
lch="I V I V I I V I I V I V I I V I".split(); lch="I V I I I V I I V V V V I V I I"
L1="""Au clair de la lu|ne,
Mon a|mi Pier|rot,
Prê|te-|moi ta plu|me
Pour é|crire un mot.
Ma chan|delle est mor|te,
Je n'ai plus de feu ;
Ou|vre-|moi ta por|te,
Pour l'a|mour de Dieu."""
song(id='lune',title='Au clair de la lune',artist='Traditionnel (XVIIIe siècle)',cat='classique',year='XVIIIe siècle',credit=PD,diff=1,key=60,mode='maj',bpm=124,style='folk',sections=[S('intro','',[],'I V I I'),S('verse',L1,lune,lch),S('verse',"""Au clair de la lu|ne,
Pier|rot ré|pon|dit :
Je n'ai pas de plu|me,
Je suis dans mon lit.
Va chez la voi|si|ne,
Je crois qu'elle y est,
Car dans sa cui|si|ne
On bat le bri|quet.""",lune,lch),S('chorus',L1,lune,lch,repeat=True),S('outro','',[],'V I')])
M1="""Ah ! vous di|rai-|je, ma|man,
Ce qui cau|se mon tour|ment ?
Pa|pa veut que je rai|sonne
Comme u|ne gran|de per|sonne.
Moi, je dis que les bon|bons
Va|lent mieux que la rai|son."""
mm=["1:1 1:1 5:1 5:1 6:1 6:1 5:2","4:1 4:1 3:1 3:1 2:1 2:1 1:2","5:1 5:1 4:1 4:1 3:1 3:1 2:2","5:1 5:1 4:1 4:1 3:1 3:1 2:2","1:1 1:1 5:1 5:1 6:1 6:1 5:2","4:1 4:1 3:1 3:1 2:1 2:1 1:2"]
mc="I I IV I IV I V I I IV I V I IV I V I I IV I IV I V I"
song(id='maman',title='Ah ! vous dirai-je, maman',artist='Traditionnel (XVIIIe siècle)',cat='classique',year='XVIIIe siècle',credit=PD,diff=2,key=60,mode='maj',bpm=118,style='mbox',half=True,sections=[S('intro','',[],'I IV V I'),S('verse',M1,mm,mc),S('break','',[],'I IV V I I IV V I'),S('chorus',M1,mm,mc,repeat=True),S('outro','',[],'V V I I')])
R="""Sur le pont d'A|vi|gnon,
L'on y dan|se, l'on y dan|se,
Sur le pont d'A|vi|gnon,
L'on y dan|se tous en rond."""
rm=["1 1 1:1 2 2 2:1","3 4 5 1 7, 1 2 5,","1 1 1:1 2 2 2:1","3 4 5 1 2 7, 1:1"]; rc="I V I V I V I V"; cm=["5, 1 1 1 1 2 1:1"]*2
cc=lambda s:S('verse',s+"""
Et puis en|co|re comme ça.""",cm,"I V I I")
song(id='avignon',title="Sur le pont d'Avignon",artist='Traditionnel',cat='classique',year='Traditionnel',credit=PD,diff=1,key=65,mode='maj',bpm=100,style='folk',half=True,sections=[S('intro','',[],'I V I V I V I I'),S('chorus',R,rm,rc),cc("Les beaux mes|sieurs font comme ça,"),S('chorus',R,rm,rc,repeat=True),cc("Les bel|les dames font comme ça,"),S('chorus',R,rm,rc,repeat=True),cc("Les mu|si|ciens font comme ça,"),S('chorus',R,rm,rc,repeat=True),S('outro','',[],'V V I I')])
A1="5,:.5 1:.75 1:.25 1:1.5 2:.5 3:.75 3:.25 3:1.5"; A2="3:.5 2:.5 3:.5 4:1 7,:1 2:1 1:1.5"
sm=[A1,A2,"5:.5 5:.75 3:.25 6:1.5 5:.5 5:.75 4:.25 4:1.5","4:.5 4:.75 2:.25 5:1.5 4:.5 4:.75 3:.25 3:1.5",A1,A2]; sc="I I V I VI7 ii V I I I V I"
P1="""Mon beau sa|pin, roi des fo|rêts,
Que j'ai|me ta ver|du|re !
Quand par l'hi|ver, bois et gué|rets
Sont dé|pouil|lés de leurs at|traits,
Mon beau sa|pin, roi des fo|rêts,
Tu gar|des ta pa|ru|re."""
song(id='sapin',title='Mon beau sapin',artist='Laurent Delcasso (1856), air traditionnel',cat='classique',year='1856',credit=PD,diff=2,key=65,mode='maj',bpm=92,style='noel',beats=3,pickup=.5,sections=[S('intro','',[],'I V I I'),S('verse',P1,sm,sc),S('verse',"""Toi que No|ël plan|ta chez nous
Au saint an|ni|ver|sai|re,
Jo|li sa|pin, comme ils sont doux,
Et tes bon|bons, et tes jou|joux !
Toi que No|ël plan|ta chez nous
Tout bril|lant de lu|miè|re.""",sm,sc),S('chorus',P1,sm,sc,repeat=True),S('outro','',[],'V I')])
j3="4:1 4:1 4:1.5 4:.5 4:1 3:1 3:1"
jm=["3:1 3:1 3:2 3:1 3:1 3:2","3:1 5:1 1:1.5 2:.5 3:4",j3,"3:.5 3:.5 3:1 2:1 2:1 3:1 2:2 5:2","3:1 3:1 3:2 3:1 3:1 3:2","3:1 5:1 1:1.5 2:.5 3:4",j3,"3:.5 3:.5 5:1 5:1 4:1 2:1 1:4"]
J="""Jin|gle bells, jin|gle bells,
Jin|gle all the way!
Oh, what fun it is to ride
In a one-|horse o|pen sleigh, hey!
Jin|gle bells, jin|gle bells,
Jin|gle all the way!
Oh, what fun it is to ride
In a one-|horse o|pen sleigh."""; jc="I I I I IV I II V I I I I IV I V I"
song(id='jingle',title='Jingle Bells',artist='James Lord Pierpont (1857)',cat='inter',year='1857',credit=PD,diff=2,key=67,mode='maj',bpm=186,style='noelswing',lang='en',sections=[S('intro','',[],'I I V I'),S('chorus',J,jm,jc),S('verse',"""Dash|ing through the snow
In a one-|horse o|pen sleigh,
O'er the fields we go,
Laugh|ing all the way.
Bells on bob|tail ring,
Mak|ing spi|rits bright,
What fun it is to ride and sing
A sleigh|ing song to|night!""",["5,:1 3:1 2:1 1:1 5,:3","5,:.5 5,:.5 5,:1 3:1 2:1 1:1 6,:4","6,:1 4:1 3:1 2:1 7,:4","5:1 5:1 4:1 2:1 3:4","5,:1 3:1 2:1 1:1 5,:4","5,:1 3:1 2:1 1:1 6,:3","6,:1 6,:1 4:1 3:1 2:1 5:1 5:1 5:1","5:1 6:1 5:1 4:1 2:1 1:4"],"I I I IV IV V V I I I I IV IV V V I"),S('chorus',J,jm,jc,repeat=True),S('outro','',[],'V I')])
g="1:2 3:.5 ~1:.5 3:2 2:1 "
gm=["5,:1 "+g+"1:2 6,:1 5,:2","5,:1 "+g+"5:5","3:1 5:2 3:.5 ~1:.5 3:2 2:1 1:2 6,:1 5,:2","5,:1 "+g+"1:5"]; gc="I I IV I I I V V I I IV I I V I I"
G1="""A|ma|zing grace, how sweet the sound
That saved a wretch like me!
I once was lost, but now am found,
Was blind, but now I see."""
song(id='grace',title='Amazing Grace',artist='John Newton (1779)',cat='inter',year='1779',credit=PD,diff=3,key=67,mode='maj',bpm=96,style='gospel',beats=3,pickup=1,lang='en',sections=[S('intro','',[],'I IV I V'),S('verse',G1,gm,gc),S('verse',"""'Twas grace that taught my heart to fear,
And grace my fears re|lieved;
How pre|cious did that grace ap|pear
The hour I first be|lieved.""",gm,gc),S('chorus',G1,gm,gc,repeat=True),S('outro','',[],'IV I I')])
wm=["1:1 3:1 4:1 5:5","1:1 3:1 4:1 5:5","1:1 3:1 4:1 5:2 3:2 1:2 3:2 2:5","3:1 3:1 2:1 1:3 1:1 3:2 5:1 5:1 5:1 4:4 r:1","3:1 4:1 5:2 3:2 1:2 2:2 1:5"]; wc="I I I I I I V V I I IV IV I V I I"
W1="""Oh, when the saints
Go march|ing in,
Oh, when the saints go march|ing in,
Oh Lord, I want to be in that num|ber
When the saints go march|ing in."""
song(id='saints',title='When the Saints Go Marching In',artist='Traditionnel (Nouvelle-Orléans)',cat='inter',year='XIXe siècle',credit=PD,diff=2,key=65,mode='maj',bpm=188,style='dixie',pickup=3,lang='en',sections=[S('intro','',[],'I V I I'),S('verse',W1,wm,wc),S('verse',"""Oh, when the sun
Be|gins to shine,
Oh, when the sun be|gins to shine,
Oh Lord, I want to be in that num|ber
When the sun be|gins to shine.""",wm,wc),S('chorus',W1,wm,wc,repeat=True),S('outro','',[],'V I I')])
