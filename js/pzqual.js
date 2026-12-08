/* ============================================================================
   Comptabilité › Saisie des pièces : QUALIFICATION AUTOMATIQUE de chaque facture
   - Typologie : facture, avoir, acompte, immobilisation, note de frais, ticket
   - Biens / services / mixte (d'après les comptes et la nature)
   - Source : France, Union européenne, hors UE — reconnue par le n° de TVA (tous pays UE),
     la devise, le pays, les grands fournisseurs étrangers, et mémorisée par tiers
     → comptes spéciaux reconnus (ex. « achats intracommunautaires » existant) ou créés
       (6xxx91 UE, 6xxx92 hors UE ; 7xxx91 / 7xxx92 pour les ventes)
     → TVA : autoliquidation (445662 / 445200, 445620 pour une immobilisation) au taux choisi,
       TVA étrangère facturée non récupérable, ventes UE / export exonérées avec la mention légale
   - Règle de TVA : aucune, coefficient de déduction partiel, carburant véhicule de tourisme (80 %),
     carburant utilitaire (100 %), TVA non déductible, autoliquidation sous-traitance BTP,
     exonérée, franchise en base, régime de la marge ; en vente : exonérations UE / export
   - tout est reconnu à l'arrivée de la pièce, modifiable en un clic, appris pour le tiers
   ========================================================================== */
