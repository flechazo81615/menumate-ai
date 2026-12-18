const API_URL = "https://YOUR-WORKER-NAME.YOUR-SUBDOMAIN.workers.dev";
const input = document.getElementById("menuImage");
const dropzone = document.getElementById("dropzone");
const previewWrap = document.getElementById("previewWrap");
const previewImage = document.getElementById("previewImage");
const fileName = document.getElementById("fileName");
const analyzeButton = document.getElementById("analyzeButton");
const statusBox = document.getElementById("status");
const results = document.getElementById("results");
let selectedFile = null;
let currentData = null;
let activeCategory = "全部";

input.addEventListener("change", () => setFile(input.files?.[0]));
["dragenter","dragover"].forEach(type => dropzone.addEventListener(type, e => {e.preventDefault();dropzone.classList.add("dragover");}));
["dragleave","drop"].forEach(type => dropzone.addEventListener(type, e => {e.preventDefault();dropzone.classList.remove("dragover");}));
dropzone.addEventListener("drop", e => setFile(e.dataTransfer.files?.[0]));
document.getElementById("removeImage").addEventListener("click", clearFile);
analyzeButton.addEventListener("click", analyzeMenu);
document.getElementById("printButton").addEventListener("click", () => window.print());

function setFile(file) {
  if (!file) return;
  if (!["image/jpeg","image/png","image/webp"].includes(file.type)) return showStatus("Please choose a JPG, PNG or WEBP image.", true);
  if (file.size > 10 * 1024 * 1024) return showStatus("The image is larger than 10 MB. Please choose a smaller file.", true);
  selectedFile = file;
  previewImage.src = URL.createObjectURL(file);
  fileName.textContent = file.name;
  dropzone.hidden = true;
  previewWrap.hidden = false;
  analyzeButton.disabled = false;
  showStatus("");
}
function clearFile() {
  selectedFile = null; input.value = ""; previewWrap.hidden = true; dropzone.hidden = false; analyzeButton.disabled = true;
  results.hidden = true; currentData = null; showStatus("");
}
function showStatus(message, error=false, loading=false) {
  statusBox.textContent = message; statusBox.className = "status" + (error ? " error" : "") + (loading ? " loading" : "");
}
function fileToCompressedBase64(file) {
  return new Promise((resolve,reject) => {
    const img = new Image();
    img.onload = () => {
      const max = 1800, scale = Math.min(1,max/Math.max(img.width,img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width*scale); canvas.height = Math.round(img.height*scale);
      canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);
      const dataUrl = canvas.toDataURL("image/jpeg",0.86);
      resolve({data:dataUrl.split(",")[1],mimeType:"image/jpeg"});
      URL.revokeObjectURL(img.src);
    };
    img.onerror = reject; img.src = URL.createObjectURL(file);
  });
}
async function analyzeMenu() {
  if (!selectedFile) return;
  if (API_URL.includes("YOUR-WORKER-NAME")) return showStatus("Please deploy your Cloudflare Worker and add its URL in app.js first.", true);
  analyzeButton.disabled = true; showStatus("Reading the menu and discovering the dishes… This may take a few seconds.",false,true);
  results.hidden = true;
  try {
    const image = await fileToCompressedBase64(selectedFile);
    const response = await fetch(API_URL, {
      method:"POST", headers:{"Content-Type":"application/json"},
      body:JSON.stringify({image,outputLanguage:document.getElementById("outputLanguage").value})
    });
    const payload = await response.json().catch(()=>({error:"The server returned an unreadable response."}));
    if (!response.ok) throw new Error(payload.error || `Request failed (${response.status})`);
    currentData = payload;
    renderResults(payload);
    results.hidden = false;
    showStatus("Your menu is ready. Bon appétit!");
    results.scrollIntoView({behavior:"smooth",block:"start"});
  } catch(error) {
    console.error(error);
    showStatus(error.message || "Something went wrong. Please try again.",true);
  } finally { analyzeButton.disabled = false; }
}
function safe(value, fallback="資訊未提供") {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}
function renderResults(data) {
  document.getElementById("detectedLanguage").textContent = `Detected language: ${safe(data.detectedLanguage,"Not sure")} · ${data.items?.length || 0} dishes found`;
  document.getElementById("menuSummary").textContent = safe(data.summary,"AI has analysed the menu. Explore the dishes below.");
  const recs = (data.recommendations || []).slice(0,3);
  document.getElementById("recommendations").innerHTML = recs.length ? recs.map((r,i)=>`
    <article class="recommend-card"><span class="rec-tag">EDITOR'S PICK 0${i+1}</span><h3>${escapeHTML(safe(r.nameChinese))}</h3><p>${escapeHTML(safe(r.reason))}</p></article>`).join("") : "";
  const categories = ["全部",...new Set((data.items||[]).map(x=>safe(x.category,"其他")))];
  const filters = document.getElementById("categoryFilters");
  filters.innerHTML = categories.map(c=>`<button class="filter-chip ${c===activeCategory?"active":""}" data-category="${escapeHTML(c)}">${escapeHTML(c)}</button>`).join("");
  filters.querySelectorAll("button").forEach(btn=>btn.addEventListener("click",()=>{activeCategory=btn.dataset.category;renderDishGrid();filters.querySelectorAll("button").forEach(b=>b.classList.toggle("active",b.dataset.category===activeCategory));}));
  renderDishGrid();
}
function renderDishGrid() {
  const items = currentData?.items || [];
  const visible = activeCategory==="全部" ? items : items.filter(x=>safe(x.category,"其他")===activeCategory);
  document.getElementById("dishGrid").innerHTML = visible.length ? visible.map(item=>`
    <article class="dish-card">
      <div class="dish-top"><div><h3>${escapeHTML(safe(item.nameChinese))}</h3><div class="dish-original">${escapeHTML(safe(item.nameOriginal,"Original name unavailable"))}</div></div><div class="dish-price">${escapeHTML(safe(item.price,"價格未辨識"))}</div></div>
      <span class="dish-category">${escapeHTML(safe(item.category,"其他"))}</span>
      <p class="dish-description">${escapeHTML(safe(item.description))}</p>
      <p class="dish-ingredients"><strong>主要食材：</strong>${escapeHTML(safe(item.ingredients))}</p>
      ${item.recommendationReason ? `<p class="dish-reason">✳ ${escapeHTML(item.recommendationReason)}</p>` : ""}
    </article>`).join("") : `<p class="muted">No menu items found in this category.</p>`;
}
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
