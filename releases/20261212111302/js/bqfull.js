/* ============================================================
   Comptabilisation bancaire complète, adaptée à la méthode du dossier
   ENGAGEMENT (créances / dettes) :
     1. pointage des écritures déjà passées ;
     2. lettrage intelligent avec les factures : numéro de facture dans le libellé, montant
        exact, paiement groupé de plusieurs factures, petit écart de règlement (658 / 758),
        règlement partiel (lettrage partiel) ;
     3. règles d'imputation, mémoire, historique, dictionnaire de natures (avec TVA) ;
     4. compte d'attente 471 ;
     5. a posteriori : dès qu'une facture arrive, l'opération en attente ou passée en charge
        est reclassée vers le tiers et lettrée (pas de charge comptée deux fois).
   TRÉSORERIE (recettes-dépenses : BNC, micro, petites associations) :
     recettes et dépenses comptabilisées directement en produits / charges à la date du
     paiement, TVA collectée ou déductible au paiement, pas de 411 / 401.
   TVA : taux par nature, déductibilité (carburant 80 %, transport de personnes et hébergement
   non déductibles, eau 5,5 %…), aucune TVA en franchise ou non-assujetti.
   Règles apprises : 2 affectations identiques → règle d'imputation créée automatiquement.
   Réglages : Paramètres › Comptabilisation bancaire.
   ============================================================ */
