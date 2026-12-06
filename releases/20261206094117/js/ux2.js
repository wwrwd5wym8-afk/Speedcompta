/* ============================================================================
   Confort mobile et exports
   1. Menu latéral (téléphone, tablette) à la manière des assistants modernes :
      en-tête avec ✕, « Accueil » (page générale), recherche, « Récents » (pages visitées),
      fermeture par le voile, le glissement vers la gauche, Échap ou un choix de page ;
      la page derrière ne bouge plus (pas de décalage horizontal, défilement bloqué)
   2. Tirer pour actualiser (aussi dans l'application installée) : indicateur qui tourne
      quelques secondes, recherche de mise à jour, puis rechargement ; « ↻ Actualiser » dans le menu
   3. Exports (PDF, Excel, CSV, impression, comptes annuels…) : vos dernières saisies sont
      enregistrées, puis une fenêtre « Préparation du document » tourne quelques secondes
   Réglages Oui/Non dans Paramètres
   ========================================================================== */
function ux2Cfg() { const d = { ptr: "1", load: "1", dur: "1800" }; try { return Object.assign(d, JSON.parse(localStorage.getItem("sc:ux2") || "{}")); } catch (e) { return d; } }
function ux2Set(k, v) { const c = ux2Cfg(); c[k] = v; try { localStorage.setItem("sc:ux2", JSON.stringify(c)); } catch (e) { } }
const ux2Mobile = () => { const mt = document.querySelector(".mob-top"); return !!mt && getComputedStyle(mt).display !== "none"; };

/* ---------- 1. menu latéral ---------- */
function ux2Close() { if (!UI.railOpen) return; UI.railOpen = false; const r = document.getElementById("rail"); if (r) r.classList.remove("open"); ux2Sync(); }
function ux2Sync() { const on = !!UI.railOpen && ux2Mobile(); document.documentElement.classList.toggle("ux2-lock", on); let v = document.getElementById("ux2Veil"); if (on && !v) { v = document.createElement("div"); v.id = "ux2Veil"; v.addEventListener("click", ux2Close); v.addEventListener("touchstart", ev => { ev.preventDefault(); ux2Close(); }, { passive: false }); document.body.appendChild(v); } if (v) v.classList.toggle("on", on); }
function ux2Head() { const r = document.getElementById("rail"); if (!r || r.querySelector(".ux2-h")) return; const rec = (typeof nhRecentList === "function" ? nhRecentList() : []).filter(x => !S || !x.soc || x.soc === S.id).slice(0, 6);
  r.insertAdjacentHTML("afterbegin", `<div class="ux2-h"><div class="ux2-top"><b>Speedix</b><button class="ux2-x" data-act="ux2Close" aria-label="Fermer le menu">✕</button></div>
    <button class="ux2-search" data-act="ux2Search"><span aria-hidden="true">⌕</span> Rechercher une page, un client, un compte…</button>
    <div class="ux2-q"><button data-act="go" data-v="dashboard"><span>🏠</span>Accueil</button><button data-act="go" data-v="dossiers"><span>🗂</span>Dossiers</button><button data-act="ux2Reload"><span>↻</span>Actualiser</button></div>
    ${rec.length ? `<div class="ux2-rt">Récents</div><div class="ux2-rl">${rec.map((x, i) => `<button data-act="ux2Rec" data-i="${i}"><span class="ux2-dot"></span><span class="ux2-rn">${esc(x.lab || x.view || "")}</span></button>`).join("")}</div>` : ""}<div class="ux2-rt">Modules</div></div>`); }
Object.assign(ACT, {
  ux2Close: () => ux2Close(),
  ux2Search: () => { ux2Close(); try { if (typeof palette === "function") palette(); else { const i = document.querySelector(".search input, input[type=search]"); if (i) i.focus(); } } catch (e) { } },
  ux2Rec: el => { const rec = (typeof nhRecentList === "function" ? nhRecentList() : []).filter(x => !S || !x.soc || x.soc === S.id); const s = rec[Number(el.dataset.i)]; ux2Close(); if (s && typeof nhApply === "function") nhApply(s); },
  ux2Reload: () => { ux2Close(); ux2Refresh(); }
});
(function () { const _m = ACT.menu; ACT.menu = function () { const r = _m ? _m.apply(this, arguments) : (UI.railOpen = !UI.railOpen); ux2Sync(); return r; };
  const _mar = modAfterRender; modAfterRender = function () { _mar.apply(this, arguments); try { if (ux2Mobile()) ux2Head(); else { const h = document.querySelector("#rail .ux2-h"); if (h) h.remove(); } ux2Sync(); } catch (e) { } }; })();
