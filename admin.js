/* Sindbad3D — owner admin page (loaded only on #admin). Shares the globals of the main script in index.html. */
const b64=async blob=>{const buf=new Uint8Array(await blob.arrayBuffer());let s="";for(let i=0;i<buf.length;i+=32768)s+=String.fromCharCode.apply(null,buf.subarray(i,i+32768));return btoa(s)};
const b64txt=t=>b64(new Blob([t]));
async function putFile(path,content64,msg){let sha;try{sha=(await gh("/contents/"+path+"?ref="+GH.branch)).sha}catch(e){if(e.status!==404)throw e}return gh("/contents/"+path,{method:"PUT",body:JSON.stringify({message:msg,content:content64,branch:GH.branch,...(sha?{sha}:{})})})}
function markDirty(){$("#savebar").classList.toggle("on",isOwner&&document.body.classList.contains("admin")&&dirty());$("#saveMsg").textContent="عندك تغييرات غير محفوظة";renderStatic();renderGrid()}
function renderAdmin(){
  const v=$("#adminView");
  if(!D){v.innerHTML=`<div class="denied"><p>جاري التحميل…</p></div>`;return}
  if(!isOwner){v.innerHTML=`<div class="denied"><h1 style="font-size:30px">دخول صاحب المتجر</h1><p class="note">هاي الصفحة لصاحب المتجر فقط. الصق مفتاح الدخول (GitHub token) حتى تكدر تعدّل المتجر. المفتاح ينحفظ بهذا المتصفح بس.</p><form class="form" id="loginForm" style="text-align:start;margin-top:16px"><label>مفتاح الدخول<input id="tok" type="password" autocomplete="off" dir="ltr" placeholder="github_pat_…"></label><div class="err" id="tokErr" hidden></div><button class="btn p" type="submit">دخول</button></form><p><a class="btn g" href="#top" style="margin-top:12px">ارجع للمتجر</a></p></div>`;return}
  const T=[["orders","الطلبات"],["money","الحسابات"],["codes","أكواد الخصم"],["visits","الزوار"],["notify","الإشعارات"],["products","المنتجات"],["cats","الأقسام والألوان"],["fees","التوصيل"],["settings","إعدادات المتجر"],["faq","الأسئلة"],["backup","نسخة احتياطية"]];
  v.innerHTML=`<div class="adm"><div class="admtop"><div><h1>لوحة إدارة المتجر</h1><p class="note" style="margin:4px 0 0">تشوفها انت بس. التعديلات تظهر للزبائن خلال دقيقة بعد «حفظ ونشر».</p></div><div class="inl"><a class="btn g" href="#top">عرض المتجر</a><button class="btn g" data-a="logout">تسجيل خروج</button></div></div>
   <div class="tabs" role="tablist">${T.map(([k,l])=>`<button role="tab" data-tab="${k}" aria-selected="${k===tab}">${l}</button>`).join("")}</div><div id="tabBody"></div></div>`;
  ({orders:tOrders,money:tMoney,codes:tCodes,visits:tVisits,notify:tNotify,products:tProducts,cats:tCats,fees:tFees,settings:tSettings,faq:tFaq,backup:tBackup})[tab]();
}
function tProducts(){
  const b=$("#tabBody");const p=editId&&(editId==="new"?null:byId(editId));
  const form=editId?productForm(editId==="new"?newProduct():p):"";
  b.innerHTML=form+`<div class="admtop" style="margin:0 0 10px"><b>${D.products.length} منتج</b><button class="btn p" data-a="newProd">+ منتج جديد</button></div>
  <div class="plist">${D.products.map((p,i)=>`<div class="prow${p.hidden?" hid":""}"><div class="mv"><button data-a="up" data-i="${i}" aria-label="لفوق">▲</button><button data-a="down" data-i="${i}" aria-label="لجوه">▼</button></div><img src="${esc(src(p))}" alt=""><div><b>${esc(p.name)}</b><small>${esc(p.cat)}${p.hidden?'<span class="pill">مخفي</span>':""}${p.inStock?"":'<span class="pill r">نفدت</span>'}${p.featured?'<span class="pill">بالواجهة</span>':""}</small></div><span class="price">${money(p.price)}</span>
  <div class="acts"><button class="btn g" data-a="edit" data-id="${esc(p.id)}">تعديل</button><button class="btn g" data-a="toggleHide" data-id="${esc(p.id)}">${p.hidden?"إظهار":"إخفاء"}</button><button class="btn g" data-a="del" data-id="${esc(p.id)}" style="color:#c0283b">حذف</button></div></div>`).join("")}</div>`;
  if(editId)$("#ed")?.scrollIntoView({block:"start"});
}
const STAT=["جديد","مؤكد","قيد الطباعة","تم الشحن","تم التسليم","ملغي"];
async function loadOrders(){ordErr="";try{const r=await api({action:"list",token});if(r.ok){orders=r.orders;codeSync().catch(()=>{})}else ordErr=r.error==="auth"?"المفتاح ما عنده صلاحية":"ما كدرت أجيب الطلبات"}catch(e){ordErr="ما كدرت أوصل لخادم الطلبات، تأكد من الإنترنت"}
  if(tab==="orders"&&document.body.classList.contains("admin"))tOrders();
  if(!sheetUrl)api({action:"info",token}).then(r=>{if(r.ok){sheetUrl=r.sheetUrl;tgOn=r.telegram;if(tab==="orders")tOrders();if(tab==="notify")tNotify()}}).catch(()=>{})}
const waNum=p=>{let d=String(p).replace(/\D/g,"");if(d.startsWith("00"))d=d.slice(2);if(d.startsWith("0"))d="964"+d.slice(1);else if(d.startsWith("7")&&d.length===10)d="964"+d;return d};
const WA_DEF={
"جديد":"هلا {الاسم} 🌊\nوياك متجر سندباد ثري دي. وصلنا طلبك رقم {رقم_الطلب}:\n\n{المنتجات}\n\nالمجموع مع التوصيل: {الإجمالي} د.ع (التوصيل {التوصيل})\nالعنوان: {المحافظة} - {العنوان}\n\nحتى نأكد الطلب ونبدي بالطباعة، رد على هاي الرسالة بكلمة «تأكيد» 🙏\nوإذا تريد تغيّر أي شي كلي هسه.",
"مؤكد":"تم تأكيد طلبك رقم {رقم_الطلب} ✅\nشكراً {الاسم}، راح نبدي بتجهيزه ونبلغك بكل مرحلة لحد ما يوصلك.",
"قيد الطباعة":"خبر حلو {الاسم} 🖨️\nطلبك رقم {رقم_الطلب} هسه على الطابعة، طبقة فوق طبقة. نبلغك أول ما يطلع للتوصيل.",
"تم الشحن":"طلبك رقم {رقم_الطلب} طلع ويه المندوب 🚚\nراح يتصل بيك على رقمك قبل لا يوصل لـ {المحافظة}.\nالمبلغ عند الاستلام: {الإجمالي} د.ع",
"تم التسليم":"إن شاء الله وصلك طلبك رقم {رقم_الطلب} سالم 🎉\nشكراً لثقتك بسندباد ثري دي يا {الاسم}. إذا عجبك صوّره وتاگنا على الإنستغرام @{الإنستغرام} 💙",
"ملغي":"هلا {الاسم}، تم إلغاء طلبك رقم {رقم_الطلب}.\nإذا صار الإلغاء بالغلط أو تريد تطلب من جديد، رد علينا هنا وبكل سرور 🌊"};
const waTpl=st=>{const t=(S().waTpl||{})[st];return typeof t==="string"&&t.trim()?t:WA_DEF[st]||""};
function waFill(t,o){const total=String(o.total||"").replace(/\D/g,"");const m={"الاسم":o.name,"رقم_الطلب":o.id,"المنتجات":o.items,"الإجمالي":total?(+total).toLocaleString("en"):o.total,"التوصيل":o.fee,"المحافظة":o.gov,"العنوان":o.addr,"الإنستغرام":S().insta||"sindbad3d","الحالة":o.status};
  return t.replace(/\{([^{}]+)\}/g,(x,k)=>k in m?String(m[k]??"").trim():x)}
try{waSent=JSON.parse(localStorage.getItem("sb3d-wa")||"{}")}catch(x){}
const waKey=(id,st)=>id+"|"+st;
function waMark(id,st){waSent[waKey(id,st)]=Date.now();try{localStorage.setItem("sb3d-wa",JSON.stringify(waSent))}catch(x){}}
function waBox(o){const st=(waSel[o.id])||o.status,sent=waSent[waKey(o.id,st)];
  return `<div class="owa${waAsk===o.id?" ask":""}"><b style="font-size:14px">📲 رسالة للزبون:</b><select data-wasel="${esc(o.id)}" aria-label="نوع الرسالة">${STAT.map(s=>`<option value="${s}"${s===st?" selected":""}>${s==="جديد"?"تأكيد الطلب (جديد)":s}</option>`).join("")}</select><button class="btn wa" data-a="waSend" data-id="${esc(o.id)}">إرسال واتساب</button>${sent?`<span class="wasent">✓ انرسلت ${new Date(sent).toLocaleDateString("ar-IQ",{day:"numeric",month:"short"})}</span>`:""}</div>`}
const waSel={};
function czParse(line){
  line=String(line||"");if(!/القراءة:/.test(line)||!/الحجم:/.test(line))return null;
  const g=k=>{const m=line.match(new RegExp(k+":\\s*([^·()\\n]+)"));return m?m[1].trim():""};
  const det=g("العلامة"),n1=g("اللوحة"),n2=g("الكتابة");
  return {text:g("الاسم"),reading:g("القراءة").replace(/^[ᵐᶠ]/,""),det:/امرأة/.test(det)?"Woman \u{122A9}":/رجل/.test(det)?"Man \u{12079}":"None",layout:/لوحة تعليق|جدارية|لوحة باب/.test(line)?"Plaque":"Desk stand",
    csize:{"صغير":12,"وسط":16,"كبير":22}[g("الحجم")]||16,under:g("الاسم تحته")==="لا"?"None":"Name",n1,n2,c1:hex(D.colors[n1]||"#222222"),c2:hex(D.colors[n2]||"#f5d21c")};
}
const czLines=t=>String(t||"").split("\n").filter(czParse);
function czBtns(t){const c=czLines(t);return c.length&&window.Cune?`<div class="inl" style="margin-top:8px">${c.map((x,i)=>`<button class="btn c" data-a="czFile" data-code="${esc(x)}">⬇ ملف طباعة اللوحة${c.length>1?" "+(i+1):""}</button>`).join("")}</div>`:""}
async function czDownload(line,btn){
  if(!window.Cune){toast("ما تحمّل محرك اللوحة، حدّث الصفحة");return}
  const o=czParse(line);if(!o||!o.text){toast("هذا مو سطر لوحة مسمارية من الطلب");return}
  const old=btn.textContent;btn.disabled=true;btn.textContent="جاري التجهيز…";
  try{const f=await Cune.files(o);const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([f.data],{type:"application/zip"}));a.download=f.name;document.body.appendChild(a);a.click();a.remove();toast("نزل الملف: "+f.name)}
  catch(e){toast("ما كدرت أجهز الملف")}
  btn.disabled=false;btn.textContent=old;
}
/* Iraqi plate keychain orders: one print-file button per plate line */
const plLines=t=>window.Plate?String(t||"").split("\n").filter(l=>Plate.fromLine(l)):[];
function plBtns(t){const c=plLines(t);return c.length?`<div class="inl" style="margin-top:8px">${c.map(x=>`<button class="btn c" data-a="plFile" data-code="${esc(x)}">⬇ ملف طباعة الميدالية ${esc(Plate.label(Plate.fromLine(x)))}</button>`).join("")}</div>`:""}
async function plDownload(line,btn){
  const o=window.Plate&&Plate.fromLine(line);if(!o){toast("هذا مو سطر ميدالية لوحة");return}
  const old=btn.textContent;btn.disabled=true;btn.textContent="جاري التجهيز…";
  try{const f=await Plate.files(o);const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([f.data],{type:"application/zip"}));a.download=f.name;document.body.appendChild(a);a.click();a.remove();toast("نزل الملف: "+f.name)}
  catch(e){toast("ما كدرت أجهز الملف")}
  btn.disabled=false;btn.textContent=old;
}
/* parametric organizer orders (organizer.js): one print-file button per organizer line */
const orLines=t=>window.Org?String(t||"").split("\n").filter(l=>Org.fromLine(l)):[];
function orBtns(t){const c=orLines(t);return c.length?`<div class="inl" style="margin-top:8px">${c.map(x=>{const o=Org.fromLine(x);return `<button class="btn c" data-a="orFile" data-code="${esc(Org.toCode(o))}">⬇ ملف طباعة المنظّم ${esc(o.w+"×"+o.d+"×"+o.h+" · "+o.rows+"×"+o.cols)}</button>`}).join("")}</div>`:""}
async function orDownload(code,btn){
  const o=window.Org&&Org.fromCode(code);if(!o){toast("هذا مو سطر منظّم");return}
  const old=btn.textContent;btn.disabled=true;btn.textContent="جاري التجهيز…";
  try{const f=await Org.files(o,D.colors);const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([f.data],{type:"application/zip"}));a.download=f.name;document.body.appendChild(a);a.click();a.remove();toast("نزل الملف: "+f.name)}
  catch(e){toast("ما كدرت أجهز الملف")}
  btn.disabled=false;btn.textContent=old;
}
const isCustom=o=>o.kind==="تصميم خاص";let oEditAll=null;
const dig=v=>+String(v??"").replace(/\D/g,"")||0;
function oeParse(o){const L=String(o.items||"").split("\n"),m=(L[0]||"").match(/^•\s*(.+?)\s*×(\d+)\s*$/);
  const qty=m?+m[2]||1:1,sub=dig(o.sub),gv=D.fees[o.gov]!=null?o.gov:Object.keys(D.fees)[0];
  return {title:m?m[1]:"",details:(m?L.slice(1):L).join("\n").trim(),qty,price:qty?Math.round(sub/qty):0,gov:gv,addr:o.addr||"",fee:o.gov?dig(o.fee):(+D.fees[gv]||0),name:o.name||"",phone:o.phone||""}}
const oeFee=(gv,sub)=>{const f=+S().freeOver||0;return f&&sub>=f?0:(+D.fees[gv]||0)};
function oeForm(o){const e=oeParse(o),id=esc(o.id);
  return `<div class="oedit ed" data-oe="${id}" style="margin:0"><h3 style="margin:0;font-size:18px">✏️ تفاصيل الطلب والسعر</h3>
   <label>عنوان الطلب (اسم القطعة)<input data-f="title" value="${esc(e.title)}" maxlength="120" placeholder="مثلاً: مجسم شعار مطعم 20 سم"></label>
   <label>التفاصيل (الحجم، الألوان، أي شي تتفقون عليه)<textarea data-f="details" rows="4" maxlength="1000">${esc(e.details)}</textarea></label>
   <div class="row3"><label>الكمية<input data-f="qty" type="number" min="1" step="1" value="${e.qty}"></label><label>سعر القطعة (د.ع)<input data-f="price" type="number" min="0" step="250" value="${e.price||""}" placeholder="25000"></label><label>التوصيل (د.ع)<input data-f="fee" type="number" min="0" step="250" value="${e.fee}"></label></div>
   <div class="row3"><label>المحافظة<select data-f="gov">${Object.keys(D.fees).map(g=>`<option${g===e.gov?" selected":""}>${esc(g)}</option>`).join("")}</select></label><label>العنوان<input data-f="addr" value="${esc(e.addr)}" maxlength="200" placeholder="المنطقة، أقرب نقطة دالة"></label><label>الهاتف<input data-f="phone" value="${esc(e.phone)}" dir="ltr" inputmode="tel"></label></div>
   <label>اسم الزبون<input data-f="name" value="${esc(e.name)}" maxlength="80"></label>
   <div class="ototal" data-oetot>${oeTotal(e)}</div>
   <div class="err" data-oeerr hidden></div>
   <div class="inl"><button class="btn p" data-a="oeSave" data-id="${id}">حفظ الطلب</button><button class="btn g" data-a="oeCancel">إلغاء</button></div></div>`}
function oeRead(box){const g=k=>box.querySelector(`[data-f="${k}"]`).value;
  return {title:g("title").trim(),details:g("details").trim(),qty:Math.max(1,Math.round(+g("qty")||1)),price:Math.max(0,Math.round(+g("price")||0)),fee:Math.max(0,Math.round(+g("fee")||0)),gov:g("gov"),addr:g("addr").trim(),phone:g("phone").trim(),name:g("name").trim()}}
