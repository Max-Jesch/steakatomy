// How the US cuts line up with Germany and its neighbours.
// Names: AMA cut database (Austria) as the base, checked against AHDB (Britain), the French agriculture ministry and German sources.
// A missing country means no reliable name was found, not that the cut does not exist there.
// L holds the page language, see lang/. LANDS: country name, language of its cut names
const LANDS=Object.fromEntries(Object.entries({us:'en',de:'de',at:'de',fr:'fr',it:'it',es:'es',gr:'el',uk:'en'}).map(([k,l])=>[k,[L.lands[k],l]]));
// Borders along the back, in ribs: 8.5 is the cut between ribs 8 and 9, 13.5 the step to the lumbar vertebrae.
// [full name, start, end, short label for the ruler]
const BACK={
de:[['Fehlrippe',5,8.5],['Hochrippe',8.5,11.5],['Roastbeef',11.5,18.8]],
at:[['Hinteres Ausgelöstes',5,6.5,''],['Rostbraten',6.5,13.5],['Beiried',13.5,18.8]],
fr:[['basse côte',5,5.5,''],['entrecôte',5.5,10.5,'Entrecôte'],['faux-filet',10.5,18.8,'Faux-filet']],
uk:[['chuck',5,6.5,'Chuck'],['fore rib',6.5,10.5,'Fore rib'],['sirloin',10.5,18.8,'Sirloin']],
gr:[['σπαλομπριζόλα',5,5.5,''],['μπριζόλα',5.5,11.5,'Μπριζόλα'],['κόντρα φιλέτο',11.5,18.8,'Κόντρα φιλέτο']]};
// per US cut: g = German cut it belongs to, then the names, x = what is different
const EU={
ribeye:{g:['de-hochrippe'],de:'Entrecôte, Rib-Eye',at:'Rostbraten',fr:'Entrecôte, côte de bœuf (%bone)',it:'Costata',uk:'Rib-eye, fore rib',
 x:'The borders move. German cutting rules give ribs 6 to 8 to the Fehlrippe and rib 12 to the Roastbeef. Only ribs 9 to 11 are Hochrippe.'},
'back-ribs':{g:[],uk:'Back ribs',
 x:'Germany has no fixed name for them. The bone usually stays on the meat there, and the steak is sold as Côte de Bœuf or Tomahawk.'},
strip:{g:['de-roastbeef'],de:'Rumpsteak',at:'Beiried, Rumpsteak',fr:'Faux-filet',it:'Controfiletto',uk:'Sirloin',
 x:'Two false friends. A German Rumpsteak is normally this cut, but a British rump steak comes from the hip. And a British sirloin is this cut, not the American sirloin.'},
't-bone':{g:['de-roastbeef'],de:'T-Bone-Steak',at:'T-Bone-Steak',fr:'T-bone',it:'Bistecca alla fiorentina',uk:'T-bone',
 x:'A German butcher saws it from the Große Lende. That is the Roastbeef with the bone and the filet left on.'},
porterhouse:{g:['de-roastbeef'],de:'Porterhouse-Steak',at:'Porterhouse-Steak',fr:'Porterhouse',it:'Bistecca alla fiorentina',uk:'Porterhouse',
 x:'Also sawn from the Große Lende, the Roastbeef with the bone and the filet left on. It comes from the end near the hip.'},
tenderloin:{g:['de-filet'],de:'Filet',at:'Lungenbraten',fr:'Filet',it:'Filetto',uk:'Fillet',
 x:'The same muscle everywhere. Be careful with the German word Lende: depending on the region it means this or the Roastbeef.'},
sirloin:{g:['de-huefte'],de:'Hüfte, Hüftsteak',at:'Hüferscherzel',fr:'Rumsteck',it:'Scamone',uk:'Rump',
 x:'The biggest trap. Britain calls this cut rump and uses sirloin for the strip. French rumsteck is this cut too, but a German Rumpsteak normally is not.'},
picanha:{g:['de-tafelspitz'],de:'Tafelspitz, Hüftdeckel',at:'Tafelspitz',fr:'Aiguillette de rumsteck',it:'Codone',uk:'Rump cap',
 x:'Practically the same piece, treated in opposite ways. Brazil grills it with all its fat. For Austrian Tafelspitz most of the fat comes off and it is simmered whole.'},
'tri-tip':{g:['de-buergermeister'],de:'Bürgermeisterstück, Pastorenstück',at:'Hüferschwanzel',fr:'Aiguillette baronne',it:'Spinacino',uk:'Rump tail, tri-tip',
 x:'The same muscle. The German name means mayor’s piece, because it was once kept for the important people of the village.'},
'chuck-eye':{g:['de-fehlrippe'],de:'Fehlrippe',at:'Hinteres Ausgelöstes',fr:'Basse côte',it:'Sottospalla',uk:'Chuck eye',
 x:'The German Fehlrippe runs on to rib 8. Its last slices are what an American butcher sells as ribeye.'},
'flat-iron':{g:['de-schaufel'],de:'Schaufelstück',at:'Schulterscherzel',fr:'Paleron',it:'Cappello del prete',uk:'Feather blade',
 x:'The same muscle. Europe mostly cooks it slowly with the gristle inside, which turns soft. The steak without the gristle is sold as Flat Iron.'},
denver:{g:['de-denver'],de:'Denver Cut',uk:'Denver steak',
 x:'A newer American cut. German shops that sell it use the American name.'},
'teres-major':{g:['de-teres'],de:'Teres Major',
 x:'It normally stays inside the German Bug, the shoulder. Shops that take it out sell it under its anatomical name.'},
'mock-tender':{g:['de-falsches-filet'],de:'Falsches Filet, Schulterfilet',at:'Mageres Meisel',fr:'Jumeau à bifteck',it:'Girello di spalla',uk:'Chuck tender, blade',
 x:'The same muscle and the same warning. The German name means false filet.'},
clod:{g:['de-bug'],de:'Dickes Bugstück',at:'Dicke Schulter',fr:'Macreuse à bifteck',it:'Fesone di spalla',uk:'Leg of mutton cut',
 x:'The same thick wedge. The German shoulder is called Bug, and this is its largest piece.'},
neck:{g:['de-kamm'],de:'Kamm, Hals, Nacken',at:'Hals',fr:'Collier',it:'Collo',uk:'Neck',
 x:'A cut of its own in Germany. American butchers count it as part of the chuck.'},
brisket:{g:['de-brust'],de:'Rinderbrust',at:'Brustkern',fr:'Poitrine',it:'Punta di petto',uk:'Brisket',
 x:'Germany divides the breast across into Brustspitze, Brustkern and Nachbrust. For the smoker, ask for one whole piece with flat and point.'},
'short-ribs':{g:['de-querrippe'],de:'Querrippe, Spannrippe',at:'Zwerchrippe',fr:'Plat de côtes',it:'Biancostato',uk:'Jacob’s ladder',
 x:'The same ribs. In Germany they are mostly soup meat. Thick pieces for the smoker are often labelled Short Ribs.'},
'outside-skirt':{g:['de-saumfleisch'],de:'Saumfleisch, Kronfleisch',at:'Kronfleisch',fr:'Hampe',it:'Diaframma',uk:'Thin skirt',
 x:'Germany counts it as offal, so ask for it instead of looking in the steak counter.'},
'inside-skirt':{g:['de-duennung'],uk:'Inside skirt',
 x:'No German name of its own. It is one layer of the Dünnung, the belly flap.'},
hanger:{g:['de-nierenzapfen'],de:'Nierenzapfen',at:'Herzzapfen',fr:'Onglet',it:'Lombatello',uk:'Thick skirt, body skirt',
 x:'The same single piece. Germany counts it as offal. In France it is a classic steak.'},
flank:{g:['de-duennung'],de:'Flanksteak',at:'Kleine Bavette',fr:'Bavette de flanchet',it:'Bavetta piccola',uk:'Flank steak',
 x:'It sits inside the Dünnung, which traditionally became soup meat, rolled roast or mince. The steak is sold under its American name.'},
bavette:{g:['de-duennung'],de:'Bavette',at:'Große Bavette',fr:'Bavette d’aloyau',it:'Bavetta grande',uk:'Flank skirt, bavette',
 x:'Shops use the word loosely. In France, bavette d’aloyau is this cut and bavette de flanchet is the flank steak.'},
'top-round':{g:['de-oberschale'],de:'Oberschale',at:'Schale',fr:'Tende de tranche',it:'Fesa',uk:'Topside',
 x:'The same piece under six names.'},
'bottom-round':{g:['de-unterschale'],de:'Unterschale',at:'Tafelstück',fr:'Gîte à la noix',it:'Sottofesa',uk:'Silverside',
 x:'The German Unterschale often still has the eye of round attached.'},
'eye-round':{g:['de-schwanzrolle'],de:'Schwanzrolle, Semerrolle',at:'Weißes Scherzel',fr:'Rond de gîte',it:'Magatello, girello',uk:'Salmon cut',
 x:'The same single muscle everywhere.'},
knuckle:{g:['de-kugel'],de:'Kugel, Nuss',at:'Nuss, Zapfen',fr:'Tranche grasse',it:'Noce',uk:'Thick flank',
 x:'The same group of muscles. The British name is a trap: thick flank has nothing to do with flank steak.'},
shank:{g:['de-hesse'],de:'Hesse, Wade, Beinscheibe (%sliced)',at:'Wadschinken',fr:'Gîte, jarret',it:'Geretto, ossobuco (%sliced)',uk:'Shin',
 x:'The same legs. Hesse is the whole piece, Beinscheibe is the slice with the marrow bone.'},
cheek:{g:['de-backe'],de:'Ochsenbacke',at:'Rindsbackerl',fr:'Joue',it:'Guancia',uk:'Ox cheek',
 x:'The same muscle everywhere.'},
oxtail:{g:['de-schwanz'],de:'Ochsenschwanz',at:'Ochsenschlepp',fr:'Queue',it:'Coda',uk:'Oxtail',
 x:'The same cut everywhere.'}};
