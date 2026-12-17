// 1. Kaynaklar ve uygulama durumu
const URLS={shows:"https://api.tvmaze.com/shows?page=0",films:"https://ghibliapi.vercel.app/films"};
const KEY="cinego-favorites-v1",PLACEHOLDER="icons/icon-192.png";
const $=id=>document.getElementById(id);
const state={catalog:[],favorites:readFavorites(),view:"discover",limit:12,loading:false,message:""};

function readFavorites(){
  try{const raw=JSON.parse(localStorage.getItem(KEY)||"[]");return Array.isArray(raw)?raw.filter(x=>x&&typeof x.id==="string"&&typeof x.title==="string"):[]}
  catch{return []}
}
function toggleFavorite(item){
  const exists=state.favorites.some(x=>x.id===item.id);
  const next=exists?state.favorites.filter(x=>x.id!==item.id):[...state.favorites,item];
  try{localStorage.setItem(KEY,JSON.stringify(next));state.favorites=next}
  catch{state.message="Favori kaydedilemedi. Depolama izinlerini veya alanını kontrol et."}
  render();
}
function safeURL(value){
  try{const url=new URL(value);return url.protocol==="https:"?url.href:""}catch{return ""}
}
function plainText(html){return String(html||"").replace(/<[^>]*>/g," ").replace(/\\s+/g," ").trim()}
function mapShow(x){return{id:"tv-"+x.id,title:x.name||"Başlıksız",kind:"Dizi",year:Number((x.premiered||"").slice(0,4))||0,genre:(x.genres||[]).join(", ")||"Belirtilmemiş",description:plainText(x.summary)||"Açıklama yok.",image:safeURL(x.image?.medium),source:safeURL(x.url)}}
function mapFilm(x){return{id:"film-"+x.id,title:x.title||"Başlıksız",kind:"Film",year:Number(x.release_date)||0,genre:"Animasyon",description:x.description||"Açıklama yok.",image:safeURL(x.image),source:"https://ghibliapi.vercel.app/"}}