const oeTotal=e=>`المجموع ${money(e.price*e.qty)} + التوصيل ${e.fee?money(e.fee):"مجاني"} = <b>الإجمالي ${money(e.price*e.qty+e.fee)}</b>`;
function oeSave(id,btn){const box=document.querySelector(`[data-oe="${CSS.escape(id)}"]`),o=orders.find(x=>x.id===id);if(!box||!o)return;
  const e=oeRead(box),er=box.querySelector("[data-oeerr]"),bad=m=>{er.textContent=m;er.hidden=false};er.hidden=true;
  if(!e.title)return bad("اكتب عنوان الطلب");
  if(!e.price)return bad("اكتب سعر القطعة");
  if(!e.name)return bad("اكتب اسم الزبون");
  if(!/^[0-9+\s-]{8,20}$/.test(e.phone))return bad("رقم الهاتف مو صحيح");
  const sub=e.price*e.qty,items=`• ${e.title} ×${e.qty}`+(e.details?"\n"+e.details:"");
  const ch={name:e.name,phone:e.phone,gov:e.gov,addr:e.addr,items,sub,fee:e.fee,total:sub+e.fee,title:e.title,price:e.price,qty:e.qty};
  btn.disabled=true;btn.textContent="جاري الحفظ…";
  api({action:"edit",token,id,order:ch}).then(r=>{btn.disabled=false;btn.textContent="حفظ الطلب";
    if(r.ok){const f=n=>n.toLocaleString("en");Object.assign(o,{name:e.name,phone:e.phone,gov:e.gov,addr:e.addr,items,sub:f(sub),fee:f(e.fee),total:f(sub+e.fee)});
      oEdit=null;oOpen=id;tOrders();toast("انحفظ الطلب ✓ — هسه دوس «راسل الزبون» حتى يوصله السعر",5000)}
    else bad(r.error==="unknown"?"خادم الطلبات يحتاج تحديث صغير حتى يقبل التعديل (الخطوات بالمحادثة ويه Claude).":r.error==="auth"?"المفتاح ما عنده صلاحية":r.error==="invalid"?"تأكد من الاسم ورقم الهاتف":"ما انحفظ، حاول مرة ثانية")})
   .catch(()=>{btn.disabled=false;btn.textContent="حفظ الطلب";bad("ما كدرت أوصل لخادم الطلبات")})}
/* ===== Edit any store order: customer, items (qty / price / details), delivery, discount ===== */
function o2Parse(o){const items=[],att=[];
  String(o.items||"").split("\n").forEach(raw=>{const l=raw.trim();if(!l)return;if(l.startsWith("📎")){att.push(l);return}
    const m=l.match(/^[•\-*·]\s*(.+?)\s*[×x]\s*(\d+)(.*)$/);
    if(m){let rest=m[3]||"",line=0;const pm=rest.match(/=\s*([\d,٬.٠-٩]+)\s*(?:د\.?\s*ع\.?|IQD)?\s*$/);
      if(pm){line=dig(pm[1]);rest=rest.slice(0,pm.index)}
      rest=rest.trim();items.push({name:m[1].trim(),qty:+m[2]||1,price:0,line,inl:!!rest,det:rest?[rest]:[]})}
    else if(items.length)items[items.length-1].det.push(l);
    else items.push({name:l.replace(/^[•\-*·]\s*/,""),qty:1,price:0,line:0,inl:false,det:[]})});
  const sub=dig(o.sub);if(items.length===1&&!items[0].line)items[0].line=sub;
  items.forEach(it=>{it.price=it.qty?Math.round(it.line/it.qty):0;it.det=it.det.join("\n")});
  const fee=dig(o.fee),disc=Math.max(0,sub+fee-oTot(o));
  return {items,att,fee,disc,name:o.name||"",phone:o.phone||"",gov:D.fees[o.gov]!=null?o.gov:(o.gov||Object.keys(D.fees)[0]),addr:o.addr||""}}
function o2Item(it,i){return `<div class="o2it" data-i="${i}" data-inl="${it.inl?1:""}">
   <div class="o2h"><b>قطعة ${i+1}</b><button class="btn g" data-a="o2Del" style="color:#c0283b;height:34px;padding:0 12px">حذف</button></div>
   <label>اسم المنتج<input data-g="name" value="${esc(it.name)}" maxlength="160" placeholder="اكتب أي اسم، حتى لو مو موجود بالمتجر"></label>
   <div class="row3"><label>الكمية<input data-g="qty" type="number" min="1" step="1" value="${it.qty}"></label><label>سعر القطعة (د.ع)<input data-g="price" type="number" min="0" step="250" value="${it.price||""}"></label><label>المجموع<input data-g="sum" value="${money(it.price*it.qty)}" disabled></label></div>
   <label>التفاصيل (لون، حجم، اسم…)<textarea data-g="det" rows="2" maxlength="1000">${esc(it.det)}</textarea></label></div>`}
function o2Form(o){const e=o2Parse(o),id=esc(o.id);
  return `<div class="oedit2 ed" data-o2="${id}" style="margin:0"><h3 style="margin:0;font-size:18px">✏️ تعديل الطلب</h3>
   <section class="osec" style="margin:0"><h3>👤 الزبون</h3>
    <div class="row3"><label>الاسم<input data-f="name" value="${esc(e.name)}" maxlength="80"></label><label>الهاتف<input data-f="phone" value="${esc(e.phone)}" dir="ltr" inputmode="tel"></label><label>المحافظة<select data-f="gov">${[...new Set([e.gov,...Object.keys(D.fees)])].map(g=>`<option${g===e.gov?" selected":""}>${esc(g)}</option>`).join("")}</select></label></div>
    <label>العنوان<input data-f="addr" value="${esc(e.addr)}" maxlength="200"></label></section>
   <section class="osec" style="margin:0"><h3>📦 القطع</h3><div class="o2list">${e.items.map(o2Item).join("")}</div>
    <div class="inl"><select data-o2add aria-label="إضافة منتج"><option value="">+ ضيف منتج من المتجر…</option>${D.products.map(p=>`<option value="${esc(p.id)}">${esc(p.name)} — ${money(p.price)}</option>`).join("")}</select><button class="btn g" data-a="o2Add">+ قطعة جديدة (اسم وسعر يدوي)</button></div>
    ${e.att.length?`<p class="note" style="margin:0">📎 الصور المرفقة تبقى ويه الطلب.</p>`:""}</section>
   <div class="row3"><label>التوصيل (د.ع)<input data-f="fee" type="number" min="0" step="250" value="${e.fee}"></label><label>الخصم (د.ع)<input data-f="disc" type="number" min="0" step="250" value="${e.disc||0}"></label></div>
   <div class="ototal" data-o2tot></div>
   <div class="err" data-o2err hidden></div>
   <div class="inl"><button class="btn p" data-a="o2Save" data-id="${id}">حفظ التعديل</button><button class="btn g" data-a="oeCancel">إلغاء</button></div>
   <p class="note" style="margin:0">بعد الحفظ دوس «راسل الزبون» إذا تريد يوصله الطلب المعدّل.</p></div>`}
function o2Read(box){const g=k=>box.querySelector(`[data-f="${k}"]`).value;
  const items=[...box.querySelectorAll(".o2it")].map(r=>{const v=k=>r.querySelector(`[data-g="${k}"]`).value;
    return {name:v("name").trim(),qty:Math.max(1,Math.round(+v("qty")||1)),price:Math.max(0,Math.round(+v("price")||0)),det:v("det").trim(),inl:!!r.dataset.inl}});
  const sub=items.reduce((a,x)=>a+x.price*x.qty,0),fee=Math.max(0,Math.round(+g("fee")||0)),disc=Math.min(sub+fee,Math.max(0,Math.round(+g("disc")||0)));
  return {items,sub,fee,disc,total:sub+fee-disc,name:g("name").trim(),phone:g("phone").trim(),gov:g("gov"),addr:g("addr").trim()}}
function o2Calc(box){const e=o2Read(box);
  box.querySelectorAll(".o2it").forEach((r,i)=>{const it=e.items[i];r.querySelector('[data-g="sum"]').value=money(it.price*it.qty);r.querySelector(".o2h b").textContent="قطعة "+(i+1)});
  box.querySelector("[data-o2tot]").innerHTML=`المجموع ${money(e.sub)} + التوصيل ${e.fee?money(e.fee):"مجاني"}${e.disc?" − الخصم "+money(e.disc):""} = <b>الإجمالي ${money(e.total)}</b>`}
function o2Text(e,att){const f=n=>n.toLocaleString("en");
  return e.items.map(it=>{const d=it.det?it.det.split("\n").map(s=>s.trim()).filter(Boolean):[],first=it.inl&&d.length?" "+d.shift():"";
    return [`• ${it.name} ×${it.qty}${first} = ${f(it.price*it.qty)} د.ع`,...d].join("\n")}).concat(att).join("\n")}
function o2Save(id,btn){const box=document.querySelector(`[data-o2="${CSS.escape(id)}"]`),o=orders.find(x=>x.id===id);if(!box||!o)return;
  const e=o2Read(box),er=box.querySelector("[data-o2err]"),bad=m=>{er.textContent=m;er.hidden=false;er.scrollIntoView({block:"center"})};er.hidden=true;
  if(!e.name)return bad("اكتب اسم الزبون");
  if(!/^[0-9+\s-]{8,20}$/.test(e.phone))return bad("رقم الهاتف مو صحيح");
  if(!e.items.length)return bad("لازم يبقى بالطلب قطعة وحدة على الأقل");
  const nb=e.items.findIndex(x=>!x.name);if(nb>=0)return bad("اكتب اسم القطعة "+(nb+1));
  const items=o2Text(e,o2Parse(o).att),f=n=>n.toLocaleString("en");
  const ch={name:e.name,phone:e.phone,gov:e.gov,addr:e.addr,items,sub:e.sub,fee:e.fee,disc:e.disc,total:e.total};
  if(isCustom(o)){const one=e.items.length===1;Object.assign(ch,{title:one?e.items[0].name:e.items.map(x=>x.name).join(" + "),price:one?e.items[0].price:e.sub,qty:one?e.items[0].qty:1})}
  btn.disabled=true;btn.textContent="جاري الحفظ…";
  api({action:"edit",token,id,order:ch}).then(r=>{btn.disabled=false;btn.textContent="حفظ التعديل";
    if(r.ok){Object.assign(o,{name:e.name,phone:e.phone,gov:e.gov,addr:e.addr,items,sub:f(e.sub),fee:f(e.fee),total:f(e.total)});delete pdfs[id];
      oEdit=null;oEditAll=null;oOpen=id;tOrders();toast("انحفظ التعديل ✓",4000)}
    else bad(r.error==="unknown"?"خادم الطلبات بعده ما يقبل تعديل هذا النوع من الطلبات.":r.error==="auth"?"المفتاح ما عنده صلاحية":r.error==="invalid"?"تأكد من الاسم ورقم الهاتف":"ما انحفظ، حاول مرة ثانية ("+esc(r.error||"")+")")})
   .catch(()=>{btn.disabled=false;btn.textContent="حفظ التعديل";bad("ما كدرت أوصل لخادم الطلبات")})}
document.addEventListener("input",ev=>{const t=ev.target,box=t.closest&&t.closest(".oedit2");if(!box)return;
  if(t.dataset.f==="fee")box.dataset.feeSet="1";
  if(t.dataset.f==="gov"&&!box.dataset.feeSet){const e=o2Read(box);box.querySelector('[data-f="fee"]').value=oeFee(e.gov,e.sub)}
  o2Calc(box)});
document.addEventListener("change",ev=>{const t=ev.target;if(!t.matches||!t.matches("[data-o2add]")||!t.value)return;
  const box=t.closest(".oedit2"),p=byId(t.value);t.value="";if(!box||!p)return;
  const L=box.querySelector(".o2list");L.insertAdjacentHTML("beforeend",o2Item({name:p.name+(p.code?" ["+p.code+"]":""),qty:1,price:+p.price||0,det:"",inl:false},L.children.length));o2Calc(box);
  L.lastElementChild.scrollIntoView({block:"center"})});
/* ===== Orders: simple list → tap an order → one big "next step" button ===== */
let oOpen=null,oTab="new",oListY=0;
const OTABS=[["new","جديدة",["جديد"]],["work","بالشغل",["مؤكد","قيد الطباعة"]],["road","بالطريق",["تم الشحن"]],["done","خلصت",["تم التسليم","ملغي"]],["all","الكل",STAT]];
const OCOL={"جديد":"#e0362c","مؤكد":"#1f74b1","قيد الطباعة":"#8e44c9","تم الشحن":"#e07b00","تم التسليم":"#16803c","ملغي":"#7a8590"};
const stPill=s=>`<span class="ost" style="--c:${OCOL[s]||"#7a8590"}">${esc(s)}</span>`;
const oTot=o=>+String(o.total||"").replace(/\D/g,"")||0;
/* what the owner should do next for this order */
function oNext(o){
  if(o.status==="جديد"&&isCustom(o)&&!oTot(o))return {k:"price",label:"✏️ اكتب سعر الطلب",hint:"طلب تصميم خاص، بعده ما متسعّر"};
  if(o.status==="جديد"&&!waSent[waKey(o.id,"جديد")])return {k:"wa",st:"جديد",label:"📲 راسل الزبون حتى يأكد",hint:"تنفتح رسالة واتساب جاهزة، بس دوس إرسال"};
  const m={"جديد":["مؤكد","✅ الزبون أكد الطلب","تتغير الحالة لـ «مؤكد» وتنفتح رسالة للزبون"],"مؤكد":["قيد الطباعة","🖨️ بديت الطباعة","تتغير الحالة لـ «قيد الطباعة» وتنفتح رسالة للزبون"],"قيد الطباعة":["تم الشحن","🚚 سلّمته للمندوب","تتغير الحالة لـ «تم الشحن» وتنفتح رسالة للزبون"],"تم الشحن":["تم التسليم","🎉 وصل للزبون","تتغير الحالة لـ «تم التسليم» وتنفتح رسالة شكر"]}[o.status];
  return m?{k:"st",st:m[0],label:m[1],hint:m[2]}:null}
function waOpen(o,st){const num=waNum(o.phone);if(num.length<10){toast("رقم الزبون مو صحيح");return false}
  window.open("https://wa.me/"+num+"?text="+encodeURIComponent(waFill(waTpl(st),o)),"_blank","noopener");waMark(o.id,st);return true}
function setStatus(o,v,quiet){const old=o.status;if(old===v)return;o.status=v;tOrders();
  api({action:"update",token,id:o.id,status:v}).then(r=>{if(r.ok){if(!quiet)toast("الحالة صارت: "+v+" ✓")}else{o.status=old;tOrders();toast("ما تغيّرت الحالة، حاول مرة ثانية",4000)}})
   .catch(()=>{o.status=old;tOrders();toast("ما تغيّرت الحالة، تأكد من الإنترنت",4000)})}
function doNext(id){const o=orders&&orders.find(x=>x.id===id);if(!o)return;const n=oNext(o);if(!n)return;
  if(n.k==="price"){oOpen=id;oEdit=id;tOrders();document.querySelector(`[data-oe="${CSS.escape(id)}"]`)?.scrollIntoView({block:"start"});return}
  if(n.k==="wa"){if(waOpen(o,"جديد"))tOrders();return}
  waOpen(o,n.st);setStatus(o,n.st)}   /* WhatsApp opens first (same tap) so the browser doesn't block it */
function oRow(o){const n=oNext(o),first=String(o.items||"").split("\n")[0].replace(/^•\s*/,"");
  return `<article class="orow${o.status==="جديد"?" isnew":""}">
   <button class="omain" data-a="oOpen" data-id="${esc(o.id)}">
    <span class="o1"><b>${esc(o.name||"بدون اسم")}</b><b class="omoney">${oTot(o)?money(oTot(o)):"بدون سعر"}</b></span>
    <span class="o2">${esc(first)}${String(o.items||"").split("\n").length>1?" …":""}</span>
    <span class="o3">${stPill(o.status)}<small>${esc(o.gov||"")}${o.gov?" · ":""}${esc(o.date||"")}</small></span>
   </button>
   ${n?`<button class="btn onext" data-a="oNext" data-id="${esc(o.id)}">${n.label}</button>`:""}
  </article>`}