/* réglages : défauts du logiciel < règles pro du type de comptabilité (éditeur) < choix du dossier */
const BF_TYPES = { engagement: { lib: "Engagement", ico: "📘", desc: "Créances et dettes : factures en 411 / 401, paiements lettrés, charges et produits rattachés à l'exercice (CAP, PCA…)." }, tresorerie: { lib: "Trésorerie", ico: "💶", desc: "Recettes-dépenses : produits et charges enregistrés à la date d'encaissement ou de paiement (BNC, micro, petites associations)." } };
const BF_DEF = { common: { learn: "1", immo: 50000 }, engagement: { let: "1", tol: 100, late: "1" }, tresorerie: { tvaRec: 2000, prod: "706000", chg: "607000" } };
function bfTypeRules(m) { const ed = (typeof CONFIG === "object" && CONFIG && CONFIG.comptaTypes && CONFIG.comptaTypes[m] && CONFIG.comptaTypes[m].rules) || {}; return Object.assign({}, BF_DEF.common, BF_DEF[m] || {}, ed); }
function bfAllowed() { try { const all = Object.keys(BF_TYPES); const pv = UI._aboPrev; if (typeof isAdmin === "function" && isAdmin() && !pv) return all; const o = typeof aboOffer === "function" ? aboOffer(pv || (UI.access && (UI.access.offre || (UI.access.offres || [])[0]))) : null; const L = o && Array.isArray(o.comptas) && o.comptas.length ? o.comptas.filter(x => BF_TYPES[x]) : all; return L.length ? L : all; } catch (e) { return Object.keys(BF_TYPES); } }
function bfMeth() { const A = bfAllowed(); const ov = (S && S.bfOv) || {}; let m = ov.meth || (S && S.bfCfg && S.bfCfg.meth) || "auto"; if (m === "auto" || !BF_TYPES[m]) { const f = String(S.regimeIS || S.fiscal || S.regimeFiscal || "").toUpperCase(); m = /BNC|MICRO/.test(f) ? "tresorerie" : "engagement"; } return A.includes(m) ? m : A[0]; }
const bfCfg = () => { const ov = (S && (S.bfOv ||= {})) || {}; return Object.assign({ meth: ov.meth || "auto" }, bfTypeRules(bfMeth()), ov); };
const bfNoTva = () => { try { return S.regimeTVA === "FRANCHISE" || S.regimeTVA === "EXO" || (typeof franchise === "function" && franchise()); } catch (e) { return false; } };
/* natures complémentaires, avec taux et déductibilité de la TVA (CGI ann. II art. 206 et 298-4) */
const BF_NAT = [
  { lib: "Intérêts créditeurs", re: /\b(INTERETS?\s+(CREDITEURS?|ACQUIS|VERSES|SUR LIVRET)|REMUNERATION\s+(DU\s+)?COMPTE)\b/, compte: "768000", taux: 0, sens: "C" },
  { lib: "Eau", re: /\b(VEOLIA|SUEZ|SAUR|EAU DE PARIS|EAU DU|EAUX DE)\b/, compte: "606110", clib: "Eau", taux: 550, sens: "D" },
  { lib: "Péages et stationnement", re: /\b(PEAGE|SANEF|APRR|VINCI AUTOROUTES?|COFIROUTE|AREA|ASF|ESCOTA|ULYS|BIP&GO|PARKING|INDIGO|ONEPARK|SAEMES|EFFIA|ZENPARK|STATIONNEMENT|PAYBYPHONE)\b/, compte: "625110", clib: "Péages et stationnement", taux: 2000, sens: "D" },
  { lib: "Transport de personnes (TVA non déductible)", re: /\b(SNCF|OUIGO|TGV|TER|EUROSTAR|AIR FRANCE|EASYJET|RYANAIR|TRANSAVIA|VUELING|LUFTHANSA|UBER(?! ?EATS)|BOLT|HEETCH|TAXI|G7|BLABLACAR|RATP|NAVIGO|TRANSDEV|KEOLIS|FLIXBUS)\b/, compte: "625100", taux: 1000, ded: 0, sens: "D", note: "TVA sur transport de personnes non déductible" },
  { lib: "Hébergement (TVA non déductible)", re: /\b(HOTEL|IBIS|NOVOTEL|MERCURE|CAMPANILE|KYRIAD|B&B HOTEL|BOOKING|AIRBNB|ACCOR|HILTON|MARRIOTT)\b/, compte: "625600", clib: "Missions", taux: 1000, ded: 0, sens: "D", note: "TVA sur l'hébergement des dirigeants et salariés non déductible" },
  { lib: "Carburant (TVA déductible à 80 %)", re: /\b(CARBURANT|STATION|TOTAL ?ENERGIES(?!\s+(ELEC|GAZ|POWER))|ESSO|SHELL|\bBP\b|AVIA|AS24|DKV|CARBU)\b/, compte: "606140", clib: "Carburants", taux: 2000, ded: 80, sens: "D", note: "véhicule de tourisme : TVA déductible à 80 % (100 % pour un utilitaire)" },
  { lib: "Électricité et gaz", re: /\b(EDF|ENGIE|TOTALENERGIES\s+(ELEC|GAZ|POWER)|DIRECT ENERGIE|ENI GAS|GRDF|ENEDIS|EKWATEUR|MINT ENERGIE|OHM ENERGIE)\b/, compte: "606100", taux: 2000, sens: "D" },
  { lib: "Cadeaux clients", re: /\b(CADEAU|COFFRET|SMARTBOX|WONDERBOX|INTERFLORA)\b/, compte: "623400", taux: 2000, ded: 0, sens: "D", note: "TVA déductible seulement si cadeau ≤ 73 € TTC par bénéficiaire et par an" }
];
const BF_IMMO = /\b(FNAC|DARTY|BOULANGER|LDLC|APPLE|DELL|LENOVO|HP STORE|MATERIEL\.NET|CDISCOUNT PRO|IKEA|MANUTAN|AMAZON|AMZN)\b/;
/* reconnaissance enrichie */
const _bqRec = bqRecognize;
bqRecognize = function (r, bank) { const L = bqNorm(r.lib); const dep = r.montant < 0; let n = null;
  const memo = _bqRec.call(this, r, bank); if (memo && (memo.src === "memo" || memo.src === "hist")) n = memo;
  if (!n) for (const x of BF_NAT) { if (x.sens === "D" && !dep) continue; if (x.sens === "C" && dep) continue; if (x.re.test(L)) { if (x.clib) ensureAcc(x.compte, x.clib); n = { compte: x.compte, aux: "", taux: x.taux, ded: x.ded == null ? 100 : x.ded, lib: x.lib, src: "nature", verif: x.note || "", treso: x.treso }; break; } }
  if (!n) n = memo; if (!n) return null;
  /* matériel > seuil : immobilisation 2183 plutôt que fournitures */
  if (n.src === "nature" && /^606[34]/.test(n.compte) && BF_IMMO.test(L)) { const ht = Math.round(Math.abs(r.montant) * 10000 / (10000 + (n.taux || 0))); if (ht >= bfCfg().immo) { ensureAcc("218300", "Matériel de bureau et informatique"); n = Object.assign({}, n, { compte: "218300", lib: "Immobilisation (matériel > " + eur(bfCfg().immo) + " HT)", verif: "à amortir : vérifier la facture et la durée", immo: true }); } }
  if (n.ded == null) n.ded = 100; if (bfNoTva()) { n.taux = 0; }
  return n; };
