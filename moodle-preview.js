/* Sketch · Moodle preview. Full-screen quick review on the "View all submissions" page.
   Read-only towards Moodle: grades are kept on this device and exported as CSV. */
(function(){
'use strict';
if(window.__gradeView){window.__gradeView.style.display='flex';return}
const D=document;
const PDFJS='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
const FILE_RE=/\/pluginfile\.php\/\d+\/assignsubmission_file\/submission_files\/\d+\//;
const USER_SEL='a[href*="/user/view.php"],a[href*="user/profile.php"]';
const clean=a=>{const c=a.cloneNode(true);c.querySelectorAll('.userinitials,img').forEach(e=>e.remove());return c.textContent.trim()};

const students=[...D.querySelectorAll('table tbody tr')].map(tr=>{
  const links=[...tr.querySelectorAll(USER_SEL)];if(!links.length)return null;
  const seen=new Set(),files=[];
  tr.querySelectorAll('a[href*="pluginfile.php"]').forEach(x=>{
    if(!FILE_RE.test(x.href))return;
    const u=x.href.replace(/([?&])forcedownload=1&?/,'$1').replace(/[?&]$/,'');
    if(!seen.has(u)){seen.add(u);files.push({url:u,name:decodeURIComponent(u.split('?')[0].split('/').pop())})}});
  return{uid:(links[0].href.match(/[?&]id=(\d+)/)||[])[1]||'',name:links.map(clean).sort((a,b)=>b.length-a.length)[0]||'',files}
}).filter(s=>s&&s.name&&s.files.length);
if(!students.length){alert('لم أجد تسليمات بملفات. افتح «عرض جميع التسليمات» ثم اضغط الزر.');return}

/* ---------- grades on this device ---------- */
const KEY='gradeview:'+(new URL(location.href).searchParams.get('id')||location.pathname);
let marks={};try{marks=JSON.parse(localStorage.getItem(KEY))||{}}catch(_){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(marks))}catch(_){status('تعذّر الحفظ على الجهاز، صدّر CSV قبل الإغلاق')}};

/* ---------- screen ---------- */
const box=D.createElement('div');window.__gradeView=box;box.id='gview';box.dir='rtl';
box.innerHTML=`<style>
#gview{position:fixed;inset:0;z-index:2147483647;display:flex;flex-direction:column;background:#333;font:15px/1.5 -apple-system,system-ui,sans-serif;color:#222}
#gview *{box-sizing:border-box}
#gview .bar{display:flex;flex-wrap:wrap;gap:6px;padding:8px;background:#f6f6f5;align-items:center}
#gview button,#gview select,#gview input{height:40px;margin:0;border:1px solid #ccc;border-radius:8px;background:#fff;color:#222;font:inherit;padding:0 10px}
#gview select{flex:1;min-width:140px}
#gview .g{width:80px;text-align:center}
#gview .n{flex:1;min-width:120px}
#gview .s{font-size:12px;color:#666;width:100%}
#gview .pages{flex:1;overflow:auto;display:grid;gap:6px;padding:6px;align-content:start;-webkit-overflow-scrolling:touch}
#gview .pg{background:#fff;min-height:80px;text-align:center;overflow:hidden}
#gview .pg img{display:block;width:100%;height:auto}
#gview .pg.big{grid-column:1/-1}
#gview .msg{grid-column:1/-1;background:#fff;padding:10px;border-radius:8px}
</style>
<div class="bar">
<button data-a="prev">السابق</button><select aria-label="الطالب"></select><button data-a="next">التالي</button>
<input class="g" inputmode="decimal" placeholder="الدرجة"><input class="n" placeholder="ملاحظة">
<button data-a="cols">أعمدة</button><button data-a="csv">تصدير CSV</button><button data-a="close">إغلاق</button>
<div class="s"></div></div><div class="pages"></div>`;
D.body.appendChild(box);
const $=s=>box.querySelector(s),pages=$('.pages'),sel=$('select');
const status=t=>$('.s').textContent=t;

let idx=0,run=0,cols=innerWidth>innerHeight?3:2,urls=[],ready=0;
const setCols=()=>pages.style.gridTemplateColumns=`repeat(${cols},1fr)`;
const label=(s,i)=>`${marks[s.uid]&&marks[s.uid].g?'✓ ':''}${i+1}/${students.length} ${s.name}`;
students.forEach((s,i)=>sel.add(new Option(label(s,i),i)));

/* ---------- loading: one request per file, kept in memory ---------- */
const cache=new Map();
function get(f){
  if(!cache.has(f.url)){
    const p=fetch(f.url,{credentials:'same-origin'}).then(r=>{
      if(!r.ok||/text\/html/.test(r.headers.get('content-type')||''))throw new Error('تعذّر التنزيل');
      return r.blob()});
    p.catch(()=>cache.delete(f.url));cache.set(f.url,p)}
  return cache.get(f.url)}