function oDetail(o){const n=oNext(o),id=esc(o.id);
  return `<div class="odet">
  <div class="otop"><button class="btn g oback" data-a="oBack">→ رجوع للطلبات</button><span><b dir="ltr">${id}</b> ${stPill(o.status)}</span></div>
  ${n?`<div class="obig"><button class="btn onext big" data-a="oNext" data-id="${id}">${n.label}</button><small>${n.hint}</small></div>`:`<div class="obig"><small>${o.status==="ملغي"?"هذا الطلب ملغي.":"هذا الطلب خلص ووصل للزبون 🎉"}</small></div>`}
  ${oEdit===o.id?(isCustom(o)&&oEditAll!==o.id?oeForm(o):o2Form(o)):`
  <section class="osec"><h3>👤 الزبون</h3><b style="font-size:18px">${esc(o.name)}</b>
   ${o.gov?`<div>${esc(o.gov)} - ${esc(o.addr)}</div>`:""}${o.note?`<p class="note" style="margin:0">ملاحظة الزبون: ${esc(o.note)}</p>`:""}
   <div class="ogrid"><a class="btn g" href="tel:${esc(o.phone)}" dir="ltr">📞 ${esc(o.phone)}</a><a class="btn g" href="https://wa.me/${waNum(o.phone)}" target="_blank" rel="noopener">💬 محادثة واتساب</a></div></section>
  <section class="osec"><h3>📦 الطلب</h3><pre class="oitems">${esc(o.items).replace(/https:\/\/drive\.google\.com\/[^\s<]+/g,u=>`<a href="${u}" target="_blank" rel="noopener">📷 صورة</a>`)}</pre>
   ${oTot(o)?`<div class="ototal">الإجمالي: <b>${esc(o.total)} د.ع</b> <small class="note">(توصيل ${esc(o.fee)})</small></div>`:""}
   ${czBtns(o.items)}${plBtns(o.items)}${orBtns(o.items)}<div class="ogrid" style="margin-top:8px"><button class="btn g" data-a="oAddIt" data-id="${id}">➕ إضافة قطعة للطلب</button><button class="btn g" data-a="oeOpen" data-id="${id}">✏️ ${isCustom(o)?"تعديل التفاصيل والسعر":"تعديل الطلب"}</button></div></section>
  ${M_SOLD.includes(o.status)?wBox(o):""}
  <section class="osec"><h3>🧾 الوصل</h3><div class="ogrid"><button class="btn g" data-a="rcpt" data-id="${id}">🖨️ طباعة الوصل</button>${pdfBtns(o)}</div></section>
  <section class="osec"><h3>📝 ملاحظة إلك</h3><textarea data-in="${id}" rows="2" placeholder="تشوفها انت بس">${esc(noteOf(o))}</textarea><button class="btn g" data-a="saveNote" data-id="${id}" style="justify-self:start">حفظ الملاحظة</button></section>
  <details class="osec"><summary>⚙️ خيارات ثانية</summary>
   <label>تغيير الحالة يدوياً<select data-st="${id}">${STAT.map(s=>`<option${s===o.status?" selected":""}>${s}</option>`).join("")}</select></label>
   ${waBox(o)}
   ${o.status!=="ملغي"&&o.status!=="تم التسليم"?`<button class="btn g" data-a="oCancel" data-id="${id}" style="color:#c0283b;justify-self:start">إلغاء الطلب</button>`:""}
  </details>`}
  </div>`}
function tOrders(){
  const b=$("#tabBody");if(!b)return;
  if(!orders){b.innerHTML=`<div class="empty">${ordErr?esc(ordErr)+` <br><button class="btn g" data-a="reloadOrders" style="margin-top:10px">حاول مرة ثانية</button>`:"جاري تحميل الطلبات…"}</div>`;if(!ordErr)loadOrders();return}
  const open=oOpen&&orders.find(x=>x.id===oOpen);
  if(open){b.innerHTML=oDetail(open);return}
  oOpen=null;
  const inTab=(o,k)=>OTABS.find(t=>t[0]===k)[2].includes(o.status);
  const cnt=k=>orders.filter(o=>inTab(o,k)).length;
  const qq=ordQ.trim();
  const list=orders.filter(o=>qq?(o.id+" "+o.name+" "+o.phone).includes(qq):inTab(o,oTab));
  b.innerHTML=`<div class="otabs">${OTABS.map(([k,l])=>`<button class="otab" data-a="oTab" data-k="${k}" aria-pressed="${k===oTab&&!qq}">${l}${k!=="all"&&k!=="done"?` <i${k==="new"&&cnt(k)?' class="hot"':""}>${cnt(k)}</i>`:""}</button>`).join("")}</div>
  <div class="otools"><input id="ordQ" type="search" placeholder="🔍 ابحث بالاسم أو الرقم" value="${esc(ordQ)}"><button class="btn g" data-a="reloadOrders" aria-label="تحديث">↻</button></div>
  ${tgOn===false?`<p class="note">إشعارات التلكرام مو مربوطة بعد. <a href="#admin" data-a="goNotify">اربطها من هنا</a>.</p>`:""}
  <div class="olist">${list.length?list.map(oRow).join(""):`<div class="empty">${qq?"ماكو طلب بهذا البحث.":orders.length?{new:"ماكو طلبات جديدة 👌",work:"ماكو شي بالشغل هسه.",road:"ماكو طلبات بالطريق.",done:"بعد ماكو طلبات مخلّصة.",all:""}[oTab]:"ماكو طلبات لحد هسه. أول ما يطلب زبون راح يطلع هنا."}</div>`}</div>
  <details class="osec" style="margin-top:16px"><summary>أدوات إضافية</summary>
   ${sheetUrl&&/^https:\/\//.test(sheetUrl)?`<a class="btn g" href="${esc(sheetUrl)}" target="_blank" rel="noopener" style="justify-self:start">فتح جدول الطلبات</a>`:""}
   <div class="inl"><input id="czCode" dir="ltr" placeholder="لوحة مسمارية: الصق سطر اللوحة من رسالة الطلب" style="min-width:240px"><button class="btn g" data-a="czPaste">تنزيل ملف الطباعة</button></div>
  </details>`;
  if(oListY){scrollTo(0,oListY);oListY=0}
}
/* ===== Discount codes =====
   one-time codes are stored only as a SHA-256 hash in data.json (the site is public), the readable code stays on the owner's device;
   promo codes (meant to be shared publicly) are stored as typed. Uses are counted from the orders (the code is written in the order note). */
const CK="sb3d-codes";let ckMap={};try{ckMap=JSON.parse(localStorage.getItem(CK)||"{}")}catch(x){}
const ckSave=()=>{try{localStorage.setItem(CK,JSON.stringify(ckMap))}catch(x){}};
const genCode=()=>{const A="ABCDEFGHJKLMNPQRSTUVWXYZ23456789",r=crypto.getRandomValues(new Uint32Array(10));let c="";for(let i=0;i<10;i++)c+=A[r[i]%A.length];return "SB-"+c.slice(0,5)+"-"+c.slice(5)};
const codeTxt=c=>c.type==="ship"?"توصيل مجاني":c.type==="pct"?"خصم "+c.val+"%":"خصم "+money(c.val);
const codeOf=c=>c.code||ckMap[c.h]||"";
const codeState=c=>!c.on?["موقوف","#7a8590"]:codeExpired(c)?["منتهي","#7a8590"]:c.max&&(c.used||0)>=c.max?["مستخدم","#7a8590"]:["فعّال","#16803c"];
let newCodes=[];
function codeMsg(c,code){return `هلا 🌊 هذا كود ${codeTxt(c)} من سندباد ثري دي:\n\n${code}\n\nاكتبه بخانة «كود الخصم» وقت تطلب من الموقع: https://${location.host}${c.min?`\n(للطلبات من ${money(c.min)} وفوك)`:""}${c.exp?`\nصالح لحد ${c.exp}`:""}`}
function codeFormRow(p){return `<div class="row3"><label>نوع الخصم<select id="${p}_type"><option value="pct">نسبة %</option><option value="amt">مبلغ ثابت (د.ع)</option><option value="ship">توصيل مجاني</option></select></label>
  <label>القيمة<input id="${p}_val" type="number" min="1" inputmode="numeric" placeholder="10 أو 5000"></label>
  <label>صالح لمدة<select id="${p}_days"><option value="7">أسبوع</option><option value="30" selected>شهر</option><option value="90">3 أشهر</option><option value="0">بدون انتهاء</option></select></label></div>
  <label>أقل مبلغ للطلب حتى يشتغل الكود (اختياري)<input id="${p}_min" type="number" min="0" step="1000" inputmode="numeric" placeholder="مثلاً 20000"></label>`}
function tCodes(){
  const b=$("#tabBody");if(!b)return;const C=D.codes||[];
  b.innerHTML=`<div class="cgrid">
  <div class="ed"><h2 style="font-size:20px;margin:0">🎟️ كود لزبون واحد</h2><p class="note" style="margin:0">كود عشوائي ينطي لزبون واحد، ويشتغل لطلب واحد بس. تدزه للزبون بالواتساب.</p>
   ${codeFormRow("c1")}
   <label>كم كود تريد؟<input id="c1_n" type="number" min="1" max="20" value="1" inputmode="numeric"></label>
   <div class="err" id="c1_err" hidden></div>
   <button class="btn p" data-a="codeGen" data-k="one">سوّي الكود</button></div>
  <div class="ed"><h2 style="font-size:20px;margin:0">📣 كود عرض عام</h2><p class="note" style="margin:0">كود تختاره انت (مثل EID10) وتنشره بالإنستغرام، يشتغل لعدد طلبات محدد.</p>
   <label>الكود (حروف إنكليزي وأرقام)<input id="c2_code" dir="ltr" maxlength="20" placeholder="EID10" style="text-transform:uppercase"></label>
   ${codeFormRow("c2")}
   <label>كم طلب يكدر يستخدمه؟ (0 = بلا حد)<input id="c2_max" type="number" min="0" value="50" inputmode="numeric"></label>
   <div class="err" id="c2_err" hidden></div>
   <button class="btn p" data-a="codeGen" data-k="promo">سوّي الكود</button></div></div>
  ${newCodes.length?`<div class="ed cnew"><h2 style="font-size:20px;margin:0">✅ الأكواد الجديدة جاهزة</h2>${newCodes.map(([c,code])=>`<div class="crow"><b dir="ltr" class="ccode">${esc(code)}</b><span>${codeTxt(c)}</span><div class="inl"><button class="btn g" data-a="codeCopy" data-code="${esc(code)}">نسخ</button><a class="btn wa" href="https://wa.me/?text=${encodeURIComponent(codeMsg(c,code))}" target="_blank" rel="noopener">إرسال واتساب</a></div></div>`).join("")}</div>`:""}
  <h2 style="font-size:20px;margin:18px 0 8px">كل الأكواد</h2>
  <div class="olist">${C.length?C.slice().reverse().map(c=>{const code=codeOf(c),[st,col]=codeState(c);return `<div class="crow">
   <div><b dir="ltr" class="ccode">${code?esc(code):"•••• (انعمل بجهاز ثاني)"}</b> <span class="ost" style="--c:${col}">${st}</span><br>
   <small class="note">${c.kind==="one"?"لزبون واحد":"عرض عام"} · ${codeTxt(c)}${c.min?" · من "+money(c.min):""} · استُخدم ${c.used||0}${c.max?" من "+c.max:""}${c.exp?" · ينتهي "+c.exp:""}</small></div>
   <div class="inl">${code?`<button class="btn g" data-a="codeCopy" data-code="${esc(code)}">نسخ</button>`:""}<button class="btn g" data-a="codeToggle" data-h="${esc(c.h||c.code)}">${c.on?"إيقاف":"تفعيل"}</button><button class="btn g" data-a="codeDel" data-h="${esc(c.h||c.code)}" style="color:#c0283b">حذف</button></div></div>`}).join(""):`<div class="empty">بعد ما سويت أي كود.</div>`}</div>
  <p class="note">الزبون يكتب الكود بخانة «كود الخصم» بصفحة إتمام الطلب. الكود يطلع بملاحظة الطلب عندك، وعدد الاستخدام يتحدث وحده من تفتح الطلبات. إذا الزبون عنده خصم الزبون الراجع ويه كود، ينحسب الخصم الأكبر بس.</p>`;
}
async function codeGen(kind){
  const p=kind==="one"?"c1":"c2",er=$("#"+p+"_err"),bad=m=>{er.textContent=m;er.hidden=false};er.hidden=true;
  const type=$("#"+p+"_type").value,val=Math.round(+$("#"+p+"_val").value||0),days=+$("#"+p+"_days").value,min=Math.max(0,Math.round(+$("#"+p+"_min").value||0));
  if(type!=="ship"&&!val)return bad("اكتب قيمة الخصم");
  if(type==="pct"&&(val<1||val>90))return bad("النسبة لازم بين 1 و 90");
  const exp=days?new Date(Date.now()+days*864e5).toISOString().slice(0,10):"";
  const base={kind,type,val:type==="ship"?0:val,min,exp,on:true,used:0,at:Date.now()};
  D.codes=D.codes||[];newCodes=[];
  if(kind==="one"){const n=Math.min(20,Math.max(1,Math.round(+$("#c1_n").value||1)));
    for(let i=0;i<n;i++){const code=genCode(),h=await sha256hex(code);const c={...base,h,max:1};D.codes.push(c);ckMap[h]=code;newCodes.push([c,code])}ckSave()}
  else{const code=normCode($("#c2_code").value);if(!/^[A-Z0-9-]{3,20}$/.test(code))return bad("الكود لازم 3 حروف أو أكثر، إنكليزي وأرقام بس");
    if(D.codes.some(c=>c.code===code))return bad("هذا الكود موجود، اختار اسم ثاني");
    const c={...base,code,max:Math.max(0,Math.round(+$("#c2_max").value||0))};D.codes.push(c);newCodes.push([c,code])}
  tCodes();$(".cnew")?.scrollIntoView({block:"center",behavior:"smooth"});markDirty();await saveAll();toast("الكود صار شغّال بالموقع خلال دقيقة ✓",4000);
}
/* count code uses from order notes and keep data.json in step */
async function codeSync(){if(!orders||!(D.codes||[]).length)return;const cnt={};
  for(const o of orders){if(o.status==="ملغي")continue;const m=String(o.note||"").match(/🏷️ كود الخصم: ([A-Z0-9-]+)/);if(!m)continue;
    const k=m[1],c=D.codes.find(x=>x.code===k);const key=c?k:await sha256hex(k);cnt[key]=(cnt[key]||0)+1}
  let ch=false;for(const c of D.codes){const u=cnt[c.code||c.h]||0;if(u!==(c.used||0)){c.used=u;ch=true}}
  if(!ch)return;const other=JSON.stringify({...D,codes:null})!==JSON.stringify({...saved,codes:null});
  if(other)markDirty();else saveAll().catch(()=>{});if(tab==="codes")tCodes()}
