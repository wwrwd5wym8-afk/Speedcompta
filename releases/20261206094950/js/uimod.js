/* ============================================================================
   Speedix moderne — couche de présentation pour tout le logiciel
   - plus de « retour arrière » accidentel du navigateur quand on fait défiler un tableau
     sur le pavé tactile (la flèche ronde noire de Firefox / Chrome) : on revient avec
     le bouton ← de Speedix, Alt + ← ou Échap
   - chiffres dans la police du logiciel (alignés), fin de la police « machine à écrire »
   - tableaux : en-têtes discrets, lignes aérées, survol doux ; boutons, champs, cartes, pastilles
     arrondis et homogènes ; anneau de focus visible ; barres de défilement fines
   - apparition douce des pages
   - Paramètres › Apparence : Oui / Non
   ========================================================================== */
function uimCfg() { let o = {}; try { o = (typeof S !== "undefined" && S && S.uimCfg) || JSON.parse(localStorage.getItem("sc:uim") || "{}") || {}; } catch (e) { } return Object.assign({ on: 1, swipe: 1, anim: 1 }, o); }
(function () {
  const css = `
#uimSw{position:fixed;top:50%;z-index:2147483000;display:flex;align-items:center;gap:10px;padding:8px 16px 8px 8px;border-radius:999px;background:rgba(17,24,39,calc(.55 + .35*var(--p)));color:#fff;font:600 13px/1.2 Inter,system-ui,sans-serif;box-shadow:0 10px 30px rgba(15,23,42,.25);transform:translateY(-50%) translateX(calc(-110% + 130% * var(--p)));opacity:calc(.3 + .7*var(--p));transition:background .15s,opacity .15s;pointer-events:none;max-width:60vw;white-space:nowrap}
#uimSw.l{left:14px}#uimSw.r{right:14px;flex-direction:row-reverse;padding:8px 8px 8px 16px;transform:translateY(-50%) translateX(calc(110% - 130% * var(--p)))}
#uimSw i{display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:conic-gradient(#6366f1 calc(var(--p)*360deg),rgba(255,255,255,.16) 0);flex:none}
#uimSw i svg{background:#111827;border-radius:50%;padding:5px;width:28px;height:28px}
#uimSw.ok{background:#4f46e5}#uimSw.ok i svg{background:#4f46e5}#uimSw.ok i{background:#fff}
#uimSw.no{background:rgba(100,116,139,.8)}#uimSw.no i{background:rgba(255,255,255,.2)}
#uimSw.out{opacity:0!important;transition:opacity .2s}
html.uim,html.uim body{overscroll-behavior-x:none}
html.uim .br-scroll,html.uim .gr-grid,html.uim [class*="scroll"],html.uim .tbl-wrap,html.uim .main{overscroll-behavior-x:contain}
html.uim{--r:9px;--card-r:16px}
html.uim .mono,html.uim .t td.acc,html.uim .t .acc{font-family:inherit!important;font-variant-numeric:tabular-nums;letter-spacing:-.005em;font-size:inherit}
html.uim .t th{font-size:10.5px;font-weight:700;letter-spacing:.07em;color:#7C8E8D;background:#FAFCFC;padding:9px 10px;border-bottom:1px solid #E6EDEC}
html.uim .t td{padding:9px 10px;border-bottom:1px solid #F0F4F3;font-variant-numeric:tabular-nums}
html.uim .t tbody tr{transition:background .12s ease}html.uim .t tr:hover td{background:#F4F9F8}
html.uim .t tfoot td,html.uim .t tr.sub td{background:#F7FAF9;font-weight:700}
html.uim .btn{border-radius:10px;padding:7px 13px;border-color:#E0E8E7;transition:background .12s,border-color .12s,box-shadow .12s,transform .08s}
html.uim .btn:hover{border-color:#C6D6D4;background:#F6FAF9}html.uim .btn:active{transform:translateY(1px)}
html.uim .btn.pri{background:#0F3D3E;border-color:#0F3D3E;color:#fff;box-shadow:0 6px 14px -10px rgba(15,61,62,.7)}html.uim .btn.pri:hover{background:#13585A;border-color:#13585A}
html.uim .btn.sm{border-radius:9px;padding:5px 10px}
html.uim .in,html.uim input.in,html.uim select.in,html.uim textarea.in{border-radius:9px;border-color:#DFE8E7;transition:border-color .12s,box-shadow .12s}
html.uim .in:focus,html.uim select.in:focus,html.uim textarea.in:focus{border-color:#13585A;box-shadow:0 0 0 3px rgba(19,88,90,.13);outline:0}
html.uim .panel,html.uim .card{border-radius:16px;border-color:#E6EDEC;box-shadow:0 1px 0 rgba(15,61,62,.03),0 10px 28px -24px rgba(15,61,62,.45)}
html.uim .panel-h,html.uim .card-h{border-bottom-color:#EEF3F2}
html.uim .pill{border-radius:999px;padding:2px 9px;font-weight:600}
html.uim .banner{border-radius:12px}
html.uim .modal{border-radius:18px;box-shadow:0 30px 80px -30px rgba(15,40,40,.55)}
html.uim :focus-visible{outline:2px solid #13585A;outline-offset:2px}
html.uim *{scrollbar-width:thin;scrollbar-color:#C9D6D4 transparent}
html.uim ::-webkit-scrollbar{width:10px;height:10px}html.uim ::-webkit-scrollbar-thumb{background:#C9D6D4;border-radius:10px;border:2px solid transparent;background-clip:padding-box}html.uim ::-webkit-scrollbar-track{background:transparent}
html.uim.uim-anim .main-in>*{animation:uimIn .22s ease-out both}@keyframes uimIn{from{opacity:0;transform:translateY(4px)}}
@media(prefers-reduced-motion:reduce){html.uim.uim-anim .main-in>*{animation:none}}`;
  const st = document.createElement("style"); st.id = "uimCss"; st.textContent = css; document.head.appendChild(st);
  const apply = () => { const c = uimCfg(); document.documentElement.classList.toggle("uim", !!c.on); document.documentElement.classList.toggle("uim-anim", !!(c.on && c.anim)); };
  apply();
  /* l'animation d'entrée ne rejoue qu'au changement de page, pas à chaque frappe */
  let lastV = null; const _mar = typeof modAfterRender === "function" ? modAfterRender : null;
  if (_mar) modAfterRender = function () { const v = typeof UI !== "undefined" ? UI.view : ""; document.documentElement.classList.toggle("uim-anim", !!(uimCfg().on && uimCfg().anim && v !== lastV)); lastV = v; return _mar.apply(this, arguments); };
  /* geste de retour moderne : balayage horizontal (pavé tactile deux doigts, ou doigt depuis le bord sur écran tactile)
     → indicateur Speedix qui se remplit, puis retour / avance dans l'historique interne (nhGo). Le geste du navigateur est neutralisé. */
  const SW = { acc: 0, t: 0, el: null, lock: 0 };
  const canNav = d => { try { if (typeof NH !== "undefined" && NH.list) return d < 0 ? NH.i > 0 : NH.i < NH.list.length - 1; } catch (e) { } return d < 0; };
  const labNav = d => { try { const x = NH.list[NH.i + d]; if (x && x.lab) return String(x.lab).split(" › ").pop(); } catch (e) { } return d < 0 ? "Retour" : "Suivant"; };
  const doNav = d => { try { if (typeof UI !== "undefined" && UI._brxF) { UI._brxF = false; try { brxNatif(false); } catch (e) { } document.body.classList.remove("brx-focus"); } } catch (e) { }
    try { if (typeof nhGo === "function" && canNav(d)) { nhGo(d); return; } } catch (e) { } if (d < 0 && typeof go === "function") go("dashboard"); };
  const ind = () => { if (SW.el && SW.el.isConnected) return SW.el; const e = document.createElement("div"); e.id = "uimSw"; document.body.appendChild(e); return SW.el = e; };
  const show = (dir, p) => { const e = ind(); const ok = p >= 1; e.className = "uim-sw " + (dir < 0 ? "l" : "r") + (ok ? " ok" : "") + (canNav(dir) ? "" : " no");
    e.style.setProperty("--p", Math.min(1, p).toFixed(3));
    e.innerHTML = `<i><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="${dir < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"}"/></svg></i><span>${canNav(dir) ? (ok ? "Relâchez · " : "") + esc(labNav(dir)).slice(0, 34) : (dir < 0 ? "Début de l'historique" : "Rien après")}</span>`; };
  const hide = () => { if (SW.el) { SW.el.classList.add("out"); const e = SW.el; setTimeout(() => e.remove(), 220); SW.el = null; } SW.acc = 0; };
  const TH = 140;
  const finish = () => { const d = SW.acc < 0 ? -1 : 1, ok = Math.abs(SW.acc) >= TH && canNav(d); hide(); if (ok) { SW.lock = Date.now() + 350; doNav(d); } };
  document.addEventListener("wheel", ev => { if (!uimCfg().on || !uimCfg().swipe) return; if (Math.abs(ev.deltaX) <= Math.abs(ev.deltaY) * 1.2 || !ev.deltaX) return;
    let el = ev.target; while (el && el !== document.body && el.nodeType === 1) { if (el.scrollWidth > el.clientWidth + 1) { const cs = getComputedStyle(el); if (/(auto|scroll)/.test(cs.overflowX)) { const atL = el.scrollLeft <= 0, atR = el.scrollLeft + el.clientWidth >= el.scrollWidth - 1; if ((ev.deltaX < 0 && !atL) || (ev.deltaX > 0 && !atR)) { if (SW.el) hide(); return; } break; } } el = el.parentElement; }
    ev.preventDefault(); if (UI && UI.modal) return; if (Date.now() < SW.lock) return;
    const dx = ev.deltaMode === 1 ? ev.deltaX * 16 : ev.deltaX; if (SW.acc && Math.sign(dx) !== Math.sign(SW.acc) && Math.abs(SW.acc) < 30) SW.acc = 0; SW.acc += dx;
    show(SW.acc < 0 ? -1 : 1, Math.abs(SW.acc) / TH); clearTimeout(SW.t); SW.t = setTimeout(finish, 160); }, { passive: false });
  /* écrans tactiles : glisser depuis le bord gauche (retour) ou droit (avance) */
  let T = null;
  document.addEventListener("touchstart", ev => { if (!uimCfg().on || !uimCfg().swipe || ev.touches.length !== 1) { T = null; return; } const x = ev.touches[0].clientX, w = innerWidth; T = x < 28 ? { d: -1, x, y: ev.touches[0].clientY } : x > w - 28 ? { d: 1, x, y: ev.touches[0].clientY } : null; }, { passive: true });
  document.addEventListener("touchmove", ev => { if (!T) return; const t = ev.touches[0], dx = t.clientX - T.x, dy = t.clientY - T.y; if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 12) { T = null; hide(); return; } const a = dx * -T.d * -1; T.p = Math.max(0, (T.d < 0 ? dx : -dx)) / 110; if (T.p > 0.05) { ev.cancelable && ev.preventDefault(); show(T.d, T.p); } }, { passive: false });
  document.addEventListener("touchend", () => { if (!T) return; const ok = T.p >= 1 && canNav(T.d), d = T.d; T = null; hide(); if (ok) doNav(d); }, { passive: true });
  if (typeof CHG !== "undefined") CHG.uimStyle = el => { const o = Object.assign(uimCfg(), { style: el.value }); if (typeof S !== "undefined" && S) S.uimCfg = o; try { localStorage.setItem("sc:uim", JSON.stringify(o)); } catch (e) { } if (typeof Store !== "undefined") Store.touch(); if (window.uixApply) window.uixApply(); toast("Style appliqué"); render(); };
  if (typeof CHG !== "undefined") CHG.uimZoom = el => { if (window.scSetZoom) window.scSetZoom(+el.value); };
  if (typeof CHG !== "undefined") CHG.uimCfg = el => { const o = Object.assign(uimCfg(), { [el.dataset.k]: el.value === "1" ? 1 : 0 }); if (typeof S !== "undefined" && S) S.uimCfg = o; try { localStorage.setItem("sc:uim", JSON.stringify(o)); } catch (e) { } if (typeof Store !== "undefined") Store.touch(); apply(); toast("Réglage enregistré"); render(); };
  const _p = typeof VIEWS !== "undefined" && VIEWS.params; if (typeof _p === "function") VIEWS.params = function () { const h = _p.apply(this, arguments); const c = uimCfg(); const sel = (k, l, hint) => `<label class="f">${l}<select class="in" data-ch="uimCfg" data-k="${k}"><option value="1" ${c[k] ? "selected" : ""}>Oui</option><option value="0" ${c[k] ? "" : "selected"}>Non</option></select>${hint ? `<small class="muted">${hint}</small>` : ""}</label>`;
    const card = `<section class="panel" style="margin-bottom:14px"><div class="panel-h"><h2>🎨 Apparence moderne</h2></div><div class="panel-b"><div class="grid g2"><label class="f">Style de Speedix<select class="in" data-ch="uimStyle"><option value="leger" ${c.style !== "ultra" ? "selected" : ""}>Speedix d'origine (fond blanc)</option><option value="ultra" ${c.style === "ultra" ? "selected" : ""}>Ultra moderne (cartes flottantes, onglets en pastilles)</option></select><small class="muted">Change l'apparence de tout le logiciel immédiatement.</small></label>${sel("on", "Présentation moderne dans tout le logiciel", "Chiffres alignés dans la police du logiciel, tableaux aérés, boutons et champs arrondis, focus visible.")}${sel("swipe", "Geste de retour moderne (balayage)", "Balayez à deux doigts vers la droite sur le pavé tactile (ou depuis le bord gauche sur tablette) : Speedix revient à la page précédente ; vers la gauche : page suivante. Aussi : ← ou Alt + ←.")}${sel("anim", "Apparition douce des pages")}<label class="f">Taille d'affichage<select class="in" data-ch="uimZoom">${[0.8, 0.9, 1, 1.1, 1.25].map(z => { let cur = 1; try { cur = +JSON.parse(localStorage.getItem("sc:zoom") || "1") || 1; } catch (e) { } return `<option value="${z}" ${Math.abs(cur - z) < .001 ? "selected" : ""}>${Math.round(z * 100)} %${z === 1 ? " (normal)" : ""}</option>`; }).join("")}</select><small class="muted">Taille du texte dans Speedix, mémorisée sur cet appareil. Au clavier, Ctrl + / Ctrl − / Ctrl 0 (Cmd sur Mac) utilisent le zoom du navigateur, de 25 % à 500 %, avec une mise en page qui s'adapte.</small></label></div></div></section>`;
    const i = h.indexOf('<div class="grid g2">'); return i < 0 ? h + card : h.slice(0, i) + card + h.slice(i); };
})();

