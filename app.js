import { CATALOG, RECITERS, tracksFor, trackById } from './reciters.js';
const $ = id => document.getElementById(id);
const audio = $('audio');
const CACHE = 'suhaim-audio-v1';
const STORAGE = 'suhaim-state-v1';

const pad = n => String(n).padStart(3,'0');
const fmt = s => {s=Math.max(0,Math.floor(Number(s)||0));return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`};
const mb = n => n>=1e9?`${(n/1e9).toLocaleString('fr-FR',{maximumFractionDigits:2})} Go`:`${(n/1e6).toLocaleString('fr-FR',{maximumFractionDigits:1})} Mo`;
const norm = s => String(s).normalize('NFD').replace(/\p{M}/gu,'').replace(/[‘’']/g,'').toLowerCase();
const urlFor = t => new URL(t.file,location.href).href;
const sourceFor = t => t.stream && !offline.has(t.id) ? t.stream : urlFor(t);
const icons={play:'<path d="m9 5 12 7-12 7z" fill="currentColor" stroke="none"/>',pause:'<path d="M9 5v14M15 5v14" stroke-width="4"/>',prev:'<path d="M5 5v14m14-14L8 12l11 7z" fill="currentColor"/>',next:'<path d="M19 5v14M5 5l11 7-11 7z" fill="currentColor"/>',heart:'<path d="M20.8 8.6c0 4-8.8 9.5-8.8 9.5S3.2 12.6 3.2 8.6A4.6 4.6 0 0 1 12 6.7a4.6 4.6 0 0 1 8.8 1.9Z"/>',heartOn:'<path d="M20.8 8.6c0 4-8.8 9.5-8.8 9.5S3.2 12.6 3.2 8.6A4.6 4.6 0 0 1 12 6.7a4.6 4.6 0 0 1 8.8 1.9Z" fill="currentColor"/>',download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',check:'<path d="m5 12 4 4L19 6"/>',search:'<circle cx="10.8" cy="10.8" r="6.4"/><path d="m16 16 4 4"/>',shuffle:'<path d="M3 6h3c5 0 7 12 12 12h3m-4-4 4 4-4 4M3 18h3c1.7 0 3-1.6 4.1-3.6m3.9-4.8C15 7.6 16.3 6 18 6h3m-4-4 4 4-4 4"/>',repeat:'<path d="m17 2 4 4-4 4M3 11V8a2 2 0 0 1 2-2h16M7 22l-4-4 4-4m14-1v3a2 2 0 0 1-2 2H3"/>',repeatOne:'<path d="m17 2 4 4-4 4M3 11V8a2 2 0 0 1 2-2h16M7 22l-4-4 4-4m14-1v3a2 2 0 0 1-2 2H3M11 10l1-1v6"/>'};
const svg=(name,size=21)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
let saved={};try{saved=JSON.parse(localStorage.getItem(STORAGE)||'{}')||{}}catch{}
let current=trackById(saved.id)||CATALOG[0];
let selectedReciter=Object.hasOwn(RECITERS,saved.reciter)?saved.reciter:current.reciter;
const libraryTracks=()=>tracksFor(selectedReciter);
const queueTracks=()=>tracksFor(current.reciter);
let offlineBytes=new Map();
let favorites=new Set(Array.isArray(saved.favorites)?saved.favorites.filter(id=>trackById(id)):[]);
let shuffle=saved.shuffle===true, repeat=['off','all','one'].includes(saved.repeat)?saved.repeat:'all';
let speed=[.75,1,1.25,1.5,2].includes(saved.speed)?saved.speed:1;
let resumeAt=Math.max(0,Number(saved.time)||0), filter='all', offline=new Set(), activeDownload=null, downloadJob=null, installPrompt=null, cacheReady=false, swReady=false, toastTimer, lastSave=0, seekDrag=false, loadVersion=0;
let history=[current.id], historyIndex=0, shuffleBag=[];
function persist(){try{localStorage.setItem(STORAGE,JSON.stringify({id:current.id,reciter:selectedReciter,time:Number.isFinite(audio.currentTime)&&audio.readyState>0?audio.currentTime:resumeAt,favorites:[...favorites],shuffle,repeat,speed}))}catch{}}
function toast(msg){$('toast').textContent=msg;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,4200)}
function isStandalone(){return matchMedia('(display-mode: standalone)').matches||navigator.standalone===true}
function showInstall(){if(isStandalone()){$('install').hidden=true;return}$('install').hidden=false}
function setNetwork(){const online=navigator.onLine;$('network').textContent=online?'En ligne':'Hors connexion';$('network').classList.toggle('offline',!online);renderStorage()}
function setButton(id,name,label,pressed){const el=$(id);el.innerHTML=svg(name);el.title=label;el.setAttribute('aria-label',label);if(pressed!==undefined){el.setAttribute('aria-pressed',String(pressed));el.classList.toggle('on',pressed)}}
function renderModes(){setButton('shuffle','shuffle',shuffle?'Aléatoire activé':'Aléatoire désactivé',shuffle);setButton('repeat',repeat==='one'?'repeatOne':'repeat',({off:'Répétition désactivée',all:'Répéter la liste',one:'Répéter la piste'})[repeat],repeat!=='off');setButton('current-fav',favorites.has(current.id)?'heartOn':'heart',favorites.has(current.id)?'Retirer des favoris':'Ajouter aux favoris',favorites.has(current.id));$('speed').value=String(speed);$('player-note').textContent=repeat==='one'?'Répétition de la piste en cours.':`${shuffle?'Lecture aléatoire.':'Lecture continue dans l’ordre des sourates.'} ${repeat==='all'?'Boucle activée.':''}`}
function renderPlayer(){const playing=!audio.paused&&!audio.ended;$('current-title').textContent=current.title;$('current-arabic').textContent=current.arabic;$('current-meaning').textContent=current.meaning;$('art-number').textContent=pad(current.number);$('play').innerHTML=svg(playing?'pause':'play',29);$('play').setAttribute('aria-label',playing?'Mettre en pause':'Lire');$('playing-status').textContent=playing?'En lecture':(audio.currentTime>0?'En pause':'Prêt à écouter');$('current-reciter').textContent=RECITERS[current.reciter].name;$('player').dataset.reciter=current.reciter;$('mini-player').dataset.reciter=current.reciter;$('mini-title').textContent=current.title;$('mini-reciter').textContent=RECITERS[current.reciter].name;$('mini-play').innerHTML=svg(playing?'pause':'play',24);$('mini-play').setAttribute('aria-label',playing?'Mettre en pause':'Lire');renderModes();updateTime()}
function updateTime(){const duration=Number.isFinite(audio.duration)&&audio.duration>0?audio.duration:(current.duration||0);const time=audio.readyState>0?audio.currentTime:resumeAt;$('seek').max=String(duration);if(!seekDrag)$('seek').value=String(Math.min(time||0,duration));$('elapsed').textContent=fmt(time);$('duration').textContent=duration?fmt(duration):'—';$('seek').disabled=!duration;$('mini-progress').style.width=(duration?Math.min(100,(time||0)/duration*100):0)+'%';if('mediaSession' in navigator&&Number.isFinite(duration)&&duration>0){try{navigator.mediaSession.setPositionState({duration,playbackRate:speed,position:Math.min(duration,Math.max(0,time||0))})}catch{}}}
function renderTracks(){const query=norm($('search').value.trim());const list=libraryTracks().filter(t=>(filter==='all'||(filter==='favorites'&&favorites.has(t.id))||(filter==='offline'&&offline.has(t.id)))&&(!query||norm(`${pad(t.number)} ${t.number} ${t.title} ${t.arabic} ${t.meaning}`).includes(query)));$('results-count').textContent=`${list.length} / ${libraryTracks().length}`;const target=$('tracks');target.replaceChildren();if(!list.length){const empty=document.createElement('p');empty.className='empty';empty.textContent='Aucune sourate dans cette sélection.';target.append(empty);return}for(const t of list){const row=document.createElement('div');row.className='track'+(t.id===current.id?' active':'');const playing=t.id===current.id&&!audio.paused&&!audio.ended;const downloaded=offline.has(t.id);const downloading=activeDownload===t.id;row.innerHTML=`<button class="track-main" data-action="play" data-id="${t.id}" aria-label="${playing?'Mettre en pause':'Lire'} ${t.title}"><span class="track-num">${playing?svg('pause',15):pad(t.number)}</span><span class="track-name"><strong>${t.title}</strong><small>${t.duration ? fmt(t.duration) : 'Audio'}${downloaded?' · Hors ligne':''}</small></span><span class="track-arabic arabic" dir="rtl" lang="ar">${t.arabic}</span></button><button class="track-action ${favorites.has(t.id)?'on':''}" data-action="favorite" data-id="${t.id}" aria-pressed="${favorites.has(t.id)}" aria-label="${favorites.has(t.id)?'Retirer des favoris':'Ajouter aux favoris'} : ${t.title}" title="Favori">${svg(favorites.has(t.id)?'heartOn':'heart',19)}</button><button class="track-action ${downloaded?'on':''}" data-action="download" data-id="${t.id}" ${downloadJob||(!downloaded&&(!navigator.onLine||!cacheReady||!swReady))?'disabled':''} aria-label="${downloaded?'Effacer le téléchargement':'Télécharger'} : ${t.title}" title="${downloaded?'Effacer le téléchargement':`Télécharger${t.bytes?' ('+mb(t.bytes)+')':''}`}">${downloading?'…':svg(downloaded?'check':'download',19)}</button>`;target.append(row)}}
function updateMedia(){if(!('mediaSession' in navigator))return;try{navigator.mediaSession.metadata=new MediaMetadata({title:current.title,artist:RECITERS[current.reciter].name,album:'Le Saint Coran',artwork:[{src:new URL('icons/icon-192.png',location.href).href,sizes:'192x192',type:'image/png'},{src:new URL('icons/icon-512.png',location.href).href,sizes:'512x512',type:'image/png'}]});navigator.mediaSession.playbackState=audio.paused?'paused':'playing'}catch{}}
function resetShuffle(){shuffleBag=queueTracks().filter(t=>t.id!==current.id).map(t=>t.id);for(let i=shuffleBag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[shuffleBag[i],shuffleBag[j]]=[shuffleBag[j],shuffleBag[i]]}history=[current.id];historyIndex=0}
function playable(t){return !!t&&(navigator.onLine||offline.has(t.id))}
function selectTrack(t,autoplay=true,record=true){if(!t)return;if(!playable(t)&&autoplay){toast('Cette piste n’est pas téléchargée. Connectez-vous pour l’écouter.');return}const differentReciter=t.reciter!==current.reciter;if(record&&!differentReciter&&t.id!==current.id){history=history.slice(0,historyIndex+1);history.push(t.id);historyIndex=history.length-1;shuffleBag=shuffleBag.filter(id=>id!==t.id)}loadVersion++;current=t;if(differentReciter)resetShuffle();resumeAt=0;audio.src=sourceFor(t);audio.playbackRate=speed;audio.load();renderPlayer();renderTracks();updateMedia();persist();if(autoplay)playAudio()}
async function playAudio(){if(!playable(current)){toast('Téléchargez cette piste pour l’écouter hors connexion.');return}const version=loadVersion;if(audio.paused&&audio.src!==sourceFor(current)){resumeAt=audio.currentTime||resumeAt;audio.src=sourceFor(current);audio.load()}if(audio.error){resumeAt=Math.max(resumeAt,audio.currentTime||0);audio.load()}try{await audio.play()}catch(err){if(version!==loadVersion||err.name==='AbortError')return;toast(err.name==='NotAllowedError'?'Touchez Lecture pour démarrer.':'Lecture impossible. Vérifiez le réseau ou le téléchargement.')}}
function toggle(){if(audio.paused||audio.ended)playAudio();else audio.pause()}
function jump(delta){if(Number.isFinite(audio.duration))audio.currentTime=Math.max(0,Math.min(audio.duration,audio.currentTime+delta))}
function advance(direction=1,automatic=false){if(automatic&&repeat==='one'){audio.currentTime=0;playAudio();return}if(direction<0&&audio.currentTime>3){audio.currentTime=0;return}if(shuffle){if(direction<0&&historyIndex>0){let idx=historyIndex-1;while(idx>=0&&!playable(trackById(history[idx])))idx--;if(idx>=0){historyIndex=idx;selectTrack(trackById(history[idx]),true,false);return}}if(direction>0&&historyIndex<history.length-1){let idx=historyIndex+1;while(idx<history.length&&!playable(trackById(history[idx])))idx++;if(idx<history.length){historyIndex=idx;selectTrack(trackById(history[idx]),true,false);return}}let ix=shuffleBag.findIndex(id=>playable(trackById(id)));if(ix<0&&(!automatic||repeat==='all')){resetShuffle();ix=shuffleBag.findIndex(id=>playable(trackById(id)))}if(ix>=0){const id=shuffleBag.splice(ix,1)[0];selectTrack(trackById(id));return}if(automatic&&repeat==='all'&&playable(current)){audio.currentTime=0;playAudio();return}}else{const queue=queueTracks();const start=queue.indexOf(current);for(let step=1;step<=queue.length;step++){let idx=start+direction*step;if(idx<0||idx>=queue.length){if(automatic&&repeat!=='all')break;idx=(idx%queue.length+queue.length)%queue.length}const t=queue[idx];if(playable(t)){selectTrack(t);return}}}audio.pause();renderPlayer();toast('Fin de la lecture des pistes disponibles.')}
function toggleFavorite(id){if(favorites.has(id))favorites.delete(id);else favorites.add(id);persist();renderModes();renderTracks()}
function renderReciter(){
  document.body.dataset.reciter=selectedReciter;
  const r=RECITERS[selectedReciter], list=libraryTracks();
  document.querySelectorAll('.reciter-card').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.reciter===selectedReciter)));
  $('hero-reciter').textContent='Cheikh '+r.name;$('hero-arabic').textContent=r.arabic;
  $('library-count').textContent=list.length+(selectedReciter==='maher'?' sourates':' pistes');
  const minutes=Math.round(list.reduce((a,t)=>a+(t.duration||0),0)/60);
  $('library-duration').textContent=selectedReciter==='maher'?'Coran complet · Hafs':`${Math.floor(minutes/60)} h ${String(minutes%60).padStart(2,'0')} min`;
  $('source-note').hidden=selectedReciter!=='maher';$('import-audio').hidden=selectedReciter!=='maher';
  renderStorage();
}
function renderStorage(){
  const list=libraryTracks(), count=list.filter(t=>offline.has(t.id)).length;
  const bytes=list.filter(t=>offline.has(t.id)).reduce((a,t)=>a+(offlineBytes.get(t.id)||t.bytes||0),0);
  const total=list.reduce((a,t)=>a+(t.bytes||0),0);
  $('offline-progress').value=count;$('offline-progress').max=list.length;
  $('storage-text').textContent=`${count}/${list.length} pistes · ${mb(bytes)}${total?' / '+mb(total):' téléchargés'}`;
  $('download-all').disabled=!!downloadJob||count===list.length||!navigator.onLine||!cacheReady||!swReady;
  $('download-all').textContent=count===list.length?'Tout est disponible ✓':count?'Télécharger le reste':'Tout télécharger';
  $('cancel-download').classList.toggle('hidden',!downloadJob);$('clear-cache').disabled=!!downloadJob||!cacheReady;
  $('import-audio').disabled=!!downloadJob||!cacheReady||!swReady;renderTracks();
}
async function refreshOffline(){
  if(!('caches' in window))return;
  try{
    const cache=await caches.open(CACHE), urls=new Set((await cache.keys()).map(r=>r.url));
    offline=new Set(CATALOG.filter(t=>urls.has(urlFor(t))).map(t=>t.id));
    const sizes=await Promise.all(CATALOG.filter(t=>offline.has(t.id)).map(async t=>[t.id,Number((await cache.match(urlFor(t)))?.headers.get('Content-Length'))||t.bytes||0]));
    offlineBytes=new Map(sizes);cacheReady=true;renderStorage();
  }catch{cacheReady=false;$('download-status').textContent='Stockage hors ligne indisponible sur ce navigateur.';renderStorage()}
}
async function cacheAudio(t,body,imported=false){
  if(!body.size||(!imported&&t.bytes&&body.size!==t.bytes))throw Error('Fichier incomplet');
  if(t.stream){
    const header=new Uint8Array(await body.slice(0,3).arrayBuffer());
    if(!(header[0]===73&&header[1]===68&&header[2]===51)&&!(header[0]===255&&(header[1]&224)===224))throw Error('Le fichier reçu n’est pas un MP3');
  }
  const cache=await caches.open(CACHE);
  await cache.put(urlFor(t),new Response(body,{status:200,headers:{'Content-Type':'audio/mpeg','Content-Length':String(body.size),'Accept-Ranges':'bytes'}}));
  offline.add(t.id);offlineBytes.set(t.id,body.size);activeDownload=null;renderStorage();
}
async function downloadTrack(t,signal){activeDownload=t.id;renderStorage();const response=await fetch(t.stream||urlFor(t),{signal,cache:'no-store'});if(response.status!==200)throw Error(`HTTP ${response.status}`);const expected=t.bytes||Number(response.headers.get('Content-Length'))||0;const reader=response.body?.getReader();let received=0;let body;if(reader){const chunks=[];let last=0;try{while(true){const {done,value}=await reader.read();if(done)break;chunks.push(value);received+=value.byteLength;const now=performance.now();if(now-last>180){$('download-status').textContent=`${t.title} · ${expected?Math.min(100,Math.round(received/expected*100))+'% · ':''}${mb(received)}`;last=now}}}finally{reader.releaseLock()}body=new Blob(chunks,{type:'audio/mpeg'})}else{body=await response.blob();received=body.size}if(signal.aborted)throw new DOMException('Annulé','AbortError');if(expected&&received!==expected)throw Error('Fichier incomplet');await cacheAudio(t,body)}
async function downloadList(list){if(downloadJob||!navigator.onLine||!cacheReady||!swReady)return;downloadJob=new AbortController();const {signal}=downloadJob;renderStorage();try{if(navigator.storage?.persist){try{await navigator.storage.persist()}catch{}}for(const t of list){if(signal.aborted)break;if(offline.has(t.id))continue;$('download-status').textContent=`Téléchargement de ${t.title}…`;await downloadTrack(t,signal)}$('download-status').textContent=signal.aborted?'Téléchargement annulé. Pistes terminées conservées.':'Téléchargement terminé.';if(!signal.aborted)toast('Les pistes téléchargées sont disponibles hors connexion.')}catch(err){$('download-status').textContent=signal.aborted?'Téléchargement annulé. Pistes terminées conservées.':err.name==='QuotaExceededError'?'Espace de stockage insuffisant. Libérez de la place puis réessayez.':(list.some(t=>t.stream)?'Téléchargement interrompu. Réessayez ou utilisez Importer des MP3 si le serveur bloque le téléchargement.':'Téléchargement interrompu. Vérifiez la connexion et réessayez.')}finally{activeDownload=null;downloadJob=null;await refreshOffline()}}
async function removeTrack(t){if(downloadJob)return;if(!confirm(`Effacer ${t.title} du stockage hors ligne ?`))return;try{const cache=await caches.open(CACHE);await cache.delete(urlFor(t));await refreshOffline()}catch{toast('Impossible d’effacer cette piste.')}}
async function setupSW(){if(!('serviceWorker' in navigator)){$('download-status').textContent='Le mode hors ligne nécessite HTTPS (ou localhost) et un navigateur compatible.';return}try{await navigator.serviceWorker.register('./sw.js');await navigator.serviceWorker.ready;swReady=!!navigator.serviceWorker.controller;renderStorage();navigator.serviceWorker.addEventListener('controllerchange',()=>{swReady=!!navigator.serviceWorker.controller;renderStorage()});if(!swReady){swReady=!!navigator.serviceWorker.controller;renderStorage()}}catch{$('download-status').textContent='Le mode hors ligne n’a pas pu être activé.'}}
$('play').addEventListener('click',toggle);$('prev').addEventListener('click',()=>advance(-1));$('next').addEventListener('click',()=>advance(1));$('back15').addEventListener('click',()=>jump(-15));$('forward15').addEventListener('click',()=>jump(15));$('seek').addEventListener('input',()=>{seekDrag=true;$('elapsed').textContent=fmt($('seek').value);if(audio.readyState>0)audio.currentTime=Number($('seek').value);else resumeAt=Number($('seek').value)});$('seek').addEventListener('change',()=>{seekDrag=false;updateTime();persist()});$('shuffle').addEventListener('click',()=>{shuffle=!shuffle;resetShuffle();renderModes();persist()});$('repeat').addEventListener('click',()=>{repeat=({off:'all',all:'one',one:'off'})[repeat];renderModes();persist()});$('current-fav').addEventListener('click',()=>toggleFavorite(current.id));$('speed').addEventListener('change',()=>{speed=Number($('speed').value);audio.playbackRate=speed;persist();updateTime()});$('search').addEventListener('input',renderTracks);document.querySelectorAll('.tab').forEach(el=>el.addEventListener('click',()=>{filter=el.dataset.filter;document.querySelectorAll('.tab').forEach(tab=>{const on=tab===el;tab.classList.toggle('active',on);tab.setAttribute('aria-pressed',String(on))});renderTracks()}));$('tracks').addEventListener('click',e=>{const b=e.target.closest('button[data-action]');if(!b)return;const t=trackById(b.dataset.id);if(!t)return;if(b.dataset.action==='play'){if(t.id===current.id)toggle();else selectTrack(t)}else if(b.dataset.action==='favorite')toggleFavorite(t.id);else if(offline.has(t.id))removeTrack(t);else downloadList([t])});
$('download-all').addEventListener('click',()=>{if(selectedReciter==='maher'&&!confirm('Télécharger les sourates restantes ('+mb(libraryTracks().filter(t=>!offline.has(t.id)).reduce((n,t)=>n+t.bytes,0))+') ? Une connexion Wi-Fi est conseillée.'))return;downloadList(libraryTracks())});$('cancel-download').addEventListener('click',()=>downloadJob?.abort());$('clear-cache').addEventListener('click',async()=>{const list=libraryTracks().filter(t=>offline.has(t.id));const bytes=list.reduce((a,t)=>a+(offlineBytes.get(t.id)||t.bytes||0),0);let detail=`${RECITERS[selectedReciter].name} : ${list.length} piste(s) téléchargée(s), ${mb(bytes)}.`;try{const est=await navigator.storage?.estimate();if(est?.quota)detail+=` Espace estimé disponible pour ce site : ${mb(Math.max(0,est.quota-(est.usage||0)))}.`}catch{}$('storage-detail').textContent=detail;$('storage-dialog').showModal()});$('confirm-clear').addEventListener('click',async()=>{if(downloadJob)return;try{const cache=await caches.open(CACHE);await Promise.all(libraryTracks().map(t=>cache.delete(urlFor(t))));await refreshOffline();$('storage-dialog').close();$('download-status').textContent='Les audios hors ligne ont été effacés.'}catch{toast('Impossible d’effacer le stockage.')}});
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;showInstall()});window.addEventListener('appinstalled',()=>{installPrompt=null;$('install').hidden=true});$('install').addEventListener('click',async()=>{if(installPrompt){const p=installPrompt;installPrompt=null;try{await p.prompt();await p.userChoice}catch{$('install-dialog').showModal()}}else $('install-dialog').showModal()});window.addEventListener('online',setNetwork);window.addEventListener('offline',setNetwork);window.addEventListener('focus',refreshOffline);window.addEventListener('pagehide',persist);document.addEventListener('visibilitychange',()=>{if(document.hidden)persist();else refreshOffline()});
audio.addEventListener('loadedmetadata',()=>{if(resumeAt>0){try{audio.currentTime=Math.min(resumeAt,Math.max(0,audio.duration-.2))}catch{}resumeAt=0}audio.playbackRate=speed;updateTime()});audio.addEventListener('timeupdate',()=>{updateTime();if(Date.now()-lastSave>3000){lastSave=Date.now();persist()}});for(const evt of ['play','pause'])audio.addEventListener(evt,()=>{renderPlayer();renderTracks();updateMedia();persist()});audio.addEventListener('seeked',persist);audio.addEventListener('ended',()=>{persist();advance(1,true)});audio.addEventListener('waiting',()=>{$('playing-status').textContent='Chargement…'});audio.addEventListener('playing',()=>{$('playing-status').textContent='En lecture'});audio.addEventListener('error',()=>{if(!navigator.onLine&&!offline.has(current.id))$('playing-status').textContent='Non téléchargée';else $('playing-status').textContent='Lecture indisponible';$('play').innerHTML=svg('play',29);$('play').setAttribute('aria-label','Lire')});
if('mediaSession' in navigator){for(const [action,handler] of Object.entries({play:playAudio,pause:()=>audio.pause(),previoustrack:()=>advance(-1),nexttrack:()=>advance(1),seekbackward:d=>jump(-(d.seekOffset||15)),seekforward:d=>jump(d.seekOffset||15),seekto:d=>{if(Number.isFinite(audio.duration))audio.currentTime=Math.max(0,Math.min(audio.duration,d.seekTime||0))},stop:()=>{audio.pause();audio.currentTime=0}})){try{navigator.mediaSession.setActionHandler(action,handler)}catch{}}}

document.querySelectorAll('.reciter-card').forEach(button=>button.addEventListener('click',()=>{
  if(button.dataset.reciter===selectedReciter)return;
  selectedReciter=button.dataset.reciter;$('search').value='';filter='all';
  document.querySelectorAll('.tab').forEach(tab=>{const on=tab.dataset.filter==='all';tab.classList.toggle('active',on);tab.setAttribute('aria-pressed',String(on))});
  if(!downloadJob)$('download-status').textContent='';
  renderReciter();persist();
}));
$('mini-open').addEventListener('click',()=>$('player').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));
$('mini-play').addEventListener('click',toggle);$('mini-next').addEventListener('click',()=>advance(1));
$('mini-next').innerHTML=svg('next',23);
if('IntersectionObserver' in window){
  new IntersectionObserver(([entry])=>{
    const pastPlayer=!entry.isIntersecting&&entry.boundingClientRect.bottom<0;
    $('mini-player').hidden=!pastPlayer;
    document.body.classList.toggle('mini-visible',pastPlayer);
  },{threshold:0}).observe($('player'));
}
$('import-audio').addEventListener('click',()=>$('audio-files').click());
$('audio-files').addEventListener('change',async()=>{
  if(downloadJob)return;
  const files=[...$('audio-files').files];$('audio-files').value='';
  if(!files.length)return;
  downloadJob=new AbortController();const {signal}=downloadJob;let done=0,invalid=0;renderStorage();
  try{
    for(const file of files){
      if(signal.aborted)break;
      const match=/^(\d{1,3})\.mp3$/i.exec(file.name);
      const t=match&&trackById('maher-'+pad(Number(match[1])));
      if(!t){invalid++;continue}
      try{await cacheAudio(t,file,true);done++}catch(err){if(err.name==='QuotaExceededError')throw err;invalid++}
    }
    $('download-status').textContent=`Import : ${done} piste(s) enregistrée(s), ${invalid} fichier(s) ignoré(s).`;
  }catch(err){$('download-status').textContent='Stockage insuffisant ou indisponible.'}
  finally{downloadJob=null;await refreshOffline()}
});

setButton('prev','prev','Piste précédente');setButton('next','next','Piste suivante');$('offline-icon').innerHTML=svg('download',24);$('search-icon').innerHTML=svg('search',18);renderReciter();resetShuffle();showInstall();setNetwork();renderPlayer();updateMedia();
// Load the initial source only after inspecting offline storage, so a saved but unavailable
// track cannot accidentally cause a network-only request during an offline launch.
await refreshOffline();if(!playable(current)){const first=queueTracks().find(playable);if(first){current=first;resumeAt=0;resetShuffle()}}audio.src=sourceFor(current);audio.playbackRate=speed;renderPlayer();renderTracks();updateMedia();setupSW();

