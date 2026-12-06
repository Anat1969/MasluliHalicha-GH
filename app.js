{
const T=window.TRAILS;
const MN=['ינו','פבר','מרץ','אפר','מאי','יונ','יול','אוג','ספט','אוק','נוב','דצמ'];
const MFULL=['ינואר','פברואר','מרץ','אפריל','מאי','יוני','יולי','אוגוסט','ספטמבר','אוקטובר','נובמבר','דצמבר'];
const ICON={
 water:'<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z"/>',
 view:'<path d="M2 20 9 8l4 6 3-4 6 10z"/>',
 bloom:'<circle cx="12" cy="10" r="2.5"/><path d="M12 4v3M12 13v8M6.5 7l2.3 1.8M17.5 7l-2.3 1.8M7 13l2-1.3M17 13l-2-1.3"/>',
 history:'<path d="M4 20h16M6 20V9M10 20V9M14 20V9M18 20V9M3 9l9-5 9 5z"/>',
 desert:'<circle cx="12" cy="8" r="3.5"/><path d="M2 20c4-4 7-4 10-2s6 2 10-2"/>',
 all:'<rect x="4" y="4" width="6" height="6"/><rect x="14" y="4" width="6" height="6"/><rect x="4" y="14" width="6" height="6"/><rect x="14" y="14" width="6" height="6"/>'
};
const TAGN={water:'מים',view:'נוף',bloom:'פריחה',history:'היסטוריה',desert:'מדבר'};
const ic=(k,s=16)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round">${ICON[k]}</svg>`;
const FROM={haifa:[32.80,35.00,'חיפה'],tlv:[32.08,34.78,'תל אביב'],jlm:[31.78,35.21,'ירושלים'],bs:[31.25,34.79,'באר שבע']};
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const txt=html=>{const d=new DOMParser().parseFromString(String(html||''),'text/html');return (d.body.textContent||'').replace(/\s+/g,' ').trim()};
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let saved=store.get('shabbat-saved',[]);

const today=new Date();const sat=new Date(today.getFullYear(),today.getMonth(),today.getDate()+((6-today.getDay()+7)%7));
const M=sat.getMonth();const satTxt=`${sat.getDate()}.${sat.getMonth()+1}`;
const summer=M>=4&&M<=8;
const drive=(t,f)=>{const [a,b]=FROM[f];const km=Math.hypot((t.lon-b)*94,(t.lat-a)*111)*1.45;return {km:Math.round(km/5)*5,h:Math.max(.5,Math.round(km/70*2)/2)}};
const dn=d=>['','קל','בינוני','קשה'][d];
const strip=(m,now=M)=>`<div class="months">${m.map((v,i)=>`<i class="c${v}${i===now?' now':''}" title="${MFULL[i]}"></i>`).join('')}</div>`;
const labs=`<div class="mlab">${MN.map(x=>`<span>${x}</span>`).join('')}</div>`;
const tags=t=>`<div class="tags">${t.tags.map(k=>`<span class="tag">${ic(k)}${TAGN[k]}</span>`).join('')}${t.fam?'<span class="tag">מתאים לילדים</span>':''}</div>`;
const why=t=>summer?t.why.s:t.why.w;
const score=(t,f)=>t.m[M]*3+t.b-drive(t,f).h*1.2;
const byId=id=>T.find(x=>x.id===id);

/* ויקיפדיה: תקציר, קואורדינטות ותמונות עם קרדיט. נטען בדפדפן, נשמר בזיכרון ובדפדפן ליום. */
const WAPI='https://he.wikipedia.org/w/api.php?format=json&formatversion=2&origin=*&action=query&redirects=1&';
const cache={};
function wiki(t){
 if(cache[t.id])return cache[t.id];
 const hit=store.get('wk-'+t.id,null);
 if(hit&&Date.now()-hit.at<864e5)return cache[t.id]=Promise.resolve(hit);
 const ti=encodeURIComponent(t.wiki);
 return cache[t.id]=Promise.all([
  fetch(WAPI+'prop=extracts|pageimages|coordinates&exintro=1&explaintext=1&piprop=name&titles='+ti).then(r=>r.json()),
  fetch(WAPI+'generator=images&gimlimit=60&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=1600&titles='+ti).then(r=>r.json())
 ]).then(([a,b])=>{
  const p=(a.query&&a.query.pages||[])[0]||{};
  const lead=p.pageimage?'קובץ:'+p.pageimage.replace(/_/g,' '):'';
  let imgs=((b.query&&b.query.pages)||[]).map(q=>{const ii=(q.imageinfo||[])[0];if(!ii)return null;const em=ii.extmetadata||{};
   return {title:q.title,src:ii.thumburl||ii.url,w:ii.width,h:ii.height,mime:ii.mime,page:ii.descriptionurl,
    artist:txt(em.Artist&&em.Artist.value),lic:txt(em.LicenseShortName&&em.LicenseShortName.value),desc:txt(em.ImageDescription&&em.ImageDescription.value).slice(0,140)}}).filter(Boolean)
   .filter(i=>/jpe?g/i.test(i.mime)&&i.w>=1000&&i.w>=i.h*1.1&&!/map|מפה|logo|סמל|flag|דגל|plan|תרשים|diagram/i.test(i.title));
  imgs.sort((x,y)=>(y.title.replace(/^[^:]+:/,'')===lead.replace(/^[^:]+:/,''))-(x.title.replace(/^[^:]+:/,'')===lead.replace(/^[^:]+:/,'')));
  const co=(p.coordinates||[])[0];
  const out={at:Date.now(),title:p.title||t.wiki,extract:p.extract||'',imgs:imgs.slice(0,8),lat:co&&co.lat,lon:co&&co.lon};
  store.set('wk-'+t.id,out);return out;
 }).catch(()=>({imgs:[],extract:''}));
}
const credit=i=>i?`צילום: ${esc(i.artist||'לא צוין')} · ${esc(i.lic||'')} · <a href="${esc(i.page)}" target="_blank" rel="noopener">ויקישיתוף</a>`:'';
function fillPhoto(el,t,crEl){wiki(t).then(w=>{const i=w.imgs[0];if(!i||!el.isConnected)return;el.style.backgroundImage=`url("${encodeURI(decodeURI(i.src))}")`;if(crEl)crEl.innerHTML=credit(i)})}

/* דף הבית: מה בא לך, והמלצה לשבת */
let mood=store.get('shabbat-mood','all');
function week(){
 const f=$('#from').value,fam=$('#who').value==='family';
 const base=T.filter(t=>(!fam||t.fam)&&t.m[M]>0);
 const cnt=k=>base.filter(t=>t.tags.includes(k)).length;
 $('#moods').innerHTML=`<span class="q">מה בא לך השבת?</span><button class="${mood==='all'?'on':''}" data-mood="all">${ic('all')}הכול <span class="cnt">${base.length}</span></button><span class="sep"></span>`+
  Object.keys(TAGN).map(k=>`<button class="${mood===k?'on':''}" data-mood="${k}">${ic(k)}${TAGN[k]} <span class="cnt">${cnt(k)}</span></button>`).join('');
 const list=base.filter(t=>mood==='all'||t.tags.includes(mood)).sort((a,b)=>score(b,f)-score(a,f));
 const peak=list.filter(t=>t.m[M]===3).length;
 $('#wkTitle').textContent=mood==='all'?`שבת ${satTxt}: ${peak} מסלולים בשיא העונה`:`שבת ${satTxt}: ${list.length} מסלולי ${TAGN[mood]}, ${peak} בשיא`;
 $('#wkSub').textContent=`${MFULL[M]}. ההמלצה מחושבת לפי העונה, היופי וזמן הנסיעה מ${FROM[f][2]} (הערכה).`;
 const t=list[0];
 if(!t){$('#hero').innerHTML='<div class="hero"><div class="body"><h2>אין מסלול מתאים החודש</h2><p>נסו נושא אחר, או "הכול".</p></div></div>';$('#runners').innerHTML='';return}
 const dr=drive(t,f),sv=saved.includes(t.id);
 $('#hero').innerHTML=`<div class="hero"><div class="photo" id="hPhoto"></div><div class="body">
 <p class="credit" id="hCr"></p><p class="mute small" style="margin:6px 0 0">ההמלצה לשבת הזו · ${esc(t.r)}</p><h2>${esc(t.n)}</h2>
 <p style="margin:0 0 6px"><span class="mark"><b>למה עכשיו:</b> ${esc(why(t))}</span></p><p style="margin:0">${esc(t.story[0].t)}</p>
 <div class="stats"><div><span class="num">${t.km}</span><span>ק"מ</span></div><div><span class="num">${t.h}</span><span>שעות הליכה</span></div><div><span class="num">${dn(t.d)}</span><span>קושי</span></div><div><span class="num">${dr.h}</span><span>שעות נסיעה</span></div></div>
 <p class="small mute" style="margin:0">מתי נכון לטייל</p>${strip(t.m)}${labs}
 <div class="cta" style="margin-top:14px"><button class="on" data-go="trail-${t.id}">לדף המסלול: לוויין, צילומים וסיפור</button><button data-save="${t.id}" class="${sv?'on':''}">${sv?'שמור לשבת':'שמירה לשבת'}</button></div></div></div>`;
 fillPhoto($('#hPhoto'),t,$('#hCr'));
 $('#runners').innerHTML=`<h3>עוד אפשרויות</h3>`+list.slice(1,5).map(c=>`<button class="card" data-go="trail-${c.id}"><div class="photo" data-ph="${c.id}"></div><div><h3>${esc(c.n)}</h3><span class="small mute">${esc(c.r)} · <span class="num">${c.km}</span> ק"מ · ${dn(c.d)} · <span class="num">${drive(c,f).h}</span> ש' נסיעה</span><p class="small" style="margin:4px 0">${esc(why(c))}</p>${strip(c.m)}</div></button>`).join('')+
 `<p class="small mute">${saved.length?'שמרת לשבת: '+saved.map(id=>esc((byId(id)||{}).n)).join(', '):'עוד לא שמרת מסלול לשבת.'}</p>
 <p class="small mute">נתוני המסלולים: הערכה ראשונית. לפני יציאה בודקים שעות פתיחה, הזמנה מראש ומזג אוויר.</p>`;
 document.querySelectorAll('[data-ph]').forEach(el=>fillPhoto(el,byId(el.dataset.ph)));
}

/* מפת העונות */
let mm=M,pick=null,lmap=null,mlayers={},marks=[],ml='map';
const COL=['#d9ddd5','#b5d6a6','#6aa857','#2f6b2a'];
const tiles={
 map:()=>L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,className:'gray',attribution:'&copy; תורמי OpenStreetMap'}),
 sat:()=>L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,attribution:'צילום לוויין: Esri, Maxar, Earthstar Geographics'}),
 trails:()=>L.tileLayer('https://tile.waymarkedtrails.org/hiking/{z}/{x}/{y}.png',{maxZoom:18,opacity:.85,attribution:'שבילים: <a href="https://hiking.waymarkedtrails.org">Waymarked Trails</a> (OSM)'})
};
function map(){
 $('#mapTitle').textContent=`ב${MFULL[mm]}: ${T.filter(t=>t.m[mm]===3).length} מסלולים בשיא`;
 $('#slider').innerHTML=MN.map((x,i)=>`<button class="${i===mm?'on':''}" data-m="${i}">${x}</button>`).join('');
 document.querySelectorAll('[data-ml]').forEach(b=>b.classList.toggle('on',b.dataset.ml===ml));
 if(!window.L){$('#lmap').textContent='המפה לא נטענה. בדקו חיבור לרשת.';return}
 if(!lmap){lmap=L.map('lmap',{scrollWheelZoom:false,zoomSnap:.25}).fitBounds([[29.5,34.3],[33.35,35.9]]);
  mlayers.map=tiles.map();mlayers.sat=tiles.sat();mlayers.map.addTo(lmap);
  marks=T.map(t=>L.circleMarker([t.lat,t.lon],{radius:9,weight:1.5,color:'#141614',fillOpacity:1}).addTo(lmap).on('click',()=>{pick=t.id;map()}).bindTooltip(t.n,{direction:'left'}));}
 Object.entries(mlayers).forEach(([k,l])=>{if(k===ml)l.addTo(lmap);else lmap.removeLayer(l)});
 marks.forEach((mk,i)=>{const t=T[i],v=t.m[mm];mk.setStyle({fillColor:COL[v],radius:v===3?11:v===2?9:6,weight:t.id===pick?4:1.5})});
 setTimeout(()=>lmap.invalidateSize(),50);
 const t=byId(pick);
 $('#mapPick').innerHTML=t?`<button class="card" data-go="trail-${t.id}"><div class="photo" id="mpPh"></div><div><h3>${esc(t.n)}</h3><span class="small mute">${esc(t.r)} · <span class="num">${t.km}</span> ק"מ · ${dn(t.d)}</span><p class="small" style="margin:4px 0">${esc(t.see)}</p>${strip(t.m,mm)}<span class="small"><b>לדף המסלול</b></span></div></button>`:'<p class="mute small">לחיצה על נקודה פותחת את המסלול.</p>';
 if(t)fillPhoto($('#mpPh'),t);
}

