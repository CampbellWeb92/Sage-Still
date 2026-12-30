const $ = (s, el=document) => el.querySelector(s);
const $$ = (s, el=document) => [...el.querySelectorAll(s)];

const state = {
  step: 1,
  service: null,
  price: 0,
  duration: 60,
  addons: [],
  date: null,
  time: null,
  calendarDate: new Date()
};

const money = n => `R${Number(n).toLocaleString("en-ZA")}`;

function setStep(n){
  state.step = n;
  $$(".form-step").forEach(x => x.classList.toggle("active", Number(x.dataset.step) === n));
  $$(".step").forEach(x => x.classList.toggle("active", Number(x.dataset.go) === n));
  if(n === 3) renderCalendar();
  if(n === 4) updateReview();
  document.querySelector("#booking").scrollIntoView({behavior:"smooth", block:"start"});
}

function validateStep(n){
  if(n === 1){
    if(!$("#client-name").value.trim() || !$("#client-phone").value.trim()){
      alert("Please enter your name and WhatsApp number.");
      return false;
    }
  }
  if(n === 2 && !state.service){
    alert("Please choose a treatment.");
    return false;
  }
  if(n === 3 && (!state.date || !state.time)){
    alert("Please choose an available date and time.");
    return false;
  }
  return true;
}

$$(".next").forEach(b => b.addEventListener("click", () => {
  if(validateStep(state.step)) setStep(Number(b.dataset.next));
}));
$$(".prev").forEach(b => b.addEventListener("click", () => setStep(Number(b.dataset.prev))));
$$(".step").forEach(b => b.addEventListener("click", () => {
  const target = Number(b.dataset.go);
  for(let i=1;i<target;i++){ if(!validateStep(i)){setStep(i); return;} }
  setStep(target);
}));

function chooseService(btn){
  state.service = btn.dataset.service;
  state.price = Number(btn.dataset.price);
  state.duration = Number(btn.dataset.duration);
  $$("#service-options button").forEach(x => x.classList.toggle("selected", x.dataset.service === state.service));
}

$$("#service-options button").forEach(btn => btn.addEventListener("click", () => chooseService(btn)));

$$(".select-service").forEach(btn => btn.addEventListener("click", () => {
  const target = $(`#service-options button[data-service="${CSS.escape(btn.dataset.service)}"]`);
  if(target) chooseService(target);
  document.querySelector("#booking").scrollIntoView({behavior:"smooth"});
  setStep($("#client-name").value.trim() && $("#client-phone").value.trim() ? 2 : 1);
}));

$(".add-addon")?.addEventListener("click", () => {
  $("#addon-headfoot").checked = true;
  document.querySelector("#booking").scrollIntoView({behavior:"smooth"});
  setStep($("#client-name").value.trim() && $("#client-phone").value.trim() ? 2 : 1);
});

$("#addon-headfoot").addEventListener("change", syncAddons);
function syncAddons(){
  state.addons = [];
  const a = $("#addon-headfoot");
  if(a.checked) state.addons.push({name:a.value, price:Number(a.dataset.price)});
}

function jsDayToMonIndex(d){ return (d + 6) % 7; }

function availabilityForDate(date){
  const day = date.getDay();
  const today = new Date(); today.setHours(0,0,0,0);
  const d = new Date(date); d.setHours(0,0,0,0);
  if(d < today || day === 0 || day === 1) return "unavailable";
  const seed = date.getDate() + date.getMonth()*3;
  return seed % 5 === 0 ? "limited" : "available";
}

function renderCalendar(){
  const y = state.calendarDate.getFullYear();
  const m = state.calendarDate.getMonth();
  $("#calendar-title").textContent = new Intl.DateTimeFormat("en-ZA",{month:"long",year:"numeric"}).format(new Date(y,m,1));
  const first = new Date(y,m,1);
  const days = new Date(y,m+1,0).getDate();
  const offset = jsDayToMonIndex(first.getDay());
  const grid = $("#calendar-grid");
  grid.innerHTML = "";
  for(let i=0;i<offset;i++){
    const blank = document.createElement("span");
    grid.appendChild(blank);
  }
  for(let day=1;day<=days;day++){
    const d = new Date(y,m,day);
    const avail = availabilityForDate(d);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `day ${avail}`;
    btn.textContent = day;
    if(avail !== "unavailable"){
      btn.classList.add("selectable");
      btn.addEventListener("click", () => selectDate(d));
    } else btn.disabled = true;
    if(state.date && sameDate(state.date,d)) btn.classList.add("selected");
    grid.appendChild(btn);
  }
  updateNextAvailable();
}

