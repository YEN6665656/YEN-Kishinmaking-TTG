/*
==========================================================
 YEN! // BOSS WORLD // MAIN ENGINE
==========================================================
This file is the shared battle engine only.

Boss-specific rules live in:
  bosses/korthas.js
  bosses/argus.js
  bosses/azael.js

A new boss should get its own file and expose a boss object with hooks.
The engine never copies one boss's combat rules into another boss.
==========================================================
*/

const CONFIG = {
  // ONE global site background. Change this one path to change the
  // start screen, lobby, and any battle that does not define its own background.
  background: "assets/79909.gif",
  accountStartingDox: 500000,
  bosses: window.YEN_BOSSES || {},
  merchant: window.YEN_MERCHANT || { image:"assets/Merchant_Idle.png", background:"assets/Merchant_background.gif", music:"assets/merchant-theme.mp3", lines:[] },
  merchantFallbackLines: [
      "Oh you're back.","Welcome back, hunter.","You look like somebody who needs a better skill.","I don't ask where you got that DOX.","You survived. That's enough for me.","The vault is open. Try not to go broke.","I've seen your type before.","You fight loud. I sell louder.","Pick something nasty.","Some skills bite back.","Enchanted ones cost what they cost.","Don't stare at the price. Earn more.","You want power? Pay for it.","I keep the good stuff behind the expensive stuff.","A cheap skill can still save your life.","A rare skill can ruin somebody else's.","The vault has every configured technique.","You only need one.","Unless you're greedy.","Greedy is fine here.","That one? Interesting choice.","I wouldn't use it against Argus first.","Korthas hates flashy skills.","Argus hates everything.","The enchanted stock is temperamental.","Buy before the price feels worse.","You came back with more DOX.","Now you're speaking my language.","A hunter without skills is just target practice.","A hunter with too many skills is expensive target practice.","I've got something mean today.","I've got something beautiful today.","I've got something that should probably be illegal.","Relax. It's only a game.","Probably.","You want the vault? Hit the button.","Don't make me repeat myself.","The good stuff is glowing for a reason.","That purple glow means trouble.","The gold ones hurt wallets.","The red ones hurt bosses.","The blue ones save mistakes.","Buy wisely.","Or don't. I still get paid.","You look ready.","You're almost dangerous.","Almost.","Come back after another boss.","I'll have more bad ideas waiting.","Now go make me proud.","Welcome back, hunter."
    ]
};

const $ = id => document.getElementById(id);
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const pick = a => a[Math.floor(Math.random() * a.length)];
const randomInt = (a,b) => Math.floor(Math.random() * (b-a+1)) + a;
let gameVersion = "og";

function playUiSound(id) {
  const audio = $(id);
  if (!audio) return;
  audio.currentTime = 0;
  audio.play().catch(() => {});
}
function setGameVersion(version) {
  gameVersion = "og";
  document.body.classList.remove("new-version");
  setBackground(CONFIG.background);
}

function toDox(value) {
  try {
    if (typeof value === "bigint") return value < 0n ? 0n : value;
    const text = String(value ?? "0").replace(/,/g, "").trim();
    if (!/^\d+$/.test(text)) return 0n;
    return BigInt(text);
  } catch { return 0n; }
}
function fmtDox(value) {
  const amount=toDox(value);
  if(amount<1000n)return amount.toLocaleString("en-US");
  const suffixes=["","K","M","B","T","Qa","Qi","Sx","Sp","Oc","No","Dc","Ud","Dd","Td","Qad","Qid","Sxd","Spd","Ocd","Nod","Vg"];
  let group=Math.floor((amount.toString().length-1)/3);
  let divisor=10n**BigInt(group*3);
  let whole=amount/divisor;
  let roundedTenth=((amount%divisor)*10n+divisor/2n)/divisor;
  if(roundedTenth===10n){whole++;roundedTenth=0n;}
  if(whole===1000n){group++;whole=1n;divisor*=1000n;}
  if(group>=suffixes.length){
    const exponent=group*3;
    return `${whole}${roundedTenth===0n?"":`.${roundedTenth}`}e+${exponent}`;
  }
  return `${whole}${roundedTenth===0n?"":`.${roundedTenth}`}${suffixes[group]}`;
}
function fmt(value) { return Math.max(0, Math.floor(Number(value) || 0)).toLocaleString("en-US"); }
function accountStorageKey(name,username=account?.username) { return `yen_${name}_${encodeURIComponent(String(username||"").toLowerCase())}`; }
function readAccountStorage(name, fallback, username=account?.username) {
  try {
    const value=localStorage.getItem(accountStorageKey(name,username));
    return value===null?fallback:JSON.parse(value);
  } catch(error) {
    console.warn(`Could not read ${name} account state:`,error);
    return fallback;
  }
}
function writeAccountStorage(name,value) {
  try { localStorage.setItem(accountStorageKey(name),JSON.stringify(value)); }
  catch(error) { console.warn(`Could not save ${name} account state:`,error); }
}

let account = null;
let currentBoss = null;
let pendingBoss = null;
let bossHP = 0;
let bossShield = 0;
let playerHP = 0;
let bossAttackEnabled = false;
let busy = false;
let battleFinished = false;
let encounterNumber = 0;
let merchantIndex = 0;
let skillCatalog = null;
let selectedSkill = null;
let cooldowns = new Map();
let brokenAttackIds = new Set();
let lastPlayerDamage = 0;
let skillUses = new Map();

const settings = JSON.parse(localStorage.getItem("yen_settings") || '{"effects":true,"music":true,"motion":false}');

function setMessage(text) { $("battle-message").textContent = text; }
function setPhaseLabel(text) { $("phase-label").textContent = text; }
function showFlash() {
  if (!settings.effects) return;
  const el = document.createElement("div");
  el.className = "flash-white";
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 700);
}
function shake() {
  if (!settings.effects) return;
  const game = $("game");
  game.classList.remove("shake-screen");
  void game.offsetWidth;
  game.classList.add("shake-screen");
}
function setBackground(path, fallback) {
  document.body.style.backgroundRepeat = "no-repeat";
  document.body.style.backgroundSize = "cover";
  document.body.style.backgroundPosition = "center center";
  document.body.style.backgroundAttachment = "fixed";
  document.body.style.backgroundImage = fallback || "radial-gradient(ellipse at 50% 0%,#17243d,#090d17 45%,#05060b)";
  if (!path) return;
  const image = new Image();
  image.onload = () => {
    document.body.style.backgroundRepeat = "no-repeat";
    document.body.style.backgroundSize = "cover";
    document.body.style.backgroundPosition = "center center";
    document.body.style.backgroundAttachment = "fixed";
    document.body.style.backgroundImage = `linear-gradient(#03050a99,#03040ae6),url("${path}")`;
  };
  image.onerror = () => console.warn("Background asset could not load:", path);
  image.src = path;
}

/* Never fade character art because an asset fails. */
function setCharacter(id, path) {
  const el = $(id);
  if (!el) return;
  el.style.opacity = "1";
  el.style.visibility = "visible";
  el.onerror = () => {
    el.style.opacity = "1";
    el.style.visibility = "visible";
    console.warn("Character asset could not load:", path);
  };
  el.src = path;
}

function playAudio(src, volume=.7, restart=true, waitForEnd=false) {
  if (!settings.music || !src) return Promise.resolve();
  const audio = new Audio(src);
  audio.volume = volume;
  if (restart) audio.currentTime = 0;
  document.body.appendChild(audio);
  return new Promise(resolve => {
    let finished = false;
    const finish = () => { if (finished) return; finished=true; audio.remove(); resolve(); };
    audio.addEventListener("ended", finish, {once:true});
    audio.addEventListener("error", finish, {once:true});
    audio.play().catch(finish);
    if (!waitForEnd) setTimeout(finish, 180);
  });
}

function showSaveWarning(message, isError=true) {
  if (isError) playUiSound("notification-sound");
  let toast = $("yen-save-warning");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "yen-save-warning";
    toast.className = "yen-save-warning";
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.style.display = "block";
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.style.display="none", 2800);
}

/* Static account mode: nothing is written back to accounts.js. */
async function saveAccount() { return true; }

async function transition(fn) {
  const overlay = document.createElement("div");
  overlay.className = "fade-transition";
  document.body.appendChild(overlay);
  await wait(180);
  await fn();
  await wait(140);
  overlay.remove();
}

function showScreen(id) {
  document.querySelectorAll(".portal-screen,.portal-subscreen,.battle-screen").forEach(x => x.classList.add("hidden"));
  $(id)?.classList.remove("hidden");
  setPhaseLabel(id === "lobby-screen" ? "HUNTER LOBBY" : id === "merchant-screen" ? "MERCHANT // OPEN" : id === "helmet-screen" ? "HELMET // PRIVATE DEALER" : id === "helmet-shop-screen" ? "HELMET // KISHIN INVENTORY" : id === "start-screen" ? "WELCOME" : "YEN! // READY");
  if(id === "start-screen" || id === "lobby-screen") setBackground(CONFIG.background);
}

