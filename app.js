
const TH_PROVINCES=['กรุงเทพมหานคร','กระบี่','กาญจนบุรี','กาฬสินธุ์','กำแพงเพชร','ขอนแก่น','จันทบุรี','ฉะเชิงเทรา','ชลบุรี','ชัยนาท','ชัยภูมิ','ชุมพร','เชียงราย','เชียงใหม่','ตรัง','ตราด','ตาก','นครนายก','นครปฐม','นครพนม','นครราชสีมา','นครศรีธรรมราช','นครสวรรค์','นนทบุรี','นราธิวาส','น่าน','บึงกาฬ','บุรีรัมย์','ปทุมธานี','ประจวบคีรีขันธ์','ปราจีนบุรี','ปัตตานี','พระนครศรีอยุธยา','พะเยา','พังงา','พิจิตร','พิษณุโลก','เพชรบุรี','เพชรบูรณ์','แพร่','ภูเก็ต','มหาสารคาม','มุกดาหาร','แม่ฮ่องสอน','ยโสธร','ยะลา','ร้อยเอ็ด','ระนอง','ระยอง','ราชบุรี','ลพบุรี','ลำปาง','ลำพูน','เลย','ศรีสะเกษ','สกลนคร','สงขลา','สตูล','สมุทรปราการ','สมุทรสงคราม','สมุทรสาคร','สระแก้ว','สระบุรี','สิงห์บุรี','สุโขทัย','สุพรรณบุรี','สุราษฎร์ธานี','สุรินทร์','หนองคาย','หนองบัวลำภู','อ่างทอง','อำนาจเจริญ','อุดรธานี','อุตรดิตถ์','อุทัยธานี','อุบลราชธานี'];
const GEO_URL='https://cdn.jsdelivr.net/gh/GeoThai/data@v2026.12.7/json/';
let geo={provinces:[],districts:[],subdistricts:[]};
async function loadGeoData(){
  const key='bee-bio-th-admin-v2026-12-7';
  try{const cached=JSON.parse(localStorage.getItem(key)||'null');if(cached?.provinces?.length&&cached?.districts?.length&&cached?.subdistricts?.length)geo=cached}catch{}
  if(!geo.provinces.length||!geo.districts.length||!geo.subdistricts.length){
    const [p,d,t]=await Promise.all(['provinces.json','districts.json','subdistricts.json'].map(async f=>{const r=await fetch(GEO_URL+f,{cache:'force-cache'});if(!r.ok)throw new Error('โหลดฐานข้อมูลพื้นที่ไม่สำเร็จ');return r.json()}));
    geo={provinces:p,districts:d,subdistricts:t};try{localStorage.setItem(key,JSON.stringify(geo))}catch{}
  }
}
function optionMarkup(items,placeholder){return `<option value="">${placeholder}</option>`+items.map(x=>`<option value="${x.code}">${x.name_th}</option>`).join('')}
function setupAreaCascade(prefix){
 const province=$('#'+prefix+'Province'),district=$('#'+prefix+'District'),sub=$('#'+prefix+'Subdistrict');if(!province||!district||!sub)return;
 province.innerHTML=optionMarkup(geo.provinces,'-- เลือกจังหวัด --');district.innerHTML='<option value="">-- เลือกอำเภอ --</option>';sub.innerHTML='<option value="">-- เลือกตำบล --</option>';district.disabled=sub.disabled=true;
 province.addEventListener('change',()=>{const pc=province.value;district.innerHTML=optionMarkup(geo.districts.filter(x=>String(x.province_code)===String(pc)).sort((a,b)=>a.name_th.localeCompare(b.name_th,'th')),'-- เลือกอำเภอ --');district.disabled=!pc;sub.innerHTML='<option value="">-- เลือกตำบล --</option>';sub.disabled=true});
 district.addEventListener('change',()=>{const dc=district.value;sub.innerHTML=optionMarkup(geo.subdistricts.filter(x=>String(x.district_code)===String(dc)).sort((a,b)=>a.name_th.localeCompare(b.name_th,'th')),'-- เลือกตำบล --');sub.disabled=!dc});
}
async function initProvinceOptions(){try{await loadGeoData();['survey','registry'].forEach(setupAreaCascade)}catch(e){['surveyProvince','registryProvince'].forEach(id=>{const el=$('#'+id);if(el)el.innerHTML='<option value="">ไม่สามารถโหลดรายการพื้นที่ กรุณาเชื่อมต่ออินเทอร์เน็ต</option>'});toast('ไม่สามารถโหลดฐานข้อมูลจังหวัด/อำเภอ/ตำบลได้ กรุณาเชื่อมต่ออินเทอร์เน็ตครั้งแรก')}}
function selectedArea(prefix){const p=$('#'+prefix+'Province'),d=$('#'+prefix+'District'),t=$('#'+prefix+'Subdistrict');return {province:p?.selectedOptions[0]?.textContent||'',provinceCode:p?.value||'',district:d?.selectedOptions[0]?.textContent||'',districtCode:d?.value||'',subdistrict:t?.selectedOptions[0]?.textContent||'',subdistrictCode:t?.value||''}}
function placeLabel(x){return [x.subdistrict||'',x.district||'',x.province||''].filter(Boolean).join(' / ')||x.site||x.location||''}

