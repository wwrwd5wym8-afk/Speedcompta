/* ============================================================
   Présentation « Speedix 2027 » — refonte visuelle de tout le logiciel
   Typographie nette (Plus Jakarta Sans, chiffres tabulaires), fond aurore discret, cartes
   aérées à ombres douces, barre latérale et en-tête translucides, boutons et onglets en
   pastilles, tableaux lisibles, fenêtres en verre dépoli, micro-animations (désactivées si
   l'utilisateur limite les animations). Choix : Paramètres › Présentation (Moderne / Classique).
   ============================================================ */
const TH27_K = "sc:theme";
function th27On() { try { return (localStorage.getItem(TH27_K) || "m27") === "m27"; } catch (e) { return true; } }
function th27Apply() { document.documentElement.classList.toggle("th27", th27On()); }
th27Apply();
document.head.appendChild(Object.assign(document.createElement("style"), { id: "th27css", textContent: `
html.th27{--t-bg:#F4F6FA;--t-ink:#0F172A;--t-ink2:#475569;--t-ink3:#94A3B8;--t-line:rgba(15,23,42,.08);--t-line2:rgba(15,23,42,.12);--t-brand:#0F3D3E;--t-brand2:#14746D;--t-glow:#2DD4BF;--t-gold:#F5B700;--t-card:#FFFFFF;
  --t-sh1:0 1px 2px rgba(15,23,42,.04),0 1px 1px rgba(15,23,42,.03);--t-sh2:0 1px 2px rgba(15,23,42,.05),0 10px 30px -14px rgba(15,23,42,.18);--t-sh3:0 2px 4px rgba(15,23,42,.06),0 24px 48px -20px rgba(15,23,42,.28);--t-r:18px;--t-r2:12px;
  -webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;text-rendering:optimizeLegibility}
html.th27 body{background:var(--t-bg);color:var(--t-ink);font-family:"Plus Jakarta Sans",system-ui,-apple-system,"Segoe UI",sans-serif;font-feature-settings:"tnum" 1,"cv11" 1;letter-spacing:-.003em}
html.th27 body::before{content:"";position:fixed;inset:0;pointer-events:none;z-index:-1;background:radial-gradient(900px 520px at 88% -8%,rgba(45,212,191,.10),transparent 60%),radial-gradient(760px 480px at 12% 108%,rgba(109,40,217,.07),transparent 60%),radial-gradient(600px 400px at 50% 40%,rgba(245,183,0,.035),transparent 70%)}
html.th27 ::selection{background:rgba(45,212,191,.28)}
html.th27 *{scrollbar-width:thin;scrollbar-color:rgba(15,23,42,.18) transparent}
html.th27 ::-webkit-scrollbar{width:10px;height:10px}html.th27 ::-webkit-scrollbar-thumb{background:rgba(15,23,42,.16);border-radius:99px;border:3px solid transparent;background-clip:padding-box}html.th27 ::-webkit-scrollbar-thumb:hover{background-color:rgba(15,23,42,.3)}
/* titres */
html.th27 h1{font-weight:800;font-size:31px;letter-spacing:-.028em;line-height:1.08;color:var(--t-ink)}
html.th27 h2{font-weight:750;letter-spacing:-.015em}
html.th27 .eyebrow{display:inline-flex;align-items:center;gap:6px;font-family:inherit;font-weight:700;font-size:11px;letter-spacing:.09em;color:var(--t-brand2);text-transform:uppercase}
html.th27 .lead{color:var(--t-ink2)}
/* barre latérale */
html.th27 aside.rail{background:rgba(255,255,255,.78);backdrop-filter:saturate(1.6) blur(18px);-webkit-backdrop-filter:saturate(1.6) blur(18px);border-right:1px solid var(--t-line);box-shadow:none}
html.th27 aside.rail .on{background:linear-gradient(135deg,#0F3D3E 0%,#17605C 100%)!important;color:#fff!important;box-shadow:0 8px 20px -8px rgba(15,61,62,.55),inset 0 1px 0 rgba(255,255,255,.12)!important;border-radius:12px!important}
html.th27 aside.rail a,html.th27 aside.rail button{border-radius:12px;transition:background .18s,color .18s,transform .18s}
html.th27 aside.rail a:not(.on):hover,html.th27 aside.rail button:not(.on):hover{background:rgba(15,61,62,.06)}
html.th27 aside.rail .subnav a.on{background:linear-gradient(90deg,rgba(45,212,191,.16),rgba(45,212,191,.05))!important;color:#0F3D3E!important;box-shadow:inset 3px 0 0 #14746D!important;border-radius:10px!important;font-weight:700}
/* en-tête */
html.th27 header.hdr .srch{min-width:240px;flex:1 1 260px;border-radius:12px}html.th27 body:has(.hdr-r .modgear) .main-in .modgear2{display:none!important}
html.th27 header.hdr button,html.th27 header.hdr .btn,html.th27 header.hdr a{white-space:nowrap}html.th27 header.hdr .hdr-r{flex-wrap:nowrap;min-width:0}
@media (max-width:1560px){html.th27 header.hdr .srch{min-width:180px}html.th27 .vis-sw button{padding:6px 10px}}
html.th27 header.hdr{background:rgba(255,255,255,.72)!important;backdrop-filter:saturate(1.8) blur(20px);-webkit-backdrop-filter:saturate(1.8) blur(20px);border-bottom:1px solid var(--t-line)}
/* cartes */
html.th27 .card,html.th27 .panel,html.th27 .lgo-set,html.th27 .sp-tile,html.th27 .kcard,html.th27 .mod,html.th27 .pz-card{background:var(--t-card);border:1px solid var(--t-line)!important;border-radius:var(--t-r)!important;box-shadow:var(--t-sh2)}
html.th27 .card-h,html.th27 .panel-h{border-bottom:1px solid var(--t-line)!important}
html.th27 .sp-tile,html.th27 .mod,html.th27 .kcard[data-act],html.th27 .anx-tpl,html.th27 .vis-o{transition:transform .22s cubic-bezier(.2,.8,.2,1),box-shadow .22s,border-color .22s}
html.th27 .sp-tile:hover,html.th27 .mod:hover,html.th27 .kcard[data-act]:hover{transform:translateY(-3px);box-shadow:var(--t-sh3);border-color:rgba(20,116,109,.28)!important}
html.th27 .kval,html.th27 .kcard b{letter-spacing:-.025em}
/* boutons */
html.th27 .btn{border-radius:11px;border:1px solid var(--t-line2);background:#fff;box-shadow:var(--t-sh1);font-weight:650;transition:transform .15s,box-shadow .15s,background .15s,border-color .15s}
html.th27 .btn:hover:not(:disabled){transform:translateY(-1px);box-shadow:0 6px 16px -8px rgba(15,23,42,.25);border-color:rgba(20,116,109,.35)}
html.th27 .btn:active:not(:disabled){transform:translateY(0) scale(.98)}
html.th27 .btn.pri{background:linear-gradient(180deg,#17605C 0%,#0F3D3E 100%);border-color:#0F3D3E;color:#fff;box-shadow:0 8px 18px -10px rgba(15,61,62,.75),inset 0 1px 0 rgba(255,255,255,.14)}
html.th27 .btn.pri:hover:not(:disabled){box-shadow:0 12px 24px -10px rgba(15,61,62,.8),inset 0 1px 0 rgba(255,255,255,.18);filter:brightness(1.06)}
html.th27 .btn:disabled{opacity:.5}
/* champs */
html.th27 .in,html.th27 input.in,html.th27 select.in,html.th27 textarea.in{border-radius:11px;border:1px solid var(--t-line2);background:#FCFDFE;transition:border-color .15s,box-shadow .15s,background .15s}
html.th27 .in:hover{border-color:rgba(15,23,42,.22)}
html.th27 .in:focus,html.th27 input:focus-visible,html.th27 select:focus-visible,html.th27 textarea:focus-visible{outline:none;border-color:#14746D!important;box-shadow:0 0 0 4px rgba(45,212,191,.18)!important;background:#fff}
/* onglets de module */
html.th27 .sp-bar{background:rgba(255,255,255,.82);backdrop-filter:blur(14px);border:1px solid var(--t-line)!important;border-radius:16px!important;box-shadow:var(--t-sh1)}
html.th27 .sp-tab{border-radius:10px!important;transition:background .15s,color .15s}
html.th27 .sp-tab.on{background:linear-gradient(180deg,#fff,#F1FAF8)!important;box-shadow:0 0 0 1px rgba(20,116,109,.22),0 4px 12px -6px rgba(15,61,62,.35)!important;color:#0F3D3E!important}
html.th27 .sp-tab:not(.on):hover{background:rgba(15,61,62,.05)}
html.th27 .seg{background:#EEF2F6;border-radius:12px;padding:3px}html.th27 .seg button{border-radius:9px}html.th27 .seg button.on{background:#fff;box-shadow:0 1px 2px rgba(15,23,42,.08),0 4px 10px -6px rgba(15,23,42,.25);color:#0F3D3E}
/* tableaux */
html.th27 .tw{border-radius:14px}
html.th27 table.t th{background:#F8FAFC;color:#64748B;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;border-bottom:1px solid var(--t-line)!important}
html.th27 table.t td{border-bottom:1px solid rgba(15,23,42,.05)}
html.th27 table.t tbody tr{transition:background .12s}
html.th27 table.t tbody tr:hover{background:#F5FAF9}
/* pastilles et bannières */
html.th27 .pill,html.th27 .chip,html.th27 .tag{border-radius:999px}
html.th27 .banner{border-radius:14px;box-shadow:var(--t-sh1)}
/* fenêtres */
html.th27 .modal-bg{background:rgba(15,23,42,.38);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);animation:th27fade .18s ease-out}
html.th27 .modal{border-radius:22px!important;border:1px solid rgba(255,255,255,.6);box-shadow:0 30px 80px -20px rgba(15,23,42,.45),0 0 0 1px rgba(15,23,42,.05);animation:th27pop .22s cubic-bezier(.2,.9,.25,1.15)}
html.th27 .toast{border-radius:14px;background:rgba(15,23,42,.92);color:#fff;backdrop-filter:blur(10px);box-shadow:0 18px 40px -16px rgba(15,23,42,.6);animation:th27up .25s ease-out}
/* arrivée des pages */
html.th27 .main-in>*{animation:th27up .28s cubic-bezier(.2,.8,.2,1) both}
html.th27 .main-in>*:nth-child(2){animation-delay:.03s}html.th27 .main-in>*:nth-child(3){animation-delay:.06s}html.th27 .main-in>*:nth-child(4){animation-delay:.09s}
html.th27 .pg-h>div:first-child,html.th27 .topbar>div:first-child{flex:1 1 320px;min-width:0}
html.th27 .pg-h,html.th27 .topbar{flex-wrap:wrap!important}html.th27 .pg-h>div:first-child,html.th27 .topbar>div:first-child{flex:1 1 320px!important}
@media (max-width:760px){html.th27 h1{font-size:26px}html.th27 header.hdr .hdr-r>*:not(.vis-sw):not(:has(.ic-bell)):not([data-act*=otif]){display:none!important}html.th27 header.hdr .srch{min-width:0;flex:1 1 140px}html.th27 .vis-sw button{padding:6px 8px;font-size:0}html.th27 .vis-sw button::first-letter{font-size:15px}html.th27 .vis-bar{padding:10px}html.th27 .main-in>*{animation:none}}
@keyframes th27up{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
@keyframes th27fade{from{opacity:0}to{opacity:1}}
@keyframes th27pop{from{opacity:0;transform:translateY(10px) scale(.98)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){html.th27 *,html.th27 *::before{animation:none!important;transition:none!important}}
/* impression : rendu sobre */
@media print{html.th27 body::before{display:none}html.th27 .card,html.th27 .panel{box-shadow:none}}
` }));
/* une seule animation d'arrivée par page (pas à chaque frappe ni à chaque re-rendu) */
(function () { let last = ""; const _r = render; render = function () { const r = _r.apply(this, arguments); try { const k = UI.view + "|" + (S && S.id || ""); const m = document.querySelector(".main-in"); if (m) m.classList.toggle("th27-still", k === last); last = k;
  /* onglets en double : quand l'espace de travail affiche déjà les mêmes onglets, la barre du module ne garde que « Paramétrer » */
  th27Dup(); requestAnimationFrame(th27Dup); setTimeout(th27Dup, 60); } catch (e) { } return r; }; })();