function updateWallet() {
  if (!account) return;
  $("wallet-dox").textContent = fmtDox(account.dox);
  $("battle-dox").textContent = fmtDox(account.dox);
}

function bossCard(boss) {
  const el = document.createElement("article");
  const locked = Boolean(boss.requiresDefeat && !account?.defeated?.[boss.requiresDefeat]);
  const isProfileBoss = Boolean(boss.profileFrame);
  const profileClass = isProfileBoss ? "profile-frame-card" : "";
  el.className = `boss-card ${profileClass} ${locked?"boss-locked":""} ${boss.id === "sea-predator" ? "sea-predator-card" : ""} ${boss.id === "henmercy" ? "henmercy-boss-card" : ""} ${boss.id === "starlylands" ? "starlylands-boss-card" : ""} ${boss.isVaseGateEvent ? "vase-gate-card" : ""}`;
  el.style.setProperty("--card-bg", `url("${boss.cardImage || boss.idle || "assets/vase-gate-event.svg"}")`);

  if (boss.isVaseGateEvent) {
    el.innerHTML = `<div class="boss-card-bg"></div>
      <div class="vase-gate-frame-wrap" aria-hidden="true"><img src="${boss.profileFrame}" alt=""></div>
      <div class="boss-card-badge">EVENT // RANDOM KISHIN</div>
      <div class="vase-gate-core"><div class="vase-gate-symbol">✦</div><div class="vase-gate-label">THE VASE GATE</div><div class="vase-gate-sub">ENTER TO RECEIVE A TARGET</div></div>
      <div class="boss-card-info"><div class="stars">${boss.eventChanceText}</div><h2>${boss.name}</h2><p>${boss.title}</p></div>`;
  } else if (isProfileBoss) {
    // Profile-frame bosses keep the normal clickable card, while the supplied
    // artwork sits OUTSIDE the card as an ornamental profile frame.
    el.innerHTML = `<div class="boss-card-bg"></div>
      <div class="profile-frame-wrap" aria-hidden="true"><img class="profile-card-frame" src="${boss.profileFrame}" alt=""></div>
      <div class="boss-card-badge">${locked?"LOCKED // DEFEAT "+String(boss.requiresDefeat).toUpperCase():"BOSS // "+String(boss.stars).padStart(2,"0")+" ★"}</div>
      <img class="boss-card-art profile-card-character" src="${boss.idle}" alt="${boss.name} idle">
      <div class="boss-card-info"><div class="stars">${"★".repeat(8)} ${boss.stars} STARS</div><h2>${boss.name}</h2><p>${boss.title} // REWARD ${fmtDox(boss.reward)} DOX</p><div class="target-details"><span><i>VITALITY</i><b>${fmtDox(boss.maxHP)} HP</b></span><span><i>STATUS</i><b>READY TO FIGHT</b></span></div></div>`;
  } else {
    el.innerHTML = `<div class="boss-card-bg"></div>
      <div class="boss-card-badge">${locked?"LOCKED // DEFEAT "+String(boss.requiresDefeat).toUpperCase():"BOSS // "+String(boss.stars).padStart(2,"0")+" ★"}</div>
      <img class="boss-card-art" src="${boss.idle}" alt="${boss.name} idle">
      <div class="boss-card-info"><div class="stars">${"★".repeat(Math.min(8,Math.ceil(boss.stars/10)))} ${boss.stars} STARS</div><h2>${boss.name}</h2><p>${boss.title} // REWARD ${fmtDox(boss.reward)} DOX</p><div class="target-details"><span><i>VITALITY</i><b>${fmtDox(boss.maxHP)} HP</b></span><span><i>STATUS</i><b>READY TO FIGHT</b></span></div></div>`;
  }

  el.addEventListener("click", async () => {
    if (locked) { showSaveWarning(`DEFEAT ${String(boss.requiresDefeat).toUpperCase()} TO UNLOCK THIS BOSS.`); return; }
    if (boss.isVaseGateEvent) {
      await startVaseGateEvent();
      return;
    }
    askBoss(boss);
  });
  return el;
}

function renderLobby() {
  $("boss-music").pause();
  document.body.classList.remove("azael-domain");
  setBackground(CONFIG.background);
  updateWallet();
  const list = $("boss-list");
  list.innerHTML = "";
  const gauntletBossIds = new Set(["vaelor", "draven-alucard", "aurelius"]);
  const lobbyBosses = Object.values(CONFIG.bosses).sort((a, b) => {
    const aGauntlet = gauntletBossIds.has(String(a.id));
    const bGauntlet = gauntletBossIds.has(String(b.id));
    return Number(aGauntlet) - Number(bGauntlet);
  });
  lobbyBosses.forEach(boss => {
    if (boss.hiddenFromLobby) return;
    list.appendChild(bossCard(boss));
  });
  const merchant = document.createElement("article");
  merchant.className = "boss-card merchant-lobby-card";
  const swordCount=Array.isArray(CONFIG.merchant.skills)?CONFIG.merchant.skills.filter(skill=>skill.sword).length:0;
  merchant.innerHTML = `<div class="boss-card-bg" style="background-image:url('${CONFIG.merchant.background}')"></div><div class="boss-card-badge">MERCHANT // SAFE</div><img class="boss-card-art" src="${CONFIG.merchant.image}" alt="Merchant"><div class="boss-card-info"><div class="stars">${swordCount} TANK-BREAKING SWORDS IN STOCK</div><h2>MERCHANT</h2><p>NO THREAT // CUSTOM DIALOGUE // SKILL VAULT</p></div>`;
  merchant.addEventListener("click", async () => { await transition(() => showScreen("merchant-screen")); openMerchant(); });
  list.appendChild(merchant);

  const helmetCfg = window.YEN_HELMET;
  if (helmetCfg) {
    const helmet = document.createElement("article");
    helmet.className = "boss-card helmet-lobby-card";
    helmet.innerHTML = `<div class="boss-card-bg" style="background-image:url(\'${helmetCfg.background}\')"></div><div class="boss-card-badge">MERCHANT // KISHIN DEALER</div><img class="boss-card-art" src="${helmetCfg.image}" alt="Helmet"><div class="boss-card-info"><div class="stars">PRIVATE KISHIN INVENTORY // EXTREME DOX</div><h2>HELMET</h2><p>FINEST KISHINS // CUSTOM TARGET SKILLS</p></div>`;
    helmet.addEventListener("click", async () => { await transition(() => showScreen("helmet-screen")); openHelmet(); });
    list.appendChild(helmet);
  }

}

function askBoss(boss) {
  pendingBoss = boss;
  $("confirm-title").textContent = `FIGHT ${boss.name}?`;
  $("confirm-copy").textContent = `Are you sure you want to fight ${boss.name}? It has ${boss.stars} stars.`;
  $("confirm-screen").classList.remove("hidden");
  playUiSound("notification-sound");
}

async function startVaseGateEvent() {
  const cfg = window.YEN_VASE_GATE;
  if (!cfg) return;
  busy = true;
  const pool = Object.values(CONFIG.bosses).filter(b => cfg.commonTargets.includes(b.id));
  const rareRoll = Math.random() * 100;
  let target;
  if (rareRoll < cfg.rareOneChance) target = CONFIG.bosses[cfg.rareOneId];
  else if (rareRoll < cfg.rareOneChance + cfg.rareTwoChance) target = CONFIG.bosses[cfg.rareTwoId];
  else target = pool[Math.floor(Math.random() * pool.length)];
  if (!target) { busy = false; return; }

  const overlay = document.createElement("div");
  overlay.className = "vase-gate-reveal";
  overlay.innerHTML = `<div class="vase-gate-reveal-ring"></div><div class="vase-gate-reveal-kicker">THE VASE GATE EVENT</div><div class="vase-gate-reveal-title">TARGET ACQUIRED</div><div class="vase-gate-reveal-name">${target.name}</div><div class="vase-gate-reveal-sub">${target.id === cfg.rareOneId || target.id === cfg.rareTwoId ? "✦ RARE KISHIN // 2% TARGET" : "COMMON KISHIN TARGET"}</div>`;
  document.body.appendChild(overlay);
  setBackground(cfg.background);
  await wait(650);
  overlay.classList.add("revealing");
  await wait(1700);
  overlay.classList.add("result-out");
  await wait(650);
  overlay.remove();
  await transition(() => startBattle(target));
}