// 2. Fetch API ve hata kontrolü
async function fetchJSON(url){
  const response=await fetch(url,{signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw new Error("HTTP "+response.status);
  const data=await response.json();
  if(!Array.isArray(data))throw new Error("Beklenmeyen veri biçimi");
  return data;
}
async function loadCatalog(){
  if(state.loading)return;
  state.loading=true;state.message="Katalog yükleniyor…";render();
  const results=await Promise.allSettled([fetchJSON(URLS.shows),fetchJSON(URLS.films)]);
  const shows=results[0].status==="fulfilled"?results[0].value.map(mapShow):[];
  const films=results[1].status==="fulfilled"?results[1].value.map(mapFilm):[];
  state.catalog=[];
  for(let i=0;i<Math.max(shows.length,films.length);i++){if(shows[i])state.catalog.push(shows[i]);if(films[i])state.catalog.push(films[i])}
  const failures=results.filter(x=>x.status==="rejected").length;
  state.message=failures===2?"Katalog alınamadı. Bağlantıyı kontrol edip Yenile'ye bas. Favoriler kullanılabilir.":failures===1?"Bir kaynak yanıt vermedi; erişilebilen katalog gösteriliyor.":"Katalog hazır. Çevrimdışıyken önceden önbelleklenen yanıtlar kullanılabilir.";
  state.loading=false;render();
}

// 3. Arama, filtreleme, sıralama ve güvenli DOM
function visibleItems(){
  const query=$("search").value.trim().toLocaleLowerCase("tr"),kind=$("kind").value,sort=$("sort").value;
  const base=state.view==="favorites"?state.favorites:state.catalog;
  const list=base.filter(x=>x.title.toLocaleLowerCase("tr").includes(query)&&(kind==="all"||x.kind===kind));
  if(sort==="az")list.sort((a,b)=>a.title.localeCompare(b.title,"tr"));
  if(sort==="year")list.sort((a,b)=>b.year-a.year);
  return list;
}
function element(tag,className,content){
  const el=document.createElement(tag);el.className=className;if(content!==undefined)el.textContent=content;return el;
}
function putImage(img,url){
  img.onerror=()=>{img.onerror=null;img.src=PLACEHOLDER};img.src=safeURL(url)||PLACEHOLDER;
}
function createCard(item){
  const col=element("div","col"),card=element("article","card h-100"),img=element("img","poster");
  img.alt=item.title+" afişi";img.loading="lazy";putImage(img,item.image);
  const body=element("div","card-body d-flex flex-column gap-2"),title=element("h3","card-title mb-0",item.title);
  const meta=element("p","small text-body-secondary mb-1",item.kind+" · "+(item.year||"Yıl yok"));
  const actions=element("div","d-flex flex-wrap gap-2 mt-auto"),detail=element("button","btn btn-sm btn-outline-light","Detay");
  detail.type="button";detail.addEventListener("click",()=>showDetail(item));
  const selected=state.favorites.some(x=>x.id===item.id),fav=element("button","btn btn-sm "+(selected?"favorite-active":"btn-outline-warning"),selected?"♥":"♡");
  fav.type="button";fav.setAttribute("aria-label",item.title+(selected?" favorilerden çıkar":" favorilere ekle"));fav.setAttribute("aria-pressed",String(selected));fav.addEventListener("click",()=>toggleFavorite(item));
  actions.append(detail,fav);body.append(title,meta,actions);card.append(img,body);col.append(card);return col;
}
function render(){
  const list=visibleItems();$("count").textContent=state.favorites.length;$("heading").textContent=state.view==="favorites"?"Favoriler":"Keşfet";
  $("cards").replaceChildren(...list.slice(0,state.limit).map(createCard));
  $("status").textContent=state.message+" • "+list.length+" sonuç.";
  if(!state.loading&&!list.length)$("cards").append(element("p","col-12 text-body-secondary","Sonuç bulunamadı."));
  $("more").hidden=list.length<=state.limit;$("refresh").disabled=state.loading;
  for(const id of ["discover","favorites"]){const active=state.view===id;$(id).className="btn btn-sm "+(active?"btn-light":"btn-outline-light");$(id).setAttribute("aria-pressed",String(active))}
}
function showDetail(item){
  $("detail-title").textContent=item.title;$("detail-image").alt=item.title+" afişi";putImage($("detail-image"),item.image);
  $("detail-meta").textContent=[item.kind,item.year||"Yıl yok",item.genre].join(" · ");$("detail-description").textContent=item.description;
  const url=safeURL(item.source);$("detail-source").hidden=!url;if(url)$("detail-source").href=url;$("detail").showModal();
}

// 4. Etkileşimler
function resetAndRender(){state.limit=12;render()}
for(const id of ["search","kind","sort"])$(id).addEventListener(id==="search"?"input":"change",resetAndRender);
for(const id of ["discover","favorites"])$(id).addEventListener("click",()=>{
  state.view=id;$("search").value="";$("kind").value="all";$("sort").value="default";resetAndRender();
});
$("more").addEventListener("click",()=>{state.limit+=12;render()});
$("refresh").addEventListener("click",loadCatalog);

function updateConnection(){
  const online=navigator.onLine;$("connection").textContent=online?"Ağ bağlantısı var":"Çevrimdışı";
  $("connection").className="badge "+(online?"text-bg-success":"text-bg-warning");
}
window.addEventListener("online",updateConnection);window.addEventListener("offline",updateConnection);updateConnection();
let installEvent;
window.addEventListener("beforeinstallprompt",event=>{event.preventDefault();installEvent=event;$("install").hidden=false});
$("install").addEventListener("click",async()=>{
  if(!installEvent)return;await installEvent.prompt();await installEvent.userChoice;installEvent=null;$("install").hidden=true;
});
window.addEventListener("appinstalled",()=>$("install").hidden=true);

async function start(){
  if("serviceWorker" in navigator){
    try{await navigator.serviceWorker.register("./sw.js");await Promise.race([navigator.serviceWorker.ready,new Promise(resolve=>setTimeout(resolve,5000))])}
    catch(error){console.warn("Service Worker devreye girmedi:",error)}
  }
  loadCatalog();
}
start();
