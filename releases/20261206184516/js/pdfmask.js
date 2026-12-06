/* ============================================================================
   Flouter le cabinet et la société dans les PDF (optionnel)
   - Options du PDF (au moment de l'export) et Paramètres : pour la société ouverte,
       Cabinet : visible / flouté / masqué
       Société : visible / nom flouté / identité floutée (nom, SIREN, adresse)
   - s'applique à tous les PDF générés (page de garde, en-têtes, pieds, comptes annuels,
     états…) : le texte est remplacé par une bande floutée, jamais affiché à l'écran
   - par défaut rien n'est flouté
   ========================================================================== */
function pmCfg() { const d = { cab: "none", soc: "none" }; try { return Object.assign(d, (typeof S === "object" && S && S.pdfMask) || {}); } catch (e) { return d; } }
function pmSet(k, v) { if (!S) return; S.pdfMask = Object.assign(pmCfg(), { [k]: v }); try { Store.touch(); } catch (e) { } }
const pmN = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase();
function pmTargets() { const c = pmCfg(); const T = []; if (c.cab !== "none") { try { const n = (typeof cq2Cab === "function" ? cq2Cab().nom : "") || ""; if (n && n.length > 2 && !/^speedix$/i.test(n)) { T.push([n, c.cab]); const K = cq2Cab(); [K.adr, K.ville, K.ordre, K.signe].filter(x => x && String(x).trim().length > 3).forEach(x => T.push([String(x).trim(), c.cab])); } } catch (e) { } }
  if (c.soc !== "none" && S) { if (S.nom) T.push([S.nom, "blur"]); if (c.soc === "all") { if (S.siren) { T.push([String(S.siren), "blur"]); T.push([String(S.siren).replace(/(\d{3})(?=\d)/g, "$1 "), "blur"]); } if (S.adresse) T.push([S.adresse, "blur"]); if (S.siret) T.push([String(S.siret), "blur"]); } }
  return T.sort((a, b) => b[0].length - a[0].length); }
(function () { if (typeof MiniPDF === "undefined") return; const _t = MiniPDF.prototype.text; MiniPDF.prototype.text = function (x, y, s, o = {}) { const T = pmTargets(); if (!T.length || s == null) return _t.call(this, x, y, s, o);
  const str = pdfClean(String(s)); const U = pmN(str); let hit = null; for (const t of T) { const i = U.indexOf(pmN(pdfClean(t[0]))); if (i >= 0) { hit = { i, n: pdfClean(t[0]).length, mode: t[1] }; break; } } if (!hit) return _t.call(this, x, y, s, o);
  const size = o.size || 9, bold = !!o.bold; const pre = str.slice(0, hit.i), mid = str.slice(hit.i, hit.i + hit.n), post = str.slice(hit.i + hit.n);
  if (hit.mode === "hide") { const out = (pre + post).replace(/\s*[|·\-–]\s*$/, "").replace(/^\s*[|·\-–]\s*/, "").trim(); if (out) _t.call(this, x, y, out, o); return this; }
  const wP = textW(pre, size, bold), wM = Math.max(textW(mid, size, bold), size * 2), wA = textW(post, size, bold); const W = wP + wM + wA; let x0 = x; if (o.align === "right") x0 = x - W; else if (o.align === "center") x0 = x - W / 2;
  if (pre) _t.call(this, x0, y, pre, Object.assign({}, o, { align: "left" }));
  /* bande « floutée » : dégradé de gris doux, bords adoucis */
  const bx = x0 + wP, h = size * 0.95, by = y - size * 0.78; [["#EEF0F3", 2.2], ["#E2E6EB", 1.2], ["#D5DAE1", 0.4]].forEach(([c, m]) => this.rect(bx - m + (m > 1 ? 0 : 0), by - m * 0.6, wM + m * 2, h + m * 1.2, c));
  for (let k = 0; k < Math.floor(wM / (size * 0.7)); k++) this.rect(bx + k * size * 0.7 + size * 0.15, by + h * 0.35, size * 0.38, h * 0.3, "#C9CFD7");
  if (post) _t.call(this, bx + wM, y, post, Object.assign({}, o, { align: "left" })); return this; }; })();
/* Options du PDF : deux choix supplémentaires */
(function () { if (typeof exoOpen !== "function") return; const _o = exoOpen; exoOpen = function () { _o.apply(this, arguments); const d = document.getElementById("exoPop"); if (!d || !S) return; const c = pmCfg(); const f = d.querySelector(".exo-f"); if (!f) return;
  const opt = (v, l, cur) => `<option value="${v}" ${cur === v ? "selected" : ""}>${l}</option>`;
  f.insertAdjacentHTML("afterbegin", `<label><span>🫥 Cabinet</span><select id="pmCab">${opt("none", "Visible", c.cab)}${opt("blur", "Flouté", c.cab)}${opt("hide", "Masqué", c.cab)}</select></label><label><span>🫥 Société</span><select id="pmSoc">${opt("none", "Visible", c.soc)}${opt("name", "Nom flouté", c.soc)}${opt("all", "Identité floutée (nom, SIREN, adresse)", c.soc)}</select></label>`); }; })();
(function () { if (typeof exoGo !== "function") return; const _g = exoGo; exoGo = function () { const d = document.getElementById("exoPop"); if (d && S) { const a = d.querySelector("#pmCab"), b = d.querySelector("#pmSoc"); if (a) pmSet("cab", a.value); if (b) pmSet("soc", b.value); } return _g.apply(this, arguments); }; })();
/* Paramètres */
(function () { const _p = VIEWS.params; if (!_p) return; VIEWS.params = function () { const h = _p.apply(this, arguments); if (!S) return h; const c = pmCfg(); const sel = (k, opts) => `<select class="in sm" data-ch="pmSet" data-k="${k}">${opts.map(([v, l]) => `<option value="${v}" ${c[k] === v ? "selected" : ""}>${l}</option>`).join("")}</select>`;
  return h + `<section class="card lgo-set"><h3 style="margin:0 0 4px">🫥 Flouter dans les PDF <small class="muted" style="font-weight:500">· ${esc(S.nom)}</small></h3>
    <label class="lgo-row"><span><b>Cabinet</b><small>Nom, adresse, Ordre et signataire du cabinet : page de garde, pieds de page, rapport, comptes annuels de cette société</small></span>${sel("cab", [["none", "Visible"], ["blur", "Flouté"], ["hide", "Masqué"]])}</label>
    <label class="lgo-row"><span><b>Société</b><small>Pour montrer un exemple ou un modèle sans révéler le client</small></span>${sel("soc", [["none", "Visible"], ["name", "Nom flouté"], ["all", "Identité floutée (nom, SIREN, adresse)"]])}</label>
    <p class="small muted" style="margin:6px 0 0">Optionnel : rien n'est flouté par défaut. Également réglable à chaque export (Options du PDF). L'écran n'est jamais flouté.</p></section>`; }; })();
CHG.pmSet = el => { pmSet(el.dataset.k, el.value); toast(el.value === "none" ? "Visible dans les PDF" : "Sera flouté dans les PDF de " + S.nom); };
