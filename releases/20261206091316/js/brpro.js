/* ============================================================================
   Balance de révision — présentation « pro »
   - plein écran par défaut avec un retour moderne : flèche « ← Comptabilité » en haut à gauche (ou Échap)
   - « Exporter ▾ » regroupe PDF, Excel, Filigrane et Couleurs (ils ne sont plus visibles en permanence)
   - comptes regroupés par classe avec sous-totaux, repliables d'un clic
   - typographie moderne : numéros de compte en gras discret, intitulés lisibles, montants alignés,
     variations en pastilles colorées, statuts en pastilles douces, survol et sélection fluides
   - clavier : ↑ ↓ pour passer d'un compte à l'autre, / pour chercher un compte, Entrée pour le panneau
   - Paramètres › Balance de révision : présentation pro Oui / Non, regroupement par classe Oui / Non
   ========================================================================== */
function brpJc(c) { let t = ""; try { const j = typeof journalBy === "function" ? journalBy(c) : null; t = String((j && (j.type || j.nature)) || "").toLowerCase(); } catch (e) { } c = String(c || "").toUpperCase();
  if (c === "AN" || /nouv/.test(t)) return "#7C8E8D"; if (/^V/.test(c) || /vente/.test(t)) return "#1E7A4F"; if (/^(AC|HA)/.test(c) || /achat/.test(t)) return "#C07A12"; if (/^(BQ|BN|BK|B\d)/.test(c) || /banq/.test(t)) return "#2C6E8F"; if (/^CA/.test(c) || /caisse/.test(t)) return "#13858A"; if (/^(OD|SA|PA)/.test(c)) return "#7A5AA6"; return "#5B6E6D"; }