function tNotify(){
  const b=$("#tabBody");if(!b)return;
  if(tgOn===null)api({action:"info",token}).then(r=>{if(r.ok){tgOn=r.telegram;sheetUrl=r.sheetUrl;if(tab==="notify")tNotify()}}).catch(()=>{});
  b.innerHTML=`<div class="ed"><h2 style="font-size:22px">إشعارات التلكرام ${tgOn?'<span class="pill" style="background:#d9f5e3;color:#16683a">مربوطة ✓</span>':tgOn===false?'<span class="pill r">غير مربوطة</span>':""}</h2>
  <p style="margin:0">كل طلب جديد يوصلك برسالة على التلكرام بيها اسم الزبون ورقمه والمنتجات والمبلغ.</p>
  <ol style="margin:0;padding-inline-start:20px;display:grid;gap:6px"><li>افتح <a href="https://t.me/BotFather" target="_blank" rel="noopener">@BotFather</a> بالتلكرام، ودز له <b dir="ltr">/newbot</b>، واختار اسم للبوت ومعرّف ينتهي بـ bot.</li><li>BotFather يدزلك مفتاح البوت (يشبه <span dir="ltr">123456:ABC…</span>). انسخه والصقه هنا.</li><li>افتح البوت الجديد مالك واضغط <b>Start</b>.</li><li>ارجع هنا واضغط «ربط».</li></ol>
  <label>مفتاح البوت<input id="tgTok" type="password" autocomplete="off" dir="ltr" placeholder="${tgOn?"محفوظ. اتركه فارغ أو الصق مفتاح جديد":"123456789:AA…"}"></label>
  <div class="err" id="tgErr" hidden></div>
  <div class="inl"><button class="btn p" data-a="tgSave">ربط</button>${tgOn?`<button class="btn g" data-a="tgTest">إرسال رسالة تجربة</button><button class="btn g" data-a="tgOff" style="color:#c0283b">إيقاف الإشعارات</button>`:""}</div></div>
  <div class="ed"><h2 style="font-size:22px">رسائل الواتساب للزبائن</h2>
  <p style="margin:0">من تبدّل حالة الطلب، يطلع زر «إرسال واتساب» بكارت الطلب. تدوسه، ينفتح الواتساب على رقم الزبون والرسالة جاهزة، وانت بس تدوس إرسال. إذا عندك واتساب عادي وواتساب بزنس بنفس التلفون، اختار <b>WhatsApp Business</b> حتى تطلع الرسالة من رقم سندباد.</p>
  <p class="note" style="margin:0">تكدر تستخدم هاي الكلمات داخل الرسالة وتتبدل تلقائياً: <span dir="rtl">{الاسم} {رقم_الطلب} {المنتجات} {الإجمالي} {التوصيل} {المحافظة} {العنوان} {الإنستغرام}</span>. بعد التعديل اضغط «حفظ ونشر».</p>
  ${STAT.map(st=>`<label class="tpl"><b>${st==="جديد"?"تأكيد الطلب (طلب جديد)":st}</b><textarea data-watpl="${st}">${esc(waTpl(st))}</textarea>${S().waTpl&&S().waTpl[st]?`<button class="btn g" data-a="waReset" data-st="${st}" style="justify-self:start;height:38px">رجّع النص الأصلي</button>`:""}</label>`).join("")}</div>`;
}
function newProduct(){return {id:"p"+Date.now().toString(36),name:"",cat:D.cats[0]||"",price:0,oldPrice:0,img:"img/mark.png",tag:"",desc:"",colors:[],options:[],customLabel:"",featured:false,hidden:false,inStock:true,added:Date.now()}}
function productForm(p){
  draft=clone(p);pics=(Array.isArray(p.gallery)&&p.gallery.length?p.gallery.slice():[p.img]).filter(Boolean);if(!pics.length)pics=["img/mark.png"];
  setTimeout(()=>{$("#e_cat")?.addEventListener("change",e=>{const on=e.target.value==="__new";$("#e_newcat").hidden=!on;if(on)$("#e_newcat_ar").focus()});renderPics();renderVars(varInit(draft));renderCombos(draft.combos||[])},0);
  return `<div class="ed" id="ed"><h2 style="font-size:24px">${editId==="new"?"منتج جديد":"تعديل المنتج"}</h2>
  <div><b style="display:block;margin-bottom:4px">صور المنتج</b><p class="note" style="margin:0 0 8px">أول صورة هي الرئيسية وتطلع بالكارت. رتّب الصور بالأسهم، وكل الصور تطلع للزبون بصفحة المنتج.</p>
  <div class="pics" id="e_pics"></div>
  <div class="inl" style="margin-top:10px"><label class="btn g" style="cursor:pointer">+ إضافة صور<input id="e_imgs" type="file" accept="image/*" multiple hidden></label><span class="note" style="align-self:center">تكدر تختار أكثر من صورة مرة وحدة. الصور تنضغط تلقائياً.</span></div></div>
  <label>اسم المنتج<input id="e_name" value="${esc(p.name)}"></label>
  <div class="row3"><label>السعر (د.ع)<input id="e_price" type="number" min="0" step="250" value="${+p.price||0}"></label><label>السعر قبل الخصم (اختياري)<input id="e_old" type="number" min="0" step="250" value="${+p.oldPrice||""}"></label><label>القسم<select id="e_cat">${D.cats.map(c=>`<option${c===p.cat?" selected":""}>${esc(c)}</option>`).join("")}<option value="__new">+ قسم جديد…</option></select></label></div>
  <div class="row3" id="e_newcat" hidden style="align-items:end"><label>اسم القسم الجديد<input id="e_newcat_ar" placeholder="مثلاً: توزيعات ومناسبات"></label><label>الاسم بالإنكليزي (اختياري)<input id="e_newcat_en" dir="ltr" placeholder="e.g. Giveaways"></label><p class="note" style="margin:0">القسم ينضاف للمتجر وياه المنتج لما تضغط «تم» وبعدين «حفظ ونشر».</p></div>
  ${p.special==="cuneiform"?`<div class="row3"><label>سعر لوحة الباب / الجدارية (د.ع)<input id="e_lpP" type="number" min="0" step="250" value="${+(p.layoutPrices||{}).Plaque||0}"></label><label>سعر حامل المكتب (د.ع)<input id="e_lpD" type="number" min="0" step="250" value="${+(p.layoutPrices||{})["Desk stand"]||0}"></label><p class="note" style="margin:0;align-self:center">سعر ثابت لكل شكل. إذا تخليه 0 ينحسب السعر بالوزن.</p></div><div class="row3"><label>سعر الغرام (د.ع)<input id="e_pg" type="number" min="0" step="10" value="${+p.perGram||250}"></label><label>نسبة الحشوة % (لحساب الوزن)<input id="e_inf" type="number" min="5" max="100" step="5" value="${+p.infill||15}"></label><p class="note" style="margin:0;align-self:center">سعر اللوحة = الوزن التقريبي × سعر الغرام، ويتقرب لأقرب 250 د.ع. «السعر» فوك يظهر بالمتجر كـ «يبدأ من».</p></div>`:""}
  ${p.special==="organizer"?`<div class="row3"><label>سعر الغرام للمنظّم (د.ع)<input id="e_opg" type="number" min="0" step="5" value="${+p.perGram||70}"></label><p class="note" style="margin:0;align-self:center;grid-column:span 2">سعر المنظّم = الوزن التقريبي × سعر الغرام، مقرّب لأقرب 250 للأعلى. «السعر» فوق هو أقل سعر. الألوان المؤشرة تحت هي اللي تطلع للزبون (إذا ما أشرت شي تطلع كل الألوان).</p></div>`:""}
  <label>الوصف<textarea id="e_desc">${esc(p.desc)}</textarea></label>
  <div class="row2"><label>القياس (اختياري)<input id="e_size" value="${esc(p.size)}" placeholder="مثلاً 20 × 10 سم"></label><label>مدة التجهيز (فارغ = ${esc(S().prep||"الافتراضية")})<input id="e_prep" value="${esc(p.prep)}" placeholder="${esc(S().prep||"مثلاً 1 إلى 2 يوم")}"></label></div>
  <div><b style="display:block;margin-bottom:6px">الألوان المتوفرة <span class="note">(إذا ما اخترت شي، يكتب «الألوان حسب الصورة»)</span></b><div class="checks">${Object.keys(D.colors).map(c=>`<label class="ck"><input type="checkbox" class="e_col" value="${esc(c)}"${(p.colors||[]).includes(c)?" checked":""}><i style="background:${hex(D.colors[c])}"></i>${esc(c)}</label>`).join("")}</div></div>
  <div class="ed" style="padding:12px 14px;margin:0;gap:10px"><b>ألوان مركّبة لهذا المنتج <span class="note">(اختياري: لون لكل جزء، مثلاً رأس أحمر وجسم أسود وقاعدة رمادية)</span></b>
   <div id="e_combos" style="display:grid;gap:8px"></div>
   <div class="inl"><button type="button" class="btn g" id="e_comboAdd">+ إضافة لون مركّب</button></div>
   <p class="note" style="margin:0">تطلع للزبون ويا «الألوان المتوفرة» فوك، كل وحدة بدائرة بيها ألوانها. مربعات الألوان بالترتيب: الجزء العلوي، الوسط، الأسفل.</p></div>
  <div class="row2"><label>شارة على الصورة<input id="e_tag" value="${esc(p.tag)}" placeholder="مثلاً: الأكثر مبيعاً"></label><label>حقل نص للزبون (اختياري)<input id="e_custom" value="${esc(p.customLabel)}" placeholder="الاسم المطلوب على القطعة"></label></div>
  <div class="ed vbox" style="padding:12px 14px;margin:0;gap:10px"><b>📏 القياسات والأسعار <span class="note">(إذا المنتج عنده أكثر من قياس أو أكثر من سعر)</span></b>
   <label>عنوان الاختيار للزبون<input id="e_optlab" value="${esc(p.optLabel||"")}" placeholder="القياس"></label>
   <div id="e_vars" style="display:grid;gap:8px"></div>
   <div class="inl"><button type="button" class="btn g" id="e_varAdd">+ إضافة قياس وسعر</button></div>
   <p class="note" style="margin:0">كل سطر = قياس بسعره. الزبون يختار القياس من أزرار ويتغير السعر حسب اختياره، والكارت يكتب «يبدأ من» أرخص سعر. إذا تخلي سعر قياس فارغ ياخذ «السعر» العام فوك. إذا المنتج بقياس واحد، خلي هذا القسم فارغ.</p></div>
  <details class="ed" style="padding:12px 14px;margin:0"${p.name_en?"":" open"}><summary style="cursor:pointer;font-weight:600">بالإنكليزي (للزبائن اللي يختارون English)</summary><div style="display:grid;gap:12px;margin-top:12px" dir="ltr">
   <label>English name<input id="e_name_en" value="${esc(p.name_en)}"></label>
   <label>English description<textarea id="e_desc_en">${esc(p.desc_en)}</textarea></label>
   <div class="row2"><label>English badge<input id="e_tag_en" value="${esc(p.tag_en)}" placeholder="e.g. Best seller"></label><label>English text-field label<input id="e_custom_en" value="${esc(p.customLabel_en)}"></label></div>
   <label>English option title<input id="e_optlab_en" value="${esc(p.optLabel_en||"")}" placeholder="e.g. Size"></label>
   <p class="note" style="margin:0" dir="rtl">اسم كل قياس بالإنكليزي تكتبه بسطره بقسم «القياسات والأسعار».</p>
   <p class="note" style="margin:0" dir="rtl">إذا تتركها فارغة، يظهر النص العربي للزبون حتى بالإنكليزي.</p></div></details>
  <div class="checks"><label class="tog"><input type="checkbox" id="e_stock"${p.inStock?" checked":""}>متوفر</label><label class="tog"><input type="checkbox" id="e_feat"${p.featured?" checked":""}>يظهر بواجهة المتجر</label><label class="tog"><input type="checkbox" id="e_hid"${p.hidden?" checked":""}>مخفي عن الزبائن</label></div>
  <div class="err" id="e_err" hidden></div>
  <div class="inl"><button class="btn p" data-a="applyProd">تم</button><button class="btn g" data-a="cancelEdit">إلغاء</button></div></div>`;
}
/* sizes & prices: one row per option (name, price, price before discount, English name) -> options / optPrices / optOld / options_en */
function varInit(p){return (p.options||[]).map((o,i)=>({n:o,p:+(p.optPrices||{})[o]||0,o:+(p.optOld||{})[o]||0,e:(p.options_en||[])[i]||""}))}
function varRows(){return [...document.querySelectorAll("#e_vars [data-var]")].map(r=>({n:r.querySelector(".v_n").value.trim(),p:Math.max(0,+r.querySelector(".v_p").value||0),o:Math.max(0,+r.querySelector(".v_o").value||0),e:r.querySelector(".v_e").value.trim()}))}
function renderVars(list){const box=$("#e_vars");if(!box)return;
  box.innerHTML=list.length?list.map((v,i)=>`<div data-var="${i}" class="vrow2"><label>القياس<input class="v_n" value="${esc(v.n)}" placeholder="مثلاً: 20 × 10 سم أو صغير"></label><label>السعر (د.ع)<input class="v_p" type="number" min="0" step="250" inputmode="numeric" value="${v.p||""}" placeholder="${+($("#e_price")?.value)||0}"></label><label>قبل الخصم<input class="v_o" type="number" min="0" step="250" inputmode="numeric" value="${v.o||""}" placeholder="اختياري"></label><label>English<input class="v_e" dir="ltr" value="${esc(v.e)}" placeholder="e.g. Small"></label><button type="button" class="btn g" data-vdel="${i}" aria-label="حذف القياس">×</button></div>`).join("")
  :`<p class="note" style="margin:0">المنتج بقياس وسعر واحد. اضغط «+ إضافة قياس وسعر» إذا عندك أكثر من قياس.</p>`;
  if(!box.dataset.on){box.dataset.on=1;box.addEventListener("click",e=>{const b=e.target.closest("[data-vdel]");if(!b)return;const l=varRows();l.splice(+b.dataset.vdel,1);renderVars(l)});
   $("#e_varAdd").addEventListener("click",()=>{const l=varRows();if(!l.length&&(draft.size||$("#e_size")?.value.trim()))l.push({n:$("#e_size").value.trim(),p:+$("#e_price").value||0,o:+$("#e_old").value||0,e:""});l.push({n:"",p:0,o:0,e:""});renderVars(l);const q=box.querySelectorAll(".v_n");q[q.length-1].focus()})}}
