/* Sketch · Moodle pull — step 2. Runs inside a Moodle page you are signed in to (loaded by the Safari bookmark).
   Read-only: it reads the "View all submissions" table, downloads the files with your open session,
   and saves a ZIP of all shown submissions in Moodle's folder format. It never changes anything in Moodle. */
(function(){
'use strict';
if(window.__gradePull){window.__gradePull.remove();}
const VER='test-2';
const D=document,LOG=[];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const kb=n=>n<1024?n+' B':n<1048576?(n/1024).toFixed(0)+' KB':(n/1048576).toFixed(1)+' MB';

/* ---------- panel ---------- */
const box=D.createElement('div');window.__gradePull=box;
box.setAttribute('dir','rtl');
box.innerHTML=`<style>
#gpull{position:fixed;inset:auto 12px 12px auto;top:12px;width:min(440px,calc(100vw - 24px));max-height:calc(100vh - 24px);overflow:auto;z-index:2147483647;background:#f6f6f5;color:#222;border:1px solid #d6d6d4;border-radius:12px;box-shadow:0 8px 32px rgba(0,0,0,.25);font:15px/1.6 -apple-system,"IBM Plex Sans Arabic",system-ui,sans-serif;text-align:right}
#gpull *{box-sizing:border-box}
#gpull .hd{position:sticky;top:0;background:#f6f6f5;display:flex;align-items:center;gap:8px;padding:12px 16px;border-bottom:1px solid #d6d6d4}
#gpull .hd b{flex:1;font-size:16px}
#gpull .x{width:32px;height:32px;border:0;border-radius:50%;background:transparent;font-size:18px;cursor:pointer;color:#6b6b6b}
#gpull .bd{padding:4px 16px 16px}
#gpull .st{display:flex;gap:10px;padding:10px 0;border-top:1px solid #e2e2e0}
#gpull .st:first-child{border-top:0}
#gpull .mk{flex:none;width:26px;height:26px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:600;background:#e2e2e0;color:#6b6b6b;font-size:13px}
#gpull .mk.ok{background:#1f8a4c;color:#fff}#gpull .mk.bad{background:#c0392b;color:#fff}#gpull .mk.warn{background:#c98a12;color:#fff}#gpull .mk.run{background:#999;color:#fff}
#gpull .tx{flex:1;min-width:0}
#gpull .tx b{font-weight:600}
#gpull .d{color:#6b6b6b;font-size:13px;white-space:pre-wrap;word-break:break-word}
#gpull .d.err{color:#c0392b}
#gpull img{display:block;max-width:100%;max-height:200px;border-radius:8px;margin-top:6px;border:1px solid #d6d6d4}
#gpull .btns{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
#gpull button.b{height:40px;padding:0 16px;border:0;border-radius:8px;background:#2b2b2b;color:#fff;font:inherit;font-weight:600;cursor:pointer}
#gpull button.g{background:transparent;color:#222;border:1px solid #d6d6d4}
#gpull button:disabled{opacity:.4}
#gpull .note{font-size:12px;color:#6b6b6b;margin-top:8px}
</style>
<div id="gpull"><div class="hd"><b>Sketch · السحب من مودل</b><button class="x" title="إغلاق">✕</button></div>
<div class="bd">
<div class="st" data-s="1"><div class="mk">1</div><div class="tx"><b>الصفحة</b><div class="d">—</div></div></div>
<div class="st" data-s="2"><div class="mk">2</div><div class="tx"><b>الطلاب والملفات في الجدول</b><div class="d">—</div></div></div>
<div class="st" data-s="3"><div class="mk">3</div><div class="tx"><b>تنزيل ملف واحد بحسابك المفتوح</b><div class="d">—</div></div></div>
<div class="st" data-s="4"><div class="mk">4</div><div class="tx"><b>حفظ مؤقت للإكمال بعد الانقطاع</b><div class="d">—</div></div></div>
<div class="st" data-s="5"><div class="mk">5</div><div class="tx"><b>وظائف مودل الداخلية (معلومة إضافية)</b><div class="d">—</div></div></div>
<div class="btns"><button class="b" id="gpZip" disabled>حفظ ZIP لكل التسليمات</button><button class="b g" id="gpCopy">نسخ التقرير</button></div>
<div class="note">الأداة للقراءة فقط ولا تغيّر شيئًا في مودل. ملف ZIP بصيغة مودل نفسها، استورده في Sketch.</div>
</div></div>`;
D.body.appendChild(box);
const $=s=>box.querySelector(s);
$('.x').onclick=()=>box.remove();
function step(n,state,html,err){const el=box.querySelector(`.st[data-s="${n}"]`),mk=el.querySelector('.mk'),d=el.querySelector('.d');
  mk.className='mk'+(state?' '+state:'');mk.textContent={ok:'✓',bad:'✗',warn:'!',run:'…'}[state]||n;
  d.className='d'+(err?' err':'');d.innerHTML=html;LOG[n]=({ok:'✓',bad:'✗',warn:'!',run:'…'}[state]||'-')+' '+d.innerText.replace(/\s+/g,' ').trim();return d}

/* ---------- 1. page ---------- */
const url=new URL(location.href);
const cfg=window.M&&M.cfg||{};
const bodyCls=D.body.className;
const cmid=(bodyCls.match(/\bcmid-(\d+)/)||[])[1]||url.searchParams.get('id');
const courseName=(D.querySelector('.page-header-headings h1, header h1, h1')||{}).textContent||'';
const assignName=(D.querySelector('[role=main] h2, #region-main h2, .page-context-header h2')||{}).textContent||'';
const isAssign=/\/mod\/assign\/view\.php/.test(url.pathname);
const isGrading=isAssign&&url.searchParams.get('action')==='grading';
if(!cfg.wwwroot){step(1,'bad','هذه ليست صفحة مودل. افتح صفحة التسليمات في مودل ثم اضغط الزر.',true);return}
step(1,isGrading?'ok':'bad',
  `${esc(location.host)} · مودل ${esc(cfg.version||cfg.release||'')}\n`+
  (isGrading?`المساق: ${esc(courseName.trim())}\nالتمرين: ${esc(assignName.trim()||'—')}`:'افتح التمرين في مودل، ثم «عرض جميع التسليمات» (View all submissions)، ثم اضغط الزر من المفضلة.'),!isGrading);
if(!isGrading)return;

/* ---------- 2. table ---------- */
const FILE_RE=/\/pluginfile\.php\/\d+\/assignsubmission_file\/submission_files\/\d+\//;
const USER_SEL='a[href*="/user/view.php"],a[href*="user/profile.php"]';
const rows=[...D.querySelectorAll('table tbody tr')].filter(tr=>tr.querySelector(USER_SEL));
/* the name without the avatar initials */
const cleanName=a=>{const c=a.cloneNode(true);c.querySelectorAll('.userinitials,img').forEach(e=>e.remove());return c.textContent.trim()};
const students=rows.map(tr=>{
  const links=[...tr.querySelectorAll(USER_SEL)];
  const uid=(links[0].href.match(/[?&]id=(\d+)/)||[])[1]||'';
  const name=links.map(cleanName).sort((p,q)=>q.length-p.length)[0]||'';
  const files=[...tr.querySelectorAll('a[href*="pluginfile.php"]')].filter(x=>FILE_RE.test(x.href)).map(x=>({url:x.href.replace(/([?&])forcedownload=1&?/,'$1').replace(/[?&]$/,''),name:decodeURIComponent((x.href.split('?')[0].split('/').pop())||'file')}));
  const seen=new Set(),uniq=files.filter(f=>!seen.has(f.url)&&seen.add(f.url));
  return{uid,name,files:uniq}}).filter(s=>s.name);
const withFiles=students.filter(s=>s.files.length),nFiles=withFiles.reduce((a,s)=>a+s.files.length,0);
const pager=D.querySelector('.pagination, nav[aria-label*="Page"], .paging');
const pagerHasMore=pager&&pager.querySelectorAll('a').length>0;
let st2='ok',msg2=`${students.length} طالبًا في الجدول · ${withFiles.length} لديهم ملفات · ${nFiles} ملفًا\nأمثلة: ${esc(withFiles.slice(0,3).map(s=>s.name).join('، ')||'—')}`;
if(!students.length){st2='bad';msg2='لم أجد طلابًا في الجدول. تأكد أنك في صفحة «عرض جميع التسليمات».'}
else if(pagerHasMore){st2='warn';msg2+='\nالجدول مقسّم على صفحات: اختر «الكل» في «التسليمات في كل صفحة» أسفل الجدول، ثم اضغط الزر مرة أخرى.'}
else if(!withFiles.length){st2='bad';msg2+='\nلا توجد ملفات مرفوعة في هذا التمرين. جرّب تمرينًا فيه تسليمات بملفات.'}
step(2,st2,msg2,st2==='bad');
if(!withFiles.length){probe();return}

/* ---------- 3. download one file ---------- */
async function fetchFile(f){const res=await fetch(f.url,{credentials:'same-origin',cache:'no-store'});
  if(!res.ok)throw new Error('ردّ مودل برمز '+res.status);
  const ct=res.headers.get('content-type')||'';if(/text\/html/.test(ct))throw new Error('أرسل مودل صفحة بدل الملف (ربما انتهت الجلسة)');
  return res.blob()}
const kindOf=async b=>{const h=new Uint8Array(await b.slice(0,4).arrayBuffer());return h[0]===0xFF&&h[1]===0xD8?'JPEG':h[0]===0x89&&h[1]===0x50?'PNG':h[0]===0x25&&h[1]===0x50?'PDF':h[0]===0x50&&h[1]===0x4B?'ZIP':(b.type||'?')};
let sample=null;
const cache=new Map();
(async()=>{
  const s=withFiles[0],f=s.files[0];
  step(3,'run',`جارٍ تنزيل «${esc(f.name)}» للطالب ${esc(s.name)}…`);
  const t0=performance.now();
  try{const b=await fetchFile(f),sec=(performance.now()-t0)/1000,k=await kindOf(b);sample={s,f,b};cache.set(f.url,b);
    const d=step(3,'ok',`«${esc(f.name)}» · ${kb(b.size)} · ${k} · ${sec.toFixed(1)} ثانية (${kb(b.size/Math.max(sec,.01))}/ث)`);
    if(k==='JPEG'||k==='PNG'){const im=D.createElement('img');im.src=URL.createObjectURL(b);d.appendChild(im)}
  }catch(e){step(3,'bad',esc(e.message||String(e)),true)}
  $('#gpZip').disabled=false;
  await storeTest();probe();
})();

/* ---------- 4. IndexedDB on this site (to resume after a drop) ---------- */
async function storeTest(){
  if(!sample){step(4,'bad','لم يُفحص لأن التنزيل فشل',true);return}
  try{const db=await new Promise((r,j)=>{const q=indexedDB.open('grade-pull',1);q.onupgradeneeded=()=>q.result.createObjectStore('f');q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error)});
    const put=(k,v)=>new Promise((r,j)=>{const t=db.transaction('f','readwrite');t.objectStore('f').put(v,k);t.oncomplete=r;t.onerror=()=>j(t.error)});
    const get=k=>new Promise((r,j)=>{const q=db.transaction('f').objectStore('f').get(k);q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error)});
    const del=k=>new Promise(r=>{const t=db.transaction('f','readwrite');t.objectStore('f').delete(k);t.oncomplete=r});
    await put('test',sample.b);const back=await get('test');await del('test');db.close();
    const ok=back&&back.size===sample.b.size;
    let q='';try{const e=await navigator.storage.estimate();q=` · المساحة المتاحة للموقع نحو ${kb(e.quota||0)}`}catch(_){}
    step(4,ok?'ok':'bad',ok?`الحفظ المؤقت يعمل على هذا الجهاز${q}`:'الحفظ المؤقت لم يرجع الملف نفسه',!ok);
  }catch(e){step(4,'bad','تعذّر الحفظ المؤقت: '+esc(e.message||String(e)),true)}}