/* ------------------------- ACCOUNTS ------------------------- */
async function registerOrLogin() {
  const username = $("auth-username").value.trim();
  const password = $("auth-password").value;
  $("auth-status").textContent = "";
  const accounts = Array.isArray(window.YEN_ACCOUNTS) ? window.YEN_ACCOUNTS : [];
  const found = accounts.find(a => String(a.username || "").trim().toLowerCase() === username.toLowerCase() && String(a.password ?? "") === password);

  if (!found) {
    $("auth-status").textContent = accounts.length ? "That username or password is incorrect." : "No accounts are configured yet. Add an account in accounts.js first.";
    playUiSound("notification-sound");
    return;
  }

  account = {
    username: String(found.username),
    dox: toDox(found.dox),
    defeated: {...(found.defeated||{}),...(readAccountStorage("defeated",{},found.username)||{})},
    ownedSkills: Array.isArray(found.ownedSkills) ? found.ownedSkills.map(String) : [],
    attacks: Array.isArray(found.attacks) ? found.attacks.map((a,i) => ({
      id: String(a.id || `custom-${i}`),
      name: String(a.name || `CUSTOM ATTACK ${i+1}`),
      power: Math.max(1, Math.floor(Number(a.power) || 10000)),
      rarity: String(a.rarity || "CUSTOM"),
      color: String(a.color || "#ff5573"),
      description: String(a.description || "A custom account-only attack."),
      enchanted: Boolean(a.enchanted)
    })) : [],
    potions: found.potions && typeof found.potions === "object" ? Object.fromEntries(Object.entries(found.potions).map(([k,v])=>[k,Math.min(Number.MAX_SAFE_INTEGER,Math.max(0,Math.floor(Number(v)||0)))])) : {},
    badges: readAccountStorage("badges",[],found.username)
  };
  account.defeated=account.defeated||{};
  account.potions.shield=Math.max(Number(account.potions.shield)||0,Number(readAccountStorage("shield-potions",0))||0);
  account.gauntletSoulDamageMultiplier=Math.max(1,Number(readAccountStorage("gauntlet-damage",1))||1);

  if (account.ownedSkills.some(value => String(value).trim().toLowerCase() === "jorkaprime")) {
    ["jorkaprime", "jorkaprime-crown-split", "jorkaprime-horizon-ruin", "jorkaprime-last-reason"].forEach(id => {
      if (!account.ownedSkills.includes(id)) account.ownedSkills.push(id);
    });
  }
  const ownedHelmetKishins=new Set(account.ownedSkills.map(String));
  (window.YEN_HELMET?.targets||[]).forEach(target=>{
    if(!ownedHelmetKishins.has(String(target.id))||!Array.isArray(target.skillIds))return;
    target.skillIds.forEach(id=>{
      if(!account.ownedSkills.includes(id))account.ownedSkills.push(id);
    });
  });

  await transition(() => showScreen("lobby-screen"));
  renderLobby();
}
$("auth-form").addEventListener("submit", e => { e.preventDefault(); registerOrLogin(); });

document.querySelectorAll("[data-screen]").forEach(button => button.addEventListener("click", async () => {
  const id = button.dataset.screen;
  if (id === "lobby-screen" && !account) { showScreen("auth-screen"); return; }
  await transition(() => showScreen(id));
  if (id === "merchant-screen") openMerchant();
  if (id === "lobby-screen") renderLobby();
}));

document.addEventListener("click", event => {
  if (event.target instanceof Element && event.target.closest("button:not(:disabled),[role='button'],.boss-card,.kishin-shop-card,.skill-card,.potion-card")) {
    playUiSound("click-sound");
  }
}, true);

$("brand-home").addEventListener("click", async e => {
  e.preventDefault();
  if (account) { await transition(() => showScreen("lobby-screen")); renderLobby(); }
  else showScreen("start-screen");
});
$("logout-button").addEventListener("click", async () => {
  account = null;
  await transition(() => showScreen("start-screen"));
});

/* ------------------------- HELMET // KISHIN DEALER ------------------------- */
let helmetIndex = 0;
function helmetLine(line){ return String(line||"").replace("${PLAYER}", account?.username || "HUNTER"); }
function openHelmet(){
  helmetIndex = 0;
  $("helmet-line").textContent = helmetLine(window.YEN_HELMET.lines[0]);
  $("helmet-sub").textContent = window.YEN_HELMET.subLines[0] || "";
  $("helmet-dialog-count").textContent = `01 / ${String(window.YEN_HELMET.lines.length).padStart(2,"0")}`;
  $("helmet-next").classList.remove("hidden");
  $("helmet-choice").classList.add("hidden");
  setCharacter("helmet-card-art", window.YEN_HELMET.image);
  setBackground(window.YEN_HELMET.background);
}
function openHelmetShop(){
  showScreen("helmet-shop-screen");
  setBackground(window.YEN_HELMET.shopBackground || CONFIG.background);
  updateWallet();
  $("helmet-wallet-dox").textContent = fmtDox(account.dox);
  renderHelmetShop();
}
function renderHelmetShop(){
  const grid=$("kishin-shop-grid"); if(!grid) return;
  grid.innerHTML="";
  const targets=Array.isArray(window.YEN_HELMET?.targets)?window.YEN_HELMET.targets:[];
  targets.forEach(skill=>{
    const owned=isSkillOwned(skill);
    const offSale=Boolean(skill.offSale);
    const locked=Boolean(skill.requiresDefeat&&!account.defeated?.[skill.requiresDefeat]);
    const card=document.createElement("article");
    card.className=`kishin-shop-card ${owned?"owned":""} ${offSale?"off-sale":""} ${locked?"kishin-locked":""} ${skill.id==="k-z-x"?"kzx-kishin-card":""} ${skill.id==="jorkaprime"?"jorkaprime-card":""} ${skill.id==="henmercy"?"henmercy-kishin-card":""} ${skill.id==="starlylands"?"starlylands-kishin-card":""} ${skill.id==="sea-predator-kishin"?"sea-predator-kishin-card":""} ${skill.id==="unconscious-singer"?"unconscious-singer-kishin-card":""} ${skill.id==="king-and-hell"?"king-and-hell-kishin-card":""} ${skill.id==="oculumbra"?"oculumbra-kishin-card":""}`;
    card.style.setProperty("--kishin-color", skill.color || "#fff");
    const lockedText=locked?`DEFEAT ${String(skill.requiresDefeat).toUpperCase()} FIRST`:"";
    card.innerHTML=`<div class="kishin-card-art-wrap"><img src="${skill.image}" alt="${skill.name}"></div><div class="kishin-card-top"><span>${skill.rarity}</span><span>${owned?"OWNED":offSale?"OFF-SALE":locked?"LOCKED":"KISHIN"}</span></div><div class="kishin-card-name-top">${skill.name}</div><div class="kishin-card-body"><h2>${skill.name}</h2><p>${skill.bio}</p><div class="kishin-card-effect">${skill.shopEffect}</div><div class="kishin-card-bottom"><strong>${owned?"ALREADY OWNED":offSale?"NOT CURRENTLY SOLD":locked?lockedText:fmtDox(skill.cost)+" DOX"}</strong><button class="kishin-buy" ${owned||offSale||locked||account.dox<toDox(skill.cost)?"disabled":""}>${owned?"OWNED":offSale?"OFF-SALE":locked?"LOCKED":account.dox<toDox(skill.cost)?"NOT ENOUGH DOX":"BUY KISHIN"}</button></div></div>`;
    card.querySelector(".kishin-buy").onclick=async(e)=>{
      e.stopPropagation();
      if(owned) return;
      if(locked){showSaveWarning(lockedText);return;}
      const cost=toDox(skill.cost);
      if(account.dox<cost){showSaveWarning("NOT ENOUGH DOX FOR THIS KISHIN.");return;}
      account.dox-=cost;
      account.ownedSkills=Array.isArray(account.ownedSkills)?account.ownedSkills:[];
      const acquiredSkills=Array.isArray(skill.skillIds)
        ? [skill.id,...skill.skillIds]
        : skill.id==="henmercy"
        ? ["henmercy","henmercy-mercy","henmercy-cards-wish","henmercy-nornos-mask","henmercy-hell-arrived"]
        : [skill.id];
      acquiredSkills.forEach(id=>{
        if(!account.ownedSkills.some(v=>String(v)===String(id))) account.ownedSkills.push(id);
      });
      await saveAccount(); updateWallet(); $("helmet-wallet-dox").textContent=fmtDox(account.dox); renderHelmetShop();
      showSaveWarning(`${skill.name} ADDED TO YOUR SKILLS.`, false);
    };
    grid.appendChild(card);
  });
}
$("helmet-next")?.addEventListener("click",()=>{
  helmetIndex++;
  if(helmetIndex < window.YEN_HELMET.lines.length){
    $("helmet-line").textContent=helmetLine(window.YEN_HELMET.lines[helmetIndex]);
    $("helmet-sub").textContent=window.YEN_HELMET.subLines[helmetIndex] || "";
    $("helmet-dialog-count").textContent=`${String(helmetIndex+1).padStart(2,"0")} / ${String(window.YEN_HELMET.lines.length).padStart(2,"0")}`;
    if(helmetIndex===window.YEN_HELMET.lines.length-1){$("helmet-next").classList.add("hidden");$("helmet-choice").classList.remove("hidden");}
  }
});
$("helmet-yes")?.addEventListener("click",async()=>{
  const white=document.createElement("div"); white.className="helmet-white-transition"; document.body.appendChild(white);
  await wait(520); openHelmetShop(); await wait(420); white.classList.add("out"); await wait(420); white.remove();
});
$("helmet-no")?.addEventListener("click",async()=>{await transition(()=>{showScreen("lobby-screen");renderLobby();});});
$("helmet-shop-back")?.addEventListener("click",async()=>{await transition(()=>{showScreen("lobby-screen");renderLobby();});});

