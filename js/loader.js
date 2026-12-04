/* ============================================================================
   Animations de chargement (« moulinage ») modernes et discrètes
   - barre de progression fine en haut de l'écran pendant les échanges avec le serveur et les changements de page
   - pour les traitements lourds (PDF, Word, Excel, liasses, FEC, ZIP, exports) : carte flottante avec le logo
     Speedix animé, le nom de l'opération et des points de progression ; le bouton cliqué passe en « en cours »
   - réglage Oui / Non dans Paramètres, respect du mode « animations réduites » du système
   ========================================================================== */
function ldCfg() { let o = {}; try { o = (typeof S !== "undefined" && S && S.ldCfg) || JSON.parse(localStorage.getItem("sc:ldCfg") || "{}") || {}; } catch (e) { } return Object.assign({ on: 1, top: 0 }, o); }
const SCLOAD = (function () {
  let top = null, card = null, pend = 0, tmTop = 0, tmHide = 0, shownAt = 0;
  const css = `
#scTop{position:fixed;left:0;top:0;height:3px;width:100%;z-index:100000;pointer-events:none;display:none}
#scTop.on{display:block}#scTop i{position:absolute;top:0;bottom:0;left:-35%;width:35%;border-radius:0 3px 3px 0;background:linear-gradient(90deg,transparent,var(--ld-a,#0F3D3E) 30%,var(--ld-b,#F5B700));box-shadow:0 0 10px var(--ld-b,#F5B700);animation:ldTop 1.05s cubic-bezier(.6,0,.35,1) infinite}
#scTop i+i{animation-delay:.52s;opacity:.55}
@keyframes ldTop{0%{left:-35%}100%{left:100%}}
#scLd{position:fixed;inset:0;z-index:99990;display:none;place-items:center;background:rgba(246,249,248,.78)}
#scLd.on{display:grid;animation:ldFade .2s ease-out}@keyframes ldFade{from{opacity:0}}
#scLd .ld-c{display:flex;align-items:center;gap:14px;background:#fff;border:1px solid #E3EBEA;border-radius:16px;padding:14px 20px 14px 14px;box-shadow:0 18px 50px -18px rgba(15,61,62,.45);min-width:240px;max-width:min(420px,88vw)}
#scLd .ld-ic{position:relative;width:44px;height:44px;border-radius:13px;background:var(--ld-a,#0F3D3E);display:grid;place-items:center;flex:none}
#scLd .ld-ic:before{content:"";position:absolute;inset:-5px;border-radius:17px;border:2px solid transparent;border-top-color:var(--ld-b,#F5B700);border-left-color:var(--ld-b,#F5B700);animation:ldSpin .9s linear infinite}
#scLd .ld-ic svg{width:30px;height:30px;overflow:visible}#scLd .m-ndl{transform-box:view-box;transform-origin:48px 48px;animation:ldNdl 1.3s cubic-bezier(.45,0,.2,1) infinite}
#scLd b{display:block;font-size:14px;color:#13302F;font-weight:700}#scLd small{display:flex;gap:4px;align-items:center;font-size:12px;color:#5B6E6D;margin-top:3px}
#scLd small i{width:5px;height:5px;border-radius:50%;background:var(--ld-b,#F5B700);animation:ldDot 1s ease-in-out infinite}#scLd small i:nth-child(2){animation-delay:.15s}#scLd small i:nth-child(3){animation-delay:.3s}
@keyframes ldSpin{to{transform:rotate(360deg)}}@keyframes ldNdl{0%{transform:rotate(-110deg)}55%{transform:rotate(12deg)}100%{transform:rotate(-110deg)}}@keyframes ldDot{0%,100%{opacity:.25;transform:translateY(0)}50%{opacity:1;transform:translateY(-3px)}}
[data-act].ld-busy{position:relative;color:transparent!important;pointer-events:none}
[data-act].ld-busy:after{content:"";position:absolute;left:50%;top:50%;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;border:2px solid rgba(15,61,62,.25);border-top-color:var(--ld-a,#0F3D3E);animation:ldSpin .7s linear infinite}
.btn.pri.ld-busy:after{border-color:rgba(255,255,255,.35);border-top-color:#fff}
@media(prefers-reduced-motion:reduce){#scTop i,#scLd .ld-ic:before,#scLd .m-ndl,#scLd small i{animation-duration:2.5s}}`;
  const col = () => { const c = (window.SCLOGO && SCLOGO.cache) || {}; return [c.bg || "#0F3D3E", c.acc || "#F5B700"]; };
  const init = () => { if (top) return; const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    top = document.createElement("div"); top.id = "scTop"; top.innerHTML = "<i></i><i></i>"; document.body.appendChild(top);
    card = document.createElement("div"); card.id = "scLd"; card.setAttribute("role", "status"); card.setAttribute("aria-live", "polite"); document.body.appendChild(card); };
  const paint = () => { const [a, b] = col(); [top, card].forEach(x => { x.style.setProperty("--ld-a", a); x.style.setProperty("--ld-b", b); }); };
  return {
    topOn() { if (!ldCfg().on || !ldCfg().top) return; init(); paint(); clearTimeout(tmHide); top.classList.add("on"); },
    topOff(min = 0) { if (!top) return; clearTimeout(tmHide); tmHide = setTimeout(() => { if (!pend) top.classList.remove("on"); }, min); },
    net(d) { pend = Math.max(0, pend + d); if (pend && d > 0) { clearTimeout(tmTop); tmTop = setTimeout(() => { if (pend) this.topOn(); }, 220); } if (!pend) { clearTimeout(tmTop); this.topOff(150); } },
    pulse() { this.topOn(); this.topOff(420); },
    show(label) { if (!ldCfg().on) return; init(); paint(); const [a, b] = col(); const mk = window.SCLOGO ? SCLOGO.markSVG("#FBF8F2", b) : "";
      card.innerHTML = `<div class="ld-c"><div class="ld-ic">${mk}</div><div><b>${String(label || "Traitement en cours").replace(/[<>&]/g, "")}</b><small>Un instant<i></i><i></i><i></i></small></div></div>`; card.classList.add("on"); shownAt = Date.now(); this.topOn(); },
    hide() { if (!card) return; const w = Math.max(0, 1000 - (Date.now() - shownAt)); setTimeout(() => { card.classList.remove("on"); this.topOff(0); }, w); },
    /* exécute fn après avoir affiché l'animation (le navigateur a le temps de la dessiner) */
    run(label, fn) { if (!ldCfg().on) return fn(); this.show(label); return new Promise((ok, ko) => requestAnimationFrame(() => setTimeout(async () => { try { ok(await fn()); } catch (e) { ko(e); } finally { this.hide(); } }, 30))); }
  };
})();
(function () {
  /* échanges réseau */
  try { const f0 = window.fetch; if (f0 && !f0.__ld) { const f = function () { SCLOAD.net(1); let p; try { p = f0.apply(this, arguments); } catch (e) { SCLOAD.net(-1); throw e; } return p.then(r => { SCLOAD.net(-1); return r; }, e => { SCLOAD.net(-1); throw e; }); }; f.__ld = 1; window.fetch = f; } } catch (e) { }
  /* actions lourdes : nom de l'action → libellé */
  const HEAVY = [[/^(budImpGo|cnsImpGo|doFecImport|doImportPaste|ecImpOk|fdImpGo|finImpGo|importReleve|pcMapImport|pubMImp|trImp|fbImportGo|immoImpGo|bkImp.*)$|Imp(ort)?Go$/, "Import en cours"], [/liasse|2033|2050|2065|2067|cerfa|edi/i, "Préparation de la liasse fiscale"], [/fec/i, "Génération du FEC"], [/docx|word/i, "Création du document Word"], [/xls|excel/i, "Création du fichier Excel"], [/zip|archive|pack/i, "Préparation de l'archive"], [/pdf|print|imprim/i, "Création du PDF"], [/export|download|telech|dl[A-Z]/i, "Préparation de l'export"]];
  const NOT = /^(go|tab|sub|open|close|toggle|modal|wm|ment|col|pick|set|sel|menu|cancel)/i;
  const label = a => { if (NOT.test(a)) return ""; for (const [re, l] of HEAVY) if (re.test(a)) return l; return ""; };
  document.addEventListener("click", ev => { if (!ldCfg().on) return; const el = ev.target.closest && ev.target.closest("[data-act]"); if (!el || typeof ACT === "undefined") return; const a = el.dataset.act; const fn = ACT[a]; if (typeof fn !== "function") return;
    const l = label(a); if (!l || fn.__ld) return; if (window.navigator.standalone && /iP(hone|ad|od)/.test(navigator.userAgent)) return; /* partage iOS : il faut garder le geste de l'utilisateur */
    const w = function (el2, ev2) { el2 && el2.classList && el2.classList.add("ld-busy"); return SCLOAD.run(l, () => fn.call(this, el2, ev2)).finally(() => { try { el2 && el2.classList && el2.classList.remove("ld-busy"); } catch (e) { } }); };
    w.__ld = 1; w.__orig = fn; ACT[a] = w; }, true);
  /* import d'un fichier (relevé, FEC, balance, factures…) : animation pendant la lecture */
  document.addEventListener("change", ev => { if (!ldCfg().on) return; const el = ev.target; if (!el || el.type !== "file" || !el.files || !el.files.length || typeof CHG === "undefined") return; const k = el.dataset && el.dataset.ch; const fn = k && CHG[k];
    if (typeof fn === "function" && !fn.__ld) { const w = function (e2, ev2) { return SCLOAD.run("Import du fichier en cours", () => fn.call(this, e2, ev2)); }; w.__ld = 1; w.__orig = fn; CHG[k] = w; }
    else if (!k) { SCLOAD.show("Import du fichier en cours"); setTimeout(() => SCLOAD.hide(), 50); } }, true);
  /* Paramètres */
  if (typeof CHG !== "undefined") CHG.ldCfg = el => { const o = Object.assign(ldCfg(), { [el.dataset.k]: el.value === "1" ? 1 : 0 }); if (typeof S !== "undefined" && S) S.ldCfg = o; try { localStorage.setItem("sc:ldCfg", JSON.stringify(o)); } catch (e) { } if (typeof Store !== "undefined") Store.touch(); toast("Réglage enregistré"); render(); };
  const _p = typeof VIEWS !== "undefined" && VIEWS.params; if (typeof _p === "function") VIEWS.params = function () { const h = _p.apply(this, arguments); const c = ldCfg(); const sel = (k, l, hint) => `<label class="f">${l}<select class="in" data-ch="ldCfg" data-k="${k}"><option value="1" ${c[k] ? "selected" : ""}>Oui</option><option value="0" ${c[k] ? "" : "selected"}>Non</option></select>${hint ? `<small class="muted">${hint}</small>` : ""}</label>`;
    const card = `<section class="panel" style="margin-bottom:14px"><div class="panel-h"><h2>⏳ Animations de chargement</h2><span class="small muted">Interface</span></div><div class="panel-b"><div class="grid g2">${sel("on", "Animation pendant les imports et les exports (PDF, Excel, Word, liasses, FEC, relevés)", "Carte flottante avec le logo animé, environ 1 seconde ; le reste du logiciel ne « mouline » pas.")}${sel("top", "Barre de progression fine pendant les échanges avec le serveur", "Désactivée par défaut.")}</div></div></section>`;
    const i = h.indexOf('<div class="grid g2">'); return i < 0 ? h + card : h.slice(0, i) + card + h.slice(i); };
})();