/* écriture de banque avec TVA partiellement déductible / collectée au paiement */
function bfPost(r, bank, parts, lib, note) { const jn = bank.journal || "BQ"; const amt = Math.abs(r.montant); const rec = r.montant > 0; const L = [[bank.compte, "", "", rec ? amt : 0, rec ? 0 : amt]]; let rest = amt;
  parts.forEach((p, i) => { const v = i === parts.length - 1 ? rest : p.montant; rest -= v; const tx = p.aux || bfNoTva() ? 0 : Number(p.taux) || 0; const ht = tx ? Math.round(v * 10000 / (10000 + tx)) : v; const tv = v - ht; const ded = p.ded == null ? 100 : p.ded; const tvd = rec ? tv : Math.round(tv * ded / 100);
    const side = (c, a, x, lb) => rec ? [c, a, lb || "", 0, x] : [c, a, lb || "", x, 0]; L.push(side(p.compte, p.aux || "", ht + (tv - tvd), p.lib)); if (tvd) L.push(side(rec ? (TVA_COLL[tx] || "445711") : (p.immo ? "445620" : "445660"), "", tvd)); });
  const e = addEcr(mkEcr({ journal: jn, date: r.date, piece: "REL" + r.date.replace(/-/g, "").slice(2), libelle: lib || r.lib, lignes: L })); const bl = e.lignes.find(l => l.compte === bank.compte); bl.pointe = r.id; r.pointe = bl.id; e.releveId = r.id; if (note) e.autoNat = note; saveEcr(e); return e; }
/* --- lettrage intelligent (engagement) --- */
const bfRef = s => bqNorm(s).replace(/[^A-Z0-9]/g, "");
function bfOpen(want) { return flat().filter(x => x.l.aux && x.l.compte.startsWith(want) && !x.l.lettre && x.e.statut !== "annule" && !x.e.del && (want === "41" ? x.l.debit > x.l.credit : x.l.credit > x.l.debit)); }
function bfInvRef(x) { const p = [x.e.piece, x.e.num, x.e.facNum, x.e.ref, x.l.lib].filter(Boolean).map(bfRef).filter(s => s.length >= 4 && /\d/.test(s)); return p; }
function bfMatchInv(r) { const rec = r.montant > 0; const want = rec ? "41" : "40"; const O = bfOpen(want); if (!O.length) return null; const L = bqNorm(r.lib), LR = bfRef(r.lib); const amt = Math.abs(r.montant); const val = x => Math.abs(x.l.debit - x.l.credit); const tol = +bfCfg().tol || 0;
  const nameOk = x => { const t = tiersBy(x.l.aux); return t && t.nom && L.includes(normNomR(t.nom)); };
  /* 1. numéro de facture dans le libellé */
  const byRef = O.filter(x => bfInvRef(x).some(p => LR.includes(p))); if (byRef.length) { const tot = byRef.reduce((a, x) => a + val(x), 0); if (tot === amt) return { items: byRef, how: "n° de facture" }; if (byRef.length === 1) { const d = amt - val(byRef[0]); if (Math.abs(d) <= tol && d) return { items: byRef, diff: d, how: "n° de facture, écart de règlement" }; if (amt < val(byRef[0])) return { items: byRef, partial: true, how: "n° de facture, règlement partiel" }; } }
  /* 2. montant exact (nom du tiers prioritaire) */
  const ex = O.filter(x => val(x) === amt); const exN = ex.filter(nameOk); if (exN.length) return { items: [exN[0]], how: "montant et nom du tiers" }; if (ex.length === 1) return { items: ex, how: "montant exact" };
  /* 3. paiement groupé de 2 à 4 factures du même tiers reconnu */
  const byT = {}; O.filter(nameOk).forEach(x => (byT[x.l.aux] ||= []).push(x)); for (const g of Object.values(byT)) { const G = g.slice(0, 14); const n = G.length; for (let m = 3; m < (1 << n); m++) { let c = 0, s = 0; for (let k = 0; k < n; k++) if (m & (1 << k)) { c++; s += val(G[k]); } if (c >= 2 && c <= 4 && s === amt) return { items: G.filter((_, k) => m & (1 << k)), how: c + " factures réglées ensemble" }; } }
  /* 4. petit écart avec un tiers reconnu */
  const near = O.filter(x => nameOk(x) && Math.abs(amt - val(x)) <= tol); if (near.length === 1) return { items: near, diff: amt - val(near[0]), how: "nom du tiers, écart de règlement" };
  return null; }
