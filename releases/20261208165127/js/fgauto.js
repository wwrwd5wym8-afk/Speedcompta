/* ============================================================================
   Liasse fiscale › Relevé de frais généraux (2067-SD) : pré-remplissage automatique
   - dès qu'un seuil est dépassé, le relevé (modèle officiel 2067-SD) est pré-rempli :
     cadre A depuis la paie (bulletins validés) puis les dirigeants du dossier permanent
     (rémunération 644, voyages 6251/6256, véhicules 6135/6155/6163 proposés au premier dirigeant) ;
     cadre B depuis les comptes 6234 (cadeaux) et 6257 + restaurants et spectacles (réceptions)
   - chaque montant proposé reste modifiable ; l'utilisateur « Valide le relevé » (date, auteur, historique)
   - seuils repris du Référentiel fiscal (modifiable par l'éditeur)
   ========================================================================== */
(function () {
  if (typeof fgSt !== "function") return;
  const who = () => { try { return (typeof xsMe === "function" ? xsMe() : "") || UI.userName || "Moi"; } catch (e) { return "Moi"; } };
  /* seuils : Référentiel fiscal (centimes) → FG_SEUILS (euros) */
  function sync() { if (typeof fiscRef !== "function") return; const R = fiscRef(); const m = { rem10: "remu10", rem5: "remu5", ind: "remu1", voy: "voyages", veh: "vehicules", cad: "cadeauxRelevé", rec: "receptions" }; let ch = false; for (const k in m) { const v = Math.round(R[m[k]].v / 100); if (FG_SEUILS[k] !== v) { FG_SEUILS[k] = v; ch = true; } } if (ch && typeof FG_C !== "undefined") FG_C.k = ""; }
  const _c = fgCalc; fgCalc = function () { sync(); return _c.apply(this, arguments); };
  /* réceptions : 6257 + restaurants et spectacles des autres comptes 625 */
  const _a = fgAcc; fgAcc = function (ex) { const A = _a.apply(this, arguments); try { let rest = 0, veh2 = 0, voyR = 0; for (const { e, l } of flat({ from: ex.debut, to: ex.fin })) { const c = l.compte || ""; const lib = logoNorm((l.lib || "") + " " + (e.libelle || "")); const v = (l.debit || 0) - (l.credit || 0);
      if (/^625/.test(c) && !/^6257/.test(c) && /\b(RESTAURANT|RESTO|BRASSERIE|TRAITEUR|SPECTACLE|THEATRE|CONCERT)\b/.test(lib)) { rest += v; if (/^625[16]/.test(c)) voyR += v; } if (/^(6163|6066|60614)/.test(c)) veh2 += v; }
    A.rec += Math.round(rest / 100); A.rest = Math.round(rest / 100); A.voy -= Math.round(voyR / 100); A.veh += Math.round(veh2 / 100); } catch (e) { } return A; };
  /* pré-remplissage */
  window.fgAutoFill = function (ex, quiet) { ex = ex || exCur(); const o = fgSt(ex); if (ex.cloture) return 0; const A = fgAcc(ex); let n = 0; const notes = [];
    try { if (typeof paieSt === "function") { const P = paieSt(); const a = ex.debut.slice(0, 7), b = ex.fin.slice(0, 7); const has = Object.keys(P.per || {}).some(k => k >= a && k <= b && P.val && P.val[k]); if (has) { const t0 = window.toast, r0 = window.render; window.toast = () => { }; window.render = () => { }; try { ACT.fgPaie(); } finally { window.toast = t0; window.render = r0; } notes.push("paie"); n++; } } } catch (e) { }
    try { const D = typeof dpData === "function" ? dpData() : { dirigeants: [] }; const dirs = (D.dirigeants || []).filter(d => d && d.nom); dirs.slice(0, 10).forEach((d, i) => { const nom = d.nom + (d.fonction ? " — " + d.fonction : ""); if (o.P.some(p => (p.nom || "").split(" — ")[0].trim().toLowerCase() === d.nom.trim().toLowerCase())) return; if (o.P.length >= 10) return;
        const p = { nom, auto: 1, dir: 1 }; if (i === 0) { const r644 = (() => { try { return Math.round(sumPref(soldeMap(ex.debut, ex.fin), ["644"]) / 100); } catch (e) { return 0; } })(); if (r644) p.c1 = r644; if (A.voy) p.c6 = A.voy; if (A.veh) p.c7 = A.veh; } o.P.push(p); n++; }); if (dirs.length) notes.push("dossier permanent"); } catch (e) { }
    if (o.cad === "" && A.cad) notes.push("compte 6234"); if (o.rec === "" && A.rec) notes.push("comptes 6257" + (A.rest ? " et restaurants" : ""));
    o.autoAt = new Date().toISOString(); o.autoSrc = notes; delete o.valAt; delete o.valBy; (o.hist ||= []).unshift({ at: o.autoAt, by: who(), a: "Pré-remplissage automatique (" + (notes.join(", ") || "comptes") + ")" }); o.upd = o.autoAt; o.by = who(); try { Store.touch(); } catch (e) { }
    if (!quiet) toast("Relevé pré-rempli (" + (notes.join(", ") || "comptes") + ") : modifiez si besoin puis validez."); return n; };
  /* premier affichage : pré-remplissage automatique si un seuil est dépassé (une seule fois par exercice) */
  const _v = VIEWS.fg2067; VIEWS.fg2067 = function () { const ex = exCur(); let Q = null; try { Q = fgCalc(ex); } catch (e) { } const o = fgSt(ex);
    if (Q && Q.R.k !== "non" && !o.autoAt && !ex.cloture && (Q.du || Q.pre) && !(o.P || []).some(p => (p.nom || "").trim())) { setTimeout(() => { if (UI.view === "fg2067" && !fgSt(exCur()).autoAt) { fgAutoFill(exCur(), true); render(); } }, 0); }
    let h = _v.apply(this, arguments); if (!Q || Q.R.k === "non") return h;
    const bar = o.valAt ? `<div class="fga ok"><b>✓ Relevé validé</b><span>le ${new Date(o.valAt).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}${o.valBy ? " par " + esc(o.valBy) : ""} · modèle officiel 2067-SD prêt à joindre à la liasse.</span><button class="btn sm ghost" data-act="fgaUnval">Annuler la validation</button></div>`
      : o.autoAt ? `<div class="fga"><b>✨ Pré-rempli automatiquement</b><span>Le ${new Date(o.autoAt).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })} depuis ${esc((o.autoSrc || []).join(", ") || "la comptabilité")}. Les montants proposés sont surlignés : modifiez si besoin, puis validez.</span><button class="btn sm pri" data-act="fgaVal">✓ Valider le relevé</button><button class="btn sm" data-act="fgaRedo">↻ Refaire le pré-remplissage</button></div>`
      : `<div class="fga"><b>Pré-remplissage automatique</b><span>Speedix remplit le relevé depuis la paie, le dossier permanent et les comptes (6234, 6257, 6251, 6256, véhicules).</span><button class="btn sm pri" data-act="fgaRedo">✨ Pré-remplir</button></div>`;
    const i = h.indexOf('<section class="card fg-card"'); return i >= 0 ? h.slice(0, i) + bar + h.slice(i) : bar + h; };
  Object.assign(ACT, {
    fgaVal: () => { const o = fgSt(exCur()); o.valAt = new Date().toISOString(); o.valBy = who(); (o.P || []).forEach(p => delete p.auto); (o.hist ||= []).unshift({ at: o.valAt, by: o.valBy, a: "Relevé validé" }); try { Store.touch(); } catch (e) { } toast("Relevé de frais généraux validé"); render(); },
    fgaUnval: () => { const o = fgSt(exCur()); (o.hist ||= []).unshift({ at: new Date().toISOString(), by: who(), a: "Validation annulée" }); delete o.valAt; delete o.valBy; try { Store.touch(); } catch (e) { } render(); },
    fgaRedo: () => { fgAutoFill(exCur()); render(); },
    /* bouton de l'analyse IA : ouvre le relevé dans la liasse, pré-rempli */
    fisc2067: () => { go("fg2067"); }
  });
  /* montants proposés : surlignés tant que le relevé n'est pas validé */
  const _m = modAfterRender; modAfterRender = function () { _m.apply(this, arguments); try { if (UI.view !== "fg2067") return; const o = fgSt(exCur()); if (o.valAt) return; (o.P || []).forEach((p, i) => { if (!p.auto) return; document.querySelectorAll(`.main-in [data-i="${i}"]`).forEach(x => { if (/^(INPUT)$/.test(x.tagName) && x.value) x.classList.add("fga-prop"); }); }); } catch (e) { } };
  document.head.appendChild(Object.assign(document.createElement("style"), { textContent: `.fga{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:0 0 14px;padding:12px 16px;border-radius:14px;background:linear-gradient(90deg,#F5F3FF,#EEF6F5);border:1px solid #DDD6FE}.fga b{color:#4C1D95}.fga span{flex:1;min-width:240px;font-size:13px;color:#475569}.fga.ok{background:#ECFDF5;border-color:#A7F3D0}.fga.ok b{color:#166534}.fga-prop{background:#FEF9C3!important;box-shadow:inset 0 0 0 1px #FDE047}` }));
})();