/* ---------- 5. Moodle's own AJAX functions with this session (for the full feature; not required) ---------- */
async function ajax(fn,args){const res=await fetch(`${cfg.wwwroot}/lib/ajax/service.php?sesskey=${encodeURIComponent(cfg.sesskey)}&info=${fn}`,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify([{index:0,methodname:fn,args}])});
  const j=await res.json();if(!Array.isArray(j))throw new Error(j&&j.error||'?');if(j[0].error)throw new Error(j[0].exception&&(j[0].exception.errorcode||j[0].exception.message)||'error');return j[0].data}
async function probe(){
  step(5,'run','…');const out=[];let assignid=null;
  try{const r=await ajax('core_course_get_course_module',{cmid:+cmid});assignid=r.cm&&r.cm.instance;out.push('✓ core_course_get_course_module')}catch(e){out.push('✗ core_course_get_course_module ('+e.message+')')}
  if(assignid){try{const r=await ajax('mod_assign_list_participants',{assignid,groupid:0,filter:'',onlyids:true});out.push(`✓ mod_assign_list_participants (${r.length})`)}catch(e){out.push('✗ mod_assign_list_participants ('+e.message+')')}}
  step(5,out.some(x=>x[0]==='✓')?'ok':'warn',esc(out.join('\n'))+'\n(هذه معلومة إضافية فقط؛ الفحص يعتمد على الخطوات 1–4)')}