function bfLettrerInv(r, bank, m) { const rec = r.montant > 0; const aux = m.items[0].l.aux, cpt = m.items[0].l.compte; const t = tiersBy(aux); const amt = Math.abs(r.montant); const val = x => Math.abs(x.l.debit - x.l.credit);
  const due = m.items.reduce((a, x) => a + val(x), 0); const onT = m.partial ? amt : due; const parts = [{ compte: cpt, aux, montant: onT, taux: 0 }];
  if (m.diff) { const d = m.diff; /* d > 0 : reçu / payé plus que dû */ const c = rec ? (d > 0 ? "758000" : "658000") : (d > 0 ? "658000" : "758000"); ensureAcc(c, c === "658000" ? "Charges diverses de gestion courante" : "Produits divers de gestion courante"); parts[0].montant = due; parts.push({ compte: c, aux: "", montant: Math.abs(d), taux: 0, sign: Math.sign(d) }); }
  const lib = "Règlement " + (t ? t.nom : aux) + " " + m.items.map(x => x.e.piece || "").filter(Boolean).join(", ");
  let e; if (m.diff && m.diff < 0) { /* payé moins que dû : la ligne d'écart passe de l'autre côté */ const jn = bank.journal || "BQ"; const L = [[bank.compte, "", "", rec ? amt : 0, rec ? 0 : amt]]; const side = (c, a, x, inv) => (rec !== !!inv) ? [c, a, "", 0, x] : [c, a, "", x, 0]; L.push(side(cpt, aux, due)); L.push(side(parts[1].compte, "", -m.diff, true)); e = addEcr(mkEcr({ journal: jn, date: r.date, piece: "REL" + r.date.replace(/-/g, "").slice(2), libelle: lib, lignes: L })); const bl = e.lignes.find(l => l.compte === bank.compte); bl.pointe = r.id; r.pointe = bl.id; e.releveId = r.id; }
  else e = bfPost(r, bank, parts, lib);
  e.autoNat = "Lettrage automatique : " + m.how; const tl = e.lignes.find(l => l.aux === aux && l.compte === cpt); const ids = m.items.map(x => x.l.id).concat(tl.id);
  if (m.partial) { try { ltLetter(ids, true); } catch (x) { } } else { const err = lettrer(ids); if (err) e.autoNat += " (lettrage à vérifier : " + err + ")"; } saveEcr(e); return e; }
/* --- trésorerie : produit / charge directement --- */
function bfTreso(r, bank, n) { const rec = r.montant > 0; const c = bfCfg();
  if (n && n.aux && /^4[01]/.test(n.compte)) { const t = tiersBy(n.aux) || {}; return bfPost(r, bank, [{ compte: t.defaut || (rec ? c.prod : c.chg || "607000"), aux: "", montant: Math.abs(r.montant), taux: t.taux != null ? t.taux : (rec ? c.tvaRec : 2000), ded: 100 }], r.lib, "Trésorerie : " + (rec ? "recette " : "dépense ") + (t.nom || "") + " (tiers reconnu)"); }
  if (n && n.treso !== "prod") return bfPost(r, bank, [{ compte: n.compte, aux: n.aux, montant: Math.abs(r.montant), taux: n.taux, ded: n.ded, immo: n.immo }], r.lib, n.lib + (n.verif ? " · " + n.verif : ""));
  if (rec) return bfPost(r, bank, [{ compte: c.prod, aux: "", montant: r.montant, taux: c.tvaRec, ded: 100 }], r.lib, "Trésorerie : recette comptabilisée en " + c.prod + (bfNoTva() ? "" : " (TVA collectée à l'encaissement)"));
  return null; }