/* fetch the next 3 students ahead, free the ones left far behind */
async function ahead(from){
  students.forEach((s,i)=>{if(i<from-3||i>from+4)s.files.forEach(f=>cache.delete(f.url))});
  for(let i=from+1;i<=from+3&&i<students.length;i++)for(const f of students[i].files){
    if(from!==idx)return;
    try{await get(f);ready=i}catch(_){}
    if(from===idx)status(`جاهز مسبقًا حتى الطالب ${ready+1}`)}}

let lib=null;
function pdfjs(){
  if(!lib)lib=new Promise((ok,no)=>{const s=D.createElement('script');s.src=PDFJS+'pdf.min.js';
    s.onload=()=>{window.pdfjsLib.GlobalWorkerOptions.workerSrc=PDFJS+'pdf.worker.min.js';ok(window.pdfjsLib)};
    s.onerror=()=>{lib=null;no(new Error('تعذّر تحميل عارض PDF'))};D.head.appendChild(s)});
  return lib}

function tile(){const d=D.createElement('div');d.className='pg';d.onclick=()=>{d.classList.toggle('big');d.scrollIntoView()};pages.appendChild(d);return d}
function picture(d,blob){const u=URL.createObjectURL(blob);urls.push(u);const im=new Image();im.src=u;d.appendChild(im);return im}
function message(text,blob,name){const d=D.createElement('div');d.className='msg';d.textContent=text;
  if(blob){const a=D.createElement('a'),u=URL.createObjectURL(blob);urls.push(u);a.href=u;a.download=name;a.textContent=' تنزيل الملف';d.appendChild(a)}
  pages.appendChild(d)}

async function show(i){
  idx=Math.max(0,Math.min(students.length-1,i));const my=++run,s=students[idx],m=marks[s.uid]||{};
  sel.value=idx;$('.g').value=m.g||'';$('.n').value=m.n||'';
  urls.forEach(URL.revokeObjectURL);urls=[];pages.textContent='';pages.scrollTop=0;setCols();status('جارٍ التحميل…');
  for(const f of s.files){
    try{
      const blob=await get(f);if(my!==run)return;
      const head=await blob.slice(0,5).text();if(my!==run)return;
      if(head==='%PDF-'){
        const P=await pdfjs();
        /* isEvalSupported:false — student files are untrusted */
        const pdf=await P.getDocument({data:await blob.arrayBuffer(),isEvalSupported:false}).promise;
        try{
          for(let n=1;n<=pdf.numPages;n++){
            if(my!==run)return;
            const page=await pdf.getPage(n),w=Math.min(700,Math.max(350,pages.clientWidth/cols));
            const v=page.getViewport({scale:w/page.getViewport({scale:1}).width});
            const c=D.createElement('canvas');c.width=v.width;c.height=v.height;
            await page.render({canvasContext:c.getContext('2d'),viewport:v}).promise;
            const img=await new Promise(r=>c.toBlob(r,'image/jpeg',.7));c.width=c.height=0;
            if(my!==run)return;
            picture(tile(),img);page.cleanup()}
        }finally{pdf.destroy()}
      }else if(/^image\//.test(blob.type)||/\.(jpe?g|png|gif|webp|heic)$/i.test(f.name)){
        const d=tile();picture(d,blob).onerror=()=>d.textContent='تعذّر عرض '+f.name;
      }else message(`لا توجد معاينة لـ ${f.name}.`,blob,f.name);
    }catch(e){if(my!==run)return;message(`${f.name}: ${e.message||e}`)}
  }
  if(my!==run)return;status(`${s.files.length} ملف`);ahead(idx)}

/* ---------- controls ---------- */
function record(){const s=students[idx];marks[s.uid]={g:$('.g').value.trim(),n:$('.n').value.trim()};save();sel.options[idx].text=label(s,idx)}
$('.g').oninput=$('.n').oninput=record;
sel.onchange=()=>show(+sel.value);
const cell=v=>{v=String(v||'');if(/^[=+\-@]/.test(v))v="'"+v;return'"'+v.replace(/"/g,'""')+'"'};
const actions={
  prev:()=>show(idx-1),next:()=>show(idx+1),
  cols:()=>{cols=cols%4+1;setCols()},
  close:()=>box.style.display='none',
  csv:()=>{const rows=[['id','name','grade','note'],...students.map(s=>[s.uid,s.name,(marks[s.uid]||{}).g,(marks[s.uid]||{}).n])];
    const a=D.createElement('a');a.href=URL.createObjectURL(new Blob(['﻿'+rows.map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv'}));
    a.download='grades.csv';box.appendChild(a);a.click();a.remove()}};
box.querySelectorAll('button[data-a]').forEach(b=>b.onclick=actions[b.dataset.a]);
show(0);
})();