function comboRows(){return [...document.querySelectorAll("#e_combos [data-combo]")].map(r=>({n:r.querySelector(".k_n").value.trim(),n_en:r.querySelector(".k_e").value.trim(),c:[...r.querySelectorAll(".k_c")].map(i=>i.value)}))}
function renderCombos(list){const box=$("#e_combos");if(!box)return;
  box.innerHTML=list.length?list.map((k,i)=>`<div data-combo="${i}" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><input class="k_n" value="${esc(k.n||"")}" placeholder="الاسم، مثلاً: أحمر × أسود" style="flex:2;min-width:150px"><input class="k_e" dir="ltr" value="${esc(k.n_en||"")}" placeholder="English name" style="flex:1;min-width:110px">${[0,1,2].map(j=>`<input type="color" class="k_c" value="${esc(hex((k.c||[])[j]||"#222222"))}" title="${["الجزء العلوي","الوسط","الأسفل"][j]}" style="width:44px;height:40px;padding:2px">`).join("")}<button type="button" class="btn g" data-kdel="${i}" aria-label="حذف اللون">×</button></div>`).join("")
  :`<p class="note" style="margin:0">ماكو ألوان مركّبة.</p>`;
  if(!box.dataset.on){box.dataset.on=1;box.addEventListener("click",e=>{const b=e.target.closest("[data-kdel]");if(!b)return;const l=comboRows();l.splice(+b.dataset.kdel,1);renderCombos(l)});
   $("#e_comboAdd").addEventListener("click",()=>{const l=comboRows();l.push({n:"",n_en:"",c:["#d8312c","#222222","#4a4f55"]});renderCombos(l)})}}
function applyProd(){
  const n=$("#e_name").value.trim();if(!n){const e=$("#e_err");e.textContent="اكتب اسم المنتج";e.hidden=false;return}
  const vr=varRows().filter(v=>v.n||v.p||v.o||v.e);
  {const bad=vr.find(v=>!v.n),seen=new Set(),dup=vr.find(v=>seen.size===seen.add(v.n).size);
   if(bad||dup){const e=$("#e_err");e.textContent=bad?"اكتب اسم القياس بكل سطر بقسم «القياسات والأسعار» (أو احذف السطر الفارغ)":"القياس «"+dup.n+"» مكرر، كل قياس لازم يكون مختلف";e.hidden=false;return}}
  if($("#e_cat").value==="__new"){ // new category typed while adding/editing the product
    const c=$("#e_newcat_ar").value.trim(),ce=$("#e_newcat_en").value.trim();
    if(!c){const e=$("#e_err");e.textContent="اكتب اسم القسم الجديد";e.hidden=false;$("#e_newcat_ar").focus();return}
    if(!D.cats.includes(c))D.cats.push(c);
    if(ce){D.en=D.en||{};D.en.cats=D.en.cats||{};D.en.cats[c]=ce}
    const o=document.createElement("option");o.textContent=c;$("#e_cat").insertBefore(o,$("#e_cat").lastElementChild);$("#e_cat").value=c;$("#e_newcat").hidden=true;
  }
  Object.assign(draft,{name:n,price:Math.max(0,+$("#e_price").value||0),oldPrice:Math.max(0,+$("#e_old").value||0),cat:$("#e_cat").value,desc:$("#e_desc").value.trim(),tag:$("#e_tag").value.trim(),
   customLabel:$("#e_custom").value.trim(),
   colors:[...document.querySelectorAll(".e_col:checked")].map(c=>c.value),name_en:$("#e_name_en").value.trim(),desc_en:$("#e_desc_en").value.trim(),tag_en:$("#e_tag_en").value.trim(),customLabel_en:$("#e_custom_en").value.trim(),inStock:$("#e_stock").checked,featured:$("#e_feat").checked,hidden:$("#e_hid").checked,size:$("#e_size").value.trim(),prep:$("#e_prep").value.trim()});
  if(!draft.size)delete draft.size;if(!draft.prep)delete draft.prep;
  {const k=comboRows().filter(x=>x.n);if(k.length)draft.combos=k.map(x=>x.n_en?x:{n:x.n,c:x.c});else delete draft.combos}
  draft.options=vr.map(v=>v.n);if(vr.some(v=>v.e))draft.options_en=vr.map(v=>v.e);else delete draft.options_en;
  {const op={},oo={};vr.forEach(v=>{if(v.p>0)op[v.n]=v.p;if(v.o>0)oo[v.n]=v.o});
   draft.optLabel=$("#e_optlab").value.trim();draft.optLabel_en=$("#e_optlab_en").value.trim();if(!draft.optLabel)delete draft.optLabel;if(!draft.optLabel_en)delete draft.optLabel_en;
   if(Object.keys(op).length){draft.optPrices=op;draft.price=Math.min(...draft.options.map(o=>op[o]||draft.price))}else delete draft.optPrices;
   if(Object.keys(oo).length)draft.optOld=oo;else delete draft.optOld}
  draft.img=pics[0]||"img/mark.png";if(pics.length>1)draft.gallery=pics.slice();else delete draft.gallery;
  if(draft.special==="cuneiform"){draft.layoutPrices={"Plaque":Math.max(0,+$("#e_lpP").value||0),"Desk stand":Math.max(0,+$("#e_lpD").value||0)};draft.perGram=Math.max(0,+$("#e_pg").value||250);draft.infill=Math.min(100,Math.max(5,+$("#e_inf").value||15))}
  if(draft.special==="organizer")draft.perGram=Math.max(0,+$("#e_opg").value||70);
  const i=D.products.findIndex(p=>p.id===draft.id);if(i>=0)D.products[i]=draft;else D.products.unshift(draft);
  editId=null;markDirty();renderAdmin();toast("تم. اضغط «حفظ ونشر» حتى تظهر للزبائن");
}
const picSrc=u=>previews[u]||imgOk(u);
function renderPics(){
  const box=$("#e_pics");if(!box)return;
  box.innerHTML=pics.map((u,i)=>`<div class="pic${i?"":" main"}"><img src="${esc(picSrc(u))}" alt="صورة ${i+1}"><span class="pnum">${i?i+1:"الرئيسية"}</span>
   <div class="pbtns"><button type="button" data-a="picR" data-i="${i}" aria-label="قدّم الصورة"${i?"":" disabled"}>→</button><button type="button" data-a="picL" data-i="${i}" aria-label="أخّر الصورة"${i<pics.length-1?"":" disabled"}>←</button>${i?`<button type="button" data-a="picMain" data-i="${i}" aria-label="خليها الرئيسية" title="خليها الرئيسية">★</button>`:""}<label title="استبدال الصورة" aria-label="استبدال الصورة">⟳<input type="file" accept="image/*" data-rep="${i}" hidden></label><button type="button" data-a="picDel" data-i="${i}" aria-label="حذف الصورة" class="pdel"${pics.length>1?"":" disabled"}>×</button></div></div>`).join("");
}
async function shrink(file){
  const bmp=await createImageBitmap(file);const k=Math.min(1,1100/Math.max(bmp.width,bmp.height));
  const c=document.createElement("canvas");c.width=Math.round(bmp.width*k);c.height=Math.round(bmp.height*k);c.getContext("2d").drawImage(bmp,0,0,c.width,c.height);
  return new Promise(r=>c.toBlob(r,"image/jpeg",.82));
}
async function pickImages(files,at){
  const list=[...(files||[])].filter(f=>f.type.startsWith("image/"));if(!list.length)return;
  let bad=0;
  for(const f of list){
    try{const blob=await shrink(f);const path="img/u-"+Date.now().toString(36)+Math.random().toString(36).slice(2,6)+".jpg";blobs[path]=blob;previews[path]=URL.createObjectURL(blob);
      if(at!=null){pics[at]=path;at=null}else pics.push(path)}catch(e){bad++}
  }
  if(pics.length>1&&pics[0]==="img/mark.png")pics.shift();
  renderPics();if(bad)toast("ما كدرت أقرا "+bad+" صورة، جرّب صور ثانية")
}
function tCats(){
  $("#tabBody").innerHTML=`<div class="cgrid" style="gap:20px"><div class="ed"><h2 style="font-size:22px">الأقسام</h2><div class="chiped">${D.cats.map((c,i)=>`<span>${esc(c)} <span class="note">(${D.products.filter(p=>p.cat===c).length})</span><button data-a="delCat" data-i="${i}" aria-label="حذف">×</button></span>`).join("")}</div>
   <div class="inl"><input id="newCat" placeholder="اسم قسم جديد"><button class="btn p" data-a="addCat">إضافة</button></div><p class="note" style="margin:0">ما تكدر تحذف قسم بيه منتجات، انقلها لقسم ثاني أولاً.</p></div>
   <div class="ed"><h2 style="font-size:22px">ألوان الخامات</h2><div class="chiped">${Object.entries(D.colors).map(([n,h])=>`<span><i style="width:16px;height:16px;border-radius:50%;background:${hex(h)};border:1px solid rgba(0,0,0,.2)"></i>${esc(n)}<button data-a="delCol" data-n="${esc(n)}" aria-label="حذف">×</button></span>`).join("")}</div>
   <div class="inl"><input id="newColN" placeholder="اسم اللون، مثلاً ذهبي"><input id="newColH" type="color" value="#c9a227" style="flex:none;width:60px;padding:4px"><button class="btn p" data-a="addCol">إضافة</button></div></div></div>`;
}
function tFees(){
  $("#tabBody").innerHTML=`<div class="ed"><div class="row3"><label>سعر موحد لكل المحافظات<input id="allFee" type="number" min="0" step="250" placeholder="مثلاً 6000"></label><div style="align-self:end"><button class="btn g" data-a="applyAllFee">طبّق على الكل عدا بغداد</button></div>
   <label>توصيل مجاني فوق مبلغ (0 = بدون)<input id="s_free" data-set="freeOver" type="number" min="0" step="1000" value="${+S().freeOver||0}"></label></div></div>
   <div class="fees">${Object.entries(D.fees).map(([g,f])=>`<label>${esc(g)}<input type="number" min="0" step="250" data-fee="${esc(g)}" value="${+f||0}"></label>`).join("")}</div>`;
}
function tSettings(){
  const s=S();
  $("#tabBody").innerHTML=`<div class="ed">
   <label>عنوان الواجهة<input data-set="heroTitle" value="${esc(s.heroTitle)}"></label>
   <label>نص الواجهة<textarea data-set="heroText">${esc(s.heroText)}</textarea></label>
   <label>المميزات تحت العنوان (كل سطر ميزة)<textarea data-set="facts">${esc((s.facts||[]).join("\n"))}</textarea></label>
   <label>مدة التجهيز الافتراضية للمنتجات (تطلع بصفحة كل منتج)<input data-set="prep" value="${esc(s.prep)}" placeholder="مثلاً 1 إلى 2 يوم"></label>
   <label>شريط إعلان أعلى المتجر (اتركه فارغ لإخفائه)<input data-set="announce" value="${esc(s.announce)}" placeholder="مثلاً: خصم ١٠٪ بمناسبة الجمعة البيضاء"></label>
   <div class="row2"><label>حساب الإنستغرام (بدون @)<input data-set="insta" dir="ltr" value="${esc(s.insta)}"></label><label>رقم الواتساب بالصيغة الدولية<input data-set="whatsapp" dir="ltr" inputmode="numeric" placeholder="9647701234567" value="${esc(s.whatsapp)}"></label></div>
   <div class="row2"><label>رقم Meta Pixel (لإعلانات إنستغرام وفيسبوك، اتركه فارغ إذا ما عندك)<input data-set="pixelId" dir="ltr" inputmode="numeric" placeholder="123456789012345" value="${esc(s.pixelId||"")}"></label><label>رابط كتالوج المنتجات (حطه بـ Commerce Manager)<input readonly dir="ltr" value="${SITE}/catalog.csv" onclick="this.select()"></label></div>
   <details style="border:1px solid var(--line);border-radius:14px;padding:12px 14px"><summary style="cursor:pointer;font-weight:600">نصوص الواجهة بالإنكليزي</summary><div style="display:grid;gap:12px;margin-top:12px" dir="ltr">
   <label>English hero title<input data-set="heroTitle_en" value="${esc(s.heroTitle_en)}"></label>
   <label>English hero text<textarea data-set="heroText_en">${esc(s.heroText_en)}</textarea></label>
   <label>English features (one per line)<textarea data-set="facts_en">${esc((s.facts_en||[]).join("\n"))}</textarea></label>
   <label>English announcement bar<input data-set="announce_en" value="${esc(s.announce_en)}"></label></div></details>
   <label class="tog"><input type="checkbox" data-set="customOn"${s.customOn?" checked":""}>إظهار قسم «طلب تصميم خاص»</label></div>`;
}
function tFaq(){
  $("#tabBody").innerHTML=`<div class="faqed">${D.faq.map((f,i)=>`<div class="ed"><label>السؤال<input data-faq="${i}" data-k="q" value="${esc(f.q)}"></label><label>الجواب<textarea data-faq="${i}" data-k="a">${esc(f.a)}</textarea></label><div class="row2" dir="ltr"><label>Question (English)<input data-faq="${i}" data-k="q_en" value="${esc(f.q_en)}"></label><label>Answer (English)<textarea data-faq="${i}" data-k="a_en">${esc(f.a_en)}</textarea></label></div><div><button class="btn g" data-a="delFaq" data-i="${i}" style="color:#c0283b">حذف السؤال</button></div></div>`).join("")}<div><button class="btn p" data-a="addFaq">+ سؤال جديد</button></div></div>`;
}
function tBackup(){
  $("#tabBody").innerHTML=`<div class="ed"><p style="margin:0">انسخ بيانات المتجر واحفظها عندك، أو الصق نسخة سابقة واسترجعها. الصور ما تنحفظ بالنسخة، تبقى بالمتجر.</p>
   <textarea id="bk" style="min-height:220px;direction:ltr;font-size:13px">${esc(JSON.stringify(D,null,1))}</textarea>
   <div class="inl"><button class="btn g" data-a="copyBk">نسخ</button><button class="btn p" data-a="restoreBk">استرجاع من النص</button></div><div class="err" id="bkErr" hidden></div></div>`;
}
/* ---- Meta (Facebook/Instagram) product catalog feed: catalog.csv, read by Commerce Manager on a schedule ---- */
const catalogCSV=d=>{
  const q=v=>{v=String(v??"").replace(/\r?\n+/g," ").replace(/\s+/g," ").trim();return /[",]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
  const abs=u=>/^https?:/.test(u)?u:SITE+"/"+String(u).replace(/^\//,"");
  const cols=["id","title","description","availability","condition","price","sale_price","link","image_link","additional_image_link","brand","product_type","google_product_category"];
  const rows=(d.products||[]).filter(p=>!p.hidden&&!p.noAd&&/^[\w-]+$/.test(p.id)&&p.img&&!/mark\.png|logo/.test(p.img)).map(p=>{
    const op=p.optPrices&&Object.values(p.optPrices).filter(x=>+x>0),lp=p.layoutPrices&&Object.values(p.layoutPrices).filter(x=>+x>0);
    let now=+p.price||0;if(op&&op.length)now=Math.min(...op.map(Number));else if(lp&&lp.length)now=Math.min(...lp.map(Number));
    let was=+p.oldPrice||0;if(p.optOld&&p.optPrices){const k=Object.keys(p.optPrices).find(k=>+p.optPrices[k]===now);if(k&&+p.optOld[k])was=+p.optOld[k]}
    const sale=was>now&&now>0;
    const desc=(p.desc||"").trim()||p.name+" – منتج مطبوع بالطباعة ثلاثية الأبعاد من سندباد ثري دي. توصيل لكل محافظات العراق والدفع عند الاستلام.";
    const gal=(p.gallery||[]).filter(u=>u!==p.img).slice(0,9).map(abs).join(",");
    return [p.id,(p.name||"").slice(0,150),desc.slice(0,9000),p.inStock===false?"out of stock":"in stock","new",(sale?was:now)+" IQD",sale?now+" IQD":"",SITE+"/?p="+p.id,abs(p.catImg&&p.catSrc===p.img?p.catImg:p.img),gal,"Sindbad3D",p.cat||"","Home & Garden > Decor"].map(q).join(",")});
  return "﻿"+cols.join(",")+"\n"+rows.join("\n")+"\n";
};
const sitemapXML=d=>`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n<url><loc>${SITE}/</loc></url>\n`+(d.products||[]).filter(p=>!p.hidden&&/^[\w-]+$/.test(p.id)).map(p=>`<url><loc>${SITE}/?p=${p.id}</loc></url>\n`).join("")+`</urlset>\n`;
async function saveAll(){
  const btn=$("#saveAll");btn.disabled=true;
  try{
    const imgs=Object.entries(blobs).filter(([p])=>JSON.stringify(D).includes(p));let n=0;
    for(const [p,blob] of imgs){$("#saveMsg").textContent="رفع الصور… "+(++n)+"/"+imgs.length;await putFile(p,await b64(blob),"صورة منتج جديدة")}
    $("#saveMsg").textContent="جاري الحفظ…";
    await putFile("data.json",await b64txt(JSON.stringify(D,null,1)),"تحديث بيانات المتجر");
    const old=Object.fromEntries((saved.products||[]).map(x=>[x.id,x]));
    const pages=D.products.filter(p=>/^[\w-]+$/.test(p.id)&&(!old[p.id]||stubFor(old[p.id])!==stubFor(p)));let k=0,pf=0;
    for(const p of pages){$("#saveMsg").textContent="تحديث روابط المنتجات… "+(++k)+"/"+pages.length;try{await putFile("p/"+p.id+".html",await b64txt(stubFor(p)),"رابط منتج: "+p.name)}catch(x){pf++}}
    const cat=catalogCSV(D);if(cat!==catalogCSV(saved)){try{await putFile("catalog.csv",await b64txt(cat),"تحديث كتالوج إعلانات ميتا")}catch(x){}}
    const smap=sitemapXML(D);if(smap!==sitemapXML(saved)){try{await putFile("sitemap.xml",await b64txt(smap),"تحديث خريطة الموقع")}catch(x){}}
    saved=clone(D);blobs={};$("#savebar").classList.remove("on");toast(pf?"انحفظ المتجر، بس "+pf+" رابط منتج ما تحدّث. احفظ مرة ثانية":"تم الحفظ ✓ التعديلات تظهر للزبائن خلال دقيقة تقريباً");
  }catch(e){
    $("#saveMsg").textContent=e.status===401||e.status===403?"مفتاح الدخول غير صالح أو منتهي، سجّل خروج وادخل بمفتاح جديد":e.status===409?"صار تعارض، حاول مرة ثانية":"صار خطأ بالحفظ، تأكد من الإنترنت وحاول مرة ثانية";
  }finally{btn.disabled=false}
}
/* ---- receipt as PDF, sent to the customer's WhatsApp ---- */
const rcptSt=()=>{const base=location.origin+location.pathname.replace(/[^/]*$/,""),ins=S().insta||"sindbad3d";return {logo:base+"img/logo-r.png",insta:ins,phone:S().whatsapp,site:location.host,qr:"https://instagram.com/"+ins}};
const pdfs={},pdfBusy={};
const pdfFile=o=>new File([pdfs[o.id]],"وصل-"+o.id+".pdf",{type:"application/pdf"});
const pdfMsg=o=>`مرحبا ${o.name||""} 🌸\nهذا وصل طلبك رقم ${o.id} من سندباد ثري دي 🧾\nشكراً لثقتك بينا.`;
const canShareFiles=()=>{try{return !!(navigator.canShare&&navigator.canShare({files:[new File(["x"],"t.pdf",{type:"application/pdf"})]}))}catch(e){return false}};
function pdfBtns(o){
  if(pdfBusy[o.id])return `<button class="btn g" disabled style="height:40px">⏳ جاري تجهيز الـ PDF…</button>`;
  if(!pdfs[o.id])return `<button class="btn c" data-a="rcptPdf" data-id="${esc(o.id)}" style="height:40px">📄 وصل PDF للواتساب</button>`;
  return `${canShareFiles()?`<button class="btn p" data-a="pdfShare" data-id="${esc(o.id)}" style="height:40px">📤 إرسال الـ PDF (اختار واتساب)</button>`:""}<button class="btn ${canShareFiles()?"g":"p"}" data-a="pdfChat" data-id="${esc(o.id)}" style="height:40px">⬇️ تنزيل الـ PDF + فتح محادثة الزبون</button>`;
}
function adminAction(a,t){
  if(a==="lkCopy"){const u=$("#lkOut").textContent;if(u)copy(u);else toast("اكتب اسم للرابط أولاً");return}
  const i=+t.dataset.i,id=t.dataset.id,P=D.products;
  if(a==="logout"){token="";try{localStorage.removeItem("sb3d-gh")}catch(x){}isOwner=false;document.body.classList.remove("owner");renderAdmin();return}
  if(a==="reloadOrders"){orders=null;ordErr="";tOrders();return}
  if(a==="oOpen"){oListY=scrollY;oOpen=id;oEdit=null;tOrders();scrollTo(0,0);return}
  if(a==="oBack"){const y=oListY;oOpen=null;oEdit=null;tOrders();scrollTo(0,y);return}
  if(a==="oTab"){oTab=t.dataset.k;ordQ="";tOrders();return}
  if(a==="oNext"){doNext(id);return}
  if(a==="codeGen"){t.disabled=true;codeGen(t.dataset.k).finally(()=>{t.disabled=false});return}
  if(a==="codeCopy"){copy(t.dataset.code);return}
  if(a==="codeToggle"||a==="codeDel"){const k=t.dataset.h,i=(D.codes||[]).findIndex(c=>(c.h||c.code)===k);if(i<0)return;
    if(a==="codeDel"){if(t.dataset.sure!=="1"){t.dataset.sure="1";t.textContent="متأكد؟";return}D.codes.splice(i,1)}else D.codes[i].on=!D.codes[i].on;
    newCodes=[];tCodes();markDirty();return}
  if(a==="oCancel"){const o=orders&&orders.find(x=>x.id===id);if(!o)return;if(t.dataset.sure!=="1"){t.dataset.sure="1";t.textContent="متأكد؟ دوس مرة ثانية للإلغاء";return}waOpen(o,"ملغي");setStatus(o,"ملغي");return}
  if(a==="goNotify"){tab="notify";renderAdmin();return}
  if(a==="saveNote"){const id2=t.dataset.id,o0=orders.find(x=>x.id===id2),v=withG(document.querySelector(`[data-in="${CSS.escape(id2)}"]`).value,o0?gramsOf(o0):0);t.disabled=true;api({action:"update",token,id:id2,internal:v}).then(r=>{t.disabled=false;if(r.ok){const o=orders.find(x=>x.id===id2);if(o)o.internal=v;toast("انحفظت الملاحظة ✓")}else toast("ما انحفظت، حاول مرة ثانية")}).catch(()=>{t.disabled=false;toast("ما انحفظت، حاول مرة ثانية")});return}
  if(a==="tgSave"||a==="tgTest"||a==="tgOff"){const er=$("#tgErr");er.hidden=true;t.disabled=true;
    api(a==="tgSave"?{action:"tgSave",token,tgToken:$("#tgTok").value.trim()}:{action:a,token}).then(r=>{t.disabled=false;
      if(a==="tgSave"){if(r.ok){tgOn=true;toast("انربطت الإشعارات ✓ شوف التلكرام");tNotify()}else{er.textContent=r.error==="need_start"?`افتح البوت @${r.bot} بالتلكرام واضغط Start، وبعدها اضغط «ربط» مرة ثانية.`:"مفتاح البوت غير صحيح";er.hidden=false}}
      else if(a==="tgTest")toast(r.ok?"انرسلت رسالة التجربة ✓":"ما انرسلت، تأكد من الربط");
      else{tgOn=false;tNotify();toast("توقفت الإشعارات")}}).catch(()=>{t.disabled=false;er.textContent="ما كدرت أوصل للخادم";er.hidden=false});return}
  if(a==="waSend"){const o=orders&&orders.find(x=>x.id===id);if(!o)return;const st=waSel[id]||o.status,num=waNum(o.phone);
    if(num.length<10){toast("رقم الزبون مو صحيح");return}
    window.open("https://wa.me/"+num+"?text="+encodeURIComponent(waFill(waTpl(st),o)),"_blank","noopener");
    waMark(id,st);if(waAsk===id)waAsk=null;tOrders();return}
  if(a==="waReset"){const st=t.dataset.st;if(S().waTpl)delete S().waTpl[st];markDirty();tNotify();return}
  if(a==="oAddIt"){oEdit=id;oEditAll=id;tOrders();const b=document.querySelector(`[data-o2="${CSS.escape(id)}"]`);if(!b)return;const L=b.querySelector(".o2list");
    L.insertAdjacentHTML("beforeend",o2Item({name:"",qty:1,price:0,det:"",inl:false},L.children.length));o2Calc(b);const it=L.lastElementChild;it.scrollIntoView({block:"center"});it.querySelector("input").focus();return}
  if(a==="oeOpen"){oEditAll=null;oEdit=id;tOrders();document.querySelector(`[data-oe="${CSS.escape(id)}"],[data-o2="${CSS.escape(id)}"]`)?.scrollIntoView({block:"start"});const b2=document.querySelector(`[data-o2="${CSS.escape(id)}"]`);if(b2)o2Calc(b2);return}
  if(a==="o2Save"){o2Save(id,t);return}
  if(a==="o2Del"){const box=t.closest(".oedit2");t.closest(".o2it").remove();o2Calc(box);return}
  if(a==="o2Add"){const box=t.closest(".oedit2"),L=box.querySelector(".o2list");L.insertAdjacentHTML("beforeend",o2Item({name:"",qty:1,price:0,det:"",inl:false},L.children.length));o2Calc(box);L.lastElementChild.querySelector("input").focus();return}
  if(a==="oeCancel"){oEdit=null;oEditAll=null;tOrders();return}
  if(a==="oeSave"){oeSave(id,t);return}
  if(a==="rcpt"){const o=orders&&orders.find(x=>x.id===id);if(!o)return;
    if(!window.Rcpt){toast("ما تحمّل ملف الوصل، حدّث الصفحة");return}
    const st=rcptSt();
    const bad=Rcpt.check(o,st);if(bad){toast(bad,6000);return}
    if(!Rcpt.open(o,st))toast("المتصفح منع النافذة، اسمح بالنوافذ المنبثقة");return}
  if(a==="rcptPdf"){const o=orders&&orders.find(x=>x.id===id);if(!o)return;
    if(!window.Rcpt||!Rcpt.pdf){toast("ما تحمّل ملف الوصل، حدّث الصفحة");return}
    const st=rcptSt(),bad=Rcpt.check(o,st);if(bad){toast(bad,6000);return}
    pdfBusy[id]=1;tOrders();
    Rcpt.pdf(o,st).then(b=>{pdfs[id]=b;toast("الـ PDF جاهز ✓ دوس إرسال",3500)}).catch(()=>toast("ما كدرت أسوي الـ PDF، تأكد من الإنترنت وحاول مرة ثانية",5000)).finally(()=>{delete pdfBusy[id];tOrders()});return}
  if(a==="pdfShare"){const o=orders&&orders.find(x=>x.id===id);if(!o||!pdfs[id])return;
    navigator.share({files:[pdfFile(o)],text:pdfMsg(o)}).catch(e=>{if(e&&e.name!=="AbortError")toast("ما انفتحت المشاركة، استخدم «تنزيل + فتح محادثة الزبون»",5000)});return}
  if(a==="pdfChat"){const o=orders&&orders.find(x=>x.id===id);if(!o||!pdfs[id])return;const num=waNum(o.phone);
    const u=URL.createObjectURL(pdfFile(o)),dl=document.createElement("a");dl.href=u;dl.download="وصل-"+o.id+".pdf";document.body.appendChild(dl);dl.click();dl.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);
    if(num.length<10){toast("انزل الـ PDF، بس رقم الزبون مو صحيح حتى أفتح المحادثة");return}
    window.open("https://wa.me/"+num+"?text="+encodeURIComponent(pdfMsg(o)+"\n\n(الوصل مرفق كملف PDF)"),"_blank","noopener");
    toast("انزل الوصل. اسحب الملف لمحادثة الزبون أو أرفقه من 📎",6000);return}
  if(a==="czFile"){czDownload(t.dataset.code,t);return}
  if(a==="plFile"){plDownload(t.dataset.code,t);return}
  if(a==="orFile"){orDownload(t.dataset.code,t);return}
  if(a==="czPaste"){const v=$("#czCode").value.trim();if(!v){toast("الصق سطر اللوحة من الطلب أولاً");return}czDownload(v,t);return}
  if(a==="picMain"){const [x]=pics.splice(i,1);pics.unshift(x);renderPics();return}
  if(a==="picL"){if(i<pics.length-1)[pics[i],pics[i+1]]=[pics[i+1],pics[i]];renderPics();return}
  if(a==="picR"){if(i>0)[pics[i],pics[i-1]]=[pics[i-1],pics[i]];renderPics();return}
  if(a==="picDel"){if(pics.length>1){pics.splice(i,1);renderPics()}return}
  if(a==="newProd"){editId="new";renderAdmin();return}
  if(a==="edit"){editId=id;renderAdmin();return}
  if(a==="cancelEdit"){editId=null;renderAdmin();return}
  if(a==="applyProd"){applyProd();return}
  if(a==="up"&&i>0)[P[i-1],P[i]]=[P[i],P[i-1]];
  else if(a==="down"&&i<P.length-1)[P[i+1],P[i]]=[P[i],P[i+1]];
  else if(a==="toggleHide"){const p=byId(id);p.hidden=!p.hidden}
  else if(a==="del"){if(t.dataset.sure!=="1"){t.dataset.sure="1";t.textContent="متأكد؟";return}D.products=P.filter(p=>p.id!==id)}
  else if(a==="addCat"){const v=$("#newCat").value.trim();if(!v||D.cats.includes(v))return;D.cats.push(v)}
  else if(a==="delCat"){const c=D.cats[i];if(P.some(p=>p.cat===c)){toast("بالقسم منتجات، انقلها أولاً");return}D.cats.splice(i,1)}
  else if(a==="addCol"){const n=$("#newColN").value.trim();if(!n)return;D.colors[n]=$("#newColH").value}
  else if(a==="delCol"){const n=t.dataset.n;delete D.colors[n];P.forEach(p=>p.colors=(p.colors||[]).filter(c=>c!==n))}
  else if(a==="applyAllFee"){const v=+$("#allFee").value;if(!(v>=0)||$("#allFee").value==="")return;Object.keys(D.fees).forEach(g=>{if(g!=="بغداد")D.fees[g]=v})}
  else if(a==="addFaq")D.faq.push({q:"سؤال جديد",a:""});
  else if(a==="delFaq")D.faq.splice(i,1);
  else if(a==="copyBk"){copy($("#bk").value);return}
  else if(a==="restoreBk"){try{const n=JSON.parse($("#bk").value);if(!n.products||!n.settings||!n.fees)throw 0;D=n;toast("تم الاسترجاع، اضغط «حفظ ونشر»")}catch(x){const e=$("#bkErr");e.textContent="النص مو نسخة صحيحة من بيانات المتجر";e.hidden=false;return}}
  else return;
  markDirty();renderAdmin();
}
const srcName=k=>k&&k[0]==="#"?"🔗 رابط: "+k.slice(1):k;
function vFunnel(r){const f=r.funnel;if(!f)return "";
  const st=[["دخلوا المتجر",f.visit],["شافوا منتج",f.view],["أضافوا للسلة",f.add],["بدوا بإتمام الطلب",f.checkout],["أكملوا الطلب",f.order]],m=Math.max(1,f.visit);
  let worst=-1,wd=0;for(let i=1;i<st.length;i++){const a=st[i-1][1],d=a?1-st[i][1]/a:0;if(a>=3&&d>wd){wd=d;worst=i}}
  const tips=["","أغلب الزوار ما يفتحون منتج. جرّب صور واجهة أوضح أو منتجات مميزة بالأعلى.","يشوفون المنتجات بس ما يضيفوها للسلة. راجع الأسعار والصور والوصف.","يضيفون للسلة بس ما يبدون الطلب. ممكن رسوم التوصيل عالية.","يبدون الطلب وما يكمّلوه. ممكن الفورم طويل أو يترددون قبل التأكيد."];
  return `<div class="ed"><h3 style="font-size:17px">🧭 رحلة الزبون (من يدخل لحد ما يطلب)</h3><div class="vlist">${st.map(([n,v],i)=>`<div class="vrow"><span>${i+1}. ${n}</span><b>${nf(v)} <small>· ${Math.round(v/m*100)}%</small></b><em><i style="width:${v/m*100}%"></i></em></div>`).join("")}</div>
  ${worst>0&&wd>=.5?`<p style="margin:0;background:var(--soft);border-radius:12px;padding:10px 12px">⚠️ أكبر خسارة بين «${st[worst-1][0]}» و«${st[worst][0]}» (${Math.round(wd*100)}% ما كمّلوا). ${tips[worst]}</p>`:""}
  <p class="note" style="margin:0">${nf(f.orders)} طلب متجر و${nf(f.custom)} طلب تصميم خاص من الموقع بهاي الفترة.</p></div>`}
function vLinkMaker(){return `<details style="border:1px solid var(--line);border-radius:14px;padding:10px 14px"><summary style="cursor:pointer;font-weight:600">🔗 سوّي رابط خاص لكل منشور أو ستوري</summary>
  <p class="note" style="margin:8px 0">اكتب اسم قصير للمنشور (حروف إنكليزية أو أرقام)، وحط الرابط بالستوري أو البايو. بعدين يطلع هنا كم زائر وكم طلب جابلك.</p>
  <div class="inl"><input id="lkName" dir="ltr" placeholder="reel-clock" maxlength="40"><button class="btn g" data-a="lkCopy" type="button">نسخ الرابط</button></div><p id="lkOut" dir="ltr" style="margin:8px 0 0;font-size:14px;word-break:break-all;color:var(--sea)"></p></details>`}
const WD=["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"];
const hr12=h=>h===0?"12 بالليل":h<12?h+" الصبح":h===12?"12 الظهر":(h-12)+(h<17?" العصر":" بالليل");
const pgName=id=>id==="home"?"الصفحة الرئيسية":(D&&byId(id)?byId(id).name:id);
const nf=n=>(+n||0).toLocaleString("en");
async function loadVisits(force){if(vData[vDays]&&!force)return tVisits();vErr="";const d=vDays;
  try{const r=await api({action:"stats",token,days:d});if(r.ok)vData[d]=r;else vErr=r.error==="unknown"?"setup":r.error==="auth"?"المفتاح ما عنده صلاحية":"ما كدرت أجيب الإحصائيات"}catch(e){vErr="ما كدرت أوصل للخادم، تأكد من الإنترنت"}
  if(tab==="visits"&&document.body.classList.contains("admin"))tVisits()}
function vBars(arr,lbl,tip,every,peak){const m=Math.max(1,...arr);return `<div class="vbars">${arr.map((v,i)=>`<button data-vtip="${esc(tip(i,v))}" aria-label="${esc(tip(i,v))}"${peak&&v===m&&v>0?' class="pk"':""}><i style="height:${v?Math.max(2,v/m*100):0}%"></i></button>`).join("")}</div><div class="vlbl">${arr.map((v,i)=>`<span>${i%every===0?esc(lbl(i)):""}</span>`).join("")}</div><p class="vcap">اضغط على أي عمود حتى تشوف رقمه</p>`}
function vList(rows,total){const m=Math.max(1,...rows.map(r=>r[1]));return rows.length?`<div class="vlist">${rows.map(([n,v,u])=>`<div class="vrow"><span>${esc(n)}</span><b>${nf(v)} <small>${typeof u==="string"?u:u!=null?"· "+nf(u)+" زائر":total?"· "+Math.round(v/total*100)+"%":""}</small></b><em><i style="width:${v/m*100}%"></i></em></div>`).join("")}</div>`:`<p class="note">ماكو بيانات بعد</p>`}
function tVisits(){
  const b=$("#tabBody");if(!b)return;const r=vData[vDays];
  const chips=`<div class="inl" style="margin-bottom:14px">${[[1,"اليوم"],[7,"7 أيام"],[30,"30 يوم"],[90,"3 أشهر"]].map(([d,l])=>`<button class="chip" data-vdays="${d}" aria-pressed="${d===vDays}">${l}</button>`).join("")}<button class="btn g" data-a="reloadVisits" style="height:42px">تحديث</button></div>`;
  if(vErr==="setup"){b.innerHTML=chips+`<div class="ed"><h2 style="font-size:22px">عدّاد الزوار يحتاج تفعيل</h2><p style="margin:0">لازم تحدّث سكربت الطلبات (Google Apps Script) مرة وحدة حتى يبدي يحسب الزوار. الخطوات موجودة بالمحادثة ويه Claude.</p></div>`;return}
  if(vErr){b.innerHTML=chips+`<p class="err">${esc(vErr)}</p>`;return}
  if(!r){b.innerHTML=chips+`<p class="note">جاري تحميل الإحصائيات…</p>`;loadVisits();return}
  const ph=r.hours.indexOf(Math.max(...r.hours)),pw=r.weekdays.indexOf(Math.max(...r.weekdays));
  const days=r.days,ev=days.length>14?Math.ceil(days.length/7):1;
  b.innerHTML=chips+`<div class="vkpi"><div><b>${nf(r.visitors)}</b><span>زائر</span></div><div><b>${nf(r.views)}</b><span>مشاهدة صفحة</span></div><div><b>${nf(r.today)}</b><span>زائر اليوم</span></div><div><b>${nf(r.online)}</b><span>متواجد هسه (آخر 30 دقيقة)</span></div></div>
  ${r.views?`<p style="margin:14px 0">🔥 أكثر وقت يدخلون بيه: <b>${hr12(ph)}</b>${vDays>1?` · أكثر يوم: <b>${WD[pw]}</b>`:""}</p>`:`<p class="note" style="margin:14px 0">ماكو زيارات بهاي الفترة بعد. زياراتك انت ما تنحسب.</p>`}
  ${vDays>1?`<div class="ed vchart"><h3>الزوار كل يوم</h3>${vBars(days.map(d=>d.u),i=>days[i].d.slice(5).replace("-","/"),(i,v)=>days[i].d+" — "+nf(v)+" زائر، "+nf(days[i].v)+" مشاهدة",ev)}</div>`:""}
  <div class="ed vchart"><h3>الزيارات حسب الساعة <small class="note">(توقيت بغداد)</small></h3>${vBars(r.hours,i=>String(i),(i,v)=>"الساعة "+hr12(i)+" — "+nf(v)+" مشاهدة",3,1)}</div>
  ${vDays>1?`<div class="ed vchart"><h3>الزيارات حسب أيام الأسبوع</h3>${vBars([6,0,1,2,3,4,5].map(i=>r.weekdays[i]),i=>WD[[6,0,1,2,3,4,5][i]].replace("ال",""),(i,v)=>WD[[6,0,1,2,3,4,5][i]]+" — "+nf(v)+" مشاهدة",1,1)}</div>`:""}
  ${vFunnel(r)}
  <div class="ed"><h3 style="font-size:17px">أكثر المنتجات زيارة</h3>${vList(r.pages.map(p=>[pgName(p.p),p.v,`· ${nf(p.u)} زائر${p.p!=="home"?` · <span style="color:var(--sea)">${nf(p.a||0)} أضاف للسلة</span>`:""}`]))}
   <p class="note" style="margin:0">منتج عليه زيارات هواية بس قليل ينضاف للسلة؟ غالباً يحتاج سعر أو صور أحسن.</p></div>
  ${r.abandoned?`<div class="ed"><h3 style="font-size:17px">🛒 سلات متروكة: ${nf(r.abandoned.n)}</h3><p class="note" style="margin:0">زوار أضافوا منتجات للسلة وما كمّلوا الطلب. هاي المنتجات اللي بقت بسلاتهم:</p>${vList(r.abandoned.items.map(x=>[pgName(x.k),x.v," زائر"]))}</div>`:""}
  <div class="ed"><h3 style="font-size:17px">منين جاي الزوار</h3>${vList(r.refs.map(x=>[srcName(x.k),x.v,`· ${Math.round(x.v/Math.max(1,r.visitors)*100)}%${x.o!=null?` · <span style="color:var(--sea)">${nf(x.o)} طلب</span>`:""}`]))}
   <p class="note" style="margin:0">النسبة من عدد الزوار، والطلبات اللي أكملوها زوار جاوا من هذا المصدر.</p>${vLinkMaker()}</div>
  ${r.noResults?`<div class="ed"><h3 style="font-size:17px">🔍 بحثوا عن شي وما لكوه</h3>${r.noResults.length?vList(r.noResults.map(x=>[x.k,x.v," مرة"])):`<p class="note" style="margin:0">ماكو بحث بدون نتيجة بهاي الفترة.</p>`}<p class="note" style="margin:0">هاي كلمات كتبوها الزوار بالبحث وما طلع إلهم منتج. فكرة لمنتجات جديدة.</p></div>`:""}
  ${r.orderGov?`<div class="ed"><h3 style="font-size:17px">📦 الطلبات حسب المحافظة</h3>${vList(r.orderGov.map(x=>[x.k,x.v,`· ${nf(x.t)} د.ع`]))}<p class="note" style="margin:0">من جدول الطلبات، بدون الطلبات الملغية.</p></div>
  <div class="ed vchart"><h3>ساعات الطلب <small class="note">(متى يطلبون، توقيت بغداد)</small></h3>${vBars(r.orderHours,i=>String(i),(i,v)=>"الساعة "+hr12(i)+" — "+nf(v)+" طلب",3,1)}</div>`:""}
  ${r.cune?`<div class="ed"><h3 style="font-size:17px">𒀭 مصمم الاسم بالمسماري</h3><div class="vkpi" style="grid-template-columns:repeat(3,minmax(0,1fr))"><div><b>${nf(r.cune.open)}</b><span>فتحوا المصمم</span></div><div><b>${nf(r.cune.add)}</b><span>أضافوا لوحة للسلة</span></div><div><b>${r.cune.open?Math.round(r.cune.add/r.cune.open*100):0}%</b><span>نسبة الإضافة</span></div></div>${r.cune.picks.length?`<b style="font-size:14px">أكثر الاختيارات</b>${vList(r.cune.picks.map(x=>[x.k,x.v," مرة"]))}`:""}</div>`:""}
  ${r.lang?`<div class="ed"><h3 style="font-size:17px">🌐 اللغة</h3>${vList([["عربي",Math.max(0,r.visitors-r.lang.en)],["English",r.lang.en]],r.visitors)}<p class="note" style="margin:0">${nf(r.lang.switched)} زائر بدّل للإنكليزي بنفسه من زر EN.</p></div>`:""}
  <div class="ed"><h3 style="font-size:17px">الأجهزة</h3>${vList(r.devs.map(x=>[x.k,x.v]),r.visitors)}</div>`;
}
document.addEventListener("click",e=>{const t=e.target;
  const bar=t.closest&&t.closest("[data-vtip]");if(bar){const c=bar.closest(".vchart");c.querySelectorAll("[aria-pressed]").forEach(x=>x.removeAttribute("aria-pressed"));bar.setAttribute("aria-pressed","true");c.querySelector(".vcap").textContent=bar.dataset.vtip;return}
  const ch=t.closest&&t.closest("[data-vdays]");if(ch){vDays=+ch.dataset.vdays;vErr="";tVisits();return}
  if(t.closest&&t.closest('[data-a="reloadVisits"]')){e.stopPropagation();vData[vDays]=null;vErr="";tVisits();loadVisits(true)}},true);
(()=>{if(document.getElementById("o2css"))return;const st=document.createElement("style");st.id="o2css";
st.textContent=`.oedit2 .osec{padding:12px}.o2list{display:grid;gap:10px}.o2it{border:1px dashed var(--line);border-radius:14px;padding:10px;display:grid;gap:8px;background:var(--soft,rgba(0,0,0,.02))}.o2h{display:flex;justify-content:space-between;align-items:center}.oedit2 select[data-o2add]{flex:1;min-width:0;height:44px}.oedit2 input[disabled]{opacity:.8;font-weight:600}`;document.head.appendChild(st)})();
/* ===== Accounts (الحسابات): sales, delivery, discounts and key numbers — computed from the orders sheet =====
   courier rates are kept on this device only (data.json is public). */
const ACK="sb3d-acc";let acc={};try{acc=JSON.parse(localStorage.getItem(ACK)||"{}")}catch(x){}
const accSave=()=>{try{localStorage.setItem(ACK,JSON.stringify(acc))}catch(x){}};
let mPer="month",mBasis="sold",mSet=false,mExp=false;
/* expenses: fixed cost per order (electricity + packaging) and filament by weight. The weight of each order is kept in its private note
   (in the orders sheet) as a line "⚖️ فلامنت: 120 غ", so it shows on every device. */
const WRE=/\n?⚖️ ?فلامنت: *(\d+) *غ */;
const gramsOf=o=>{const m=String(o.internal||"").match(WRE);return m?+m[1]:0};
const hasG=o=>WRE.test(String(o.internal||""));
const noteOf=o=>String(o.internal||"").replace(WRE,"").trim();
const withG=(note,g)=>(String(note||"").replace(WRE,"").trim()+(g>0?"\n⚖️ فلامنت: "+Math.round(g)+" غ":"")).trim();
const fixC=()=>acc.fix!=null&&acc.fix!==""?+acc.fix:1000,gC=()=>acc.gp!=null&&acc.gp!==""?+acc.gp:25;
function wBox(o){const id=esc(o.id),g=gramsOf(o);
  return `<section class="osec"><h3>⚖️ وزن الفلامنت</h3><div class="inl"><input type="number" min="0" step="1" inputmode="numeric" data-w="${id}" value="${g||""}" placeholder="بالغرام" style="max-width:140px"><button class="btn g" data-mw="${id}">حفظ الوزن</button></div>
   <small class="note">${g?`كلفة الفلامنت ${money(g*gC())} + تغليف وكهرباء ${money(fixC())}`:"اكتب وزن الطلب كله من السلايسر حتى ينحسب بالحسابات"}</small></section>`}
function wSave(id,btn){const o=orders&&orders.find(x=>x.id===id),inp=document.querySelector(`[data-w="${CSS.escape(id)}"]`);if(!o||!inp)return;
  const g=Math.max(0,Math.round(+inp.value||0)),v=withG(noteOf(o),g),old=o.internal;btn.disabled=true;
  api({action:"update",token,id,internal:v}).then(r=>{btn.disabled=false;if(r.ok){o.internal=v;toast(g?"انحفظ الوزن: "+g+" غ ✓":"انمسح الوزن");if(tab==="money")tMoney();else if(tab==="orders")tOrders()}else{o.internal=old;toast("ما انحفظ، حاول مرة ثانية",4000)}})
   .catch(()=>{btn.disabled=false;toast("ما انحفظ، تأكد من الإنترنت",4000)})}
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-mw]");if(b){e.stopPropagation();wSave(b.dataset.mw,b)}},true);
document.addEventListener("keydown",e=>{const i=e.target;if(e.key==="Enter"&&i.matches&&i.matches("[data-w]")){e.preventDefault();const b=document.querySelector(`[data-mw="${CSS.escape(i.dataset.w)}"]`);if(b)wSave(i.dataset.w,b)}});
const M_SOLD=["مؤكد","قيد الطباعة","تم الشحن","تم التسليم"];
/* order date → Date (sheet dates may come as ISO, "yyyy-mm-dd hh:mm" or "dd/mm/yyyy, hh:mm") */
function oDate(o){if(o._dt!==undefined)return o._dt;let s=String(o.date||"").trim().replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d)),d=null,m;
  if((m=s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[ T,]+(\d{1,2}):(\d{2}))?/)))d=new Date(+m[1],m[2]-1,+m[3],+(m[4]||12),+(m[5]||0));
  else if((m=s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})(?:[ ,]+(\d{1,2}):(\d{2})\s*(AM|PM|ص|م)?)?/i))){let h=+(m[4]||12);if(/PM|م/i.test(m[6]||"")&&h<12)h+=12;if(/AM|ص/i.test(m[6]||"")&&h===12)h=0;d=new Date(+m[3]<100?2000+ +m[3]:+m[3],m[2]-1,+m[1],h,+(m[5]||0))}
  else if(s&&!isNaN(Date.parse(s)))d=new Date(s);
  if(d&&isNaN(d))d=null;return o._dt=d}