/* ------------------------- MERCHANT ------------------------- */
function buildSkillCatalog() {
  const main = Array.isArray(window.YEN_MERCHANT?.skills) ? window.YEN_MERCHANT.skills : [];
  const special = Array.isArray(window.YEN_SPECIAL_SKILLS) ? window.YEN_SPECIAL_SKILLS.filter(s=>s.shopVisible) : [];
  return [...main, ...special].sort((a,b)=>Number(Boolean(b.shopTop))-Number(Boolean(a.shopTop)));
}
const POTIONS = Array.isArray(window.YEN_MERCHANT?.potions) ? window.YEN_MERCHANT.potions : [];

function isSkillOwned(skill, owned=account?.ownedSkills||[]) {
  return owned.some(value => String(value) === String(skill.id) || String(value).trim().toLowerCase() === String(skill.name).trim().toLowerCase());
}
function allConfiguredSkills() {
  const main = Array.isArray(window.YEN_MERCHANT?.skills) ? window.YEN_MERCHANT.skills : [];
  const special = Array.isArray(window.YEN_SPECIAL_SKILLS) ? window.YEN_SPECIAL_SKILLS : [];
  return [...main, ...special];
}
function findConfiguredSkill(value) {
  const key = String(value).trim();
  const catalog = allConfiguredSkills();
  return catalog.find(skill => String(skill.id) === key) || catalog.find(skill => String(skill.name||"").trim().toLowerCase() === key.toLowerCase()) || null;
}
function renderPotions() {
  const grid = $("potion-grid");
  if (!grid || !account) return;
  grid.innerHTML = "";
  account.potions = account.potions || {};
  POTIONS.forEach(potion => {
    const count = Number(account.potions[potion.id] || 0);
    const el = document.createElement("article");
    el.className = "potion-card";
    el.innerHTML = `<span class="potion-owned">OWNED: ${count}</span><div class="skill-rarity">HEALING // CONSUMABLE</div><h3>${potion.name}</h3><p>${potion.description}</p><div class="potion-price">${fmtDox(potion.cost)} DOX</div>`;
    el.onclick = async () => {
      if (account.dox < BigInt(potion.cost)) { showSaveWarning("NOT ENOUGH DOX FOR THIS POTION."); return; }
      account.dox -= BigInt(potion.cost);
      account.potions[potion.id] = count + 1;
      if(potion.id==="shield")writeAccountStorage("shield-potions",account.potions.shield);
      await saveAccount();
      updateWallet();
      renderPotions();
      showSaveWarning(`${potion.name} PURCHASED.`,false);
    };
    grid.appendChild(el);
  });
}
function openMerchant() {
  merchantIndex = 0;
  $("merchant-line").textContent = CONFIG.merchant.lines[0];
  $("merchant-dialog-count").textContent = "01 / 50";
  $("merchant-subline").textContent = "I've got something that'll make your next fight considerably less fair.";
  setCharacter("merchant-image",CONFIG.merchant.image);
  setBackground(CONFIG.merchant.background);
  if (settings.music) {
    const music = $("boss-music"); music.src=CONFIG.merchant.music; music.loop=true; music.volume=.4; music.play().catch(()=>{});
  }
  $("skill-shop").classList.add("hidden");
}
$("merchant-next").addEventListener("click", () => {
  merchantIndex = (merchantIndex + 1) % CONFIG.merchant.lines.length;
  $("merchant-line").textContent = CONFIG.merchant.lines[merchantIndex];
  $("merchant-dialog-count").textContent = `${String(merchantIndex+1).padStart(2,"0")} / 50`;
  $("merchant-subline").textContent = merchantIndex===49 ? "That's all fifty. The vault is yours. Pick your weapon." : merchantIndex%3===0 ? "The vault is still open. Pick something brutal." : "I've got 100 blades that'll make a boss regret meeting you.";
  if (merchantIndex===49) { buildSkillCatalog(); $("skill-shop").classList.remove("hidden"); renderSkills(); }
});
$("open-shop").addEventListener("click", () => { buildSkillCatalog(); $("skill-shop").classList.remove("hidden"); renderSkills(); });
$("skill-search").addEventListener("input", renderSkills);
$("skill-load-more").addEventListener("click",()=>{
  const query=$("skill-search").value.trim().toLowerCase();
  const filtered=buildSkillCatalog().filter(s=>!query||`${s.name} ${s.rarity} ${s.description}`.toLowerCase().includes(query));
  const start=document.querySelectorAll("#skill-grid .skill-card").length;
  const next=filtered.slice(start,start+180);
  const grid=$("skill-grid");
  next.forEach(skill=>grid.appendChild(createSkillCard(skill)));
  renderSkillsStatus();
});
function renderSkillsStatus(){
  const query=$("skill-search").value.trim().toLowerCase();
  const filtered=buildSkillCatalog().filter(s=>!query||`${s.name} ${s.rarity} ${s.description}`.toLowerCase().includes(query));
  const shown=document.querySelectorAll("#skill-grid .skill-card").length;
  $("skill-catalog-status").textContent=`SHOWING ${shown.toLocaleString()} OF ${filtered.length.toLocaleString()} MATCHING SKILLS`;
  $("skill-load-more").classList.toggle("hidden",shown>=filtered.length);
}
function createSkillCard(skill) {
  const owned=isSkillOwned(skill),el=document.createElement("article");
  el.className=`skill-card ${skill.enchanted?"enchanted":""} ${skill.curseEnchanted?"curse-enchanted":""} ${skill.sword?"sword-stock":""} ${skill.shopTop?"shop-featured":""} ${owned?"owned":""} ${skill.rewardOnly?"reward-only":""}`;
  el.style.setProperty("--rarity",skill.color);
  const enchantedLabel=skill.curseEnchanted?" // ☠ CURSE ENCHANTED":skill.enchanted?" // ✦ ENCHANTED":"";
  const status=owned?(skill.offSale?"OWNED // OFF-SALE":"OWNED"):skill.offSale?"OFF-SALE":skill.rewardOnly?"BOSS REWARD":"";
  el.innerHTML=`<div class="skill-rarity">${skill.rarity}${enchantedLabel}</div>${status?`<span class="owned-tag">${status}</span>`:""}<h3>${skill.name}</h3><p>${skill.description}</p><div class="skill-price">${owned?(skill.offSale?"OWNED // OFF-SALE":"ALREADY OWNED"):skill.offSale?"OFF-SALE":skill.rewardOnly?"DEFEAT SEA PREDATOR":fmtDox(skill.cost)+" DOX"}</div>`;
  el.addEventListener("click",()=>openSkillDetail(skill));
  return el;
}

function renderSkills() {
  renderPotions();
  const query = $("skill-search").value.trim().toLowerCase();
  const catalog=buildSkillCatalog();
  const filtered=catalog.filter(s => !query || `${s.name} ${s.rarity} ${s.description}`.toLowerCase().includes(query));
  const skills=filtered.slice(0,180);
  const grid = $("skill-grid");
  grid.innerHTML = "";
  $("skill-catalog-count").textContent=`// ${catalog.length.toLocaleString()} ITEMS`;
  $("merchant-skill-count").textContent=`${catalog.length.toLocaleString()} SKILLS IN STOCK`;
  $("skill-catalog-status").textContent=`SHOWING ${skills.length.toLocaleString()} OF ${filtered.length.toLocaleString()} MATCHING SKILLS`;
  skills.forEach(skill=>grid.appendChild(createSkillCard(skill)));
  $("skill-load-more").classList.toggle("hidden",skills.length>=filtered.length);
}
function openSkillDetail(skill, shop="main") {
  selectedSkill = skill;
  const wrap = document.createElement("div");
  wrap.className = "skill-detail";
  const owned = isSkillOwned(skill);
  const cost = BigInt(skill.cost);
  const unavailable=Boolean(skill.rewardOnly||skill.offSale);
  const unavailableLabel=skill.offSale?"OFF-SALE":"BOSS REWARD ONLY";
  const enchantedLabel=skill.curseEnchanted?" // ☠ CURSE ENCHANTED":skill.enchanted?" // ✦ ENCHANTED":"";
  wrap.innerHTML = `<div class="skill-detail-card ${skill.enchanted?"enchanted":""} ${skill.curseEnchanted?"curse-enchanted":""} ${skill.sword?"sword-stock":""} ${skill.shopTop?"shop-featured":""}"><div class="skill-rarity" style="--rarity:${skill.color}">${skill.rarity}${enchantedLabel}</div><h2>${skill.name}</h2><p>${skill.description}</p><div class="detail-price">${owned?(skill.offSale?"OWNED // OFF-SALE":"OWNED"):unavailable?unavailableLabel:"COST: "+fmtDox(cost)+" DOX"}</div><div class="skill-detail-actions"><button class="menu-button primary" id="skill-buy" ${owned||unavailable||account.dox<cost?"disabled":""}>${owned?"OWNED":unavailable?unavailableLabel:account.dox<cost?"NOT ENOUGH DOX":"BUY SKILL"}</button><button class="menu-button" id="skill-close">CLOSE</button></div></div>`;
  document.body.appendChild(wrap);
  $("skill-close").onclick = () => wrap.remove();
  if (!owned && !unavailable && account.dox >= cost) {
    $("skill-buy").onclick = async () => {
      account.dox -= cost;
      account.ownedSkills.push(skill.id);
      await saveAccount();
      updateWallet();
      wrap.remove();
      renderSkills();
    };
  }
}