document.addEventListener("keydown", ev => { if (ev.key === "Escape" && UI.railOpen && ux2Mobile()) ux2Close(); });
/* glisser vers la gauche sur le menu pour le fermer ; depuis le bord gauche pour l'ouvrir */
(function () { let x0 = null, y0 = 0, dx = 0, mode = ""; const rail = () => document.getElementById("rail");
  document.addEventListener("touchstart", ev => { if (!ux2Mobile()) return; const t = ev.touches[0]; x0 = t.clientX; y0 = t.clientY; dx = 0; mode = UI.railOpen && rail() && rail().contains(ev.target) ? "close" : (!UI.railOpen && x0 < 18 ? "open" : ""); }, { passive: true });
  document.addEventListener("touchmove", ev => { if (!mode || x0 == null) return; const t = ev.touches[0]; dx = t.clientX - x0; if (Math.abs(t.clientY - y0) > Math.abs(dx)) { mode = ""; const r = rail(); if (r) r.style.transform = ""; return; } const r = rail(); if (!r) return; if (mode === "close" && dx < 0) r.style.transform = `translateX(${dx}px)`; }, { passive: true });
  document.addEventListener("touchend", () => { const r = rail(); if (r) r.style.transform = ""; if (mode === "close" && dx < -60) ux2Close(); else if (mode === "open" && dx > 60) { UI.railOpen = true; if (r) r.classList.add("open"); ux2Sync(); } mode = ""; x0 = null; }, { passive: true }); })();

/* ---------- 2. tirer pour actualiser ---------- */
function ux2Spin(txt) { let d = document.getElementById("ux2Ptr"); if (!d) { d = document.createElement("div"); d.id = "ux2Ptr"; d.innerHTML = `<span class="ux2-sp" aria-hidden="true"></span><span class="ux2-pt"></span>`; document.body.appendChild(d); } d.querySelector(".ux2-pt").textContent = txt || ""; return d; }
async function ux2Refresh() { const d = ux2Spin("Actualisation…"); d.className = "on spin"; const t0 = Date.now();
  try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); if (typeof Store !== "undefined" && Store.flush) await Promise.race([Store.flush(), new Promise(r => setTimeout(r, 2500))]); } catch (e) { }
  let upd = false; try { if ("serviceWorker" in navigator) { const reg = await navigator.serviceWorker.getRegistration(); if (reg) { await Promise.race([reg.update(), new Promise(r => setTimeout(r, 2500))]); upd = !!(reg.waiting || reg.installing); if (reg.waiting) reg.waiting.postMessage({ type: "SKIP_WAITING" }); } } } catch (e) { }
  d.querySelector(".ux2-pt").textContent = upd ? "Nouvelle version trouvée : installation…" : "Recherche des nouveautés…"; const wait = Math.max(0, 1600 - (Date.now() - t0)); await new Promise(r => setTimeout(r, wait));
  d.querySelector(".ux2-pt").textContent = "Rechargement…"; try { sessionStorage.setItem("sc:ux2back", JSON.stringify({ v: UI.view, y: window.scrollY })); } catch (e) { } setTimeout(() => location.reload(), 350); }
(function () { let y0 = null, pull = 0, ok = false; const scrollable = el => { for (let n = el; n && n !== document.body; n = n.parentElement) { if (n.scrollTop > 0) return true; const s = getComputedStyle(n); if (/(auto|scroll)/.test(s.overflowY) && n.scrollHeight > n.clientHeight + 2 && n.scrollTop > 0) return true; } return false; };
  document.addEventListener("touchstart", ev => { y0 = null; ok = false; if (ux2Cfg().ptr === "0" || UI.modal || UI.railOpen || window.scrollY > 0 || document.getElementById("exoPop") || scrollable(ev.target)) return; y0 = ev.touches[0].clientY; pull = 0; }, { passive: true });
  document.addEventListener("touchmove", ev => { if (y0 == null) return; pull = ev.touches[0].clientY - y0; if (pull <= 0 || window.scrollY > 0) return; const d = ux2Spin(pull > 90 ? "Relâchez pour actualiser" : "Tirez pour actualiser"); d.className = "on"; const p = Math.min(1, pull / 90); d.style.transform = `translate(-50%, ${Math.min(70, pull * 0.55)}px)`; d.style.opacity = String(Math.max(.3, p)); d.querySelector(".ux2-sp").style.transform = `rotate(${pull * 3}deg)`; ok = pull > 90; }, { passive: true });
  document.addEventListener("touchend", () => { const d = document.getElementById("ux2Ptr"); if (y0 == null) return; y0 = null; if (!d) return; d.style.transform = ""; d.style.opacity = ""; d.querySelector(".ux2-sp").style.transform = ""; if (ok) ux2Refresh(); else d.className = ""; ok = false; }, { passive: true }); })();