/* --- échéance d'emprunt : capital / intérêts / assurance d'après le tableau --- */
function bfLoan(r, bank) { if (r.montant >= 0) return null; const amt = -r.montant; for (const p of S.emprunts || []) { let plan = []; try { plan = empPlan(p); } catch (e) { continue; } const x = plan.find(q => q.ech === amt && Math.abs((Date.parse(q.date) - Date.parse(r.date)) / 864e5) <= 10); if (!x) continue;
    const parts = [{ compte: p.compte || "164000", aux: "", montant: x.cap, taux: 0, lib: "Capital" }]; if (x.int) parts.push({ compte: "661100", aux: "", montant: x.int, taux: 0, lib: "Intérêts" }); if (x.ass) parts.push({ compte: "616000", aux: "", montant: x.ass, taux: 0, lib: "Assurance emprunteur" }); return bfPost(r, bank, parts.filter(q => q.montant), "Échéance " + x.k + " " + (p.lib || "emprunt"), "Échéance d'emprunt ventilée d'après le tableau d'amortissement"); } return null; }
/* --- chaîne complète --- */
const _bfAuto = autoComptaReleves;
autoComptaReleves = function (bank) { const c = bfCfg(); const meth = bfMeth(); const res0 = { let: 0, loan: 0, treso: 0, rap: 0 };
  try { const keep = UI.sub.banque; UI.sub.banque = Object.assign({}, keep || {}, { compte: bank.compte }); res0.rap = autoPointe() || 0; UI.sub.banque = keep; } catch (e) { }
  for (const r of (S.releves || []).filter(r => !r.pointe && (r.compte || "512000") === bank.compte)) { if (canWriteAt(r.date)) continue;
    const g = (S.regles || []).find(g => g.motif && bqNorm(r.lib).includes(bqNorm(g.motif)) && g.compte && (!g.sens || (g.sens === "D") === (r.montant < 0))); if (g) continue; /* règle explicite : traitée plus loin */
    if (bfLoan(r, bank)) { res0.loan++; continue; }
    if (meth === "engagement" && c.let === "1") { const m = bfMatchInv(r); if (m) { bfLettrerInv(r, bank, m); res0.let++; continue; } }
    if (meth === "tresorerie") { const n = bqRecognize(r, bank); const e = bfTreso(r, bank, n); if (e) { res0.treso++; continue; } } }
  const res = _bfAuto.call(this, bank); res.rap = (res.rap || 0) + res0.rap; res.fac = (res.fac || 0) + res0.let + res0.loan; res.nat = (res.nat || 0) + res0.treso; res.meth = meth; return res; };