/* ------------------------- BATTLE ENGINE ------------------------- */
function getBossHook(name) { return currentBoss?.hooks?.[name]; }
function createBossState(boss) { return boss.hooks?.createState ? boss.hooks.createState() : {}; }

function resetBattle(boss) {
  if (currentBoss?.hooks?.cleanup && currentBossState) currentBoss.hooks.cleanup(ctxForBoss());
  currentBoss = boss;
  currentBossState = createBossState(boss);
  const shieldCharges=Math.max(0,Number(account?.potions?.shield)||0);
  const shieldBonus=shieldCharges*1000000;
  currentBossState.shieldBonus=shieldBonus;
  currentBossState.playerMaxHP=boss.playerMaxHP+shieldBonus;
  if(shieldCharges){
    account.potions.shield=0;
    writeAccountStorage("shield-potions",0);
  }
  const brokenMatches=readAccountStorage("aurelius-broken-attacks",{});
  Object.entries(brokenMatches||{}).forEach(([key,matches])=>{
    const remaining=Math.max(0,Number(matches)||0)-1;
    if(remaining>0)brokenMatches[key]=remaining;
    else delete brokenMatches[key];
  });
  writeAccountStorage("aurelius-broken-attacks",brokenMatches||{});
  currentBossState.brokenAttackMatches=brokenMatches||{};
  bossHP = boss.maxHP;
  bossShield = boss.shield || 0;
  playerHP = currentBossState.playerMaxHP;
  bossAttackEnabled = false;
  battleFinished = false;
  busy = false;
  cooldowns = new Map();
  brokenAttackIds = new Set();
  lastPlayerDamage = 0;
  skillUses = new Map();
  document.body.classList.remove("azael-domain");
  document.querySelector(".domain-timer")?.remove();
}
let currentBossState = {};

function attackFromBase(base, key) {
  return {type:"base", key, name:base[0], min:base[1], max:base[2], messages:base[3] || ["The attack lands."], source:base};
}
function attackFromSkill(skill) {
  const special = Boolean(skill.skillHandler || skill.special);
  return {type:"skill", key:`skill:${skill.id}`, name:skill.name,
    min:Math.round(Number(skill.power||0)*.75), max:Math.round(Number(skill.power||0)*1.2),
    messages:special ? [`${skill.name} activates its dedicated technique.`,`The special skill effect tears across ${currentBoss.name}.`,`${skill.name} hits with its own combat behavior.`] : [`${skill.name} strikes ${currentBoss.name}.`,`The ${String(skill.rarity||"skill").toLowerCase()} skill tears into the boss.`,`Your purchased skill lands.`],
    source:skill, power:skill.power};
}
function attackFromCustom(attack) {
  return {type:"custom", key:`custom:${attack.id}`, name:attack.name, min:Math.round(attack.power*.75), max:Math.round(attack.power*1.2), messages:[`${attack.name} tears into ${currentBoss.name}.`,attack.description,"The custom attack lands with brutal force."], source:attack, power:attack.power};
}
function buildAttackButtons() {
  const grid = $("attack-grid");
  grid.classList.remove("finishing-state");
  if (!currentBossState.empress) grid.classList.remove("empress-state");
  grid.innerHTML = "";

  currentBoss.playerAttacks.forEach((base,index) => addAttackButton(attackFromBase(base,`base:${index}`)));

  const ownedSkills = account?.ownedSkills || [];
  const resolved = [...new Map(ownedSkills.map(findConfiguredSkill).filter(Boolean).map(skill=>[skill.id,skill])).values()];
  resolved.forEach(skill => addAttackButton(attackFromSkill(skill)));

  (account?.attacks || []).forEach(attack => addAttackButton(attackFromCustom(attack)));

  Object.entries(account?.potions || {}).forEach(([id,count]) => {
    const potion = POTIONS.find(x=>x.id===id);
    if (!potion || potion.autoUse || Number(count)<=0) return;
    if(currentBoss?.id==="aurelius"&&currentBossState.healingDisabled&&potion.heal)return;
    const button = document.createElement("button");
    button.className = "attack-button potion-button";
    button.dataset.potionId = potion.id;
    button.textContent = `${potion.name} x${count}`;
    button.title = potion.description;
    button.onclick = () => usePotion(potion.id);
    grid.appendChild(button);
  });

  updateHP();
}
function addAttackButton(attack) {
  const button = document.createElement("button");
  button.className = `attack-button ${attack.type!=="base"?"owned-skill":""} ${attack.source?.enchanted?"enchanted-skill":""} ${attack.source?.curseEnchanted?"curse-enchanted-skill":""} ${attack.source?.special === "rainbow-sword" ? "rainbow-sword-button" : ""} ${attack.source?.special === "trident-of-co-op" ? "trident-coop-button" : ""} ${attack.source?.special === "deathsringer" ? "deathsringer-button" : ""} ${attack.source?.special === "helmet-kishin" ? `helmet-kishin-button ${attack.source.id}` : ""}`;
  if (currentBossState.introLocked) {
    button.classList.add("battle-locked");
    button.disabled = true;
    button.setAttribute("aria-label", `${attack.name} locked during Aethelgard's introduction`);
  }
  button.dataset.attackKey = attack.key;
  if(attack.source?.ignoreAureliusCurse)button.dataset.ignoreAureliusCurse="true";
  if (attack.source?.imageId && attack.source?.image) {
    const img=document.createElement("img"); img.className="attack-button-image"; img.src=attack.source.image; img.alt="";
    button.appendChild(img);
    const label=document.createElement("span"); label.className="attack-button-label"; label.textContent=attack.name; button.appendChild(label);
  } else { button.textContent = attack.name; }
  const brokenMatches=Number(currentBossState.brokenAttackMatches?.[attack.key])||0;
  button.title = brokenMatches>0?`${attack.name} // SHATTERED FOR ${brokenMatches} MORE MATCH${brokenMatches===1?"":"ES"}`:(attack.source?.description || attack.name);
  if (attack.source?.color) button.style.setProperty("--rarity",attack.source.color);
  const ignoresAureliusCurse=currentBoss?.id==="aurelius"&&attack.source?.ignoreAureliusCurse;
  if (brokenMatches>0&&!ignoresAureliusCurse) { button.disabled=true; button.classList.add("aurelius-button-broken"); }
  if (brokenAttackIds.has(attack.key)&&!ignoresAureliusCurse) { button.disabled=true; button.classList.add("broken"); }
  button.onclick = () => usePlayerAttack(attack);
  document.getElementById("attack-grid").appendChild(button);
}
function getAttackKey(button) { return button.dataset.attackKey || button.dataset.skillId || button.dataset.customAttack || null; }
function markBroken(key) { if(key!=null) brokenAttackIds.add(String(key)); }
function updateCooldowns() {
  const now = Date.now();
  document.querySelectorAll("#attack-grid .attack-button[data-attack-key]").forEach(button => {
    const key = button.dataset.attackKey;
    const until = cooldowns.get(key);
    if (until && until > now) {
      button.disabled=true;
      button.classList.add("skill-cooldown");
      button.dataset.cooldown=`${Math.ceil((until-now)/1000)}s`;
    } else if (!brokenAttackIds.has(key) && !button.classList.contains("aurelius-button-broken")) {
      button.disabled=false;
      button.classList.remove("skill-cooldown");
      delete button.dataset.cooldown;
    }
  });
}
function cooldownAttack(attack, ms) {
  if (!attack?.key) return;
  cooldowns.set(attack.key,Date.now()+ms);
  updateCooldowns();
}
function isCooling(attack) { return attack?.key && (cooldowns.get(attack.key)||0)>Date.now(); }
function getAttackKeyForObject(attack) { return attack?.key || null; }
function updateHP() {
  if (!currentBoss) return;
  const empress = Boolean(currentBossState.empress);
  const maxHP = empress ? currentBoss.empress.maxHP : currentBoss.maxHP;
  const hp = empress ? currentBossState.empressHP : bossHP;
  $("boss-hp-text").textContent = `${fmt(hp)} / ${fmt(maxHP)}`;
  $("boss-hp-fill").style.width = `${Math.max(0,hp/maxHP*100)}%`;
  $("boss-shield-fill").style.width = currentBoss.shield ? `${Math.max(0,bossShield/currentBoss.shield*100)}%` : "0%";
  $("boss-hp-percent").textContent = `${Math.ceil(Math.max(0,hp/maxHP*100))}%`;
  $("player-hp-text").textContent = fmt(playerHP);
  const playerMaxHP=Number(currentBossState.playerMaxHP||currentBoss.playerMaxHP);
  $("player-hp-fill").style.width = `${Math.max(0,playerHP/playerMaxHP*100)}%`;
  $("player-status-text").textContent = playerHP<playerMaxHP*.25 ? "SOUL CRITICAL" : "STILL STANDING";
  $("player-hp-text").nextElementSibling.textContent=`/ ${fmt(playerMaxHP)} HP`;
  updateWallet();
  const remaining = [...document.querySelectorAll("#attack-grid .attack-button:not(.potion-button):not(.broken):not(:disabled)")].length;
  const displayedRemaining=Number.isFinite(Number(currentBossState.attacksRemaining))?Math.max(0,Number(currentBossState.attacksRemaining)):remaining;
  $("player-attacks-remain").textContent = String(displayedRemaining).padStart(2,"0");
  $("attack-count").textContent = `${String(displayedRemaining).padStart(2,"0")} AVAILABLE`;
}
function applyBossDamage(damage,skipIncomingDamageHook=false) {
  let amount = Math.max(0,Number(damage)||0);
  const handler=currentBoss?.hooks?.applyIncomingDamage;
  if(!skipIncomingDamageHook&&handler&&handler.call(currentBoss.hooks,ctxForBoss(),amount))return;
  if (bossShield>0) { const absorbed=Math.min(bossShield,amount); bossShield-=absorbed; amount-=absorbed; }
  bossHP=Math.max(0,bossHP-amount);
}
function damagePlayer(amount) {
  const scaled=Math.round(Math.max(0,Number(amount)||0)*Math.max(1,Number(account?.gauntletSoulDamageMultiplier)||1));
  playerHP=Math.max(0,playerHP-scaled);
}
function attackToRange(attack) {
  if (attack.type === "base") return {min:attack.min,max:attack.max};
  return {min:Math.round(attack.power*.75),max:Math.round(attack.power*1.2)};
}

