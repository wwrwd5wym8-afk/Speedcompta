/* ============================================================================
   Balance de révision — tableau de bord moderne au-dessus de la balance
   - anneau d'avancement de la révision + répartition par statut (cliquable : filtre le statut)
   - résultat N / N-1 avec écart, équilibre débit / crédit, points d'attention
   - carte des 7 classes de comptes (soldes, variation, avancement) : un clic filtre la classe
   - plus fortes variations N / N-1 en barres : un clic ouvre le compte
   - habillage moderne de la balance (en-tête fixe, lignes aérées, chiffres alignés)
   - Paramètres › Balance de révision : tableau de bord Oui / Non ; bouton Masquer / Afficher
   ========================================================================== */
function brwCfg() { let o = {}; try { o = (typeof S !== "undefined" && S && S.brwCfg) || {}; } catch (e) { } return Object.assign({ on: 1, look: 1 }, o); }
function brwOpen() { try { return localStorage.getItem("sc:brwOpen") === "1"; } catch (e) { return false; } }
const BRW_CL = [["1", "Capitaux", "#0F3D3E"], ["2", "Immobilisations", "#2C6E8F"], ["3", "Stocks", "#7A5AA6"], ["4", "Tiers", "#C07A12"], ["5", "Trésorerie", "#1E7A4F"], ["6", "Charges", "#B4443A"], ["7", "Produits", "#3F8F3A"]];
(function () {
  if (typeof brRows !== "function" || typeof VIEWS === "undefined" || typeof VIEWS.balrev !== "function") return;
  /* même calcul réutilisé pendant un affichage (la balance et le tableau de bord) */
  const _br = brRows; const M = { k: "", r: null };
  brRows = function (st) { let k = ""; try { k = (typeof DATA_V !== "undefined" ? DATA_V : 0) + "|" + JSON.stringify(st, (a, v) => a === "sel" || a === "lsel" ? undefined : v) + "|" + (S && S.id) + "|" + ((exCur() || {}).id); } catch (e) { return _br.apply(this, arguments); }
    if (M.k === k && M.s === S) return M.r; const r = _br.apply(this, arguments); M.k = k; M.s = S; M.r = r; return r; };
  const fm = v => { const a = Math.abs(v) / 100; return (v < 0 ? "−" : "") + (a >= 1e6 ? (a / 1e6).toLocaleString("fr-FR", { maximumFractionDigits: 2 }) + " M€" : a >= 1e4 ? Math.round(a / 1000).toLocaleString("fr-FR") + " k€" : Math.round(a).toLocaleString("fr-FR") + " €"); };
  const fe = v => (typeof eur === "function" ? eur(v) : (v / 100).toFixed(2));
  function dash(st) { const { rows } = brRows(st); const aux = st.type !== "gen";
    const base = typeof brFilter === "function" ? brFilter(Object.assign({}, st, { f: {} }), rows) : rows; if (!base.length) return "";
    const n = base.length; const cnt = {}; base.forEach(r => { cnt[r.st || ""] = (cnt[r.st || ""] || 0) + 1; }); const done = (cnt.valide || 0) + (cnt.so || 0); const pct = Math.round(done / n * 100);
    const SEG = [["valide", "Révisé", "#1E7A4F"], ["encours", "En cours", "#2C6E8F"], ["", "À réviser", "#E3A008"], ["anomalie", "Non conforme", "#C2364B"], ["modif", "Modifié après révision", "#7A5AA6"], ["so", "Sans objet", "#9AAAA9"]];
    const C = 2 * Math.PI * 46; let off = 0; const arcs = SEG.map(([k, , c]) => { const v = (cnt[k] || 0) / n; const a = `<circle r="46" cx="60" cy="60" fill="none" stroke="${c}" stroke-width="12" stroke-dasharray="${(v * C).toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-off * C).toFixed(2)}" transform="rotate(-90 60 60)"/>`; off += v; return v ? a : ""; }).join("");
    const ring = `<div class="brw-card brw-ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle r="46" cx="60" cy="60" fill="none" stroke="#EEF3F2" stroke-width="12"/>${arcs}<text x="60" y="58" text-anchor="middle" class="brw-rp">${pct}%</text><text x="60" y="76" text-anchor="middle" class="brw-rl">révisés</text></svg>
      <div class="brw-rg"><h3>Avancement de la révision</h3><p>${done} sur ${n} compte${n > 1 ? "s" : ""}</p><div class="brw-leg">${SEG.filter(([k]) => cnt[k]).map(([k, l, c]) => `<button data-act="brwSt" data-v="${k === "" ? "_" : k}" class="${st.f && st.f.st === (k === "" ? "_" : k) ? "on" : ""}"><i style="background:${c}"></i>${l}<b>${cnt[k]}</b></button>`).join("")}</div></div></div>`;
    const res = r => -base.filter(x => /^[67]/.test(x.num)).reduce((a, x) => a + x[r], 0); const rN = aux ? 0 : res("sN"), r1 = aux ? 0 : res("s1"); const dR = rN - r1; const mx = Math.max(Math.abs(rN), Math.abs(r1), 1);
    const resC = aux ? "" : `<div class="brw-card brw-res"><h3>Résultat</h3><div class="brw-big ${rN >= 0 ? "pos" : "neg"}" title="${fe(rN)}">${fm(rN)}</div><p>${rN >= 0 ? "Bénéfice" : "Perte"} de l'exercice</p>
      <div class="brw-cmp"><span>N</span><i><b style="width:${Math.abs(rN) / mx * 100}%" class="${rN >= 0 ? "pos" : "neg"}"></b></i><em>${fm(rN)}</em></div><div class="brw-cmp"><span>N-1</span><i><b style="width:${Math.abs(r1) / mx * 100}%" class="n1"></b></i><em>${r1 ? fm(r1) : "—"}</em></div>
      ${r1 ? `<span class="brw-dl ${dR >= 0 ? "up" : "dn"}">${dR >= 0 ? "▲" : "▼"} ${fm(Math.abs(dR))} vs N-1</span>` : ""}</div>`;
    const tD = base.reduce((a, r) => a + r.d, 0), tC = base.reduce((a, r) => a + r.c, 0), ec = tD - tC;
    const eqC = `<div class="brw-card brw-eq"><h3>Équilibre de la balance</h3><div class="brw-eqv ${Math.abs(ec) < 1 ? "ok" : "ko"}">${Math.abs(ec) < 1 ? "✓ Équilibrée" : "Écart " + fe(ec)}</div><dl><dt>Total débit</dt><dd>${fe(tD)}</dd><dt>Total crédit</dt><dd>${fe(tC)}</dd></dl></div>`;
    const sig = base.filter(r => r.sig).length, ano = cnt.anomalie || 0, mod = cnt.modif || 0, noP = base.filter(r => r.sN && !r.dR.length && !r.dC.length && r.st !== "so").length;
    const att = `<div class="brw-card brw-att"><h3>Points d'attention</h3><button data-act="brwSig" class="${st.f && st.f.sig ? "on" : ""}"><b>${sig}</b><span>variation${sig > 1 ? "s" : ""} significative${sig > 1 ? "s" : ""}</span></button><button data-act="brwSt" data-v="anomalie" class="${ano ? "ko" : ""}"><b>${ano}</b><span>non conforme${ano > 1 ? "s" : ""}</span></button><button data-act="brwSt" data-v="modif"><b>${mod}</b><span>modifié${mod > 1 ? "s" : ""} après révision</span></button><button data-act="brwNoP"><b>${noP}</b><span>sans pièce justificative</span></button></div>`;
    /* classes de comptes */
    const cls = aux ? "" : `<div class="brw-cls">${BRW_CL.map(([d, l, c]) => { const R = base.filter(r => r.num[0] === d); if (!R.length) return `<div class="brw-cl off"><span class="brw-cn" style="--c:${c}">${d}</span><b>${l}</b><em>—</em></div>`;
        const sN = R.reduce((a, r) => a + r.sN, 0), s1 = R.reduce((a, r) => a + r.s1, 0); const p = s1 ? Math.round((sN - s1) / Math.abs(s1) * 100) : 0; const dn = R.filter(r => r.st === "valide" || r.st === "so").length; const on = st.f && st.f.num === d;
        return `<button class="brw-cl ${on ? "on" : ""}" data-act="brwCl" data-v="${d}" style="--c:${c}"><span class="brw-cn">${d}</span><b>${l}</b><em>${fm(Math.abs(sN))}</em><small>${s1 ? `<i class="${p >= 0 ? "up" : "dn"}">${p >= 0 ? "▲" : "▼"} ${Math.abs(p)} %</i>` : "<i>nouveau</i>"} · ${R.length} cpte${R.length > 1 ? "s" : ""}</small><span class="brw-pb"><span style="width:${Math.round(dn / R.length * 100)}%"></span></span></button>`; }).join("")}</div>`;
    /* plus fortes variations */
    const top = base.filter(r => r.s1 || r.sN).sort((a, b) => Math.abs(b.v) - Math.abs(a.v)).slice(0, 6).filter(r => r.v); const tm = Math.max(1, ...top.map(r => Math.abs(r.v)));
    const vars = top.length ? `<div class="brw-card brw-var"><h3>Plus fortes variations N / N-1</h3>${top.map(r => `<button data-act="brSel" data-k="${esc(r.k)}" class="${st.sel === r.k ? "on" : ""}"><span class="brw-vn"><b>${esc(r.num)}</b>${esc(String(r.lib || "").slice(0, 34))}</span><span class="brw-vb"><i class="${r.v >= 0 ? "up" : "dn"}" style="width:${Math.max(3, Math.abs(r.v) / tm * 100)}%"></i></span><em class="${r.v >= 0 ? "up" : "dn"}">${r.v >= 0 ? "+" : "−"}${fm(Math.abs(r.v)).replace("−", "")}${r.s1 ? ` <small>${r.pct >= 0 ? "+" : ""}${String(r.pct).replace(".", ",")} %</small>` : ""}</em></button>`).join("")}</div>` : "";
    return `<section class="brw"><div class="brw-h"><span><b>Tableau de bord de la révision</b><small>${n} compte${n > 1 ? "s" : ""} · ${typeof BR_TYPES !== "undefined" ? BR_TYPES[st.type || "gen"] : ""}</small></span>${(st.f && (st.f.num || st.f.st || st.f.sig)) ? `<button class="btn sm" data-act="brwClr">✕ Effacer le filtre du tableau de bord</button>` : ""}<button class="btn sm ghost" data-act="brwTog">Vue compacte ▴</button></div>
      <div class="brw-g">${ring}${resC}${eqC}${att}</div>${cls}${vars}</section>`; }
  /* bandeau compact (par défaut) : indicateurs en une ligne + onglets de classes */
  function strip(st) { const { rows } = brRows(st); const aux = st.type !== "gen"; const base = typeof brFilter === "function" ? brFilter(Object.assign({}, st, { f: {} }), rows) : rows; if (!base.length) return "";
    const n = base.length, done = base.filter(r => r.st === "valide" || r.st === "so").length, pct = Math.round(done / n * 100); const C = 2 * Math.PI * 15;
    const rN = aux ? 0 : -base.filter(x => /^[67]/.test(x.num)).reduce((a, x) => a + x.sN, 0), r1 = aux ? 0 : -base.filter(x => /^[67]/.test(x.num)).reduce((a, x) => a + x.s1, 0);
    const tD = base.reduce((a, r) => a + r.d, 0), tC = base.reduce((a, r) => a + r.c, 0), eq = Math.abs(tD - tC) < 1; const sig = base.filter(r => r.sig).length, ano = base.filter(r => r.st === "anomalie").length, noP = base.filter(r => r.sN && !r.dR.length && !r.dC.length && r.st !== "so").length;
    const f = st.f || {};
    const kp = `<div class="brs-k"><span class="brs-ring"><svg viewBox="0 0 36 36"><circle r="15" cx="18" cy="18" fill="none" stroke="#E6EEED" stroke-width="4"/><circle r="15" cx="18" cy="18" fill="none" stroke="#1E7A4F" stroke-width="4" stroke-linecap="round" stroke-dasharray="${(pct / 100 * C).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 18 18)"/></svg></span><span><b>${pct} %</b><small>${done} / ${n} révisés</small></span></div>
      ${aux ? "" : `<div class="brs-k"><span><b class="${rN >= 0 ? "pos" : "neg"}" title="${fe(rN)}">${fm(rN)}</b><small>Résultat${r1 ? ` · <i class="${rN - r1 >= 0 ? "up" : "dn"}">${rN - r1 >= 0 ? "▲" : "▼"} ${fm(Math.abs(rN - r1))}</i> vs N-1` : ""}</small></span></div>`}
      ${(() => { const ty = (typeof brState === "function" && brState().type) || "gen"; const aux = ty !== "gen" && ty !== "G"; if (aux) { const sol = tD - tC; return `<div class="brs-k"><span><b class="pos">${fe(Math.abs(sol))}</b><small>Solde ${sol >= 0 ? "débiteur" : "créditeur"} des tiers</small></span></div>`; } return `<div class="brs-k"><span><b class="${eq ? "pos" : "neg"}">${eq ? "✓ Équilibrée" : "Écart " + fe(tD - tC)}</b><small>Débit = crédit</small></span></div>`; })()}
      <div role="button" tabindex="0" class="brs-k brs-act ${f.sig ? "on" : ""}" data-act="brwSig"><span><b>${sig}</b><small>variations significatives</small></span></div>
      <div role="button" tabindex="0" class="brs-k brs-act ${f.st === "anomalie" ? "on" : ""} ${ano ? "ko" : ""}" data-act="brwSt" data-v="anomalie"><span><b>${ano}</b><small>non conformes</small></span></div>
      <div role="button" tabindex="0" class="brs-k brs-act ${f.pc === "non" ? "on" : ""}" data-act="brwNoP"><span><b>${noP}</b><small>sans pièce</small></span></div>
      <button class="brs-more" data-act="brwTog">Synthèse détaillée ▾</button>`;
    const tabs = aux ? "" : `<div class="brs-tabs" role="tablist"><button class="${!f.num ? "on" : ""}" data-act="brwCl" data-v="${esc(f.num || "")}">Tous<em>${n}</em></button>${BRW_CL.map(([d, l, c]) => { const R = base.filter(r => r.num[0] === d); if (!R.length) return ""; const dn = R.filter(r => r.st === "valide" || r.st === "so").length; return `<button class="${f.num === d ? "on" : ""}" data-act="brwCl" data-v="${d}" style="--c:${c}"><span class="brs-d">${d}</span>${l}<em>${R.length}</em><i style="width:${Math.round(dn / R.length * 100)}%"></i></button>`; }).join("")}</div>`;
    return `<section class="brs"><div class="brs-row">${kp}</div>${tabs}</section>`; }
  const _v = VIEWS.balrev; VIEWS.balrev = function () { let h = _v.apply(this, arguments); const c = brwCfg(); const st = brState(); if ((st.mode && st.mode !== "rev") || h.indexOf('class="br-main') < 0) return h;
    if (c.look) h = h.replace('<div class="br-wrap', '<div class="brw-look br-wrap');
    if (!c.on) return h; let d = ""; if (brwOpen()) { try { d = dash(st); } catch (e) { logErr && logErr("tableau de bord balance", e); } } else { try { d = strip(st); } catch (e) { logErr && logErr("bandeau balance", e); } }
    const i = h.indexOf('<div class="br-main'); return i < 0 ? h : h.slice(0, i) + d + h.slice(i); };
  const F = () => { const st = brState(); st.f ||= {}; return st; };
  Object.assign(ACT, {
    brwTog: () => { try { localStorage.setItem("sc:brwOpen", brwOpen() ? "0" : "1"); } catch (e) { } render(); },
    brwCl: el => { const st = F(); st.f.num = st.f.num === el.dataset.v ? "" : el.dataset.v; render(); },
    brwSt: el => { const st = F(); st.f.st = st.f.st === el.dataset.v ? "" : el.dataset.v; render(); },
    brwSig: () => { const st = F(); st.f.sig = !st.f.sig; render(); },
    brwNoP: () => { const st = F(); st.f.pc = st.f.pc === "non" ? "" : "non"; st.f.pr = st.f.pc; render(); },
    brwClr: () => { const st = F(); st.f.num = ""; st.f.st = ""; st.f.sig = false; st.f.pc = ""; st.f.pr = ""; render(); } });
  CHG.brwCfg = el => { S.brwCfg = Object.assign(brwCfg(), { [el.dataset.k]: el.value === "1" ? 1 : 0 }); Store.touch(); toast("Réglage enregistré"); render(); };
  const _p = VIEWS.params; if (typeof _p === "function") VIEWS.params = function () { const h = _p.apply(this, arguments); const c = brwCfg(); const sel = (k, l, hint) => `<label class="f">${l}<select class="in" data-ch="brwCfg" data-k="${k}"><option value="1" ${c[k] ? "selected" : ""}>Oui</option><option value="0" ${c[k] ? "" : "selected"}>Non</option></select>${hint ? `<small class="muted">${hint}</small>` : ""}</label>`;
    const card = `<section class="panel" style="margin-bottom:14px"><div class="panel-h"><h2>📊 Balance de révision</h2><span class="small muted">Comptabilité › Révision</span></div><div class="panel-b"><div class="grid g2">${sel("on", "Tableau de bord de la révision au-dessus de la balance", "Avancement, résultat, équilibre, points d'attention, classes de comptes, plus fortes variations.")}${sel("look", "Présentation moderne de la balance", "En-tête fixe, lignes aérées, chiffres alignés, survol des lignes.")}</div></div></section>`;
    const i = h.indexOf('<div class="grid g2">'); return i < 0 ? h + card : h.slice(0, i) + card + h.slice(i); };
  const st = document.createElement("style"); st.textContent = `
.brw{margin:10px 0 14px;display:flex;flex-direction:column;gap:12px;animation:brwIn .35s ease-out both}@keyframes brwIn{from{opacity:0;transform:translateY(6px)}}
.brw-h{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.brw-h>span{flex:1;display:flex;align-items:baseline;gap:10px}.brw-h b{font-size:15px;color:#0F3D3E;letter-spacing:-.01em}.brw-h small{color:#6B7F7E;font-size:12.5px}
.brw-g{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr) minmax(0,1fr) minmax(0,1.1fr);gap:12px}
.brw-card{background:#fff;border:1px solid #E3EBEA;border-radius:16px;padding:14px 16px;box-shadow:0 1px 0 rgba(15,61,62,.03),0 8px 24px -18px rgba(15,61,62,.35);min-width:0}
.brw-card h3{margin:0 0 8px;font-size:12px;font-weight:700;color:#5B6E6D;letter-spacing:.02em}
.brw-ring{display:flex;gap:14px;align-items:center}.brw-ring svg{width:112px;height:112px;flex:none}.brw-ring circle{transition:stroke-dasharray .6s ease}.brw-rp{font:800 22px "Plus Jakarta Sans",system-ui,sans-serif;fill:#0F3D3E}.brw-rl{font:600 10.5px system-ui,sans-serif;fill:#6B7F7E}
.brw-rg{min-width:0;flex:1}.brw-rg p{margin:-4px 0 8px;font-size:12.5px;color:#6B7F7E}.brw-leg{display:flex;flex-wrap:wrap;gap:5px}
.brw-leg button{display:inline-flex;align-items:center;gap:6px;border:1px solid #E3EBEA;background:#F8FBFA;border-radius:999px;padding:3px 9px;font-size:12px;color:#26403F;cursor:pointer}.brw-leg button i{width:8px;height:8px;border-radius:50%}.brw-leg button b{font-variant-numeric:tabular-nums;color:#0F3D3E}.brw-leg button:hover,.brw-leg button.on{border-color:#0F3D3E;background:#fff}
.brw-big{font:800 26px "Plus Jakarta Sans",system-ui,sans-serif;letter-spacing:-.02em;font-variant-numeric:tabular-nums}.brw-big.pos{color:#1E7A4F}.brw-big.neg{color:#C2364B}.brw-res p{margin:0 0 8px;font-size:12px;color:#6B7F7E}
.brw-cmp{display:grid;grid-template-columns:30px 1fr auto;align-items:center;gap:8px;font-size:11.5px;color:#6B7F7E;margin-top:4px}.brw-cmp i{height:7px;background:#F0F4F3;border-radius:9px;overflow:hidden}.brw-cmp i b{display:block;height:100%;border-radius:9px}.brw-cmp b.pos{background:#1E7A4F}.brw-cmp b.neg{background:#C2364B}.brw-cmp b.n1{background:#A9BAB8}.brw-cmp em{font-style:normal;font-variant-numeric:tabular-nums;color:#26403F}
.brw-dl{display:inline-block;margin-top:8px;font-size:11.5px;font-weight:700;padding:2px 8px;border-radius:999px}.brw-dl.up{background:#EAF6EF;color:#1E7A4F}.brw-dl.dn{background:#FDECEE;color:#B42318}
.brw-eqv{font:800 18px "Plus Jakarta Sans",system-ui,sans-serif;margin:2px 0 10px}.brw-eqv.ok{color:#1E7A4F}.brw-eqv.ko{color:#C2364B}.brw-eq dl{display:grid;grid-template-columns:1fr auto;gap:4px 10px;margin:0;font-size:12.5px}.brw-eq dt{color:#6B7F7E}.brw-eq dd{margin:0;font-variant-numeric:tabular-nums;font-weight:600;color:#0F3D3E}
.brw-att{display:grid;grid-template-columns:1fr 1fr;gap:6px;align-content:start}.brw-att h3{grid-column:1/-1}.brw-att button{display:flex;flex-direction:column;align-items:flex-start;gap:1px;border:1px solid #E3EBEA;background:#F8FBFA;border-radius:12px;padding:7px 10px;cursor:pointer;text-align:left}.brw-att button b{font:800 18px "Plus Jakarta Sans",system-ui,sans-serif;color:#0F3D3E}.brw-att button span{font-size:11.5px;color:#6B7F7E;line-height:1.25}.brw-att button.ko b{color:#C2364B}.brw-att button:hover,.brw-att button.on{border-color:#0F3D3E;background:#fff}
.brw-cls{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:8px}
.brw-cl{position:relative;display:flex;flex-direction:column;align-items:flex-start;gap:2px;background:#fff;border:1px solid #E3EBEA;border-radius:14px;padding:10px 12px 12px;text-align:left;cursor:pointer;overflow:hidden;transition:transform .15s,border-color .15s,box-shadow .15s;min-width:0}
.brw-cl:hover{transform:translateY(-2px);box-shadow:0 10px 22px -16px rgba(15,61,62,.5)}.brw-cl.on{border-color:var(--c);box-shadow:0 0 0 2px color-mix(in srgb,var(--c) 22%,transparent)}.brw-cl.off{opacity:.5;cursor:default}
.brw-cn{display:grid;place-items:center;width:22px;height:22px;border-radius:7px;background:var(--c);color:#fff;font:800 12px system-ui,sans-serif;margin-bottom:4px}.brw-cl b{font-size:12.5px;color:#26403F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}.brw-cl em{font:800 16px "Plus Jakarta Sans",system-ui,sans-serif;font-style:normal;color:#0F3D3E;font-variant-numeric:tabular-nums}
.brw-cl small{font-size:11px;color:#6B7F7E}.brw-cl small i{font-style:normal;font-weight:700}.brw-cl small i.up{color:#1E7A4F}.brw-cl small i.dn{color:#B42318}
.brw-pb{position:absolute;left:0;right:0;bottom:0;height:4px;background:#EEF3F2}.brw-pb span{display:block;height:100%;background:var(--c);transition:width .5s ease}
.brw-var{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2px 18px}.brw-var h3{grid-column:1/-1}.brw-var button{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr) 128px;align-items:center;gap:12px;border:0;background:none;padding:6px 8px;border-radius:10px;cursor:pointer;text-align:left}.brw-var button:hover,.brw-var button.on{background:#F3F7F6}
.brw-vn{font-size:12.5px;color:#26403F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.brw-vn b{font-variant-numeric:tabular-nums;color:#0F3D3E;margin-right:8px}.brw-vb{height:8px;background:#F0F4F3;border-radius:9px;overflow:hidden}.brw-vb i{display:block;height:100%;border-radius:9px}.brw-vb i.up{background:linear-gradient(90deg,#7CC4A0,#1E7A4F)}.brw-vb i.dn{background:linear-gradient(90deg,#F0A7AF,#C2364B)}
.brw-var em{font-style:normal;text-align:right;font-weight:700;font-variant-numeric:tabular-nums;font-size:12.5px}.brw-var em.up{color:#1E7A4F}.brw-var em.dn{color:#B42318}.brw-var em small{font-weight:600;color:#6B7F7E;margin-left:4px}
.brw-mini{margin:8px 0 10px}
.brs{display:flex;flex-direction:column;gap:8px;margin:8px 0 10px;animation:brwIn .25s ease-out both}.brs-row{display:flex;gap:8px;flex-wrap:wrap;align-items:stretch}
.brs-k{display:flex;align-items:center;gap:10px;background:#fff;border:1px solid #E3EBEA;border-radius:14px;padding:8px 14px;min-height:52px;box-shadow:0 6px 18px -16px rgba(15,61,62,.5)}.brs-k>span{display:flex;flex-direction:column;line-height:1.15}
.brs-k b{font:800 16px "Plus Jakarta Sans",system-ui,sans-serif;color:#0F3D3E;font-variant-numeric:tabular-nums}.brs-k b.pos{color:#1E7A4F}.brs-k b.neg{color:#C2364B}.brs-k small{font-size:11.5px;color:#6B7F7E}.brs-k small i{font-style:normal;font-weight:700}.brs-k small i.up{color:#1E7A4F}.brs-k small i.dn{color:#B42318}
.brs-ring svg{width:34px;height:34px;display:block}.brs-ring circle+circle{transition:stroke-dasharray .6s ease}
.brs-act{cursor:pointer;text-align:left;transition:border-color .15s,transform .15s}.brs-act:hover{border-color:#9FB4B2;transform:translateY(-1px)}.brs-act.on{border-color:#0F3D3E;box-shadow:0 0 0 2px rgba(15,61,62,.12)}.brs-act.ko b{color:#C2364B}
.brs-more{margin-left:auto;align-self:center;border:0;background:none;color:#13585A;font-weight:600;font-size:13px;cursor:pointer;padding:6px 8px;border-radius:8px}.brs-more:hover{background:#EEF5F3}
.brs-tabs{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;border-bottom:1px solid #E3EBEA}.brs-tabs::-webkit-scrollbar{display:none}
.brs-tabs button{position:relative;display:inline-flex;align-items:center;gap:7px;white-space:nowrap;border:0;background:none;padding:9px 12px 11px;font-size:13px;font-weight:600;color:#5B6E6D;cursor:pointer;border-radius:10px 10px 0 0}
.brs-tabs button:hover{color:#0F3D3E;background:#F4F9F8}.brs-tabs button.on{color:#0F3D3E}.brs-tabs button.on::after{content:"";position:absolute;left:8px;right:8px;bottom:-1px;height:3px;border-radius:3px 3px 0 0;background:var(--c,#0F3D3E)}
.brs-tabs em{font-style:normal;font-size:11px;font-weight:700;color:#6B7F7E;background:#EEF3F2;border-radius:999px;padding:1px 7px}.brs-d{display:grid;place-items:center;width:18px;height:18px;border-radius:6px;background:var(--c);color:#fff;font-size:10.5px;font-weight:800}
.brs-tabs button i{position:absolute;left:12px;bottom:4px;height:2px;border-radius:2px;background:var(--c);opacity:.35;max-width:calc(100% - 24px)}
@media(max-width:640px){.brs-row{display:grid;grid-template-columns:1fr 1fr}.brs-more{grid-column:1/-1;margin:0}}
/* présentation moderne de la balance */
.brw-look .br-t{border-collapse:separate;border-spacing:0}.brw-look .br-t thead th{position:sticky;top:0;z-index:3;background:#F7FAF9;box-shadow:inset 0 -1px 0 #E3EBEA;font-size:11px;letter-spacing:.06em;color:#5B6E6D}
.brw-look .br-t tbody tr{transition:background .12s}.brw-look .br-t tbody tr:hover td{background:#F4F9F8}.brw-look .br-t tbody td{border-bottom:1px solid #F0F4F3;font-variant-numeric:tabular-nums}
.brw-look .br-bal{border:1px solid #E3EBEA;border-radius:16px;overflow:hidden;background:#fff;box-shadow:0 8px 24px -20px rgba(15,61,62,.4)}
.brw-look .br-mvp{border-radius:16px}
@media(max-width:1100px){.brw-var{grid-template-columns:minmax(0,1fr)}}@media(max-width:1250px){.brw-g{grid-template-columns:repeat(2,minmax(0,1fr))}.brw-cls{grid-template-columns:repeat(4,minmax(0,1fr))}}
@media(max-width:640px){.brw-g{grid-template-columns:minmax(0,1fr)}.brw-cls{grid-template-columns:repeat(2,minmax(0,1fr))}.brw-var button{grid-template-columns:minmax(0,1fr) 110px}.brw-vb{display:none}}
@media(prefers-reduced-motion:reduce){.brw,.brw-cl{animation:none;transition:none}}`; document.head.appendChild(st);
})();