/* après le rechargement : même page, même position */
(function () { let b = null; try { b = JSON.parse(sessionStorage.getItem("sc:ux2back") || "null"); sessionStorage.removeItem("sc:ux2back"); } catch (e) { } if (!b) return; (function wait(n) { if (!window.__SC_READY && n < 60) return setTimeout(() => wait(n + 1), 250); try { if (b.v && VIEWS[b.v] && UI.view !== b.v && (typeof aboViewOK !== "function" || aboViewOK(b.v))) go(b.v); setTimeout(() => window.scrollTo(0, b.y || 0), 120); toast("Speedix est à jour ✓"); } catch (e) { } })(0); })();

/* ---------- 3. préparation des exports ---------- */
let UX2_OK = false;
const UX2_TXT = /pdf|excel|xlsx?\b|csv|exporter|export\b|imprimer|impression|télécharger|⇩|⤓|comptes annuels|liasse|fec\b|plaquette/i;
function ux2IsExp(b) { if (!b || b.closest("#ux2Load,#exoPop,#oiPop,.mx-pop,nav,.rail,[role=tab],.tabs,.seg,.ws-bar,.sp-bar,.pb-tabs,.ux2-h") || b.matches("input,select,label,[role=tab]")) return false; const a = (b.dataset && b.dataset.act) || ""; const t = ((b.textContent || "") + " " + (b.title || "")).trim();
  if (/^(go|navGroup|menu|closeModal|tab|spTab|brTab|edCol|wm|exo|oiMenu|ux2|lgEd|fiscEd|acp|ci|mx|tlg)/.test(a) || /▾|▼/.test(t) || /Menu$|Toggle$|Open$/.test(a)) return false;
  return /Pdf|pdf|Xls|xls|Csv|csv|Excel|Print$|^print|Export|export|Fec$|Dl$|Download|download/.test(a) || (a && UX2_TXT.test(t)) || (b.tagName === "A" && b.hasAttribute("download")); }
function ux2Loader(title) { const d = document.createElement("div"); d.id = "ux2Load"; d.className = "exo-veil"; d.innerHTML = `<div class="ux2-l" role="status" aria-live="polite"><div class="ux2-ring" aria-hidden="true"></div><b>${esc(title || "Préparation du document")}</b><span class="ux2-step">Enregistrement de vos dernières modifications…</span><div class="ux2-bar"><i></i></div></div>`; document.body.appendChild(d); return d; }
async function ux2Run(b) { const dur = Math.max(600, Math.min(6000, Number(ux2Cfg().dur) || 1800)); const name = ((b.textContent || "").replace(/[⇩⤓↓⬇]/g, "").replace(/\s+/g, " ").trim() || "document").slice(0, 60); const d = ux2Loader("Préparation : " + name);
  try { if (document.activeElement && document.activeElement !== document.body && document.activeElement.blur) document.activeElement.blur(); } catch (e) { }
  const steps = ["Enregistrement de vos dernières modifications…", "Recalcul des montants…", "Mise en page du document…", "Finalisation…"]; const st = d.querySelector(".ux2-step"); const bar = d.querySelector(".ux2-bar i"); bar.style.transitionDuration = dur + "ms"; requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.width = "100%"; }));
  try { if (typeof Store !== "undefined" && Store.flush) Store.flush().catch(() => { }); } catch (e) { }
  for (let i = 1; i < steps.length; i++) { await new Promise(r => setTimeout(r, dur / steps.length)); st.textContent = steps[i]; if (i === 1) { try { if (typeof DATA_V !== "undefined") DATA_V++; } catch (e) { } } }
  await new Promise(r => setTimeout(r, dur / steps.length)); d.remove(); if (!b.isConnected) { toast("La page a changé : relancez l'export."); return; }
  UX2_OK = true; try { if (typeof EXO_OK !== "undefined") EXO_OK = true; b.click(); } finally { UX2_OK = false; try { if (typeof EXO_OK !== "undefined") EXO_OK = false; } catch (e) { } } }