const Q_EU = ["AT", "BE", "BG", "CY", "CZ", "DE", "DK", "EE", "EL", "GR", "ES", "FI", "HR", "HU", "IE", "IT", "LT", "LU", "LV", "MT", "NL", "PL", "PT", "RO", "SE", "SI", "SK", "XI"];
const Q_EU_PAYS = /\b(allemagne|germany|deutschland|belgique|belgium|belgie|espagne|spain|espana|italie|italy|italia|pays-bas|netherlands|nederland|luxembourg|irlande|ireland|portugal|autriche|austria|osterreich|pologne|poland|polska|suede|sweden|sverige|danemark|denmark|finlande|finland|grece|greece|republique tcheque|czech|slovaquie|slovakia|slovenie|slovenia|hongrie|hungary|roumanie|romania|bulgarie|bulgaria|croatie|croatia|estonie|estonia|lettonie|latvia|lituanie|lithuania|malte|malta|chypre|cyprus)\b/;
const Q_HU_PAYS = /\b(royaume-uni|united kingdom|england|angleterre|great britain|suisse|switzerland|schweiz|svizzera|etats-unis|united states|usa|u\.s\.a|canada|chine|china|hong kong|japon|japan|singapour|singapore|inde|india|maroc|morocco|tunisie|tunisia|algerie|algeria|turquie|turkey|israel|australie|australia|bresil|brazil|emirats|uae|dubai|norvege|norway|islande|iceland)\b/;
const Q_KNOWN = [[/google (ireland|cloud emea)|meta platforms ireland|facebook ireland|microsoft ireland|linkedin ireland|apple distribution international|twitter international|x internet unlimited|tiktok technology|airbnb ireland|indeed ireland|dropbox international|slack technologies (ireland|limited)|atlassian network|hubspot ireland|stripe payments europe|adobe systems software ireland|shopify international|zendesk international|mailchimp.*ireland|canva.*(?:pty|australia)/i, "UE", "fournisseur établi en Irlande"], [/amazon (eu|europe core|web services emea|services europe)|amazon\.?(lu|de|es|it)|paypal \(?europe/i, "UE", "fournisseur établi au Luxembourg"], [/spotify ab|klarna/i, "UE", "fournisseur établi en Suède"], [/booking\.com b\.?v|uber b\.?v|bolt operations|mollie b\.?v|adyen/i, "UE", "fournisseur établi aux Pays-Bas"], [/zoom video communications|openai|anthropic|github,? inc|godaddy|namecheap|digitalocean|heroku|cloudflare,? inc|notion labs|figma,? inc|calendly|aws inc|squarespace|wix\.com ltd|anthropic pbc/i, "HU", "fournisseur établi hors UE"]];
const Q_TYPES = { A: [["fa", "Facture d'achat"], ["av", "Avoir fournisseur"], ["acpt", "Facture d'acompte"], ["immo", "Facture d'immobilisation"], ["ndf", "Note de frais"], ["ticket", "Ticket de caisse"]], V: [["fv", "Facture de vente"], ["avv", "Avoir client"], ["acptv", "Facture d'acompte client"]] };
const Q_BS = [["B", "Biens"], ["S", "Services"], ["M", "Biens et services"]];
const Q_SRC = [["FR", "🇫🇷 France"], ["UE", "🇪🇺 Union européenne"], ["HU", "🌍 Hors UE"]];
const Q_RULES = { A: [["none", "Aucune règle spécifique"], ["coef", "TVA avec coefficient partiel"], ["carbVP", "Carburant véhicule de tourisme (80 %)"], ["carbVU", "Carburant véhicule utilitaire (100 %)"], ["nd", "TVA non déductible"], ["autoliq", "Autoliquidation (sous-traitance BTP)"], ["exo", "Exonérée / sans TVA"], ["franchise", "Fournisseur en franchise (293 B)"], ["marge", "Régime de la marge (occasion)"]],
  V: [["none", "Aucune règle spécifique"], ["exoUE", "Exonérée UE (intracommunautaire)"], ["export", "Exportation / hors UE"], ["exo", "Exonérée (art. 261)"], ["franchise", "Franchise en base (293 B)"]] };
const Q_RULE_ND = { carbVP: 0.2, carbVU: 0, nd: 1, none: 0, autoliq: 0, exo: 0, franchise: 0, marge: 0 };
const Q_ZERO = ["exo", "franchise", "marge", "exoUE", "export"];
const qCfg = () => Object.assign({ on: "1", acc: "1", learn: "1" }, (typeof S === "object" && S && S.qCfg) || {});
const qN = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const qLib = (k, L) => ((L || []).find(x => x[0] === k) || [k, k])[1];
const qParty = it => ((it.sens === "V" ? (it.inv || {}).acheteur : (it.inv || {}).vendeur) || {});
/* n° de TVA du tiers (lu sur la facture ou dans sa fiche), tous pays */
function qVat(it) { const p = qParty(it); const t = tiersBy(it.tiers) || {}; const v = String(p.tva || t.tvaIntra || "").replace(/\s/g, "").toUpperCase(); if (/^[A-Z]{2}[0-9A-Z]{6,13}$/.test(v)) return v;
  const txt = String(it.text || ""); const ours = String(S.tvaIntra || S.siren || ""); const re = /(?:tva|vat|ust\.?-?id(?:nr)?|iva|btw|nif|cif|mwst|moms|tax id)[^\n]{0,30}?\b((?:FR|AT|BE|BG|CY|CZ|DE|DK|EE|EL|GR|ES|FI|HR|HU|IE|IT|LT|LU|LV|MT|NL|PL|PT|RO|SE|SI|SK|XI|GB|CHE|NO)[ .-]?[0-9A-Z][0-9A-Z.]{6,14})\b/gi;
  for (const m of txt.matchAll(re)) { const x = m[1].replace(/[\s.-]/g, "").toUpperCase(); if ((x.match(/\d/g) || []).length < 6) continue; if (S.siren && x.includes(String(S.siren))) continue; if (ours && x === String(S.tvaIntra || "").replace(/\s/g, "").toUpperCase()) continue; return x; } return ""; }
/* la pièce porte-t-elle vraiment une TVA ? (le taux 20 % proposé faute de taux lu n'en est pas une) */
function qNoVat(it) { const inv = it.inv || {}; const t = qN(it.text || ""); if (/reverse charge|autoliquidation|steuerfrei|innergemeinschaftlich|intra-?community supply|exempt|exoner|vat 0|tva 0 ?%|0 ?% (vat|tva)|tax 0\.00|no vat|art(icle)?\.? ?(283|262|259|196|44)\b|293 ?b/.test(t)) return true;
  const fv = t.match(/\b(mwst|ust|vat|iva|btw|moms|mva|tva|tax)\b[^\n]{0,12}?(\d{1,2}(?:[.,]\d{1,2})?)\s*%[^\n]{0,20}?(\d+[.,]\d{2})/); if (fv && parseFloat(fv[2].replace(",", ".")) > 0 && parseFloat(fv[3].replace(",", ".")) > 0) return false;
  if ((inv.warn || []).some(w => /Taux de TVA non trouvé/.test(w))) return true; return !(inv.tvaTot > 0); }
/* détection complète : { type, bs, src, rule, altx, coef, why } */
function qDetect(it) { const A = it.sens !== "V"; const inv = it.inv || {}; const txt = qN(it.text || "") + " " + qN(qParty(it).adresse || "") + " " + qN(qParty(it).nom || ""); const t = tiersBy(it.tiers); const mem = (t && t.q) || {}; const why = {};
  /* typologie */
  let type = A ? "fa" : "fv"; const L = it.lignes || [];
  if (inv.type === "AV") { type = A ? "av" : "avv"; why.type = "avoir lu sur la pièce"; }
  else if (/facture d.?acompte|acompte n|down payment|avance sur commande/.test(txt)) { type = A ? "acpt" : "acptv"; why.type = "mention « acompte »"; }
  else if (A && (L.some(l => /^2/.test(l.compte || "")) || L.some(l => /^immo/.test(l.cat || "")))) { type = "immo"; why.type = "bien à immobiliser"; }
  else if (A && /note de frais|expense report/.test(txt)) { type = "ndf"; why.type = "note de frais"; }
  else if (A && /ticket de caisse|ticket n|merci de votre visite|caisse n\s?\d|\bcb\b.*\bsans contact\b/.test(txt) && !inv.num) { type = "ticket"; why.type = "ticket de caisse"; }
  /* biens / services */
  let b = 0, s = 0; L.forEach(l => { const c = l.cb || l.compte || ""; const v = Math.abs(l.ht || 0) || 1; if (/^(60[1-37]|606|2|70[1-37])/.test(c)) b += v; else if (/^(604|605|6[1-2]|70[4-68])/.test(c)) s += v; });
  let bs = b && s && Math.min(b, s) / (b + s) >= 0.1 ? "M" : s > b ? "S" : "B"; if (!b && !s) bs = mem.bs || "S"; why.bs = bs === "M" ? "biens et services sur la pièce" : bs === "B" ? "comptes de biens" : "comptes de services";
  /* source */
  let src = "FR"; const vat = qVat(it); const cc = vat.slice(0, 2);
  if (vat && cc === "FR") { src = "FR"; why.src = "n° de TVA français " + vat; }
  else if (vat && Q_EU.includes(cc)) { src = "UE"; why.src = "n° de TVA " + vat; }
  else if (vat) { src = "HU"; why.src = "n° d'identification " + vat; }
  else { const k = Q_KNOWN.find(x => x[0].test(txt)); const dev = (txt.match(/\b(usd|gbp|chf|cad|jpy|cny|aud)\b|us\$|\$\s?\d|£\s?\d/) || [])[0];
    if (k) { src = k[1]; why.src = k[2]; } else if (mem.src) { src = mem.src; why.src = "mémorisé pour ce tiers"; } else if (dev) { src = "HU"; why.src = "montants en devise (" + dev.toUpperCase().replace(/[^A-Z$£]/g, "") + ")"; }
    else if (Q_EU_PAYS.test(txt) && !/\bfrance\b.*\b(siret|siren)\b/.test(txt)) { src = "UE"; why.src = "adresse dans l'Union européenne"; } else if (Q_HU_PAYS.test(txt)) { src = "HU"; why.src = "adresse hors Union européenne"; } else why.src = "aucun indice étranger"; }
  if (mem.src && !vat && src === "FR" && why.src === "aucun indice étranger") { src = mem.src; why.src = "mémorisé pour ce tiers"; }
  /* règle de TVA */
  let rule = "none"; const nd = Math.max(0, ...L.map(l => l.nd || 0));
  if (A) { if (/autoliquidation|283-2 nonies|283,? 2 nonies|sous-traitance.*btp/.test(txt) && src === "FR") { rule = "autoliq"; why.rule = "mention d'autoliquidation (BTP)"; }
    else if (/293 ?b|tva non applicable/.test(txt)) { rule = "franchise"; why.rule = "« TVA non applicable, art. 293 B »"; }
    else if (/regime (particulier )?de la marge|biens d.?occasion.*marge|art(icle)?\.? 297 a/.test(txt)) { rule = "marge"; why.rule = "régime de la marge"; }
    else if (/exoner|art(icle)?\.? 261\b|exempt/.test(txt) && !(it.lignes || []).some(l => l.tva)) { rule = "exo"; why.rule = "mention d'exonération"; }
    else if (mem.rule && !["exoUE", "export"].includes(mem.rule)) { rule = mem.rule; why.rule = "mémorisée pour ce tiers"; }
    else if (nd >= 0.99) { rule = "nd"; why.rule = "TVA non récupérable (véhicule de tourisme, transport de personnes…)"; }
    else if (nd > 0.1) { rule = "carbVP"; why.rule = "carburant : 80 % récupérable"; } }
  else { if (/293 ?b|tva non applicable/.test(qN(S.mentions || ""))) rule = "franchise"; else if (src === "UE" && vat) { rule = "exoUE"; why.rule = bs === "B" ? "livraison intracommunautaire à un client assujetti" : "prestation à un client assujetti de l'UE"; } else if (src === "UE") { rule = "none"; why.rule = "client particulier de l'UE : TVA française"; } else if (src === "HU") { rule = "export"; why.rule = bs === "B" ? "exportation" : "prestation hors UE"; } }
  const altx = mem.altx || (L.find(l => l.taux) || {}).taux || 2000; const coef = mem.coef != null ? mem.coef : 100;
  return { type, bs, src, rule, altx, coef, why }; }
/* comptes spéciaux par source : reconnus s'ils existent, sinon créés */
function qSrcAcc(base, src) { if (!base || src === "FR" || !/^[67]/.test(base)) return base; const M = (S.qAcc ||= {}); const key = base + "|" + src; if (M[key] && M[key].c) return M[key].c;
  const p4 = base.slice(0, 4); const re = src === "UE" ? /intra|\bu\.?e\.?\b|cee|union europ|europ/i : /import|export|hors u|extra|etranger|étranger|hors cee|international/i;
  const all = Object.assign({}, typeof PCG === "object" ? PCG : {}, S.comptes || {}); const L3 = Object.keys(all).filter(c => /^\d{6}$/.test(c) && c.startsWith(base.slice(0, 3)) && c !== base && re.test(String(typeof all[c] === "object" ? all[c].lib : all[c]))); const found = L3.filter(c => c.startsWith(p4)).sort()[0] || L3.sort()[0];
  let c = found, made = false; if (!c) { c = p4 + (src === "UE" ? "91" : "92"); if (!all[c]) { const bl = (typeof accLib === "function" ? accLib(base) : "") || "Compte " + base; ensureAcc(c, String(typeof bl === "object" ? bl.lib : bl).replace(/\s*[—-]\s*(France|UE|hors UE)$/i, "") + (src === "UE" ? " — Union européenne" : " — hors UE")); made = true; } }
  M[key] = { c, made, at: new Date().toISOString() }; Store.touch(); return c; }
/* application : comptes, TVA et autoliquidation */
function qApply(it) { const q = it.q; if (!q || !it.lignes) return; const A = it.sens !== "V"; const inv = it.inv ||= {};
  if (["av", "avv"].includes(q.type)) inv.type = "AV"; else if (inv.type === "AV") inv.type = "FA";
  const noVat = qNoVat(it); const foreignVat = A && q.src !== "FR" && !noVat && it.lignes.some(l => (l.tva || 0) > 0 || (l.t0 && l.t0.tva > 0)) && !/^FR/.test(qVat(it));
  const zeroAll = Q_ZERO.includes(q.rule) || (A && q.rule === "autoliq") || (A && q.src !== "FR" && !foreignVat);
  it.lignes.forEach(l => { if (l.cb == null || (l.compte !== l.cq && l.compte !== l.cb)) l.cb = l.compte; let c = l.cb || l.compte;
    if (q.type === "acpt") c = "409100"; else if (q.type === "acptv") c = "419100"; else if (q.type === "immo" && !/^2/.test(c)) c = "218300";
    else if (qCfg().acc === "1") c = qSrcAcc(c, q.src);
    if (c === "409100") ensureAcc("409100", "Fournisseurs — avances et acomptes versés"); if (c === "419100") ensureAcc("419100", "Clients — avances et acomptes reçus"); if (c === "218300") ensureAcc("218300", "Matériel de bureau et informatique");
    l.compte = c; l.cq = c;
    /* TVA : exonérations et franchises → plus de TVA sur la ligne (TTC inchangé) ; retour arrière possible */
    const zero = zeroAll; if (zero && (l.tva || 0) !== 0) { l.t0 = { taux: l.taux, tva: l.tva, ht: l.ht }; l.ht += l.tva; l.tva = 0; l.taux = 0; } else if (!zero && l.t0 && !l.tva) { Object.assign(l, l.t0); delete l.t0; }
    if (A) { l.nd = foreignVat ? 1 : q.rule === "coef" ? Math.max(0, Math.min(1, 1 - (Number(q.coef) || 0) / 100)) : (Q_RULE_ND[q.rule] ?? 0); } });
  it.autoliq = A && !foreignVat && !Q_ZERO.includes(q.rule) && (q.src !== "FR" || q.rule === "autoliq"); it.altx = Number(q.altx) || 2000;
  it.mention = !A ? (q.rule === "exoUE" ? (q.bs === "B" ? "Exonération de TVA — livraison intracommunautaire, article 262 ter I du CGI" : "Autoliquidation — TVA due par le preneur, article 283-2 du CGI") : q.rule === "export" ? (q.bs === "B" ? "Exonération de TVA — exportation, article 262 I du CGI" : "TVA non applicable — article 259-1 du CGI") : q.rule === "franchise" ? "TVA non applicable, article 293 B du CGI" : "") : (it.autoliq ? (q.src === "UE" ? (q.bs === "B" ? "Acquisition intracommunautaire — TVA autoliquidée" : "Prestation intracommunautaire — TVA autoliquidée (art. 283-2)") : q.src === "HU" ? (q.bs === "B" ? "Importation — TVA autoliquidée à l'importation" : "Prestation hors UE — TVA autoliquidée (art. 283-2)") : "Sous-traitance BTP — TVA autoliquidée (art. 283-2 nonies)") : foreignVat ? "TVA étrangère facturée : non récupérable en France (demande de remboursement possible)" : "");
  if (it.statut === "a_traiter") { it.warn = (it.warn || []).filter(w => !/^Autoliquidation :/.test(w)); } }
/* détection automatique (les choix faits à la main sont conservés) */
function qAuto(it, force) { if (!it || qCfg().on !== "1" || it.statut === "comptabilisee" || it.statut === "supprimee") return; const d = qDetect(it); const q = it.q ||= { man: {} }; q.man ||= {};
  ["type", "bs", "src", "rule", "altx", "coef"].forEach(k => { if (force || !q.man[k]) q[k] = d[k]; }); q.why = d.why;
  if (it.sens === "V" && !q.man.rule && !Q_RULES.V.some(r => r[0] === q.rule)) q.rule = "none"; if (it.sens !== "V" && !q.man.rule && !Q_RULES.A.some(r => r[0] === q.rule)) q.rule = "none"; qApply(it); }
window.qAuto = qAuto;
/* branchements : pré-saisie, moteur de nature, comptabilisation */
(function () {
  if (typeof sdApply === "function") { const _a = sdApply; sdApply = function (it) { const r = _a.apply(this, arguments); try { qAuto(it); } catch (e) { console.warn("qual", e); } return r; }; }
  if (typeof pzAutoFill === "function") { const _f = pzAutoFill; pzAutoFill = function (it) { const r = _f.apply(this, arguments); try { qAuto(it); } catch (e) { } return r; }; }
  const _ie = inboxEcriture; inboxEcriture = function (it) { try { if (it && !it.q && it.statut !== "comptabilisee") qAuto(it); } catch (e) { } const e = _ie.apply(this, arguments);
    try { if (it && it.q) { e.qual = { type: it.q.type, bs: it.q.bs, src: it.q.src, rule: it.q.rule }; } } catch (x) { } return e; };
  const _ip = inboxPost; inboxPost = function (it) { const ok = _ip.apply(this, arguments); try { if (ok && it.q && qCfg().learn === "1") { const t = tiersBy(it.tiers); if (t) { t.q = { src: it.q.src, rule: it.q.rule, bs: it.q.bs, altx: it.q.altx, coef: it.q.coef }; Store.touch(); } } } catch (e) { } return ok; };
})();
/* formulaire « Pièces à traiter » : carte Qualification */
function qCardHTML(it) { if (!it || !it.lignes) return ""; if (!it.q) qAuto(it); const q = it.q || {}; const A = it.sens !== "V"; const dis = it.statut === "comptabilisee" ? "disabled" : ""; const man = q.man || {};
  const sel = (k, L, w) => `<label class="f"><span class="pz-lab">${w}${man[k] ? ` <a class="lnk q-re" data-act="pzQualAuto" data-k="${k}" title="Revenir à la reconnaissance automatique">↺ auto</a>` : ` <i class="q-auto" title="Reconnu automatiquement">⚡</i>`}</span><select class="in" data-ch="pzQual" data-k="${k}" ${dis}>${L.map(([v, l]) => `<option value="${v}" ${String(q[k]) === v ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></label>`;
  const rules = Q_RULES[A ? "A" : "V"]; const extra = A && q.rule === "coef" ? `<label class="f"><span class="pz-lab">Coefficient de déduction</span><div class="pz-amt"><input class="in num" value="${esc(q.coef)}" data-ch="pzQual" data-k="coef" ${dis}><span>%</span></div></label>` : it.autoliq ? `<label class="f"><span class="pz-lab">Taux autoliquidé</span><select class="in" data-ch="pzQual" data-k="altx" ${dis}>${[2000, 1000, 550, 210].map(x => `<option value="${x}" ${Number(q.altx) === x ? "selected" : ""}>${TAUX_LIB[x]}</option>`).join("")}</select></label>` : "";
  const W = q.why || {}; const why = [["Source", W.src], ["Typologie", W.type], ["TVA", W.rule]].filter(x => x[1]).map(([k, v]) => `<span><b>${k}</b> ${esc(v)}</span>`).join("");
  const accs = [...new Set(it.lignes.map(l => l.compte))].filter(c => c && c !== (it.lignes.find(l => l.compte === c) || {}).cb || /91$|92$/.test(c)).map(c => { const m = Object.values(S.qAcc || {}).find(x => x.c === c); return `<span class="q-acc">${esc(c)} ${esc(String((accLib(c) && (accLib(c).lib || accLib(c))) || ""))}${m && m.made ? " <em>créé</em>" : m ? " <em>reconnu</em>" : ""}</span>`; }).join("");
  const tvaL = it.autoliq ? `<span class="q-acc">${it.lignes.some(l => /^2/.test(l.compte)) ? "445620" : "445662"} TVA déductible · 445200 TVA due — autoliquidation ${TAUX_LIB[Number(q.altx) || 2000]}</span>` : "";
  return `<div class="pz-card q-card"><h4>Qualification de la pièce <span class="q-badge">⚡ reconnue automatiquement</span></h4><div class="q-g2">${sel("type", Q_TYPES[A ? "A" : "V"], "Typologie")}${sel("bs", Q_BS, "Biens / services")}${sel("src", Q_SRC, "Source")}${sel("rule", rules, "Règle de TVA")}</div>${extra ? `<div class="q-g2" style="margin-top:8px">${extra}</div>` : ""}
    ${why ? `<div class="q-why">🔎 ${why}</div>` : ""}${accs || tvaL ? `<div class="q-accs"><small>Comptes utilisés</small>${accs}${tvaL}</div>` : ""}${it.mention ? `<div class="q-ment">ℹ ${esc(it.mention)}</div>` : ""}${(tiersBy(it.tiers) || {}).q ? `<div class="small muted" style="margin-top:6px">Réglages mémorisés pour ${esc(tiersBy(it.tiers).nom)} : appliqués à ses prochaines factures.</div>` : ""}</div>`; }
(function () { const _v = VIEWS.pieces; if (!_v) return; VIEWS.pieces = function () { let h = _v.apply(this, arguments); try { if (qCfg().on !== "1" || (PZ().tab && PZ().tab !== "pieces")) return h; const c = pzCur(); const it = c && c.it; if (!it) return h; const card = qCardHTML(it); const k = h.indexOf('<div class="pz-card"><h4>Montants et imputation</h4>'); if (k > 0 && card) h = h.slice(0, k) + card + h.slice(k); } catch (e) { console.warn("qual ui", e); } return h; }; })();
CHG.pzQual = el => { const c = pzCur(); const it = c && c.it; if (!it || it.statut === "comptabilisee") return; const q = it.q ||= { man: {} }; q.man ||= {}; const k = el.dataset.k; let v = el.value; if (k === "altx" || k === "coef") v = Number(String(v).replace(",", ".")) || 0; q[k] = v; q.man[k] = 1;
  if (k === "src" && it.sens === "V" && !q.man.rule) q.rule = v === "UE" ? "exoUE" : v === "HU" ? "export" : "none";
  qApply(it); if (qCfg().learn === "1" && ["src", "rule", "bs", "altx", "coef"].includes(k)) { const t = tiersBy(it.tiers); if (t) { (t.q ||= {})[k] = v; Store.touch(); } }
  (it.hist ||= []).push({ at: new Date().toISOString(), by: typeof sdWho === "function" ? sdWho() : "", a: "Qualification : " + k + " = " + v }); xSave("inbox", it); render(); };
ACT.pzQualAuto = el => { const c = pzCur(); const it = c && c.it; if (!it || !it.q) return; delete (it.q.man || {})[el.dataset.k]; const t = tiersBy(it.tiers); if (t && t.q) delete t.q[el.dataset.k]; qAuto(it); xSave("inbox", it); render(); };
ACT.qRerunAll = () => { if (!ensureX()) return; let n = 0; (XS.inbox || []).forEach(it => { if (it.statut === "a_traiter") { qAuto(it); xSave("inbox", it); n++; } }); toast(n + " pièce(s) requalifiée(s)."); render(); };
CHG.qCfgSet = el => { S.qCfg = Object.assign(qCfg(), { [el.dataset.k]: el.value }); Store.touch(); toast("Réglage enregistré"); render(); };
/* Paramètres : réglages et comptes spéciaux créés ou reconnus */
(function () { const _p = VIEWS.params; if (!_p) return; VIEWS.params = function () { const h = _p.apply(this, arguments); if (typeof S !== "object" || !S || !S.id) return h; const c = qCfg(); const M = Object.entries(S.qAcc || {}); const yn = (k, l, s) => `<label class="lgo-row"><span><b>${l}</b>${s ? `<small>${s}</small>` : ""}</span><select class="in sm" data-ch="qCfgSet" data-k="${k}"><option value="1" ${c[k] === "1" ? "selected" : ""}>Oui</option><option value="0" ${c[k] === "1" ? "" : "selected"}>Non</option></select></label>`;
  return h + `<section class="card lgo-set"><h3 style="margin:0 0 4px">🧭 Qualification automatique des pièces</h3>${yn("on", "Reconnaître typologie, biens / services, source et règle de TVA", "À l'arrivée de chaque facture (dépôt, e-mail, plateforme agréée, photo).")}${yn("acc", "Comptes spéciaux par source (UE, hors UE)", "Reconnus s'ils existent déjà dans votre plan (ex. « achats intracommunautaires »), sinon créés : 6xxx91 / 7xxx91 pour l'UE, 6xxx92 / 7xxx92 hors UE.")}${yn("learn", "Mémoriser les choix pour chaque tiers", "Source, règle de TVA et taux autoliquidé reproduits sur ses prochaines factures.")}
    ${M.length ? `<div class="tw" style="margin-top:8px"><table class="t"><thead><tr><th>Compte de base</th><th>Source</th><th>Compte utilisé</th><th></th></tr></thead><tbody>${M.map(([k, v]) => { const [b, s] = k.split("|"); return `<tr><td class="mono">${esc(b)} <span class="small muted">${esc(String((accLib(b) && (accLib(b).lib || accLib(b))) || ""))}</span></td><td>${esc(qLib(s, Q_SRC))}</td><td class="mono">${esc(v.c)} <span class="small muted">${esc(String((accLib(v.c) && (accLib(v.c).lib || accLib(v.c))) || ""))}</span></td><td class="small">${v.made ? "créé" : "reconnu"}</td></tr>`; }).join("")}</tbody></table></div>` : ""}<div class="row" style="margin-top:8px"><button class="btn sm" data-act="qRerunAll">↻ Requalifier les pièces à traiter</button></div></section>`; }; })();
document.head.appendChild(Object.assign(document.createElement("style"), { textContent: `.q-g2{display:grid;grid-template-columns:1fr 1fr;gap:10px 12px}.q-g2 .f{min-width:0}.q-g2 select{width:100%}.q-card{border:1px solid #D7E6F5;background:linear-gradient(180deg,#F5F9FF,#fff)}.q-card h4{display:flex;align-items:center;gap:8px}.q-badge{font-size:11px;font-weight:700;color:#1D4ED8;background:#E0EBFF;border-radius:999px;padding:2px 8px}.q-auto{font-style:normal;color:#2563EB;font-size:11px}.q-re{font-size:11px}
.q-why{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:10px;font-size:12px;color:#475569}.q-why b{color:#1E3A8A;font-weight:700;margin-right:2px}.q-accs{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:8px}.q-accs small{color:#64748B;margin-right:2px}.q-acc{font-family:ui-monospace,monospace;font-size:11.5px;background:#EEF4FB;border:1px solid #D7E6F5;border-radius:8px;padding:3px 8px;color:#0F2A4A}.q-acc em{font-style:normal;font-family:inherit;color:#15803D;font-weight:700}.q-ment{margin-top:8px;font-size:12.5px;color:#0F3D3E;background:#EAF6F3;border-radius:10px;padding:7px 10px}` }));