function sameDate(a,b){ return a && b && a.getFullYear()===b.getFullYear() && a.getMonth()===b.getMonth() && a.getDate()===b.getDate(); }

function selectDate(d){
  state.date = new Date(d);
  state.time = null;
  $("#selected-date-text").textContent = new Intl.DateTimeFormat("en-ZA",{weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(d);
  renderCalendar();
  renderTimes();
}

function renderTimes(){
  const wrap = $("#time-slots");
  wrap.innerHTML = "";
  if(!state.date){ wrap.innerHTML = '<p class="muted">Choose an available date first.</p>'; return; }
  const isSat = state.date.getDay() === 6;
  const closeMinutes = isSat ? 15*60 : 17*60;
  const start = 9*60;
  const times = [];
  for(let mins=start; mins + state.duration <= closeMinutes; mins += 30){
    times.push(`${String(Math.floor(mins/60)).padStart(2,"0")}:${String(mins%60).padStart(2,"0")}`);
  }
  // Simulate a few unavailable slots so the demo feels realistic.
  const blocked = new Set(state.date.getDate()%2 ? ["10:00","12:30"] : ["09:30","14:00"]);
  times.filter(t=>!blocked.has(t)).forEach(t=>{
    const b=document.createElement("button");
    b.type="button"; b.textContent=t;
    if(state.time===t) b.classList.add("selected");
    b.addEventListener("click",()=>{state.time=t; renderTimes();});
    wrap.appendChild(b);
  });
}

function getNextAvailable(){
  const d = new Date(); d.setHours(0,0,0,0);
  for(let i=0;i<30;i++){
    const cur = new Date(d); cur.setDate(cur.getDate()+i);
    if(availabilityForDate(cur)!=="unavailable") return {date:cur,time:"09:00"};
  }
}
function updateNextAvailable(){
  const nxt = getNextAvailable();
  if(!nxt) return;
  $("#next-available-text").textContent = `${new Intl.DateTimeFormat("en-ZA",{weekday:"short",day:"numeric",month:"short"}).format(nxt.date)} at ${nxt.time}`;
}
$("#choose-next").addEventListener("click",()=>{
  const nxt=getNextAvailable();
  if(!nxt) return;
  state.calendarDate = new Date(nxt.date.getFullYear(),nxt.date.getMonth(),1);
  state.date = nxt.date; state.time=nxt.time;
  $("#selected-date-text").textContent = new Intl.DateTimeFormat("en-ZA",{weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(nxt.date);
  renderCalendar(); renderTimes();
});
$("#prev-month").addEventListener("click",()=>{state.calendarDate.setDate(1);state.calendarDate.setMonth(state.calendarDate.getMonth()-1);state.calendarDate=new Date(state.calendarDate);renderCalendar();});
$("#next-month").addEventListener("click",()=>{state.calendarDate.setDate(1);state.calendarDate.setMonth(state.calendarDate.getMonth()+1);state.calendarDate=new Date(state.calendarDate);renderCalendar();});

function bookingTotals(){
  syncAddons();
  const addonTotal = state.addons.reduce((s,a)=>s+a.price,0);
  const total = state.price + addonTotal;
  const clientType = $('input[name="clientType"]:checked').value;
  const deposit = clientType === "New client" ? Math.min(200,total) : 0;
  return {addonTotal,total,deposit,balance:total-deposit,clientType};
}
function updateReview(){
  const t=bookingTotals();
  $("#review-service").textContent = state.service || "—";
  $("#review-addons").textContent = t.addonTotal ? `${state.addons.map(a=>a.name).join(", ")} · ${money(t.addonTotal)}` : "R0";
  $("#review-total").textContent = state.service ? money(t.total) : "—";
  $("#review-deposit").textContent = state.service ? money(t.deposit) : "—";
  $("#review-balance").textContent = state.service ? money(t.balance) : "—";
  $("#review-datetime").textContent = state.date && state.time
    ? `${new Intl.DateTimeFormat("en-ZA",{weekday:"short",day:"numeric",month:"short",year:"numeric"}).format(state.date)} · ${state.time}`
    : "Choose a date and time";
}

$("#booking-form").addEventListener("submit", e=>{
  e.preventDefault();
  if(!$("#terms").checked){ alert("Please agree to the sample booking terms."); return; }
  if(!validateStep(3)) return;
  const t=bookingTotals();
  const notes=$("#booking-notes").value.trim() || "None";
  const msg = [
    "Hello Sage & Still,",
    "",
    "I would like to request an appointment:",
    `Name: ${$("#client-name").value.trim()}`,
    `Phone: ${$("#client-phone").value.trim()}`,
    `Client type: ${t.clientType}`,
    `Service: ${state.service}`,
    `Add-ons: ${state.addons.length ? state.addons.map(a=>a.name).join(", ") : "None"}`,
    `Appointment: ${new Intl.DateTimeFormat("en-ZA",{weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(state.date)} at ${state.time}`,
    `Total: ${money(t.total)}`,
    `Deposit: ${money(t.deposit)}`,
    `Balance: ${money(t.balance)}`,
    `Notes: ${notes}`,
    "",
    "Please confirm availability. Thank you."
  ].join("\n");
  $("#message-preview").textContent = msg;
  $("#booking-dialog").showModal();
});

$("#dialog-close").addEventListener("click",()=>$("#booking-dialog").close());
$("#copy-message").addEventListener("click",async()=>{
  try{
    await navigator.clipboard.writeText($("#message-preview").textContent);
    $("#copy-message").textContent="Copied";
    setTimeout(()=>$("#copy-message").textContent="Copy Message",1200);
  }catch{
    alert("Select and copy the message manually.");
  }
});

// Business status in Johannesburg time.
function updateOpenStatus(){
  const parts = new Intl.DateTimeFormat("en-ZA",{
    timeZone:"Africa/Johannesburg",weekday:"short",hour:"2-digit",minute:"2-digit",hour12:false
  }).formatToParts(new Date());
  const get=t=>parts.find(p=>p.type===t)?.value;
  const day=get("weekday"), hour=Number(get("hour")), minute=Number(get("minute"));
  const minutes=hour*60+minute;
  let open=false, closes="";
  if(["Tue","Wed","Thu","Fri"].includes(day)){open=minutes>=540 && minutes<1020; closes="17:00";}
  if(day==="Sat"){open=minutes>=540 && minutes<900; closes="15:00";}
  $("#open-status").textContent = open ? `Open now · closes ${closes}` : "Currently closed · appointments available during listed hours";
}
updateOpenStatus();

// Mobile navigation.
$(".menu-toggle").addEventListener("click",()=>{
  const nav=$("#site-nav");
  const open=nav.classList.toggle("open");
  $(".menu-toggle").setAttribute("aria-expanded",String(open));
  document.body.classList.toggle("menu-open",open);
});
$$(".site-nav a").forEach(a=>a.addEventListener("click",()=>{
  $("#site-nav").classList.remove("open");
  document.body.classList.remove("menu-open");
  $(".menu-toggle").setAttribute("aria-expanded","false");
}));
window.addEventListener("scroll",()=>$(".site-header").classList.toggle("scrolled",window.scrollY>30));

// Gallery.
let galleryIndex=0;
const items=$$(".gallery-item");
$("#gallery-total").textContent=items.length;
function showGallery(i){
  galleryIndex=(i+items.length)%items.length;
  items.forEach((x,n)=>x.classList.toggle("active",n===galleryIndex));
  $("#gallery-current").textContent=galleryIndex+1;
}
$("#gallery-prev").addEventListener("click",()=>showGallery(galleryIndex-1));
$("#gallery-next").addEventListener("click",()=>showGallery(galleryIndex+1));
showGallery(0);

renderCalendar();

// Browse the studio photos independently of the lower gallery.
let slide = 0;
$$(".slides button").forEach((button,index) => {
  button.addEventListener("click", () => {
    slide = (slide + (index ? 1 : -1) + items.length) % items.length;
    const source = $("img", items[slide]);
    const photo = $(".hero-photo img");
    photo.src = source.src;
    photo.alt = source.alt;
    $(".slides span").textContent = [slide+1,items.length].map(n => String(n).padStart(2,"0")).join(" / ");
  });
});

// Keep image gestures separate from normal text and form interactions.
const protectedMedia = "img,.hero-photo,.split-image,.brand,.footer-brand,.gallery-item,.service-card";
for (const type of ["contextmenu","dragstart"]) {
  document.addEventListener(type,event => {
    if (event.target.closest(protectedMedia) && !event.target.closest(".service-body,button")) event.preventDefault();
  }, true);
}
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && $("#site-nav").classList.contains("open")) {
    $(".menu-toggle").click();
    $(".menu-toggle").focus();
  }
});