/* Plan comptable : ouvert dans Comptabilité › Paramètres (plan comptable et saisie) */
(function () { if (typeof go !== "function") return; const _g = go; go = function (v) { if (v === "plan" && typeof VIEWS !== "undefined" && VIEWS.paramCompta) { UI.sub.pc = Object.assign(UI.sub.pc || {}, { tab: "pln", q: "" }); UI.space = "jrn"; return _g.call(this, "paramCompta"); } return _g.apply(this, arguments); }; })();
/* Accueil épuré : mode « Synthèse » (par défaut) ou « Détaillé » (tout l'accueil d'origine) */
(function () {
  if (typeof VIEWS === "undefined" || typeof VIEWS.dashboard !== "function") return;
  const mode = () => { try { return (typeof S !== "undefined" && S && S.accMode) || localStorage.getItem("sc:accMode") || "syn"; } catch (e) { return "syn"; } };
  const css = document.createElement("style"); css.textContent = `
.acc-seg{display:inline-flex;gap:2px;padding:3px;border-radius:10px;background:var(--bg2,#f1f5f9);border:1px solid var(--line,#e5e7eb);margin-right:8px}
.acc-seg button{border:0;background:none;padding:6px 12px;border-radius:8px;font:600 12.5px/1 inherit;color:#64748b;cursor:pointer}
.acc-seg button.on{background:#fff;color:#0f172a;box-shadow:0 1px 3px rgba(15,23,42,.12)}
.dash.dsy .vl-card .vl-list,.dash.dsy .vl-card .vl-upd,.dash.dsy .vl-card .card-b:not(.vl-une),.dash.dsy .mods,.dash.dsy .dash-main>.grid.g3,.dash.dsy .promo,.dash.dsy .dash-side>.cta,.dash.dsy .dash-side>.tipc{display:none!important}
.dash.dsy .dash-side .lst>*:nth-child(n+5){display:none}
.dash.dsy .vl-card{padding-bottom:4px}
.dash.dsy .dash-main>*,.dash.dsy .dash-side>*{margin-bottom:16px}
.dash.dsy .acc-more{display:flex;justify-content:center;margin:4px 0 8px}
.dash.dsy .acc-more button{border:1px dashed var(--line,#cbd5e1);background:none;border-radius:999px;padding:8px 16px;color:#475569;font:600 12.5px/1 inherit;cursor:pointer}
.dash.dsy .acc-more button:hover{background:#f8fafc;color:#0f172a}
.dash:not(.dsy) .acc-more{display:none}
.dash>.dash-main>.pg-h{flex-wrap:nowrap;align-items:center;gap:10px}.dash>.dash-main>.pg-h>div:first-child{margin-right:auto;min-width:0}.dash>.dash-main>.pg-h .modgear2{white-space:nowrap}`; document.head.appendChild(css);
  const f = VIEWS.dashboard;
  VIEWS.dashboard = function () { let h = f.apply(this, arguments); const m = mode();
    const seg = `<div class="acc-seg" role="tablist" aria-label="Affichage de l'accueil"><button class="${m === "syn" ? "on" : ""}" data-act="accMode" data-m="syn" title="L'essentiel : chiffres clés, trésorerie, échéances et opérations">Synthèse</button><button class="${m === "det" ? "on" : ""}" data-act="accMode" data-m="det" title="Tout l'accueil : veille complète, modules, indicateurs, factures">Détaillé</button></div>`;
    h = h.replace('<label class="msel">', seg + '<label class="msel">');
    if (m === "syn") { h = h.replace('<div class="dash">', '<div class="dash dsy">'); h = h.replace('<section class="card mods">', '<div class="acc-more"><button data-act="accMode" data-m="det">Afficher l\'accueil détaillé (veille, modules, indicateurs, factures)</button></div><section class="card mods">'); }
    return h; };
  ACT.accMode = el => { const m = el.dataset.m === "det" ? "det" : "syn"; if (typeof S !== "undefined" && S) S.accMode = m; try { localStorage.setItem("sc:accMode", m); } catch (e) { } if (typeof Store !== "undefined") Store.touch(); render(); };
  CHG.accMode = el => ACT.accMode({ dataset: { m: el.value } });
  const _p = VIEWS.params; if (typeof _p === "function") VIEWS.params = function () { const h = _p.apply(this, arguments); const m = mode();
    const card = `<section class="panel" style="margin-bottom:14px"><div class="panel-h"><h2>🏠 Accueil</h2></div><div class="panel-b"><div class="grid g2"><label class="f">Accueil en mode synthèse<select class="in" data-ch="accMode"><option value="syn" ${m === "syn" ? "selected" : ""}>Oui</option><option value="det" ${m === "det" ? "selected" : ""}>Non</option></select><small class="muted">Oui : l'essentiel (chiffres clés, trésorerie à 90 jours, info à la une, échéances et opérations). Non : accueil détaillé complet.</small></label></div></div></section>`;
    const i = h.indexOf('<div class="grid g2">'); return i < 0 ? h + card : h.slice(0, i) + card + h.slice(i); };
})();

/* Réglage : bloc « Comptabilités de vos clients » dans Clients et accès (éditeur) */
window.scHubOn = () => { try { return localStorage.getItem("sc:clHub") !== "0"; } catch (e) { return true; } };
(function () { const _p = VIEWS.params; if (!_p) return; VIEWS.params = function () { const h = _p.apply(this, arguments); if (typeof isAdmin !== "function" || !isAdmin()) return h;
  return h + `<section class="card" style="padding:16px;margin-top:14px"><b>📒 Comptabilités de vos clients</b><div class="small muted" style="margin:4px 0 8px">Afficher dans « Clients et accès » le bloc qui ouvre directement la comptabilité de chaque client ou prospect.</div><select data-ch="scHub"><option value="1" ${scHubOn() ? "selected" : ""}>Oui</option><option value="0" ${scHubOn() ? "" : "selected"}>Non</option></select></section>`; };
  CHG.scHub = el => { try { localStorage.setItem("sc:clHub", el.value); } catch (e) { } toast(el.value === "1" ? "Bloc affiché ✓" : "Bloc masqué"); }; })();