/* ---------- ZIP of all submissions in Moodle's folder format (store-only) ---------- */
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return u=>{let c=0xFFFFFFFF;for(let i=0;i<u.length;i++)c=t[(c^u[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0}})();
function zip(entries){const enc=new TextEncoder(),parts=[],cd=[];let off=0;
  for(const e of entries){const nm=enc.encode(e.name),crc=CRC(e.data),h=new DataView(new ArrayBuffer(30));
    h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(8,0,true);h.setUint16(12,0x5B81,true);h.setUint32(14,crc,true);h.setUint32(18,e.data.length,true);h.setUint32(22,e.data.length,true);h.setUint16(26,nm.length,true);
    parts.push(h,nm,e.data);
    const c=new DataView(new ArrayBuffer(46));c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(14,0x5B81,true);c.setUint32(16,crc,true);c.setUint32(20,e.data.length,true);c.setUint32(24,e.data.length,true);c.setUint16(28,nm.length,true);c.setUint32(42,off,true);
    cd.push(c,nm);off+=30+nm.length+e.data.length}
  const cdSize=cd.reduce((a,x)=>a+(x.byteLength||x.length),0),end=new DataView(new ArrayBuffer(22));
  end.setUint32(0,0x06054b50,true);end.setUint16(8,entries.length,true);end.setUint16(10,entries.length,true);end.setUint32(12,cdSize,true);end.setUint32(16,off,true);
  return new Blob([...parts,...cd,end],{type:'application/zip'})}
const safe=s=>s.replace(/[\\/:*?"<>|]+/g,' ').trim();
$('#gpZip').textContent=`حفظ ZIP لكل التسليمات (${nFiles} ملف)`;
$('#gpZip').onclick=async()=>{
  if(pagerHasMore&&!confirm('يبدو أن الجدول مقسّم على صفحات. تنزيل المعروض فقط؟'))return;
  const btn=$('#gpZip');btn.disabled=true;
  const entries=[],failed=[],used=new Set();let i=0;
  try{
    for(const s of withFiles)for(const f of s.files){
      btn.textContent=`جارٍ التنزيل ${++i} من ${nFiles}…`;
      try{
        let b=cache.get(f.url);
        if(!b){
          try{b=await fetchFile(f)}catch(_){b=await fetchFile(f)} /* second try */
          cache.set(f.url,b);
        }
        const dir=`${safe(s.name)}_${s.uid}_assignsubmission_file_/`;
        let path=dir+safe(f.name),n=2;
        while(used.has(path))path=dir+(n++)+' - '+safe(f.name);
        used.add(path);
        entries.push({name:path,data:new Uint8Array(await b.arrayBuffer())});
      }catch(e){failed.push(`${s.name}: ${f.name}`)}
    }
    if(!entries.length)throw new Error('لم ينزل أي ملف');
    const z=zip(entries),a=D.createElement('a');
    a.href=URL.createObjectURL(z);
    a.download=`${safe(assignName.trim()||'Moodle')}${failed.length?' - ناقص':''}.zip`;
    D.body.appendChild(a);a.click();a.remove();
    LOG.zip=`ZIP ${failed.length?'!':'✓'} ${entries.length}/${nFiles} files ${kb(z.size)}`;
    btn.textContent=failed.length?`أعد المحاولة (فشل ${failed.length})`:`تم: ${entries.length} ملف · ${kb(z.size)}`;
    btn.disabled=!failed.length;
    if(failed.length)alert('ملفات لم تنزل:\n'+failed.join('\n'));
  }catch(e){btn.textContent='فشل: '+(e.message||e);LOG.zip='ZIP ✗ '+(e.message||e);btn.disabled=false}
};
$('#gpCopy').onclick=async()=>{const t=[`Sketch · Moodle pull ${VER} · ${new Date().toLocaleString('en-GB')}`,location.host,...[1,2,3,4,5].map(i=>i+'. '+(LOG[i]||'-')),LOG.zip||''].filter(Boolean).join('\n');
  try{await navigator.clipboard.writeText(t);$('#gpCopy').textContent='تم النسخ'}catch(_){prompt('انسخ التقرير:',t)}setTimeout(()=>$('#gpCopy').textContent='نسخ التقرير',1500)};
})();