function th27Dup() { const ws = document.querySelector(".ws-bar"), sp = document.querySelector(".sp-bar"); if (!ws || !sp) return; const nz = x => x.textContent.replace(/[^\p{L}\p{N} ]/gu, "").replace(/\s+/g, " ").trim(); const W = new Set([...ws.querySelectorAll("button,a")].map(nz)); const T = [...sp.querySelectorAll(".sp-tab:not(.sp-cfg)")].map(nz); sp.classList.toggle("sp-dup", T.length > 0 && T.every(t => W.has(t))); }
document.head.appendChild(Object.assign(document.createElement("style"), { textContent: `html.th27 .main-in.th27-still>*{animation:none}.sp-bar.sp-dup .sp-tab:not(.sp-cfg),.sp-bar.sp-dup .sp-t{display:none!important}.sp-bar.sp-dup .sp-tabs{justify-content:flex-end;border:0!important}html .sp-bar.sp-dup,html.th27 .sp-bar.sp-dup{background:transparent!important;border:0!important;box-shadow:none!important;backdrop-filter:none!important;justify-content:flex-end;margin-top:-6px}.sp-bar.sp-dup:not(:has(.sp-cfg)){display:none!important}` }));
/* Paramètres › Présentation */
Object.assign(CHG, { th27: el => { try { localStorage.setItem(TH27_K, el.value); } catch (e) { } th27Apply(); toast(el.value === "m27" ? "✨ Présentation Speedix 2027 activée." : "Présentation classique activée."); render(); } });
(function () { const _p = VIEWS.params; if (!_p) return; VIEWS.params = function () { const h = _p.apply(this, arguments); return h + `<section class="card lgo-set"><h3 style="margin:0 0 4px">🎨 Présentation</h3><label class="lgo-row"><span><b>Style de l'interface</b><small>Réglage propre à cet appareil. Les données et les fonctions ne changent pas.</small></span><select class="in sm" data-ch="th27"><option value="m27" ${th27On() ? "selected" : ""}>Speedix 2027 (moderne)</option><option value="cl" ${th27On() ? "" : "selected"}>Classique</option></select></label></section>`; }; })();
/* surveillance légère du rendu (toutes les façons d'afficher une page) */
(function () { let t = 0; const mo = new MutationObserver(() => { if (t) return; t = requestAnimationFrame(() => { t = 0; try { th27Dup(); } catch (e) { } }); }); const go = () => mo.observe(document.body, { childList: true, subtree: true }); if (document.body) go(); else document.addEventListener("DOMContentLoaded", go); })();