function brpCfg() { let o = {}; try { o = (typeof S !== "undefined" && S && S.brpCfg) || {}; } catch (e) { } return Object.assign({ on: 1, grp: 1, fx: 1 }, o); }
const BRP_CL = { 1: ["Capitaux", "#0F3D3E"], 2: ["Immobilisations", "#2C6E8F"], 3: ["Stocks et en-cours", "#7A5AA6"], 4: ["Comptes de tiers", "#C07A12"], 5: ["Comptes financiers", "#1E7A4F"], 6: ["Charges", "#B4443A"], 7: ["Produits", "#3F8F3A"], 8: ["Comptes spéciaux", "#5B6E6D"] };
const BRP_P2 = { 10: "Capital et réserves", 11: "Report à nouveau", 12: "Résultat de l'exercice", 13: "Subventions d'investissement", 14: "Provisions réglementées", 15: "Provisions pour risques et charges", 16: "Emprunts et dettes assimilées", 17: "Dettes rattachées à des participations", 18: "Comptes de liaison", 20: "Immobilisations incorporelles", 21: "Immobilisations corporelles", 22: "Immobilisations mises en concession", 23: "Immobilisations en cours", 26: "Participations et créances rattachées", 27: "Autres immobilisations financières", 28: "Amortissements des immobilisations", 29: "Dépréciations des immobilisations", 31: "Matières premières", 32: "Autres approvisionnements", 33: "En-cours de production de biens", 34: "En-cours de production de services", 35: "Stocks de produits", 37: "Stocks de marchandises", 39: "Dépréciations des stocks", 40: "Fournisseurs et comptes rattachés", 41: "Clients et comptes rattachés", 42: "Personnel et comptes rattachés", 43: "Sécurité sociale et autres organismes sociaux", 44: "État et autres collectivités publiques", 45: "Groupe et associés", 46: "Débiteurs et créditeurs divers", 47: "Comptes transitoires ou d'attente", 48: "Comptes de régularisation", 49: "Dépréciations des comptes de tiers", 50: "Valeurs mobilières de placement", 51: "Banques et établissements financiers", 52: "Instruments de trésorerie", 53: "Caisse", 58: "Virements internes", 59: "Dépréciations des comptes financiers", 60: "Achats", 61: "Services extérieurs", 62: "Autres services extérieurs", 63: "Impôts, taxes et versements assimilés", 64: "Charges de personnel", 65: "Autres charges de gestion courante", 66: "Charges financières", 67: "Charges exceptionnelles", 68: "Dotations aux amortissements et provisions", 69: "Participation des salariés et impôts sur les bénéfices", 70: "Ventes de produits et services", 71: "Production stockée", 72: "Production immobilisée", 73: "Produits nets partiels", 74: "Subventions d'exploitation", 75: "Autres produits de gestion courante", 76: "Produits financiers", 77: "Produits exceptionnels", 78: "Reprises sur amortissements et provisions", 79: "Transferts de charges" };
(function () {
  if (typeof VIEWS === "undefined" || typeof VIEWS.balrev !== "function") return;
  UI._brpCol = UI._brpCol || {};
  const IC = { back: '<svg viewBox="0 0 20 20"><path d="M12.5 4.5 7 10l5.5 5.5"/></svg>', exp: '<svg viewBox="0 0 20 20"><path d="M10 3v9m0 0 3.5-3.5M10 12 6.5 8.5M4 14v2.5h12V14"/></svg>', chev: '<svg viewBox="0 0 20 20"><path d="m6 8 4 4 4-4"/></svg>' };
  const _v = VIEWS.balrev; VIEWS.balrev = function () { let h = _v.apply(this, arguments); if (!brpCfg().on) return h; const st = brState(); if ((st.mode && st.mode !== "rev") || h.indexOf('class="br-main') < 0) return h;
    return h.replace(/<div class="([^"]*)br-wrap/, (m, a) => `<div class="${a}brp br-wrap`); };
  const fmt = v => (typeof eur === "function" ? eur(v) : (v / 100).toFixed(2));
  /* après affichage : menu Exporter, retour, groupes par classe, pastilles */
  const _mar = modAfterRender; modAfterRender = function () { _mar.apply(this, arguments); try { if (UI.view !== "balrev" || !brpCfg().on) return; const w = document.querySelector("#app .brp"); if (!w) return; enhance(w); } catch (e) { logErr && logErr("balance pro", e); } };
  function enhance(w) { const st = brState(); const foc = typeof brxFocus === "function" ? brxFocus() : document.body.classList.contains("brx-focus");
    /* 1. retour moderne */
    const tb = w.querySelector(".br-title") || w.firstElementChild; if (foc && tb && !w.querySelector(".brp-back")) { const b = document.createElement("button"); b.className = "brp-back"; b.dataset.act = "brpBack"; let lab = "Retour"; try { const pv = NH.list[NH.i - 1]; if (pv && pv.lab) lab = String(pv.lab).split(" › ").pop(); } catch (e) { } b.title = "Revenir à la page précédente (Alt + ←) · Échap : quitter le plein écran"; b.innerHTML = IC.back + "<span>" + esc(lab.slice(0, 32)) + "</span><kbd>Alt ←</kbd>"; tb.insertBefore(b, tb.firstChild); }
    /* 2. menu Exporter */
    if (!w.querySelector(".brp-exp")) { const items = [...w.querySelectorAll('[data-act="brPdf"], [data-act="brXls"], .wm-chip, .ed-chip')].filter(x => !x.closest(".modal, .brp-pop")); if (items.length) { const box = document.createElement("div"); box.className = "brp-exp"; box.innerHTML = `<button type="button" class="brp-expb">${IC.exp}<span>Exporter</span>${IC.chev}</button><div class="brp-pop" role="menu"><div class="brp-ph">Éditions de la balance</div><div class="brp-pr"></div><div class="brp-ph">Mise en forme des éditions</div><div class="brp-pm"></div></div>`;
        items[0].parentNode.insertBefore(box, items[0]); const r1 = box.querySelector(".brp-pr"), r2 = box.querySelector(".brp-pm"); items.forEach(x => { (x.matches(".wm-chip, .ed-chip") ? r2 : r1).appendChild(x); }); if (!r2.children.length) { r2.previousElementSibling.remove(); r2.remove(); }
        box.querySelector(".brp-expb").addEventListener("click", ev => { ev.stopPropagation(); box.classList.toggle("open"); }); } }
    try { const th = w.querySelector('.br-t thead tr'); if (th) w.style.setProperty('--thh', th.offsetHeight + 'px'); } catch (e) { }
    /* 3. regroupement par classe et pastilles */
    const tbody = w.querySelector(".br-t tbody"); if (!tbody || tbody.dataset.brp) return; tbody.dataset.brp = "1"; const cols = (w.querySelector(".br-t thead tr") || { children: [] }).children.length || 10;
    const rows = [...tbody.querySelectorAll("tr.br-r")]; const ths = [...(w.querySelector(".br-t thead tr") || { children: [] }).children].map(t => (t.textContent || "").trim().toLowerCase());
    const iVar = ths.findIndex(t => t === "variation"), iN = ths.findIndex(t => t === "solde n"), iN1 = ths.findIndex(t => t === "solde n-1");
    rows.forEach(tr => { const td = tr.children; const vc = iVar >= 0 ? td[iVar] : null; if (vc && vc.textContent.trim()) { const t = vc.textContent.trim(); const neg = /^[-−]/.test(t); vc.innerHTML = `<span class="brp-v ${neg ? "dn" : "up"}">${neg ? "▼" : "▲"} ${t.replace(/^[-−]\s*/, "")}</span>`; }
      [iN, iN1].forEach(i => { const c = i >= 0 ? td[i] : null; if (c && /^[-−]/.test(c.textContent.trim())) c.classList.add("brp-neg"); }); });
    /* panneau des mouvements : apparition douce quand le compte change */
    if (brpCfg().fx && st.sel !== UI._brpLast) { const mp = w.querySelector(".br-mvp"); if (mp && UI._brpLast !== undefined) { mp.classList.remove("brp-in"); void mp.offsetWidth; mp.classList.add("brp-in"); } UI._brpLast = st.sel; }
    /* panneau des mouvements : en-tête du compte, journaux en étiquettes, lettres en pastilles */
    try { const mp = w.querySelector(".br-mvp"); if (mp && st.sel) { const R = brRows(st).rows.find(x => x.k === st.sel); const ph = mp.querySelector(".br-ph > span:first-child");
        if (R && ph && !ph.querySelector(".brp-mh")) { const per = /N-1 et N/.test(ph.textContent) ? "N-1 et N" : /N-1/.test(ph.textContent) ? "N-1" : "N"; ph.innerHTML = `<span class="brp-mh"><small>Mouvements ${per}</small><span><b>${esc(R.num)}</b>${esc(R.lib || "")}</span></span><span class="brp-ms ${R.sN < 0 ? "neg" : ""}"><small>Solde N</small>${fmt(R.sN)}</span>`; }
        const mth = [...(mp.querySelector(".br-mv thead tr") || { children: [] }).children].map(t => (t.textContent || "").trim().toLowerCase()); const iJ = mth.indexOf("jal"), iL = mth.findIndex(t => t === "let.");
        mp.querySelectorAll(".br-mv tbody tr.br-lr").forEach(tr => { const j = iJ >= 0 ? tr.children[iJ] : null; if (j && !j.querySelector(".brp-j")) { const c = j.textContent.trim(); j.innerHTML = `<span class="brp-j" style="--jc:${brpJc(c)}">${esc(c)}</span>`; }
          const l = iL >= 0 ? tr.children[iL] : null; if (l && !l.querySelector(".brp-lt") && l.textContent.trim()) l.innerHTML = `<span class="brp-lt">${esc(l.textContent.trim())}</span>`; }); } } catch (e) { }
    /* recherche : le texte trouvé est surligné dans les intitulés */
    const q = String((st.f || {}).lib || "").trim(); if (q.length > 1) { const re = new RegExp("(" + q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig"); rows.forEach(tr => { const td = tr.querySelector("td.br-lib"); if (!td || td.querySelector("mark")) return; const n = td.firstChild; if (n && n.nodeType === 3) { const sp = document.createElement("span"); sp.innerHTML = esc(n.nodeValue).replace(re, '<mark class="brp-hl">$1</mark>'); td.replaceChild(sp, n); } }); }
    if (!brpCfg().grp || st.type !== "gen" || !rows.length) return;
    let sorted = true; for (let i = 1; i < rows.length; i++) if ((rows[i].dataset.k || "") < (rows[i - 1].dataset.k || "")) { sorted = false; break; } if (!sorted) return;
    let list = []; try { const R = brRows(st); list = typeof brFilter === "function" ? brFilter(st, R.rows) : R.rows; } catch (e) { }
    const sum = {}; list.forEach(r => { [r.num[0], r.num.slice(0, 2)].forEach(c => { const s = sum[c] ||= { n: 0, sN: 0, s1: 0, done: 0 }; s.n++; s.sN += r.sN; s.s1 += r.s1; if (r.st === "valide" || r.st === "so") s.done++; }); });
    if (st.sel && brpHidden(String(st.sel))) { st.sel = null; st.lsel = []; setTimeout(render, 0); return; }
    { const em = w.querySelector(".br-mvp .br-empty"); if (em) em.textContent = "Synthèse : ouvrez une classe ou un compte principal, puis cliquez sur un compte pour afficher ses mouvements et le lettrer."; }
    const mk = (key, lev) => { const s = sum[key] || { n: 0, sN: 0, s1: 0, done: 0 }; const c = key[0]; const col = (BRP_CL[c] || ["", "#5B6E6D"])[1]; const lib = lev === 1 ? (BRP_CL[c] || ["Classe " + c])[0] : (BRP_P2[key] || (typeof accLib === "function" ? accLib(key) : "") || "Comptes " + key); const p = s.n ? Math.round(s.done / s.n * 100) : 0;
      const g = document.createElement("tr"); g.className = "brp-g l" + lev + (UI._brpCol[key] ? " closed" : ""); g.dataset.c = key; g.style.setProperty("--c", col);
      const lab = `<div class="brp-gi"><span class="brp-gc">${IC.chev}</span><span class="brp-gn">${esc(key)}</span><b>${esc(lib)}</b><small>${s.n} compte${s.n > 1 ? "s" : ""}</small><span class="brp-gp" title="${p} % révisés"><i style="width:${p}%"></i></span><small class="brp-gpp">${p} %</small></div>`;
      const v = s.sN - s.s1; const pill = v ? `<span class="brp-v ${v < 0 ? "dn" : "up"}">${v < 0 ? "▼" : "▲"} ${fmt(Math.abs(v))}</span>` : "";
      if (iN > 0) { let h = `<td colspan="${iN}" class="brp-gl">${lab}</td><td class="r brp-gv">${fmt(s.sN)}</td>`; let used = iN + 1; if (iN1 === iN + 1) { h += `<td class="r brp-gv">${fmt(s.s1)}</td>`; used++; if (iVar === iN1 + 1) { h += `<td class="r brp-gv">${pill}</td>`; used++; } } if (cols > used) h += `<td colspan="${cols - used}" class="brp-gr"></td>`; g.innerHTML = h; }
      else g.innerHTML = `<td colspan="${cols}" class="brp-gl">${lab}</td>`; return g; };
    let c1 = null, c2 = null; rows.forEach(tr => { const k = tr.dataset.k || ""; if (k[0] !== c1) { c1 = k[0]; c2 = null; tr.parentNode.insertBefore(mk(c1, 1), tr); } if (k.slice(0, 2) !== c2) { c2 = k.slice(0, 2); tr.parentNode.insertBefore(mk(c2, 2), tr); } });
    brpApply(tbody); brpLevels(w); }
  /* état replié / déplié (classes et comptes principaux), mémorisé */
  try { Object.assign(UI._brpCol, JSON.parse(localStorage.getItem("sc:brpCol") || "{}")); } catch (e) { }
  const saveCol = () => { try { localStorage.setItem("sc:brpCol", JSON.stringify(UI._brpCol)); } catch (e) { } };
  function brpHidden(k) { return !!(UI._brpCol[k[0]] || UI._brpCol[k.slice(0, 2)]); }
  function brpApply(tb) { tb.querySelectorAll("tr.brp-g").forEach(g => { const k = g.dataset.c; g.classList.toggle("closed", !!UI._brpCol[k]); if (k.length === 2) g.classList.toggle("brp-hid", !!UI._brpCol[k[0]]); });
    tb.querySelectorAll("tr.br-r").forEach(x => x.classList.toggle("brp-hid", brpHidden(x.dataset.k || ""))); }
  function brpLvl() { const ks = Object.keys(UI._brpCol).filter(k => UI._brpCol[k]); if (!ks.length) return 3; if (ks.some(k => k.length === 1)) return 1; return 2; }
  function brpLevels(w) { const host = w.querySelector(".brs-tabs") || w.querySelector(".br-bal"); if (!host || w.querySelector(".brp-lv")) return; const l = brpLvl();
    const h = `<span class="brp-lv" role="group" aria-label="Niveau de détail">${[[1, "Classes"], [2, "Comptes principaux"], [3, "Détail"]].map(([n, t]) => `<button data-act="brpLvl" data-v="${n}" class="${l === n ? "on" : ""}">${t}</button>`).join("")}</span>`;
    if (host.classList.contains("brs-tabs")) host.insertAdjacentHTML("beforeend", h); else host.insertAdjacentHTML("beforebegin", `<div style="margin:0 0 6px">${h}</div>`); }
  ACT.brpLvl = el => { const n = +el.dataset.v; const st = brState(); let list = []; try { list = brRows(st).rows; } catch (e) { } const C = {}; list.forEach(r => { if (n === 1) C[r.num[0]] = true; if (n === 2) C[r.num.slice(0, 2)] = true; }); UI._brpCol = C; saveCol();
    if (st.sel && brpHidden(String(st.sel))) { st.sel = null; st.lsel = []; } render(); };
  document.addEventListener("click", ev => { const g = ev.target.closest && ev.target.closest("tr.brp-g"); if (g) { const c = g.dataset.c; UI._brpCol[c] = !UI._brpCol[c]; saveCol(); brpApply(g.parentNode);
      const lv = document.querySelectorAll(".brp-lv button"); lv.forEach(b => b.classList.toggle("on", +b.dataset.v === brpLvl()));
      /* compte masqué : ses mouvements ne restent pas affichés (on revient à la synthèse) */
      const st = brState(); if (st.sel && brpHidden(String(st.sel))) { st.sel = null; st.lsel = []; render(); } return; }
    document.querySelectorAll(".brp-exp.open").forEach(b => { if (!b.contains(ev.target) || (ev.target.closest && ev.target.closest(".brp-pop [data-act]"))) b.classList.remove("open"); }); });
  /* clavier : ↑ ↓ comptes, / recherche */
  document.addEventListener("keydown", ev => { if (UI.view !== "balrev" || UI.modal || !brpCfg().on || ev.altKey || ev.ctrlKey || ev.metaKey) return; const t = ev.target; if (t && t.closest && t.closest("input, textarea, select, [contenteditable]")) return;
    if (ev.key !== "ArrowDown" && ev.key !== "ArrowUp") return; const R = [...document.querySelectorAll(".br-t tbody tr.br-r:not(.brp-hid)")]; if (!R.length) return; const st = brState(); let i = R.findIndex(r => r.dataset.k === st.sel); i = ev.key === "ArrowDown" ? Math.min(R.length - 1, i + 1) : Math.max(0, i - 1); ev.preventDefault(); const k = R[i].dataset.k; if (k === st.sel) return; st.lsel = []; st.sel = k; render();
    requestAnimationFrame(() => { const x = document.querySelector(`.br-t tbody tr.br-r[data-k="${CSS.escape(k)}"]`); if (x) x.scrollIntoView({ block: "nearest" }); }); });
  /* sélection instantanée : la ligne s'allume tout de suite, le reste suit à l'image suivante */
  document.addEventListener("click", ev => { if (UI.view !== "balrev" || !brpCfg().on || !brpCfg().fx) return; const tr = ev.target.closest && ev.target.closest("tr.br-r[data-act=brSel]"); if (!tr || ev.target.closest("[data-stop],input,select,button,a,.br-pj,[data-act=brStMenu],[data-act=brN1]")) return;
    ev.stopPropagation(); ev.preventDefault(); const tb = tr.parentNode; tb.querySelectorAll("tr.br-r.on").forEach(x => x.classList.remove("on")); tr.classList.add("on");
    const go = () => { try { ACT.brSel(tr, ev); } catch (e) { logErr && logErr("sélection balance", e); } };
    requestAnimationFrame(() => setTimeout(() => { if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) { try { document.startViewTransition(go); return; } catch (e) { } } go(); }, 0)); }, true);
  /* retour : quitte le plein écran et revient à la page précédente */
  ACT.brpBack = () => { UI._brxF = false; try { brxNatif(false); } catch (e) { } document.body.classList.remove("brx-focus"); try { if (typeof NH !== "undefined" && NH.i > 0) { nhGo(-1); return; } } catch (e) { } go("dashboard"); };
  CHG.brpCfg = el => { S.brpCfg = Object.assign(brpCfg(), { [el.dataset.k]: el.value === "1" ? 1 : 0 }); Store.touch(); toast("Réglage enregistré"); render(); };
  const _p = VIEWS.params; if (typeof _p === "function") VIEWS.params = function () { const h = _p.apply(this, arguments); const c = brpCfg(); const sel = (k, l, hint) => `<label class="f">${l}<select class="in" data-ch="brpCfg" data-k="${k}"><option value="1" ${c[k] ? "selected" : ""}>Oui</option><option value="0" ${c[k] ? "" : "selected"}>Non</option></select>${hint ? `<small class="muted">${hint}</small>` : ""}</label>`;
    const card = `<section class="panel" style="margin-bottom:14px"><div class="panel-h"><h2>✨ Balance de révision : présentation pro</h2></div><div class="panel-b"><div class="grid g2">${sel("on", "Présentation pro (retour moderne, menu Exporter, pastilles, clavier ↑ ↓ et /)")}${sel("grp", "Regrouper les comptes par classe avec sous-totaux", "Un clic sur une classe la replie.")}${sel("fx", "Sélection instantanée et transitions douces")}</div></div></section>`;
    const i = h.indexOf('<div class="grid g2">'); return i < 0 ? h + card : h.slice(0, i) + card + h.slice(i); };
  const css = document.createElement("style"); css.textContent = `
.brp{--ink:#13302F;--mut:#6B7F7E;--rule:#E8EFEE;--tint:#F4F9F8;--acc:#0F3D3E;font-feature-settings:"tnum" 1,"cv11" 1}
.brp .br-t{font-size:13.5px}.brp .mono,.brp td.mono,.brp b.mono{font-family:inherit!important;font-variant-numeric:tabular-nums;letter-spacing:-.005em}.brp .br-mv td{border-bottom:1px solid #F1F5F4;height:38px}.brp .br-mv thead th{font-size:10.5px!important;letter-spacing:.07em!important;text-transform:uppercase;color:#7C8E8D!important}.brp .br-t td.mono,.brp .br-t th.mono{font-family:inherit!important;font-variant-numeric:tabular-nums;letter-spacing:-.005em}
.brp .br-t thead th{font-size:10.5px!important;font-weight:700!important;letter-spacing:.07em!important;text-transform:uppercase;color:#7C8E8D!important;background:#FAFCFC!important}
.brp .br-t tbody tr.br-r td{color:var(--ink);border-bottom:1px solid #F1F5F4;height:42px;vertical-align:middle}
.brp .br-t tbody tr.br-r td:nth-child(2){color:#B8C5C4!important;font-size:11px}
.brp .br-t tbody tr.br-r td:nth-child(3){font-weight:650;color:var(--acc);letter-spacing:.01em}
.brp .br-t tbody tr.br-r td.br-lib{font-weight:500;color:#1F2D2C}
.brp .br-t tbody tr.br-r td.r{font-weight:550}.brp .br-t td.brp-neg{color:#9A2B1E}
.brp .br-t tbody tr.br-r{transition:background .12s ease;position:relative}.brp .br-t tbody tr.br-r:hover td{background:var(--tint)}
.brp .br-t tbody tr.br-r.on td{background:#E9F4F1!important}.brp .br-t tbody tr.br-r.on td:first-child{box-shadow:inset 3px 0 0 var(--acc)}
.brp .br-t tbody tr.br-r.br-sig td:nth-child(3){box-shadow:none}
.brp-v{display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:999px;font-size:12px;font-weight:700;white-space:nowrap}.brp-v.up{background:#EAF6EF;color:#1E6B45}.brp-v.dn{background:#FDECEE;color:#A8261A}
.brp .br-st{border-radius:999px!important;padding:3px 9px 3px 6px!important;font-size:12px!important;font-weight:600!important;border:0!important}
.brp-g td{padding:0!important;background:color-mix(in srgb,var(--c) 6%,#fff)!important;border-bottom:1px solid var(--rule)!important;cursor:pointer;height:40px}.brp-g td.brp-gv{padding:0 6px!important;font-weight:700;color:var(--ink);font-variant-numeric:tabular-nums;white-space:nowrap}
.brp-gi{display:flex;align-items:center;gap:10px;padding:9px 12px;font-size:13px;border-left:3px solid var(--c);white-space:nowrap}
.brp-gc svg{width:16px;height:16px;fill:none;stroke:#6B7F7E;stroke-width:2;transition:transform .2s}.brp-g.closed .brp-gc svg{transform:rotate(-90deg)}
.brp-gn{display:grid;place-items:center;width:22px;height:22px;border-radius:7px;background:var(--c);color:#fff;font-weight:800;font-size:12px}.brp-gi b{color:var(--ink);font-weight:700;min-width:150px}.brp-gi small{color:var(--mut);min-width:78px}.brp-gi small.brp-gpp{min-width:0}
.brp-gp{width:90px;height:5px;border-radius:9px;background:#E8EFEE;overflow:hidden;margin-left:4px}.brp-gp i{display:block;height:100%;background:var(--c);border-radius:9px}
.brp-gs{margin-left:18px;display:flex;flex-direction:column;align-items:flex-end;font-weight:700;color:var(--ink);font-variant-numeric:tabular-nums;line-height:1.1}.brp-gs+.brp-gs{margin-left:22px}.brp-gs small{font-size:10px;font-weight:600;color:var(--mut);text-transform:uppercase;letter-spacing:.06em}
.brp tr.brp-hid{display:none}
/* barre d'outils : boutons homogènes */
.brp .br-bar .btn.sm{height:34px;padding:0 12px;border-radius:10px;border:1px solid #E3EBEA;background:#fff;color:#13302F;font-weight:600;font-size:13px;box-shadow:none;transition:background .12s,border-color .12s}
.brp .br-bar .btn.sm:hover{background:#F4F9F8;border-color:#C9D8D6}.brp .br-bar .btn.sm.pri{background:#fff;color:#13302F;border-color:#E3EBEA}
.brp .br-bar .btn.ia-btn{background:#F3EEFF!important;color:#5B3BC4!important;border-color:#E2D8FF!important;background-image:none!important;box-shadow:none!important}.brp .br-bar .btn.ia-btn:hover{background:#EAE1FF}
/* paramètres de la balance */
.brp .bx-chips{display:flex;align-items:center;gap:6px;flex-wrap:wrap;cursor:pointer}.brp .bx-chips>svg{width:16px;height:16px;stroke:#6B7F7E}
.brp .bx-chip{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 10px;border-radius:999px;background:#F4F8F7;border:1px solid #E3EBEA;font-size:12.5px;font-weight:600;color:#13302F}
.brp .bx-chip small{font-size:10px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#7C8E8D}.brp .bx-edit{font-size:12.5px;font-weight:700;color:#13585A;padding:0 6px}.brp .bx-chips:hover .bx-chip{border-color:#C9D8D6}
/* analyse IA */
.brp .ia-glob{display:flex;align-items:center;gap:8px;flex-wrap:wrap;background:#FAFCFC;border-top:1px solid #EEF3F2;border-bottom:1px solid #EEF3F2;padding:6px 12px;font-size:12.5px}
/* filtres de colonnes */
.brp .br-frow .in,.brp .br-frow select{height:30px;border-radius:8px;border:1px solid #E3EBEA;background:#fff;font-size:12.5px;box-shadow:none}.brp .br-frow .in:focus,.brp .br-frow select:focus{border-color:#13585A;box-shadow:0 0 0 3px rgba(19,88,90,.12);outline:0}
/* panneau des mouvements */
.brp .br-ph{display:flex;align-items:center;gap:10px;padding:10px 14px!important;background:#fff!important;border-bottom:1px solid #E8EFEE}
.brp .br-ph{flex-wrap:wrap}.brp .br-ph>span:first-child{display:flex;align-items:center;gap:16px;flex:1 1 100%;min-width:0;justify-content:space-between}
.brp-mh{display:flex;flex-direction:column;min-width:0;line-height:1.2}.brp-mh small,.brp-ms small{font-size:10px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:#7C8E8D}.brp-mh>span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:15px;font-weight:600;color:#13302F}.brp-mh b{color:#0F3D3E;margin-right:8px;font-weight:800}
.brp-ms{display:flex;flex-direction:column;align-items:flex-end;font-weight:800;font-size:15px;color:#0F3D3E;font-variant-numeric:tabular-nums;line-height:1.2;white-space:nowrap}.brp-ms.neg{color:#9A2B1E}
.brp .br-mv tbody tr.br-lr td{height:40px;border-bottom:1px solid #F1F5F4;color:#13302F}.brp .br-mv tbody tr.br-lr:hover td{background:#F4F9F8}.brp .br-mv tbody tr.br-lr.on td{background:#E9F4F1}
.brp .br-mv td.r{font-weight:550}.brp .br-mv .br-lib{font-weight:500}
.brp-j{display:inline-grid;place-items:center;min-width:30px;height:20px;padding:0 6px;border-radius:6px;font-size:11px;font-weight:800;letter-spacing:.03em;color:var(--jc);background:color-mix(in srgb,var(--jc) 12%,#fff)}
.brp-lt{display:inline-block;min-width:22px;padding:1px 6px;border-radius:6px;background:#EAF6EF;color:#1E6B45;font-size:11px;font-weight:800;text-align:center}
.brp .br-mv tfoot td{background:#F7FAF9!important;border-top:1px solid #E3EBEA;height:38px;color:#0F3D3E}.brp .br-mv tfoot tr.br-sold td{background:#EEF5F3!important;font-weight:700}
.brp .lt-acts .btn.sm{height:32px;border-radius:9px;font-weight:600}.brp .lt-acts .btn.sm.pri{background:#0F3D3E;border-color:#0F3D3E;color:#fff}.brp .lt-acts .btn.sm.pri:disabled{background:#B8C9C7;border-color:#B8C9C7}
/* pied de balance */
.brp .br-tf2 td{background:#fff!important}.brp .br-tfr{display:flex;gap:8px;flex-wrap:wrap;padding:6px 4px}.brp .br-rc{display:inline-flex;align-items:center;gap:8px;height:30px;padding:0 12px;border-radius:999px;background:#F4F8F7;border:1px solid #E3EBEA}.brp .br-rc small{font-size:10.5px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:#7C8E8D}.brp .br-rc.ok b{color:#1E7A4F}.brp .br-rc.ko b{color:#C2364B}
.brp .br-t tfoot tr.br-tf1 td{background:#F7FAF9!important;border-top:1px solid #E3EBEA;height:40px;font-weight:700}

.brp-g.l2 td{background:#fff!important;height:36px}.brp-g.l2 .brp-gi{padding-left:34px;border-left:3px solid transparent;font-size:12.5px}.brp-g.l2 .brp-gn{background:transparent;color:var(--c);border:1.5px solid var(--c);width:auto;min-width:26px;padding:0 4px}.brp-g.l2 .brp-gi b{font-weight:600;min-width:290px}.brp-g.l2 td.brp-gv{font-weight:600}.brp-g.l2 .brp-gp{display:none}.brp mark.brp-hl{background:#FFF1B8;color:inherit;border-radius:3px;padding:0 1px}
.brp-g.l2+tr.br-r td:first-child,.brp tr.br-r td:first-child{}.brp tr.br-r td:nth-child(3){padding-left:18px!important}
.brp-lv{margin-left:auto;display:inline-flex;align-self:center;background:#EEF3F2;border-radius:10px;padding:3px;gap:2px;flex:none}.brp-lv button{border:0;background:none;padding:5px 10px!important;border-radius:8px;font-size:12px!important;font-weight:600;color:#5B6E6D;cursor:pointer;white-space:nowrap}.brp-lv button.on{background:#fff;color:#0F3D3E;box-shadow:0 1px 3px rgba(15,61,62,.15)}.brs-tabs .brp-lv button::after,.brp-lv button::after{display:none!important}.brp .br-t thead tr.br-frow th{top:var(--thh,34px)!important}.brp .brs-pg{display:flex!important;align-items:center;gap:6px;flex-wrap:wrap;padding:6px 10px!important;border-top:1px solid var(--rule)}.brp .brs-pg select{width:120px!important;flex:none!important;height:30px;font-size:12.5px;padding:0 26px 0 10px;border-radius:8px}.brp-gpp{font-size:11px!important}
.brp-back{display:inline-flex;align-items:center;gap:8px;height:34px;padding:0 12px 0 8px;margin-right:10px;border:1px solid var(--rule);border-radius:999px;background:#fff;color:var(--ink);font-weight:600;font-size:13px;cursor:pointer;transition:background .15s,box-shadow .15s}
.brp-back:hover{background:var(--tint);box-shadow:0 4px 14px -8px rgba(15,61,62,.45)}.brp-back svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}.brp-back kbd{font:600 10.5px system-ui,sans-serif;color:var(--mut);border:1px solid var(--rule);border-radius:6px;padding:1px 5px;background:#FAFCFC}
body.brx-focus .brp .bx-t [data-act="brxFull"]{display:none!important}
.brp-exp{position:relative;display:inline-flex}.brp-expb{display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 12px;border-radius:10px;border:1px solid var(--acc);background:var(--acc);color:#fff;font-weight:600;font-size:13px;cursor:pointer}.brp-expb svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.brp-expb svg:last-child{width:14px;transition:transform .2s}.brp-exp.open .brp-expb svg:last-child{transform:rotate(180deg)}
.brp-pop{display:none;position:absolute;right:0;top:calc(100% + 6px);z-index:60;min-width:260px;background:#fff;border:1px solid var(--rule);border-radius:14px;padding:8px;box-shadow:0 22px 50px -20px rgba(15,61,62,.45)}.brp-exp.open .brp-pop{display:block;animation:brpPop .16s ease-out}@keyframes brpPop{from{opacity:0;transform:translateY(-4px)}}
.brp-ph{font-size:10.5px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:var(--mut);padding:6px 8px 4px}.brp-pr,.brp-pm{display:flex;flex-wrap:wrap;gap:6px;padding:2px 6px 8px}.brp-pr .btn{flex:1}.brp-pm .wm-chip,.brp-pm .ed-chip{width:100%}
.brp tr.brp-flash td{animation:brpFl .5s ease}@keyframes brpFl{0%{background:#D9F2E4}100%{background:inherit}}
.brp .br-mvp.brp-in{animation:brpIn .22s ease-out}@keyframes brpIn{from{opacity:.35;transform:translateX(8px)}}
.brp .br-mvp{view-transition-name:brp-mvp}::view-transition-old(brp-mvp),::view-transition-new(brp-mvp){animation-duration:.18s}::view-transition-old(root),::view-transition-new(root){animation:none}
@media(prefers-reduced-motion:reduce){.brp *{transition:none!important;animation:none!important}}`; document.head.appendChild(css);
})();