function ctxForBoss() {
  return {
    boss:{...currentBoss,playerMaxHP:Number(currentBossState.playerMaxHP||currentBoss.playerMaxHP)},
    state:currentBossState,
    get bossHP(){return bossHP;},
    set bossHP(v){bossHP=v;},
    get playerHP(){return playerHP;},
    set playerHP(v){playerHP=v;},
    get playerMaxHP(){return Number(currentBossState.playerMaxHP||currentBoss.playerMaxHP);},
    set playerMaxHP(v){currentBossState.playerMaxHP=Math.max(1,Number(v)||1);},
    get bossShield(){return bossShield;},
    set bossShield(v){bossShield=Math.max(0,Number(v)||0);},
    get gauntletSoulDamageMultiplier(){return Math.max(1,Number(account?.gauntletSoulDamageMultiplier)||1);},
    get busy(){return busy;},
    set busy(v){busy=v;},
    bossAttackEnabled:value=>{bossAttackEnabled=value;},
    setBusy:value=>{busy=value;},
    isBusy:()=>busy,
    wait,
    pick,
    randomInt,
    fmt,
    fmtDox,
    setMessage,
    setPhase:setPhaseLabel,
    setStatus:text=>$("boss-status-text").textContent=text,
    setBossName:text=>$("boss-name").textContent=text,
    setBossLevel:text=>$("boss-level").textContent=text,
    setBossKicker:text=>$("boss-kicker").textContent=text,
    setBossAura:className=>$("boss-aura").className=`boss-aura ${className||""}`,
    setBossNameClass:className=>$("boss-name").classList.add(className),
    clearBossNameClass:()=>$("boss-name").className="",
    setCharacter:path=>setCharacter("battle-boss",path),
    setBackground,
    showFlash,
    shake,
    addMessageClass:name=>$("battle-message").classList.add(name),
    removeMessageClass:name=>$("battle-message").classList.remove(name),
    updateHP,
    buildAttackButtons,
    getAttackKey,
    markBroken,
    damagePlayer,
    applyBossDamage,
    playAudio,
    playParryEffect,
    cooldownAttack,
    isCooling,
    attackToRange,
    completeVictory,
    transformBoss:async nextBoss=>{
      if(!nextBoss)throw new Error("Cannot transform into a missing boss.");
      const savedPlayerHP=playerHP;
      const savedPlayerMaxHP=Number(currentBossState.playerMaxHP||currentBoss.playerMaxHP);
      const savedShieldBonus=Number(currentBossState.shieldBonus)||0;
      currentBoss.hooks?.cleanup?.(ctxForBoss());
      currentBoss=nextBoss;
      currentBossState=createBossState(nextBoss);
      currentBossState.playerMaxHP=savedPlayerMaxHP;
      currentBossState.shieldBonus=savedShieldBonus;
      playerHP=savedPlayerHP;
      bossHP=nextBoss.maxHP;
      bossShield=nextBoss.shield||0;
      bossAttackEnabled=false;
      battleFinished=false;
      $("battle-screen").className=`battle-screen ${nextBoss.battleClass||""}`.trim();
      setBackground(nextBoss.battleBackground||CONFIG.background);
      setPhaseLabel(`PHASE ONE // ${nextBoss.name}`);
      setCharacter("battle-boss",nextBoss.fight);
      $("boss-name").textContent=nextBoss.name;
      $("boss-level").textContent=`${nextBoss.stars} ★`;
      $("boss-kicker").textContent=nextBoss.title;
      $("battle-title").textContent=nextBoss.battleTitle||"THE KING HAS AWAKENED";
      $("boss-name").className="";
      $("boss-aura").className="boss-aura";
      $("boss-hp-label").textContent=nextBoss.shield?"SHIELD // VITALITY":"ANCIENT SOUL SIGNATURE";
      $("boss-status-text").textContent="DORMANT POWER AWAKENED";
      buildAttackButtons();
      updateHP();
      setMessage(nextBoss.intro?.[0]||`${nextBoss.name} has entered the fight.`);
      if(settings.music){
        const music=$("boss-music");
        music.src=nextBoss.music;
        music.loop=true;
        music.volume=.6;
        music.play().catch(()=>{});
      }
      if(nextBoss.hooks?.onStart)await nextBoss.hooks.onStart(ctxForBoss());
      bossAttackEnabled=true;
      busy=false;
    },
    lose:showGameOver,
    getAttackKeyForObject,
    getAttackButtons:()=>[...document.querySelectorAll("#attack-grid .attack-button:not(.potion-button)")],
    getPlayerAttackButtons:()=>[...document.querySelectorAll("#attack-grid .attack-button:not(.potion-button):not(:disabled)")],
    deleteAttack:key=>{
      const button=[...document.querySelectorAll("#attack-grid [data-attack-key]")].find(el=>el.dataset.attackKey===key);
      if(button)button.remove();
    },
    breakAttackForMatches:(key,matches)=>{
      if(!key)return;
      currentBossState.brokenAttackMatches=currentBossState.brokenAttackMatches||{};
      currentBossState.brokenAttackMatches[key]=Math.max(Number(currentBossState.brokenAttackMatches[key])||0,Number(matches)||0);
      const saved=readAccountStorage("aurelius-broken-attacks",{});
      saved[key]=Math.max(Number(saved[key])||0,Number(matches)||0);
      writeAccountStorage("aurelius-broken-attacks",saved);
      const button=[...document.querySelectorAll("#attack-grid [data-attack-key]")].find(el=>el.dataset.attackKey===key);
      if(button){button.disabled=true;button.classList.add("aurelius-button-broken");button.title=`${button.textContent.trim()} // SHATTERED FOR ${matches} MATCHES`;}
    },
    setAttackSealed:(key,sealed)=>{
      const button=[...document.querySelectorAll("#attack-grid [data-attack-key]")].find(el=>el.dataset.attackKey===key);
      if(!button)return;
      button.classList.toggle("blood-sealed",Boolean(sealed));
      button.dataset.bloodSealed=sealed?"true":"false";
    },
    get lastPlayerDamage(){ return lastPlayerDamage; },
    get account(){ return account; },
    savePersistent:(key,value)=>writeAccountStorage(key,value),
    findSkill:value=>findConfiguredSkill(value),
    playSkillVFX:(attack,kill=false)=>playConfiguredSkillVFX(attack,kill)
  };
}