document.addEventListener("click", ev => { if (UX2_OK || ux2Cfg().load === "0" || document.getElementById("ux2Load")) return; const b = ev.target.closest && ev.target.closest("button, a.btn, a[download], [data-act]"); if (!b || !ux2IsExp(b)) return;
  /* la fenêtre « Options du PDF » passe en premier : on attend son « Générer » */
  try { if (typeof exoIsPdf === "function" && typeof EXO_OK !== "undefined" && !EXO_OK && exoCfg().ask !== "0" && exoIsPdf(b) && (typeof edsReportView !== "function" || edsReportView(UI.view) || b.closest(".modal"))) return; } catch (e) { }
  ev.preventDefault(); ev.stopImmediatePropagation(); ux2Run(b); }, true);
/* « Générer le PDF » de la fenêtre d'options et « Remplir le modèle officiel » : même préparation */
(function () { if (typeof exoGo === "function") { const _g = exoGo; exoGo = function () { if (ux2Cfg().load === "0") return _g.apply(this, arguments); const s = document.getElementById("exoMod"); if (s && s.value === "off") return _g.apply(this, arguments); const d = document.getElementById("exoPop"); const b = EXO_BTN;
      if (!d || !b) return _g.apply(this, arguments); const w = d.querySelector("#exoWm"), c = d.querySelector("#exoCol"), a = d.querySelector("#exoAsk"); const vals = { w: w && w.value, c: c && c.value, a: a && a.checked };
      const cat = d.dataset.cat; try { if (vals.w && typeof wmCfg === "function") { const k = wmCfg(); if (vals.w === "none") k.cats[cat] = 0; else { k.on = 1; k.cats[cat] = 1; k.txt = vals.w; } wmSave(k); } if (vals.c && typeof edColSet === "function") edColSet("k", vals.c); if (vals.a) exoSet("ask", "0"); } catch (e) { }
      d.remove(); EXO_BTN = null; ux2Run(b); }; }
  if (typeof oiFill === "function") { const _f = oiFill; oiFill = async function (k) { if (ux2Cfg().load === "0") return _f.apply(this, arguments); const d = ux2Loader("Remplissage du modèle officiel"); const bar = d.querySelector(".ux2-bar i"); bar.style.transitionDuration = "1400ms"; requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.width = "100%"; })); d.querySelector(".ux2-step").textContent = "Report des montants dans les cases…"; await new Promise(r => setTimeout(r, 1400)); d.remove(); return _f.apply(this, arguments); }; } })();
/* ---------- Paramètres ---------- */
(function () { const _p = VIEWS.params; if (!_p) return; VIEWS.params = function () { const h = _p.apply(this, arguments); const c = ux2Cfg(); const yn = (k, lib, d) => `<label class="lgo-row"><span><b>${lib}</b><small>${d}</small></span><select class="in sm" data-ch="ux2Cfg" data-k="${k}"><option value="1" ${c[k] !== "0" ? "selected" : ""}>Oui</option><option value="0" ${c[k] === "0" ? "selected" : ""}>Non</option></select></label>`;
  return h + `<section class="card lgo-set"><h3 style="margin:0 0 4px">📱 Confort : actualisation et exports</h3>${yn("ptr", "Tirer vers le bas pour actualiser (téléphone, tablette, application installée)", "Indicateur qui tourne, recherche de mise à jour, puis rechargement")}${yn("load", "Préparation animée des exports", "Vos dernières modifications sont enregistrées avant chaque PDF, Excel ou impression")}
    <label class="lgo-row"><span><b>Durée de la préparation</b><small>Temps d'affichage avant le téléchargement</small></span><select class="in sm" data-ch="ux2Cfg" data-k="dur">${[["1000", "1 seconde"], ["1800", "2 secondes"], ["3000", "3 secondes"], ["4500", "4 à 5 secondes"]].map(([v, l]) => `<option value="${v}" ${c.dur === v ? "selected" : ""}>${l}</option>`).join("")}</select></label></section>`; }; })();