/* דף מסלול */
let tmap=null,from='week';
function trail(id){
 const t=byId(id);if(!t)return go('week');
 const i=T.indexOf(t),prev=T[(i+T.length-1)%T.length],next=T[(i+1)%T.length];
 const f=$('#from').value,dr=drive(t,f),sv=saved.includes(t.id);
 const backName={week:'השבת הזו',map:'מפת העונות'}[from]||'השבת הזו';
 $('#trail').innerHTML=`<div class="photo thero" id="tHero"><button class="back" data-go="${from}">חזרה אל: ${backName}</button>
 <div class="in"><p style="margin:0;opacity:.85">${esc(t.r)} · <span class="num">${t.km}</span> ק"מ · ${dn(t.d)}</p><h1>${esc(t.n)}</h1>
 <span class="mark"><b>למה עכשיו:</b> ${esc(why(t))}</span></div><span class="cr" id="tCr"></span></div>
 <div class="twrap"><div class="tgrid">
  <div class="story"><h2 style="margin-bottom:16px">סיפור המקום</h2>
   ${t.story.map(s=>`<p>${esc(s.t)} <span class="lv">${esc(s.lv)}</span></p>`).join('')}
   <blockquote id="tWiki"><span class="mute small">טוען מהאנציקלופדיה...</span></blockquote>
   <h3 style="margin-top:26px">מה רואים</h3><p>${esc(t.see)}</p>${tags(t)}
  </div>
  <div>
   <div class="layers"><button class="on" data-tl="sat">לוויין</button><button data-tl="map">מפה</button></div>
   <div class="tmap" id="tmap" role="region" aria-label="תמונת לוויין של המסלול"></div>
   <p class="small mute" style="margin:4px 0 0">הקווים הצבעוניים הם שבילים מסומנים מ-OpenStreetMap. הנקודה: אזור המסלול, לא נקודת ההתחלה המדויקת.</p>
   <div class="stats" style="background:var(--soft);padding:8px"><div><span class="num">${t.km}</span><span>ק"מ</span></div><div><span class="num">${t.h}</span><span>שעות</span></div><div><span class="num">${dn(t.d)}</span><span>קושי</span></div><div><span class="num">${dr.h}</span><span>ש' נסיעה</span></div></div>
   <p class="small mute" style="margin:0">מתי נכון לטייל</p>${strip(t.m)}${labs}
   <p class="small" style="margin-top:12px"><b>יופי:</b> <span class="num">${t.b}</span> מתוך 5 <span class="lv">פרשנות</span><br><b>נתוני אורך, זמן וקושי:</b> <span class="lv">הערכה, לאימות</span></p>
   <p class="small mute">לפני יציאה: שעות פתיחה, הזמנה מראש בסופי שבוע, אזהרות שיטפון וחום. במדבר: לפחות 3 ליטר מים לאדם.</p>
   <div class="cta"><button data-save="${t.id}" class="${sv?'on':''}">${sv?'שמור לשבת':'שמירה לשבת'}</button><a href="https://www.google.com/maps/dir/?api=1&destination=${t.lat},${t.lon}" target="_blank" rel="noopener"><button tabindex="-1">ניווט לאזור</button></a></div>
  </div></div>
  <div class="galbar"><h2>צילומים</h2><div class="cta"><button data-gal="1" aria-label="הקודם">הקודם</button><button data-gal="-1" aria-label="הבא">הבא</button></div></div>
  <div class="gal" id="tGal"><p class="mute small">טוען צילומים...</p></div>
  <div class="pn"><button data-go="trail-${prev.id}">הקודם: ${esc(prev.n)}</button><button data-go="trail-${next.id}">הבא: ${esc(next.n)}</button></div>
 </div>`;
 // מפת לוויין
 if(tmap){tmap.remove();tmap=null}
 if(window.L){tmap=L.map('tmap',{scrollWheelZoom:false}).setView([t.lat,t.lon],14);
  const layers={sat:tiles.sat(),map:tiles.map()};layers.sat.addTo(tmap);tiles.trails().addTo(tmap);
  const mk=L.circleMarker([t.lat,t.lon],{radius:9,color:'#fff',weight:3,fillColor:'#2f6b2a',fillOpacity:1}).addTo(tmap);
  tmap._sw=k=>{Object.entries(layers).forEach(([n,l])=>{if(n===k)l.addTo(tmap).bringToBack();else tmap.removeLayer(l)})};
  setTimeout(()=>tmap&&tmap.invalidateSize(),60);
  wiki(t).then(w=>{if(tmap&&w.lat&&Math.abs(w.lat-t.lat)<.08&&Math.abs(w.lon-t.lon)<.08){mk.setLatLng([w.lat,w.lon]);tmap.setView([w.lat,w.lon],14)}});
 }
 wiki(t).then(w=>{
  if(!$('#tGal'))return;
  const h=w.imgs[0];
  if(h){$('#tHero').style.backgroundImage=`url("${encodeURI(decodeURI(h.src))}")`;$('#tCr').innerHTML=credit(h)}
  const ex=(w.extract||'').split('\n')[0].slice(0,420);
  $('#tWiki').innerHTML=ex?`${esc(ex)}${w.extract.length>ex.length?'...':''}<footer>מתוך הערך "<a href="https://he.wikipedia.org/wiki/${encodeURIComponent(w.title)}" target="_blank" rel="noopener">${esc(w.title)}</a>" בוויקיפדיה <span class="lv">עובדה, מקור</span></footer>`:'<span class="mute small">התקציר מוויקיפדיה לא נטען.</span>';
  $('#tGal').innerHTML=w.imgs.length?w.imgs.map(i=>`<figure><img loading="lazy" src="${esc(i.src)}" alt="${esc(i.desc||t.n)}"><figcaption>${credit(i)}</figcaption></figure>`).join(''):'<p class="mute small">לא נמצאו צילומים בערך. אפשר להוסיף צילומים משלכם בשלב הבא.</p>';
 });
}

