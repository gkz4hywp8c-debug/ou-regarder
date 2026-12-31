'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)], app=$('#app'), dlg=$('#dlg');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(k,d){try{return JSON.parse(localStorage.getItem('or_'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('or_'+k,JSON.stringify(v));return true}catch{return false}}};
const S={tab:'explore',type:'all',sort:'top',lsort:'recent',q:'',genre:'',platform:'',page:1,res:[],fav:store.get('fav',[]),seen:store.get('seen',[]),hist:store.get('hist',[]),follow:store.get('follow',[]),no:store.get('no',[]),subs:store.get('subs',[]),profile:store.get('profile',null),
 step:1,picks:[],avoid:[],who:'Seul',mood:'Chill',time:'',plat:'',reco:null,items:{}};
const LISTS=['fav','seen','hist','follow'], HIST_MAX=100;
const key=()=>store.get('key','');
const ICON={search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',home:'<path d="M3 11 12 3l9 8v10h-6v-6H9v6H3z"/>',heart:'<path d="M12 20S3 15 3 8.500A4.500 4.500 0 0 1 12 6a4.500 4.500 0 0 1 9 2.500C21 15 12 20 12 20Z"/>',mark:'<path d="M6 3h12v18l-6-4-6 4z"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',sort:'<path d="M4 6h16M4 12h11M4 18h6"/>',play:'<path d="M7 4l13 8-13 8z" fill="currentColor"/>',check:'<path d="m4 12 6 6L20 6"/>',cast:'<path d="M3 8V5h18v14h-7M3 12a7 7 0 0 1 7 7M3 16a3 3 0 0 1 3 3"/>'};
const icon=n=>`<svg viewBox="0 0 24 24">${ICON[n]}</svg>`;
// Genres TMDB : [identifiant film, identifiant série]
const GENRES={Action:[28,10759],Aventure:[12,10759],Animation:[16,16],'Comédie':[35,35],Crime:[80,80],Documentaire:[99,99],Drame:[18,18],Famille:[10751,10751],Fantastique:[14,10765],Horreur:[27,null],'Mystère':[9648,9648],Romance:[10749,null],'Science-fiction':[878,10765],Thriller:[53,null],Guerre:[10752,10768]};
// Services officiels disponibles en France : identifiants TMDB (formules avec et sans publicité)
const PLATFORMS={Netflix:[8,1796],'Prime Video':[119,2100],'Disney+':[337],'Canal+':[381],'Apple TV':[350],'Paramount+':[531],'HBO Max':[1899],Arte:[],'France TV':[],'TF1+':[],'M6+':[]};
// Services gratuits : leurs identifiants sont lus dans la liste officielle de TMDB pour la France, d'après leur nom.
const FREE={Arte:/^arte$/,'France TV':/^france[. ]?tv$/,'TF1+':/^(my ?tf1|tf1 ?\+?)$/,'M6+':/^(6 ?play|m6 ?\+?)$/};
// Recherche d'un titre sur le site officiel. Seules figurent ici les adresses vérifiées sur le site du service ;
// pour tous les autres, « Voir » garde la page TMDB. Ne rien ajouter sans vérification.
const SEARCH={Netflix:'https://www.netflix.com/search?q=','Prime Video':'https://www.primevideo.com/search?phrase=','Apple TV':'https://tv.apple.com/fr/search?term='};
// Sites ajoutés par l'utilisateur : [{ name, host, home, url }], « {titre} » marquant la place du titre dans url.
// Avec url, le bouton ouvre la recherche du site ; sinon il ouvre le site et copie le titre. Gardés sur l'appareil, jamais dans le code.
const MAXSITES=5;
const KNOWN={'netflix.com':'Netflix','primevideo.com':'Prime Video','tv.apple.com':'Apple TV','arte.tv':'Arte','france.tv':'France TV','tf1.fr':'TF1+','m6.fr':'M6+','pluto.tv':'Pluto TV','youtube.com':'YouTube','allocine.fr':'AlloCiné','fr.wikipedia.org':'Wikipédia','imdb.com':'IMDb','vimeo.com':'Vimeo','letterboxd.com':'Letterboxd','senscritique.com':'SensCritique','mubi.com':'MUBI','crunchyroll.com':'Crunchyroll','viki.com':'Rakuten Viki','onf.ca':'ONF','archive.org':'Internet Archive','dailymotion.com':'Dailymotion','disneyplus.com':'Disney+'};
// Adresse de recherche de sites courants : aucun réglage à faire.
const READY={'youtube.com':'https://www.youtube.com/results?search_query=','allocine.fr':'https://www.allocine.fr/rechercher/?q=','fr.wikipedia.org':'https://fr.wikipedia.org/w/index.php?search=','vimeo.com':'https://vimeo.com/search?q=','letterboxd.com':'https://letterboxd.com/search/',
 'imdb.com':'https://www.imdb.com/find/?q=','senscritique.com':'https://www.senscritique.com/search?q=','mubi.com':'https://mubi.com/search/films?query=','crunchyroll.com':'https://www.crunchyroll.com/search?q=','viki.com':'https://www.viki.com/search?q=','onf.ca':'https://www.onf.ca/recherche/?q=','archive.org':'https://archive.org/search?query='};
const siteOk=x=>x&&typeof x.name==='string'&&/^[a-z0-9.-]+\.[a-z0-9-]*[a-z][a-z0-9-]*$/.test(x.host)&&(!x.url||/^https:\/\/[^/]+\/.*\{titre\}/.test(x.url))&&(!x.home||/^https:\/\/[^/]+$/.test(x.home));
const sites=()=>{let l=store.get('sites',null);
 if(!l){const o=store.get('site',null);l=[];try{if(o?.url)l=[{name:o.name,host:new URL(o.url).hostname.replace(/^www\./,''),url:o.url}]}catch{}}
 // Un site ajouté avant que sa recherche soit connue en profite aussi.
 return Array.isArray(l)?l.filter(siteOk).slice(0,MAXSITES).map(x=>x.url||!READY[x.host]?x:{...x,url:READY[x.host]+'{titre}'}):[]};
function readSite(v){
 v=(v.match(/https?:\/\/\S+/i)||[v])[0].trim();const w=text(v),known=Object.keys(KNOWN).find(h=>text(KNOWN[h])===w);if(known)v=known;
 let u;try{u=new URL(/^[a-z]+:\/\//i.test(v)?v:'https://'+v)}catch{return null}
 const host=u.hostname.replace(/^www\./,'').replace(/^m\.(?=youtube\.com$)/,'');if(!/^https?:$/.test(u.protocol)||u.username||u.password||!siteOk({name:'',host}))return null;
 const name=KNOWN[host]||host,home='https://'+(KNOWN[host]&&!/^(tv|pluto|fr)\./.test(host)?'www.'+host:u.host);
 const ready=READY[host]||SEARCH[name];if(ready)return{name,host,home,url:ready+'{titre}'};
 // Adresse d'une recherche de « Titanic » : le bouton ouvrira directement la recherche du site.
 const rest=(u.pathname+u.search+u.hash).replace(/([/=](?:%22)?)titanic(?:\+|%20)*(?=$|[/&#?;]|%22)/i,'$1{titre}');
 return u.protocol==='https:'&&rest.includes('{titre}')?{name,host,home,url:u.origin+rest}:{name,host,home};
}
const siteHome=x=>(x.home||'https://'+x.host)+'/';
const monflixConfig=()=>store.get('monflix',null);
// Lecteurs Monflix individuels : la clé est l'identifiant TMDB du film ou de la série.
const MONFLIX_READERS={'movie772':'https://mon-flix.com/movie/50fbacca-92b5-4371-b0cf-d422ebf61403'};
const monflixUrl=it=>{
 const c=monflixConfig(),saved=c?.readers?.[it?.id];
 return saved||MONFLIX_READERS[it?.id]||'';
};
const siteUrl=(x,it)=>x.url?x.url.replaceAll('{titre}',()=>encodeURIComponent(it.title)):siteHome(x);
const RENAMED={Max:'HBO Max','Apple TV+':'Apple TV'};
const cleanSubs=a=>{const l=a.map(n=>RENAMED[n]||n);return Object.keys(PLATFORMS).filter(n=>l.includes(n))};
const MOODS={Chill:['Comédie','Famille','Animation'],'Rire':['Comédie'],Frissons:['Thriller','Horreur','Mystère'],'Émotion':['Drame','Romance'],Aventure:['Action','Aventure','Science-fiction']};
const WHO={'En famille':['Famille','Animation'],'En couple':['Romance','Comédie']};
const DEMO=[['Le Voyage de Chihiro',2001,8.5,'movie'],['Michael',2026,8.5,'movie'],['Forrest Gump',1994,8.5,'movie'],['Inception',2010,8.4,'movie'],['Avengers : Infinity War',2018,8.2,'movie'],['Avengers : Endgame',2019,8.2,'movie'],['WALL·E',2008,8.1,'movie'],['Dune : Deuxième partie',2024,8.1,'movie'],['Thor : Ragnarok',2017,7.6,'movie'],['Doraemon',2005,7.5,'tv'],['Harry Potter',2001,7.9,'movie'],['Eşref Tek',2025,7.0,'tv']]
 .map((d,i)=>({id:'demo'+i,title:d[0],year:String(d[1]),note:d[2],type:d[3],genres:[],poster:'',back:'',overview:'Mode démonstration : ajoute ta clé TMDB dans « Informations et installation ».'}));

/* ---------- TMDB ---------- */
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const fail=(msg,code)=>Object.assign(Error(msg),{code});
// Un appel réseau : délai maximal de 10 s, une seconde tentative si le problème semble passager.
async function request(u,k,retry=true){
 u=new URL(u);const o={};
 if(k.length>40)o.headers={Authorization:'Bearer '+k};else u.searchParams.set('api_key',k);
 const ctl=new AbortController(), timer=setTimeout(()=>ctl.abort(),10000);o.signal=ctl.signal;
 let r;
 try{
  r=await fetch(u,o);
  if(r.ok)return await r.json();
 }catch(e){
  if(ctl.signal.aborted)throw fail('TMDB met trop de temps à répondre. Vérifie ta connexion puis réessaie.');
  if(navigator.onLine===false)throw fail('Tu es hors connexion. Reconnecte-toi puis réessaie.');
  if(retry){await wait(600);return request(u,k,false)}
  throw fail('Impossible de joindre TMDB. Vérifie ta connexion puis réessaie.');
 }finally{clearTimeout(timer)}
 if(r.status===401)throw fail('Clé TMDB refusée. Vérifie-la dans « Informations et installation ».',401);
 if(r.status===404)throw fail('Ce titre est introuvable sur TMDB.',404);
 if(retry){await wait(r.status===429?Math.min(3,+r.headers.get('retry-after')||1)*1000:600);return request(u,k,false)}
 throw fail(r.status===429?'Trop de demandes à TMDB. Patiente quelques secondes puis réessaie.':'TMDB est momentanément indisponible ('+r.status+'). Réessaie dans un instant.',r.status);
}
// Réponses gardées 10 min en mémoire (sans la clé) ; deux demandes identiques n'en font qu'une.
const mem=new Map();
function tmdb(path,params={}){
 const u=new URL('https://api.themoviedb.org/3'+path);
 Object.entries({language:'fr-FR',...params}).forEach(([a,b])=>b!==''&&b!=null&&u.searchParams.set(a,b));
 const id=u.href,hit=mem.get(id);if(hit&&Date.now()-hit.t<6e5)return hit.p;
 if(mem.size>300)mem.clear();
 const p=request(u,key());mem.set(id,{t:Date.now(),p});p.catch(()=>{if(mem.get(id)?.p===p)mem.delete(id)});return p;
}
const IMG='https://image.tmdb.org/t/p/w', img=(p,w)=>p?IMG+w+p:'', small=s=>s.replace('/w342/','/w185/');
const keep=it=>S.items[it.id]??=it;
function norm(x,type){type=type||x.media_type;const date=x.release_date||x.first_air_date||'';const it={id:type+x.id,tid:x.id,type,title:x.title||x.name,date,year:date.slice(0,4),note:Math.round((x.vote_average||0)*10)/10,genres:x.genre_ids||(x.genres||[]).map(g=>g.id),poster:img(x.poster_path,342),back:img(x.backdrop_path,780),overview:x.overview||''};return S.items[it.id]=Object.assign(S.items[it.id]||{},it)}

/* ---------- offres et abonnements ---------- */
const freeName=n=>Object.keys(FREE).find(f=>FREE[f].test(text(n)));
const platName=p=>p.provider_id===2?'Apple TV Store':Object.keys(PLATFORMS).find(n=>PLATFORMS[n].includes(p.provider_id))||freeName(p.provider_name)||p.provider_name;
const platsOf=v=>v==='mine'?S.subs:v==='free'?Object.keys(FREE):v?[v]:[];
const setIds=o=>Object.keys(FREE).forEach(n=>{if(Array.isArray(o?.[n]))PLATFORMS[n]=o[n]});
// Identifiants des services gratuits : gardés 7 jours, demandés seulement si le filtre choisi en a besoin.
async function services(v){
 if(!platsOf(v).some(n=>FREE[n]))return;
 const c=store.get('services',null);
 if(c&&Date.now()-c.t<6048e5)return setIds(c.ids);
 try{
  const l=(await Promise.all(['movie','tv'].map(t=>tmdb('/watch/providers/'+t,{watch_region:'FR'})))).flatMap(d=>d.results),ids={};
  Object.keys(FREE).forEach(n=>ids[n]=[...new Set(l.filter(p=>freeName(p.provider_name)===n).map(p=>p.provider_id))]);
  setIds(ids);store.set('services',{t:Date.now(),ids});
 }catch(e){if(!c)throw e;setIds(c.ids)}
}
const platIds=v=>platsOf(v).flatMap(n=>PLATFORMS[n]||[]).join('|');
const onPlat=(it,v)=>{const w=platsOf(v);return !w.length||(it.offers||[]).some(o=>o.k!=='rent'&&w.includes(o.n))};
function setOffers(it,d){
 const fr=d?.results?.FR||{},out=[];
 [['sub',fr.flatrate],['free',fr.free],['free',fr.ads],['rent',fr.rent],['rent',fr.buy]].forEach(([k,a])=>(a||[]).forEach(p=>{const n=platName(p);if(!out.some(o=>o.n===n))out.push({n,k})}));
 it.offers=out;it.link=fr.link||'';it.pt=Date.now();return it;
}
const freshOffers=it=>it.offers&&Date.now()-it.pt<864e5;
async function providers(it){return !it.tid||freshOffers(it)?it:setOffers(it,await tmdb(`/${it.type}/${it.tid}/watch/providers`))}
const ranked=it=>[...(it.offers||[])].sort((a,b)=>S.subs.includes(b.n)-S.subs.includes(a.n));
const direct=(it,n)=>SEARCH[n]+encodeURIComponent(it.title), tmdbPage=it=>it.link||`https://www.themoviedb.org/${it.type}/${it.tid}/watch?locale=FR`;
// Services où le titre est inclus : tes abonnements d'abord, sinon tous.
const included=it=>{const a=ranked(it).filter(o=>o.k!=='rent').map(o=>o.n),m=a.filter(n=>S.subs.includes(n));return m.length?m:a};
const chip=(o,rent)=>`<span class="${S.subs.includes(o.n)&&o.k!=='rent'?'mine':''}">${esc(o.n)}${rent&&o.k==='rent'?' · location':''}</span>`;
const chips=it=>!it.offers?'':it.offers.length?ranked(it).slice(0,3).map(o=>chip(o,true)).join(''):'<span>Aucune offre en France</span>';
// Les offres d'une carte ne sont demandées que lorsqu'elle approche de l'écran.
const seer=new IntersectionObserver(es=>es.forEach(async e=>{if(!e.isIntersecting)return;seer.unobserve(e.target);const it=S.items[e.target.dataset.p];if(!it)return;
 try{await providers(it)}catch{return}$$(`[data-p="${it.id}"]`).forEach(b=>b.innerHTML=chips(it))}),{rootMargin:'300px'});
const watchCards=()=>{if(key())$$('.chips[data-p]:empty').forEach(b=>seer.observe(b))};

async function discover(type,{page=1,sort=S.sort,genre=S.genre,platform=S.platform,extra={}}={}){
 const date=type==='movie'?'primary_release_date':'first_air_date';
 const by={top:'vote_average.desc',pop:'popularity.desc',new:date+'.desc'}[sort];
 const g=genre?GENRES[genre][type==='movie'?0:1]:''; if(genre&&!g)return{items:[],more:false};
 const ids=platIds(platform); if(platsOf(platform).length&&!ids)return{items:[],more:false};
 const d=await tmdb('/discover/'+type,{page,sort_by:by,watch_region:'FR',with_watch_monetization_types:ids?'flatrate|free|ads':'flatrate|free|ads|rent|buy',with_watch_providers:ids,with_genres:g,'vote_count.gte':sort==='top'?(type==='movie'?2000:500):50,[date+'.lte']:new Date().toISOString().slice(0,10),...extra});
 return{items:d.results.map(x=>norm(x,type)),more:page<Math.min(d.total_pages,500)};
}
const text=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const match=i=>(S.type==='all'||i.type===S.type)&&text(i.title).includes(text(S.q.trim()));
const order=(r,sort)=>{if(sort==='top')r.sort((a,b)=>b.note-a.note);if(sort==='new')r.sort((a,b)=>String(b.date||b.year).localeCompare(String(a.date||a.year)));return r};
async function list(){
 const q=S.q.trim();
 if(!key())return{items:order(DEMO.filter(match),S.sort),more:false};
 if(q){
  const d=await tmdb('/search/multi',{query:q,page:S.page});
  let r=d.results.filter(x=>['movie','tv'].includes(x.media_type)&&(S.type==='all'||x.media_type===S.type)).map(x=>norm(x));
  if(S.genre)r=r.filter(i=>i.genres.includes(GENRES[S.genre][i.type==='movie'?0:1]));
  if(S.platform){await Promise.all(r.map(providers));r=r.filter(i=>onPlat(i,S.platform))}
  return{items:r,more:S.page<d.total_pages};
 }
 const l=await Promise.all((S.type==='all'?['movie','tv']:[S.type]).map(x=>discover(x,{page:S.page})));
 return{items:order(l.flatMap(x=>x.items),S.sort),more:l.some(x=>x.more)};
}

/* ---------- composants ---------- */
const posterEl=(it,src=it.poster)=>src?`<img class="poster" loading="lazy" decoding="async" draggable="false" src="${esc(src)}" alt="${esc(it.title)}" data-a="open" data-id="${it.id}">`:`<div class="poster" data-a="open" data-id="${it.id}">${esc(it.title)}</div>`;
const inert=h=>h.replace(/ data-a="open" data-id="[^"]*"/,'');
const meta=(it,min)=>[esc(it.year),it.type==='movie'?'Film':'Série',min?min+' min':'',it.note?'★\u00a0'+it.note:''].filter(Boolean).join(' · ');
const LABEL={seen:it=>has(S.seen,it)?'✓ Vu':icon('check')+'Déjà vu',fav:()=>icon('heart')+'Favori',follow:it=>has(S.follow,it)?'✓ Série suivie':'Suivre les épisodes'};
// Boutons à deux états : la couleur et aria-pressed indiquent si c'est actif.
const toggler=(name,it,cls='')=>`<button class="btn ${cls} ${has(S[name],it)?'on':''}" aria-pressed="${has(S[name],it)}" data-a="${name}" data-id="${it.id}">${LABEL[name](it)}</button>`;
const actions=it=>`<button class="btn pri" data-a="watch" data-id="${it.id}">${icon('play')}Voir</button><button class="btn" data-a="cast" data-id="${it.id}">${icon('cast')}Diffuser</button>${toggler('seen',it,'flat')}`;
// Dans la fiche : liens directs vérifiés pour les services compatibles, et TMDB pour les autres.
const seeEl=it=>{const serviceLinks=ranked(it).filter(o=>o.k!=='rent'&&SEARCH[o.n]).map(o=>`<a class="btn pri" data-a="go" data-id="${it.id}" href="${esc(direct(it,o.n))}" target="_blank" rel="noopener">${icon('play')}Voir sur ${esc(o.n)}</a>`);const l=[...serviceLinks];
 if(!serviceLinks.length||(it.offers||[]).length>serviceLinks.length)l.push(`<button class="btn ${l.length?'':'pri'}" data-a="tmdb" data-id="${it.id}">${l.length?'Voir les autres offres':icon('play')+'Voir'}</button>`);
 const my=sites();l.push(...my.map(x=>`<a class="btn" data-a="go" data-id="${it.id}" ${x.url?'':'data-copy="1"'} href="${esc(siteUrl(x,it))}" target="_blank" rel="noopener">${icon('search')}${x.url?'Chercher sur':'Ouvrir'} ${esc(x.name)}</a>`));
 const mf=monflixUrl(it);
 l.push(mf?'<a class="btn pri" data-a="monflix" data-id="'+it.id+'" href="'+esc(mf)+'" target="_blank" rel="noopener">'+icon('play')+'Regarder sur Monflix</a>':'<button class="btn" data-a="monflixsetup" data-id="'+it.id+'">'+icon('play')+'Configurer Monflix</button>');
 if(my.some(x=>!x.url))l.push('<p class="small mut copynote">« Ouvrir » copie aussi le titre : colle-le dans la recherche du site.</p>');return l.join('')};
const chipBox=it=>`<div class="chips" data-p="${it.id}">${chips(it)}</div>`;
const card=x=>{const it=keep(x);return `<article class="card">${posterEl(it)}<b>${esc(it.title)}</b><span class="small mut">${meta(it)}</span>${chipBox(it)}${actions(it)}</article>`};
const grid=a=>`<div class="grid">${a.map(card).join('')}</div>`;
const skel=(n,c='')=>Array(n).fill(`<div class="card ${c}"><div class="poster sk"></div><div class="sk line"></div><div class="sk line s"></div></div>`).join('');
const errBox=(e,a,id='')=>`<div class="err" role="alert"><p>${esc(e.message)}</p><div class="stack"><button class="btn" data-a="${a}" data-id="${id}">Réessayer</button>${e.code===401?'<button class="btn flat" data-a="info">Modifier ma clé</button>':''}</div></div>`;
const foot=()=>`<footer><p><button data-a="help" class="mut">Chromecast · Installer Tubio / Aide</button></p><p style="margin-top:28px">Pensé pour tes soirées, en France.</p><p>Données TMDB · Disponibilités <a href="https://www.justwatch.com/fr" target="_blank" rel="noopener">JustWatch</a> via TMDB</p><button data-a="info">Informations et installation</button></footer>`;
const backup='<div class="row"><button class="btn" data-a="export">Exporter</button><button class="btn" data-a="import">Importer</button></div>';
const saveBox=`<div class="stack"><p class="small mut">Sauvegarde de tes favoris et de ton historique</p>${backup}</div>`;
const head=()=>`<header><div class="logo">▶</div><h1>Où regarder ?</h1><button class="round" data-a="focus" aria-label="Rechercher">${icon('search')}</button></header>`;
const opts=(o,cur)=>o.map(([v,l])=>`<option value="${esc(v)}" ${String(cur)===String(v)?'selected':''}>${esc(l)}</option>`).join('');
const same=a=>a.map(x=>[x,x]);
const platOpts=()=>[['','Toutes'],...(S.subs.length?[['mine','Mes abonnements']]:[]),['free','Services gratuits'],...same(Object.keys(PLATFORMS))];
const controls=(extra='')=>{const mine=S.tab!=='explore';return `<div class="field">${icon('search')}<input id="q" type="search" placeholder="Un film, une série…" value="${esc(S.q)}" enterkeyhint="search" aria-label="Rechercher un film ou une série"></div>
<div class="seg">${[['all','Tout'],['movie','Films'],['tv','Séries']].map(([v,l])=>`<button class="${S.type===v?'on':''}" data-a="type" data-v="${v}">${l}</button>`).join('')}</div>
<div class="tools"><div class="field">${icon('sort')}<select data-c="${mine?'lsort':'sort'}" aria-label="Trier">${mine?opts([['recent','Ajout récent'],['top','Mieux notés'],['new','Nouveautés']],S.lsort):opts([['top','Mieux notés'],['pop','Populaires'],['new','Nouveautés']],S.sort)}</select><span>⌄</span></div>${extra}</div>`};

/* ---------- écrans ---------- */
let token=0,typing;
function render(){
 token++;clearTimeout(typing);
 nav();({explore,foryou,favs,history})[S.tab]();watchCards();
}
function refresh(){const y=scrollY;render();scrollTo(0,y)}
function nav(){$('nav').innerHTML=[['explore','home','Explorer'],['foryou','heart','Pour toi'],['favs','mark','Favoris'],['history','clock','Historique']].map(([t,i,l])=>`<button class="${S.tab===t?'on':''}" data-a="tab" data-v="${t}">${icon(i)}${l}</button>`).join('')}
const sumf=()=>['Filtres',S.genre,({mine:'Mes abonnements',free:'Services gratuits'})[S.platform]||S.platform].filter(Boolean).join(' · ');
function explore(){
 const open=$('#filters')?.open;
 app.innerHTML=head()+controls(`<details id="filters" ${open?'open':''}><summary>${esc(sumf())}</summary><div class="row"><label>Genre<select data-c="genre">${opts([['','Tous'],...same(Object.keys(GENRES))],S.genre)}</select></label><label>Plateforme<select data-c="platform">${opts(platOpts(),S.platform)}</select></label></div><div class="stack"><button class="btn" data-a="subs">Choisir mes abonnements</button></div></details>`)+'<div id="res"></div>'+foot();
 restart();
}
const restart=()=>{S.page=1;S.res=[];load()};
const hero=h=>`<article class="card hero">${posterEl(h,h.back||h.poster)}${chipBox(h)}<b>${esc(h.title)}</b><span class="small mut">${meta(h)}</span>${actions(h)}</article>`;
const tail=more=>{const t=$('#tail');if(t)t.innerHTML=more?'<div class="stack"><button class="btn" data-a="more">Voir plus</button></div>':''};
// Une page de titres. La première page de l'accueil est mémorisée : 6 h en ligne, sans limite si TMDB ne répond pas.
async function getPage(){
 const home=key()&&!S.q.trim()&&S.page===1,id=JSON.stringify([S.type,S.sort,S.genre,platsOf(S.platform)]);
 const c=home&&store.get('home',null),saved=c&&c.id===id?c:null,old=()=>({items:saved.items.map(keep),more:saved.more});
 if(saved&&Date.now()-saved.t<216e5)return old();
 try{
  if(key())await services(S.platform);
  const r=await list();if(home&&r.items.length)store.set('home',{id,t:Date.now(),items:r.items.map(slim),more:r.more});return r;
 }catch(e){if(saved&&e.code!==401)return{...old(),stale:e,since:saved.t};throw e}
}
// Explorer écarte les titres déjà vus ou refusés ; une recherche par titre montre tout.
const hidden=i=>!S.q.trim()&&(has(S.seen,i)||S.no.includes(i.id));
async function load(){
 const t=++token, box=$('#res'), first=!S.res.length; if(!box)return;
 if(first)box.innerHTML=skel(1,'hero')+'<h2>À regarder ce soir</h2><div class="grid">'+skel(4)+'</div>';
 else $('#tail').innerHTML='<p class="mut" style="text-align:center;margin-top:16px">Chargement…</p>';
 try{
  let r,add;
  // Si une page est entièrement écartée par les filtres, on lit les suivantes (cinq au plus à la fois).
  for(let n=1;;n++){
   r=await getPage();if(t!==token)return;
   add=r.items.filter(i=>!hidden(i)&&!S.res.some(x=>x.id===i.id));
   if(add.length||!r.more||r.stale||n===5)break;S.page++;
  }
  S.res.push(...add);
  if(!S.res.length){box.innerHTML=(r.stale?errBox(r.stale,'restart'):`<p class="mut">${r.more?'Aucun titre dans les premiers résultats. Tu peux continuer la recherche.':'Aucun titre trouvé. Essaie une autre recherche ou d’autres filtres.'}</p>`)+'<div id="tail"></div>';tail(r.more&&!r.stale);return}
  if(first)box.innerHTML=(r.stale?errBox({message:`${r.stale.message} En attendant, voici ta sélection du ${new Date(r.since).toLocaleDateString('fr-FR',{day:'numeric',month:'long'})}.`},'restart'):'')+(S.q.trim()?`<h2>Résultats</h2>${grid(add)}`:`${hero(keep(add[0]))}<h2>À regarder ce soir</h2>${grid(add.slice(1))}`)+'<div id="tail"></div>';
  else $('#res .grid').insertAdjacentHTML('beforeend',add.map(card).join(''));
  if(first&&key()&&!S.q.trim())providers(S.res[0]).catch(()=>{});
  tail(r.more&&!r.stale);watchCards();
 }catch(e){if(t===token)(first?box:$('#tail')).innerHTML=errBox(e,'retry')}
}
// Avec une clé, les titres fictifs du mode démonstration sont masqués.
const real=a=>a.filter(i=>i.tid||!key());
function fill(a,empty){const l=real(a),r=order(l.filter(match),S.lsort);return r.length?grid(r):`<p class="mut">${l.length?'Aucun titre ne correspond.':empty}</p>`}
const count=a=>{const n=real(a).filter(match).length;return `<span>${n} titre${n>1?'s':''}</span>`};
function favs(){app.innerHTML=head()+controls()+'<h2 style="margin-top:6px">Tes favoris</h2>'+fill(S.fav,'Ajoute tes coups de cœur depuis leur fiche.')+saveBox+foot()}
function history(){
 app.innerHTML=head()+controls()+`<h2 style="margin-top:6px">Ton suivi</h2><h3>Séries en cours</h3>${fill(S.follow,'Ouvre une fiche de série puis « Suivre les épisodes » pour commencer.')}<h3>Déjà vus</h3><p class="mut" style="margin-bottom:10px">Ces titres sont écartés de tes conseils. Tu peux changer d’avis ici.</p>${fill(S.seen,'Aucun titre marqué comme déjà vu.')}${noBox()}<div class="top"><h2>Tes dernières visites</h2>${count(S.hist)}</div>${fill(S.hist,'Les fiches que tu ouvres apparaîtront ici.')}`+saveBox+foot();
}
const stepHead=(sub,top='')=>head()+top+`<p class="kicker">Ta prochaine belle découverte</p><p class="big">Pour toi<i>.</i></p><p class="mut">${sub}</p>`;
async function foryou(){
 if(S.profile&&!S.redo)return suggest();
 const bars=`<div class="steps">${[1,2,3].map(n=>`<i class="${n<=S.step?'on':''}"></i>`).join('')}</div><p class="kicker">Étape ${S.step} / 3 · environ 30 secondes</p>`;
 let b='';
 if(S.step===1){
  b=`<h2>Choisis 5 titres que tu adores.</h2><p class="mut">Films et séries mélangés. Touche tes préférés.</p><p class="green" id="count">${S.picks.length} / 5 coups de cœur</p><div id="picks"><div class="picks">${'<div class="pick"><div class="poster sk"></div><div class="sk line"></div></div>'.repeat(9)}</div></div><div class="sticky">${S.redo?'<button class="btn" data-a="cancel">Annuler</button>':''}<button class="btn pri" id="next" data-a="next" ${S.picks.length<5?'disabled':''}>Continuer</button></div>`;
 }else if(S.step===2)b=`<h2>Quels genres te font fuir ?</h2><p class="mut">Ils seront exclus de tes recommandations. Tu peux n’en cocher aucun.</p><div class="genres">${Object.keys(GENRES).map(g=>`<button class="${S.avoid.includes(g)?'on':''}" data-a="avoid" data-v="${g}">${g}</button>`).join('')}</div><div class="sticky"><button class="btn" data-a="back">Retour</button><button class="btn pri" data-a="next">Continuer</button></div>`;
 else b=`<h2>Ce soir, tu regardes plutôt…</h2><p class="mut">Ce choix aidera à personnaliser tes suggestions.</p><div class="who">${[['Seul','☾'],['En couple','♡'],['En famille','⌂']].map(([w,i])=>`<button class="btn ${S.who===w?'on':''}" data-a="who" data-v="${w}">${i}&ensp;${w}</button>`).join('')}</div><p class="small mut">En famille : priorité aux genres famille et animation. En couple : priorité à la romance et à la comédie.</p><div class="sticky"><button class="btn" data-a="back">Retour</button><button class="btn pri" data-a="finish">Trouver mon prochain titre</button></div>`;
 app.innerHTML=stepHead('Quelques coups de cœur. Des choix qui te ressemblent.')+bars+b;
 if(S.step===1)loadPicks();
}
async function loadPicks(){
 const t=++token;let r=DEMO;
 if(key())try{const [a,b]=await Promise.all([tmdb('/trending/movie/week'),tmdb('/trending/tv/week')]);r=a.results.slice(0,12).flatMap((m,i)=>[norm(m,'movie'),b.results[i]&&norm(b.results[i],'tv')]).filter(Boolean)}
 catch(e){if(t===token)$('#picks').innerHTML=errBox(e,'reloadpicks');return}
 if(t!==token)return;
 $('#picks').innerHTML='<div class="picks">'+r.map(x=>{const it=keep(x);return `<button class="pick ${S.picks.includes(it.id)?'on':''}" data-a="pick" data-id="${it.id}">${inert(posterEl(it,small(it.poster)))}${esc(it.title)}</button>`}).join('')+'</div>';
}
function suggest(){
 app.innerHTML=stepHead('Une envie, un titre. Ta soirée peut commencer.','<p class="links"><button class="small green" data-a="subs">Mes abonnements</button><button class="small green" data-a="redo">Mes goûts</button></p>')+
 `<div class="row" style="margin-top:18px"><label>Humeur<select data-c="mood">${opts(same(Object.keys(MOODS)),S.mood)}</select></label><label>Temps dispo<select data-c="time">${opts([['','Peu importe'],[60,'1 h max'],[100,'1 h 40 max'],[150,'2 h 30 max']],S.time)}</select></label><label>Plateforme<select data-c="plat">${opts(platOpts(),S.plat)}</select></label></div><p class="small mut">Pour les séries, la durée correspond à un épisode.</p><p class="green small" id="msg" role="status"></p><div id="reco"></div><div class="stack"><div class="row"><button class="btn no" data-a="dislike">✕ Pas intéressé</button><button class="btn" data-a="like">♥ J’aime</button></div><div id="undo">${undoEl()}</div><button class="btn pri" data-a="surprise">✦ Surprise-moi !</button></div><p class="small mut" style="margin-top:10px">Un choix pour toi, puis la fiche pour lancer le service officiel.</p>`;
 S.reco?showReco():recommend();
}
async function recommend(){
 const t=++token,p=S.profile,out=new Set([...S.seen,...S.fav,...p.picks].map(x=>x.id).concat(S.no));
 $('#msg').textContent=key()?'Recherche TMDB et vérification des offres françaises…':'';$('#reco').innerHTML=skel(1,'hero');S.reco=null;
 try{
  let pick=null;
  if(!key()){const pool=DEMO.filter(i=>!out.has(i.id));pick=pool[Math.floor(Math.random()*pool.length)]}
  else pick=await choose(p,out,()=>t===token);
  if(t!==token)return;
  S.reco=pick?.id?pick:null;showReco();
 }catch(e){if(t===token){$('#msg').textContent='';$('#reco').innerHTML=errBox(e,'surprise')}}
}
async function choose(p,out,alive){
 await services(S.plat);
 const g=(n,i)=>GENRES[n][i.type==='movie'?0:1], is=(i,names)=>names.some(n=>g(n,i)&&i.genres.includes(g(n,i)));
 const first=(WHO[p.who]||[]).filter(n=>!p.avoid.includes(n)), avoid=[...p.avoid,...(p.who==='En famille'?['Horreur']:[])];
 const wanted=[...new Set([...MOODS[S.mood],...(p.who==='En famille'?first:[])])].filter(n=>!avoid.includes(n));
 if(!wanted.length)return null;
 const liked=p.picks.filter(x=>x.tid),base=liked[Math.floor(Math.random()*liked.length)];
 const from=async type=>{
  const extra={with_genres:[...new Set(wanted.map(n=>GENRES[n][type==='movie'?0:1]).filter(Boolean))].join('|'),'with_runtime.lte':S.time};
  if(!extra.with_genres)return[];
  const o=page=>({page,sort:'pop',genre:'',platform:S.plat,extra});
  const r=await discover(type,o(1+Math.floor(Math.random()*3)));return r.items.length?r.items:(await discover(type,o(1))).items;
 };
 const [close,...found]=await Promise.all([base?tmdb(`/${base.type}/${base.tid}/recommendations`).then(d=>d.results.map(x=>norm(x,x.media_type||base.type)),()=>[]):[],from('movie'),from('tv')]);
 const near=new Set(close.map(i=>i.id)),sure=new Set(found.flat().map(i=>i.id));
 const pool=[...new Set([...close,...found.flat()])].filter(i=>!out.has(i.id)&&is(i,wanted)&&!is(i,avoid))
  .map(i=>[i,Math.random()+(near.has(i.id)?.6:0)+(is(i,first)?.6:0)]).sort((a,b)=>b[1]-a[1]).map(x=>x[0]).slice(0,16);
 // Vérification des offres et de la durée, quatre titres à la fois.
 for(let n=0;n<pool.length&&alive();n+=4){
  const l=await Promise.allSettled(pool.slice(n,n+4).map(async i=>[i,await details(i)]));
  const bad=l.find(x=>x.status==='rejected');if(bad&&l.every(x=>x.status==='rejected'))throw bad.reason;
  for(const x of l){if(x.status!=='fulfilled')continue;const [i,d]=x.value;
   if(i.offers.length&&onPlat(i,S.plat)&&(!S.time||(d.min?d.min<=+S.time:sure.has(i.id)))){i.min=d.min;i.base=near.has(i.id)?base.title:'';return i}}
 }
 return null;
}
function showReco(){
 const it=S.reco;if(!it){$('#msg').textContent=key()?'Aucun titre avec ces critères. Essaie une autre humeur, une autre durée ou une autre plateforme.':'Tu as fait le tour de la démonstration. Ajoute ta clé TMDB pour continuer.';$('#reco').innerHTML='';return}
 $('#msg').textContent='Glisse à droite pour aimer, à gauche pour passer.';
 const on=ranked(it).filter(o=>!S.plat||o.k!=='rent').slice(0,3).map(o=>o.n+(o.k==='rent'?' (location)':''));
 const why=[it.base?'Parce que tu aimes '+it.base:'',`pour une envie « ${S.mood} »`,it.min?it.min+' min':'',on.length?'sur '+on.join(' ou '):''].filter(Boolean).join(' · ').replace(/^p/,'P');
 $('#reco').innerHTML=`<article class="card reco">${posterEl(it,it.back||it.poster)}${on.length?'<span class="badge">✓ OFFRE FR VÉRIFIÉE</span>':''}<span class="small mut">${meta(it)}</span><h2 style="margin:0">${esc(it.title)}</h2><div class="why"><b>Pourquoi ce choix pour toi ?</b>${esc(why)}.</div>${actions(it)}<div class="top small mut"><span>← Pas intéressé</span><span>J’aime →</span></div></article>`;
 const c=$('.reco');let x=null,d=0;
 c.onpointerdown=e=>{if(!e.target.closest('button')){x=e.clientX;d=0}};
 c.onpointermove=e=>{if(x!==null){d=e.clientX-x;c.style.transform=`translateX(${d}px) rotate(${d/30}deg)`}};
 c.onpointerleave=c.onpointerup=c.onpointercancel=e=>{if(x===null)return;x=null;c.style.transform='';if(Math.abs(d)>8)swiped=Date.now();if(Math.abs(d)>90&&e.type!=='pointercancel')vote(d>0);d=0};
}
let swiped=0;
function vote(yes){const it=S.reco;if(!it)return;if(yes){if(!has(S.fav,it)){S.fav.unshift(it);save('fav')}}else{S.no.push(it.id);store.set('no',S.no);undo.push(it)}recommend();$('#undo').innerHTML=undoEl()}
// « Pas intéressé » s'annule aussitôt dans « Pour toi », ou plus tard dans « Historique ».
const undo=[], allow=id=>{S.no=S.no.filter(x=>x!==id);store.set('no',S.no);const i=undo.findIndex(x=>x.id===id);if(i>=0)undo.splice(i,1)};
const undoEl=()=>undo.length?`<button class="btn flat" data-a="undo">↶ Annuler « Pas intéressé » : ${esc(undo.at(-1).title)}</button>`:'';
let noOpen=false,noMax=30;
const noIds=()=>S.no.filter(id=>!key()||!id.startsWith('demo')).reverse();
const noBox=()=>{const n=noIds().length;return n?`<details id="nobox" ${noOpen?'open':''} style="margin-top:20px"><summary>Pas intéressé · ${n} titre${n>1?'s':''}</summary><p class="small mut" style="margin-top:8px">Ces titres ne te sont plus proposés.</p><div id="nolist"></div></details>`:''};
async function loadNo(){
 const box=$('#nolist'),ids=noIds(),l=ids.slice(0,noMax);if(!box)return;
 if(!box.innerHTML)box.innerHTML='<p class="mut">Chargement…</p>';
 if(key())await Promise.allSettled(l.filter(id=>!S.items[id]).map(async id=>{const [,type,tid]=/^(movie|tv)(\d+)$/.exec(id);norm(await tmdb(`/${type}/${tid}`),type)}));
 if(box.isConnected)box.innerHTML=l.map(id=>{const it=S.items[id];return `<div class="norow"><span>${it?`${esc(it.title)} <span class="small mut">${meta(it)}</span>`:'Titre indisponible pour le moment'}</span><button class="btn" data-a="allow" data-id="${id}">Annuler</button></div>`}).join('')+(ids.length>noMax?'<div class="stack"><button class="btn flat" data-a="moreno">Voir plus</button></div>':'');
}

/* ---------- listes personnelles ---------- */
const has=(a,it)=>a.some(x=>x.id===it.id);
const FIELDS=['id','tid','type','title','date','year','note','genres','poster','back','overview'];
const slim=it=>Object.fromEntries(FIELDS.filter(k=>it[k]!==undefined).map(k=>[k,it[k]]));
const save=name=>store.set(name,S[name].map(slim));
let dirty=false;
function toggle(name,it){const i=S[name].findIndex(x=>x.id===it.id);i<0?S[name].unshift(it):S[name].splice(i,1);save(name);dirty=true;$$(`[data-a="${name}"][data-id="${it.id}"]`).forEach(b=>{b.innerHTML=LABEL[name](it);b.classList.toggle('on',has(S[name],it));b.setAttribute('aria-pressed',has(S[name],it))})}
function visit(it){S.hist=[it,...S.hist.filter(x=>x.id!==it.id)].slice(0,HIST_MAX);save('hist');dirty=true}

/* ---------- fiche et dialogues ---------- */
let view=0;
function modal(html,main='',cls=''){view++;dlg.className=cls;dlg.innerHTML=html+'<div class="stack closebar">'+main+'<button class="btn flat" data-a="close">Fermer</button></div>';if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
const FOCUS='autofocus tabindex="-1"';
function sheet(it){
 visit(it);
 modal(`<div class="cover">${inert(posterEl(it,it.back||it.poster))}</div><div class="sheet"><h3 ${FOCUS}>${esc(it.title)}</h3><p class="small mut" id="meta">${meta(it)}</p><p>${esc(it.overview||'Pas de résumé en français.')}</p><div id="offers">${offersEl(it)}</div><div class="acts"><div class="see" id="see">${seeEl(it)}</div>${it.tid?'<button class="btn" data-a="todet" aria-label="Bande-annonce et casting">Bande-annonce</button>':''}</div><div class="acts trio">${toggler('fav',it)}${toggler('seen',it)}<button class="btn" data-a="cast" data-id="${it.id}">${icon('cast')}Diffuser</button></div>${it.type==='tv'?`<div class="acts">${toggler('follow',it)}</div>`:''}<div id="det"></div></div>`,'','fiche');
 if(it.tid)key()?fillSheet(it):$('#det').innerHTML='<h3>Bande-annonce et casting</h3><p class="mut">Ajoute ta clé TMDB pour les afficher.</p><div class="stack"><button class="btn" data-a="info">Ajouter ma clé</button></div>';
}
const offersEl=it=>!it.offers?'':it.offers.length?[['sub','Avec abonnement'],['free','Gratuit'],['rent','Location ou achat']].map(([k,l])=>{const o=ranked(it).filter(x=>x.k===k);return o.length?`<p class="small mut">${l}</p><div class="chips">${o.map(x=>chip(x)).join('')}</div>`:''}).join(''):'<p class="small mut">Aucune offre en France pour le moment.</p>';
// Une seule requête pour la durée, les offres, les vidéos, le casting et les titres similaires.
async function details(it){
 const cr=it.type==='tv'?'aggregate_credits':'credits';
 const d=await tmdb(`/${it.type}/${it.tid}`,{append_to_response:cr+',videos,watch/providers,recommendations',include_video_language:'fr,en,null'});
 setOffers(it,d['watch/providers']);
 const score=v=>(v.iso_639_1==='fr'?4:0)+(v.type==='Trailer'?2:0)+(v.official?1:0);
 const v=(d.videos?.results||[]).filter(v=>v.site==='YouTube'&&['Trailer','Teaser'].includes(v.type)&&/^[\w-]{5,20}$/.test(v.key)).sort((a,b)=>score(b)-score(a))[0];
 const near=(d.recommendations?.results||[]).filter(x=>['movie','tv'].includes(x.media_type||it.type)).map(x=>norm(x,x.media_type||it.type));
 return{near,min:d.runtime||d.episode_run_time?.[0]||d.last_episode_to_air?.runtime||0,video:v&&{key:v.key,lang:v.iso_639_1==='fr'?'en français':'en version originale'},cast:(d[cr]?.cast||[]).slice(0,12).map(c=>({name:c.name,role:c.character||c.roles?.[0]?.character||'',photo:img(c.profile_path,185)}))};
}
const nearEl=a=>{const l=a.filter(i=>!has(S.seen,i)&&!S.no.includes(i.id)).slice(0,12);return l.length?`<div class="sim">${l.map(i=>`<div>${posterEl(i,small(i.poster))}<b>${esc(i.title)}</b><span>${meta(i)}</span></div>`).join('')}</div>`:'<p class="mut">Pas de titre similaire à proposer.</p>'};
async function fillSheet(it){
 const v=view,box=$('#det');box.innerHTML='<h3>Bande-annonce</h3><div class="trailer sk"></div><h3>Casting</h3><p class="mut">Chargement…</p>';
 try{
  const d=await details(it);if(v!==view||!dlg.open)return;
  $('#meta').innerHTML=meta(it,d.min);$('#offers').innerHTML=offersEl(it);$('#see').innerHTML=seeEl(it);$$(`[data-p="${it.id}"]`).forEach(b=>b.innerHTML=chips(it));
  box.innerHTML='<h3>Bande-annonce</h3>'+(d.video?`<button class="trailer" data-a="play" data-v="${d.video.key}" aria-label="Lire la bande-annonce de ${esc(it.title)}"><img src="https://i.ytimg.com/vi/${d.video.key}/hqdefault.jpg" alt=""><span>▶</span></button><p class="small mut">Vidéo ${d.video.lang} · <a href="https://www.youtube.com/watch?v=${d.video.key}" target="_blank" rel="noopener">Ouvrir dans YouTube</a></p>`:'<p class="mut">Pas de bande-annonce disponible.</p>')
   +'<h3>Casting</h3>'+(d.cast.length?`<div class="people">${d.cast.map(c=>`<div>${c.photo?`<img loading="lazy" src="${esc(c.photo)}" alt="">`:'<i></i>'}<b>${esc(c.name)}</b><span>${esc(c.role)}</span></div>`).join('')}</div>`:'<p class="mut">Casting non renseigné.</p>')+'<h3>Titres similaires</h3>'+nearEl(d.near);
 }catch(e){if(v===view&&dlg.open)box.innerHTML='<h3>Bande-annonce et casting</h3>'+errBox(e,'detail',it.id)}
}
const help=()=>modal(`<h3 ${FOCUS}>Diffuser sur la télé</h3><p>1. Ouvre le titre avec « Voir », puis lance-le dans l’application officielle de la plateforme.</p><p>2. Touche le bouton Cast (Chromecast) ou AirPlay de cette application.</p><p class="mut">Tubio est une application iPhone de diffusion vers Chromecast, disponible sur l’App Store.</p>`);
const info=()=>modal(`<h3 ${FOCUS}>Informations et installation</h3><p>Sur iPhone : Safari → Partager → « Sur l’écran d’accueil ».</p><p>Colle ta clé TMDB (gratuite, sur themoviedb.org → Paramètres → API). Elle reste sur cet appareil.</p><input class="text" id="key" type="password" value="${esc(key())}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Clé ou jeton TMDB" aria-label="Clé ou jeton TMDB"><p class="keymsg" id="keymsg" role="alert"></p><div class="stack"><button class="btn pri" data-a="savekey">Enregistrer</button></div><h3>Monflix</h3><p class="mut">Configure l'adresse du lecteur Monflix pour ouvrir le lecteur associé à chaque titre.</p><div class="stack"><button class="btn" data-a="monflixsetup">Configurer le lecteur Monflix</button></div><h3>Mes abonnements</h3><p class="mut">${S.subs.length?esc(S.subs.join(', ')):'Aucun abonnement choisi.'}</p><div class="stack"><button class="btn" data-a="subs">Choisir mes abonnements</button></div><h3>Mes sites</h3><p class="mut">${sites().length?esc(sites().map(x=>x.name).join(', ')):'Écris le nom d’un site : il aura son bouton dans chaque fiche.'}</p><div class="stack"><button class="btn" data-a="sites">${sites().length?'Gérer mes sites':'Ajouter un site'}</button></div><h3>Sauvegarde</h3><p class="mut">Favoris, historique, séries suivies, goûts et abonnements. Ta clé TMDB n’est jamais incluse.</p>${backup}`);
let draft=[];
const subBtns=a=>`<div class="genres ok">${a.map(n=>`<button class="${draft.includes(n)?'on':''}" aria-pressed="${draft.includes(n)}" data-a="sub" data-v="${n}">${n}</button>`).join('')}</div>`;
function subs(){draft=[...S.subs];modal(`<h3 ${FOCUS}>Mes abonnements</h3><p class="mut">Choisis tes services : ils serviront de filtre dans « Explorer » et « Pour toi ». Ton choix est mémorisé.</p>${subBtns(Object.keys(PLATFORMS).filter(n=>!FREE[n]))}<h3>Services gratuits</h3><p class="small mut">Sans abonnement. Certains demandent de créer un compte gratuit.</p>${subBtns(Object.keys(FREE))}`,'<button class="btn pri" data-a="savesubs">Enregistrer</button>')}
let monflixEditingId=null;
function monflixBox(it){
 const current=monflixConfig()?.url||'';
 const preview=it?.tid?monflixUrl(it):'';
 modal(`<h3 ${FOCUS}>Lecteur Monflix</h3><p>Colle l'adresse du lecteur. Elle doit contenir au moins une variable :</p><p><b>{id}</b> = identifiant TMDB, <b>{type}</b> = movie ou tv, <b>{titre}</b> = titre encodé.</p><label>URL du lecteur<input class="text" id="monflixurl" value="${esc(current)}" placeholder="https://…/{type}/{id}" autocapitalize="off" autocomplete="off"></label><p class="small mut">${preview?'Exemple : '+esc(preview):'Le lien du titre apparaîtra ici après configuration.'}</p><p class="small mut">Enregistré uniquement sur cet appareil.</p>`,'<button class="btn pri" data-a="savemonflix">Enregistrer</button>'`);
}
function saveMonflix(){
 const u=$('#monflixurl')?.value.trim()||'';
 let ok=false;try{const x=new URL(u);ok=x.protocol==='https:'&&!x.username&&!x.password&&/\\{(?:id|type|titre)\\}/.test(u)}catch{}
 if(!ok){const p=document.createElement('p');p.className='keymsg';p.textContent='URL HTTPS requise avec {id}, {type} ou {titre}.';$('#monflixurl')?.after(p);return}
 if(!store.set('monflix',{url:u}))return;
 const it=S.items[monflixEditingId];dlg.close();if(it)sheet(it);
}
function siteBox(msg=''){const l=sites(),full=l.length>=MAXSITES;
 modal(`<h3 ${FOCUS}>Mes sites</h3><p>Écris juste le nom du site. Il aura son bouton dans la fiche de chaque film et de chaque série.</p>${l.map((x,i)=>`<div class="norow"><span><b>${esc(x.name)}</b><br><span class="small mut">${x.url?'Recherche automatique':'Titre à coller'}</span></span>${x.url?`<a class="btn" href="${esc(siteUrl(x,{title:'Forrest Gump'}))}" target="_blank" rel="noopener" aria-label="Tester ${esc(x.name)}">Tester</a>`:`<button class="btn pri" data-a="setsite" data-v="${esc(x.host)}" aria-label="Régler ${esc(x.name)}">Régler</button>`}<button class="btn" data-a="delsite" data-v="${i}" aria-label="Retirer ${esc(x.name)}">Retirer</button></div>`).join('')}${full?`<p class="small mut">Tu as atteint ${MAXSITES} sites. Retires-en un pour en ajouter un autre.</p>`:'<label class="gap">Nom du site<input class="text" id="siteurl" inputmode="url" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="arte.tv"></label>'}<p class="keymsg" id="sitemsg" role="alert">${esc(msg)}</p><p class="small mut">L’application ne contrôle pas les sites : choisis des services légaux. Ta liste reste sur cet appareil, hors sauvegarde.</p>`,full?'':'<button class="btn pri" data-a="savesite">Ajouter ce site</button>')}
const sayS=m=>$('#sitemsg').textContent=m;
function saveSite(){const x=readSite($('#siteurl').value);
 if(!x)return sayS('Écris une adresse comme arte.tv, avec un point et sans espace.');
 const l=sites(),i=l.findIndex(o=>o.host===x.host);if(i>=0&&(!x.url||l[i].url===x.url))return sayS(`${x.name} est déjà dans ta liste.`);
 if(i>=0)l[i]=x;else l.push(x);
 if(!store.set('sites',l))return sayS('Enregistrement impossible sur cet appareil.');x.url?siteBox(`✓ ${x.name} est ajouté.`):setSite(x.host)}
// Réglage guidé : l'adresse d'une recherche de « Titanic » sur le site donne la recherche de tous les titres.
function setSite(host){const x=sites().find(o=>o.host===host);if(!x)return siteBox();
 modal(`<h3 ${FOCUS}>Régler ${esc(x.name)}</h3><p>À faire une seule fois, pour que le bouton cherche tout seul le bon titre.</p><p><b>1.</b> Ouvre le site et cherche <b>Titanic</b> dans sa barre de recherche.</p><a class="btn" href="${esc(siteHome(x))}" target="_blank" rel="noopener">Ouvrir ${esc(x.name)}</a><p><b>2.</b> Quand les résultats s’affichent, touche Partager, puis « Copier ».</p><p><b>3.</b> Reviens ici et colle l’adresse.</p><label>Adresse des résultats<input class="text" id="linkurl" data-v="${esc(host)}" inputmode="url" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="https://…titanic"></label><p class="keymsg" id="sitemsg" role="alert"></p><div class="stack"><button class="btn" data-a="pastelink">Coller l’adresse copiée</button><button class="btn" data-a="sites">Plus tard</button></div>`,'<button class="btn pri" data-a="savelink">Enregistrer</button>')}
function saveLink(){const f=$('#linkurl'),host=f.dataset.v,x=f.value.trim()&&readSite(f.value),l=sites(),i=l.findIndex(o=>o.host===host);if(i<0)return siteBox();
 if(!x)return sayS('Colle d’abord l’adresse de la page de résultats.');
 const base=h=>h.split('.').slice(-2).join('.');if(base(x.host)!==base(host))return sayS(`Cette adresse n’est pas celle de ${l[i].name}.`);
 if(!x.url)return sayS('Le mot « Titanic » n’est pas dans cette adresse. Si c’est bien la page de résultats, ce site ne permet pas la recherche automatique : touche « Plus tard ». Son bouton ouvrira le site et copiera le titre.');
 l[i]={...l[i],url:x.url};if(!store.set('sites',l))return sayS('Enregistrement impossible sur cet appareil.');siteBox(`✓ ${l[i].name} est réglé. Touche « Tester » pour vérifier.`)}
async function pasteLink(){try{$('#linkurl').value=await navigator.clipboard.readText()}catch{return sayS('Collage refusé par l’iPhone : appuie longuement dans le champ, puis « Coller ».')}saveLink()}
const mineByDefault=()=>{S.platform=S.plat=S.subs.length?'mine':''};
async function saveKey(btn){
 const k=$('#key').value.trim().replace(/^bearer\s+/i,''),msg=$('#keymsg'),v=view;
 if(k===key())return dlg.close();
 if(k){
  if(!/^[0-9a-f]{32}$/i.test(k)&&!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(k)){msg.textContent='Ce n’est pas une clé TMDB : elle compte 32 caractères (clé d’API) ou commence par « eyJ » (jeton de lecture).';return}
  btn.disabled=true;msg.textContent='';btn.textContent='Vérification…';
  try{await request('https://api.themoviedb.org/3/configuration',k)}
  catch(e){if(v===view){msg.textContent=e.code===401?'Clé refusée par TMDB. Vérifie que tu l’as copiée en entier.':e.message;btn.disabled=false;btn.textContent='Réessayer'}return}
  if(v!==view||!dlg.open)return;
 }
 store.set('key',k);store.set('home',null);mem.clear();
 // Les goûts ne sont redemandés que s'ils venaient de la démonstration.
 if(S.profile&&k&&S.profile.picks.every(x=>!x.tid)){S.profile=null;store.set('profile',null)}
 undo.length=0;S.reco=null;S.redo=false;S.picks=[];S.step=1;dlg.close();render();
}

/* ---------- export et import ---------- */
async function exportData(){
 const data={app:'ou-regarder',version:1,date:new Date().toISOString()};
 LISTS.forEach(n=>data[n]=S[n].map(slim));
 Object.assign(data,{no:S.no,subs:S.subs,profile:S.profile&&{...S.profile,picks:S.profile.picks.map(slim)}});
 const file=new File([JSON.stringify(data,null,1)],`ou-regarder-${data.date.slice(0,10)}.json`,{type:'application/json'});
 // Sur iPhone, la feuille de partage permet « Enregistrer dans Fichiers ».
 if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[file]})){
  try{return await navigator.share({files:[file]})}catch(e){if(e.name==='AbortError')return}
 }
 const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=file.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
const okId=s=>typeof s==='string'&&/^((movie|tv)\d+|demo\d+)$/.test(s), okImg=s=>typeof s==='string'&&/^https:\/\/image\.tmdb\.org\/t\/p\/w\d+\/[\w.-]+$/.test(s)?s:'';
// Un fichier importé n'est jamais cru sur parole : chaque champ est vérifié et reconstruit.
function clean(x){
 if(!x||!okId(x.id)||typeof x.title!=='string')return null;
 const m=/^(movie|tv)(\d+)$/.exec(x.id),demo=!m&&DEMO.find(d=>d.id===x.id);if(!m)return demo||null;
 return{id:x.id,tid:+m[2],type:m[1],title:x.title.slice(0,300),date:/^\d{4}-\d\d-\d\d$/.test(x.date)?x.date:'',year:/^\d{4}$/.test(x.year)?String(x.year):'',note:+x.note||0,genres:Array.isArray(x.genres)?x.genres.filter(Number.isInteger):[],poster:okImg(x.poster),back:okImg(x.back),overview:typeof x.overview==='string'?x.overview.slice(0,5000):''};
}
async function importData(file){
 try{
  if(file.size>1e7)throw 0;
  const d=JSON.parse(await file.text());if(d?.app!=='ou-regarder'||!LISTS.every(n=>Array.isArray(d[n])))throw 0;
  const n={};let ok=true;
  LISTS.forEach(l=>{n[l]=0;d[l].forEach(x=>{const it=clean(x);if(it&&!has(S[l],it)&&(l!=='hist'||S.hist.length<HIST_MAX)){S[l].push(keep(it));n[l]++}});ok=save(l)&&ok});
  if(Array.isArray(d.no))S.no=[...new Set([...S.no,...d.no.filter(okId)])];
  if(Array.isArray(d.subs)&&!S.subs.length){S.subs=cleanSubs(d.subs);mineByDefault()}
  if(!S.profile&&d.profile&&Array.isArray(d.profile.picks)){const picks=d.profile.picks.map(clean).filter(Boolean);
   if(picks.length)S.profile={picks,avoid:Object.keys(GENRES).filter(g=>d.profile.avoid?.includes?.(g)),who:['Seul','En couple','En famille'].includes(d.profile.who)?d.profile.who:'Seul'}}
  ok=store.set('no',S.no)&&store.set('subs',S.subs)&&store.set('profile',S.profile)&&ok;
  refresh();
  modal(`<h3 ${FOCUS}>Import terminé</h3><p>Ajoutés : ${n.fav} en favoris, ${n.hist} dans l’historique, ${n.seen} en « déjà vus », ${n.follow} en séries suivies.</p><p class="mut">Rien n’a été supprimé : les titres déjà présents ont été gardés.</p>${ok?'':'<p class="keymsg">La mémoire de l’appareil est pleine : une partie des données ne sera pas conservée.</p>'}`);
 }catch{modal(`<h3 ${FOCUS}>Import impossible</h3><p>Ce fichier n’est pas une sauvegarde « Où regarder ? » valide. Rien n’a été modifié.</p><div class="stack"><button class="btn" data-a="import">Choisir un autre fichier</button></div>`)}
}

/* ---------- événements ---------- */
document.addEventListener('click',e=>{
 if(e.target===dlg)return dlg.close();
 const el=e.target.closest('[data-a]');if(!el)return;const {a,v,id}=el.dataset,it=S.items[id];
 const A={
  tab(){S.tab=v;S.q='';if(S.redo){S.redo=false;S.reco=null}render();scrollTo(0,0)},type(){S.type=v;render()},focus(){if(!$('#q')){S.tab='explore';render()}$('#q').focus()},
  open(){if(Date.now()-swiped>350)sheet(it)},
  // Un seul service possible : on l'ouvre. Plusieurs, ou offres pas encore connues : la fiche permet de choisir.
  watch(){if(!it.tid||!key())return info();if(!it.offers)return sheet(it);const l=included(it);if(l.length>1&&l.some(n=>SEARCH[n]))return sheet(it);if(l.length===1&&SEARCH[l[0]]){visit(it);window.open(direct(it,l[0]),'_blank','noopener')}else A.tmdb()},
  tmdb(){if(!it.tid||!key())return info();visit(it);if(it.offers&&!it.offers.length)modal('<p>Aucune offre française trouvée pour ce titre.</p>');else window.open(tmdbPage(it),'_blank','noopener')},
  go(){visit(it);if(el.dataset.copy)navigator.clipboard?.writeText(it.title).catch(()=>{})},
  monflix(){visit(it);const u=monflixUrl(it);if(u)window.open(u,'_blank','noopener');else{monflixEditingId=it?.id||null;monflixBox(it)}},
  monflixsetup(){monflixEditingId=it?.id||null;monflixBox(it)},
  savemonflix(){saveMonflix()},
  cast:help,help,info,close(){dlg.close()},
  seen(){toggle('seen',it);if(S.tab==='history'&&!dlg.open)refresh();if(S.tab==='foryou'&&S.reco?.id===it.id&&has(S.seen,it))recommend()},
  fav(){toggle('fav',it)},follow(){toggle('follow',it)},
  more(){S.page++;load()},retry(){load()},restart,reloadpicks(){loadPicks()},detail(){fillSheet(it)},
  todet(){$('#det').scrollIntoView({behavior:'smooth'})},
  play(){el.outerHTML=`<div class="trailer"><iframe src="https://www.youtube-nocookie.com/embed/${v}?autoplay=1&playsinline=1&rel=0&hl=fr" title="Bande-annonce" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`},
  pick(){const i=S.picks.indexOf(id);if(i>=0)S.picks.splice(i,1);else if(S.picks.length<5)S.picks.push(id);el.classList.toggle('on',S.picks.includes(id));$('#count').textContent=S.picks.length+' / 5 coups de cœur';$('#next').disabled=S.picks.length<5},
  avoid(){const i=S.avoid.indexOf(v);i<0?S.avoid.push(v):S.avoid.splice(i,1);el.classList.toggle('on')},
  who(){S.who=v;refresh()},next(){S.step++;render();scrollTo(0,0)},back(){S.step--;render();scrollTo(0,0)},
  finish(){S.profile={picks:S.picks.map(i=>slim(S.items[i])),avoid:S.avoid,who:S.who};store.set('profile',S.profile);S.redo=false;S.reco=null;render();scrollTo(0,0)},
  redo(){S.redo=true;S.step=1;S.picks=[];S.avoid=[...S.profile.avoid];S.who=S.profile.who;render();scrollTo(0,0)},
  cancel(){S.redo=false;render();scrollTo(0,0)},
  like(){vote(true)},dislike(){vote(false)},surprise(){recommend()},
  undo(){const u=undo.at(-1);if(!u)return;allow(u.id);token++;S.reco=u;showReco();$('#undo').innerHTML=undoEl()},allow(){allow(id);refresh()},moreno(){noMax+=30;loadNo()},
  subs,sub(){const i=draft.indexOf(v);i<0?draft.push(v):draft.splice(i,1);el.classList.toggle('on',i<0);el.setAttribute('aria-pressed',i<0)},
  savesubs(){S.subs=cleanSubs(draft);store.set('subs',S.subs);mineByDefault();S.reco=null;dlg.close();render()},
  sites(){siteBox()},savesite(){saveSite()},setsite(){setSite(el.dataset.v)},savelink(){saveLink()},pastelink(){pasteLink()},delsite(){const l=sites(),[x]=l.splice(+el.dataset.v,1);store.set('sites',l);siteBox(x?`${x.name} est retiré.`:'')},
  savekey(){saveKey(el)},export(){exportData()},import(){$('#file').click()}
 };A[a]?.();
});
// Fermeture (bouton, clic à côté ou touche Échap) : la vidéo s'arrête et la page garde sa position.
dlg.addEventListener('close',()=>{if(dlg.open)return;view++;dlg.innerHTML='';if(dirty&&['favs','history'].includes(S.tab))refresh();dirty=false});
document.addEventListener('toggle',e=>{if(e.target.id!=='nobox')return;noOpen=e.target.open;if(noOpen)loadNo()},true);
$('#file').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';if(f)importData(f)});
document.addEventListener('change',e=>{const c=e.target.dataset.c;if(!c)return;S[c]=e.target.value;if(['mood','time','plat'].includes(c))recommend();else if(S.tab==='explore'){$('summary').textContent=sumf();restart()}else refresh()});
document.addEventListener('input',e=>{if(e.target.id!=='q')return;S.q=e.target.value;clearTimeout(typing);typing=setTimeout(()=>{if(!$('#q'))return;if(S.tab==='explore')restart();else{const p=$('#q').selectionStart;render();$('#q').focus();try{$('#q').setSelectionRange(p,p)}catch{}}},350)});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='q')e.target.blur();if(e.key==='Enter'&&e.target.id==='key')$('[data-a="savekey"]').click();if(e.key==='Enter'&&e.target.id==='siteurl')$('[data-a="savesite"]').click();if(e.key==='Enter'&&e.target.id==='linkurl')$('[data-a="savelink"]').click()});
// Image introuvable : on affiche le titre à la place d'une icône cassée.
document.addEventListener('error',e=>{const i=e.target;if(i.tagName!=='IMG')return;if(i.classList.contains('poster')){const d=document.createElement('div');d.className='poster';Object.assign(d.dataset,i.dataset);d.textContent=i.alt;i.replaceWith(d)}else if(i.closest('.people'))i.replaceWith(document.createElement('i'));else i.remove()},true);

[...DEMO,...LISTS.flatMap(n=>S[n])].forEach(keep);S.subs=cleanSubs(S.subs);mineByDefault();
render();
if('serviceWorker'in navigator&&isSecureContext)navigator.serviceWorker.register('sw.js').catch(()=>{});
