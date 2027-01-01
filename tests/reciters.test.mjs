import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { CATALOG, RECITERS, tracksFor, trackById } from '../reciters.js';

test('legacy IDs and audio paths remain compatible with installed versions',()=>{
  const legacy=JSON.parse(readFileSync(new URL('../tracks.json',import.meta.url)));
  assert.deepEqual(tracksFor('suhaim').map(({reciter,number,...track})=>track),legacy);
  assert.equal(trackById(1).reciter,'suhaim');
  assert.equal(trackById('1').file,'audio/001.mp3');
});
test('Maher has all 114 numbered tracks, distinct cache keys and documented streaming paths',()=>{
  const list=tracksFor('maher');
  assert.deepEqual(list.map(t=>t.number),Array.from({length:114},(_,i)=>i+1));
  assert.equal(new Set(CATALOG.map(t=>t.id)).size,132);
  assert.equal(new Set(CATALOG.map(t=>t.file)).size,132);
  assert.equal(list.reduce((sum,t)=>sum+t.bytes,0),1306054271);
  for(const t of list){
    const code=String(t.number).padStart(3,'0');
    assert.equal(t.id,'maher-'+code);
    assert.equal(t.file,'audio/maher/'+code+'.mp3');
    assert.equal(t.stream,'https://cdn.mp3quran.net/audio/legacy/server12.mp3quran.net/maher/128/'+code+'.mp3');
    assert.ok(t.title&&t.arabic&&t.bytes>0);
  }
  assert.equal(trackById('maher-114').arabic,'الناس');
});

// Minimal DOM / audio harness: verifies app state transitions, not browser rendering.
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const src=readFileSync(new URL('../app.js',import.meta.url),'utf8').replace(/^import .*?;\n/,'');
function element(extra={}){
  const events=new Map();
  return {value:'',textContent:'',innerHTML:'',hidden:false,disabled:false,dataset:{},style:{},children:[],
    classList:{toggle(){}},setAttribute(key,v){this[key]=v},addEventListener(key,fn){events.set(key,fn)},
    replaceChildren(){this.children=[]},append(el){this.children.push(el)},showModal(){},close(){},
    dispatch(key,...args){return events.get(key)?.(...args)},...extra};
}
test('app separates favorites, list navigation, download cache and playback queue by reciter',async()=>{
  const elements=Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],element()]));
  const audio=Object.assign(elements.audio,{paused:true,ended:false,currentTime:0,readyState:0,duration:NaN,load(){this.readyState=0;this.currentTime=0},play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true}});
  const buttons=['suhaim','maher'].map(reciter=>element({dataset:{reciter}}));
  const tabs=['all','favorites','offline'].map(filter=>element({dataset:{filter}}));
  let state={id:1,favorites:[1],speed:1};
  const source='https://test.local/';
  const map=new Map();
  const cached={keys:async()=>[...map.keys()].map(url=>({url})),match:async url=>map.get(url)?.clone(),put:async(url,response)=>map.set(url,response),delete:async url=>map.delete(url)};
  const document={body:element(),getElementById:id=>elements[id],querySelectorAll:s=>s==='.reciter-card'?buttons:tabs,createElement:()=>element(),addEventListener(){}};
  const cache={open:async()=>cached};
  const navigator={onLine:true,serviceWorker:{register:async()=>{},ready:Promise.resolve(),controller:{},addEventListener(){}}};
  const ctx=vm.createContext({CATALOG,RECITERS,tracksFor,trackById,document,navigator,window:{caches:cache,addEventListener(){}},caches:cache,URL,Response,Blob,AbortController,DOMException,Uint8Array,performance,location:{href:source},localStorage:{getItem:()=>JSON.stringify(state),setItem:(_,s)=>{state=JSON.parse(s)}},matchMedia:()=>({matches:false}),setTimeout:()=>0,clearTimeout(){},confirm:()=>true});
  await vm.runInContext('(async()=>{'+src+'\n})()',ctx);
  assert.equal(elements.tracks.children.length,18);
  buttons[1].dispatch('click');
  assert.equal(elements.tracks.children.length,114);
  assert.match(elements['hero-reciter'].textContent,/Mu‘aiqly/);
  assert.match(elements['current-reciter'].textContent,/Suhaim/);
  tabs[1].dispatch('click');assert.equal(elements.tracks.children[0].className,'empty');
  tabs[0].dispatch('click');
  elements.search.value='114';elements.search.dispatch('input');
  assert.equal(elements.tracks.children.length,1);assert.match(elements.tracks.children[0].innerHTML,/An-Nâs/);
  elements.search.value='';elements.search.dispatch('input');
  const action=(act,id)=>elements.tracks.dispatch('click',{target:{closest:()=>({dataset:{action:act,id}})}});
  action('favorite','maher-001');
  assert.deepEqual(state.favorites,[1,'maher-001']);
  // Import a small simulated MP3, then use its synthetic same-origin cache URL.
  const blob=new Blob([Uint8Array.from([73,68,51,0,0,0])]);Object.defineProperty(blob,'name',{value:'001.mp3'});
  elements['audio-files'].files=[blob];await elements['audio-files'].dispatch('change');
  assert.match(elements['storage-text'].textContent,/^1\/114/);
  assert.ok(map.has(source+'audio/maher/001.mp3'));
  action('play','maher-001');assert.equal(audio.src,source+'audio/maher/001.mp3');
  assert.equal(state.id,'maher-001');
  buttons[0].dispatch('click');assert.equal(elements.tracks.children.length,18);
  assert.match(elements['current-reciter'].textContent,/Mu‘aiqly/);
  // Next follows the current reciter, not the browsed catalogue.
  elements.next.dispatch('click');assert.match(audio.src,/\/002\.mp3$/);
  assert.equal(state.id,'maher-002');
  assert.equal(state.reciter,'suhaim');
  // Clearing Suhaim cannot remove Maher downloads.
  await elements['confirm-clear'].dispatch('click');
  assert.ok(map.has(source+'audio/maher/001.mp3'));
  navigator.onLine=false;buttons[1].dispatch('click');tabs[2].dispatch('click');
  assert.equal(elements.tracks.children.length,1);assert.match(elements.tracks.children[0].innerHTML,/maher-001/);
});