CHG.ux2Cfg = el => { ux2Set(el.dataset.k, el.value); toast("Réglage enregistré"); };
document.head.appendChild(Object.assign(document.createElement("style"), { textContent: `
#ux2Veil{position:fixed;inset:0;z-index:44;background:rgba(15,23,42,.38);opacity:0;pointer-events:none;transition:opacity .2s;backdrop-filter:blur(1.5px)}#ux2Veil.on{opacity:1;pointer-events:auto}
html.ux2-lock,html.ux2-lock body{overflow:hidden!important;overscroll-behavior:none}html.ux2-lock .ai-fab{opacity:0;pointer-events:none}#rail .ux2-h~.brand2{display:none}
@media (max-width:900px){html,body{overflow-x:hidden;max-width:100vw}.rail{width:min(86vw,320px)!important;box-shadow:0 0 40px rgba(15,23,42,.25);overflow-y:auto;-webkit-overflow-scrolling:touch;transition:transform .22s cubic-bezier(.2,.8,.2,1)!important}.rail:not(.open){box-shadow:none}}
.ux2-h{padding:0 12px 6px;margin:-6px 0 6px}.ux2-top{display:flex;align-items:center;justify-content:space-between;padding:2px 2px 10px}.ux2-top b{font-size:18px;color:#0F3D3E}.ux2-x{width:36px;height:36px;border-radius:50%;border:0;background:#F1F5F4;color:#0F3D3E;font-size:16px;cursor:pointer}
.ux2-search{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:8px;width:100%;padding:11px 12px;border-radius:12px;background:#F4F6F5;color:#64748B;font-size:14px;cursor:pointer}.ux2-search span{font-size:16px}
.ux2-q{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:10px 0 4px}.ux2-q button{all:unset;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:3px;padding:10px 4px;border-radius:12px;background:#fff;border:1px solid #E3EBEA;font-size:12px;font-weight:600;color:#1E3A3A}.ux2-q button span{font-size:18px}.ux2-q button:active{transform:scale(.97)}
.ux2-rt{font-size:11px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#94A3B8;padding:12px 6px 4px}.ux2-rl{display:grid}.ux2-rl button{all:unset;cursor:pointer;display:flex;align-items:center;gap:10px;padding:9px 8px;border-radius:10px;font-size:14px;color:#1E293B}.ux2-rl button:hover,.ux2-rl button:active{background:#F1F5F4}.ux2-dot{width:6px;height:6px;border-radius:50%;background:#CBD5E1;flex:none}.ux2-rn{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#ux2Ptr{position:fixed;left:50%;top:calc(8px + env(safe-area-inset-top,0px));transform:translate(-50%,-80px);z-index:99995;display:flex;align-items:center;gap:10px;padding:9px 16px 9px 10px;border-radius:99px;background:#fff;box-shadow:0 10px 30px rgba(15,23,42,.18);font-size:13px;font-weight:600;color:#0F3D3E;opacity:0;transition:transform .25s,opacity .25s;pointer-events:none}#ux2Ptr.on{opacity:1}#ux2Ptr.spin{transform:translate(-50%,10px)!important;opacity:1!important}
.ux2-sp{width:22px;height:22px;border-radius:50%;border:3px solid #CFE3DF;border-top-color:#0F3D3E}#ux2Ptr.spin .ux2-sp{animation:ux2R .8s linear infinite}@keyframes ux2R{to{transform:rotate(360deg)}}
.ux2-l{width:min(360px,92vw);background:#fff;border-radius:20px;padding:26px 24px 22px;display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;box-shadow:0 24px 60px rgba(15,23,42,.25);animation:mxIn .15s ease-out}.ux2-l b{font-size:15.5px;color:#0F172A}.ux2-step{font-size:13px;color:#64748B;min-height:18px}
.ux2-ring{width:52px;height:52px;border-radius:50%;border:4px solid #E3F0EE;border-top-color:#0F3D3E;border-right-color:#F5B700;animation:ux2R .9s linear infinite;margin-bottom:6px}.ux2-bar{width:100%;height:6px;border-radius:99px;background:#EEF2F1;overflow:hidden;margin-top:6px}.ux2-bar i{display:block;height:100%;width:0;border-radius:99px;background:linear-gradient(90deg,#0F3D3E,#2E8B83);transition:width linear}
@media (prefers-reduced-motion:reduce){.ux2-ring,#ux2Ptr.spin .ux2-sp{animation-duration:2s}}` }));
