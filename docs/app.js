'use strict';
const $=id=>document.getElementById(id);
const state={view:'web',articles:[],archiveMonths:[],archived:new Map(),category:'',query:'',month:'',sort:'desc',archiveLoading:false,indexWarning:'',monthWarning:''};
let archiveRequest=0;
const panel=$('filter-panel');if(panel)panel.open=matchMedia('(min-width:681px)').matches;
const formatter=new Intl.DateTimeFormat('de-DE',{dateStyle:'long',timeZone:'UTC'});
const monthFormatter=new Intl.DateTimeFormat('de-DE',{month:'long',year:'numeric',timeZone:'UTC'});
const dateText=(value,format=formatter)=>{const date=new Date(value+'T00:00:00Z');return Number.isNaN(date.valueOf())?value:format.format(date)};
function el(tag,cls,text){const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node;}
function webUrl(value){try{const u=new URL(value);return u.protocol==='https:'||u.protocol==='http:'?u.href:null}catch{return null}}
function imageUrl(value){if(typeof value!=='string')return null;try{const u=new URL(value,location.href);return u.protocol==='https:'||(u.origin===location.origin&&u.protocol==='http:')?u.href:null}catch{return null}}
function valid(a){return a&&['id','title','summary','source','url','category','type','publishedAt'].every(k=>typeof a[k]==='string'&&a[k].trim())&&/^\d{4}-\d{2}-\d{2}$/.test(a.publishedAt)&&!!webUrl(a.url)}
function linked(text,url,cls){const node=el('a',cls,text);node.href=url;node.target='_blank';node.rel='noopener noreferrer';return node}
function card(a){
  const n=el('article','article');
  if(a.image?.rightsApproved===true&&typeof a.image.credit==='string'&&a.image.credit.trim()&&imageUrl(a.image.url)){
    const fig=el('figure','article-image');const img=el('img');img.src=imageUrl(a.image.url);img.alt=a.image.alt||'';img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';img.addEventListener('error',()=>fig.remove(),{once:true});fig.append(img,el('figcaption','',a.image.credit));n.append(fig);
  }
  const body=el('div','article-body'),meta=el('div','article-meta');meta.append(el('span','',a.category),el('span','type',a.type));const heading=el('h2');heading.append(linked(a.title,webUrl(a.url)));body.append(meta,heading,el('p','',a.summary));
  const tags=el('div','tag-list');for(const t of Array.isArray(a.tags)?a.tags:[])if(typeof t==='string') tags.append(el('span','tag',t));if(tags.childElementCount)body.append(tags);
  const source=el('div','source-row');source.append(el('span','source-name',a.source),linked(isYouTube(a)?'Auf YouTube ansehen ↗':'Original lesen ↗',webUrl(a.url),'original'));body.append(source);n.append(body);return n;
}
function isYouTube(a){const host=new URL(a.url).hostname.toLowerCase();return host==='youtu.be'||host==='youtube.com'||host.endsWith('.youtube.com');}
function uniqueArticles(items){const ids=new Set(),urls=new Set();return items.filter(a=>valid(a)&&!ids.has(a.id)&&!urls.has(webUrl(a.url))&&ids.add(a.id)&&urls.add(webUrl(a.url)))}
function selectedArticles(){return state.month?uniqueArticles([...(state.archived.get(state.month)||[]),...state.articles.filter(a=>a.publishedAt.startsWith(state.month+'-'))]):state.articles}
function viewArticles(){return selectedArticles().filter(a=>isYouTube(a)===(state.view==='youtube'))}
function updateArchiveStatus(){const msg=[state.indexWarning,state.monthWarning].filter(Boolean).join(' ');$('archive-warning').hidden=!msg;$('archive-warning').textContent=msg;$('archive-info').textContent=state.archiveLoading?'Archiv wird geladen…':state.month?'Aktuelle und archivierte Meldungen dieses Monats':'Die neuesten bis zu 100 Meldungen (Web + YouTube)'}
async function readJson(path){const result=await fetch(path,{cache:'no-cache'});if(!result.ok)throw Error('HTTP '+result.status);if(result.headers.get('X-ANC-Offline')==='1'||navigator.onLine===false)$('offline').hidden=false;return result.json()}
function articleData(data){if(data?.schemaVersion!==1||!Array.isArray(data.articles))throw Error('Ungültiges Datenformat');return uniqueArticles(data.articles)}
async function selectMonth(month){const request=++archiveRequest;state.month=month;state.monthWarning='';state.archiveLoading=false;state.category='';renderArchive();
 if(month&&state.archiveMonths.includes(month)&&!state.archived.has(month)){
  state.archiveLoading=true;updateArchiveStatus();renderCategories();render();
  try{const items=articleData(await readJson('./archive/'+month+'.json'));if(items.some(a=>!a.publishedAt.startsWith(month+'-')))throw Error('Falscher Archivmonat');state.archived.set(month,items)}
  catch(e){if(request===archiveRequest)state.monthWarning='Dieser Archivmonat konnte nicht geladen werden. Bereits verfügbare Meldungen werden angezeigt.';console.warn(e)}
 }
 if(request!==archiveRequest)return;state.archiveLoading=false;updateArchiveStatus();renderCategories();render();
}