/* relEcriture (règles, natures) : déductibilité et immobilisations pris en compte */
const _bfRel = relEcriture;
relEcriture = function (r, bank, compte, aux, taux, lib) { const n = bfLastRec && bfLastRec.r === r ? bfLastRec.n : null; if (n && (n.ded != null && n.ded < 100 || n.immo) && !aux) return bfPost(r, bank, [{ compte, aux, montant: Math.abs(r.montant), taux: bfNoTva() ? 0 : taux, ded: n.ded, immo: n.immo }], lib); return _bfRel.call(this, r, bank, compte, aux, bfNoTva() ? 0 : taux, lib); };
let bfLastRec = null; { const _r2 = bqRecognize; bqRecognize = function (r, bank) { const n = _r2.call(this, r, bank); bfLastRec = { r, n }; return n; }; }
/* --- a posteriori : facture arrivée après le paiement --- */
let bfLateBusy = false, bfLateTm = 0;
function bfLate() { if (bfLateBusy || !S || bfCfg().late !== "1" || bfMeth() !== "engagement") return 0; bfLateBusy = true; let n = 0;
  try { const att = (S.autoCfg || {}).compteAttente || "471000";
    for (const e of E.slice()) { if (!e.releveId || e.del || e.statut === "valide") continue; const r = (S.releves || []).find(x => x.id === e.releveId); if (!r) continue; const bl = e.lignes.find(l => l.pointe === r.id); if (!bl) continue;
      const other = e.lignes.filter(l => l !== bl); const isAtt = other.length === 1 && other[0].compte === att; const isNat = e.autoNat && !/^Lettrage|^Échéance|^Trésorerie/.test(e.autoNat) && other.every(l => /^(6|2|445)/.test(l.compte)) && !other.some(l => l.aux);
      if (!isAtt && !isNat) continue; const m = bfMatchInv(r); if (!m || m.partial || m.diff) continue; if (isNat && !m.how.includes("n° de facture") && !m.how.includes("nom")) continue;
      const aux = m.items[0].l.aux, cpt = m.items[0].l.compte; const t = tiersBy(aux); const amt = Math.abs(r.montant);
      e.lignes = [bl, { id: uid(), compte: cpt, aux, lib: "", debit: r.montant > 0 ? 0 : amt, credit: r.montant > 0 ? amt : 0 }]; e.libelle = "Règlement " + (t ? t.nom : aux) + " " + m.items.map(x => x.e.piece || "").join(", "); e.autoNat = "Reclassé et lettré a posteriori (" + m.how + ")" + (isNat ? " : la charge est portée par la facture, pas de double comptabilisation" : ""); saveEcr(e);
      const err = lettrer(m.items.map(x => x.l.id).concat(e.lignes[1].id)); if (!err) n++; } } catch (x) { console.warn("bfLate", x); } finally { bfLateBusy = false; }
  if (n) { Store.touch(); toast("🔗 " + n + " paiement(s) bancaire(s) reclassé(s) et lettré(s) avec les factures arrivées."); } return n; }
{ const _a = addEcr; addEcr = function (e) { const x = _a.apply(this, arguments); try { if (!bfLateBusy && e && !e.releveId && (e.lignes || []).some(l => l.aux && /^4[01]/.test(l.compte))) { clearTimeout(bfLateTm); bfLateTm = setTimeout(() => { if (bfLate()) render(); }, 900); } } catch (y) { } return x; }; }
/* --- règles apprises : 2 affectations identiques → règle --- */
(function () { const M = () => bqMemo(); let snap = JSON.stringify(S && S.bqMemo || {}); setInterval(() => { try { if (!S || bfCfg().learn !== "1") return; const cur = JSON.stringify(S.bqMemo || {}); if (cur === snap) return; const old = JSON.parse(snap || "{}"); snap = cur; const L = S.bfLearn ||= {};
  Object.entries(M()).forEach(([k, v]) => { const o = old[k]; if (o && o.compte === v.compte && (o.aux || "") === (v.aux || "")) return; const kk = k + "|" + v.compte + "|" + (v.aux || ""); L[kk] = (L[kk] || 0) + 1; const hist = E.filter(e => e.releveId && bqKey(e.libelle) === k && e.lignes.some(l => l.compte === v.compte && (l.aux || "") === (v.aux || ""))).length;
    if ((L[kk] >= 2 || hist >= 2) && !(S.regles || []).some(g => bqNorm(g.motif) === k)) { (S.regles ||= []).push({ motif: k, compte: v.compte, aux: v.aux || "", taux: v.taux || 0, sens: "", lib: "", auto: true, creee: todayISO() }); Store.touch(); toast("📏 Règle d'imputation créée automatiquement : « " + k + " » → " + v.compte + (v.aux ? " / " + v.aux : "") + " (modifiable dans Règles de comptabilisation)."); } }); } catch (e) { } }, 4000); })();