function mRange(){const n=new Date(),y=n.getFullYear(),mo=n.getMonth(),day=new Date(y,mo,n.getDate());
  return ({today:[day,null,"اليوم"],week:[new Date(day-6*864e5),null,"آخر 7 أيام"],month:[new Date(y,mo,1),null,"هذا الشهر"],last:[new Date(y,mo-1,1),new Date(y,mo,1),"الشهر الماضي"],d90:[new Date(day-89*864e5),null,"آخر 3 أشهر"],year:[new Date(y,0,1),null,"هذه السنة"],all:[null,null,"من البداية"]})[mPer]}
function mPrev(){const [a,b]=mRange();if(!a||mPer==="all")return null;const end=a,len=(b||new Date())-a;
  if(mPer==="month"||mPer==="last"){const s=new Date(a.getFullYear(),a.getMonth()-1,1);return [s,mPer==="month"?new Date(s.getFullYear(),s.getMonth(),new Date().getDate()+1):end]}
  return [new Date(a-len),end]}
const inR=(o,a,b)=>{const d=oDate(o);if(!a&&!b)return true;return !!d&&(!a||d>=a)&&(!b||d<b)};
const isBg=g=>/بغداد/.test(g||"");
/* what the courier takes for this order: owner's own rates if set, otherwise the delivery fee (or the normal fee when delivery was free) */
function courier(o){const cb=+acc.bg||0,cg=+acc.gov||0;if(cb||cg){const v=isBg(o.gov)?cb:cg;if(v)return v}
  const f=dig(o.fee);return f||(+D.fees[o.gov]||0)}