const DB='bee-bio-data-v1',STORE='records',REGISTRY='registry',SYNC_QUEUE='syncQueue',CONFLICTS='conflicts',AUDIT='auditTrail',EXTERNAL_IMPORTS='externalObservations';let db,user=null,rows=[],registryRows=[],reviewRows=[];const $=s=>document.querySelector(s),uid=()=>crypto.randomUUID?crypto.randomUUID():`${Date.now()}-${Math.random().toString(16).slice(2)}`,today=()=>new Date().toISOString().slice(0,10);
function openDB(){return new Promise((ok,no)=>{const r=indexedDB.open(DB,10);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains(STORE))r.result.createObjectStore(STORE,{keyPath:'id'});if(!r.result.objectStoreNames.contains(REGISTRY))r.result.createObjectStore(REGISTRY,{keyPath:'id'});if(!r.result.objectStoreNames.contains(REVIEWS))r.result.createObjectStore(REVIEWS,{keyPath:'id'});if(!r.result.objectStoreNames.contains(SYNC_QUEUE)){const q=r.result.createObjectStore(SYNC_QUEUE,{keyPath:'id'});q.createIndex('status','status',{unique:false});q.createIndex('createdAt','createdAt',{unique:false})}if(!r.result.objectStoreNames.contains(CONFLICTS)){const c=r.result.createObjectStore(CONFLICTS,{keyPath:'id'});c.createIndex('status','status',{unique:false})}if(!r.result.objectStoreNames.contains(AUDIT)){const a=r.result.createObjectStore(AUDIT,{keyPath:'id'});a.createIndex('occurredAt','occurredAt',{unique:false});a.createIndex('entity','entity',{unique:false});a.createIndex('actor','actor',{unique:false})};if(!r.result.objectStoreNames.contains(EXTERNAL_IMPORTS))r.result.createObjectStore(EXTERNAL_IMPORTS,{keyPath:'id'})};r.onsuccess=()=>{const conn=r.result;conn.onversionchange=()=>{conn.close();if(db===conn)db=null};ok(conn)};r.onerror=()=>no(r.error);r.onblocked=()=>no(new Error('ฐานข้อมูลกำลังถูกใช้งานจากแท็บอื่น กรุณาปิดแท็บ BEE BIO-DATA ที่เปิดซ้ำแล้วลองใหม่'))})}
async function ensureDB(){if(db&&typeof db.transaction==='function'&&db.objectStoreNames)return db;db=await openDB();return db}
function all(){return new Promise((ok,no)=>{const r=db.transaction(STORE).objectStore(STORE).getAll();r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
function allAudit(){return new Promise((ok,no)=>{const r=db.transaction(AUDIT).objectStore(AUDIT).getAll();r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
async function logAudit(action,entity,entityId,summary,before=null,after=null){if(!db||!db.objectStoreNames.contains(AUDIT))return;const item={id:uid(),action,entity,entityId:String(entityId||''),summary:String(summary||''),actor:user?.name||'ไม่ระบุผู้ใช้',organization:user?.org||'',occurredAt:new Date().toISOString(),before:before?JSON.parse(JSON.stringify(before)):null,after:after?JSON.parse(JSON.stringify(after)):null,source:'local-device'};await new Promise((ok,no)=>{const r=db.transaction(AUDIT,'readwrite').objectStore(AUDIT).add(item);r.onsuccess=()=>ok();r.onerror=()=>no(r.error)});return item}
function auditActionLabel(a){return ({create:'สร้างข้อมูล',update:'แก้ไขข้อมูล',delete:'ลบข้อมูล',review:'ตรวจสอบโดยผู้เชี่ยวชาญ',resolve:'จัดการ Conflict',sync:'จำลองซิงก์',import:'นำเข้าข้อมูล',login:'เข้าสู่ระบบ'})[a]||a}
function auditEntityLabel(e){return ({record:'ข้อมูลสำรวจ',registry:'ทะเบียนชนิดพันธุ์',review:'ผลผู้เชี่ยวชาญ',conflict:'ข้อมูลขัดแย้ง',sync:'คิวซิงก์',system:'ระบบ'})[e]||e}
async function renderAudit(){const list=$('#auditList');if(!list)return;const q=($('#auditSearch')?.value||'').trim().toLowerCase(),action=$('#auditAction')?.value||'all';const logs=(await allAudit()).sort((a,b)=>b.occurredAt.localeCompare(a.occurredAt)).filter(x=>(action==='all'||x.action===action)&&[x.actor,x.summary,x.entity,x.entityId].join(' ').toLowerCase().includes(q));const total=$('#auditTotal');if(total)total.textContent=logs.length;list.innerHTML=logs.length?logs.map(x=>`<article class="audit-row"><div class="audit-mark">${x.action==='delete'?'−':x.action==='create'?'＋':x.action==='resolve'?'⇄':x.action==='review'?'✓':'•'}</div><div class="audit-main"><div class="audit-title"><b>${esc(auditActionLabel(x.action))} · ${esc(auditEntityLabel(x.entity))}</b><time>${new Date(x.occurredAt).toLocaleString('th-TH')}</time></div><p>${esc(x.summary)}</p><small>ผู้ดำเนินการ: ${esc(x.actor)}${x.organization?' · '+esc(x.organization):''} · ID: ${esc(x.entityId||'-')}</small>${x.before||x.after?`<details><summary>ดูรายละเอียดการเปลี่ยนแปลง</summary><div class="audit-diff">${x.before?`<div><b>ข้อมูลเดิม</b><pre>${esc(JSON.stringify(x.before,null,2))}</pre></div>`:''}${x.after?`<div><b>ข้อมูลใหม่ / ผลลัพธ์</b><pre>${esc(JSON.stringify(x.after,null,2))}</pre></div>`:''}</div></details>`:''}</div></article>`).join(''):'<div class="empty-state">ยังไม่มีประวัติกิจกรรมที่ตรงกับเงื่อนไข</div>'}
async function renderDashboardAudit(){const el=$('#dashboardAudit');if(!el)return;const logs=(await allAudit()).sort((a,b)=>b.occurredAt.localeCompare(a.occurredAt)).slice(0,5);el.innerHTML=logs.length?logs.map(x=>`<div class="audit-mini"><span>${esc(auditActionLabel(x.action))}</span><b>${esc(x.summary)}</b><small>${esc(x.actor)} · ${new Date(x.occurredAt).toLocaleString('th-TH')}</small></div>`).join(''):'<p class="empty-state">กิจกรรมที่บันทึกจะปรากฏที่นี่</p>'}
async function put(v){await ensureDB();return new Promise((ok,no)=>{const r=db.transaction(STORE,'readwrite').objectStore(STORE).put(v);r.onsuccess=()=>ok(v);r.onerror=()=>no(r.error)})}
function remove(id){return new Promise((ok,no)=>{const r=db.transaction(STORE,'readwrite').objectStore(STORE).delete(id);r.onsuccess=()=>ok();r.onerror=()=>no(r.error)})}
function allRegistry(){return new Promise((ok,no)=>{const r=db.transaction(REGISTRY).objectStore(REGISTRY).getAll();r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
async function putRegistry(v){await ensureDB();return new Promise((ok,no)=>{const r=db.transaction(REGISTRY,'readwrite').objectStore(REGISTRY).put(v);r.onsuccess=()=>ok(v);r.onerror=()=>no(r.error)})}
function removeRegistry(id){return new Promise((ok,no)=>{const r=db.transaction(REGISTRY,'readwrite').objectStore(REGISTRY).delete(id);r.onsuccess=()=>ok();r.onerror=()=>no(r.error)})}
const REVIEWS='reviews';
function allReviews(){return new Promise((ok,no)=>{const r=db.transaction(REVIEWS).objectStore(REVIEWS).getAll();r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
async function putReview(v){await ensureDB();return new Promise((ok,no)=>{const r=db.transaction(REVIEWS,'readwrite').objectStore(REVIEWS).add(v);r.onsuccess=()=>ok(v);r.onerror=()=>no(r.error)})}
function allSyncJobs(){return new Promise((ok,no)=>{const r=db.transaction(SYNC_QUEUE).objectStore(SYNC_QUEUE).getAll();r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
async function putSyncJob(v){await ensureDB();return new Promise((ok,no)=>{const r=db.transaction(SYNC_QUEUE,'readwrite').objectStore(SYNC_QUEUE).put(v);r.onsuccess=()=>ok(v);r.onerror=()=>no(r.error)})}
async function enqueueSync(entity,entityId,action='upsert'){const now=new Date().toISOString();await putSyncJob({id:uid(),entity,entityId,action,status:'pending',createdAt:now,updatedAt:now,attempts:0,mode:'local-demo'})}
async function refreshSyncPanel(){const jobs=await allSyncJobs(),pending=jobs.filter(x=>x.status==='pending').length,done=jobs.filter(x=>x.status==='demo-synced').length,failed=jobs.filter(x=>x.status==='error').length;const set=(id,v)=>{const e=$('#'+id);if(e)e.textContent=v};set('syncPending',pending);set('syncDone',done);set('syncFailed',failed);set('syncJobCount',jobs.length);const list=$('#syncJobList');if(list){const recent=jobs.sort((a,b)=>(b.createdAt||'').localeCompare(a.createdAt||'')).slice(0,6);list.innerHTML=recent.length?recent.map(j=>`<div class="sync-job"><b>${esc(j.entity==='record'?'ข้อมูลสำรวจ':j.entity==='registry'?'ทะเบียนชนิดพันธุ์':'ผลผู้เชี่ยวชาญ')}</b><span>${esc(j.action)} · ${esc(j.status==='pending'?'รอจำลองซิงก์':j.status==='demo-synced'?'จำลองสำเร็จ':'ผิดพลาด')}</span><small>${new Date(j.updatedAt||j.createdAt).toLocaleString('th-TH')}</small></div>`).join(''):'<p class="field-help">ยังไม่มีรายการในคิวซิงก์ · ลองบันทึกข้อมูลสำรวจหรือทะเบียนชนิดพันธุ์</p>'}}
async function simulateLocalSync(){const btn=$('#simulateSync');if(btn)btn.disabled=true;try{const jobs=(await allSyncJobs()).filter(x=>x.status==='pending').sort((a,b)=>a.createdAt.localeCompare(b.createdAt));if(!jobs.length){toast('ไม่มีข้อมูลรอจำลองซิงก์');return}for(const job of jobs){job.status='demo-synced';job.attempts=(job.attempts||0)+1;job.updatedAt=new Date().toISOString();job.demoReceipt='LOCAL-DEMO-'+job.id.slice(0,8);await putSyncJob(job);await new Promise(resolve=>setTimeout(resolve,180))}await refreshSyncPanel();toast(`จำลองซิงก์ในเครื่องสำเร็จ ${jobs.length} รายการ · ยังไม่ได้ส่งขึ้น Server`)}catch(e){toast('จำลองซิงก์ไม่สำเร็จ: '+e.message)}finally{if(btn)btn.disabled=false;await refreshSyncPanel();renderConflictPanel()}}
async function resetSyncDemo(){if(!confirm('ต้องการรีเซ็ตสถานะจำลองซิงก์ทั้งหมดกลับเป็นรอซิงก์หรือไม่? ข้อมูลหลักจะไม่ถูกลบ'))return;for(const j of await allSyncJobs()){j.status='pending';j.updatedAt=new Date().toISOString();delete j.demoReceipt;await putSyncJob(j)}await refreshSyncPanel();toast('รีเซ็ตคิวจำลองแล้ว โดยไม่ลบข้อมูลหลัก')}
function allConflicts(){return new Promise((ok,no)=>{const r=db.transaction(CONFLICTS).objectStore(CONFLICTS).getAll();r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
async function putConflict(v){await ensureDB();return new Promise((ok,no)=>{const r=db.transaction(CONFLICTS,'readwrite').objectStore(CONFLICTS).put(v);r.onsuccess=()=>ok(v);r.onerror=()=>no(r.error)})}
async function createConflictScenario(){if(!db)throw new Error('ฐานข้อมูลยังไม่พร้อม กรุณารีเฟรชหน้าเว็บ');if(!db.objectStoreNames.contains(CONFLICTS))throw new Error('ไม่พบพื้นที่จัดเก็บ Conflict กรุณาปิดแท็บแอปแล้วเปิดใหม่เพื่ออัปเกรดฐานข้อมูล');const id=uid(),now=new Date().toISOString(),base={commonName:'ผึ้งตัวอย่าง',scientificName:'Apis sp.',notes:'ข้อมูลตั้งต้นจากผู้สำรวจ',version:1};const local={...base,commonName:'ผึ้งโพรง',notes:'แก้ไขโดยผู้สำรวจ A',version:2,updatedBy:'ผู้สำรวจ A'};const remote={...base,commonName:'ผึ้งมิ้ม',notes:'แก้ไขโดยผู้สำรวจ B',version:2,updatedBy:'ผู้สำรวจ B'};const c={id,entity:'record',label:'ตัวอย่างระเบียนความหลากหลายทางชีวภาพ',status:'conflict',createdAt:now,baseVersion:1,local,remote,resolution:null,simulation:true};await putConflict(c);await logAudit('create','conflict',id,'สร้างกรณีจำลองผู้สำรวจ A และ B',null,{baseVersion:1,local,remote});await renderConflictPanel();await renderDashboardAudit();toast('สร้างกรณีจำลองข้อมูลขัดแย้งระหว่างผู้สำรวจ A และ B แล้ว')}
async function resolveConflict(id,choice){const c=(await allConflicts()).find(x=>x.id===id);if(!c)return;c.resolution=choice;c.status='resolved';c.resolvedAt=new Date().toISOString();c.selected=choice==='local'?c.local:choice==='remote'?c.remote:{...c.local,...c.remote,commonName:c.local.commonName+' / '+c.remote.commonName,notes:'รวมข้อมูลจากผู้สำรวจ A และ B'};await putConflict(c);await logAudit('resolve','conflict',id,'จัดการ Conflict: '+(choice==='local'?'ใช้ข้อมูล A':choice==='remote'?'ใช้ข้อมูล B':'รวมข้อมูล'),{status:'conflict',baseVersion:c.baseVersion},{status:'resolved',resolution:choice,selected:c.selected});await renderConflictPanel();await renderDashboardAudit();toast('บันทึกผลการจัดการ Conflict ในชุดจำลองแล้ว โดยไม่แก้ไขข้อมูลสำรวจจริง')}
async function renderConflictPanel(){const list=$('#conflictList'),count=$('#conflictCount');if(!list)return;const cases=(await allConflicts()).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));if(count)count.textContent=cases.filter(x=>x.status==='conflict').length;list.innerHTML=cases.length?cases.map(c=>`<div class="conflict-case"><div class="conflict-head"><b>${esc(c.label)}</b><span class="conflict-badge ${c.status==='resolved'?'resolved':''}">${c.status==='resolved'?'จัดการแล้ว':'พบข้อมูลขัดแย้ง'}</span></div><p class="field-help">Base v${c.baseVersion} · Local v${c.local.version} (${esc(c.local.updatedBy)}) · Server v${c.remote.version} (${esc(c.remote.updatedBy)})</p><div class="conflict-columns"><div><b>ผู้สำรวจ A – เครื่องนี้</b><p>${esc(c.local.commonName)}</p><small>${esc(c.local.notes)}</small></div><div><b>ผู้สำรวจ B – Server จำลอง</b><p>${esc(c.remote.commonName)}</p><small>${esc(c.remote.notes)}</small></div></div>${c.status==='conflict'?`<div class="report-buttons"><button class="btn pale" data-conflict="${c.id}" data-choice="local">ใช้ข้อมูล A</button><button class="btn pale" data-conflict="${c.id}" data-choice="remote">ใช้ข้อมูล B</button><button class="btn primary" data-conflict="${c.id}" data-choice="merge">รวมข้อมูล</button></div>`:`<p class="field-help">ผลการจัดการ: ${c.resolution==='local'?'ใช้ข้อมูล A':c.resolution==='remote'?'ใช้ข้อมูล B':'รวมข้อมูล'} · ไม่กระทบระเบียนจริง</p>`}</div>`).join(''):'<p class="field-help">ยังไม่มีกรณี Conflict · กดสร้างกรณีจำลองเพื่อทดสอบผู้ใช้หลายคน</p>'}
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('show');clearTimeout(window.toastTimer);window.toastTimer=setTimeout(()=>e.classList.remove('show'),2400)}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function show(name){document.querySelectorAll('.view').forEach(x=>x.classList.add('hidden'));$('#'+name).classList.remove('hidden');document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.view===name));if(name==='records')renderRows();if(name==='registry')renderRegistry();if(name==='references')renderReferenceLibrary();if(name==='inat'){}if(name==='audit')renderAudit();if(name==='dashboard'||name==='reports')refresh()}
async function refresh(){rows=await all();registryRows=await allRegistry();reviewRows=await allReviews();renderDashboardFilters();const dashRows=dashboardFilteredRows(),poll=dashRows.filter(x=>x.category==='pollinator').length,plants=dashRows.filter(x=>x.category==='plant').length,sites=new Set(dashRows.map(x=>placeLabel(x)).filter(Boolean)).size;
$('#total').textContent=dashRows.length;$('#poll').textContent=poll;$('#plants').textContent=plants;$('#sites').textContent=sites;$('#donutTotal').textContent=dashRows.length;$('#legendPoll').textContent=poll;$('#legendPlant').textContent=plants;
const p=dashRows.length?poll/dashRows.length*100:0;$('#donut').style.background=`conic-gradient(#b57a25 0% ${p}%,#47875b ${p}% 100%)`;
$('#storageCount').textContent=rows.length;$('#storageBar').style.width=Math.min(100,rows.length/50*100)+'%';const verified=registryRows.filter(x=>x.identificationStatus==='verified').length,pending=registryRows.filter(x=>['pending','suspected','unknown'].includes(x.identificationStatus)).length;[['registryTotal',registryRows.length],['reviewTotal',reviewRows.length],['pendingTotal',pending],['verifiedTotal',verified]].forEach(([id,v])=>{const el=$('#'+id);if(el)el.textContent=v});renderReportFilters();renderReportStats();renderReportBreakdowns();$('#userLabel').textContent='ผู้ใช้งาน: '+(user?.name||'-')+' · '+(user?.org||'ไม่ระบุหน่วยงาน');$('#welcome').textContent='สวัสดี '+(user?.name||'ผู้ใช้งาน')+' · พร้อมบันทึกข้อมูลภาคสนาม';$('#storageMode').textContent=navigator.onLine?'พร้อมบันทึกในอุปกรณ์':'ออฟไลน์ · บันทึกในเครื่อง';renderMonths();renderDashboardAnalytics();renderDashboardSpatialAndQuality();renderRecent();refreshSyncPanel();renderConflictPanel();renderDashboardAudit()}
function dashboardFilteredRows(){const province=$('#dashProvince')?.value||'all',district=$('#dashDistrict')?.value||'all',from=$('#dashFrom')?.value||'',to=$('#dashTo')?.value||'';return rows.filter(r=>(province==='all'||r.province===province)&&(district==='all'||r.district===district)&&(!from||reportDate(r)>=from)&&(!to||reportDate(r)<=to))}
function renderDashboardFilters(){const pe=$('#dashProvince'),de=$('#dashDistrict');if(!pe||!de)return;const cp=pe.value||'all',cd=de.value||'all',provs=[...new Set(rows.map(x=>x.province).filter(Boolean))].sort(),dists=[...new Set(rows.filter(x=>cp==='all'||x.province===cp).map(x=>x.district).filter(Boolean))].sort();pe.innerHTML='<option value="all">ทุกจังหวัด</option>'+provs.map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join('');pe.value=provs.includes(cp)?cp:'all';de.innerHTML='<option value="all">ทุกอำเภอ</option>'+dists.map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join('');de.value=dists.includes(cd)?cd:'all';const sum=$('#dashFilterSummary');if(sum)sum.textContent=`กำลังแสดง ${dashboardFilteredRows().length} จาก ${rows.length} ระเบียนสำรวจ`}
let biodiversityMap=null,biodiversityLayer=null,biodiversityTileLayer=null,biodiversityTileProviderIndex=0,biodiversityPoints=[],biodiversitySpidered=false,biodiversityTileHealth={errors:0,loaded:0,started:0,provider:'OpenStreetMap',status:'loading',lastErrorUrl:'',lastErrorHttpStatus:'ยังไม่มีข้อผิดพลาด'};
const BIO_TRANSPARENT_TILE='data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="256" height="256"/>';
const BIODIVERSITY_TILE_PROVIDERS=[
 {name:'OpenStreetMap',url:'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',subdomains:'abc',attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'},
 {name:'CARTO Voyager',url:'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',subdomains:'abcd',attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'},
 {name:'Esri World Street Map',url:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',subdomains:null,attribution:'Tiles &copy; <a href="https://www.esri.com/">Esri</a> — Sources: Esri, HERE, Garmin, OpenStreetMap contributors'}
];
let biodiversityTileTracker=null;
function ensureTileDiagnosticsPanel(){
 const host=document.getElementById('biodiversityMap');if(!host)return null;
 let el=document.getElementById('mapTileStatus');
 if(!el){el=document.createElement('div');el.id='mapTileStatus';el.className='map-tile-status';el.setAttribute('role','status');el.setAttribute('aria-live','polite');host.appendChild(el)}
 return el;
}
function updateTileDiagnostics(state,extra=''){
 const h=biodiversityTileHealth,labels={loading:'กำลังโหลดแผนที่',ready:'Map Ready',partial:'Partially Loaded',error:'Tile Error'};
 h.status=state;
 const el=ensureTileDiagnosticsPanel();if(!el)return;
 const kind=state==='ready'?'success':state==='partial'?'warning':state==='error'?'error':'info';
 const details=[`ผู้ให้บริการ: ${h.provider}`,`Tile เริ่ม ${h.started}`,`สำเร็จ ${h.loaded}`,`ผิดพลาด ${h.errors}`];
 if(extra)details.push(extra);
 if(h.lastErrorUrl)details.push(`URL: ${h.lastErrorUrl}`);
 if(h.lastErrorHttpStatus)details.push(`HTTP: ${h.lastErrorHttpStatus}`);
 el.textContent=`${labels[state]||state} · ${details.join(' · ')}`;
 el.dataset.kind=kind;el.hidden=false;
}
function mapTileStatus(message,kind='info'){
 updateTileDiagnostics(kind==='error'?'error':kind==='warning'?'partial':'loading',message);
}
function createBiodiversityTileLayer(providerIndex=0){
 const provider=BIODIVERSITY_TILE_PROVIDERS[providerIndex]||BIODIVERSITY_TILE_PROVIDERS[0];
 const options={maxZoom:19,attribution:provider.attribution,keepBuffer:2,updateWhenIdle:false,updateWhenZooming:true,detectRetina:false,crossOrigin:true,fadeAnimation:false, className:'bio-base-tiles'};
 if(provider.subdomains)options.subdomains=provider.subdomains;
 return L.tileLayer(provider.url,options);
}
function resetTileTracker(provider){
 if(biodiversityTileTracker?.timer)clearTimeout(biodiversityTileTracker.timer);
 biodiversityTileTracker={provider,started:new Set(),loaded:new Set(),errors:new Set(),timer:null,timeout:null,failedOver:false};
 biodiversityTileHealth={errors:0,loaded:0,started:0,provider,status:'loading',lastErrorUrl:'',lastErrorHttpStatus:'ยังไม่มีข้อผิดพลาด'};
}
function tileUrlFromEvent(event){const tile=event&&event.tile;return tile?(tile.currentSrc||tile.src||''):'unknown-tile'}
function looksLikeFlagPlaceholder(tile){
 try{
  if(!tile||!tile.naturalWidth||!tile.naturalHeight)return false;
  const canvas=document.createElement('canvas');canvas.width=32;canvas.height=32;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(tile,0,0,32,32);
  const d=ctx.getImageData(0,0,32,32).data;let blueTop=0,yellowBottom=0,opaque=0;
  for(let y=0;y<32;y++)for(let x=0;x<32;x++){
   const i=(y*32+x)*4,r=d[i],g=d[i+1],b=d[i+2],a=d[i+3];if(a<220)continue;opaque++;
   if(y<14&&b>125&&b>r*1.25&&b>g*1.05)blueTop++;
   if(y>18&&r>180&&g>145&&b<100&&g>b*1.8)yellowBottom++;
  }
  return opaque>500&&blueTop>180&&yellowBottom>180;
 }catch(_){return false}
}
async function validateLoadedTile(tile,url){
 if(!tile||!url||url==='unknown-tile')return {ok:false,reason:'ไม่พบ URL/ภาพ Tile'};
 if(!tile.naturalWidth||!tile.naturalHeight)return {ok:false,reason:'ภาพ Tile ไม่มีขนาดที่ถูกต้อง'};
 if(tile.naturalWidth<128||tile.naturalHeight<128)return {ok:false,reason:`ขนาดภาพผิดปกติ ${tile.naturalWidth}×${tile.naturalHeight}`};
 if(looksLikeFlagPlaceholder(tile))return {ok:false,reason:'ตรวจพบภาพ Placeholder สีน้ำเงิน–เหลือง'};
 try{
  const response=await fetch(url,{method:'HEAD',mode:'cors',cache:'no-store'});
  const type=(response.headers.get('content-type')||'').toLowerCase();
  if(!response.ok)return {ok:false,reason:`HTTP ${response.status}`};
  if(type&&!type.startsWith('image/'))return {ok:false,reason:`Content-Type ไม่ใช่ภาพ (${type})`};
 }catch(_){/* CORS may hide headers; image decode checks remain authoritative. */}
 return {ok:true};
}
function scheduleTileEvaluation(providerIndex){
 const tracker=biodiversityTileTracker;if(!tracker)return;
 if(tracker.timer)clearTimeout(tracker.timer);
 tracker.timer=setTimeout(()=>{
  if(tracker!==biodiversityTileTracker||!biodiversityTileLayer)return;
  const h=biodiversityTileHealth,total=h.loaded+h.errors;
  if(biodiversityTileLayer.isLoading&&biodiversityTileLayer.isLoading()){scheduleTileEvaluation(providerIndex);return}
  if(total===0){
   updateTileDiagnostics('loading','รอการตอบกลับจากผู้ให้บริการแผนที่');
   return;
  }
  const ratio=h.errors/total;
  if(h.loaded===0||(h.errors>=2&&ratio>=0.25)){
   if(providerIndex+1<BIODIVERSITY_TILE_PROVIDERS.length&&!tracker.failedOver){
    tracker.failedOver=true;switchBiodiversityTileProvider(providerIndex+1);
   }else updateTileDiagnostics('error','ไม่พบ Tile ที่โหลดสำเร็จจากผู้ให้บริการนี้');
  }else if(h.errors>0)updateTileDiagnostics('partial','มี Tile บางส่วนโหลดไม่สำเร็จ');
  else updateTileDiagnostics('ready','Tile ที่โหลดและตรวจสอบภาพแล้วแสดงผลได้');
 },1200);
}
function switchBiodiversityTileProvider(nextIndex){
 if(!biodiversityMap||nextIndex>=BIODIVERSITY_TILE_PROVIDERS.length){
  updateTileDiagnostics('error','ไม่พบผู้ให้บริการแผนที่สำรองที่โหลดได้');return;
 }
 // Preserve current geographic view so provider failover never cancels Auto Zoom.
 const center=biodiversityMap.getCenter(),zoom=biodiversityMap.getZoom();
 if(biodiversityTileLayer)biodiversityMap.removeLayer(biodiversityTileLayer);
 biodiversityTileProviderIndex=nextIndex;
 const provider=BIODIVERSITY_TILE_PROVIDERS[nextIndex];
 resetTileTracker(provider.name);
 biodiversityTileLayer=createBiodiversityTileLayer(nextIndex).addTo(biodiversityMap);
 biodiversityMap.setView(center,zoom,{animate:false});
 updateTileDiagnostics('loading',`กำลังทดสอบผู้ให้บริการสำรอง ${provider.name}`);
 attachBiodiversityTileHealth(biodiversityTileLayer,nextIndex);
}
async function probeFailedTileHttpStatus(url){
 try{
  let response=await fetch(url,{method:'HEAD',mode:'cors',cache:'no-store'});
  if(response.status===405||response.status===501){
   response=await fetch(url,{method:'GET',mode:'cors',cache:'no-store',headers:{Range:'bytes=0-0'}});
   if(response.body&&response.body.cancel)response.body.cancel().catch(()=>{});
  }
  if(biodiversityTileHealth.lastErrorUrl!==url)return;
  biodiversityTileHealth.lastErrorHttpStatus=`HTTP ${response.status}${response.statusText?' '+response.statusText:''}`;
 }catch(error){
  if(biodiversityTileHealth.lastErrorUrl!==url)return;
  biodiversityTileHealth.lastErrorHttpStatus='อ่าน HTTP Status ไม่ได้ (CORS/เครือข่ายบล็อกคำขอ)';
 }
 updateTileDiagnostics(biodiversityTileHealth.status||'partial','รายละเอียด Tile Error');
}
function attachBiodiversityTileHealth(layer,providerIndex){
 const provider=BIODIVERSITY_TILE_PROVIDERS[providerIndex];
 const current=()=>layer===biodiversityTileLayer;
 layer.on('tileloadstart',event=>{
  if(!current())return;const url=tileUrlFromEvent(event);biodiversityTileTracker.started.add(url);
  biodiversityTileHealth.started=biodiversityTileTracker.started.size;
  updateTileDiagnostics('loading');scheduleTileEvaluation(providerIndex);
 });
 layer.on('tileload',async event=>{
  if(!current())return;const url=tileUrlFromEvent(event),tile=event.tile;
  const check=await validateLoadedTile(tile,url);if(!current())return;
  if(!check.ok){
   if(tile){tile.style.opacity='0';tile.style.display='none';tile.setAttribute('data-bio-tile-error','true')}
   biodiversityTileTracker.errors.add(url);biodiversityTileHealth.errors=biodiversityTileTracker.errors.size;
   biodiversityTileHealth.lastErrorUrl=url;biodiversityTileHealth.lastErrorHttpStatus=check.reason;
   updateTileDiagnostics('loading','ปฏิเสธ Tile ที่ไม่ผ่านการตรวจสอบภาพ');
  }else{
   biodiversityTileTracker.loaded.add(url);biodiversityTileHealth.loaded=biodiversityTileTracker.loaded.size;
  }
  scheduleTileEvaluation(providerIndex);
 });
 layer.on('tileerror',event=>{
  if(!current())return;if(event.tile){event.tile.style.opacity='0';event.tile.style.background='transparent';event.tile.setAttribute('data-bio-tile-error','true')}const url=tileUrlFromEvent(event);biodiversityTileTracker.errors.add(url);
  biodiversityTileHealth.errors=biodiversityTileTracker.errors.size;
  biodiversityTileHealth.lastErrorUrl=url;biodiversityTileHealth.lastErrorHttpStatus='กำลังตรวจสอบ';
  updateTileDiagnostics('loading','พบ Tile Error');
  if(url&&url!=='unknown-tile')probeFailedTileHttpStatus(url);
  scheduleTileEvaluation(providerIndex);
 });
 layer.on('load',()=>{if(current())scheduleTileEvaluation(providerIndex)});
 // Do not claim success when the provider never returns a tile.
 biodiversityTileTracker.timeout=setTimeout(()=>{
  if(!current())return;
  const h=biodiversityTileHealth;
  if(h.loaded===0&&providerIndex+1<BIODIVERSITY_TILE_PROVIDERS.length)switchBiodiversityTileProvider(providerIndex+1);
  else if(h.loaded===0)updateTileDiagnostics('error','หมดเวลารอ Tile และไม่มีภาพแผนที่โหลดสำเร็จ');
  else if(h.errors>0)updateTileDiagnostics('partial','หมดเวลารอ Tile บางส่วน');
  else updateTileDiagnostics('ready','Tile โหลดและตรวจสอบภาพแล้ว');
 },12000);
}

function renderSpatialMarkers(){
 if(!biodiversityMap||!biodiversityLayer)return;
 biodiversityLayer.clearLayers();biodiversitySpidered=false;
 const zoom=biodiversityMap.getZoom(),threshold=zoom>=17?14:zoom>=15?24:42,groups=[];
 const projected=biodiversityPoints.map((x,index)=>({x,index,ll:L.latLng(Number(x.lat),Number(x.lng)),point:biodiversityMap.latLngToLayerPoint([Number(x.lat),Number(x.lng)])}));
 projected.forEach(item=>{let group=groups.find(g=>g.items.some(other=>other.point.distanceTo(item.point)<threshold));if(group)group.items.push(item);else groups.push({items:[item]})});
 let visibleMarkers=0;
 groups.forEach(group=>{
  if(group.items.length===1){const item=group.items[0],x=item.x,plant=x.category==='plant',color=plant?'#47875b':'#b57a25',name=labelOf(x)||'ไม่ระบุชื่อชนิด',lat=Number(x.lat),lng=Number(x.lng),popup=`<div class="bio-map-popup"><strong>${esc(name)}</strong><div>${plant?'พืชอาหารผึ้ง':'ผึ้ง / แมลงผสมเกสร'}</div><div>${esc([x.subdistrict,x.district,x.province].filter(Boolean).join(' / ')||placeLabel(x)||'ไม่ระบุพื้นที่')}</div><div>ผู้สำรวจ: ${esc(x.observer||'-')}</div><div>วันที่: ${esc(x.date||'-')}</div><div>พิกัด: ${lat.toFixed(6)}, ${lng.toFixed(6)}</div>${x.notes?`<p>${esc(x.notes)}</p>`:''}<small>Record ID: ${esc(x.id||'ไม่มีรหัส')}</small></div>`;L.circleMarker([lat,lng],{radius:9,color:'#fff',weight:2.5,opacity:1,fillColor:color,fillOpacity:1,renderer:L.canvas()}).bindPopup(popup,{maxWidth:280,autoPan:true,closeButton:true}).bindTooltip(`${item.index+1}. ${esc(name)}`,{direction:'top',offset:[0,-8],opacity:.9}).addTo(biodiversityLayer);visibleMarkers++;return}
  const center=L.latLng(group.items.reduce((n,a)=>n+a.ll.lat,0)/group.items.length,group.items.reduce((n,a)=>n+a.ll.lng,0)/group.items.length),plantCount=group.items.filter(a=>a.x.category==='plant').length,pollCount=group.items.length-plantCount;
  const icon=L.divIcon({className:'bio-cluster-icon',html:`<span>${group.items.length}</span>`,iconSize:[38,38],iconAnchor:[19,19]});
  const marker=L.marker(center,{icon,keyboard:true,title:`จุดสำรวจซ้อนกัน ${group.items.length} ระเบียน`}).bindTooltip(`ผึ้ง/แมลง ${pollCount} · พืช ${plantCount}`,{direction:'top'});
  marker.on('click',()=>{const next=Math.min(19,biodiversityMap.getZoom()+2);if(next>biodiversityMap.getZoom())biodiversityMap.setView(center,next);else spiderfyGroup(group,center)});marker.addTo(biodiversityLayer);visibleMarkers++;
 });
 const recordCount=biodiversityPoints.length,markerRecords=recordCount,clusteredRecords=biodiversityPoints.length-groups.filter(g=>g.items.length===1).length-groups.filter(g=>g.items.length>1).length;
 const summary=$('#spatialSummary');if(summary)summary.textContent=`GPS ${recordCount} ระเบียนไม่ซ้ำ · วางบนแผนที่ ${markerRecords} Record ID · แสดง ${visibleMarkers} หมุด/กลุ่ม · ${recordCount-visibleMarkers} ระเบียนอยู่ในกลุ่ม`;
 const verify=$('#mapMarkerVerification');if(verify)verify.innerHTML=`<span>ระเบียนมี GPS (ก่อนตรวจซ้ำ) <b>${biodiversityMarkerAudit.rawGPS}</b></span><span>Record ID ไม่ซ้ำ <b>${recordCount}</b></span><span>วางบนแผนที่ <b>${markerRecords}</b></span><span>หมุด/กลุ่มที่มองเห็น <b>${visibleMarkers}</b></span><span>Record ID ซ้ำที่ตัดออก <b>${biodiversityMarkerAudit.duplicateIds}</b></span><span>ไม่มี Record ID <b>${biodiversityMarkerAudit.missingIds}</b></span>`;
}
let biodiversityMarkerAudit={rawGPS:0,duplicateIds:0,missingIds:0};
function spiderfyGroup(group,center){
 if(!biodiversityMap||biodiversitySpidered)return;biodiversitySpidered=true;
 const centerPoint=biodiversityMap.latLngToLayerPoint(center),radius=30;
 group.items.forEach((item,i)=>{const angle=(Math.PI*2*i)/group.items.length,point=L.point(centerPoint.x+Math.cos(angle)*radius,centerPoint.y+Math.sin(angle)*radius),ll=biodiversityMap.layerPointToLatLng(point),x=item.x,plant=x.category==='plant',color=plant?'#47875b':'#b57a25',name=labelOf(x)||'ไม่ระบุชื่อชนิด',popup=`<div class="bio-map-popup"><strong>${esc(name)}</strong><div>${plant?'พืชอาหารผึ้ง':'ผึ้ง / แมลงผสมเกสร'}</div><div>${esc([x.subdistrict,x.district,x.province].filter(Boolean).join(' / ')||placeLabel(x)||'ไม่ระบุพื้นที่')}</div><div>ผู้สำรวจ: ${esc(x.observer||'-')}</div><div>วันที่: ${esc(x.date||'-')}</div><div>พิกัดจริง: ${Number(x.lat).toFixed(6)}, ${Number(x.lng).toFixed(6)}</div></div>`;L.polyline([center,ll],{color:'#64756c',weight:1,opacity:.65,interactive:false}).addTo(biodiversityLayer);L.circleMarker(ll,{radius:9,color:'#fff',weight:2.5,fillColor:color,fillOpacity:1}).bindPopup(popup,{maxWidth:280}).addTo(biodiversityLayer)});
 mapTileStatus('แสดงหมุดแยกชั่วคราวสำหรับตำแหน่งซ้อนกัน · ซูมออกเพื่อกลับสู่การจัดกลุ่ม','info');
}
function renderDashboardSpatialAndQuality(){
 const data=dashboardFilteredRows(),mapHost=$('#biodiversityMap'),quality=$('#dataQualityPanel');if(!mapHost||!quality)return;
 const hasGPS=x=>{const lat=Number(x.lat),lng=Number(x.lng);return x.lat!==null&&x.lng!==null&&x.lat!==undefined&&x.lng!==undefined&&String(x.lat).trim()!==''&&String(x.lng).trim()!==''&&Number.isFinite(lat)&&Number.isFinite(lng)&&lat>=-90&&lat<=90&&lng>=-180&&lng<=180};
 const gpsRows=data.filter(hasGPS),seenRecordIds=new Set(),pts=[];let duplicateIds=0,missingIds=0;
 gpsRows.forEach((record,index)=>{const id=String(record.id||'').trim();if(!id){missingIds++;pts.push(record);return}if(seenRecordIds.has(id)){duplicateIds++;return}seenRecordIds.add(id);pts.push(record)});
 biodiversityMarkerAudit={rawGPS:gpsRows.length,duplicateIds,missingIds};biodiversityPoints=pts;
 if(!window.L){mapHost.innerHTML='<div class="map-unavailable">ไม่สามารถโหลดระบบแผนที่ได้ กรุณาเชื่อมต่ออินเทอร์เน็ตและรีเฟรชหน้าเว็บ ข้อมูลพิกัด GPS ยังคงอยู่ในอุปกรณ์</div>';$('#spatialSummary').textContent=`มีพิกัด GPS ${pts.length} จาก ${data.length} ระเบียน`;const v=$('#mapMarkerVerification');if(v)v.textContent=`GPS ${gpsRows.length} · Record ID ไม่ซ้ำ ${pts.length} · ซ้ำ ${duplicateIds} · ไม่มี ID ${missingIds} · ยังวางหมุดไม่ได้เพราะโหลด Leaflet ไม่สำเร็จ`;}
 else{
  if(!biodiversityMap){
   biodiversityMap=L.map(mapHost,{scrollWheelZoom:false,preferCanvas:true,zoomControl:true,attributionControl:true,fadeAnimation:false,zoomAnimation:false,markerZoomAnimation:false}).setView([15.2,101.0],6);
   biodiversityTileProviderIndex=0;
   resetTileTracker('OpenStreetMap');
   biodiversityTileLayer=createBiodiversityTileLayer(0).addTo(biodiversityMap);
   updateTileDiagnostics('loading','กำลังตรวจสอบ OpenStreetMap');
   attachBiodiversityTileHealth(biodiversityTileLayer,0);biodiversityLayer=L.layerGroup().addTo(biodiversityMap);
   biodiversityMap.on('zoomend moveend',()=>renderSpatialMarkers());
  }
  biodiversityLayer.clearLayers();
  if(pts.length){const bounds=L.latLngBounds(pts.map(x=>[Number(x.lat),Number(x.lng)]));biodiversityMap.fitBounds(bounds,{padding:[36,36],maxZoom:14});if(pts.length===1)biodiversityMap.setZoom(14)}else biodiversityMap.setView([15.2,101.0],6);
  renderSpatialMarkers();requestAnimationFrame(()=>biodiversityMap.invalidateSize());
 }
 const checks=[['ระบุชื่อชนิด/พืช',x=>!!(x.species||x.plantName)],['ระบุจังหวัด–อำเภอ–ตำบล',x=>!!(x.province&&x.district&&x.subdistrict)],['มีพิกัด GPS',hasGPS],['ระบุผู้สำรวจ',x=>!!String(x.observer||'').trim()],['ระบุวันที่สำรวจ',x=>!!x.date]];
 quality.innerHTML=data.length?checks.map(([name,fn])=>{const n=data.filter(fn).length,pct=Math.round(n/data.length*100);return `<div class="quality-item"><div><span>${name}</span><b>${n}/${data.length} · ${pct}%</b></div><i><em style="width:${pct}%"></em></i></div>`}).join(''):'<p class="empty-state">ไม่มีระเบียนที่ตรงกับตัวกรองปัจจุบัน · ล้างตัวกรองเพื่อดูข้อมูลทั้งหมด</p>';
}
function renderMonths(){const now=new Date(),months=[];for(let i=5;i>=0;i--){const d=new Date(now.getFullYear(),now.getMonth()-i,1);months.push({key:`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`,label:d.toLocaleDateString('th-TH',{month:'short'})})}
const dashRows=dashboardFilteredRows();const counts=months.map(m=>dashRows.filter(r=>(r.date||r.createdAt||'').slice(0,7)===m.key).length),max=Math.max(1,...counts);$('#monthChart').innerHTML=months.map((m,i)=>`<div class="month-col"><div class="bar" style="height:${Math.max(3,counts[i]/max*100)}%"><em>${counts[i]}</em></div><small>${m.label}</small></div>`).join('')}
function renderDashboardAnalytics(){const groupEl=$('#organismGroupChart'),observerEl=$('#observerActivityChart');if(!groupEl||!observerEl)return;const dashRows=dashboardFilteredRows();const groupCounts=new Map();dashRows.forEach(r=>{const label=r.category==='plant'?'พืชอาหารผึ้ง':(r.group||'ไม่ระบุกลุ่ม');groupCounts.set(label,(groupCounts.get(label)||0)+1)});const groups=[...groupCounts].sort((a,b)=>b[1]-a[1]);const groupMax=Math.max(1,...groups.map(x=>x[1]));groupEl.innerHTML=groups.length?groups.map(([name,count])=>`<div class="analytics-row"><div><span>${esc(name)}</span><b>${count}</b></div><i><em style="width:${count/groupMax*100}%"></em></i></div>`).join(''):'<p class="empty-state">ยังไม่มีข้อมูลกลุ่มสิ่งมีชีวิต</p>';const observerCounts=new Map();dashRows.forEach(r=>{const name=(r.observer||'ไม่ระบุผู้สำรวจ').trim();observerCounts.set(name,(observerCounts.get(name)||0)+1)});const observers=[...observerCounts].sort((a,b)=>b[1]-a[1]).slice(0,6),observerMax=Math.max(1,...observers.map(x=>x[1]));observerEl.innerHTML=observers.length?observers.map(([name,count])=>`<div class="analytics-row"><div><span>${esc(name)}</span><b>${count}</b></div><i><em style="width:${count/observerMax*100}%"></em></i></div>`).join(''):'<p class="empty-state">ยังไม่มีข้อมูลกิจกรรมของผู้สำรวจ</p>'}
function labelOf(x){return x.category==='plant'?(x.plantName||'พืชอาหารผึ้ง'):(x.species||x.group||'ไม่ระบุชนิด')}
function renderRecent(){const host=$('#recentList');if(!host)return;const data=[...rows].sort((a,b)=>(b.createdAt||b.updatedAt||b.date||'').localeCompare(a.createdAt||a.updatedAt||a.date||'')).slice(0,4);host.innerHTML=data.length?data.map(x=>`<div class="recent-item"><div class="recent-icon">${x.category==='plant'?'🌿':'🐝'}</div><div><b>${esc(labelOf(x))}</b><small>${esc(placeLabel(x)||'-')} · ${esc(x.date||'-')} · รอบ ${esc(x.round||'-')}</small></div></div>`).join(''):'<div class="empty-state">ยังไม่มีข้อมูลสำรวจ · เริ่มบันทึกรายการแรกได้เลย</div>'}
function renderRows(){const f=$('#filter').value,q=$('#searchRecords').value.trim().toLowerCase();const data=rows.filter(x=>(f==='all'||x.category===f)&&[labelOf(x),x.site,x.observer,x.notes,x.group].join(' ').toLowerCase().includes(q)).sort((a,b)=>(b.createdAt||'').localeCompare(a.createdAt||''));$('#recordList').innerHTML=data.length?data.map(x=>`<article class="record"><div class="record-head"><div><div class="record-title">${x.category==='plant'?'🌿 พืชอาหารผึ้ง':'🐝 ผึ้ง / แมลงผสมเกสร'} — ${esc(labelOf(x))}</div><p>${esc(placeLabel(x)||'-')} · รอบ ${esc(x.round||'-')} · ${esc(x.date||'-')}</p><small>ผู้สำรวจ: ${esc(x.observer||'-')} · ${esc(x.syncStatus||'pending')}</small></div><div class="record-actions"><button class="mini-btn" data-edit="${esc(x.id)}">แก้ไข</button><button class="mini-btn" data-delete="${esc(x.id)}">ลบ</button></div></div>${x.count!==undefined&&x.category==='pollinator'?`<p>จำนวนที่พบ: ${esc(x.count)}</p>`:''}${x.notes?`<p>${esc(x.notes)}</p>`:''}${x.referenceImage?`<p class="reference-record-note">ภาพอ้างอิง: ${esc(x.referenceImage.label)} · ${esc(x.referenceImage.scientificName)} · ${esc(x.referenceImage.matchNote||'ยังไม่ระบุความใกล้เคียง')}</p>`:''}</article>`).join(''):'<div class="card empty-state">ไม่พบข้อมูลที่ตรงกับเงื่อนไข</div>'}
function reportDate(x){return String(x.date||x.createdAt||'').slice(0,10)}
function filteredReportData(){const province=$('#reportProvince')?.value||'all',district=$('#reportDistrict')?.value||'all',from=$('#reportFrom')?.value||'',to=$('#reportTo')?.value||'';const match=x=>(province==='all'||x.province===province)&&(district==='all'||x.district===district);const inRange=x=>{const d=reportDate(x);return (!from||d>=from)&&(!to||d<=to)};return {records:rows.filter(x=>match(x)&&inRange(x)),registry:registryRows.filter(x=>match(x)&&inRange(x)),reviews:reviewRows.filter(x=>{const specimen=registryRows.find(s=>s.id===x.specimenId);return (!specimen||match(specimen))&&(!from||String(x.reviewedAt||'').slice(0,10)>=from)&&(!to||String(x.reviewedAt||'').slice(0,10)<=to)})}}
function renderReportFilters(){const pe=$('#reportProvince'),de=$('#reportDistrict');if(!pe||!de)return;const cp=pe.value||'all',cd=de.value||'all',all=[...rows,...registryRows],provs=[...new Set(all.map(x=>x.province).filter(Boolean))].sort(),dists=[...new Set(all.filter(x=>cp==='all'||x.province===cp).map(x=>x.district).filter(Boolean))].sort();pe.innerHTML='<option value="all">ทุกจังหวัด</option>'+provs.map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join('');pe.value=provs.includes(cp)?cp:'all';de.innerHTML='<option value="all">ทุกอำเภอ</option>'+dists.map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join('');de.value=dists.includes(cd)?cd:'all'}
function renderReportStats(){const d=filteredReportData(),values=[['reportRecords',d.records.length],['reportPlants',d.registry.filter(x=>x.entryType==='plant').length],['reportSpecies',d.registry.filter(x=>x.entryType==='species').length],['reportPhotos',d.registry.reduce((n,x)=>n+(x.photos?.length||0),0)]];values.forEach(([id,v])=>{const el=$('#'+id);if(el)el.textContent=v});const f=$('#reportFilterSummary');if(f)f.textContent=`กำลังแสดง ${d.records.length} ระเบียนสำรวจ · ${d.registry.length} ทะเบียนชนิดพันธุ์ · ${d.reviews.length} ประวัติผู้เชี่ยวชาญ`}
function renderReportBreakdowns(){
 const d=filteredReportData(),status=[['รอตรวจสอบ',d.registry.filter(x=>x.identificationStatus==='pending').length],['สงสัยชนิดใหม่',d.registry.filter(x=>x.identificationStatus==='suspected').length],['ยืนยันชนิดแล้ว',d.registry.filter(x=>x.identificationStatus==='verified').length],['ยังไม่ทราบชนิด',d.registry.filter(x=>x.identificationStatus==='unknown').length]];
 const decisions=[['ยืนยันชนิด',d.reviews.filter(x=>x.decision==='confirmed').length],['มีเงื่อนไข',d.reviews.filter(x=>x.decision==='provisional').length],['เสนอจำแนกใหม่',d.reviews.filter(x=>x.decision==='reidentify').length],['หลักฐานไม่เพียงพอ',d.reviews.filter(x=>x.decision==='insufficient').length]];
 const render=(id,data)=>{const el=$('#'+id);if(el)el.innerHTML=data.map(([name,n])=>`<div class="report-line"><span>${esc(name)}</span><b>${n}</b></div>`).join('')};render('reportStatus',status);render('reportDecisions',decisions)
}
function downloadBlob(content,name,type='text/csv;charset=utf-8'){const blob=new Blob(['\ufeff',content],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1200)}
function csvCell(v){return '"'+String(v??'').replace(/"/g,'""').replace(/[\r\n]+/g,' ')+'"'}
function exportReviewsCsv(){const d=filteredReportData();const cols=['รหัสตัวอย่าง','ประเภทตัวอย่าง','ตำบล','อำเภอ','จังหวัด','ชื่อเดิม','ชื่อวิทยาศาสตร์เดิม','ผู้เชี่ยวชาญ','หน่วยงาน','ผลตรวจสอบ','ชื่อที่เสนอ','ความเชื่อมั่น','เหตุผล','เอกสารอ้างอิง','วันที่ตรวจสอบ'];const lines=[cols,...d.reviews.map(r=>{const s=registryRows.find(x=>x.id===r.specimenId)||{};return [r.specimenCode,s.entryType==='plant'?'พืช':'ผึ้ง/แมลง',s.subdistrict,s.district,s.province,r.sourceRecordSnapshot?.commonName||s.commonName,r.sourceRecordSnapshot?.scientificName||s.scientificName,r.reviewerName,r.reviewerAffiliation,reviewDecisionLabel(r.decision),r.determinedName,r.confidence,r.rationale,r.reference,r.reviewedAt]})];downloadBlob(lines.map(row=>row.map(csvCell).join(',')).join('\r\n'),'bee-bio-data-expert-reviews-1.2.0.csv')}
function exportRegistryCsv(){const d=filteredReportData();const cols=['รหัสตัวอย่าง','ประเภท','ชื่อสามัญ','ชื่อวิทยาศาสตร์','สถานะจำแนก','ตำบล','อำเภอ','จังหวัด','พื้นที่เพิ่มเติม','ผู้บันทึก','จำนวนภาพ','จำนวนครั้งตรวจสอบ','วันที่สร้าง'];const lines=[cols,...d.registry.map(s=>[s.specimenCode,s.entryType==='plant'?'พืช':'ผึ้ง/แมลง',s.commonName,s.scientificName,statusLabel(s.identificationStatus),s.subdistrict,s.district,s.province,s.location,s.observer,s.photos?.length||0,d.reviews.filter(r=>r.specimenId===s.id).length,s.createdAt])];downloadBlob(lines.map(row=>row.map(csvCell).join(',')).join('\r\n'),'bee-bio-data-registry-1.2.0.csv')}
function printResearchReport(){const d=filteredReportData(),status=[['รอตรวจสอบ',d.registry.filter(x=>x.identificationStatus==='pending').length],['สงสัยชนิดใหม่',d.registry.filter(x=>x.identificationStatus==='suspected').length],['ยืนยันชนิดแล้ว',d.registry.filter(x=>x.identificationStatus==='verified').length],['ยังไม่ทราบชนิด',d.registry.filter(x=>x.identificationStatus==='unknown').length]],title='BEE BIO-DATA 1.2.0 – รายงานสรุปข้อมูลวิจัย';const w=window.open('','_blank');if(!w)return toast('เบราว์เซอร์บล็อกหน้าต่างรายงาน กรุณาอนุญาต Pop-up');w.document.write(`<!doctype html><html lang="th"><meta charset="utf-8"><title>${title}</title><style>body{font-family:Arial,sans-serif;color:#193d30;margin:32px}h1{font-size:22px}p,td,th{font-size:12px}table{border-collapse:collapse;width:100%;margin:14px 0}td,th{border:1px solid #ccd9d0;padding:8px;text-align:left}th{background:#edf5ef}.muted{color:#68786f}@media print{button{display:none}}</style><h1>${title}</h1><p>วันที่ออกรายงาน: ${new Date().toLocaleString('th-TH')}</p><p>ผู้ใช้: ${esc(user?.name||'-')} · หน่วยงาน: ${esc(user?.org||'-')}</p><h2>สรุปข้อมูล</h2><table><tr><th>รายการ</th><th>จำนวน</th></tr><tr><td>ระเบียนสำรวจ</td><td>${d.records.length}</td></tr><tr><td>ทะเบียนชนิดพันธุ์</td><td>${d.registry.length}</td></tr><tr><td>ทะเบียนผึ้ง/แมลงผสมเกสร</td><td>${d.registry.filter(x=>x.entryType==='species').length}</td></tr><tr><td>ทะเบียนพืช</td><td>${d.registry.filter(x=>x.entryType==='plant').length}</td></tr><tr><td>ภาพหลักฐาน</td><td>${d.registry.reduce((n,x)=>n+(x.photos?.length||0),0)}</td></tr><tr><td>ประวัติผู้เชี่ยวชาญ</td><td>${d.reviews.length}</td></tr></table><h2>สถานะการจำแนก</h2><table><tr><th>สถานะ</th><th>จำนวน</th></tr>${status.map(x=>`<tr><td>${x[0]}</td><td>${x[1]}</td></tr>`).join('')}</table><h2>รายการผลตรวจสอบผู้เชี่ยวชาญ</h2><table><tr><th>รหัสตัวอย่าง</th><th>ผู้ตรวจสอบ</th><th>ผล</th><th>ชื่อที่เสนอ</th><th>วันที่</th></tr>${d.reviews.map(r=>`<tr><td>${esc(r.specimenCode)}</td><td>${esc(r.reviewerName)}</td><td>${esc(reviewDecisionLabel(r.decision))}</td><td>${esc(r.determinedName||'-')}</td><td>${new Date(r.reviewedAt).toLocaleDateString('th-TH')}</td></tr>`).join('')}</table><p class="muted">หมายเหตุ: รายงานนี้สรุปข้อมูลที่จัดเก็บในอุปกรณ์ ไม่ใช่รายงานรับรองจากหน่วยงานหรือผู้เชี่ยวชาญ</p><button onclick="window.print()">พิมพ์ / บันทึกเป็น PDF</button></html>`);w.document.close()}
['reportProvince','reportDistrict','reportFrom','reportTo'].forEach(id=>$('#'+id)?.addEventListener('change',()=>{if(id==='reportProvince')renderReportFilters();renderReportStats();renderReportBreakdowns()}));$('#clearReportFilters')?.addEventListener('click',()=>{$('#reportProvince').value='all';$('#reportDistrict').value='all';$('#reportFrom').value='';$('#reportTo').value='';renderReportStats();renderReportBreakdowns()});$('#exportReviewCsv').addEventListener('click',exportReviewsCsv);$('#exportRegistryCsv').addEventListener('click',exportRegistryCsv);$('#printReport').addEventListener('click',printResearchReport);
const REFERENCE_ITEMS=[
 {id:'bee-honey',category:'pollinator',common:'ผึ้งพันธุ์ / ผึ้งน้ำหวาน (กลุ่มตัวอย่าง)',scientific:'Apis spp.',keywords:'ผึ้งเลี้ยง ผึ้งน้ำหวาน honey bee',photo:'assets/species/honeybee-photo.webp',illustration:'assets/species/honeybee-illustration.webp',note:'ภาพจำลองกลุ่มผึ้งน้ำหวาน ไม่ใช้แยกชนิดย่อย'},
 {id:'bee-native',category:'pollinator',common:'ผึ้งพื้นเมือง (กลุ่มตัวอย่าง)',scientific:'Native bees',keywords:'ผึ้งป่า ผึ้งเดี่ยว native bee',photo:'assets/species/native-bee-photo.webp',illustration:'assets/species/native-bee-illustration.webp',note:'ภาพจำลองกลุ่มผึ้งพื้นเมือง ไม่ได้ระบุชนิดเฉพาะ'},
 {id:'bee-stingless',category:'pollinator',common:'ผึ้งชันโรง (กลุ่มตัวอย่าง)',scientific:'Tetragonula sp. / stingless bees',keywords:'ชันโรง ผึ้งไม่มีเหล็กใน',photo:'assets/species/stingless-bee-photo.webp',illustration:'assets/species/stingless-bee-illustration.webp',note:'ภาพประกอบกลุ่มชันโรง ไม่ใช้ยืนยันสกุลหรือชนิด'},
 {id:'butterfly',category:'pollinator',common:'ผีเสื้อ',scientific:'Lepidoptera',keywords:'ผีเสื้อ แมลงผสมเกสร butterfly',photo:'assets/species/butterfly-photo.webp',illustration:'assets/species/butterfly-illustration.webp',note:'ภาพประกอบระดับอันดับ Lepidoptera'},
 {id:'hoverfly',category:'pollinator',common:'แมลงวันดอกไม้',scientific:'Syrphidae',keywords:'แมลงวันดอกไม้ hoverfly flower fly',photo:'assets/species/hoverfly-photo.webp',illustration:'assets/species/hoverfly-illustration.webp',note:'ภาพประกอบระดับวงศ์ Syrphidae'},
 {id:'forage-plant',category:'plant',common:'พืชดอกแหล่งอาหารผึ้ง (กลุ่มตัวอย่าง)',scientific:'ยังไม่ระบุชนิด',keywords:'พืชอาหารผึ้ง พืชให้น้ำหวาน พืชให้เกสร forage plant',photo:'assets/species/forage-plant-photo.webp',illustration:'assets/species/forage-plant-illustration.webp',note:'ภาพพืชดอกทั่วไป ไม่ใช่ภาพเฉพาะทานตะวัน งา หรือลำไย'},
 ...[['natural-floral-food','อาหารธรรมชาติจากดอกไม้','Floral resources'],['pollen','เกสรดอกไม้','Pollen'],['nectar','น้ำหวานจากดอกไม้','Nectar'],['sugar-syrup','อาหารเสริมชนิดน้ำ','Sugar syrup'],['pollen-substitute','อาหารโปรตีนทดแทนเกสร','Pollen substitute'],['forage-plants','พืชอาหารผึ้งและพืชแหล่งเกสร','Forage plants']].map(([id,common,scientific])=>({id,category:'food',common,scientific,keywords:'อาหารผึ้ง ทรัพยากรอาหาร bee food',photo:`assets/bee-food/${id}.webp`,illustration:null,note:'ภาพตัวอย่างหมวดทรัพยากรอาหาร ไม่ใช้ยืนยันชนิดพืชหรือองค์ประกอบทางโภชนาการ'}))
];
function renderReferenceLibrary(){const grid=$('#referenceGrid');if(!grid)return;const q=($('#referenceSearch')?.value||'').trim().toLowerCase(),f=$('#referenceFilter')?.value||'all';const items=REFERENCE_ITEMS.filter(x=>(f==='all'||x.category===f)&&[x.common,x.scientific,x.keywords].join(' ').toLowerCase().includes(q));grid.innerHTML=items.length?items.map(x=>`<article class="reference-card"><div class="reference-images"><figure><img src="${x.photo}" alt="ภาพจำลองประกอบ ${esc(x.common)}" loading="lazy"><figcaption>ภาพจำลองเสมือนภาพถ่าย</figcaption></figure>${x.illustration?`<figure><img src="${x.illustration}" alt="ภาพวาดประกอบ ${esc(x.common)}" loading="lazy"><figcaption>ภาพวาดประกอบ</figcaption></figure>`:''}</div><div class="reference-card-body"><span class="reference-category">${x.category==='pollinator'?'ผึ้ง / แมลงผสมเกสร':x.category==='plant'?'พืชอาหารผึ้ง':'ทรัพยากรอาหารผึ้ง'}</span><h3>${esc(x.common)}</h3><i>${esc(x.scientific)}</i><p>${esc(x.note)}</p><small>ที่มา: ภาพสร้างด้วย AI สำหรับต้นแบบ BEE BIO-DATA · ใช้งาน Offline</small><button class="btn pale" type="button" data-reference-select="${esc(x.id)}">เลือกภาพนี้เพื่อเปรียบเทียบ</button></div></article>`).join(''):'<div class="empty-state">ไม่พบภาพอ้างอิงที่ตรงกับคำค้น</div>'}
function chooseReference(id){const x=REFERENCE_ITEMS.find(i=>i.id===id);if(!x)return;const values={selectedReferenceId:x.id,selectedReferenceLabel:x.common,selectedReferenceScientific:x.scientific,selectedReferenceAsset:x.photo,selectedReferenceSource:'OpenAI Image Generation · สร้างสำหรับต้นแบบ BEE BIO-DATA',selectedReferenceLicense:'ภาพสร้างด้วย AI สำหรับต้นแบบ; ตรวจสอบเงื่อนไขบริการก่อนเผยแพร่/ใช้เชิงพาณิชย์',selectedReferenceMatchNote:''};Object.entries(values).forEach(([k,v])=>{const el=$('#'+k);if(el)el.value=v});const text=$('#selectedReferenceText');if(text)text.textContent=`${x.common} · ${x.scientific} (ภาพอ้างอิง ไม่ใช่หลักฐานภาคสนาม)`;const thumb=$('#selectedReferenceThumb');if(thumb){thumb.src=x.photo;thumb.classList.remove('hidden')}const match=$('#referenceMatchSelect');if(match)match.value='';show('survey');toast('เลือกภาพอ้างอิงแล้ว · สามารถบันทึกหมายเหตุการเปรียบเทียบในแบบสำรวจ')}
$('#referenceMatchSelect')?.addEventListener('change',e=>{const h=$('#selectedReferenceMatchNote');if(h)h.value=e.target.value});
function clearSelectedReference(){const thumb=$('#selectedReferenceThumb');if(thumb){thumb.removeAttribute('src');thumb.classList.add('hidden')}if($('#referenceMatchSelect'))$('#referenceMatchSelect').value='';['selectedReferenceId','selectedReferenceLabel','selectedReferenceScientific','selectedReferenceAsset','selectedReferenceSource','selectedReferenceLicense','selectedReferenceMatchNote'].forEach(id=>{const el=$('#'+id);if(el)el.value=''});const text=$('#selectedReferenceText');if(text)text.textContent='ยังไม่ได้เลือกภาพอ้างอิง'}
$('#referenceSearch')?.addEventListener('input',renderReferenceLibrary);$('#referenceFilter')?.addEventListener('change',renderReferenceLibrary);$('#referenceGrid')?.addEventListener('click',e=>{const b=e.target.closest('[data-reference-select]');if(b)chooseReference(b.dataset.referenceSelect)});
function refreshObserverOptions(){const list=$('#observerOptions');if(!list)return;let names=[];try{names=JSON.parse(localStorage.getItem('biodata-observers')||'[]')}catch{};if(user?.name&&!names.includes(user.name))names.unshift(user.name);list.innerHTML=[...new Set(names)].map(n=>`<option value="${esc(n)}">`).join('')}
$('#loginForm').addEventListener('submit',e=>{e.preventDefault();const d=new FormData(e.target);user={name:String(d.get('name')).trim(),org:String(d.get('org')||'').trim()};localStorage.setItem('biodata-local-user',JSON.stringify(user));let names=[];try{names=JSON.parse(localStorage.getItem('biodata-observers')||'[]')}catch{};if(user.name&&!names.includes(user.name))names.unshift(user.name);localStorage.setItem('biodata-observers',JSON.stringify(names.slice(0,20)));refreshObserverOptions();start()});

// BEE BIO-DATA 1.7.8 – Geographic Coordinate Fix
const INAT_API='https://api.inaturalist.org/v1/observations';
function inatEsc(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function inatLicenseLabel(value){return value?inatEsc(value):'ไม่ระบุใบอนุญาต'}
function renderInatResults(items){
 const host=$('#inatResults');if(!host)return;
 if(!items.length){host.innerHTML='<div class="card inat-empty">ไม่พบข้อมูลตามเงื่อนไขที่ค้นหา</div>';return}
 host.innerHTML=items.map(o=>{
  const tax=o.taxon||{},photo=o.photos?.[0]||{},url=photo.url?photo.url.replace(/square\.(jpg|jpeg|png)$/i,'medium.$1'):''; 
  const scientific=tax.name||'ยังไม่ระบุชนิด',common=tax.preferred_common_name||'';
  const observer=o.user?.login||'ไม่ระบุผู้บันทึก',place=o.place_guess||'ไม่ระบุพื้นที่';
  const date=o.observed_on||'ไม่ระบุวันที่',license=photo.license_code||'';
  const detail=`https://www.inaturalist.org/observations/${encodeURIComponent(o.id)}`;
  return `<article class="card inat-result-card"><div class="inat-photo">${url?`<img loading="lazy" src="${inatEsc(url)}" alt="${inatEsc(scientific)}">`:'<div class="inat-no-photo">ไม่มีภาพ</div>'}</div><div class="inat-result-body"><div class="inat-taxonomy">${inatEsc(tax.iconic_taxon_name||'สิ่งมีชีวิต')}</div><h3>${inatEsc(scientific)}</h3>${common?`<p class="inat-common">${inatEsc(common)}</p>`:''}<p class="inat-meta"><span>📍 ${inatEsc(place)}</span><span>📅 ${inatEsc(date)}</span><span>ผู้บันทึก: ${inatEsc(observer)}</span></p><p class="inat-license">ใบอนุญาตภาพ: ${inatLicenseLabel(license)}</p><a class="btn pale inat-open" href="${detail}" target="_blank" rel="noopener noreferrer">ดูข้อมูลต้นทาง ↗</a></div></article>`;
 }).join('');
}
let inatSelectedPlace=null;
let inatPlaceTimer=null;
async function searchINaturalistPlaces(query){
 const list=$('#inatPlaceResults'),help=$('#inatPlaceHelp');
 if(!list)return;
 if(!query.trim()){list.classList.add('hidden');list.innerHTML='';return}
 help.textContent='กำลังค้นหาพื้นที่…';
 try{
  const response=await fetch(`https://api.inaturalist.org/v1/places/autocomplete?q=${encodeURIComponent(query)}&per_page=10`,{headers:{Accept:'application/json'}});
  if(!response.ok)throw new Error(`HTTP ${response.status}`);
  const places=await response.json();
  const items=Array.isArray(places)?places:(places.results||[]);
  list.innerHTML=items.length?items.map(p=>`<button type="button" class="inat-place-option" data-place-id="${Number(p.id)}" data-place-name="${inatEsc(p.display_name||p.name||'')}">${inatEsc(p.display_name||p.name||'พื้นที่ไม่ระบุ')}</button>`).join(''):'<div class="inat-place-empty">ไม่พบพื้นที่ ลองใช้ชื่อภาษาอังกฤษ</div>';
  list.classList.remove('hidden');
  help.textContent=items.length?'เลือกพื้นที่จากรายการที่แสดง':'ไม่พบพื้นที่ที่ตรงกับคำค้น';
 }catch(error){list.innerHTML='<div class="inat-place-empty">ค้นหาพื้นที่ไม่สำเร็จ กรุณาลองใหม่</div>';list.classList.remove('hidden');help.textContent='ไม่สามารถค้นหาพื้นที่ได้ในขณะนี้'}
}
$('#inatPlaceQuery')?.addEventListener('input',e=>{
 clearTimeout(inatPlaceTimer);
 const value=e.target.value;
 $('#inatPlaceId').value='';
 inatSelectedPlace=null;
 inatPlaceTimer=setTimeout(()=>searchINaturalistPlaces(value),450);
});
$('#inatPlaceResults')?.addEventListener('click',e=>{
 const button=e.target.closest('[data-place-id]');
 if(!button)return;
 inatSelectedPlace={id:button.dataset.placeId,name:button.dataset.placeName};
 $('#inatPlaceId').value=inatSelectedPlace.id;
 $('#inatPlaceQuery').value=inatSelectedPlace.name;
 $('#inatPlaceResults').classList.add('hidden');
 $('#inatPlaceHelp').textContent=`เลือกพื้นที่: ${inatSelectedPlace.name}`;
});
$('#inatClearPlace')?.addEventListener('click',()=>{
 inatSelectedPlace=null;$('#inatPlaceId').value='';$('#inatPlaceQuery').value='';
 $('#inatPlaceResults').classList.add('hidden');
 $('#inatPlaceHelp').textContent='ค้นหาทั่วประเทศไทย';
});
let inatSelectedTaxon=null;
let inatTaxonTimer=null;
let inatTaxonRequest=0;
function normalizeTaxonResults(payload){
 if(Array.isArray(payload))return payload;
 if(Array.isArray(payload?.results))return payload.results;
 if(Array.isArray(payload?.taxa))return payload.taxa;
 return [];
}
function renderTaxonSuggestions(items){
 const box=$('#inatTaxonSuggestions'),help=$('#inatTaxonHelp');
 if(!box)return;
 if(!items.length){
  box.innerHTML='<div class="inat-taxon-empty">ไม่พบชื่อชนิดที่ตรงกัน ลองค้นด้วยชื่อวิทยาศาสตร์ภาษาอังกฤษ</div>';
  box.classList.remove('hidden');
  if(help)help.textContent='ไม่พบรายการแนะนำจาก iNaturalist';
  return;
 }
 box.innerHTML=items.slice(0,10).map(t=>{
  const name=t.name||'ไม่ทราบชื่อ',common=t.preferred_common_name||'',rank=t.rank||'taxon';
  const group=t.iconic_taxon_name||t.iconic_taxon?.name||'';
  const photo=t.default_photo?.medium_url||t.default_photo?.url||'';
  return `<button type="button" class="inat-taxon-option" data-taxon-id="${Number(t.id)}" data-taxon-name="${inatEsc(name)}" data-taxon-rank="${inatEsc(rank)}" data-taxon-common="${inatEsc(common)}">
   ${photo?`<img src="${inatEsc(photo)}" alt="" loading="lazy">`:'<span class="inat-taxon-option-icon">🔎</span>'}
   <span class="inat-taxon-option-text"><strong>${inatEsc(name)}</strong>${common?`<small>${inatEsc(common)}</small>`:''}<small>${inatEsc(rank)}${group?' · '+inatEsc(group):''}</small></span>
   <span class="inat-taxon-option-arrow">เลือก</span>
  </button>`;
 }).join('');
 box.classList.remove('hidden');
 if(help)help.textContent='เลือกชื่อวิทยาศาสตร์ที่ตรงกับสิ่งมีชีวิตที่ต้องการค้นหา';
}
async function searchINaturalistTaxa(query){
 const box=$('#inatTaxonSuggestions'),help=$('#inatTaxonHelp');
 if(!box)return;
 const requestId=++inatTaxonRequest;
 if(!query.trim()){box.classList.add('hidden');box.innerHTML='';return}
 if(help)help.textContent='กำลังค้นหาชื่อชนิดใน iNaturalist…';
 try{
  const url=`https://api.inaturalist.org/v1/taxa/autocomplete?q=${encodeURIComponent(query)}&per_page=10&is_active=true`;
  const response=await fetch(url,{headers:{Accept:'application/json'}});
  if(!response.ok)throw new Error(`HTTP ${response.status}`);
  const items=normalizeTaxonResults(await response.json());
  if(requestId!==inatTaxonRequest)return;
  renderTaxonSuggestions(items);
 }catch(error){
  if(requestId!==inatTaxonRequest)return;
  box.innerHTML='<div class="inat-taxon-empty">ค้นหาชื่อชนิดไม่สำเร็จ กรุณาลองใหม่</div>';
  box.classList.remove('hidden');
  if(help)help.textContent='ไม่สามารถเชื่อมต่อ Taxonomy API ได้';
 }
}
$('#inatQuery')?.addEventListener('input',e=>{
 clearTimeout(inatTaxonTimer);
 inatSelectedTaxon=null;
 $('#inatTaxonId').value='';
 $('#inatSelectedTaxon').classList.add('hidden');
 const value=e.target.value;
 inatTaxonTimer=setTimeout(()=>searchINaturalistTaxa(value),400);
});
$('#inatTaxonSuggestions')?.addEventListener('click',e=>{
 const button=e.target.closest('[data-taxon-id]');
 if(!button)return;
 inatSelectedTaxon={
  id:button.dataset.taxonId,
  name:button.dataset.taxonName,
  rank:button.dataset.taxonRank,
  common:button.dataset.taxonCommon
 };
 $('#inatTaxonId').value=inatSelectedTaxon.id;
 $('#inatQuery').value=inatSelectedTaxon.name;
 const selected=$('#inatSelectedTaxon');
 selected.innerHTML=`<span><strong>${inatEsc(inatSelectedTaxon.name)}</strong>${inatSelectedTaxon.common?` · ${inatEsc(inatSelectedTaxon.common)}`:''} <small>(${inatEsc(inatSelectedTaxon.rank)})</small></span><button type="button" id="inatClearTaxon" aria-label="ล้างชนิดที่เลือก">เปลี่ยน</button>`;
 selected.classList.remove('hidden');
 $('#inatTaxonSuggestions').classList.add('hidden');
 $('#inatTaxonHelp').textContent=`เลือกชนิดแล้ว · Taxon ID: ${inatSelectedTaxon.id}`;
});
$('#inatSelectedTaxon')?.addEventListener('click',e=>{
 if(e.target.closest('#inatClearTaxon')){
  inatSelectedTaxon=null;$('#inatTaxonId').value='';
  $('#inatSelectedTaxon').classList.add('hidden');
  $('#inatQuery').focus();
  $('#inatTaxonHelp').textContent='พิมพ์ชื่อชนิด แล้วเลือกชื่อวิทยาศาสตร์จากรายการแนะนำ';
 }
});

let inatObservationMap=null;
let inatObservationLayer=null;
let inatGeoLastItems=[];
let inatProvinceFilter='all';
let inatSpeciesComparisons=[];
let inatCurrentComparison=null;
function inatProvinceCounts(items){
 const counts={};
 items.forEach(o=>{const province=inatProvinceFromPlace(o.place_guess);counts[province]=(counts[province]||0)+1});
 return counts;
}
function renderInatProvinceFilter(items){
 const select=$('#inatProvinceFilter');if(!select)return;
 const provinces=[...new Set(items.map(o=>inatProvinceFromPlace(o.place_guess)))].sort((a,b)=>a.localeCompare(b,'th'));
 select.innerHTML='<option value="all">ทุกจังหวัด</option>'+provinces.map(p=>`<option value="${inatEsc(p)}">${inatEsc(p)}</option>`).join('');
 if(!provinces.includes(inatProvinceFilter))inatProvinceFilter='all';
 select.value=inatProvinceFilter;
}
function renderInatSpeciesComparison(){
 const host=$('#inatSpeciesComparison');if(!host)return;
 if(!inatSpeciesComparisons.length){host.innerHTML='<p class="field-help">เพิ่มชนิดพันธุ์จากการค้นหาแต่ละครั้ง เพื่อเปรียบเทียบจำนวน Observation</p>';return}
 const max=Math.max(1,...inatSpeciesComparisons.map(x=>x.total));
 host.innerHTML=inatSpeciesComparisons.map((x,i)=>`<div class="inat-province-row"><div><span>${inatEsc(x.name)}</span><strong>${Number(x.total).toLocaleString('en-US')}</strong></div><div class="inat-bar"><i style="width:${Math.max(2,x.total/max*100)}%"></i></div><button type="button" class="mini-btn" data-remove-inat-comparison="${i}">นำออก</button></div>`).join('')+'<p class="field-help">เปรียบเทียบจากยอด Observation ที่ API รายงาน ภายใต้พื้นที่ค้นหาและเงื่อนไขที่เลือกในแต่ละครั้ง</p>';
}
async function addCurrentInatSpeciesComparison(){
 if(!inatCurrentComparison)return toast('กรุณาค้นหาชนิดพันธุ์ก่อน');
 const existing=inatSpeciesComparisons.find(x=>String(x.taxonId)===String(inatCurrentComparison.taxonId));
 if(existing)Object.assign(existing,inatCurrentComparison);else inatSpeciesComparisons.push({...inatCurrentComparison});
 renderInatSpeciesComparison();toast('เพิ่มชนิดพันธุ์ในการเปรียบเทียบแล้ว');
}

function inatProvinceFromPlace(place){
 const raw=String(place||'').split(',').map(x=>x.trim()).filter(Boolean);
 if(!raw.length)return 'ไม่ระบุจังหวัด';
 const cleaned=raw.filter(x=>!/Thailand|ประเทศไทย|^TH$/i.test(x)&&!/^\d{5,6}$/.test(x)&&!/^\d{4,6}\s/.test(x));
 if(!cleaned.length)return 'ไม่ระบุจังหวัด';
 let candidate=cleaned[cleaned.length-1].replace(/\b\d{5,6}\b/g,'').trim();
 candidate=candidate.replace(/\b(Province|จังหวัด)\b/ig,'').trim();
 return candidate||'ไม่ระบุจังหวัด';
}
function inatBaseObservationParams(taxonId,placeId,group){
 const p=new URLSearchParams({taxon_id:taxonId,per_page:'1',order:'desc',order_by:'observed_on'});
 if(placeId)p.set('place_id',placeId);
 if(group)p.append('iconic_taxa[]',group);
 return p;
}
async function inatFetchTotal(taxonId,placeId,group){
 const p=inatBaseObservationParams(taxonId,placeId,group);
 const r=await fetch(`${INAT_API}?${p.toString()}`,{headers:{Accept:'application/json'}});
 if(!r.ok)throw new Error(`HTTP ${r.status}`);
 const d=await r.json();return Number(d.total_results||0);
}

async function allExternalImports(){
 await ensureDB();
 return new Promise((ok,no)=>{const r=db.transaction(EXTERNAL_IMPORTS).objectStore(EXTERNAL_IMPORTS).getAll();r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
}
async function importInatObservation(o){
 if(!o?.id)return toast('ไม่พบรหัส Observation');
 await ensureDB();
 const coordinates=getObservationCoordinates(o),tax=o.taxon||{},photo=o.photos?.[0]||{};
 const item={id:'inat-'+String(o.id),externalId:String(o.id),source:'iNaturalist',sourceType:'external-public-observation',projectSurvey:false,importedAt:new Date().toISOString(),taxonId:tax.id||null,scientificName:tax.name||'',commonName:tax.preferred_common_name||'',observedOn:o.observed_on||null,observer:o.user?.login||'',placeGuess:o.place_guess||'',latitude:coordinates?.lat??null,longitude:coordinates?.lng??null,photoUrl:photo.url||'',photoLicense:photo.license_code||null,sourceUrl:'https://www.inaturalist.org/observations/'+encodeURIComponent(o.id),licenseNotice:'ตรวจสอบใบอนุญาตและเงื่อนไขของ Observation/ภาพที่หน้าต้นทางก่อนใช้ซ้ำ',rawObservation:o};
 await new Promise((ok,no)=>{const r=db.transaction(EXTERNAL_IMPORTS,'readwrite').objectStore(EXTERNAL_IMPORTS).put(item);r.onsuccess=()=>ok();r.onerror=()=>no(r.error)});
 try{await logAudit('import','system',item.id,'คัดเลือก Observation จาก iNaturalist เข้าคลังข้อมูลภายนอกในอุปกรณ์: '+item.scientificName,null,{source:item.source,externalId:item.externalId,projectSurvey:false})}catch(e){console.warn('External import audit failed',e)}
 await renderExternalImportPanel();toast('บันทึก Observation ในคลังข้อมูลภายนอกของอุปกรณ์แล้ว');
}
async function renderExternalImportPanel(){
 const host=$('#inatImportList'),count=$('#inatImportCount');if(!host)return;
 const items=(await allExternalImports()).sort((a,b)=>(b.importedAt||'').localeCompare(a.importedAt||''));
 if(count)count.textContent=items.length;
 host.innerHTML=items.length?items.map(x=>`<article class="inat-import-item"><div><strong>${inatEsc(x.scientificName||x.commonName||x.externalId)}</strong><p>${inatEsc(x.placeGuess||'ไม่ระบุพื้นที่')} · ${inatEsc(x.observedOn||'ไม่ระบุวันที่')}</p><small>แหล่งข้อมูลภายนอก: iNaturalist · ไม่ใช่ข้อมูลสำรวจโครงการ</small></div><a href="${inatEsc(x.sourceUrl)}" target="_blank" rel="noopener noreferrer">ต้นทาง ↗</a></article>`).join(''):'<p class="field-help">ยังไม่มี Observation ที่คัดเลือกนำเข้า</p>';
}
async function exportExternalImports(){
 const items=await allExternalImports();if(!items.length)return toast('ยังไม่มีข้อมูลภายนอกสำหรับส่งออก');
 downloadBlob(JSON.stringify({schema:'BEE-BIO-DATA-EXTERNAL-OBSERVATIONS',version:1,exportedAt:new Date().toISOString(),destinationStatus:'local-export-for-university-central-database-import',records:items},null,2),'bee-bio-data-inaturalist-import-'+today()+'.json','application/json;charset=utf-8');
 toast('ส่งออก JSON แล้ว · ยังไม่ได้ส่งขึ้น Server กลาง');
}

function showInatMapDetail(o){
 const tax=o.taxon||{},photo=o.photos?.[0]||{},coordinates=getObservationCoordinates(o);
 const host=$('#inatMapDetail');if(!host)return;
 const img=photo.url?photo.url.replace(/square\.(jpg|jpeg|png)$/i,'medium.$1'):'';
 const detail=`https://www.inaturalist.org/observations/${encodeURIComponent(o.id)}`;
 host.innerHTML=`<div class="inat-map-detail-inner">${img?`<img src="${inatEsc(img)}" alt="" loading="lazy">`:''}<div><strong>${inatEsc(tax.name||'ไม่ระบุชนิด')}</strong><p>${inatEsc(tax.preferred_common_name||'')}</p><p>📍 ${inatEsc(o.place_guess||'ไม่ระบุพื้นที่')} · ${inatEsc(o.observed_on||'ไม่ระบุวันที่')}</p><p>ผู้บันทึก: ${inatEsc(o.user?.login||'ไม่ระบุ')}</p>${coordinates?`<p>พิกัด: ${coordinates.lat.toFixed(6)}, ${coordinates.lng.toFixed(6)}</p>`:''}<a href="${detail}" target="_blank" rel="noopener noreferrer">เปิด Observation ต้นทาง ↗</a><p><button type="button" class="btn pale" data-import-inat="${inatEsc(o.id)}">เลือกนำเข้าในคลังข้อมูลภายนอก</button></p><small>ข้อมูลนี้มาจาก iNaturalist ไม่ใช่ข้อมูลสำรวจของโครงการ</small></div></div>`;
}
// iNaturalist API may expose coordinates as latitude/longitude, GeoJSON [longitude, latitude],
// or a location string formatted as "latitude,longitude".
function getObservationCoordinates(o){
 if(!o||typeof o!=='object')return null;
 const valid=(lat,lng)=>{
  if(lat===null||lat===undefined||lng===null||lng===undefined||lat===''||lng==='')return null;
  lat=Number(lat);lng=Number(lng);
  return Number.isFinite(lat)&&Number.isFinite(lng)&&lat>=-90&&lat<=90&&lng>=-180&&lng<=180
   ? {lat,lng}:null;
 };
 const direct=valid(o.latitude,o.longitude);
 if(direct)return direct;
 const coords=o.geojson?.coordinates;
 if(Array.isArray(coords)&&coords.length>=2){
  const point=valid(coords[1],coords[0]);
  if(point)return point;
 }
 if(Array.isArray(o.coordinates)&&o.coordinates.length>=2){
  const point=valid(o.coordinates[1],o.coordinates[0]);
  if(point)return point;
 }
 if(typeof o.location==='string'){
  const parts=o.location.split(',').map(x=>x.trim());
  if(parts.length===2){
   const point=valid(parts[0],parts[1]);
   if(point)return point;
  }
 }
 return null;
}
function renderInatObservationMap(items){
 const panel=$('#inatGeoPanel');if(!panel)return;
 panel.hidden=false;
 const geoItems=items.filter(o=>getObservationCoordinates(o)!==null);
 inatGeoLastItems=geoItems;
 renderInatProvinceFilter(geoItems);
 const visibleItems=inatProvinceFilter==='all'?geoItems:geoItems.filter(o=>inatProvinceFromPlace(o.place_guess)===inatProvinceFilter);
 const mapHost=$('#inatObservationMap');
 if(!window.L||!mapHost){if(mapHost)mapHost.innerHTML='<div class="inat-map-unavailable">ไม่สามารถโหลดแผนที่ได้ กรุณาเชื่อมต่ออินเทอร์เน็ต</div>';return}
 if(!inatObservationMap){
  inatObservationMap=L.map(mapHost,{scrollWheelZoom:false}).setView([15.2,101],6);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; OpenStreetMap contributors'}).addTo(inatObservationMap);
  inatObservationLayer=L.layerGroup().addTo(inatObservationMap);
 }
 inatObservationLayer.clearLayers();
 visibleItems.forEach(o=>{
  const tax=o.taxon||{},coordinates=getObservationCoordinates(o);
  const marker=L.marker([coordinates.lat,coordinates.lng]);
  marker.bindTooltip(inatEsc(tax.name||'Observation'));
  marker.on('click',()=>showInatMapDetail(o));
  marker.addTo(inatObservationLayer);
 });
 if(visibleItems.length){
  const bounds=L.latLngBounds(visibleItems.map(o=>{const c=getObservationCoordinates(o);return [c.lat,c.lng]}));
  inatObservationMap.fitBounds(bounds,{padding:[24,24],maxZoom:13});
  showInatMapDetail(visibleItems[0]);
 }else{
  inatObservationMap.setView([15.2,101],6);
  const detail=$('#inatMapDetail');if(detail)detail.textContent='ไม่มี Observation ที่ตรงกับจังหวัดที่เลือก';
 }
 setTimeout(()=>inatObservationMap.invalidateSize(),250);
 const help=$('#inatMapHelp');if(help)help.textContent=`แสดง ${visibleItems.length} จุดจาก ${geoItems.length} จุดที่มีพิกัดจริง · ${inatProvinceFilter==='all'?'ทุกจังหวัด':inatProvinceFilter}`;
}

function renderInatProvinceStats(items){
 const counts=inatProvinceCounts(items);
 const entries=Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,12);
 const host=$('#inatProvinceStats');
 if(!entries.length){host.textContent='ไม่มีข้อมูลตำแหน่งเพียงพอสำหรับสรุปจังหวัด';return}
 const max=entries[0][1]||1;
 host.innerHTML=entries.map(([name,count])=>`<div class="inat-province-row"><div><span>${inatEsc(name)}</span><strong>${count}</strong></div><div class="inat-bar"><i style="width:${Math.max(3,count/max*100)}%"></i></div></div>`).join('');
}
async function loadInatGeography(taxonId,placeId,country,group,selectedName){
 const panel=$('#inatGeoPanel');
 if(!panel)throw new Error('ไม่พบส่วนแสดงแผนที่ กรุณาอัปเดต index.html ให้เป็นรุ่นเดียวกับ app.js');
 panel.hidden=false;
 $('#inatGeoKpis').innerHTML='<div class="inat-kpi"><strong>กำลังคำนวณ…</strong><span>ข้อมูลระดับประเทศ</span></div><div class="inat-kpi"><strong>กำลังคำนวณ…</strong><span>พื้นที่ที่เลือก</span></div><div class="inat-kpi"><strong>กำลังโหลด…</strong><span>จุดบนแผนที่</span></div>';
 $('#inatProvinceStats').textContent='กำลังสรุปจังหวัดจากรายการ Observation…';
 $('#inatDistributionCompare').textContent='กำลังเปรียบเทียบจำนวนข้อมูล…';
 const countryId='6967';
 const countryScope=country==='thailand'||placeId?countryId:'';
 const selectedScope=placeId||(country==='thailand'?countryId:'');
 const base=inatBaseObservationParams(taxonId,selectedScope,group);
 base.set('per_page','200');
 base.append('has[]','geo');
 const [countryTotal,selectedTotal,geoResponse]=await Promise.all([
  inatFetchTotal(taxonId,countryScope,group),
  inatFetchTotal(taxonId,selectedScope,group),
  fetch(`${INAT_API}?${base.toString()}`,{headers:{Accept:'application/json'}})
 ]);
 if(!geoResponse.ok)throw new Error(`Map data HTTP ${geoResponse.status}`);
 const geoData=await geoResponse.json();
 let items=Array.isArray(geoData.results)?geoData.results:[];
 let geoItems=items.filter(o=>getObservationCoordinates(o)!==null);
 let fallbackUsed=false;
 if(!items.length||!geoItems.length){
  const fallbackParams=inatBaseObservationParams(taxonId,selectedScope,group);
  fallbackParams.set('per_page','200');
  const fallbackResponse=await fetch(`${INAT_API}?${fallbackParams.toString()}`,{headers:{Accept:'application/json'}});
  if(!fallbackResponse.ok)throw new Error(`Map fallback HTTP ${fallbackResponse.status}`);
  const fallbackData=await fallbackResponse.json();
  const fallbackItems=Array.isArray(fallbackData.results)?fallbackData.results:[];
  const fallbackGeo=fallbackItems.filter(o=>getObservationCoordinates(o)!==null);
  if(fallbackGeo.length>geoItems.length||!items.length){
   items=fallbackItems;
   geoItems=fallbackGeo;
   fallbackUsed=true;
  }
 }
 inatCurrentComparison={taxonId:String(taxonId),name:selectedName||('Taxon '+taxonId),total:selectedTotal,area:placeId?($('#inatPlaceQuery')?.value||'พื้นที่ที่เลือก'):country==='thailand'?'ประเทศไทย':'ทั่วโลก',provinceCounts:inatProvinceCounts(geoItems)};
 renderInatSpeciesComparison();
 $('#inatGeoKpis').innerHTML=`<div class="inat-kpi"><strong>${countryTotal.toLocaleString('en-US')}</strong><span>Observation ในประเทศไทย</span></div><div class="inat-kpi"><strong>${selectedTotal.toLocaleString('en-US')}</strong><span>${inatEsc(placeId?($('#inatPlaceQuery')?.value||'พื้นที่ที่เลือก'):country==='thailand'?'ประเทศไทย':'พื้นที่ทั่วโลก')}</span></div><div class="inat-kpi"><strong>${geoItems.length}</strong><span>จุดพิกัดที่โหลดได้</span></div>`;
 renderInatObservationMap(items);
 renderInatProvinceStats(items);
 $('#inatProvinceStats').insertAdjacentHTML('beforebegin','<p class="field-help">หมายเหตุ: สรุปจังหวัดจาก Observation ที่โหลดมาเพื่อแสดงแผนที่ (สูงสุด 200 รายการ) ไม่ใช่ยอดรวมทุก Observation ของแต่ละจังหวัด</p>');
 const pct=countryTotal?Math.min(100,selectedTotal/countryTotal*100):0;
 $('#inatDistributionCompare').innerHTML=`<div class="inat-compare-label"><span>พื้นที่ที่เลือกเทียบกับประเทศไทย</span><strong>${pct.toFixed(1)}%</strong></div><div class="inat-bar inat-compare-bar"><i style="width:${pct}%"></i></div><p>ประเทศไทย ${countryTotal.toLocaleString('en-US')} รายการ</p><p>พื้นที่ที่เลือก ${selectedTotal.toLocaleString('en-US')} รายการ</p><small>สัดส่วนนี้คำนวณจากจำนวน Observation ตามขอบเขตพื้นที่ที่ API ส่งกลับ ไม่ใช่สัดส่วนประชากรหรือความชุกของชนิดพันธุ์</small>`;
 const missing=Math.max(0,items.length-geoItems.length);
 const help=$('#inatMapHelp');
 if(help)help.textContent=`โหลดข้อมูล ${items.length} รายการ · มีพิกัด ${geoItems.length} รายการ · ไม่มีพิกัด ${missing} รายการ${fallbackUsed?' · ใช้การค้นหาสำรองโดยไม่บังคับ has[]=geo':''}`;
}

async function searchINaturalist(event){
 event?.preventDefault();
 const query=$('#inatQuery')?.value.trim();if(!query)return toast('กรุณาระบุชื่อสิ่งมีชีวิต');
 const taxonId=$('#inatTaxonId')?.value;
 if(!taxonId){
  $('#inatTaxonHelp').textContent='กรุณาเลือกชื่อชนิดจากรายการแนะนำก่อนค้นหา';
  $('#inatQuery').focus();
  if($('#inatTaxonSuggestions').classList.contains('hidden'))searchINaturalistTaxa(query);
  return;
 }
 const btn=$('#inatSearchBtn'),status=$('#inatStatus'),host=$('#inatResults');
 btn.disabled=true;btn.textContent='กำลังค้นหา…';status.textContent='กำลังค้นหาชนิดและพื้นที่ที่เลือก';host.innerHTML='';
 try{
  const country=$('#inatCountry')?.value;
  const selectedPlace=$('#inatPlaceId')?.value;
  const placeId=selectedPlace||(country==='thailand'?'6967':'');
  const group=$('#inatGroup').value;
  const limit=$('#inatLimit').value;
  // Keep the selected taxon and geographic scope fixed. Fallback relaxes
  // only photo/geolocation requirements, never silently broadens the area.
  const tiers=[
   {label:'มีภาพถ่ายและพิกัด',filters:['photos','geo']},
   {label:'มีภาพถ่าย (ไม่บังคับพิกัด)',filters:['photos']},
   {label:'ข้อมูลทั้งหมดในพื้นที่ (ไม่บังคับภาพและพิกัด)',filters:[]}
  ];
  let finalData=null,usedTier=null,attempts=[];
  for(const tier of tiers){
   const params=new URLSearchParams({taxon_id:taxonId,per_page:limit,order:'desc',order_by:'observed_on'});
   if(placeId)params.set('place_id',placeId);
   if(group)params.append('iconic_taxa[]',group);
   tier.filters.forEach(f=>params.append('has[]',f));
   const url=`${INAT_API}?${params.toString()}`;
   status.textContent=`กำลังค้นหา ${inatSelectedTaxon?.name||query} · ${tier.label}`;
   const response=await fetch(url,{headers:{Accept:'application/json'}});
   if(!response.ok)throw new Error(`บริการตอบกลับสถานะ ${response.status}`);
   const data=await response.json();
   attempts.push({label:tier.label,total:Number(data.total_results||0)});
   if((data.results||[]).length){
    finalData=data;usedTier=tier;break;
   }
   finalData=data;usedTier=tier;
  }
  renderInatResults(finalData?.results||[]);
  try{
   await loadInatGeography(taxonId,placeId,country,group,inatSelectedTaxon?.name||query);
  }catch(geoError){
   const geoPanel=$('#inatGeoPanel');
   if(geoPanel)geoPanel.hidden=false;
   if($('#inatGeoKpis'))$('#inatGeoKpis').textContent='ไม่สามารถโหลดข้อมูลแผนที่และสถิติพื้นที่ได้';
   if($('#inatMapDetail'))$('#inatMapDetail').textContent=`ข้อผิดพลาดส่วนแผนที่: ${geoError.message}`;
  }
  const total=Number(finalData?.total_results||0);
  const areaLabel=selectedPlace?($('#inatPlaceQuery')?.value||'พื้นที่ที่เลือก'):placeId?'ประเทศไทย':'ทั่วโลก';
  if((finalData?.results||[]).length){
   const relaxed=usedTier!==tiers[0];
   status.textContent=`พบ ${total} รายการ · แสดง ${(finalData.results||[]).length} รายการแรก · ${inatSelectedTaxon?.name||query} · ${areaLabel}${relaxed?' · '+usedTier.label:''}`;
   if(relaxed){
    const note=document.createElement('div');
    note.className='card inat-fallback-note';
    note.textContent=`ไม่พบข้อมูลที่มีทั้งภาพและพิกัด ระบบจึงขยายเงื่อนไขเป็น “${usedTier.label}” โดยยังคงชนิดพันธุ์และพื้นที่เดิม`;
    host.prepend(note);
   }
  }else{
   status.textContent=`ไม่พบ Observation · ${inatSelectedTaxon?.name||query} · ${areaLabel}`;
   const diagnostic=document.createElement('div');
   diagnostic.className='card inat-fallback-note';
   diagnostic.innerHTML='<strong>ตรวจสอบเงื่อนไขการค้นหาแล้ว 3 ระดับ</strong><ul>'+attempts.map(a=>`<li>${inatEsc(a.label)}: ${a.total} รายการ</li>`).join('')+'</ul><p>ระบบยังคงชนิดพันธุ์และพื้นที่ที่เลือกไว้ ไม่ได้ขยายไปค้นหาพื้นที่อื่นโดยอัตโนมัติ</p><p>หากต้องการเปรียบเทียบ ให้เปลี่ยนพื้นที่เป็นประเทศไทยหรือทั่วโลกแล้วค้นหาอีกครั้ง</p>';
   host.prepend(diagnostic);
  }
 }catch(error){
  status.textContent='ไม่สามารถเชื่อมต่อ iNaturalist ได้ในขณะนี้';
  host.innerHTML=`<div class="card inat-empty">เกิดข้อผิดพลาด: ${inatEsc(error.message)}<br>โปรดตรวจสอบอินเทอร์เน็ตแล้วลองใหม่</div>`;
 }finally{btn.disabled=false;btn.textContent='ค้นหาข้อมูลจาก iNaturalist'}
}
$('#inatSearchForm')?.addEventListener('submit',searchINaturalist);
$('#inatMapDetail')?.addEventListener('click',e=>{const btn=e.target.closest('[data-import-inat]');if(!btn)return;const observation=inatGeoLastItems.find(o=>String(o.id)===String(btn.dataset.importInat));if(observation)importInatObservation(observation)});
$('#inatProvinceFilter')?.addEventListener('change',e=>{inatProvinceFilter=e.target.value;renderInatObservationMap(inatGeoLastItems)});
$('#inatAddSpeciesComparison')?.addEventListener('click',addCurrentInatSpeciesComparison);
$('#inatSpeciesComparison')?.addEventListener('click',e=>{const btn=e.target.closest('[data-remove-inat-comparison]');if(!btn)return;inatSpeciesComparisons.splice(Number(btn.dataset.removeInatComparison),1);renderInatSpeciesComparison()});
$('#inatExportImports')?.addEventListener('click',exportExternalImports);
renderExternalImportPanel().catch(e=>console.warn('External import panel unavailable',e));

async function start(){await initProvinceOptions();if(!user){$('#login').classList.remove('hidden');$('#app').classList.add('hidden');return}$('#login').classList.add('hidden');$('#app').classList.remove('hidden');await logAudit('login','system','local-session','เข้าสู่ระบบโปรไฟล์บนอุปกรณ์');show('dashboard')}
['dashProvince','dashDistrict','dashFrom','dashTo'].forEach(id=>$('#'+id)?.addEventListener('change',()=>{if(id==='dashProvince')renderDashboardFilters();refresh()}));$('#clearDashFilters')?.addEventListener('click',()=>{['dashProvince','dashDistrict'].forEach(id=>{if($('#'+id))$('#'+id).value='all'});['dashFrom','dashTo'].forEach(id=>{if($('#'+id))$('#'+id).value=''});renderDashboardFilters();refresh()});
$('#surveyForm').addEventListener('submit',async e=>{e.preventDefault();const f=e.target,d=new FormData(f),category=d.get('category');if(category==='plant'&&!String(d.get('plantName')||'').trim())return toast('กรุณาระบุชื่อพืช');const area=selectedArea('survey'),province=area.province,district=area.district,subdistrict=area.subdistrict;const v={id:uid(),category,province,provinceCode:area.provinceCode,district,districtCode:area.districtCode,subdistrict,subdistrictCode:area.subdistrictCode,site:[subdistrict,district,province].filter(Boolean).join(' / '),round:Number(d.get('round')),date:d.get('date'),observer:String(d.get('observer')).trim(),group:d.get('group'),species:String(d.get('species')||'').trim(),speciesIdentificationStatus:'pending',count:Number(d.get('count')||0),behavior:d.get('behavior'),hostPlant:d.get('hostPlant'),foodSourceType:d.get('foodSourceType')||'',foodSourceDetail:String(d.get('foodSourceDetail')||'').trim(),plantName:String(d.get('plantName')||'').trim(),scientificName:d.get('scientificName'),flowering:d.get('flowering'),plantNotes:d.get('plantNotes'),habitat:d.get('habitat'),weather:d.get('weather'),lat:d.get('lat')?Number(d.get('lat')):null,lng:d.get('lng')?Number(d.get('lng')):null,notes:d.get('notes'),referenceImage:(d.get('referenceImageId')?{id:d.get('referenceImageId'),label:d.get('referenceImageLabel'),scientificName:d.get('referenceImageScientific'),asset:d.get('referenceImageAsset'),source:d.get('referenceImageSource'),license:d.get('referenceImageLicense'),matchNote:d.get('referenceMatchNote')}:null),createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),version:1,syncStatus:'pending',qcStatus:'draft'};try{await ensureDB();await put(v);try{await enqueueSync('record',v.id)}catch(syncErr){console.warn('Sync queue unavailable:',syncErr)}try{await logAudit('create','record',v.id,'บันทึกข้อมูลสำรวจ: '+labelOf(v),null,{category:v.category,province:v.province,district:v.district,subdistrict:v.subdistrict,observer:v.observer})}catch(auditErr){console.warn('Audit log unavailable:',auditErr)}f.reset();f.elements.date.value=today();f.elements.observer.value=user.name;clearSelectedReference();await refresh();toast('บันทึกข้อมูลในอุปกรณ์แล้ว');show('records')}catch(err){toast('บันทึกไม่สำเร็จ: '+err.message)}});
$('#category').addEventListener('change',e=>{const plant=e.target.value==='plant';$('#pollFields').classList.toggle('hidden',plant);$('#plantFields').classList.toggle('hidden',!plant)});
const organismPreviews={
 'ผึ้งพันธุ์':{photo:'assets/species/honeybee-photo.webp',illustration:'assets/species/honeybee-illustration.webp',title:'ผึ้งพันธุ์',desc:'ภาพตัวอย่างผึ้งเลี้ยง ใช้ประกอบการเลือกกลุ่มผึ้งพันธุ์'},
 'ผึ้งพื้นเมือง':{photo:'assets/species/native-bee-photo.webp',illustration:'assets/species/native-bee-illustration.webp',title:'ผึ้งพื้นเมือง',desc:'ภาพตัวอย่างผึ้งท้องถิ่นที่พบในระบบนิเวศธรรมชาติ'},
 'ผึ้งชันโรง':{photo:'assets/species/stingless-bee-photo.webp',illustration:'assets/species/stingless-bee-illustration.webp',title:'ผึ้งชันโรง',desc:'ภาพตัวอย่างผึ้งไม่มีเหล็กใน ใช้ประกอบการสำรวจ'},
 'ผึ้งป่า':{photo:'assets/species/native-bee-photo.webp',illustration:'assets/species/native-bee-illustration.webp',title:'ผึ้งป่า',desc:'ภาพตัวอย่างผึ้งที่พบหากินหรือทำรังในธรรมชาติ'},
 'แมลงผสมเกสรอื่น ๆ':{photo:'assets/species/butterfly-photo.webp',illustration:'assets/species/butterfly-illustration.webp',title:'แมลงผสมเกสรอื่น ๆ',desc:'ภาพตัวอย่างผีเสื้อและแมลงที่ช่วยถ่ายละอองเรณู'}
};
const speciesDetails={
 'Apis cerana':{common:'ผึ้งโพรง',scientific:'Apis cerana',photo:'honeybee'},
 'Apis dorsata':{common:'ผึ้งหลวง',scientific:'Apis dorsata',photo:'honeybee'},
 'Tetragonula sp.':{common:'ผึ้งชันโรง',scientific:'Tetragonula sp.',photo:'stingless-bee'},
 'ผีเสื้อ':{common:'ผีเสื้อ',scientific:'Lepidoptera',photo:'butterfly'},
 'แมลงวันดอกไม้':{common:'แมลงวันดอกไม้',scientific:'Syrphidae',photo:'hoverfly'}
};
function updateOrganismPreview(){const group=$('#organismGroup')?.value,p=organismPreviews[group];if(!p)return;$('#groupPhoto').src=p.photo;$('#groupPhoto').alt='ภาพถ่ายตัวอย่าง'+p.title;$('#groupIllustration').src=p.illustration;$('#groupIllustration').alt='ภาพวาดประกอบ'+p.title;$('#groupPreviewTitle').textContent=p.title;$('#groupPreviewDescription').textContent=p.desc;updateSpeciesPreview()}
function updateSpeciesPreview(){const raw=$('#speciesInput')?.value.trim(),d=speciesDetails[raw];if(d){$('#groupPreviewTitle').textContent=d.common;$('#speciesScientific').textContent='ชื่อวิทยาศาสตร์: '+d.scientific;$('#groupPhoto').src=`assets/species/${d.photo}-photo.webp`;$('#groupIllustration').src=`assets/species/${d.photo}-illustration.webp`;$('#groupPhoto').alt='ภาพถ่ายประกอบ '+d.common;$('#groupIllustration').alt='ภาพวาดประกอบ '+d.common}else{$('#speciesScientific').textContent=raw?'ชื่อวิทยาศาสตร์: กรุณาตรวจสอบชื่อชนิด':'ชื่อวิทยาศาสตร์: ยังไม่ระบุชนิด'}}
const plantScientificMap={
 'ทานตะวัน':'Helianthus annuus','งา':'Sesamum indicum','ลำไย':'Dimocarpus longan','มะม่วง':'Mangifera indica','มะพร้าว':'Cocos nucifera','กะเพรา':'Ocimum tenuiflorum','โหระพา':'Ocimum basilicum','ดาวเรือง':'Tagetes erecta','ยูคาลิปตัส':'Eucalyptus spp.','กระถิน':'Leucaena leucocephala'
};
const plantSelect=$('#plantNameSelect'),plantValue=$('#plantNameValue'),plantOther=$('#plantNameOther');
function syncPlantSelection(){const selected=plantSelect.value,isOther=selected==='อื่น ๆ';plantOther.classList.toggle('hidden',!isOther);plantOther.required=isOther;if(isOther){plantValue.value=plantOther.value.trim()}else{plantValue.value=selected}const registryPlant=registryRows.find(x=>x.entryType==='plant'&&x.identificationStatus==='verified'&&x.commonName===selected);const scientific=plantScientificMap[selected]||registryPlant?.scientificName;if(scientific&&$('#surveyForm').elements.scientificName)$('#surveyForm').elements.scientificName.value=scientific;if(!selected||isOther)plantOther.setAttribute('aria-label','ชื่อพืชอื่น ๆ');}
plantSelect.addEventListener('change',syncPlantSelection);plantOther.addEventListener('input',()=>{plantValue.value=plantOther.value.trim()});
const foodGuide={
 'natural-floral-food':{title:'อาหารธรรมชาติจากดอกไม้',desc:'ผึ้งใช้ทรัพยากรจากดอกไม้ ทั้งน้ำหวานและละอองเรณู',image:'natural-floral-food.webp',alt:'ผึ้งหาอาหารจากดอกไม้'},
 'pollen':{title:'เกสรดอกไม้',desc:'ละอองเรณูเป็นแหล่งสารอาหารสำคัญ โดยเฉพาะโปรตีนและสารอาหารอื่น',image:'pollen.webp',alt:'ผึ้งมีละอองเกสรติดตามลำตัว'},
 'nectar':{title:'น้ำหวานจากดอกไม้',desc:'ของเหลวหวานที่ผึ้งเก็บจากดอกไม้และนำไปใช้เป็นแหล่งพลังงาน',image:'nectar.webp',alt:'ผึ้งกำลังหากินภายในดอกไม้'},
 'sugar-syrup':{title:'อาหารเสริม เช่น น้ำเชื่อม',desc:'ตัวอย่างการให้อาหารเสริมชนิดน้ำในภาชนะให้อาหารผึ้ง',image:'sugar-syrup.webp',alt:'ผึ้งกินน้ำเชื่อมจากภาชนะให้อาหาร'},
 'pollen-substitute':{title:'อาหารโปรตีนทดแทนเกสร',desc:'ตัวอย่างอาหารเสริมชนิดก้อนหรือแป้งที่ใช้ทดแทนเกสรในบางสถานการณ์',image:'pollen-substitute.webp',alt:'อาหารโปรตีนทดแทนเกสรแบบก้อน'},
 'forage-plants':{title:'พืชอาหารผึ้งและพืชแหล่งเกสร',desc:'พืชที่ออกดอกและเป็นแหล่งทรัพยากรอาหารของผึ้งและแมลงผสมเกสร',image:'forage-plants.webp',alt:'กลุ่มพืชดอกที่เป็นแหล่งอาหารผึ้ง'}
};
function updateFoodPreview(){const key=$('#foodSourceType')?.value||'natural-floral-food',v=foodGuide[key]||foodGuide['natural-floral-food'];$('#foodPreviewImage').src='assets/bee-food/'+v.image;$('#foodPreviewImage').alt=v.alt;$('#foodPreviewTitle').textContent=v.title;$('#foodPreviewDescription').textContent=v.desc}
$('#foodSourceType').addEventListener('change',updateFoodPreview);
$('#organismGroup').addEventListener('change',updateOrganismPreview);
$('#speciesInput').addEventListener('input',updateSpeciesPreview);
$('#gps').addEventListener('click',()=>{if(!navigator.geolocation)return toast('อุปกรณ์ไม่รองรับ GPS');navigator.geolocation.getCurrentPosition(p=>{const f=$('#surveyForm');f.elements.lat.value=p.coords.latitude;f.elements.lng.value=p.coords.longitude;toast('รับพิกัดแล้ว · Accuracy '+Math.round(p.coords.accuracy)+' m')},err=>toast(err.code===1?'กรุณาอนุญาตการใช้ตำแหน่ง':'ไม่สามารถรับพิกัดได้'),{enableHighAccuracy:true,timeout:15000})});
document.querySelectorAll('nav button').forEach(b=>b.addEventListener('click',()=>show(b.dataset.view)));document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>show(b.dataset.go)));$('#filter').addEventListener('change',renderRows);$('#searchRecords').addEventListener('input',renderRows);
$('#recordList').addEventListener('click',async e=>{const edit=e.target.closest('[data-edit]'),del=e.target.closest('[data-delete]');if(edit){const old=rows.find(x=>x.id===edit.dataset.edit);if(!old)return;const next={...old};const ask=(label,value)=>{const v=prompt(label,value??'');return v===null?null:v};const name=ask(old.category==='plant'?'แก้ไขชื่อพืช':'แก้ไขชื่อชนิด / กลุ่ม',old.category==='plant'?(old.plantName||''):(old.species||''));if(name===null)return;if(old.category==='plant')next.plantName=name.trim();else next.species=name.trim();const observer=ask('แก้ไขชื่อผู้สำรวจ',old.observer||'');if(observer===null)return;next.observer=observer.trim();const notes=ask('แก้ไขหมายเหตุ',old.notes||'');if(notes===null)return;next.notes=notes;const date=ask('แก้ไขวันที่สำรวจ (YYYY-MM-DD)',old.date||'');if(date===null)return;if(date.trim()&&!/^\d{4}-\d{2}-\d{2}$/.test(date.trim()))return toast('รูปแบบวันที่ไม่ถูกต้อง กรุณาใช้ YYYY-MM-DD');next.date=date.trim()||old.date;next.updatedAt=new Date().toISOString();next.version=(Number(old.version)||1)+1;try{await put(next);try{await enqueueSync('record',next.id,'update')}catch(err){console.warn('sync enqueue failed',err)}await logAudit('update','record',next.id,'แก้ไขข้อมูลสำรวจ: '+labelOf(next),old,next);await refresh();renderRows();toast('แก้ไขข้อมูลแล้วและบันทึกประวัติเดิม/ใหม่เรียบร้อย')}catch(err){toast('แก้ไขไม่สำเร็จ: '+err.message)}return}if(del){const old=rows.find(x=>x.id===del.dataset.delete);if(!old)return;const reason=prompt('ระบุเหตุผลในการลบข้อมูล (จำเป็นสำหรับการตรวจสอบย้อนหลัง):','');if(reason===null)return;if(!reason.trim())return toast('กรุณาระบุเหตุผลในการลบ');if(confirm('ยืนยันลบข้อมูลสำรวจนี้? ประวัติการลบจะถูกเก็บไว้ใน Audit Trail')){try{await logAudit('delete','record',del.dataset.delete,'ลบข้อมูลสำรวจ: '+labelOf(old)+' · เหตุผล: '+reason.trim(),{record:old,reason:reason.trim()},{deleted:true,recordId:old.id});await remove(del.dataset.delete);await refresh();renderRows();toast('ลบรายการแล้วและเก็บประวัติการลบไว้แล้ว')}catch(err){toast('ลบไม่สำเร็จ: '+err.message)}}}});
function statusLabel(s){return ({pending:'รอตรวจสอบ',suspected:'สงสัยชนิดใหม่',verified:'ยืนยันชนิดแล้ว',unknown:'ยังไม่ทราบชนิด'})[s]||'รอตรวจสอบ'}
function reviewDecisionLabel(s){return ({confirmed:'ยืนยันชนิด',provisional:'เห็นควรแบบมีเงื่อนไข',reidentify:'เสนอให้จำแนกใหม่',insufficient:'หลักฐานไม่เพียงพอ'})[s]||s}
function renderRegistry(){const q=($('#registrySearch')?.value||'').trim().toLowerCase(),f=$('#registryFilter')?.value||'all';const data=registryRows.filter(x=>(f==='all'||x.entryType===f||x.identificationStatus===f)&&[x.commonName,x.scientificName,x.location,x.description,x.notes,x.specimenCode].join(' ').toLowerCase().includes(q)).sort((a,b)=>(b.createdAt||'').localeCompare(a.createdAt||''));$('#registryCount').textContent=registryRows.length+' รายการ';$('#registryList').innerHTML=data.length?data.map(x=>{const reviews=reviewRows.filter(r=>r.specimenId===x.id).sort((a,b)=>(b.reviewedAt||'').localeCompare(a.reviewedAt||''));return `<article class="record registry-item"><div class="record-head"><div><div class="record-title">${x.entryType==='plant'?'🌿':'🐝'} ${esc(x.commonName)}</div><p>${esc(x.scientificName||'ยังไม่ระบุชื่อวิทยาศาสตร์')} · ${x.entryType==='plant'?'พืชอาหารผึ้ง / พืชหายาก':'ผึ้ง / แมลงผสมเกสร'}</p><small>รหัสตัวอย่าง: <b>${esc(x.specimenCode||'-')}</b> · พื้นที่: ${esc([x.subdistrict,x.district,x.province].filter(Boolean).join(' / ')||x.location||'-')} · ผู้บันทึก: ${esc(x.observer||'-')}</small><p><span class="registry-status status-${esc(x.identificationStatus)}">สถานะที่ผู้บันทึกระบุ: ${statusLabel(x.identificationStatus)}</span> <span class="registry-status">ผลผู้เชี่ยวชาญ ${reviews.length} ครั้ง</span></p>${x.description?`<p>${esc(x.description)}</p>`:''}${x.notes?`<small>${esc(x.notes)}</small>`:''}${Array.isArray(x.photos)&&x.photos.length?`<div class="evidence-gallery">${x.photos.map((ph,i)=>`<figure><button type="button" class="evidence-open" data-photo="${esc(x.id)}" data-photo-index="${i}" aria-label="เปิดภาพหลักฐาน ${i+1}"><img src="${ph.dataUrl}" alt="ภาพหลักฐาน ${i+1}" loading="lazy"></button><figcaption>${esc(ph.caption||`ภาพหลักฐาน ${i+1}`)}</figcaption></figure>`).join('')}</div><small>ภาพหลักฐาน ${x.photos.length} ภาพ · จัดเก็บในอุปกรณ์</small>`:''}</div><div class="record-actions"><button class="mini-btn" data-review-toggle="${esc(x.id)}">บันทึกผลผู้เชี่ยวชาญ</button><button class="mini-btn" data-registry-delete="${esc(x.id)}">ลบ</button></div></div><section class="expert-review-panel" id="review-panel-${esc(x.id)}"><h3>Expert Evidence Review · ${esc(x.specimenCode||'')}</h3><p class="review-help">ผลการตรวจสอบจะถูกบันทึกเป็นประวัติแยกต่างหาก โดยไม่แก้ไขข้อมูลต้นฉบับของผู้สำรวจ</p><form class="expert-review-form" data-review-form="${esc(x.id)}"><div class="form-grid"><label>ชื่อผู้เชี่ยวชาญ<input name="reviewerName" required placeholder="ชื่อ-นามสกุล"></label><label>หน่วยงาน / ความเชี่ยวชาญ<input name="reviewerAffiliation" placeholder="หน่วยงานหรือสาขาความเชี่ยวชาญ"></label><label>ผลการตรวจสอบ<select name="decision" required><option value="">-- เลือกผลการตรวจสอบ --</option><option value="confirmed">ยืนยันชนิด</option><option value="provisional">เห็นควรแบบมีเงื่อนไข</option><option value="reidentify">เสนอให้จำแนกใหม่</option><option value="insufficient">หลักฐานไม่เพียงพอ</option></select></label><label>ชื่อที่ผู้เชี่ยวชาญเสนอ<input name="determinedName" placeholder="ชื่อสามัญ / ชื่อวิทยาศาสตร์ที่เสนอ"></label><label>ระดับความเชื่อมั่น<select name="confidence"><option value="">ไม่ระบุ</option><option>สูง</option><option>ปานกลาง</option><option>ต่ำ</option></select></label><label>เอกสารอ้างอิง / URL<input name="reference" placeholder="เอกสาร ตำรา DOI หรือ URL"></label><label class="span-2">เหตุผลและข้อเสนอแนะ<textarea name="rationale" rows="3" placeholder="ลักษณะสัณฐาน จุดวินิจฉัย และเหตุผลประกอบ"></textarea></label></div><div class="form-actions"><small class="offline-hint">บันทึกวันเวลาและผู้ตรวจสอบในประวัติแยก</small><button class="btn primary">บันทึกผลการตรวจสอบ</button></div></form><div class="review-history"><h4>ประวัติการตรวจสอบ (${reviews.length})</h4>${reviews.length?reviews.map(r=>`<article class="review-entry"><div class="review-entry-head"><b>${esc(r.reviewerName)}</b><span class="registry-status">${esc(reviewDecisionLabel(r.decision))}</span></div><small>${esc(r.reviewerAffiliation||'ไม่ระบุหน่วยงาน')} · ${new Date(r.reviewedAt).toLocaleString('th-TH')}</small>${r.determinedName?`<p><b>ชื่อที่เสนอ:</b> ${esc(r.determinedName)}</p>`:''}${r.confidence?`<p><b>ความเชื่อมั่น:</b> ${esc(r.confidence)}</p>`:''}${r.rationale?`<p>${esc(r.rationale)}</p>`:''}${r.reference?`<small>อ้างอิง: ${esc(r.reference)}</small>`:''}</article>`).join(''):'<p class="empty-state">ยังไม่มีประวัติการตรวจสอบจากผู้เชี่ยวชาญ</p>'}</div></section></article>`}).join(''):'<div class="empty-state">ยังไม่มีรายการในทะเบียน หรือไม่พบข้อมูลที่ค้นหา</div>'}
async function refreshRegistry(){registryRows=await allRegistry();reviewRows=await allReviews();const speciesList=$('#speciesOptions');if(speciesList){const existing=['Apis cerana','Apis dorsata','Tetragonula sp.','ผีเสื้อ','แมลงวันดอกไม้'];speciesList.innerHTML=[...new Set([...existing,...registryRows.filter(x=>x.entryType==='species'&&x.identificationStatus==='verified').map(x=>x.scientificName||x.commonName)])].map(n=>`<option value="${esc(n)}">`).join('')}
 const plantSelect=$('#plantNameSelect');if(plantSelect){const fixed=[...plantSelect.options].filter(o=>!o.dataset.registry).map(o=>o.outerHTML);const dynamic=registryRows.filter(x=>x.entryType==='plant'&&x.identificationStatus==='verified').map(x=>`<option data-registry="1" value="${esc(x.commonName)}">${esc(x.commonName)}${x.scientificName?' · '+esc(x.scientificName):''}</option>`);plantSelect.innerHTML=fixed.join('')+dynamic.join('')}
 renderRegistry()}
function makeSpecimenCode(){const type=$('#registryType')?.value==='plant'?'PL':'SP',d=new Date(),stamp=`${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}`,suffix=Math.random().toString(36).slice(2,6).toUpperCase();return `BBD-${type}-${stamp}-${suffix}`}
function updateSpecimenCode(){const field=$('#specimenCode');if(field&&!field.value)field.value=makeSpecimenCode()}
function readFileData(file){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error||new Error('อ่านไฟล์ภาพไม่สำเร็จ'));reader.readAsDataURL(file)})}
async function compressEvidence(file){const data=await readFileData(file);if(!String(file.type).startsWith('image/'))throw new Error('รองรับเฉพาะไฟล์ภาพ');try{const img=await new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=data});const scale=Math.min(1,1600/Math.max(img.width,img.height)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);return {dataUrl:canvas.toDataURL('image/jpeg',0.82),fileName:file.name,mimeType:'image/jpeg',width:canvas.width,height:canvas.height,sizeBytes:Math.round(canvas.toDataURL('image/jpeg',0.82).length*0.75)}}catch(err){if(file.type==='image/svg+xml')throw new Error('กรุณาใช้ภาพ JPG, PNG หรือ WebP');return {dataUrl:data,fileName:file.name,mimeType:file.type,width:null,height:null,sizeBytes:file.size}}}
function previewEvidence(){const files=[...($('#specimenPhotos')?.files||[])],wrap=$('#evidencePreview');if(!wrap)return;if(!files.length){wrap.innerHTML='<p class="empty-evidence">ยังไม่ได้เลือกภาพถ่าย</p>';return}wrap.innerHTML=files.slice(0,5).map((f,i)=>`<div class="evidence-thumb"><span>${i+1}. ${esc(f.name)}</span></div>`).join('');if(files.length>5)wrap.insertAdjacentHTML('beforeend','<small>ระบบจะบันทึก 5 ภาพแรกเท่านั้น</small>')}
$('#specimenPhotos').addEventListener('change',()=>{const files=[...$('#specimenPhotos').files];if(files.length>5)toast('เลือกได้ไม่เกิน 5 ภาพ ระบบจะใช้ 5 ภาพแรก');previewEvidence();const st=$('#imageAssistStatus');if(st)st.textContent=files.length?`เลือกภาพ ${Math.min(files.length,5)} ภาพ · บันทึกวันเวลาแนบภาพและผู้บันทึกอัตโนมัติ · ยังไม่มี AI จำแนกภาพ`:'ยังไม่ได้เลือกภาพ'});
$('#registryType').addEventListener('change',()=>{$('#specimenCode').value=makeSpecimenCode()});
$('#registryForm').addEventListener('submit',async e=>{e.preventDefault();const form=e.target,d=new FormData(form),files=[...($('#specimenPhotos')?.files||[])].slice(0,5);try{const photos=[];for(let i=0;i<files.length;i++){const photo=await compressEvidence(files[i]);photos.push({...photo,caption:`ภาพหลักฐาน ${i+1}`,capturedAt:new Date().toISOString()})}const entry={id:uid(),specimenCode:String(d.get('specimenCode')||makeSpecimenCode()),entryType:d.get('entryType'),commonName:String(d.get('commonName')||'').trim(),scientificName:String(d.get('scientificName')||'').trim(),identificationStatus:d.get('identificationStatus'),...selectedArea('registry'),location:String(d.get('location')||'').trim(),observer:String(d.get('observer')||user?.name||'').trim(),description:String(d.get('description')||'').trim(),notes:String(d.get('notes')||'').trim(),photos,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};await putRegistry(entry);await enqueueSync('registry',entry.id);await logAudit('create','registry',entry.id,'เพิ่มทะเบียน: '+(entry.commonName||entry.scientificName||entry.specimenCode),null,{specimenCode:entry.specimenCode,commonName:entry.commonName,scientificName:entry.scientificName,province:entry.province,district:entry.district});form.reset();form.elements.observer.value=user?.name||'';$('#evidencePreview').innerHTML='<p class="empty-evidence">ยังไม่ได้เลือกภาพถ่าย</p>';$('#specimenCode').value=makeSpecimenCode();await refreshRegistry();await renderDashboardAudit();toast(`บันทึกทะเบียน ${entry.specimenCode} พร้อมภาพหลักฐาน ${photos.length} ภาพแล้ว`)}catch(err){toast('บันทึกทะเบียนไม่สำเร็จ: '+err.message)}});
$('#registrySearch').addEventListener('input',renderRegistry);$('#registryFilter').addEventListener('change',renderRegistry);
$('#registryList').addEventListener('click',async e=>{const toggle=e.target.closest('[data-review-toggle]'),del=e.target.closest('[data-registry-delete]'),photo=e.target.closest('[data-photo]');if(toggle){const panel=$('#review-panel-'+toggle.dataset.reviewToggle);panel?.classList.toggle('open');if(panel?.classList.contains('open'))panel.scrollIntoView({behavior:'smooth',block:'nearest'})}else if(photo){const item=registryRows.find(x=>x.id===photo.dataset.photo),ph=item?.photos?.[Number(photo.dataset.photoIndex)];if(ph){const win=window.open();if(win){win.document.write(`<title>${esc(item.specimenCode)}</title><img src="${ph.dataUrl}" style="max-width:100%;height:auto;display:block;margin:auto">`);win.document.close()}}}else if(del&&confirm('ต้องการลบรายการทะเบียนนี้หรือไม่? ประวัติการตรวจสอบจะยังคงอยู่ใน Store แยกและไม่ถูกลบอัตโนมัติ')){const old=registryRows.find(x=>x.id===del.dataset.registryDelete);await removeRegistry(del.dataset.registryDelete);await logAudit('delete','registry',del.dataset.registryDelete,'ลบทะเบียน: '+(old?.commonName||old?.specimenCode||''),old,null);await refreshRegistry();await renderDashboardAudit();toast('ลบรายการทะเบียนแล้ว')}});
$('#registryList').addEventListener('submit',async e=>{const form=e.target.closest('[data-review-form]');if(!form)return;e.preventDefault();const specimen=registryRows.find(x=>x.id===form.dataset.reviewForm);if(!specimen)return;const d=new FormData(form),review={id:uid(),specimenId:specimen.id,specimenCode:specimen.specimenCode,reviewerName:String(d.get('reviewerName')||'').trim(),reviewerAffiliation:String(d.get('reviewerAffiliation')||'').trim(),decision:String(d.get('decision')||''),determinedName:String(d.get('determinedName')||'').trim(),confidence:String(d.get('confidence')||''),reference:String(d.get('reference')||'').trim(),rationale:String(d.get('rationale')||'').trim(),reviewedAt:new Date().toISOString(),sourceRecordSnapshot:{commonName:specimen.commonName,scientificName:specimen.scientificName,identificationStatus:specimen.identificationStatus}};try{await putReview(review);await enqueueSync('review',review.id);await logAudit('review','review',review.id,'ผู้เชี่ยวชาญ '+review.reviewerName+' ตรวจสอบ '+review.specimenCode+' · '+review.decision,null,{specimenCode:review.specimenCode,reviewerName:review.reviewerName,decision:review.decision,determinedName:review.determinedName,confidence:review.confidence});await refreshRegistry();await renderDashboardAudit();const panel=$('#review-panel-'+specimen.id);panel?.classList.add('open');toast('บันทึกผลผู้เชี่ยวชาญเป็นประวัติใหม่แล้ว โดยไม่แก้ไขข้อมูลต้นฉบับ')}catch(err){toast('บันทึกผลตรวจสอบไม่สำเร็จ: '+err.message)}});
$('#export').addEventListener('click',async()=>{const data=await all(),registry=await allRegistry(),reviews=await allReviews(),syncQueue=await allSyncJobs(),auditTrail=await allAudit(),conflicts=await allConflicts(),blob=new Blob([JSON.stringify({app:'BEE BIO-DATA',version:'1.5.0-beta',exportedAt:new Date().toISOString(),records:data,registry,reviews,syncQueue,auditTrail,conflicts},null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='bee-bio-data-1.5.0-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);toast('ส่งออกข้อมูลสำรองแล้ว')});
$('#import').addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;try{const obj=JSON.parse(await file.text());if(!Array.isArray(obj.records))throw Error('รูปแบบไฟล์ไม่ถูกต้อง');for(const r of obj.records)if(r.id)await put(r);if(Array.isArray(obj.registry))for(const r of obj.registry)if(r.id)await putRegistry(r);if(Array.isArray(obj.reviews))for(const r of obj.reviews)if(r.id&&!reviewRows.some(x=>x.id===r.id))await putReview(r);if(Array.isArray(obj.syncQueue))for(const j of obj.syncQueue)if(j.id)await putSyncJob(j);if(Array.isArray(obj.auditTrail))for(const a of obj.auditTrail)if(a.id)await new Promise((ok,no)=>{const r=db.transaction(AUDIT,'readwrite').objectStore(AUDIT).put(a);r.onsuccess=()=>ok();r.onerror=()=>no(r.error)});if(Array.isArray(obj.conflicts))for(const c of obj.conflicts)if(c.id)await putConflict(c);await refresh();await refreshRegistry();await logAudit('import','system','backup-json','นำเข้าข้อมูลสำรอง JSON');await renderAudit();toast('นำเข้าข้อมูลแล้ว')}catch(err){toast('นำเข้าไม่สำเร็จ: '+err.message)}e.target.value=''});
$('#simulateSync')?.addEventListener('click',simulateLocalSync);$('#resetSyncDemo')?.addEventListener('click',resetSyncDemo);$('#createConflict')?.addEventListener('click',async()=>{const b=$('#createConflict');if(b)b.disabled=true;try{await createConflictScenario()}catch(err){console.error('Create conflict scenario failed:',err);toast('สร้างกรณีจำลองไม่สำเร็จ: '+(err?.message||'เกิดข้อผิดพลาด'))}finally{if(b)b.disabled=false}});$('#conflictList')?.addEventListener('click',e=>{const b=e.target.closest('[data-conflict]');if(b)resolveConflict(b.dataset.conflict,b.dataset.choice)});$('#auditSearch')?.addEventListener('input',renderAudit);$('#auditAction')?.addEventListener('change',renderAudit);$('#refreshAudit')?.addEventListener('click',renderAudit);
$('#logout').addEventListener('click',()=>{if(!confirm('ออกจากโปรไฟล์บนอุปกรณ์นี้? ข้อมูลสำรวจจะไม่ถูกลบ'))return;localStorage.removeItem('biodata-local-user');user=null;start()});
function net(){const on=navigator.onLine;$('#net').textContent=on?'ออนไลน์ · จัดเก็บในอุปกรณ์':'ออฟไลน์ · บันทึกในเครื่อง';$('#cloudLabel').textContent='Cloud ยังไม่เชื่อมต่อ';const dot=document.querySelector('.status-dot');dot.style.background=on?'#8ee0a7':'#f0c36d';}
window.addEventListener('online',()=>{net();if(user)refresh()});window.addEventListener('offline',net);
(async()=>{try{db=await openDB();try{user=JSON.parse(localStorage.getItem('biodata-local-user')||'null')}catch{}$('#surveyForm').elements.date.value=today();updateOrganismPreview();updateFoodPreview();await refreshRegistry();updateSpecimenCode();if(user)$('#surveyForm').elements.observer.value=user.name;refreshObserverOptions();net();start();if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})}catch(e){toast('ไม่สามารถเปิดฐานข้อมูลในอุปกรณ์ได้')}})();
