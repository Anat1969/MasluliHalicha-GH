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

/* מנוע מפה אחד לשתי המפות: MapLibre, שכבות, תלת־ממד וסרגל כפתורים אחיד */
const COL=['#d9ddd5','#b5d6a6','#6aa857','#2f6b2a'];
const SRC={
 osm:{type:'raster',tiles:['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],tileSize:256,maxzoom:19,attribution:'© תורמי OpenStreetMap'},
 sat:{type:'raster',tiles:['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],tileSize:256,maxzoom:19,attribution:'לוויין: Esri, Maxar, Earthstar Geographics'},
 trails:{type:'raster',tiles:['https://tile.waymarkedtrails.org/hiking/{z}/{x}/{y}.png'],tileSize:256,maxzoom:18,attribution:'שבילים: Waymarked Trails'},
 dem:{type:'raster-dem',tiles:['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],encoding:'terrarium',tileSize:256,maxzoom:15,attribution:'גובה: Terrain Tiles'}
};
const SV=d=>`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const MI={in:SV('<path d="M12 5v14M5 12h14"/>'),out:SV('<path d="M5 12h14"/>'),n:SV('<path d="m6 15 6-6 6 6"/>'),s:SV('<path d="m6 9 6 6 6-6"/>'),
 w:SV('<path d="m15 6-6 6 6 6"/>'),e:SV('<path d="m9 6 6 6-6 6"/>'),home:SV('<circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>'),
 rl:SV('<path d="M4 12a8 8 0 1 0 2.3-5.7"/><path d="M4 4v4h4"/>'),rr:SV('<path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v4h-4"/>'),
 north:SV('<path d="m12 3 4 9h-8z" fill="currentColor"/><path d="m8 12 4 9 4-9"/>'),full:SV('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>')};
const B=(k,t,cls='')=>`<button data-mc="${k}" class="${cls}" title="${t}" aria-label="${t}">${MI[k]||t}</button>`;
const CTL=`<div class="mctl" role="toolbar" aria-label="כלי מפה">
 <div class="mg">${B('in','הגדלה')}${B('out','הקטנה')}</div>
 <div class="mg pad"><span></span>${B('n','הזזה צפונה')}<span></span>${B('w','הזזה מערבה')}${B('home','חזרה למרכז')}${B('e','הזזה מזרחה')}<span></span>${B('s','הזזה דרומה')}<span></span></div>
 <div class="mg">${`<button data-mc="3d" class="txt" title="תלת־ממד: הטיה ועומק של השטח" aria-label="תלת־ממד: הטיה ועומק של השטח">תלת־ממד</button>`}${B('rl','סיבוב נגד כיוון השעון')}${B('rr','סיבוב עם כיוון השעון')}${B('north','צפון למעלה, ביטול הטיה','cmp')}</div>
 <div class="mg">${B('full','מסך מלא')}</div></div>
 <div class="mbase" role="group" aria-label="סוג מפה"><button data-mc="osm">מפה</button><button data-mc="sat">לוויין</button></div>`;
const LOC={'CooperativeGesturesHandler.WindowsHelpText':'להגדלה ולהקטנה: Ctrl וגלגלת, או הכפתורים','CooperativeGesturesHandler.MacHelpText':'להגדלה ולהקטנה: Cmd וגלגלת, או הכפתורים','CooperativeGesturesHandler.MobileHelpText':'הזיזו את המפה בשתי אצבעות'};
function makeMap(box,o){
 if(!window.maplibregl){box.innerHTML='<p class="mute small" style="padding:20px">המפה לא נטענה. בדקו חיבור לרשת.</p>';return null}
 box.innerHTML='<div class="mcanvas"></div>'+CTL;box.querySelectorAll('.mbase button').forEach(x=>x.classList.toggle('on',x.dataset.mc===(o.base||'osm')));
 const style={version:8,sources:{osm:SRC.osm,sat:SRC.sat,dem:SRC.dem,hill:{...SRC.dem},...(o.trails?{trails:SRC.trails}:{})},layers:[
  {id:'osm',type:'raster',source:'osm',layout:{visibility:o.base==='sat'?'none':'visible'},paint:{'raster-saturation':-1,'raster-contrast':-.08}},
  {id:'hill',type:'hillshade',source:'hill',layout:{visibility:o.base==='sat'?'none':'visible'},paint:{'hillshade-exaggeration':.3,'hillshade-shadow-color':'#2c2f2a','hillshade-highlight-color':'#ffffff'}},
  {id:'sat',type:'raster',source:'sat',layout:{visibility:o.base==='sat'?'visible':'none'}},
  ...(o.trails?[{id:'trails',type:'raster',source:'trails',paint:{'raster-opacity':.9}}]:[])]};
 const opt={container:box.querySelector('.mcanvas'),style,maxPitch:75,cooperativeGestures:true,attributionControl:{compact:true},locale:LOC};
 if(o.bounds){opt.bounds=o.bounds;opt.fitBoundsOptions={padding:30}}else{opt.center=o.center;opt.zoom=o.zoom}
 const m=new maplibregl.Map(opt);
 let base=o.base||'osm',d3=false;
 const setBase=b=>{base=b;const ok=m.isStyleLoaded();if(!ok)return m.once('load',()=>setBase(b));
  m.setLayoutProperty('osm','visibility',b==='osm'?'visible':'none');m.setLayoutProperty('hill','visibility',b==='osm'?'visible':'none');m.setLayoutProperty('sat','visibility',b==='sat'?'visible':'none');
  box.querySelectorAll('.mbase button').forEach(x=>x.classList.toggle('on',x.dataset.mc===b))};
 const home=()=>o.bounds?m.fitBounds(o.bounds,{padding:30,pitch:d3?60:0,bearing:0}):m.flyTo({center:m._home||o.center,zoom:o.zoom,pitch:d3?60:0,bearing:0});
 const cmp=box.querySelector('[data-mc="north"] svg');m.on('rotate',()=>{cmp.style.transform=`rotate(${-m.getBearing()}deg)`});
 const exitFull=()=>{box.classList.remove('mfull');document.body.classList.remove('noscroll');setTimeout(()=>m.resize(),30)};
 box.addEventListener('click',e=>{const b=e.target.closest('[data-mc]');if(!b)return;e.stopPropagation();const k=b.dataset.mc,W=m.getContainer().clientWidth,H=m.getContainer().clientHeight;
  ({in:()=>m.zoomIn(),out:()=>m.zoomOut(),n:()=>m.panBy([0,-H/3]),s:()=>m.panBy([0,H/3]),w:()=>m.panBy([-W/3,0]),e:()=>m.panBy([W/3,0]),home,
   rl:()=>m.easeTo({bearing:m.getBearing()+30}),rr:()=>m.easeTo({bearing:m.getBearing()-30}),
   north:()=>{if(d3){d3=false;m.setTerrain(null);box.querySelector('[data-mc="3d"]').classList.remove('on')}m.easeTo({bearing:0,pitch:0})},
   '3d':()=>{d3=!d3;b.classList.toggle('on',d3);if(d3){m.setTerrain({source:'dem',exaggeration:1.6});m.easeTo({pitch:62,bearing:m.getBearing()||-25,zoom:Math.max(m.getZoom(),o.zoom3d||m.getZoom()),duration:1400})}else{m.easeTo({pitch:0,bearing:0});m.setTerrain(null)}},
   full:()=>{if(box.classList.contains('mfull'))exitFull();else{box.classList.add('mfull');document.body.classList.add('noscroll');setTimeout(()=>m.resize(),30)}},
   osm:()=>setBase('osm'),sat:()=>setBase('sat')})[k]?.()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&box.classList.contains('mfull'))exitFull()});
 m.on('load',()=>{setBase(base);const at=box.querySelector('.maplibregl-ctrl-attrib');if(at&&box.clientWidth<700)at.classList.remove('maplibregl-compact-show')});
 return m;
}

/* מפת העונות */
let mm=M,pick=null,smap=null;
const fc=()=>({type:'FeatureCollection',features:T.map(t=>({type:'Feature',properties:{id:t.id,n:t.n,v:t.m[mm],sel:t.id===pick},geometry:{type:'Point',coordinates:[t.lon,t.lat]}}))});
function map(){
 $('#mapTitle').textContent=`ב${MFULL[mm]}: ${T.filter(t=>t.m[mm]===3).length} מסלולים בשיא`;
 $('#slider').innerHTML=MN.map((x,i)=>`<button class="${i===mm?'on':''}" data-m="${i}">${x}</button>`).join('');
 if(!smap){smap=makeMap($('#lmap'),{bounds:[[34.25,29.45],[35.95,33.35]],base:'osm',zoom3d:7.6});
  if(smap)smap.on('load',()=>{
   smap.addSource('pts',{type:'geojson',data:fc()});
   smap.addLayer({id:'pts',type:'circle',source:'pts',paint:{'circle-radius':['match',['get','v'],3,11,2,9,6],
    'circle-color':['match',['get','v'],0,COL[0],1,COL[1],2,COL[2],COL[3]],'circle-stroke-color':'#141614','circle-stroke-width':['case',['get','sel'],4,1.5],'circle-pitch-alignment':'map'}});
   const pop=new maplibregl.Popup({closeButton:false,closeOnClick:false,offset:12});
   smap.on('mouseenter','pts',e=>{smap.getCanvas().style.cursor='pointer';const f=e.features[0];pop.setLngLat(f.geometry.coordinates).setText(f.properties.n).addTo(smap)});
   smap.on('mouseleave','pts',()=>{smap.getCanvas().style.cursor='';pop.remove()});
   smap.on('click','pts',e=>{pick=e.features[0].properties.id;map()});
  });}
 if(smap){if(smap.getSource('pts'))smap.getSource('pts').setData(fc());setTimeout(()=>smap.resize(),40)}
 const t=byId(pick);
 $('#mapPick').innerHTML=t?`<button class="card" data-go="trail-${t.id}"><div class="photo" id="mpPh"></div><div><h3>${esc(t.n)}</h3><span class="small mute">${esc(t.r)} · <span class="num">${t.km}</span> ק"מ · ${dn(t.d)}</span><p class="small" style="margin:4px 0">${esc(t.see)}</p>${strip(t.m,mm)}<span class="small"><b>לדף המסלול</b></span></div></button>`:'<p class="mute small">לחיצה על נקודה פותחת את המסלול. כפתורי המפה: הגדלה, הקטנה, הזזה, תלת־ממד, סיבוב ומסך מלא.</p>';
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
   <h2 style="margin-bottom:12px">במספרים</h2>
   <div class="stats" style="background:var(--soft);padding:8px"><div><span class="num">${t.km}</span><span>ק"מ</span></div><div><span class="num">${t.h}</span><span>שעות</span></div><div><span class="num">${dn(t.d)}</span><span>קושי</span></div><div><span class="num">${dr.h}</span><span>ש' נסיעה</span></div></div>
   <p class="small mute" style="margin:0">מתי נכון לטייל</p>${strip(t.m)}${labs}
   <p class="small" style="margin-top:12px"><b>יופי:</b> <span class="num">${t.b}</span> מתוך 5 <span class="lv">פרשנות</span><br><b>נתוני אורך, זמן וקושי:</b> <span class="lv">הערכה, לאימות</span></p>
   <p class="small mute">לפני יציאה: שעות פתיחה, הזמנה מראש בסופי שבוע, אזהרות שיטפון וחום. במדבר: לפחות 3 ליטר מים לאדם.</p>
   <div class="cta"><button data-save="${t.id}" class="${sv?'on':''}">${sv?'שמור לשבת':'שמירה לשבת'}</button><a href="https://www.google.com/maps/dir/?api=1&destination=${t.lat},${t.lon}" target="_blank" rel="noopener"><button tabindex="-1">ניווט לאזור</button></a></div>
  </div></div></div>
 <section class="tband"><div class="twrap tbhead"><h2>השטח</h2><p class="small mute">לוויין עם השבילים המסומנים (הקווים הצבעוניים, מ-OpenStreetMap). הנקודה היא אזור המסלול, לא נקודת ההתחלה המדויקת. נסו את "תלת־ממד".</p></div>
  <div class="mbox tmapbox" id="tmap" role="region" aria-label="מפת השטח של המסלול"></div></section>
 <div class="twrap">
  <div class="galbar" style="margin-top:0"><h2>צילומים</h2><div class="cta"><button data-gal="1" aria-label="הקודם">הקודם</button><button data-gal="-1" aria-label="הבא">הבא</button></div></div>
  <div class="gal" id="tGal"><p class="mute small">טוען צילומים...</p></div>
  <div class="pn"><button data-go="trail-${prev.id}">הקודם: ${esc(prev.n)}</button><button data-go="trail-${next.id}">הבא: ${esc(next.n)}</button></div>
 </div>`;
 // מפת השטח
 if(tmap){tmap.remove();tmap=null}
 tmap=makeMap($('#tmap'),{center:[t.lon,t.lat],zoom:14,base:'sat',trails:true,zoom3d:14});
 if(tmap)tmap.on('load',()=>{
  tmap.addSource('pt',{type:'geojson',data:{type:'Point',coordinates:[t.lon,t.lat]}});
  tmap.addLayer({id:'pt',type:'circle',source:'pt',paint:{'circle-radius':9,'circle-color':'#2f6b2a','circle-stroke-color':'#fff','circle-stroke-width':3,'circle-pitch-alignment':'map'}});
  wiki(t).then(w=>{if(tmap&&w.lat&&Math.abs(w.lat-t.lat)<.08&&Math.abs(w.lon-t.lon)<.08){tmap._home=[w.lon,w.lat];tmap.getSource('pt')&&tmap.getSource('pt').setData({type:'Point',coordinates:[w.lon,w.lat]});tmap.jumpTo({center:[w.lon,w.lat]})}});
 });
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
 const el=e.target.closest('[data-go],[data-save],[data-m],[data-mood],[data-gal]');if(!el)return;
 const d=el.dataset;
 if(d.go)go(d.go);
 else if(d.save){saved=saved.includes(d.save)?saved.filter(x=>x!==d.save):[...saved,d.save];store.set('shabbat-saved',saved);el.classList.toggle('on');el.textContent=el.classList.contains('on')?'שמור לשבת':'שמירה לשבת';if($('#week').classList.contains('show'))week()}
 else if(d.m){mm=+d.m;map()}
 else if(d.mood){mood=d.mood;store.set('shabbat-mood',mood);week()}
 else if(d.gal){const g=$('#tGal');g.scrollBy({left:(+d.gal)*g.clientWidth*.8,behavior:'smooth'})}
});
document.addEventListener('keydown',e=>{if($('#map').classList.contains('show')&&!e.target.closest('.mbox')&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){mm=(mm+(e.key==='ArrowLeft'?1:11))%12;map()}});
$('#from').addEventListener('change',week);$('#who').addEventListener('change',week);
window.addEventListener('popstate',()=>go(location.hash.slice(1)||'cover'));
go(location.hash.slice(1)||'cover');
}