function mCalc(list){const r={g:0,noW:0,n:0,sub:0,fee:0,disc:0,tot:0,cour:0,items:0,custom:0,prods:{},govs:{},cust:{}};
  list.forEach(o=>{const p=o2Parse(o),sub=dig(o.sub)||Math.max(0,oTot(o)-p.fee+p.disc),tot=oTot(o);
    r.n++;r.sub+=sub;r.fee+=p.fee;r.disc+=p.disc;r.tot+=tot;r.cour+=courier(o);if(isCustom(o))r.custom++;if(hasG(o))r.g+=gramsOf(o);else r.noW++;
    p.items.forEach(it=>{const k=it.name.replace(/\s*\[[^\]]*\]\s*/g," ").trim()||"بدون اسم";const x=r.prods[k]||(r.prods[k]={q:0,v:0});x.q+=it.qty;x.v+=it.line;r.items+=it.qty});
    if(isCustom(o)&&!p.items.length){const x=r.prods["تصميم خاص"]||(r.prods["تصميم خاص"]={q:0,v:0});x.q+=+o.qty||1;x.v+=sub}
    const g=o.gov||"غير محدد",gx=r.govs[g]||(r.govs[g]={n:0,v:0});gx.n++;gx.v+=tot;
    const ph=waNum(o.phone)||o.name,c=r.cust[ph]||(r.cust[ph]={name:o.name,n:0,v:0});c.n++;c.v+=tot});
  r.net=r.tot-r.cour;r.fixE=r.n*fixC();r.filE=r.g*gC();r.exp=r.fixE+r.filE;r.profit=r.net-r.exp;r.goods=r.sub-r.disc;r.avg=r.n?Math.round(r.tot/r.n):0;return r}
function mDelta(now,prev){if(prev==null)return "";if(!prev)return now?`<small class="mup">جديد</small>`:"";const p=Math.round((now-prev)/prev*100);
  return p?`<small class="${p>0?"mup":"mdn"}">${p>0?"▲":"▼"} ${Math.abs(p)}%</small>`:`<small class="note">= نفس الفترة السابقة</small>`}