const PAGES=['cover','open','week','map','spec'];
function go(p){
 const cur=(location.hash.slice(1)||'cover');
 if(p.startsWith('trail-')){if(!cur.startsWith('trail-'))from=PAGES.includes(cur)?cur:'week';}
 else if(!PAGES.includes(p))p='cover';
 const pg=p.startsWith('trail-')?'trail':p;
 document.querySelectorAll('.page').forEach(e=>e.classList.toggle('show',e.id===pg));
 document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('on',b.dataset.go===p));
 if(location.hash.slice(1)!==p)history.pushState(null,'','#'+p);
 if(p==='week')week();if(p==='map')requestAnimationFrame(map);if(pg==='trail')trail(p.slice(6));
 window.scrollTo(0,0);requestAnimationFrame(()=>window.scrollTo(0,0));
}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-go],[data-save],[data-m],[data-mood],[data-ml],[data-tl],[data-gal]');if(!el)return;
 const d=el.dataset;
 if(d.go)go(d.go);
 else if(d.save){saved=saved.includes(d.save)?saved.filter(x=>x!==d.save):[...saved,d.save];store.set('shabbat-saved',saved);el.classList.toggle('on');el.textContent=el.classList.contains('on')?'שמור לשבת':'שמירה לשבת';if($('#week').classList.contains('show'))week()}
 else if(d.m){mm=+d.m;map()}
 else if(d.mood){mood=d.mood;store.set('shabbat-mood',mood);week()}
 else if(d.ml){ml=d.ml;map()}
 else if(d.tl){document.querySelectorAll('[data-tl]').forEach(b=>b.classList.toggle('on',b===el));tmap&&tmap._sw(d.tl)}
 else if(d.gal){const g=$('#tGal');g.scrollBy({left:(+d.gal)*g.clientWidth*.8,behavior:'smooth'})}
});
document.addEventListener('keydown',e=>{if($('#map').classList.contains('show')&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){mm=(mm+(e.key==='ArrowLeft'?1:11))%12;map()}});
$('#from').addEventListener('change',week);$('#who').addEventListener('change',week);
window.addEventListener('popstate',()=>go(location.hash.slice(1)||'cover'));
go(location.hash.slice(1)||'cover');
}
