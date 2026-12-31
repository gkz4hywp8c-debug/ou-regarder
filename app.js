'use strict';
const $=s=>document.querySelector(s), app=$('#app'), dlg=$('#dlg');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(k,d){try{return JSON.parse(localStorage.getItem('or_'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('or_'+k,JSON.stringify(v))}catch{}}};
const S={tab:'explore',type:'all',sort:'top',q:'',genre:'',platform:'',page:1,fav:store.get('fav',[]),seen:store.get('seen',[]),hist:store.get('hist',[]),follow:store.get('follow',[]),no:store.get('no',[]),profile:store.get('profile',null),
 step:1,picks:[],avoid:[],who:'Seul',mood:'Chill',time:'',plat:'',reco:null,items:{}};
const key=()=>store.get('key','');
const ICON={search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',home:'<path d="M3 11 12 3l9 8v10h-6v-6H9v6H3z"/>',heart:'<path d="M12 20S3 15 3 8.500A4.500 4.500 0 0 1 12 6a4.500 4.500 0 0 1 9 2.500C21 15 12 20 12 20Z"/>',mark:'<path d="M6 3h12v18l-6-4-6 4z"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',sort:'<path d="M4 6h16M4 12h11M4 18h6"/>'};
const icon=n=>`<svg viewBox="0 0 24 24">${ICON[n]}</svg>`;
const GENRES={Action:[28,10759],Aventure:[12,10759],Animation:[16,16],'Comédie':[35,35],Crime:[80,80],Documentaire:[99,99],Drame:[18,18],Famille:[10751,10751],Fantastique:[14,10765],Horreur:[27,null],'Mystère':[9648,9648],Romance:[10749,null],'Science-fiction':[878,10765],Thriller:[53,null],Guerre:[10752,10768]};
const PLATFORMS={Netflix:8,'Prime Video':119,'Disney+':337,'Canal+':381,'Apple TV+':350,'Paramount+':531,Max:1899};
const MOODS={Chill:['Comédie','Famille','Animation'],'Rire':['Comédie'],Frissons:['Thriller','Horreur','Mystère'],'Émotion':['Drame','Romance'],Aventure:['Action','Aventure','Science-fiction']};
const DEMO=[['Le Voyage de Chihiro',2001,8.5,'movie'],['Michael',2026,8.5,'movie'],['Forrest Gump',1994,8.5,'movie'],['Inception',2010,8.4,'movie'],['Avengers : Infinity War',2018,8.2,'movie'],['Avengers : Endgame',2019,8.2,'movie'],['WALL·E',2008,8.1,'movie'],['Dune : Deuxième partie',2024,8.1,'movie'],['Thor : Ragnarok',2017,7.6,'movie'],['Doraemon',2005,7.5,'tv'],['Harry Potter',2001,7.9,'movie'],['Eşref Tek',2025,7.0,'tv']]
 .map((d,i)=>({id:'demo'+i,title:d[0],year:d[1],note:d[2],type:d[3],genres:[],poster:'',back:'',overview:'Mode démonstration : ajoutez votre clé TMDB dans « Informations et installation ».'}));

/* ---------- TMDB ---------- */
async function tmdb(path,params={}){
 const k=key(), u=new URL('https://api.themoviedb.org/3'+path), o={};
 Object.entries({language:'fr-FR',...params}).forEach(([a,b])=>b!==''&&b!=null&&u.searchParams.set(a,b));
 if(k.length>40)o.headers={Authorization:'Bearer '+k};else u.searchParams.set('api_key',k);
 const r=await fetch(u,o); if(!r.ok)throw Error(r.status===401?'Clé TMDB refusée.':'TMDB indisponible ('+r.status+').'); return r.json();
}
const img=(p,w)=>p?'https://image.tmdb.org/t/p/w'+w+p:'';
function norm(x,type){type=type||x.media_type;const it={id:type+x.id,tid:x.id,type,title:x.title||x.name,year:(x.release_date||x.first_air_date||'').slice(0,4),note:Math.round((x.vote_average||0)*10)/10,genres:x.genre_ids||(x.genres||[]).map(g=>g.id),poster:img(x.poster_path,342),back:img(x.backdrop_path,780),overview:x.overview||''};return S.items[it.id]=Object.assign(S.items[it.id]||{},it)}
async function providers(it){
 if(!it.tid||it.prov)return it;
 const d=await tmdb(`/${it.type}/${it.tid}/watch/providers`).catch(()=>null); if(!d)return it;
 const fr=d.results?.FR||{};it.link=fr.link||'';
 it.prov=[...new Set([...(fr.flatrate||[]),...(fr.free||[]),...(fr.ads||[]),...(fr.rent||[]),...(fr.buy||[])].map(p=>p.provider_name))].slice(0,3);return it;
}
async function discover(type,{page=1,sort=S.sort,genre=S.genre,platform=S.platform,extra={}}={}){
 const date=type==='movie'?'primary_release_date':'first_air_date';
 const by={top:'vote_average.desc',pop:'popularity.desc',new:date+'.desc'}[sort];
 const g=genre?GENRES[genre][type==='movie'?0:1]:''; if(genre&&!g)return[];
 const d=await tmdb('/discover/'+type,{page,sort_by:by,watch_region:'FR',with_watch_monetization_types:'flatrate|free|ads|rent|buy',with_watch_providers:platform,with_genres:g,'vote_count.gte':sort==='top'?(type==='movie'?2000:500):50,[date+'.lte']:new Date().toISOString().slice(0,10),...extra});
 return d.results.map(x=>norm(x,type));
}
async function list(){
 if(!key())return DEMO.filter(i=>(S.type==='all'||i.type===S.type)&&i.title.toLowerCase().includes(S.q.toLowerCase()));
 let r;
 if(S.q){const d=await tmdb('/search/multi',{query:S.q,page:S.page});r=d.results.filter(x=>x.media_type!=='person'&&(S.type==='all'||x.media_type===S.type)).map(x=>norm(x))}
 else{const t=S.type==='all'?['movie','tv']:[S.type];r=(await Promise.all(t.map(x=>discover(x,{page:S.page})))).flat();
  if(S.sort==='top')r.sort((a,b)=>b.note-a.note);if(S.sort==='new')r.sort((a,b)=>String(b.year).localeCompare(a.year))}
 await Promise.all(r.map(providers));return r;
}

/* ---------- composants ---------- */
const keep=it=>{S.items[it.id]=it;return it};
const posterEl=(it,src=it.poster)=>src?`<img class="poster" loading="lazy" src="${esc(src)}" alt="${esc(it.title)}" data-a="open" data-id="${it.id}">`:`<div class="poster" data-a="open" data-id="${it.id}">${esc(it.title)}</div>`;
const meta=it=>`${esc(it.year)} · ${it.type==='movie'?'Film':'Série'} · ★ ${it.note}`;
const actions=it=>`<button class="btn pri" data-a="watch" data-id="${it.id}">Voir</button><button class="btn" data-a="cast" data-id="${it.id}">Diffuser</button><button class="btn flat" data-a="seen" data-id="${it.id}">${S.seen.some(x=>x.id===it.id)?'✓ Vu':'Déjà vu'}</button>`;
const card=it=>{keep(it);return `<article class="card">${posterEl(it)}<b>${esc(it.title)}</b><span class="small mut">${meta(it)}</span><div class="chips">${(it.prov||[]).map(p=>`<span>${esc(p)}</span>`).join('')}</div>${actions(it)}</article>`};
const grid=a=>`<div class="grid">${a.map(card).join('')}</div>`;
const skel=(n,c='')=>Array(n).fill(`<div class="card ${c}"><div class="poster sk"></div><div class="sk line"></div><div class="sk line s"></div></div>`).join('');
const foot=()=>`<footer><p><button data-a="help" style="color:inherit;margin:0">Chromecast · Installer Tubio / Aide</button></p><p style="margin-top:28px">Pensé pour vos soirées, en France.</p><p>Données TMDB · Disponibilités <a href="https://www.justwatch.com/fr" target="_blank" rel="noopener">JustWatch</a> via TMDB</p><button data-a="info">Informations et installation</button></footer>`;
const head=()=>`<header><div class="logo">▶</div><h1>Où regarder ?</h1><button class="round" data-a="focus" aria-label="Rechercher">${icon('search')}</button></header>`;
const controls=()=>`<div class="field">${icon('search')}<input id="q" type="search" placeholder="Un film, une série…" value="${esc(S.q)}" enterkeyhint="search"></div>
<div class="seg">${[['all','Tout'],['movie','Films'],['tv','Séries']].map(([v,l])=>`<button class="${S.type===v?'on':''}" data-a="type" data-v="${v}">${l}</button>`).join('')}</div>
<div class="field">${icon('sort')}<select data-c="sort">${opts({top:'Mieux notés',pop:'Populaires',new:'Nouveautés'},S.sort)}</select><span>⌄</span></div>`;
const opts=(o,cur)=>Object.entries(o).map(([v,l])=>`<option value="${esc(v)}" ${String(cur)===v?'selected':''}>${esc(l)}</option>`).join('');
const inv=(o,all)=>({'':all,...Object.fromEntries(Object.entries(o).map(([n,id])=>[id,n]))});

/* ---------- écrans ---------- */
let token=0;
function render(){
 token++;document.body.classList.toggle('dark',S.tab!=='explore');
 nav();({explore,foryou,favs,history})[S.tab]();
}
function nav(){$('nav').innerHTML=[['explore','home','Explorer'],['foryou','heart','Pour toi'],['favs','mark','Favoris'],['history','clock','Historique']].map(([t,i,l])=>`<button class="${S.tab===t?'on':''}" data-a="tab" data-v="${t}">${icon(i)}${l}</button>`).join('')}
function explore(){
 app.innerHTML=head()+controls()+`<details><summary>Filtres</summary><div class="row"><label>Genre<select data-c="genre">${opts({'':'Tous',...Object.fromEntries(Object.keys(GENRES).map(g=>[g,g]))},S.genre)}</select></label><label>Plateforme<select data-c="platform">${opts(inv(PLATFORMS,'Toutes'),S.platform)}</select></label></div></details><div id="res"></div>`+foot();
 S.page=1;S.res=[];load();
}
async function load(){
 const t=++token, box=$('#res'); if(!box)return;
 if(!S.res.length)box.innerHTML=skel(1,'hero')+'<h2>À regarder ce soir</h2><div class="grid">'+skel(3)+'</div>';
 try{
  const r=await list(); if(t!==token)return;
  S.res=[...S.res,...r.filter(i=>!S.res.some(x=>x.id===i.id))];
  if(!S.res.length){box.innerHTML='<p class="mut">Aucun titre trouvé.</p>';return}
  const [h,...rest]=S.res;keep(h);
  box.innerHTML=(S.q?`<h2>Résultats</h2>${grid(S.res)}`:`<article class="card hero">${posterEl(h,h.back||h.poster)}<b>${esc(h.title)}</b><span class="small mut">${meta(h)}</span>${actions(h)}</article><h2>À regarder ce soir</h2>${grid(rest)}`)+(key()?'<div class="stack"><button class="btn" data-a="more">Voir plus</button></div>':'');
 }catch(e){if(t===token)box.innerHTML=`<p>${esc(e.message)}</p><div class="stack"><button class="btn" data-a="retry">Réessayer</button></div>`}
}
function favs(){app.innerHTML=head()+controls()+'<h2 style="margin-top:6px">Vos favoris</h2>'+fill(S.fav,'Ajoutez vos coups de cœur depuis leur fiche.')+foot()}
const fill=(a,empty)=>{const r=a.filter(i=>(S.type==='all'||i.type===S.type)&&i.title.toLowerCase().includes(S.q.toLowerCase()));if(S.sort==='top')r.sort((x,y)=>y.note-x.note);if(S.sort==='new')r.sort((x,y)=>String(y.year).localeCompare(x.year));return r.length?grid(r):`<p class="mut">${empty}</p>`};
function history(){
 app.innerHTML=head()+controls()+`<h2 style="margin-top:6px">Votre suivi</h2><h3>Séries en cours</h3>${S.follow.length?grid(S.follow):'<p class="mut">Ouvrez une fiche de série puis « Suivre les épisodes » pour commencer.</p>'}<h3>Déjà vus</h3><p class="mut">Ces titres sont écartés de vos conseils. Vous pouvez changer d’avis ici.</p>${S.seen.length?grid(S.seen):'<p class="mut" style="margin-top:10px">Aucun titre marqué comme déjà vu.</p>'}<div class="top"><h2>Vos dernières visites</h2><span>${S.hist.length} titre${S.hist.length>1?'s':''}</span></div>${fill(S.hist,'Les fiches que vous ouvrez apparaîtront ici.')}`+foot();
}
const stepHead=sub=>head()+`<p class="kicker">Votre prochaine belle découverte</p><p class="big">Pour vous<i>.</i></p><p class="mut">${sub}</p>`;
async function foryou(){
 if(S.profile&&!S.redo)return suggest();
 const bars=`<div class="steps">${[1,2,3].map(n=>`<i class="${n<=S.step?'on':''}"></i>`).join('')}</div><p class="kicker">Étape ${S.step} / 3 · environ 30 secondes</p>`;
 let b='';
 if(S.step===1){
  b=`<h2>Choisissez 5 titres que vous adorez.</h2><p class="mut">Films et séries mélangés. Touchez vos favoris.</p><p class="green" id="count">${S.picks.length} / 5 coups de cœur</p><div class="picks" id="picks"><p class="mut">Chargement des affiches TMDB…</p></div><div class="sticky"><button class="btn pri" id="next" data-a="next" ${S.picks.length<5?'disabled':''}>Continuer</button></div>`;
 }else if(S.step===2)b=`<h2>Quels genres vous font fuir ?</h2><p class="mut">Ils seront exclus de vos recommandations. Vous pouvez n’en cocher aucun.</p><div class="genres">${Object.keys(GENRES).map(g=>`<button class="${S.avoid.includes(g)?'on':''}" data-a="avoid" data-v="${g}">${g}</button>`).join('')}</div><div class="sticky"><button class="btn" data-a="back">Retour</button><button class="btn pri" data-a="next">Continuer</button></div>`;
 else b=`<h2>Ce soir, vous regardez plutôt…</h2><p class="mut">Ce choix aidera à personnaliser vos suggestions.</p><div class="who">${[['Seul','☾'],['En couple','♡'],['En famille','⌂']].map(([w,i])=>`<button class="btn ${S.who===w?'on':''}" data-a="who" data-v="${w}">${i}&ensp;${w}</button>`).join('')}</div><p class="small mut">En famille : priorité aux genres famille et animation.</p><div class="sticky"><button class="btn" data-a="back">Retour</button><button class="btn pri" data-a="finish">Trouver mon prochain titre</button></div>`;
 app.innerHTML=stepHead('Quelques coups de cœur. Des choix qui vous ressemblent.')+bars+b;
 if(S.step===1){
  const t=token;let r=DEMO;
  if(key())try{const [a,b2]=await Promise.all([tmdb('/trending/movie/week'),tmdb('/trending/tv/week')]);r=a.results.slice(0,12).flatMap((m,i)=>[norm(m,'movie'),b2.results[i]&&norm(b2.results[i],'tv')]).filter(Boolean)}catch(e){r=DEMO}
  if(t!==token)return;
  $('#picks').innerHTML=r.map(it=>{keep(it);return `<button class="pick ${S.picks.includes(it.id)?'on':''}" data-a="pick" data-id="${it.id}">${posterEl(it).replace(/data-a="open" data-id="[^"]*"/,'')}${esc(it.title)}</button>`}).join('');
 }
}
function suggest(){
 app.innerHTML=stepHead('Une envie, un titre. Votre soirée peut commencer.').replace('<p class="kicker">','<p style="text-align:right"><button class="small green" data-a="redo">Mes goûts</button></p><p class="kicker">')+
 `<div class="row" style="margin-top:18px"><label>Humeur<select data-c="mood">${opts(Object.fromEntries(Object.keys(MOODS).map(m=>[m,m])),S.mood)}</select></label><label>Temps dispo<select data-c="time">${opts({'':'Peu importe',60:'1 h max',100:'1 h 40 max',150:'2 h 30 max'},S.time)}</select></label><label>Plateforme<select data-c="plat">${opts(inv(PLATFORMS,'Toutes'),S.plat)}</select></label></div><p class="small mut">Pour les séries, la durée correspond à un épisode.</p><p class="green small" id="msg"></p><div id="reco"></div><div class="stack"><div class="row"><button class="btn no" data-a="dislike">✕ Pas intéressé</button><button class="btn" data-a="like">♥ J’aime</button></div><button class="btn pri" data-a="surprise">✦ Surprise-moi !</button></div><p class="small mut" style="margin-top:10px">Un choix pour vous, puis la fiche pour lancer le service officiel.</p>`;
 S.reco?showReco():recommend();
}
async function recommend(){
 const t=++token,p=S.profile,out=new Set([...S.seen.map(x=>x.id),...S.no,...p.picks.map(x=>x.id)]);
 $('#msg').textContent='Recherche TMDB et vérification des offres françaises…';$('#reco').innerHTML=skel(1,'hero');S.reco=null;
 try{
  let pool=DEMO.filter(i=>!out.has(i.id));
  if(key()){
   const liked=p.picks.filter(x=>x.tid),base=liked[Math.floor(Math.random()*liked.length)];
   const wanted=[...MOODS[S.mood],...(p.who==='En famille'?['Famille','Animation']:[])].filter(g=>!p.avoid.includes(g));
   const bad=i=>p.avoid.some(g=>i.genres.includes(GENRES[g][i.type==='movie'?0:1]));
   const page=1+Math.floor(Math.random()*3);
   const found=await Promise.all(['movie','tv'].map(type=>discover(type,{page,sort:'pop',genre:'',platform:S.plat,extra:{with_genres:wanted.map(g=>GENRES[g][type==='movie'?0:1]).filter(Boolean).join('|'),'with_runtime.lte':S.time}})));
   pool=found.flat().filter(i=>!out.has(i.id)&&!bad(i)).sort(()=>Math.random()-.5);
   let pick;for(const c of pool.slice(0,12)){await providers(c);if(c.prov?.length){pick=c;break}}
   pool=pick?[pick]:[];
   if(pick){const d=await tmdb(`/${pick.type}/${pick.tid}`);pick.min=d.runtime||d.episode_run_time?.[0];pick.base=base?.title}
  }
  if(t!==token)return;
  S.reco=pool[Math.floor(Math.random()*pool.length)]||null;showReco();
 }catch(e){if(t===token){$('#msg').textContent=e.message;$('#reco').innerHTML=''}}
}
function showReco(){
 const it=S.reco;if(!it){$('#msg').textContent='Aucun titre avec ces critères. Essayez une autre humeur.';$('#reco').innerHTML='';return}
 keep(it);$('#msg').textContent='Glissez à droite pour aimer, à gauche pour passer.';
 const why=[it.base?'Parce que vous aimez '+it.base:'',`pour une envie « ${S.mood} »`,it.min?it.min+' min':'',it.prov?.length?'sur '+it.prov.join(' ou '):''].filter(Boolean).join(' · ').replace(/^p/,'P');
 $('#reco').innerHTML=`<article class="card reco">${posterEl(it,it.back||it.poster)}${it.prov?.length?'<span class="badge">✓ OFFRE FR VÉRIFIÉE</span>':''}<span class="small mut">${meta(it)}</span><h2 style="margin:0">${esc(it.title)}</h2><div class="why"><b>Pourquoi ce choix pour vous ?</b>${esc(why)}.</div>${actions(it)}<div class="top small mut"><span>← Pas intéressé</span><span>J’aime →</span></div></article>`;
 const c=$('.reco');let x=null,d=0;
 c.onpointerdown=e=>{if(!e.target.closest('button'))x=e.clientX};
 c.onpointermove=e=>{if(x!==null){d=e.clientX-x;c.style.transform=`translateX(${d}px) rotate(${d/30}deg)`}};
 c.onpointerup=c.onpointercancel=()=>{if(x===null)return;x=null;c.style.transform='';if(Math.abs(d)>90)vote(d>0);d=0};
}
function vote(yes){const it=S.reco;if(!it)return;if(yes){if(!has(S.fav,it))S.fav.unshift(it),store.set('fav',S.fav)}else S.no.push(it.id),store.set('no',S.no);recommend()}

/* ---------- fiche et dialogues ---------- */
const has=(a,it)=>a.some(x=>x.id===it.id);
function toggle(name,it){const i=S[name].findIndex(x=>x.id===it.id);i<0?S[name].unshift(it):S[name].splice(i,1);store.set(name,S[name])}
function visit(it){S.hist=[it,...S.hist.filter(x=>x.id!==it.id)].slice(0,30);store.set('hist',S.hist)}
function modal(html){dlg.innerHTML=html+'<div class="stack"><button class="btn flat" data-a="close">Fermer</button></div>';if(!dlg.open)dlg.showModal()}
async function sheet(it){
 visit(it);await providers(it);
 modal(`${posterEl(it).replace(/data-a="open"/,'')}<h3>${esc(it.title)}</h3><p class="small mut">${meta(it)}</p><p>${esc(it.overview)}</p><div class="chips">${(it.prov||[]).map(p=>`<span>${esc(p)}</span>`).join('')}</div><div class="stack">${actions(it)}<button class="btn" data-a="fav" data-id="${it.id}">${has(S.fav,it)?'♥ Dans vos favoris':'♡ Ajouter aux favoris'}</button>${it.type==='tv'?`<button class="btn" data-a="follow" data-id="${it.id}">${has(S.follow,it)?'✓ Série suivie':'Suivre les épisodes'}</button>`:''}</div>`);
}
const help=()=>modal(`<h3>Diffuser sur la télé</h3><p>1. Ouvrez le titre avec « Voir », puis lancez-le dans l’application officielle de la plateforme.</p><p>2. Touchez le bouton Cast (Chromecast) ou AirPlay de cette application.</p><p class="mut">Tubio est une application iPhone de diffusion vers Chromecast, disponible sur l’App Store.</p>`);
const info=()=>modal(`<h3>Informations et installation</h3><p>Sur iPhone : Safari → Partager → « Sur l’écran d’accueil ».</p><p>Collez votre clé TMDB (gratuite, sur themoviedb.org → Paramètres → API). Elle reste sur cet appareil.</p><input class="text" id="key" value="${esc(key())}" autocomplete="off" autocapitalize="off" placeholder="Clé ou jeton TMDB"><div class="stack"><button class="btn pri" data-a="savekey">Enregistrer</button></div>`);

/* ---------- événements ---------- */
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-a]');if(!el)return;const {a,v,id}=el.dataset,it=S.items[id]||[...S.fav,...S.hist,...S.seen,...S.follow].find(x=>x.id===id);
 const A={
  tab(){S.tab=v;S.q='';render();scrollTo(0,0)},type(){S.type=v;render()},focus(){if(!$('#q')){S.tab='explore';render()}$('#q').focus()},
  open(){sheet(it)},watch(){visit(it);if(it.link)window.open(it.link,'_blank','noopener');else if(it.tid)modal('<p>Aucune offre française trouvée pour ce titre.</p>');else info()},
  cast:help,help,info,close(){dlg.close();if(S.tab!=='foryou')render()},
  seen(){toggle('seen',it);el.textContent=has(S.seen,it)?'✓ Vu':'Déjà vu';if(S.tab==='history'&&!dlg.open)render();if(S.tab==='foryou'&&has(S.seen,it))recommend()},
  fav(){toggle('fav',it);sheet(it)},follow(){toggle('follow',it);sheet(it)},
  more(){S.page++;load()},retry(){load()},
  pick(){const i=S.picks.indexOf(id);if(i>=0)S.picks.splice(i,1);else if(S.picks.length<5)S.picks.push(id);el.classList.toggle('on',S.picks.includes(id));$('#count').textContent=S.picks.length+' / 5 coups de cœur';$('#next').disabled=S.picks.length<5},
  avoid(){const i=S.avoid.indexOf(v);i<0?S.avoid.push(v):S.avoid.splice(i,1);el.classList.toggle('on')},
  who(){S.who=v;render()},next(){S.step++;render();scrollTo(0,0)},back(){S.step--;render();scrollTo(0,0)},
  finish(){S.profile={picks:S.picks.map(i=>S.items[i]),avoid:S.avoid,who:S.who};store.set('profile',S.profile);S.redo=false;S.reco=null;render();scrollTo(0,0)},
  redo(){S.redo=true;S.step=1;S.picks=[];S.avoid=[...S.profile.avoid];render()},
  like(){vote(true)},dislike(){vote(false)},surprise(){recommend()},
  savekey(){store.set('key',$('#key').value.trim());dlg.close();S.reco=null;S.profile=null;store.set('profile',null);S.picks=[];S.step=1;S.items={};render()}
 };A[a]?.();
});
document.addEventListener('change',e=>{const c=e.target.dataset.c;if(!c)return;S[c]=e.target.value;if(['mood','time','plat'].includes(c))recommend();else{const o=$('details')?.open;render();if(o)$('details').open=true}});
let wait;
document.addEventListener('input',e=>{if(e.target.id!=='q')return;S.q=e.target.value;clearTimeout(wait);wait=setTimeout(()=>{if(S.tab==='explore'){S.res=[];S.page=1;load()}else{const p=e.target.selectionStart;render();$('#q').focus();try{$('#q').setSelectionRange(p,p)}catch{}}},350)});
render();
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