const feedTabs=['tab-web','tab-youtube'].map($);
function switchView(index){
  if(state.view===(index===1?'youtube':'web'))return;
  const tabs=$('feed-tabs');
  const pinned=tabs.getBoundingClientRect().top<=1;
  state.view=index===1?'youtube':'web';
  feedTabs.forEach((tab,i)=>{tab.setAttribute('aria-selected',String(index===i));tab.tabIndex=index===i?0:-1});
  $('feed-panel').setAttribute('aria-labelledby',feedTabs[index].id);
  if(!viewArticles().some(a=>a.category===state.category))state.category='';
  // Keep the selected month when switching between Web and YouTube.
  renderCategories();renderArchive();render();
  if(pinned){
    const panelTop=$('feed-panel').getBoundingClientRect().top+window.scrollY;
    window.scrollTo({top:Math.max(0,panelTop-tabs.offsetHeight-8),behavior:'instant'});
  }
}
feedTabs.forEach((tab,i)=>{
  tab.addEventListener('click',()=>switchView(i));
  tab.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
    e.preventDefault();const next=e.key==='Home'?0:e.key==='End'?1:1-i;
    switchView(next);feedTabs[next].focus();
  });
});
function renderCategories(){const choices=[['','Alle Themen'],...[...new Set(viewArticles().map(a=>a.category))].sort().map(c=>[c,c])];const frag=document.createDocumentFragment();for(const [v,label] of choices){const b=el('button','chip',label);b.type='button';b.setAttribute('aria-pressed',String(state.category===v));b.addEventListener('click',()=>{state.category=v;for(const c of $('categories').children)c.setAttribute('aria-pressed',String(c===b));render()});frag.append(b)}$('categories').replaceChildren(frag)}
function renderArchive(){const months=[...new Set([...state.archiveMonths,...state.articles.map(a=>a.publishedAt.slice(0,7))])].sort().reverse();$('archive').replaceChildren(new Option('Aktueller Feed',''),...months.map(m=>new Option(dateText(m+'-01',monthFormatter),m)));$('archive').value=state.month;updateArchiveStatus()}
function render(){const q=state.query.toLocaleLowerCase('de-DE').trim().split(/\s+/).filter(Boolean);const entries=viewArticles();const rows=entries.slice().reverse().filter(a=>(!state.category||a.category===state.category)&&(!state.month||a.publishedAt.startsWith(state.month))&&q.every(s=>[a.title,a.summary,a.source,a.category,a.type,...(Array.isArray(a.tags)?a.tags:[])].join(' ').toLocaleLowerCase('de-DE').includes(s))).sort((a,b)=>(state.sort==='desc'?-1:1)*a.publishedAt.localeCompare(b.publishedAt));
 $('count').textContent=rows.length+' '+(rows.length===1?'Meldung':'Meldungen')+(rows.length===entries.length?'':' von '+entries.length);
 const filterCount=[state.category,state.query.trim(),state.month,state.sort!=='desc'].filter(Boolean).length;
 $('reset').hidden=!filterCount;
 if($('filter-state'))$('filter-state').textContent=filterCount?filterCount+' aktiv':'';
 const frag=document.createDocumentFragment();let day='',group;
 for(const a of rows){if(a.publishedAt!==day){day=a.publishedAt;const section=el('section','day');const h=el('h2','day-label');const t=el('time','',dateText(day));t.dateTime=day;h.append(t);group=el('div','articles');section.append(h,group);frag.append(section)}group.append(card(a))}
 if(!rows.length)frag.append(el('p','empty',state.archiveLoading?'Archiv wird geladen…':'Keine passenden Meldungen gefunden.'));
 $('news').replaceChildren(frag);
}
function setTheme(theme){document.documentElement.dataset.theme=theme;$('theme-label').textContent={auto:'System',light:'Hell',dark:'Dunkel'}[theme];$('theme-icon').textContent={auto:'◐',light:'☼',dark:'☾'}[theme];$('theme').setAttribute('aria-label','Farbschema: '+$('theme-label').textContent+'. Wechseln');try{localStorage.setItem('anc-theme',theme)}catch{}}
let theme='auto';try{const saved=localStorage.getItem('anc-theme');if(['auto','light','dark'].includes(saved))theme=saved}catch{}setTheme(theme);
$('theme').addEventListener('click',()=>{const modes=['auto','light','dark'];setTheme(modes[(modes.indexOf(document.documentElement.dataset.theme)+1)%3])});
$('search').addEventListener('input',e=>{state.query=e.target.value;render()});
$('archive').addEventListener('change',e=>{selectMonth(e.target.value)});
$('sort').addEventListener('change',e=>{state.sort=e.target.value;render()});
$('reset').addEventListener('click',()=>{Object.assign(state,{query:'',category:'',sort:'desc'});$('search').value='';$('sort').value='desc';selectMonth('');if(panel&&!panel.open)panel.querySelector('summary').focus();else $('search').focus()});
(async()=>{try{
 const data=await readJson('./feed.json');state.articles=articleData(data);$('updated').textContent=dateText(data.updatedAt||'');$('updated').dateTime=data.updatedAt||'';$('feed-tabs').hidden=false;renderCategories();renderArchive();render();
 try{const index=await readJson('./archive/index.json');if(index?.schemaVersion!==1||!Array.isArray(index.months)||index.months.some(m=>typeof m!=='string'||!/^\d{4}-(0[1-9]|1[0-2])$/.test(m)))throw Error('Ungültiger Archivindex');state.archiveMonths=[...new Set(index.months)]}
 catch(e){state.indexWarning='Das Monatsarchiv ist momentan nicht verfügbar. Der aktuelle Feed bleibt verfügbar.';console.warn(e)}
 renderArchive();if(state.month)selectMonth(state.month)
 }catch(error){$('count').textContent='Feed nicht verfügbar';$('news').replaceChildren(el('p','empty','Der Feed konnte nicht geladen werden. Bitte aktualisiere die Seite.'));console.error(error)}})();

if('serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(error=>console.warn('Offline cache unavailable',error)),{once:true})}
let installPrompt;
const installButton=$('install');
if(installButton){
 window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event;installButton.hidden=false});
 installButton.addEventListener('click',async()=>{if(!installPrompt)return;const prompt=installPrompt;installPrompt=null;installButton.hidden=true;try{await prompt.prompt();await prompt.userChoice}catch(error){console.warn('Installation could not be started',error)}});
 window.addEventListener('appinstalled',()=>{installPrompt=null;installButton.hidden=true});
}