async function startBattle(boss) {
  busy=true;
  resetBattle(boss);
  encounterNumber++;
  $("encounter-count").textContent=String(encounterNumber).padStart(2,"0");
  showScreen("battle-screen");
  $("battle-screen").className = `battle-screen ${boss.battleClass || ""}`.trim();
  setBackground(boss.battleBackground || CONFIG.background);
  setPhaseLabel(`PHASE ONE // ${boss.name}`);
  setCharacter("battle-boss",boss.fight);
  $("boss-name").textContent=boss.name;
  $("boss-level").textContent=`${boss.stars} ★`;
  $("boss-kicker").textContent=boss.title;
  $("battle-title").textContent=boss.battleTitle || "THE KING HAS AWAKENED";
  $("boss-name").className="";
  $("boss-aura").className="boss-aura";
  $("boss-status-text").textContent="DORMANT POWER AWAKENED";
  $("boss-hp-label").textContent=boss.shield ? "SHIELD // VITALITY" : "ANCIENT SOUL SIGNATURE";
  buildAttackButtons();
  updateHP();
  setMessage(boss.intro.join(" "));
  if (settings.music) {
    const music=$("boss-music");
    music.src=boss.music;
    music.loop=true;
    music.volume=.6;
    music.play().catch(()=>{});
  }
  if (boss.hooks?.onStart) await boss.hooks.onStart(ctxForBoss());
  await wait(1500);
  if (boss.id === "argus") setMessage(boss.intro[0]);
  else if (boss.id === "azael") setMessage("Azael watches you. Something feels wrong.");
  else setMessage(`${boss.readyMessage || `${boss.name} watches you. Choose your attack.`}${currentBossState.shieldBonus?` SHIELD POTION // +${fmt(currentBossState.shieldBonus)} MAX HP.`:""}`);
  bossAttackEnabled=true;
  busy=false;
}

function playConfiguredSkillVFX(attack, kill=false) {
  const source=attack?.source || attack;
  // Dedicated skill scripts own their VFX. Do not accidentally give every
  // enchanted Merchant skills keep their own neutral VFX.
  if (source?.skillHandler) return;
  const klass=source?.vfxClass || (source?.enchanted ? "enchanted-skill-vfx" : null);
  if(!klass) return;
  const v=document.createElement("div");
  v.className=`configured-skill-vfx ${klass}${kill && source?.killEffect ? " skill-kill-vfx" : ""}`;
  v.style.setProperty("--rarity",source?.color||"#f6b4ff");
  document.body.appendChild(v);
  setTimeout(()=>v.remove(),kill ? 1500 : 900);
}
function playSkillBreakVFX() {
  const v=document.createElement("div");
  v.className="skill-break-vfx";
  document.body.appendChild(v);
  setTimeout(()=>v.remove(),1000);
}

async function maybeBreakTargetSkill(attack) {
  const chance=Number(attack?.source?.breakChance || 0);
  if(!chance || Math.random()>=chance) return false;
  const owned=Array.isArray(account?.ownedSkills) ? account.ownedSkills : [];
  const candidates=owned.map(v=>findConfiguredSkill(v)).filter(Boolean).filter(s=>!s.rewardOnly);
  if(!candidates.length) return false;
  const victim=candidates[Math.floor(Math.random()*candidates.length)];
  account.ownedSkills=owned.filter(v=>String(v)!==String(victim.id) && String(v).trim().toLowerCase()!==String(victim.name).trim().toLowerCase());
  playSkillBreakVFX();
  setMessage(`${attack.name} SHATTERS ${victim.name}. THAT SKILL HAS BEEN BROKEN.`);
  await saveAccount();
  buildAttackButtons();
  return true;
}

async function maybeBreakSpecialAttack(attack) {
  if (attack.source?.special !== "rainbow-sword") return false;
  if (Math.random() >= (attack.source.breakChance || 0.04)) return false;
  account.ownedSkills = (account.ownedSkills || []).filter(v => String(v) !== String(attack.source.id) && String(v).trim().toLowerCase() !== String(attack.source.name).trim().toLowerCase());
  markBroken(attack.key);
  const brokenButton = [...document.querySelectorAll("#attack-grid [data-attack-key]")].find(el => el.dataset.attackKey === attack.key);
  if (brokenButton) {
    brokenButton.classList.add("rainbow-sword-broken");
    setTimeout(() => brokenButton.remove(), 700);
  }
  setMessage("THE WIN CAN MAKE SWORD SHATTERS. It has vanished from your account.");
  await saveAccount();
  return true;
}

async function usePlayerAttack(attack) {
  if (busy || playerHP<=0 || battleFinished || !bossAttackEnabled) return;
  const ignoresAureliusCurse=currentBoss?.id==="aurelius"&&attack.source?.ignoreAureliusCurse;
  if ((!ignoresAureliusCurse&&(brokenAttackIds.has(attack.key) || Number(currentBossState.brokenAttackMatches?.[attack.key])>0)) || isCooling(attack)) return;
  busy=true;

  const sourceSkill = attack.source;
  const maxUses = Number(sourceSkill?.usesPerBattle || 0);
  const usesBefore=sourceSkill?.id?Number(skillUses.get(String(sourceSkill.id))||0):0;
  if (maxUses > 0) {
    if (usesBefore >= maxUses) { busy=false; return; }
    skillUses.set(String(sourceSkill.id), usesBefore + 1);
  }

  try {
  delete attack._seaReducedDamage;
  delete attack._nebulaFixedDamage;
  delete attack._aethelgardFixedDamage;
  const ctx=ctxForBoss();
  playConfiguredSkillVFX(attack,false);

  if (currentBossState.empress && currentBoss.hooks?.playerAttackDuringEmpress) {
    await currentBoss.hooks.playerAttackDuringEmpress(ctx,attack);
    await maybeBreakSpecialAttack(attack);
    busy=false;
    return;
  }

  if (!ignoresAureliusCurse&&currentBoss.hooks?.beforePlayerAttack) {
    const blocked=await currentBoss.hooks.beforePlayerAttack(ctx,attack);
    if (blocked) { busy=false; return; }
  }

  let skillResult = null;
  const skillHandler = attack.source?.skillHandler && window.YEN_SKILL_HANDLERS?.[attack.source.skillHandler];
  if (skillHandler) {
    skillResult = await skillHandler(ctx, attack) || {};
  }
  if(skillResult?.cancelled) return;
  if(Number(skillResult?.playerDamage)>0){
    damagePlayer(skillResult.playerDamage);
    updateHP();
    if(playerHP<=0){showGameOver();return;}
  }
  if(Number(skillResult?.targetHealing)>0){
    const targetMax=currentBossState.empress?currentBoss.empress.maxHP:currentBoss.maxHP;
    bossHP=Math.min(targetMax,bossHP+Number(skillResult.targetHealing));
    updateHP();
  }

  let range=attackToRange(attack);
  let damage=randomInt(range.min,range.max);
  const wasStunned=Boolean(currentBossState.stunned);

  if (currentBoss.id === "aethelgard" && attack._aethelgardFixedDamage) damage = attack._aethelgardFixedDamage;
  if (currentBoss.id === "nebula" && attack._nebulaFixedDamage) damage = attack._nebulaFixedDamage;
  if (skillResult?.damage != null) damage = Number(skillResult.damage);
  if (attack._seaReducedDamage) damage = attack._seaReducedDamage;
  if(!ignoresAureliusCurse&&currentBoss.hooks?.modifyPlayerDamage){
    damage=Number(currentBoss.hooks.modifyPlayerDamage(ctx,damage,attack))||0;
  }
  if (wasStunned) {
    currentBossState.stunned=false;
    damage=Math.round(damage*1.35);
    $("boss-status-text").textContent="AWAKENING // DOMAIN-BEARER";
    setMessage("AZAEL IS STILL STUNNED. Your opening hits with extra force.");
  } else {
    setMessage(skillResult?.message || `${pick(attack.messages)} ${currentBoss.name} takes ${fmt(damage)} damage.`);
  }

  lastPlayerDamage = damage;
  applyBossDamage(Math.min(bossHP+bossShield,damage),Boolean(ignoresAureliusCurse));
  updateHP();
  if (maxUses > 0 && Number(skillUses.get(String(sourceSkill.id)) || 0) >= maxUses) {
    const spent = [...document.querySelectorAll("#attack-grid .attack-button[data-attack-key]")].find(b=>b.dataset.attackKey===attack.key);
    if (spent) { spent.disabled=true; spent.classList.add("skill-spent"); spent.dataset.cooldown="SPENT"; }
  }
  if (bossHP <= 0 && attack.source?.killEffect) playConfiguredSkillVFX(attack,true);
  shake();

  await maybeBreakTargetSkill(attack);
  await maybeBreakSpecialAttack(attack);
  if (brokenAttackIds.has(attack.key)) await wait(700);

  if (bossHP<=0) {
    await handleBossDefeat();
    busy=false;
    return;
  }

  await wait(650);
  if (currentBoss.hooks?.afterPlayerHit) await currentBoss.hooks.afterPlayerHit(ctxForBoss(),attack);
  if (bossHP<=0) { await handleBossDefeat(); busy=false; return; }

  if (wasStunned) {
    setMessage("AZAEL WAS STUNNED. Your free turn is complete. Azael is waking up.");
    busy=false;
    return;
  }

  await bossTurn();
  } catch(error) {
    if(maxUses>0)skillUses.set(String(sourceSkill.id),usesBefore);
    console.error(`Battle action failed for ${attack.name}:`,error);
    setMessage(`${attack.name} could not complete. The battle is ready for another action.`);
    playUiSound("notification-sound");
    updateHP();
  } finally {
    busy=false;
  }
}

async function bossTurn() {
  if (!bossAttackEnabled || playerHP<=0 || bossHP<=0) return;
  if (Number(currentBossState.bossTurnSkip||0) > 0) {
    if(currentBoss.hooks?.ignoresBossTurnSkip?.(ctxForBoss()))currentBossState.bossTurnSkip=0;
    else {
    currentBossState.bossTurnSkip--;
    updateHP();
    setMessage(`PERFECT PARRY // ${currentBossState.bossTurnSkip} TURN${currentBossState.bossTurnSkip===1?"":"S"} REMAINING.`);
    return;
    }
  }
  const hook=currentBoss.hooks?.bossTurn;
  if (hook) { await hook.call(currentBoss.hooks,ctxForBoss()); return; }
  const move=pick(currentBoss.bossAttacks || []);
  if (!move) return;
  const damage=randomInt(move[1],move[2]);
  damagePlayer(damage); updateHP(); setMessage(`${move[0]} hits you. You take ${fmt(damage)} damage.`); shake(); await wait(800); if(playerHP<=0)showGameOver();
}

async function handleBossDefeat() {
  bossAttackEnabled=false;
  const hook=currentBoss.hooks?.onDefeat;
  if (hook) {
    await hook.call(currentBoss.hooks,ctxForBoss());
    return;
  }
  await completeVictory(currentBoss.reward,currentBoss.name);
}

async function completeVictory(reward,bossName) {
  if (battleFinished) return;
  battleFinished=true;
  bossAttackEnabled=false;
  currentBoss.hooks?.cleanup?.(ctxForBoss());
  if(currentBoss.hooks?.beforeVictory)await currentBoss.hooks.beforeVictory(ctxForBoss());
  account.dox += toDox(reward);
  if (currentBoss.rewardSkill) {
    account.ownedSkills = Array.isArray(account.ownedSkills) ? account.ownedSkills : [];
    if (!account.ownedSkills.some(v => String(v) === String(currentBoss.rewardSkill))) account.ownedSkills.push(currentBoss.rewardSkill);
  }
  account.defeated[currentBoss.id]=(account.defeated[currentBoss.id]||0)+1;
  writeAccountStorage("defeated",account.defeated);
  if(currentBoss.rewardBadge){
    account.badges=Array.isArray(account.badges)?account.badges:[];
    if(!account.badges.includes(currentBoss.rewardBadge))account.badges.push(currentBoss.rewardBadge);
    writeAccountStorage("badges",account.badges);
  }
  await saveAccount();
  updateWallet();
  $("boss-status-text").textContent="ENCOUNTER CLEARED";
  setPhaseLabel("VICTORIOUS // REWARD ACQUIRED");
  $("boss-music").pause();
  showFlash();
  await showVictorySequence(toDox(reward),bossName);
}

function showVictorySequence(reward,bossName) {
  return new Promise(async resolve => {
    const overlay=document.createElement("div");
    overlay.className="result-sequence victory-sequence";
    overlay.innerHTML=`<div class="result-runes"></div><div class="result-center"><div class="result-kicker">${bossName} // ENCOUNTER CLEARED</div><h1>VICTORIOUS!</h1><p>THE BOSS HAS FALLEN.</p></div><div class="money-reward"><span>DOX REWARD</span><strong>+0 DOX</strong></div>${currentBoss?.rewardSkill ? `<div class="reward-skill-card"><span>NEW ATTACK UNLOCKED</span><strong>${findConfiguredSkill(currentBoss.rewardSkill)?.name || currentBoss.rewardSkill}</strong><small>ADDED TO YOUR OWNED SKILLS // ID: ${currentBoss.rewardSkill}</small></div>` : ""}`;
    document.body.appendChild(overlay);
    const strong=overlay.querySelector("strong");
    const target=reward;
    let shown=0n;
    const steps=36;
    const increment=target/BigInt(steps)||1n;
    let i=0;
    const timer=setInterval(()=>{
      i++;
      shown=i>=steps?target:shown+increment;
      if(shown>target)shown=target;
      strong.textContent=`+${fmtDox(shown)} DOX`;
      if(i>=steps)clearInterval(timer);
    },42);
    await wait(3600);
    overlay.classList.add("result-out");
    await wait(600);
    overlay.remove();
    await transition(()=>{showScreen("lobby-screen");renderLobby();});
    resolve();
  });
}

function showGameOver() {
  if (battleFinished) return;
  bossAttackEnabled=false;
  currentBoss.hooks?.cleanup?.(ctxForBoss());
  $("boss-music").pause();
  const overlay=document.createElement("div");
  overlay.className="result-sequence defeat-sequence";
  overlay.innerHTML=`<div class="defeat-static"></div><div class="result-center"><div class="result-kicker">${currentBoss.name} // SIGNAL LOST</div><h1>DEFEATED.</h1><p>YOUR SOUL HAS BEEN CRUSHED.</p></div><div class="loss-reward"><span>DOX KEPT</span><strong>${fmtDox(account.dox)}</strong></div><div class="result-actions"><button id="result-retry" class="menu-button primary">RETURN TO THE FIGHT</button><button id="result-lobby" class="menu-button">RETURN TO LOBBY</button></div>`;
  document.body.appendChild(overlay);
  $("result-retry").onclick=async()=>{overlay.remove();await transition(()=>startBattle(currentBoss));};
  $("result-lobby").onclick=async()=>{overlay.remove();await transition(()=>{showScreen("lobby-screen");renderLobby();});};
}

async function usePotion(id) {
  if (busy || playerHP<=0 || battleFinished) return;
  const potion=POTIONS.find(x=>x.id===id);
  if (!potion || Number(account?.potions?.[id]||0)<=0) return;
  if(currentBoss.id==="aurelius"&&currentBossState.healingDisabled){setMessage("SOUL CRUSH // HEALING IS SEALED FOR THIS STAGE.");return;}
  if (playerHP>=Number(currentBossState.playerMaxHP||currentBoss.playerMaxHP)) { setMessage("Your soul is already at full health."); return; }
  busy=true;
  account.potions[id]--;
  const before=playerHP;
  playerHP=Math.min(Number(currentBossState.playerMaxHP||currentBoss.playerMaxHP),playerHP+potion.heal);
  updateHP();
  buildAttackButtons();
  setMessage(`${potion.name} restores ${fmt(playerHP-before)} HP.`);
  showFlash();
  try {
    await wait(650);
    if(playerHP>0&&!battleFinished){
      await bossTurn();
    }
  } catch(error) {
    console.error(`Boss turn failed after using ${potion.name}:`,error);
    setMessage(`${potion.name} was used, but the boss turn could not complete.`);
    playUiSound("notification-sound");
    updateHP();
  } finally {
    busy=false;
  }
}

async function playParryEffect(src) {
  await playAudio(src,.9,true,false);
  const burst=document.createElement("div");
  burst.className="parry-burst";
  const target=$("battle-boss");
  if(target){const rect=target.getBoundingClientRect();burst.style.left=`${rect.left+rect.width/2}px`;burst.style.top=`${rect.top+rect.height*.43}px`;}
  document.body.appendChild(burst);
  setTimeout(()=>burst.remove(),900);
}

/* ------------------------- SETTINGS / NAV ------------------------- */
function loadSettings() {
  $("setting-effects").checked=settings.effects;
  $("setting-music").checked=settings.music;
  $("setting-motion").checked=settings.motion;
  document.body.classList.toggle("reduced-motion",settings.motion);
}
$("settings-save").addEventListener("click",()=>{
  settings.effects=$("setting-effects").checked;
  settings.music=$("setting-music").checked;
  settings.motion=$("setting-motion").checked;
  localStorage.setItem("yen_settings",JSON.stringify(settings));
  loadSettings();
});
loadSettings();

$("confirm-no").addEventListener("click",()=>$("confirm-screen").classList.add("hidden"));
$("confirm-yes").addEventListener("click",async()=>{
  const boss=pendingBoss;
  pendingBoss=null;
  $("confirm-screen").classList.add("hidden");
  if(boss) await transition(()=>startBattle(boss));
});
$("retry-yes")?.addEventListener("click",async()=>{ $("gameover-screen").classList.add("hidden"); if(currentBoss) await transition(()=>startBattle(currentBoss)); });
$("retry-no")?.addEventListener("click",async()=>{ $("gameover-screen").classList.add("hidden"); await transition(()=>{showScreen("lobby-screen");renderLobby();}); });
$("leave-battle").addEventListener("click",async()=>{
  bossAttackEnabled=false;
  currentBoss?.hooks?.cleanup?.(ctxForBoss());
  $("boss-music").pause();
  await transition(()=>{showScreen("lobby-screen");renderLobby();});
});
setInterval(updateCooldowns,250);

/* ------------------------- BOOT ------------------------- */
async function boot() {
  setGameVersion("og");
  showScreen("start-screen");
}
boot();
