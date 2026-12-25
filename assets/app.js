"use strict";
const DATA = window.QATRET_DATA;
const $ = (s, el=document) => el.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const norm = s => String(s ?? "").toLowerCase()
  .replace(/[إأآا]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي").replace(/ؤ/g,"و").replace(/ئ/g,"ي")
  .replace(/[\u064B-\u0652]/g,"");
const inStock = p => !/out/i.test(String(p.stock||""));
const state = {q:"", cat:"", stock:"", prio:"", sort:"default"};

/* ---------- stats ---------- */
const avg = k => (DATA.products.reduce((a,p)=>a+p[k],0)/DATA.products.length).toFixed(1);
$("#stats").innerHTML = [
  [DATA.products.length, "منتجًا مفحوصًا في 3 أقسام"],
  [avg("score_before")+" ← "+avg("score_after_expected"), "متوسط درجة SEO قبل / متوقعة بعد"],
  [DATA.products.filter(p=>!inStock(p)).length, "منتجات نافدة وقت الفحص"],
  [DATA.products.filter(p=>p.priority==="P1").length, "منتجات أولوية P1 تطبق أولًا"],
].map(([b,s])=>`<div class="stat"><b>${esc(b)}</b><span>${esc(s)}</span></div>`).join("");

/* ---------- filters ---------- */
const cats = ["", ...new Set(DATA.products.map(p=>p.category))];
$("#catChips").innerHTML = cats.map(c =>
  `<button type="button" class="chip" data-cat="${esc(c)}" aria-pressed="${c===""}">${esc(c||"كل الأقسام")}</button>`).join("");
$("#catChips").addEventListener("click", e => {
  const btn = e.target.closest(".chip"); if(!btn) return;
  state.cat = btn.dataset.cat;
  document.querySelectorAll(".chip").forEach(ch => ch.setAttribute("aria-pressed", ch===btn));
  render();
});
$("#q").addEventListener("input", e => { state.q = e.target.value; render(); });
$("#stockSel").addEventListener("change", e => { state.stock = e.target.value; render(); });
$("#prioSel").addEventListener("change", e => { state.prio = e.target.value; render(); });
$("#sortSel").addEventListener("change", e => { state.sort = e.target.value; render(); });
$("#resetBtn").addEventListener("click", () => {
  Object.assign(state,{q:"",cat:"",stock:"",prio:"",sort:"default"});
  $("#q").value=""; $("#stockSel").value=""; $("#prioSel").value=""; $("#sortSel").value="default";
  document.querySelectorAll(".chip").forEach((ch,i)=>ch.setAttribute("aria-pressed", i===0));
  render();
});
document.addEventListener("keydown", e => {
  if(e.key==="/" && document.getElementById("clientReport").hidden && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){
    e.preventDefault(); $("#q").focus();
  }
  if(e.key==="Escape") closeDrawer();
});

/* ---------- cards ---------- */
function filtered(){
  const q = norm(state.q).trim();
  let list = DATA.products.filter(p => {
    if(state.cat && p.category!==state.cat) return false;
    if(state.stock==="in" && !inStock(p)) return false;
    if(state.stock==="out" && inStock(p)) return false;
    if(state.prio && p.priority!==state.prio) return false;
    if(!q) return true;
    const hay = norm([p.name_after,p.name_before,p.keyword_primary,(p.keywords_secondary||[]).join(" "),
                      p.category,p.sku,p.weight].join(" "));
    return q.split(/\s+/).every(w => hay.includes(w));
  });
  if(state.sort==="gain") list.sort((a,b)=>(b.score_after_expected-b.score_before)-(a.score_after_expected-a.score_before));
  if(state.sort==="low") list.sort((a,b)=>a.score_before-b.score_before);
  if(state.sort==="price") list.sort((a,b)=>a.price_sale_visible-b.price_sale_visible);
  return list;
}
function card(p){
  const gain = p.score_after_expected - p.score_before;
  return `<article class="card">
    <div class="thumb">${p.image_url?`<img loading="lazy" src="${esc(p.image_url)}" alt="${esc(p.alt_after?.[0]||p.name_after)}">`:""}</div>
    <div class="body">
      <div class="badges">
        <span class="badge">${esc(p.category)}</span>
        <span class="badge ${inStock(p)?"in":"out"}">${inStock(p)?"متوفر":"نافد"}</span>
        <span class="badge ${p.priority==="P1"?"p1":""}">${esc(p.priority)}</span>
        <span class="badge">${esc(p.weight)}</span>
      </div>
      <h2>${esc(p.name_after)}</h2>
      <p class="kw">الكلمة الرئيسية: ${esc(p.keyword_primary)}</p>
      <p class="price">${esc(p.price_sale_visible)} ر.س${p.price_regular_visible?`<s>${esc(p.price_regular_visible)} ر.س</s>`:""}</p>
      <div class="score"><span class="before">${p.score_before}</span><span class="arrow">←</span>
        <span class="after">${p.score_after_expected}</span><span class="kw">(+${gain})</span></div>
      <div class="bar" aria-hidden="true"><i style="width:${p.score_after_expected}%"></i></div>
      <div class="actions">
        <button class="btn" type="button" data-open="${esc(p.id)}">فتح والنسخ</button>
        <button class="btn ghost" type="button" data-copy-long="${esc(p.id)}">نسخ الوصف الطويل</button>
      </div>
    </div></article>`;
}
function render(){
  const list = filtered();
  $("#grid").innerHTML = list.map(card).join("");
  $("#empty").hidden = list.length>0;
  $("#count").textContent = `عرض ${list.length} من ${DATA.products.length} منتجًا`;
}
$("#grid").addEventListener("click", e => {
  const open = e.target.closest("[data-open]");
  const copyLong = e.target.closest("[data-copy-long]");
  if(open) openDrawer(open.dataset.open);
  if(copyLong){
    const p = DATA.products.find(x=>x.id===copyLong.dataset.copyLong);
    copyText(p.long_after_html, copyLong, "نُسخ الوصف الطويل مع الأسئلة الشائعة");
  }
});

/* ---------- copy ---------- */
let toastTimer;
function toast(msg){
  const t = $("#toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(()=>t.classList.remove("show"), 2200);
}
async function copyText(text, btn, msg="نُسخ بنجاح"){
  try{ await navigator.clipboard.writeText(text); }
  catch{
   try{
    const ta = document.createElement("textarea");
    ta.value = text; ta.style.position="fixed"; ta.style.opacity="0";
    document.body.appendChild(ta); ta.select();
    const ok=document.execCommand("copy"); ta.remove(); if(!ok) throw new Error("copy failed");
   }catch{ toast("تعذر النسخ التلقائي — حدّد النص وانسخه يدويًا"); return; }
  }
  toast(msg);
  if(btn){
    const old = btn.textContent;
    btn.textContent = "تم النسخ ✓"; btn.classList.add("copied");
    setTimeout(()=>{ btn.textContent = old; btn.classList.remove("copied"); }, 1600);
  }
}

/* ---------- drawer ---------- */
const stripTags = s => String(s||"").replace(/<[^>]+>/g," ").replace(/\s+/g," ").trim();
const clip = s => { s=String(s||""); return s.length>2500 ? s.slice(0,2500)+"…" : s; };
const faqText = faq => (faq||[]).map(q=>`س: ${q.q}\nج: ${q.a}`).join("\n\n");
function copyFields(p){
  return [
    ["اسم المنتج / H1", p.h1_after, "اسم المنتج في سلة — يظهر كعنوان رئيسي"],
    ["Title (عنوان SEO)", p.title_after, `حقل عنوان SEO — ${p.title_after.length} حرفًا`],
    ["Meta Description", p.meta_after, `حقل وصف SEO/الميتا — ${p.meta_after.length} حرفًا`],
    ["الوصف القصير HTML", p.short_after_html, "الوصف المختصر — الصقه في وضع HTML/المصدر"],
    ["الوصف الطويل HTML (شامل الأسئلة الشائعة)", p.long_after_html,
      `وصف المنتج الكامل ${p.words_after} كلمة، وفيه ${p.faq_after.length} أسئلة شائعة مدمجة — لا تضف وحدة FAQ منفصلة`],
    ["Alt الصورة الرئيسية", p.alt_after?.[0]||"", "النص البديل للصورة الأولى"],
    ["OG Title", p.og_title_after, "عنوان المشاركة الاجتماعية"],
    ["OG Description", p.og_description_after, "وصف المشاركة الاجتماعية"],
    ["Slug (قرار الرابط)", `${p.slug_after} — ${p.slug_action}`, "لا تغيّر الرابط إلا بشرط التحويل المذكور"],
    ["Canonical — بعد", p.url, "إبقاء الرابط الحالي Canonical"],
    ["اسم ملف الصورة — بعد", p.image_filename_after, "عند رفع صورة جديدة فقط"],
    ["JSON-LD Product (تحقق فقط)", p.jsonld_product, "تحقق فقط — لا يُلصق في الوصف"],
  ];
}
function fieldHtml([label, value, hint], i){
  const code = /HTML|JSON/.test(label);
  return `<div class="field">
    <div class="field-head"><h3>${esc(label)}</h3>
      <button class="btn small" type="button" data-copy-field="${i}">نسخ</button></div>
    <div class="val ${code?"code":""}">${esc(value)}</div>
    <p class="hint">${esc(hint)}</p></div>`;
}
function compareRow(label, before, after){
  return `<h3 style="color:var(--brown);margin:20px 0 8px">${esc(label)}</h3>
    <div class="compare">
      <div class="col before"><h4>قبل</h4><p>${esc(before)}</p></div>
      <div class="col after"><h4>بعد</h4><p>${esc(after)}</p></div>
    </div>`;
}
function drawerHtml(p){
  const fields = copyFields(p);
  const sevClass = s => s==="حرجة"?"crit":s==="عالية"?"high":"";
  return `
  ${p.image_url?`<img class="hero-img" src="${esc(p.image_url)}" alt="${esc(p.alt_after?.[0]||p.name_after)}">`:""}
  <div class="badges" style="margin-top:14px">
    <span class="badge">${esc(p.category)}</span>
    <span class="badge ${inStock(p)?"in":"out"}">${inStock(p)?"متوفر":"نافد"}</span>
    <span class="badge ${p.priority==="P1"?"p1":""}">أولوية ${esc(p.priority)}</span>
    <span class="badge">SKU: ${esc(p.sku||"غير ظاهر")}</span>
    <span class="badge">درجة ${p.score_before} ← ${p.score_after_expected}</span>
  </div>
  <h2>${esc(p.name_after)}</h2>
  <p class="kw"><a href="${esc(p.url)}" target="_blank" rel="noopener">صفحة المنتج الحية</a>
    · ${esc(p.price_sale_visible)} ر.س${p.price_regular_visible?` بدل ${esc(p.price_regular_visible)} ر.س`:""}
    ${p.purchases?`· اشتري ${p.purchases} مرة`:""}${p.rating?`· تقييم ${p.rating}/5 (${p.reviews_count})`:""}</p>
  <div class="tabs" aria-label="أقسام تفاصيل المنتج">
    <button class="tab" type="button" data-tab="copy" aria-pressed="true">جاهز للنسخ</button>
    <button class="tab" type="button" data-tab="preview" aria-pressed="false">معاينة الوصف</button>
    <button class="tab" type="button" data-tab="compare" aria-pressed="false">قبل / بعد</button>
    <button class="tab" type="button" data-tab="report" aria-pressed="false">التقرير والكلمات</button>
  </div>
  <section data-panel="copy">
    <p><button class="btn" type="button" data-copy-all>نسخ كل الحقول دفعة واحدة</button></p>
    ${fields.map(fieldHtml).join("")}
  </section>
  <section data-panel="preview" hidden>
    <h3 style="color:var(--brown)">الوصف القصير كما سيظهر</h3>
    <div class="preview">${p.short_after_html}</div>
    <h3 style="color:var(--brown)">الوصف الطويل كما سيظهر (شامل الأسئلة الشائعة)</h3>
    <div class="preview">${p.long_after_html}</div>
  </section>
  <section data-panel="compare" hidden>
    ${compareRow("اسم المنتج", p.name_before, p.name_after)}
    ${compareRow("Title", p.title_before, p.title_after)}
    ${compareRow("Meta Description", p.meta_before, p.meta_after)}
    ${compareRow("H1", p.h1_before, p.h1_after)}
    ${compareRow("Slug", p.slug_before, `${p.slug_after} — ${p.slug_action}`)}
    ${compareRow("الوصف القصير", p.short_before, stripTags(p.short_after_html))}
    ${compareRow(`الوصف الطويل (${p.words_before} ← ${p.words_after} كلمة)`,
        clip(p.long_before_text), clip(stripTags(p.long_after_html)))}
    ${compareRow("العناوين H2/H3", (p.headings_before||[]).join("\n"), (p.headings_after||[]).join("\n"))}
    ${compareRow("الأسئلة الشائعة", faqText(p.faq_before), faqText(p.faq_after))}
    ${compareRow("Alt الصور", p.alt_before, (p.alt_after||[]).join("\n"))}
    ${compareRow("Schema", p.schema_before, p.schema_after_notes)}
  </section>
  <section data-panel="report" hidden>
    <table class="kv">
      <tr><th>الكلمة المفتاحية الرئيسية</th><td>${esc(p.keyword_primary)}</td></tr>
      <tr><th>كلمات ثانوية ومرادفات</th><td>${esc((p.keywords_secondary||[]).join("، "))}</td></tr>
      <tr><th>نية البحث</th><td>${esc(p.search_intent)}</td></tr>
      <tr><th>تداخل الصفحات</th><td>${esc(p.cannibalization_note)}</td></tr>
      <tr><th>روابط داخلية بعد</th><td>${(p.internal_links_after||[]).map(l=>
        `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.anchor)}</a>`).join(" · ")}</td></tr>
      <tr><th>ما تم تحسينه</th><td>${(p.improvements||[]).map(x=>"• "+esc(x)).join("<br>")}</td></tr>
    </table>
    <h3 style="color:var(--brown)">المشكلات والدليل والإصلاح</h3>
    ${(p.issues||[]).map(i=>`<div class="issue ${sevClass(i.severity)}">
      <h4><span class="sev">${esc(i.severity)}</span> ${esc(i.field)} — ${esc(i.issue)}</h4>
      <p><strong>الدليل:</strong> ${esc(i.evidence)}</p>
      <p><strong>الإصلاح:</strong> ${esc(i.fix)}</p></div>`).join("")}
  </section>`;
}
let current = null; let lastFocus = null;
function openDrawer(id){
  lastFocus = document.activeElement;
  current = DATA.products.find(p=>p.id===id);
  if(!current) return;
  history.replaceState(null,"","#"+id);
  $("#drawerBody").innerHTML = drawerHtml(current);
  $("#drawer").hidden = false; $("#backdrop").hidden = false;
  $("#drawer").scrollTop = 0;
  document.querySelectorAll(".preview a").forEach(x=>{x.target="_blank";x.rel="noopener";});
  document.querySelectorAll("#drawer img,.card img").forEach(x=>x.onerror=()=>x.remove());
  document.body.style.overflow = "hidden";
  $("#drawerClose").focus();
}
function closeDrawer(){
  if($("#drawer").hidden) return;
  $("#drawer").hidden = true; $("#backdrop").hidden = true;
  document.body.style.overflow = "";
  history.replaceState(null,"",location.pathname+location.search);
  if(lastFocus && lastFocus.focus) lastFocus.focus();
}
$("#drawerClose").addEventListener("click", closeDrawer);
$("#backdrop").addEventListener("click", closeDrawer);
$("#drawerBody").addEventListener("click", e => {
  const tab = e.target.closest("[data-tab]");
  if(tab){
    document.querySelectorAll(".tab").forEach(t=>t.setAttribute("aria-pressed", t===tab));
    document.querySelectorAll("[data-panel]").forEach(s=>s.hidden = s.dataset.panel!==tab.dataset.tab);
    return;
  }
  const cf = e.target.closest("[data-copy-field]");
  if(cf && current){
    const [label, value] = copyFields(current)[Number(cf.dataset.copyField)];
    copyText(value, cf, `نُسخ: ${label}`);
    return;
  }
  if(e.target.closest("[data-copy-all]") && current){
    const all = "تنبيه: JSON-LD للتحقق فقط وقرار Slug بشرط التحويل — لا يُلصقان داخل الوصف.\n\n" + copyFields(current).map(([l,v])=>`=== ${l} ===\n${v}`).join("\n\n");
    copyText(all, e.target.closest("[data-copy-all]"), "نُسخت كل الحقول");
  }
});