// Spain: USMEF international guide (2013) and the Spanish ministry's list. Greece: Greek butchers' guides that quote the national cutting rules
Object.entries({ribeye:['Lomo alto, entrecot, chuletón (%bone)','Μπριζόλα, rib eye'],strip:['Lomo bajo','Κόντρα φιλέτο'],'t-bone':['T-bone','T-bone'],porterhouse:['Porterhouse'],tenderloin:['Solomillo','Φιλέτο'],sirloin:['Cadera','Κιλότο'],picanha:['Tapilla','Πικάνια'],'tri-tip':['Rabillo de cadera'],
'chuck-eye':['Aguja','Σπαλομπριζόλα'],'flat-iron':['Llana','Χτένι σπάλας'],'mock-tender':['Pez','Νουά σπάλας, σπαλομίτα'],clod:['Espaldilla','Σπάλα'],neck:['Pescuezo','Λαιμός, ελιά'],brisket:['Pecho','Στήθος'],'short-ribs':['Costillar','Σιδηρόδρομος, στηθοπλευρές'],
'outside-skirt':['Entraña'],hanger:['Solomillo de pulmón'],flank:['Falda','Λάπα'],bavette:['Falda','Λάπα'],'inside-skirt':['Falda','Λάπα'],'top-round':['Tapa','Τρανς'],'bottom-round':['Contra'],'eye-round':['Redondo','Νουά'],knuckle:['Babilla','Στρογγυλό'],
shank:['Morcillo, osobuco (%sliced)','Κότσι, ποντίκι, οσομπούκο (%sliced)'],cheek:['Carrillera','Μάγουλα'],oxtail:['Rabo','Ουρά']}).forEach(([k,[es,gr]])=>{if(es)EU[k].es=es;if(gr)EU[k].gr=gr});
const DE_GROUPS=['Back','Hind leg','Shoulder and neck','Breast and belly','Head, shank and tail'];
// German cuts. us = matching US cuts; anything not given here (parts, view, texts) is taken from the first of them.
// names = corrections where a German cut is bigger than that first US cut.
const DE_CUTS=[
{id:'de-fehlrippe',n:'Fehlrippe',g:0,us:['chuck-eye','ribeye'],p:'long_chuck spin_chuck comp_chuck mult_chuck ilio_chuck long_rib spin_rib comp_rib mult_rib ilio_rib'.split(' '),s:7.4,rg:[-2,8.5],rr:[1,8],v:[40,28,1.5,.3,.4],
 sh:['Spinalis dorsi','Complexus','Longissimus thoracis','Longissimus (chuck end)'],
 w:'The front of the back, from the neck to rib 8.',
 l:'Several muscles with fat seams between them. Towards rib 8 it looks like a ribeye, because it is one.',
 c:'Braise the front part. Slices from the rear end fry like an Entrecôte.',
 x:'An American butcher cuts after rib 5. Ribs 6 to 8 are ribeye there and Fehlrippe in Germany.'},
{id:'de-hochrippe',n:'Hochrippe',a:'Hohe Rippe',g:0,us:['ribeye'],p:B,s:10,rg:[8.5,11.5],rr:[9,11],
 w:'The middle of the back, ribs 9 to 11. Many butchers start it a rib or two further forward.',
 c:'As Entrecôte steaks from a hot pan, or whole as a roast.',
 x:'The same meat as a ribeye, but the American version is longer. It runs from rib 6 to rib 12.'},
{id:'de-roastbeef',n:'Roastbeef',g:0,names:{at:'Beiried'},us:['strip','t-bone','porterhouse'],p:['long_rib','mult_rib','ilio_rib','spin_rib','long_loin','mult_loin','ilio_loin'],s:14.1,rg:[11.5,19.2],rr:[12],sh:['Longissimus lumborum'],v:[140,28,1.55,-.2,.38],
 w:'From rib 12 back to the hip.',
 l:'One long muscle with a strip of fat along the edge. The first slices still carry the end of the ribeye cap.',
 c:'Whole, roasted pink and sliced thin, or as Rumpsteak from a hot pan.',
 x:'In German the word means the raw cut, not the finished dish. It starts one rib earlier than an American strip. Switch to bone-in and the filet comes with it: that slice is a T-bone.'},
{id:'de-filet',n:'Filet',a:'Lende (%some)',g:0,us:['tenderloin']},
{id:'de-huefte',n:'Hüfte',a:'Blume, Huft',g:1,us:['sirloin'],c:'As Hüftsteak, hot and fast, or whole as a lean roast.',
 x:'The same muscle as an American top sirloin and a British rump. A German Rumpsteak normally comes from the Roastbeef instead.'},
{id:'de-tafelspitz',n:'Tafelspitz',a:'Hüftdeckel',g:1,us:['picanha'],c:'Simmer it whole in broth and serve it with horseradish. With the fat left on, it grills like a picanha.'},
{id:'de-buergermeister',n:'Bürgermeisterstück',a:'Pastorenstück',g:1,us:['tri-tip'],c:'Braise it, or roast it pink and turn the knife where the grain turns.'},
{id:'de-oberschale',n:'Oberschale',g:1,us:['top-round'],c:'The classic for Rouladen and Schnitzel. Also a lean roast.'},
{id:'de-unterschale',n:'Unterschale',g:1,names:{at:'Tafelstück, Weißes Scherzel',es:'Contra, redondo'},us:['bottom-round','eye-round'],p:['bicep_f','eye_round'],sh:['Biceps femoris','Semitendinosus'],
 w:'The outside of the thigh and its back edge.',c:'Sauerbraten and pot roast. It needs time and liquid.',
 x:'Often sold with the Schwanzrolle still attached. American butchers usually sell the two muscles apart.'},
{id:'de-schwanzrolle',n:'Schwanzrolle',a:'Semerrolle',g:1,us:['eye-round'],c:'Braise it, or roast it gently and cut it paper thin.'},
{id:'de-kugel',n:'Kugel',a:'Nuss',g:1,us:['knuckle'],c:'Roasts, Schnitzel, fondue and Geschnetzeltes.'},
{id:'de-schaufel',n:'Schaufelstück',g:2,us:['flat-iron'],c:'Braise or simmer it whole until the gristle is soft. Cut along the gristle, it gives two flat iron steaks.'},
{id:'de-bug',n:'Dickes Bugstück',a:'Dicker Bug',g:2,us:['clod'],c:'Sauerbraten, pot roast and Gulasch.'},
{id:'de-falsches-filet',n:'Falsches Filet',a:'Schulterfilet, Buglende',g:2,us:['mock-tender']},
{id:'de-kamm',n:'Kamm',a:'Nacken, Hals',g:2,us:['neck'],c:'Gulasch, long braises and soup.'},
{id:'de-denver',n:'Denver Cut',g:2,us:['denver']},
{id:'de-teres',n:'Teres Major',g:2,us:['teres-major']},
{id:'de-brust',n:'Rinderbrust',a:'Brustspitze, Brustkern, Nachbrust',g:3,us:['brisket'],p:['brisket_fl','brisket_pt','brisket_nb'],c:'Simmer it for soup and serve it with horseradish sauce, or smoke it the American way.'},
{id:'de-querrippe',n:'Querrippe',a:'Spannrippe, Leiter',g:3,us:['short-ribs'],c:'Soup and stews. Thick pieces braise or smoke like short ribs.'},
{id:'de-duennung',n:'Dünnung',a:'Bauchlappen',g:3,names:{at:'Platte',fr:'Flanchet, bavette',it:'Pancia',uk:'Thin flank',es:'Falda',gr:'Λάπα'},us:['flank','bavette','inside-skirt'],p:['flank','bavette','skirt_in'],sh:['Obliquus internus abdominis','Rectus abdominis'],v:[15,-6,1.5,-.24,0],
 w:'The whole belly wall, from the ribs to the hind leg.',j:'Holds the gut in, bends the trunk and helps to push air out.',
 l:'Several thin, flat muscles in layers, each with long fibres.',
 c:'Traditionally soup, rolled roast and mince. Taken apart, the single muscles make good steaks.',
 x:'One German cut, three American steaks: flank, bavette and inside skirt.'},
{id:'de-saumfleisch',n:'Saumfleisch',a:'Kronfleisch',g:3,us:['outside-skirt'],c:'Very hot and very short. In Munich it is simmered briefly and served with horseradish.'},
{id:'de-nierenzapfen',n:'Nierenzapfen',a:'Onglet',g:3,us:['hanger']},
{id:'de-hesse',n:'Hesse',a:'Wade, Beinscheibe (%sliced)',g:4,us:['shank'],c:'Braise for hours, for Gulasch or strong broth.'},
{id:'de-backe',n:'Ochsenbacke',g:4,us:['cheek']},
{id:'de-schwanz',n:'Ochsenschwanz',g:4,us:['oxtail'],c:'The classic Ochsenschwanzsuppe, or a long braise.'}
];
// the page language goes over the English texts, before German cuts inherit what they do not have themselves
const plain=t=>typeof t==='string'?t.replace(/%(\w+)/g,(m,k)=>L.tok[k]):t;
if(L.cuts){CUTS.forEach(c=>['w','j','l','c'].forEach((k,i)=>c[k]=L.cuts[c.id][i]));DE_CUTS.forEach(c=>Object.assign(c,L.decuts[c.id]||{}));for(const k in EU)EU[k].x=L.eu[k];
  for(const k in FACE)[FACE[k].n,FACE[k].t]=L.face[k];for(const k in ORGANS)[ORGANS[k][0],ORGANS[k][2]]=L.organs[k];GROUPS.splice(0,9,...L.groups);DE_GROUPS.splice(0,9,...L.degroups)}
for(const k in EU)for(const l in LANDS)EU[k][l]=plain(EU[k][l]);DE_CUTS.forEach(c=>{c.a=plain(c.a);for(const l in c.names)c.names[l]=plain(c.names[l])});
DE_CUTS.forEach(c=>{const u=CUTS.find(k=>k.id===c.us[0]),e=EU[c.us[0]];for(const k of ['p','sh','v','w','j','l','c'])if(c[k]==null)c[k]=u[k];c.sys='de';c.x=c.x||e.x;c.eu=Object.assign({},e,c.names)});
CUTS.forEach(c=>{c.sys='us';c.eu=EU[c.id];c.x=c.eu.x});