function tMoney(){const b=$("#tabBody");if(!b)return;
  if(!orders){b.innerHTML=`<div class="empty">${ordErr?esc(ordErr)+` <br><button class="btn g" data-m="reload" style="margin-top:10px">حاول مرة ثانية</button>`:"جاري تحميل الطلبات…"}</div>`;if(!ordErr)loadOrders().then(()=>{if(tab==="money")tMoney()});return}
  const [a,bb,lbl]=mRange(),pv=mPrev(),basis=mBasis==="done"?["تم التسليم"]:M_SOLD;
  const inP=orders.filter(o=>inR(o,a,bb)),sold=inP.filter(o=>basis.includes(o.status)),R=mCalc(sold);
  const P=pv?mCalc(orders.filter(o=>basis.includes(o.status)&&inR(o,pv[0],pv[1]))):null;
  const cnt=s=>inP.filter(o=>s.includes(o.status));
  const done=mCalc(cnt(["تم التسليم"])),road=mCalc(cnt(["مؤكد","قيد الطباعة","تم الشحن"])),fresh=cnt(["جديد"]),canc=cnt(["ملغي"]);
  const noDate=orders.filter(o=>!oDate(o)).length;
  /* returning customers: had an order before this one (any time) */
  const firstOf={};orders.filter(o=>M_SOLD.includes(o.status)).forEach(o=>{const k=waNum(o.phone)||o.name,d=oDate(o)||new Date(0);if(!firstOf[k]||d<firstOf[k])firstOf[k]=d});
  let ret=0,nw=0;Object.keys(R.cust).forEach(k=>{const f=firstOf[k];if(f&&a&&f<a)ret++;else if(sold.filter(o=>(waNum(o.phone)||o.name)===k).length>1)ret++;else nw++});
  /* chart: per day for short ranges, per month for long */
  const ds=sold.map(oDate).filter(Boolean),start=a||(ds.length?new Date(Math.min(...ds)):new Date()),end=bb?new Date(bb-1):new Date();
  const byMonth=(end-start)/864e5>45,bins=[];
  if(byMonth){for(let d=new Date(start.getFullYear(),start.getMonth(),1);d<=end;d=new Date(d.getFullYear(),d.getMonth()+1,1))bins.push({k:d.getFullYear()+"-"+(d.getMonth()+1),l:(d.getMonth()+1)+"/"+String(d.getFullYear()).slice(2),v:0,n:0})}
  else{for(let d=new Date(start.getFullYear(),start.getMonth(),start.getDate());d<=end;d=new Date(d.getFullYear(),d.getMonth(),d.getDate()+1))bins.push({k:d.toDateString(),l:d.getDate()+"/"+(d.getMonth()+1),v:0,n:0})}
  sold.forEach(o=>{const d=oDate(o);if(!d)return;const k=byMonth?d.getFullYear()+"-"+(d.getMonth()+1):new Date(d.getFullYear(),d.getMonth(),d.getDate()).toDateString(),x=bins.find(z=>z.k===k);if(x){x.v+=oTot(o);x.n++}});
  const wd=[0,0,0,0,0,0,0];sold.forEach(o=>{const d=oDate(o);if(d)wd[d.getDay()]+=oTot(o)});
  const prods=Object.entries(R.prods).sort((x,y)=>y[1].v-x[1].v||y[1].q-x[1].q),govs=Object.entries(R.govs).sort((x,y)=>y[1].v-x[1].v),cust=Object.values(R.cust).sort((x,y)=>y.v-x.v).slice(0,10);
  const allN=inP.length,cRate=allN?Math.round(canc.length/allN*100):0,delProfit=R.fee-R.cour;
  const chips=`<div class="inl" style="margin-bottom:10px">${[["today","اليوم"],["week","7 أيام"],["month","هذا الشهر"],["last","الشهر الماضي"],["d90","3 أشهر"],["year","السنة"],["all","الكل"]].map(([k,l])=>`<button class="chip" data-mper="${k}" aria-pressed="${k===mPer}">${l}</button>`).join("")}<button class="btn g" data-m="reload" style="height:42px" aria-label="تحديث">↻</button></div>
   <div class="inl" style="margin-bottom:14px"><span class="note">تنحسب:</span><button class="chip" data-mbasis="sold" aria-pressed="${mBasis==="sold"}">كل الطلبات المؤكدة</button><button class="chip" data-mbasis="done" aria-pressed="${mBasis==="done"}">الواصلة للزبون بس</button></div>`;
  const kpi=(v,l,d)=>`<div><b>${v}</b><span>${l}</span>${d||""}</div>`;
  b.innerHTML=chips+`
  <div class="ed mhero"><span class="note">${esc(lbl)} · ${nf(R.n)} طلب ${mBasis==="done"?"واصل":"مؤكد"}</span>
   <div class="mbig">${money(R.tot)}</div><span>مجموع اللي دفعوه الزبائن ${mDelta(R.tot,P&&P.tot)}</span>
   <div class="mflow">
    <div><span>💰 مبيعات المنتجات</span><b>${money(R.sub)}</b></div>
    ${R.disc?`<div><span>🏷️ خصومات</span><b class="mdn">− ${money(R.disc)}</b></div>`:""}
    <div><span>🚚 توصيل استلمته من الزبائن</span><b>+ ${money(R.fee)}</b></div>
    <div><span>🛵 دفعته للمندوب</span><b class="mdn">− ${money(R.cour)}</b></div>
    <div class="msub"><span>💵 الصافي بعد التوصيل</span><b>${money(R.net)}</b></div>
    <div><span>📦 تغليف وكهرباء <small class="note">(${nf(R.n)} × ${money(fixC())})</small></span><b class="mdn">− ${money(R.fixE)}</b></div>
    <div><span>🧵 فلامنت <small class="note">(${nf(R.g)} غ × ${nf(gC())})</small></span><b class="mdn">− ${money(R.filE)}</b></div>
    <div class="mnet mpro"><span>✅ الربح الحقيقي</span><b class="${R.profit<0?"mdn":""}">${money(R.profit)}</b></div>
   </div>
   ${R.noW?`<p class="mwarn">⚠️ ${nf(R.noW)} طلب بدون وزن فلامنت، فالربح الحقيقي أقل من هذا. <button class="lnk" data-m="toW">اكتب الأوزان</button></p>`:R.n?`<p class="note" style="margin:8px 0 0">هامش الربح ${R.tot?Math.round(R.profit/R.tot*100):0}% من اللي دفعوه الزبائن · متوسط ربح الطلب ${money(Math.round(R.profit/R.n))}</p>`:""}
   ${delProfit<0?`<p class="note" style="margin:8px 0 0">التوصيل كلّفك ${money(-delProfit)} من جيبك (طلبات بتوصيل مجاني أو أجرة أقل من المندوب).</p>`:delProfit>0?`<p class="note" style="margin:8px 0 0">ربحت ${money(delProfit)} من فرق أجرة التوصيل.</p>`:""}</div>
  <div class="vkpi mk" style="margin-top:12px">
   ${kpi(nf(R.n),"عدد الطلبات",mDelta(R.n,P&&P.n))}
   ${kpi(money(R.avg),"متوسط الطلب",mDelta(R.avg,P&&P.avg))}
   ${kpi(money(R.profit),"الربح الحقيقي",mDelta(R.profit,P&&P.profit))}
   ${kpi(nf(R.items),"قطعة مبيوعة",`<small class="note">${nf(Object.keys(R.cust).length)} زبون</small>`)}${kpi(nf(R.g)+" غ","فلامنت مستهلك",R.n&&R.n>R.noW?`<small class="note">معدل ${nf(Math.round(R.g/(R.n-R.noW)))} غ للطلب</small>`:"")}${kpi(nf(Object.keys(R.cust).length),"زبون",`<small class="note">${nf(nw)} جديد · ${nf(ret)} راجع</small>`)}
  </div>
  <div class="vkpi mk" style="margin-top:10px">
   ${kpi(money(done.tot),"وصلت واستلمت فلوسها",`<small class="note">${nf(done.n)} طلب</small>`)}
   ${kpi(money(road.tot),"فلوس بعدها بالطريق",`<small class="note">${nf(road.n)} طلب (مؤكد/طباعة/شحن)</small>`)}
   ${kpi(nf(fresh.length),"طلب جديد ما متأكد",fresh.length?`<small class="note">${money(fresh.reduce((s,o)=>s+oTot(o),0))}</small>`:"")}
   ${kpi(cRate+"%","نسبة الإلغاء",`<small class="note">${nf(canc.length)} ملغي من ${nf(allN)}</small>`)}
  </div>
  ${bins.length>1?`<div class="ed vchart" style="margin-top:12px"><h3>المبيعات ${byMonth?"كل شهر":"كل يوم"}</h3>${vBars(bins.map(x=>x.v),i=>bins[i].l,(i,v)=>bins[i].l+" — "+money(v)+" · "+nf(bins[i].n)+" طلب",Math.max(1,Math.ceil(bins.length/8)),1)}</div>`:""}
  <div class="ed"><h3 style="font-size:17px">🏆 أكثر المنتجات بيعاً</h3>${vList(prods.slice(0,10).map(([k,x])=>[k,x.v,`د.ع · ${nf(x.q)} قطعة`]))}
   ${prods.length>10?`<details><summary class="note" style="cursor:pointer">كل المنتجات (${nf(prods.length)})</summary>${vList(prods.slice(10).map(([k,x])=>[k,x.v,`د.ع · ${nf(x.q)} قطعة`]))}</details>`:""}
   <p class="note" style="margin:0">الأرقام بالدينار قبل الخصم والتوصيل.${R.custom?` منها ${nf(R.custom)} طلب تصميم خاص.`:""}</p></div>
  <div class="ed"><h3 style="font-size:17px">📍 المبيعات حسب المحافظة</h3>${vList(govs.map(([k,x])=>[k,x.v,`د.ع · ${nf(x.n)} طلب`]))}</div>
  ${sold.some(oDate)&&mPer!=="today"?`<div class="ed vchart"><h3>أي يوم تبيع بيه أكثر</h3>${vBars([6,0,1,2,3,4,5].map(i=>wd[i]),i=>WD[[6,0,1,2,3,4,5][i]].replace("ال",""),(i,v)=>WD[[6,0,1,2,3,4,5][i]]+" — "+money(v),1,1)}</div>`:""}
  <div class="ed"><h3 style="font-size:17px">⭐ أحسن الزبائن</h3>${cust.length?`<div class="vlist">${cust.map(c=>`<div class="vrow"><span>${esc(c.name||"بدون اسم")}</span><b>${money(c.v)} <small>· ${nf(c.n)} طلب</small></b></div>`).join("")}</div>`:`<p class="note" style="margin:0">ماكو بيانات بعد</p>`}</div>
  <details class="ed" id="mW" ${mExp||R.noW?"open":""}><summary style="cursor:pointer;font-weight:600">⚖️ أوزان الفلامنت للطلبات ${R.noW?`<i class="mbad">${nf(R.noW)} ناقص</i>`:"✓"}</summary>
   <p class="note" style="margin:8px 0">اكتب وزن كل طلب بالغرام (من السلايسر) واضغط حفظ. الوزن ينحفظ ويه الطلب ويطلع بكل الأجهزة.</p>
   <div class="mwl">${sold.slice().sort((x,y)=>hasG(x)-hasG(y)).map(o=>`<div class="mwr${hasG(o)?"":" miss"}"><span><b>${esc(o.name||"بدون اسم")}</b><small class="note">${esc(String(o.items||"").split("\n")[0].replace(/^•\s*/,"").replace(/\s*=.*$/,""))}${String(o.items||"").split("\n").filter(l=>/^•/.test(l.trim())).length>1?" …":""} · ${esc(o.date||"")}</small></span><input type="number" min="0" step="1" inputmode="numeric" data-w="${esc(o.id)}" value="${gramsOf(o)||""}" placeholder="غرام"><button class="btn g" data-mw="${esc(o.id)}">حفظ</button></div>`).join("")||`<p class="note">ماكو طلبات بهاي الفترة.</p>`}</div></details>
  <details class="ed" ${mExp?"open":""}><summary style="cursor:pointer;font-weight:600">💸 أسعار المصاريف</summary>
   <div class="row3" style="margin-top:8px"><label>تغليف وكهرباء لكل طلب (د.ع)<input id="m_fix" type="number" min="0" step="250" value="${fixC()}"></label><label>سعر غرام الفلامنت (د.ع)<input id="m_gp" type="number" min="0" step="1" value="${gC()}"></label><div style="align-self:end"><button class="btn p" data-m="saveExp">حفظ</button></div></div>
   <p class="note" style="margin:0">تنحفظ بهذا الجهاز. الافتراضي 1,000 د.ع لكل طلب و 25 د.ع للغرام.</p></details>
  <details class="ed" ${mSet?"open":""}><summary style="cursor:pointer;font-weight:600">🛵 أجرة المندوب (شكد تدفع إنت)</summary>
   <p class="note" style="margin:8px 0">إذا ما كتبت شي، تنحسب أجرة المندوب نفس أجرة التوصيل اللي دفعها الزبون، وبالطلبات المجانية نفس سعر توصيل المحافظة. تنحفظ بهذا الجهاز بس.</p>
   <div class="row3"><label>بغداد<input id="m_bg" type="number" min="0" step="250" value="${+acc.bg||""}" placeholder="مثلاً 4000"></label><label>باقي المحافظات<input id="m_gov" type="number" min="0" step="250" value="${+acc.gov||""}" placeholder="مثلاً 5000"></label><div style="align-self:end"><button class="btn p" data-m="saveCour">حفظ</button></div></div></details>
  <div class="inl" style="margin-top:6px"><button class="btn g" data-m="csv">⬇ تنزيل كشف ${esc(lbl)} (Excel)</button></div>
  ${noDate?`<p class="note">${nf(noDate)} طلب بدون تاريخ واضح، تنحسب بس بـ «الكل».</p>`:""}`;
}
function mCsv(){const [a,bb,lbl]=mRange(),basis=mBasis==="done"?["تم التسليم"]:M_SOLD,list=orders.filter(o=>inR(o,a,bb)&&basis.includes(o.status));
  const q=v=>`"${String(v??"").replace(/"/g,'""')}"`,rows=[["رقم الطلب","التاريخ","الحالة","الزبون","الهاتف","المحافظة","المنتجات","مبلغ المنتجات","الخصم","التوصيل من الزبون","الإجمالي","أجرة المندوب","الصافي بعد التوصيل","وزن الفلامنت (غ)","كلفة الفلامنت","تغليف وكهرباء","الربح الحقيقي"]];
  list.forEach(o=>{const p=o2Parse(o),sub=dig(o.sub)||Math.max(0,oTot(o)-p.fee+p.disc);rows.push([o.id,o.date,o.status,o.name,o.phone,o.gov,String(o.items||"").replace(/\n/g," | "),sub,p.disc,p.fee,oTot(o),courier(o),oTot(o)-courier(o),hasG(o)?gramsOf(o):"",gramsOf(o)*gC(),fixC(),oTot(o)-courier(o)-gramsOf(o)*gC()-fixC()])});
  const R=mCalc(list);rows.push([]);rows.push(["المجموع","","","","","","",R.sub,R.disc,R.fee,R.tot,R.cour,R.net,R.g,R.filE,R.fixE,R.profit]);
  const blob=new Blob(["﻿"+rows.map(r=>r.map(q).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"}),u=URL.createObjectURL(blob),l=document.createElement("a");
  l.href=u;l.download="sindbad3d-حسابات-"+lbl.replace(/\s+/g,"-")+".csv";document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}
document.addEventListener("click",e=>{const t=e.target;if(!t.closest||tab!=="money")return;
  const p=t.closest("[data-mper]");if(p){mPer=p.dataset.mper;tMoney();return}
  const s=t.closest("[data-mbasis]");if(s){mBasis=s.dataset.mbasis;tMoney();return}
  const m=t.closest("[data-m]");if(!m)return;const k=m.dataset.m;
  if(k==="reload"){orders=null;ordErr="";tMoney()}
  if(k==="saveCour"){acc.bg=Math.max(0,+$("#m_bg").value||0);acc.gov=Math.max(0,+$("#m_gov").value||0);accSave();mSet=true;tMoney();toast("انحفظت أجرة المندوب ✓")}
  if(k==="saveExp"){acc.fix=Math.max(0,+$("#m_fix").value||0);acc.gp=Math.max(0,+$("#m_gp").value||0);accSave();mExp=true;tMoney();toast("انحفظت أسعار المصاريف ✓")}
  if(k==="toW"){const d=$("#mW");if(d){d.open=true;d.scrollIntoView({block:"start",behavior:"smooth"});setTimeout(()=>d.querySelector(".miss input")?.focus(),400)}}
  if(k==="csv")mCsv()},true);
(()=>{if(document.getElementById("mcss"))return;const st=document.createElement("style");st.id="mcss";
st.textContent=`.mhero{display:grid;gap:4px}.mbig{font:700 38px/1.15 "Readex Pro",sans-serif;color:var(--ink)}.mflow{display:grid;gap:6px;margin-top:12px;border-top:1px solid var(--line);padding-top:12px}.mflow div{display:flex;justify-content:space-between;gap:10px;font-size:15px}.mflow b{font-weight:700;white-space:nowrap}.mflow .mnet{border-top:1px dashed var(--line);padding-top:8px;font-size:17px}.mflow .mnet b{color:#16803c;font-size:20px}.mup{color:#16803c;font-weight:600}.mflow small{font-size:12px}.mflow .msub{border-top:1px dashed var(--line);padding-top:8px;font-weight:600}.mflow .mpro b{font-size:22px}.mwarn{margin:8px 0 0;padding:8px 12px;border-radius:12px;background:rgba(224,123,0,.12);font-size:14px}.lnk{border:0;background:none;color:var(--sea);font-weight:700;text-decoration:underline;padding:0;cursor:pointer;font:inherit}.mbad{font-style:normal;font-size:12px;background:#e07b00;color:#fff;border-radius:10px;padding:1px 8px;margin-inline-start:6px}.mwl{display:grid;gap:8px}.mwr{display:grid;grid-template-columns:minmax(0,1fr) 84px auto;gap:8px;align-items:center;padding:8px 10px;border:1px solid var(--line);border-radius:12px}.mwr.miss{border-color:#e07b00}.mwr span{display:grid;min-width:0}.mwr span small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mwr input{height:40px;padding:0 8px}.mwr .btn{min-height:40px;padding:0 12px}.mdn{color:#c0283b}.mk small{display:block;font-size:12px;margin-top:2px}.mk b{font-size:22px}@media(max-width:620px){.mbig{font-size:30px}.mk b{font-size:18px}}`;document.head.appendChild(st)})();