render();
document.querySelectorAll(".card img").forEach(x=>x.onerror=()=>x.remove());
if(location.hash.length>1) openDrawer(location.hash.slice(1));

/* ---------- view tabs + client report copy ---------- */
document.querySelectorAll(".vtab").forEach(tab => {
  tab.addEventListener("click", () => {
    const client = tab.dataset.view === "client";
    document.querySelectorAll(".vtab").forEach(t => t.setAttribute("aria-pressed", t === tab));
    document.getElementById("clientReport").hidden = !client;
    [".toolbar", "#count", "#grid", "#findings", "#howto", "#empty"].forEach(sel => {
      const el = document.querySelector(sel); if (el) el.style.display = client ? "none" : "";
    });
    if (!client) render();
    history.replaceState(null, "", client ? "#client-report" : location.pathname + location.search);
    window.scrollTo({top: 0, behavior: "smooth"});
  });
});
const copyBtn = document.getElementById("copyClientReport");
if (copyBtn) copyBtn.addEventListener("click", async (e) => {
  const text = document.getElementById("clientReportText").textContent;
  await copyText(text, e.currentTarget, "تم نسخ التقرير الشامل كاملًا");
});
if (location.hash === "#client-report") {
  const t = document.querySelector('.vtab[data-view="client"]'); if (t) t.click();
}