/* --- Paramètres --- */
Object.assign(CHG, { bfCfgF: el => { const ov = S.bfOv ||= {}; ov[el.dataset.f] = el.dataset.num ? Math.round(parseFloat(String(el.value).replace(",", ".")) * 100) || 0 : el.value; Store.touch(); toast("Réglage enregistré pour ce dossier."); render(); } });
ACT.bfReset = () => { const m = (S.bfOv || {}).meth; S.bfOv = m ? { meth: m } : {}; Store.touch(); toast("Règles pro du type de comptabilité rétablies pour ce dossier."); render(); };
(function () { const _p = VIEWS.params; if (!_p) return; VIEWS.params = function () { const h = _p.apply(this, arguments); if (!S) return h; const c = bfCfg(); const yn = f => `<select class="in sm" data-ch="bfCfgF" data-f="${f}"><option value="1" ${c[f] === "1" ? "selected" : ""}>Oui</option><option value="0" ${c[f] !== "1" ? "selected" : ""}>Non</option></select>`; const m = bfMeth();
  return h + `<section class="card lgo-set"><h3 style="margin:0 0 4px">🏦 Comptabilisation bancaire automatique</h3>
    <label class="lgo-row"><span><b>Méthode comptable du dossier</b><small>Engagement : factures en 411 / 401 puis lettrage des paiements. Trésorerie (recettes-dépenses) : produits et charges à la date du paiement. Actuellement : <b>${m === "engagement" ? "engagement" : "trésorerie"}</b>${c.meth === "auto" && bfAllowed().length > 1 ? " (déduite du régime fiscal)" : ""}. Les règles ci-dessous viennent des règles pro de ce type ; vos modifications ne valent que pour ce dossier${Object.keys(S.bfOv || {}).some(k => k !== "meth") ? ` · <a href="#" data-act="bfReset">rétablir les règles pro</a>` : ""}.</small></span>${(() => { const A = bfAllowed(); return A.length > 1 ? `<select class="in sm" data-ch="bfCfgF" data-f="meth"><option value="auto" ${c.meth === "auto" ? "selected" : ""}>Automatique</option>${A.map(k => `<option value="${k}" ${c.meth === k ? "selected" : ""}>${BF_TYPES[k].lib}</option>`).join("")}</select>` : `<span class="pill n" title="Type de comptabilité inclus dans votre offre">🔒 ${BF_TYPES[A[0]].lib} (offre)</span>`; })()}</label>
    ${m === "engagement" ? `    <label class="lgo-row"><span><b>Lettrage intelligent avec les factures</b><small>N° de facture dans le libellé, paiement de plusieurs factures, règlement partiel, petit écart passé en 658 / 758.</small></span>${yn("let")}</label>
    <label class="lgo-row"><span><b>Écart de règlement toléré</b><small>En euros ; au-delà, l'opération reste à vérifier.</small></span><input class="in sm num" style="width:90px" data-ch="bfCfgF" data-f="tol" data-num="1" value="${(c.tol / 100).toFixed(2).replace(".", ",")}"></label>
    <label class="lgo-row"><span><b>Reclasser a posteriori quand la facture arrive</b><small>Paiement en attente (471) ou passé en charge → reclassé vers le fournisseur / client et lettré : pas de double comptabilisation.</small></span>${yn("late")}</label>` : ""}
    <label class="lgo-row"><span><b>Créer les règles d'imputation automatiquement</b><small>Après 2 affectations identiques d'un même libellé.</small></span>${yn("learn")}</label>
    <label class="lgo-row"><span><b>Seuil d'immobilisation</b><small>Matériel acheté au-delà de ce montant HT : compte 2183 et TVA sur immobilisations (445620).</small></span><input class="in sm num" style="width:90px" data-ch="bfCfgF" data-f="immo" data-num="1" value="${(c.immo / 100).toFixed(2).replace(".", ",")}"></label>
    ${m === "tresorerie" ? `<label class="lgo-row"><span><b>Recettes non identifiées (trésorerie)</b><small>Compte de produit et taux de TVA collectée appliqués à l'encaissement.</small></span><span class="row" style="gap:6px"><input class="in sm mono" style="width:90px" data-ch="bfCfgF" data-f="prod" value="${esc(c.prod)}"><select class="in sm" data-ch="bfCfgF" data-f="tvaRec">${[[2000, "20 %"], [1000, "10 %"], [550, "5,5 %"], [0, "Sans TVA"]].map(([v, l]) => `<option value="${v}" ${+c.tvaRec === v ? "selected" : ""}>${l}</option>`).join("")}</select></span></label>` : ""}
  </section>`; }; })();
