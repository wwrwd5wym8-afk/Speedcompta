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
function brpCfg() { let o = {}; try { o = (typeof S !== "undefined" && S && S.brpCfg) || {}; } catch (e) { } return Object.assign({ on: 1, grp: 1, qa: 1, pv: 1, fx: 1 }, o); }
const BRP_CL = { 1: ["Capitaux", "#0F3D3E"], 2: ["Immobilisations", "#2C6E8F"], 3: ["Stocks et en-cours", "#7A5AA6"], 4: ["Comptes de tiers", "#C07A12"], 5: ["Comptes financiers", "#1E7A4F"], 6: ["Charges", "#B4443A"], 7: ["Produits", "#3F8F3A"], 8: ["Comptes spéciaux", "#5B6E6D"] };
(function () {
  if (typeof VIEWS === "undefined" || typeof VIEWS.balrev !== "function") return;
  UI._brpCol = UI._brpCol || {};
  const IC = { back: '<svg viewBox="0 0 20 20"><path d="M12.5 4.5 7 10l5.5 5.5"/></svg>', exp: '<svg viewBox="0 0 20 20"><path d="M10 3v9m0 0 3.5-3.5M10 12 6.5 8.5M4 14v2.5h12V14"/></svg>', chev: '<svg viewBox="0 0 20 20"><path d="m6 8 4 4 4-4"/></svg>' };
  const _v = VIEWS.balrev; VIEWS.balrev = function () { let h = _v.apply(this, arguments); if (!brpCfg().on) return h; const st = brState(); if ((st.mode && st.mode !== "rev") || h.indexOf('class="br-main') < 0) return h;
    return h.replace(/<div class="([^"]*)br-wrap/, (m, a) => `<div class="${a}brp br-wrap`); };
  const fmt = v => (typeof eur === "function" ? eur(v) : (v / 100).toFixed(2));
  /* après affichage : menu Exporter, retour, groupes par classe, pastilles */
  const _mar = modAfterRender; modAfterRender = function () { _mar.apply(this, arguments); try { if (UI.view !== "balrev" || !brpCfg().on) return; const w = document.querySelector("#app .brp"); if (!w) return; enhance(w); } catch (e) { logErr && logErr("balance pro", e); } };
  function enhance(w) { const st = brState(); const foc = document.body.classList.contains("brx-focus");
    /* 1. retour moderne */
    const tb = w.querySelector(".br-title") || w.firstElementChild; if (foc && tb && !w.querySelector(".brp-back")) { const b = document.createElement("button"); b.className = "brp-back"; b.dataset.act = "brxFull"; b.title = "Revenir à l'affichage normal (Échap)"; b.innerHTML = IC.back + "<span>Comptabilité</span><kbd>Échap</kbd>"; tb.insertBefore(b, tb.firstChild); }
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
    /* actions rapides au survol (statut en un clic) */
    if (brpCfg().qa && !(exCur() || {}).cloture) rows.forEach(tr => { const td = tr.querySelector("td.br-lib"); if (!td || td.querySelector(".brp-qa")) return; const k = tr.dataset.k;
      td.insertAdjacentHTML("beforeend", `<span class="brp-qa" data-stop="1"><button data-act="brpQs" data-k="${esc(k)}" data-v="valide" title="Marquer révisé">✓</button><button data-act="brpQs" data-k="${esc(k)}" data-v="encours" title="En cours">…</button><button data-act="brpQs" data-k="${esc(k)}" data-v="anomalie" title="Non conforme">✕</button><button data-act="brpQs" data-k="${esc(k)}" data-v="" title="Remettre à réviser">↺</button></span>`); });
    /* panneau des mouvements : apparition douce quand le compte change */
    if (brpCfg().fx && st.sel !== UI._brpLast) { const mp = w.querySelector(".br-mvp"); if (mp && UI._brpLast !== undefined) { mp.classList.remove("brp-in"); void mp.offsetWidth; mp.classList.add("brp-in"); } UI._brpLast = st.sel; }
    if (!brpCfg().grp || st.type !== "gen" || !rows.length) return; const num = tr => { const k = tr.dataset.k || ""; return k[0]; };
    let sorted = true; for (let i = 1; i < rows.length; i++) if ((rows[i].dataset.k || "") < (rows[i - 1].dataset.k || "")) { sorted = false; break; } if (!sorted) return;
    let list = []; try { const R = brRows(st); list = typeof brFilter === "function" ? brFilter(st, R.rows) : R.rows; } catch (e) { }
    const sum = {}; list.forEach(r => { const c = r.num[0]; const s = sum[c] ||= { n: 0, sN: 0, s1: 0, done: 0 }; s.n++; s.sN += r.sN; s.s1 += r.s1; if (r.st === "valide" || r.st === "so") s.done++; });
    let cur = null; rows.forEach(tr => { const c = num(tr); if (c !== cur) { cur = c; const s = sum[c] || { n: 0, sN: 0, s1: 0, done: 0 }; const [lib, col] = BRP_CL[c] || ["Classe " + c, "#5B6E6D"]; const closed = !!UI._brpCol[c]; const p = s.n ? Math.round(s.done / s.n * 100) : 0;
        const g = document.createElement("tr"); g.className = "brp-g" + (closed ? " closed" : ""); g.dataset.c = c; g.style.setProperty("--c", col);
        g.innerHTML = `<td colspan="${cols}"><div class="brp-gi"><span class="brp-gc">${IC.chev}</span><span class="brp-gn">${esc(c)}</span><b>${esc(lib)}</b><small>${s.n} compte${s.n > 1 ? "s" : ""}</small><span class="brp-gp" title="${p} % révisés"><i style="width:${p}%"></i></span><small class="brp-gpp">${p} % révisés</small><span class="brp-gs"><small>Solde N</small>${fmt(s.sN)}</span>${st.n1 ? `<span class="brp-gs"><small>Solde N-1</small>${fmt(s.s1)}</span>` : ""}</div></td>`;
        tr.parentNode.insertBefore(g, tr); } if (UI._brpCol[c]) tr.classList.add("brp-hid"); }); }
  document.addEventListener("click", ev => { const g = ev.target.closest && ev.target.closest("tr.brp-g"); if (g) { const c = g.dataset.c; UI._brpCol[c] = !UI._brpCol[c]; g.classList.toggle("closed", !!UI._brpCol[c]); const tb = g.parentNode; tb.querySelectorAll("tr.br-r").forEach(x => { if ((x.dataset.k || "")[0] === c) x.classList.toggle("brp-hid", !!UI._brpCol[c]); }); return; }
    document.querySelectorAll(".brp-exp.open").forEach(b => { if (!b.contains(ev.target) || (ev.target.closest && ev.target.closest(".brp-pop [data-act]"))) b.classList.remove("open"); }); });
  /* clavier : ↑ ↓ comptes, / recherche */
  document.addEventListener("keydown", ev => { if (UI.view !== "balrev" || UI.modal || !brpCfg().on || ev.altKey || ev.ctrlKey || ev.metaKey) return; const t = ev.target; if (t && t.closest && t.closest("input, textarea, select, [contenteditable]")) return;
    if (ev.key === "/") { const i = document.querySelector('.br-t .br-frow input[data-f="num"], .br-t .br-frow input'); if (i) { ev.preventDefault(); i.focus(); i.select && i.select(); } return; }
    if (ev.key !== "ArrowDown" && ev.key !== "ArrowUp") return; const R = [...document.querySelectorAll(".br-t tbody tr.br-r:not(.brp-hid)")]; if (!R.length) return; const st = brState(); let i = R.findIndex(r => r.dataset.k === st.sel); i = ev.key === "ArrowDown" ? Math.min(R.length - 1, i + 1) : Math.max(0, i - 1); ev.preventDefault(); const k = R[i].dataset.k; if (k === st.sel) return; st.lsel = []; st.sel = k; render();
    requestAnimationFrame(() => { const x = document.querySelector(`.br-t tbody tr.br-r[data-k="${CSS.escape(k)}"]`); if (x) x.scrollIntoView({ block: "nearest" }); }); });
  /* sélection instantanée : la ligne s'allume tout de suite, le reste suit à l'image suivante */
  document.addEventListener("click", ev => { if (UI.view !== "balrev" || !brpCfg().on || !brpCfg().fx) return; const tr = ev.target.closest && ev.target.closest("tr.br-r[data-act=brSel]"); if (!tr || ev.target.closest("[data-stop],input,select,button,a,.br-pj,[data-act=brStMenu],[data-act=brN1]")) return;
    ev.stopPropagation(); ev.preventDefault(); const tb = tr.parentNode; tb.querySelectorAll("tr.br-r.on").forEach(x => x.classList.remove("on")); tr.classList.add("on");
    const go = () => { try { ACT.brSel(tr, ev); } catch (e) { logErr && logErr("sélection balance", e); } };
    requestAnimationFrame(() => setTimeout(() => { if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) { try { document.startViewTransition(go); return; } catch (e) { } } go(); }, 0)); }, true);
  ACT.brpQs = el => { const st = brState(); const k = el.dataset.k; try { brSetSt([k], el.dataset.v, brRows(st).rows); } catch (e) { toast(e.message || String(e)); return; } const tr = el.closest("tr"); if (tr) { tr.classList.add("brp-flash"); } setTimeout(render, 120);
    toast((BR_ST[el.dataset.v] || BR_ST[""]).l + " : " + k); };
  /* aperçu au survol : soldes mois par mois N et N-1 */
  let pvT = 0, pvK = ""; const pv = () => { let d = document.getElementById("brpPv"); if (!d) { d = document.createElement("div"); d.id = "brpPv"; document.body.appendChild(d); } return d; };
  function monthly(k, du, au) { const M = {}; for (const { l, e } of flat({ from: du, to: au })) { if (l.compte !== k) continue; const m = e.date.slice(0, 7); M[m] = (M[m] || 0) + (l.debit || 0) - (l.credit || 0); } return M; }
  function pvHTML(r) { const st = brState(); const P = brPeriod(st, exCur()); const mN = monthly(r.k, P.du, P.au), m1 = P.p1 ? monthly(r.k, P.p1.du, P.p1.au) : {};
    const ms = []; let d = new Date(P.du.slice(0, 7) + "-01T12:00:00"); const end = P.au.slice(0, 7); for (let i = 0; i < 24; i++) { const k = d.toISOString().slice(0, 7); ms.push(k); if (k >= end) break; d.setMonth(d.getMonth() + 1); }
    const sh = (k, n) => { const [y, m] = k.split("-").map(Number); return (y + n) + "-" + String(m).padStart(2, "0"); };
    let cN = 0, c1 = 0; const SN = ms.map(k => (cN += mN[k] || 0)), S1 = ms.map(k => (c1 += m1[sh(k, -1)] || 0)); const all = SN.concat(P.p1 ? S1 : []); const mx = Math.max(1, ...all.map(Math.abs)); const W = 260, H = 86, bw = W / ms.length;
    const y = v => H / 2 - v / mx * (H / 2 - 4); const line = A => A.map((v, i) => (i ? "L" : "M") + (i * bw + bw / 2).toFixed(1) + " " + y(v).toFixed(1)).join(" ");
    const bars = ms.map((k, i) => { const v = mN[k] || 0; if (!v) return ""; const h = Math.abs(v) / mx * (H / 2 - 4); return `<rect x="${(i * bw + 2).toFixed(1)}" width="${Math.max(2, bw - 4).toFixed(1)}" y="${(v > 0 ? H / 2 - h : H / 2).toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${v > 0 ? "#9CD3B6" : "#F2B8BF"}"/>`; }).join("");
    const MO = "JFMAMJJASOND";
    return `<div class="brp-pvh"><b>${esc(r.num)}</b><span>${esc(r.lib || "")}</span></div><div class="brp-pvk"><span><small>Solde N</small>${fe(r.sN)}</span>${P.p1 ? `<span><small>Solde N-1</small>${fe(r.s1)}</span>` : ""}${r.s1 ? `<span><small>Variation</small><i class="${r.v >= 0 ? "up" : "dn"}">${r.v >= 0 ? "+" : ""}${String(r.pct).replace(".", ",")} %</i></span>` : ""}</div>
      <svg viewBox="0 0 ${W} ${H + 14}" class="brp-pvc"><line x1="0" x2="${W}" y1="${H / 2}" y2="${H / 2}" stroke="#E3EBEA"/>${bars}${P.p1 ? `<path d="${line(S1)}" fill="none" stroke="#A9BAB8" stroke-width="1.6" stroke-dasharray="3 3"/>` : ""}<path d="${line(SN)}" fill="none" stroke="#0F3D3E" stroke-width="2.2" stroke-linejoin="round"/>${ms.map((k, i) => `<text x="${(i * bw + bw / 2).toFixed(1)}" y="${H + 11}" text-anchor="middle">${MO[+k.slice(5) - 1]}</text>`).join("")}</svg>
      <div class="brp-pvl"><span><i style="background:#0F3D3E"></i>Solde cumulé N</span>${P.p1 ? `<span><i style="background:#A9BAB8"></i>N-1</span>` : ""}<span><i style="background:#9CD3B6"></i>Mouvements du mois</span></div>`; }
  const fe = v => (typeof eur === "function" ? eur(v) : (v / 100).toFixed(2));
  document.addEventListener("mouseover", ev => { if (UI.view !== "balrev" || !brpCfg().on || !brpCfg().pv) return; const tr = ev.target.closest && ev.target.closest(".brp tr.br-r"); const k = tr ? tr.dataset.k : "";
    if (k === pvK) return; pvK = k; clearTimeout(pvT); const d = document.getElementById("brpPv"); if (d) d.classList.remove("on"); if (!tr || brState().type !== "gen") return;
    pvT = setTimeout(() => { try { const st = brState(); const r = brRows(st).rows.find(x => x.k === k); if (!r) return; const box = pv(); box.innerHTML = pvHTML(r); const rc = tr.getBoundingClientRect(); const lib = tr.querySelector("td.br-lib") || tr; const lc = lib.getBoundingClientRect();
      let top = rc.bottom + 6; if (top + 210 > innerHeight) top = rc.top - 216; box.style.top = Math.max(8, top) + "px"; box.style.left = Math.min(innerWidth - 300, Math.max(8, lc.left)) + "px"; box.classList.add("on"); } catch (e) { } }, 650); });
  document.addEventListener("scroll", () => { const d = document.getElementById("brpPv"); if (d) d.classList.remove("on"); pvK = ""; }, true);
  document.addEventListener("mousedown", () => { const d = document.getElementById("brpPv"); if (d) d.classList.remove("on"); clearTimeout(pvT); }, true);
  CHG.brpCfg = el => { S.brpCfg = Object.assign(brpCfg(), { [el.dataset.k]: el.value === "1" ? 1 : 0 }); Store.touch(); toast("Réglage enregistré"); render(); };
  const _p = VIEWS.params; if (typeof _p === "function") VIEWS.params = function () { const h = _p.apply(this, arguments); const c = brpCfg(); const sel = (k, l, hint) => `<label class="f">${l}<select class="in" data-ch="brpCfg" data-k="${k}"><option value="1" ${c[k] ? "selected" : ""}>Oui</option><option value="0" ${c[k] ? "" : "selected"}>Non</option></select>${hint ? `<small class="muted">${hint}</small>` : ""}</label>`;
    const card = `<section class="panel" style="margin-bottom:14px"><div class="panel-h"><h2>✨ Balance de révision : présentation pro</h2></div><div class="panel-b"><div class="grid g2">${sel("on", "Présentation pro (retour moderne, menu Exporter, pastilles, clavier ↑ ↓ et /)")}${sel("grp", "Regrouper les comptes par classe avec sous-totaux", "Un clic sur une classe la replie.")}${sel("qa", "Actions rapides au survol d'un compte", "✓ révisé, … en cours, ✕ non conforme, ↺ à réviser, sans ouvrir le compte.")}${sel("pv", "Aperçu mois par mois au survol d'un compte", "Courbe du solde N et N-1 et mouvements du mois.")}${sel("fx", "Sélection instantanée et transitions douces")}</div></div></section>`;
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
.brp-g td{padding:0!important;background:#fff!important;border-bottom:1px solid var(--rule)!important;cursor:pointer}
.brp-gi{display:flex;align-items:center;gap:10px;padding:9px 12px;font-size:13px;border-left:3px solid var(--c);background:linear-gradient(90deg,color-mix(in srgb,var(--c) 7%,#fff),#fff 60%)}
.brp-gc svg{width:16px;height:16px;fill:none;stroke:#6B7F7E;stroke-width:2;transition:transform .2s}.brp-g.closed .brp-gc svg{transform:rotate(-90deg)}
.brp-gn{display:grid;place-items:center;width:22px;height:22px;border-radius:7px;background:var(--c);color:#fff;font-weight:800;font-size:12px}.brp-gi b{color:var(--ink);font-weight:700}.brp-gi small{color:var(--mut)}
.brp-gp{width:90px;height:5px;border-radius:9px;background:#E8EFEE;overflow:hidden;margin-left:4px}.brp-gp i{display:block;height:100%;background:var(--c);border-radius:9px}
.brp-gs{margin-left:18px;display:flex;flex-direction:column;align-items:flex-end;font-weight:700;color:var(--ink);font-variant-numeric:tabular-nums;line-height:1.1}.brp-gs+.brp-gs{margin-left:22px}.brp-gs small{font-size:10px;font-weight:600;color:var(--mut);text-transform:uppercase;letter-spacing:.06em}
.brp tr.brp-hid{display:none}.brp .br-t thead tr.br-frow th{top:var(--thh,34px)!important}.brp .brs-pg{display:flex!important;align-items:center;gap:6px;flex-wrap:wrap;padding:6px 10px!important;border-top:1px solid var(--rule)}.brp .brs-pg select.in{width:auto!important;height:30px;font-size:12.5px;padding:0 26px 0 10px;border-radius:8px}.brp-gpp{font-size:11px!important}
.brp-back{display:inline-flex;align-items:center;gap:8px;height:34px;padding:0 12px 0 8px;margin-right:10px;border:1px solid var(--rule);border-radius:999px;background:#fff;color:var(--ink);font-weight:600;font-size:13px;cursor:pointer;transition:background .15s,box-shadow .15s}
.brp-back:hover{background:var(--tint);box-shadow:0 4px 14px -8px rgba(15,61,62,.45)}.brp-back svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}.brp-back kbd{font:600 10.5px system-ui,sans-serif;color:var(--mut);border:1px solid var(--rule);border-radius:6px;padding:1px 5px;background:#FAFCFC}
body.brx-focus .brp .bx-t [data-act="brxFull"]{display:none!important}
.brp-exp{position:relative;display:inline-flex}.brp-expb{display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 12px;border-radius:10px;border:1px solid var(--acc);background:var(--acc);color:#fff;font-weight:600;font-size:13px;cursor:pointer}.brp-expb svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.brp-expb svg:last-child{width:14px;transition:transform .2s}.brp-exp.open .brp-expb svg:last-child{transform:rotate(180deg)}
.brp-pop{display:none;position:absolute;right:0;top:calc(100% + 6px);z-index:60;min-width:260px;background:#fff;border:1px solid var(--rule);border-radius:14px;padding:8px;box-shadow:0 22px 50px -20px rgba(15,61,62,.45)}.brp-exp.open .brp-pop{display:block;animation:brpPop .16s ease-out}@keyframes brpPop{from{opacity:0;transform:translateY(-4px)}}
.brp-ph{font-size:10.5px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:var(--mut);padding:6px 8px 4px}.brp-pr,.brp-pm{display:flex;flex-wrap:wrap;gap:6px;padding:2px 6px 8px}.brp-pr .btn{flex:1}.brp-pm .wm-chip,.brp-pm .ed-chip{width:100%}
.brp td.br-lib{position:relative}.brp-qa{position:absolute;right:4px;top:50%;transform:translateY(-50%);display:none;gap:3px;background:linear-gradient(90deg,rgba(244,249,248,0),#F4F9F8 18%);padding-left:16px}
.brp tr.br-r:hover .brp-qa{display:inline-flex}.brp tr.br-r.on .brp-qa{background:linear-gradient(90deg,rgba(233,244,241,0),#E9F4F1 18%)}
.brp-qa button{width:24px;height:24px;border-radius:7px;border:1px solid #D7E3E1;background:#fff;font-size:12px;font-weight:800;color:#3F5958;cursor:pointer;display:grid;place-items:center;transition:transform .1s,background .1s}.brp-qa button:hover{transform:translateY(-1px)}
.brp-qa button[data-v=valide]:hover{background:#1E7A4F;color:#fff;border-color:#1E7A4F}.brp-qa button[data-v=anomalie]:hover{background:#C2364B;color:#fff;border-color:#C2364B}.brp-qa button[data-v=encours]:hover{background:#2C6E8F;color:#fff;border-color:#2C6E8F}
.brp tr.brp-flash td{animation:brpFl .5s ease}@keyframes brpFl{0%{background:#D9F2E4}100%{background:inherit}}
.brp .br-mvp.brp-in{animation:brpIn .22s ease-out}@keyframes brpIn{from{opacity:.35;transform:translateX(8px)}}
.brp .br-mvp{view-transition-name:brp-mvp}::view-transition-old(brp-mvp),::view-transition-new(brp-mvp){animation-duration:.18s}::view-transition-old(root),::view-transition-new(root){animation:none}
#brpPv{position:fixed;z-index:9000;width:292px;background:#fff;border:1px solid #E3EBEA;border-radius:16px;padding:12px 14px 10px;box-shadow:0 24px 60px -24px rgba(15,61,62,.5);pointer-events:none;opacity:0;transform:translateY(4px);transition:opacity .15s,transform .15s;font-family:inherit}
#brpPv.on{opacity:1;transform:none}.brp-pvh{display:flex;gap:8px;align-items:baseline;font-size:13px;margin-bottom:6px;white-space:nowrap;overflow:hidden}.brp-pvh b{color:#0F3D3E}.brp-pvh span{color:#26403F;overflow:hidden;text-overflow:ellipsis}
.brp-pvk{display:flex;gap:14px;margin-bottom:6px}.brp-pvk span{display:flex;flex-direction:column;font-weight:700;font-size:13px;color:#13302F;font-variant-numeric:tabular-nums}.brp-pvk small{font-size:10px;font-weight:600;color:#7C8E8D;text-transform:uppercase;letter-spacing:.06em}.brp-pvk i{font-style:normal}.brp-pvk i.up{color:#1E7A4F}.brp-pvk i.dn{color:#B42318}
.brp-pvc{width:100%;height:auto;display:block}.brp-pvc text{font-size:8.5px;fill:#8A9C9B}.brp-pvl{display:flex;gap:10px;flex-wrap:wrap;font-size:10.5px;color:#6B7F7E;margin-top:2px}.brp-pvl i{display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:4px;vertical-align:-1px}
@media(prefers-reduced-motion:reduce){.brp *{transition:none!important;animation:none!important}}`; document.head.appendChild(css);
})();
