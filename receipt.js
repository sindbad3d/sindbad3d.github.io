/* Sindbad3D — printable order receipt (A5 = half A4, or customer + store copies on one A4 sheet)
   Rcpt.check(order, store) -> error text or "" ; Rcpt.open(order, store) opens the print window. */
(function(){
const E=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const dig=v=>+String(v??"").replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/\D/g,"")||0;
const N=n=>(+n||0).toLocaleString("en-US");
// 9647701234567 -> 0770 123 4567
const localPhone=v=>{let d=String(v||"").replace(/\D/g,"");if(d.startsWith("00"))d=d.slice(2);if(d.startsWith("964"))d="0"+d.slice(3);else if(d.length===10&&d[0]==="7")d="0"+d;
  return d.length===11?d.slice(0,4)+" "+d.slice(4,7)+" "+d.slice(7):d};

/* ---- amount in Arabic words (invoice style) ---- */
const ONES=["","واحد","اثنان","ثلاثة","أربعة","خمسة","ستة","سبعة","ثمانية","تسعة"];
const TEENS=["عشرة","أحد عشر","اثنا عشر","ثلاثة عشر","أربعة عشر","خمسة عشر","ستة عشر","سبعة عشر","ثمانية عشر","تسعة عشر"];
const TENS=["","","عشرون","ثلاثون","أربعون","خمسون","ستون","سبعون","ثمانون","تسعون"];
const HUND=["","مائة","مئتان","ثلاثمائة","أربعمائة","خمسمائة","ستمائة","سبعمائة","ثمانمائة","تسعمائة"];
function w999(n){const h=Math.floor(n/100),r=n%100,p=[];if(h)p.push(HUND[h]);
  if(r){if(r<10)p.push(ONES[r]);else if(r<20)p.push(TEENS[r-10]);else{const o=r%10,t=Math.floor(r/10);p.push(o?ONES[o]+" و"+TENS[t]:TENS[t])}}
  return p.join(" و")}
function scale(n,one,two,few,many){if(!n)return"";if(n===1)return one;if(n===2)return two;if(n<=10)return w999(n)+" "+few;return w999(n)+" "+many}
function words(n){n=Math.round(+n||0);if(!n)return"صفر";const p=[];
  const m=Math.floor(n/1e6)%1000,t=Math.floor(n/1e3)%1000,u=n%1000,b=Math.floor(n/1e9);
  if(b)p.push(scale(b,"مليار","ملياران","مليارات","مليار"));
  if(m)p.push(scale(m,"مليون","مليونان","ملايين","مليون"));
  if(t)p.push(scale(t,"ألف","ألفان","آلاف","ألف"));
  if(u)p.push(w999(u));
  return p.join(" و")}

/* ---- order.items text -> rows {name, info, qty, line} ---- */
function parseItems(o){
  const rows=[];
  String(o.items||"").split("\n").map(s=>s.trim()).filter(l=>l&&!l.startsWith("📎")).forEach(l=>{
    const m=l.match(/^[•\-*·]\s*(.+?)\s*[×x]\s*(\d+)(.*)$/);
    if(m){let rest=m[3]||"",line=0;
      const pm=rest.match(/=\s*([\d,٬.٠-٩]+)\s*(?:د\.?\s*ع\.?|IQD)?\s*$/);
      if(pm){line=dig(pm[1]);rest=rest.slice(0,pm.index)}
      rest=rest.trim().replace(/^\((.*)\)$/s,"$1").trim();
      rows.push({name:m[1].trim(),info:rest,qty:+m[2]||1,line});
    }else if(rows.length){const r=rows[rows.length-1];r.info=(r.info?r.info+" · ":"")+l}
    else rows.push({name:l.replace(/^[•\-*·]\s*/,""),info:"",qty:1,line:0});
  });
  const sub=dig(o.sub);
  if(rows.length===1&&!rows[0].line&&sub)rows[0].line=sub;
  return rows;
}
function money(o){
  const rows=parseItems(o),sum=rows.reduce((a,r)=>a+r.line,0);
  const sub=dig(o.sub)||sum,feeRaw=String(o.fee??"").trim(),fee=dig(feeRaw);
  const total=dig(o.total)||sub+fee;
  const disc=Math.max(0,dig(o.discount)||(sub+fee-total));   // saved discount, or the gap between sub+fee and total
  const free=!fee&&(/مجان|free/i.test(feeRaw)||(!!o.gov&&feeRaw!==""));
  return {rows,sub,fee,free,disc,total:sub+fee-disc};
}
function check(o,st){
  if(!money(o).sub)return "هذا الطلب بعده ما متسعّر. سعّره أولاً من «تعديل التفاصيل والسعر» وبعدين اطبع الوصل";
  return "";
}

/* ---- Code 128 barcode (set B) for the order number: readable by any USB / handheld barcode scanner ---- */
const C128="212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112".split(" ");
function barcode(txt){
  txt=String(txt??"").replace(/[^\x20-\x7e]/g,"");if(!txt)return "";
  const v=[104];for(const ch of txt)v.push(ch.charCodeAt(0)-32);
  v.push(v.reduce((a,x,i)=>a+x*(i||1),0)%103,106);
  const Q=10;let x=Q,r="";
  for(const k of v){const w=C128[k];for(let j=0;j<w.length;j++){const n=+w[j];if(j%2===0)r+=`<rect x="${x}" y="0" width="${n}" height="1"/>`;x+=n}}
  const tot=x+Q,mm=0.3;
  return `<svg class="bcode" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${tot} 1" preserveAspectRatio="none" style="width:${(tot*mm).toFixed(1)}mm;height:9mm" shape-rendering="crispEdges" role="img" aria-label="${E(txt)}"><rect width="${tot}" height="1" fill="#fff"/><g fill="#000">${r}</g></svg>`;
}

/* ---- one receipt copy. kind: "one" (A5, goes with the parcel) | "cust" | "store" ---- */
function copyHTML(o,st,kind,discOverride){
  const M=money(o),disc=discOverride==null?M.disc:Math.max(0,Math.min(discOverride,M.sub)),total=M.sub+M.fee-disc;
  const paid=o.status==="تم التسليم",store=kind==="store";
  const pcs=M.rows.reduce((a,r)=>a+r.qty,0);
  const label=kind==="cust"?"نسخة الزبون <i>Customer copy</i>":store?"نسخة المتجر <i>Store copy</i>":"";
  return `<section class="rc${store?" st":""}">
  ${label?`<div class="copy">${label}</div>`:""}
  <header class="top">
    <div class="brand"><img src="${E(st.logo)}" alt="Sindbad3D"></div>
    <div class="ttl"><h1>وصل طلب</h1><div class="en">ORDER RECEIPT</div>
      <table class="meta"><tr><th>رقم الطلب <i>Order No</i></th><td dir="ltr"><b>${E(o.id)}</b></td></tr>
      ${o.id?`<tr><td colspan="2" class="bcw">${barcode(o.id)}</td></tr>`:""}
      <tr><th>التاريخ <i>Date</i></th><td dir="ltr">${E(o.date||new Date().toLocaleDateString("en-GB"))}</td></tr></table></div>
  </header>
  <div class="band"><span>للاستفسار راسلنا على الإنستغرام <b dir="ltr">@${E(st.insta||"sindbad3d")}</b></span><span dir="ltr">${E(st.site)}</span></div>
  <div class="two">
    <div class="box"><h2>الزبون والتوصيل <i>Ship to</i></h2>
      <p class="nm">${E(o.name||"—")}</p>
      <p class="ph" dir="ltr">${E(localPhone(o.phone)||o.phone||"")}</p>
      ${o.gov?`<p class="gov">${E(o.gov)}</p>`:""}${o.addr?`<p class="ad">${E(o.addr)}</p>`:""}</div>
    <div class="box"><h2>الدفع والحالة <i>Payment</i></h2>
      <p class="pay">${paid?"تم الدفع <i>Paid</i>":"الدفع عند الاستلام <i>Cash on delivery</i>"}</p>
      <p>حالة الطلب: <b>${E(o.status||"—")}</b></p>
      <p>عدد القطع: <b>${pcs}</b></p></div>
  </div>
  <table class="items"><thead><tr><th class="n">#</th><th>المنتج <i>Item</i></th><th class="q">الكمية <i>Qty</i></th><th class="m">السعر (د.ع)<i>Price</i></th><th class="m">المجموع (د.ع)<i>Amount</i></th></tr></thead>
  <tbody>${M.rows.map((r,i)=>`<tr><td class="n">${i+1}</td><td><b>${E(r.name)}</b>${r.info?`<div class="inf">${E(r.info)}</div>`:""}</td><td class="q">${r.qty}</td><td class="m">${r.line?N(Math.round(r.line/r.qty)):"—"}</td><td class="m">${r.line?N(r.line):"—"}</td></tr>`).join("")||`<tr><td colspan="5" class="muted">—</td></tr>`}</tbody></table>
  <div class="foot">
    <div class="note">${o.note?`<p><b>ملاحظة الزبون:</b> ${E(o.note)}</p>`:""}
      ${store&&o.internal?`<p class="int"><b>ملاحظة داخلية:</b> ${E(o.internal)}</p>`:""}
      ${store?`<div class="sign"><span>توقيع المستلم <i>Received by</i></span></div>`:""}</div>
    <div class="tw"><table class="tot"><tr><th>المجموع <i>Subtotal</i></th><td>${N(M.sub)}</td></tr>
      ${disc?`<tr class="dc"><th>الخصم <i>Discount</i></th><td><span dir="ltr">- ${N(disc)}</span></td></tr>`:""}
      <tr><th>التوصيل <i>Delivery</i></th><td>${M.fee?N(M.fee):M.free?"مجاني":"—"}</td></tr>
      <tr class="g"><th>${paid?"الإجمالي":"المبلغ المطلوب"} <i>${paid?"Total":"Amount due"}</i></th><td><span dir="ltr">${N(total)}</span> <bdi dir="rtl"><small>د.ع</small></bdi></td></tr></table>
      <div class="wd">فقط ${words(total)} دينار عراقي لا غير</div></div>
  </div>
  <footer class="bot">
    <div class="qrw"><div class="qr" data-qr="${E(st.qr)}"></div><span>امسح وتابعنا</span></div>
    <div class="thx"><b>شكراً لثقتك بسندباد ثري دي</b><span>Thank you for choosing Sindbad3D</span>
      <div class="ct">${st.insta?`<span dir="ltr">Instagram @${E(st.insta)}</span>`:""}<span dir="ltr">${E(st.site)}</span></div></div>
  </footer>
</section>`;
}

const CSS=`
@page{size:A5 portrait;margin:0}
*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
html,body{margin:0;background:#e9eef2;font-family:"IBM Plex Sans Arabic","Readex Pro",Tahoma,sans-serif;color:#1d2731}
i{font-style:normal;font-family:"Readex Pro",sans-serif;font-size:.78em;color:#7b8a96;font-weight:400}
.tools{position:sticky;top:0;z-index:5;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center;padding:10px;background:#14507d;color:#fff;font-size:14px}
.tools button{height:40px;padding:0 16px;border-radius:20px;border:0;font:600 14px "IBM Plex Sans Arabic",sans-serif;cursor:pointer;background:#fff;color:#14507d}
.tools button.p{background:#1bb3d2;color:#fff}.tools button[aria-pressed=true]{outline:3px solid #1bb3d2}
.tools label{display:flex;align-items:center;gap:6px}
.tools input{height:38px;width:110px;border-radius:19px;border:0;padding:0 12px;font:600 14px "Readex Pro",sans-serif;text-align:center}
.tools small{width:100%;text-align:center;opacity:.85}
.lg{background:#fff4d6;color:#7a5200;text-align:center;padding:8px;font-weight:600}
.sheet{display:flex;justify-content:center;margin:18px auto}
.rc{position:relative;width:148mm;height:210mm;overflow:hidden;padding:9mm 9mm 8mm;background:#fff;display:flex;flex-direction:column;gap:3.2mm;font-size:var(--fs,9.4pt);line-height:1.45;box-shadow:0 2px 14px rgba(0,0,0,.12)}
.copy{position:absolute;top:3mm;left:9mm;font:600 7.5pt "Readex Pro",sans-serif;color:#1f74b1}
.top{display:flex;justify-content:space-between;align-items:flex-start;gap:6mm}
.brand img{height:28mm;display:block}
.ttl h1{margin:0;font:700 19pt/1.1 "Readex Pro",sans-serif;color:#14507d;text-align:left}
.ttl .en{font:600 8pt "Readex Pro",sans-serif;letter-spacing:.32em;color:#1bb3d2;text-align:left;margin:1mm 0 2.5mm}
.meta{border-collapse:collapse;margin-inline-start:auto;font-size:8.6pt}
.meta th{text-align:right;font-weight:500;color:#5b6873;padding:.5mm 0 .5mm 4mm;white-space:nowrap}
.meta td{text-align:left;padding:.5mm 0;white-space:nowrap}
.meta b{font:700 11pt "Readex Pro",sans-serif;color:#14507d}
.meta .bcw{text-align:left;padding:.6mm 0 1mm}.bcode{display:inline-block;vertical-align:top}
.band{display:flex;justify-content:space-between;align-items:center;padding:1.6mm 4mm;border-radius:2mm;background:linear-gradient(90deg,#1bb3d2,#1f74b1 55%,#14507d);color:#fff;font-size:8.4pt;font-weight:500}
.band b{font-family:"Readex Pro",sans-serif;font-size:9.6pt}
.two{display:grid;grid-template-columns:1.25fr 1fr;gap:3mm}
.box{border:.3mm solid #dde6ee;border-radius:2.2mm;padding:2.4mm 3mm;background:#f6f9fb}
.box h2{margin:0 0 1.2mm;font:600 8.2pt "Readex Pro",sans-serif;color:#1f74b1}
.box p{margin:.4mm 0}
.nm{font-weight:600;font-size:11pt}
.ph{text-align:right;font:700 12.5pt "Readex Pro",sans-serif;letter-spacing:.02em}
.gov{display:inline-block;font-weight:700;font-size:11pt;color:#fff;background:#1f74b1;border-radius:1.6mm;padding:.2mm 2.6mm!important}
.ad{font-size:9pt}
.pay{font-weight:700}
.muted{color:#7b8a96}
.items{width:100%;border-collapse:collapse}
.items th{background:#14507d;color:#fff;font-weight:600;font-size:8pt;padding:1.6mm 2mm;text-align:right;line-height:1.25}
.items th i{color:#bfe6f2;display:block}
.items th:first-child{border-radius:0 1.6mm 1.6mm 0}.items th:last-child{border-radius:1.6mm 0 0 1.6mm}
.items td{padding:.5em 2mm;border-bottom:.3mm solid #e4ebf1;vertical-align:top}
.items tbody tr:nth-child(even) td{background:#f8fbfd}
.items .n{width:7mm;text-align:center;color:#7b8a96}.items .q{width:14mm;text-align:center;white-space:nowrap}
.items .m{width:22mm;text-align:left;font-family:"Readex Pro",sans-serif;white-space:nowrap}
.items th.m{text-align:left}
.inf{font-size:.8em;color:#5b6873;margin-top:.2em;word-break:break-word}
.cmp .brand img{height:20mm}.cmp .ttl h1{font-size:16pt}.cmp .box{padding:1.6mm 2.6mm}.cmp .items td{padding:.35em 2mm}.cmp .inf{display:inline;margin:0}.cmp .inf::before{content:" · "}.cmp{gap:2.4mm}
.foot{display:flex;gap:5mm;justify-content:space-between;align-items:flex-start}
.note{flex:1;font-size:8.4pt}.note p{margin:0 0 2mm}
.int{border-right:.8mm solid #1bb3d2;padding-right:2mm}
.sign{margin-top:8mm;border-top:.3mm dashed #9fb0c0;padding-top:1mm;width:45mm;font-size:7.8pt;color:#5b6873}
.tw{min-width:64mm}
.tot{border-collapse:collapse;width:100%}
.tot th{text-align:right;font-weight:500;padding:1mm 2mm;color:#3c4954}
.tot td{text-align:left;direction:rtl;padding:1mm 2mm;font-family:"Readex Pro",sans-serif;white-space:nowrap}
.tot tr.dc td,.tot tr.dc th{color:#c0283b}
.tot tr.g th,.tot tr.g td{background:#14507d;color:#fff;font-weight:700;font-size:11pt;padding:2.2mm 2.4mm}
.tot tr.g th{border-radius:0 1.8mm 1.8mm 0}.tot tr.g td{border-radius:1.8mm 0 0 1.8mm}.tot tr.g i{color:#bfe6f2}
.wd{font-size:7.8pt;color:#3c4954;margin-top:1.4mm;text-align:center;font-weight:500}
.bot{display:flex;align-items:center;gap:4mm;border-top:.5mm solid #1bb3d2;padding-top:3mm;margin-top:auto}
.qrw{display:flex;flex-direction:column;align-items:center;gap:.6mm;flex:none}
.qrw span{font-size:6.8pt;color:#5b6873;font-weight:600}
.qr{width:18mm;height:18mm}.qr svg{width:100%;height:100%;display:block}
.thx{display:flex;flex-direction:column;gap:.4mm}.thx b{color:#14507d;font-size:10pt}.thx>span{font-family:"Readex Pro",sans-serif;font-size:7.8pt;color:#7b8a96}
.ct{display:flex;flex-wrap:wrap;gap:1mm 4mm;font-family:"Readex Pro",sans-serif;font-size:7.8pt;color:#1f74b1;margin-top:.6mm}
.sheet.a4 .rc+.rc{border-right:.3mm dashed #9fb0c0}
/* ink-saving: outlines instead of filled areas */
body.eco .band{background:none;color:#14507d;border:.35mm solid #14507d}
body.eco .box{background:none}
body.eco .gov{background:none;color:#14507d;border:.35mm solid #14507d}
body.eco .items th{background:none;color:#14507d;border-top:.5mm solid #14507d;border-bottom:.5mm solid #14507d;border-radius:0!important}
body.eco .items th i{color:#7b8a96}
body.eco .items tbody tr:nth-child(even) td{background:none}
body.eco .tot tr.g th,body.eco .tot tr.g td{background:none;color:#14507d;border-top:.6mm solid #14507d;border-bottom:.6mm solid #14507d;border-radius:0}
body.eco .tot tr.g i{color:#7b8a96}
@media print{
  html,body{background:#fff}.tools,.lg{display:none!important}.sheet{margin:0}.rc{box-shadow:none}
  body.a4 .sheet{width:297mm}
}`;

function page(o,st){
  const M=money(o);
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>وصل ${E(o.id)} - سندباد ثري دي</title>
<link crossorigin="anonymous" href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@400;600;700&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>${CSS}</style><style id="sz"></style></head><body>
<div class="tools"><button class="p" id="pr">🖨 طباعة</button><button id="mA5" aria-pressed="true">ورقة A5 (نص A4)</button><button id="mA4" aria-pressed="false">نسختين على A4</button><button id="eco" aria-pressed="false">توفير الحبر</button>
<label>خصم (د.ع)<input id="dc" type="number" min="0" step="250" inputmode="numeric" value="${M.disc||""}" placeholder="0"></label><button id="d10">10%</button><button id="cl">إغلاق</button>
<small>A5: اختار حجم الورق A5 بإعدادات الطباعة · نسختين: ورقة A4 بالعرض، وقصها من النص (نسخة للزبون + نسخة إلك بيها التوقيع)</small></div>
<div class="lg" id="lg" hidden>الطلب طويل، فراح ينطبع على أكثر من صفحة. الأفضل تختار ورقة A5.</div>
<div class="sheet" id="sh"></div>
<script>
const R=${JSON.stringify({o,st})},SUB=${M.sub};
let m="a5";
const build=${copyHTML.toString()};
${[E,N,dig,localPhone,w999,scale,words,parseItems,money,barcode].map(f=>f.toString().startsWith("function")?f.toString():"").join("\n")}
const E=${E.toString()},N=${N.toString()},dig=${dig.toString()},localPhone=${localPhone.toString()};
const C128=${JSON.stringify(C128)};
const ONES=${JSON.stringify(ONES)},TEENS=${JSON.stringify(TEENS)},TENS=${JSON.stringify(TENS)},HUND=${JSON.stringify(HUND)};
const sh=document.getElementById("sh"),sz=document.getElementById("sz"),dc=document.getElementById("dc");
function qr(){document.querySelectorAll("[data-qr]").forEach(el=>{try{if(!window.qrcode||!el.dataset.qr||el.firstChild)return;const q=qrcode(0,"M");q.addData(el.dataset.qr);q.make();el.innerHTML=q.createSvgTag({cellSize:4,margin:0,scalable:true})}catch(e){}})}
// shrink text until each copy fits its page (long orders)
function fit(){let long=false;sh.querySelectorAll(".rc").forEach(rc=>{rc.style.height="";rc.style.overflow="hidden";let f=9.4;rc.style.setProperty("--fs",f+"pt");
  rc.classList.remove("cmp");
  while(rc.scrollHeight>rc.clientHeight+1&&f>7.7){f-=.3;rc.style.setProperty("--fs",f.toFixed(1)+"pt")}
  if(rc.scrollHeight>rc.clientHeight+1){rc.classList.add("cmp");f=9.4;rc.style.setProperty("--fs",f+"pt");
    while(rc.scrollHeight>rc.clientHeight+1&&f>7.1){f-=.3;rc.style.setProperty("--fs",f.toFixed(1)+"pt")}}
  if(rc.scrollHeight>rc.clientHeight+1){long=true;rc.style.height="auto";rc.style.minHeight="210mm";rc.style.overflow="visible"}});
  document.getElementById("lg").hidden=!long}
function draw(){const a4=m==="a4",d=dc.value===""?null:Math.max(0,+dc.value||0);
  document.body.classList.toggle("a4",a4);sh.className="sheet"+(a4?" a4":"");
  sh.innerHTML=a4?build(R.o,R.st,"cust",d)+build(R.o,R.st,"store",d):build(R.o,R.st,"one",d);
  sz.textContent=a4?"@page{size:A4 landscape;margin:0}":"@page{size:A5 portrait;margin:0}";
  document.getElementById("mA5").setAttribute("aria-pressed",!a4);document.getElementById("mA4").setAttribute("aria-pressed",a4);qr();fit()}
document.getElementById("mA5").onclick=()=>{m="a5";draw()};document.getElementById("mA4").onclick=()=>{m="a4";draw()};
document.getElementById("eco").onclick=e=>{const on=document.body.classList.toggle("eco");e.target.setAttribute("aria-pressed",on)};
document.getElementById("d10").onclick=()=>{dc.value=Math.round(SUB*.1/250)*250;draw()};
dc.oninput=draw;
document.getElementById("cl").onclick=()=>window.close();
document.getElementById("pr").onclick=async()=>{try{await document.fonts.ready}catch(e){}fit();window.print()};
draw();if(document.fonts)document.fonts.ready.then(fit);
</script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js" onload="qr()"></script>
</body></html>`;
}

function open(o,st){
  const w=window.open("","_blank");
  if(!w)return false;
  w.document.open();w.document.write(page(o,st));w.document.close();
  return true;
}
/* ---- PDF of the A5 receipt (to send to the customer on WhatsApp). Libraries are self-hosted in /vendor and load only when needed. ---- */
const BASE=((document.currentScript&&document.currentScript.src)||location.href).replace(/[?#].*$/,"").replace(/[^/]*$/,"");
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const loadIn=(doc,src)=>new Promise((ok,no)=>{const sc=doc.createElement("script");sc.src=src;sc.onload=ok;sc.onerror=()=>no(new Error("load "+src));doc.head.appendChild(sc)});
async function pdf(o,st){
  const fr=document.createElement("iframe");fr.setAttribute("aria-hidden","true");
  fr.style.cssText="position:fixed;left:-10000px;top:0;width:900px;height:1300px;border:0;visibility:hidden";
  const ready=new Promise(r=>fr.onload=r);fr.srcdoc=page(o,st);document.body.appendChild(fr);
  try{
    await ready;const w=fr.contentWindow,d=fr.contentDocument;
    const libs=[loadIn(d,BASE+"vendor/html-to-image.js")];if(!window.jspdf)libs.push(loadIn(document,BASE+"vendor/jspdf.umd.min.js"));
    await Promise.all(libs);
    for(let i=0;i<40&&w.qrcode===undefined;i++)await sleep(100);      // QR library (from the CDN) — wait up to 4 s
    try{w.qr&&w.qr()}catch(e){}
    try{await d.fonts.ready}catch(e){}await sleep(300);try{w.fit&&w.fit()}catch(e){}await sleep(100);
    const rc=d.querySelector(".rc");if(!rc)throw new Error("no receipt");
    rc.style.boxShadow="none";
    const W=rc.offsetWidth,H=rc.offsetHeight;
    const url=await w.htmlToImage.toJpeg(rc,{quality:.92,pixelRatio:3,backgroundColor:"#ffffff",width:W,height:H});
    const pw=148,ph=210,ih=pw*H/W,doc=new window.jspdf.jsPDF({unit:"mm",format:"a5",compress:true});
    doc.setProperties({title:"وصل "+o.id+" - سندباد ثري دي",creator:"Sindbad3D"});
    for(let y=0,n=0;y<ih-0.5;y+=ph,n++){if(n)doc.addPage();doc.addImage(url,"JPEG",0,-y,pw,ih,"rc","FAST")}
    return doc.output("blob");
  }finally{fr.remove()}
}
window.Rcpt={open,page,check,parseItems,words,localPhone,barcode,pdf};
})();
