/* ============================================================
   Saisie automatique — ventilation par nature et imputation des acomptes
   1. Une facture à un seul taux dont les lignes relèvent de natures différentes
      (marchandises + frais de port, fournitures + petit matériel…) est ventilée
      sur les bons comptes, ligne par ligne, sans toucher au total.
   2. Une facture de solde qui mentionne un acompte déjà versé solde
      automatiquement le compte 409 (ou 419 en vente) du même tiers.
   Réglages : Paramètres › Saisie : dépôt et pré-comptabilisation (Oui / Non).
   ============================================================ */
function pvOn(k) { try { return sdCfg()[k] !== "0"; } catch (e) { return true; } }
function pvCatOf(d, sens) { const n = sdNorm(d); const R = sens === "V" ? SD_RV.map(([re, c]) => [re, c, {}]) : SD_R; for (const [re, cat, o] of R) { if (o && o.vend) continue; if (re.test(n)) return cat; } return ""; }
function pvSplit(it) {
  if (!it || !pvOn("vent") || it.ventOff || (it.lignes || []).length !== 1) return;
  const l = it.lignes[0]; if (l.manual || l.pmMan || !l.ht || /^4[01]9|^2/.test(l.compte || "")) return;
  const inv = it.inv || {}; let D = (inv.lignes || []).filter(x => x.des && x.ht).map(x => ({ d: x.des, a: x.ht }));
  if (D.length < 2) D = (typeof sdDesigA === "function" ? sdDesigA(it) : []).filter(x => x.a && x.d);
  if (D.length < 2) return; const sum = D.reduce((a, x) => a + x.a, 0); if (Math.abs(sum - l.ht) > Math.max(2, Math.abs(l.ht) * .005)) return;
  const main = l.cat || (it.nc || {}).cat || ""; const G = {}; D.forEach(x => { let c = pvCatOf(x.d, it.sens); const cc = c && sdCat(c); if (!c || !cc || !cc.compte || cc.off) c = main; G[c] = (G[c] || 0) + x.a; });
  const keys = Object.keys(G).filter(k => G[k]); if (keys.length < 2) return; const acc = new Set(keys.map(k => (sdCat(k) || {}).compte || l.compte)); if (acc.size < 2) return;
  keys.sort((a, b) => (b === main) - (a === main) || G[b] - G[a]);
  let restH = l.ht, restT = l.tva || 0; const out = keys.map((k, i) => { const last = i === keys.length - 1; const ht = last ? restH : G[k]; const tva = last ? restT : Math.round(G[k] * (l.taux || 0) / 10000); restH -= ht; restT -= tva; const c = sdCat(k) || {}; return Object.assign({}, l, { compte: k === main ? l.compte : (c.compte || l.compte), cat: k, vcat: k, ht, tva, lib: k === main ? l.lib : (c.lib || l.lib), cq: undefined }); });
  it.lignes = out; it.vent = { at: new Date().toISOString(), n: out.length }; (it.pvNotes ||= []).push("Ventilation par nature : " + out.map(x => (sdCat(x.cat) || {}).lib + " " + eur(x.ht)).join(" · ") + ".");
}
/* la nature générale ne doit pas écraser une ligne ventilée */
(function () { if (typeof sdApply !== "function") return; const _a = sdApply; sdApply = function (it, force) { const keep = (it && it.lignes || []).map(l => l.vcat); const r = _a.apply(this, arguments);
  try { if (it && it.lignes) { it.lignes.forEach((l, i) => { const k = l.vcat || keep[i]; if (k && !l.manual && k !== (it.nc || {}).cat) { const c = sdCat(k); if (c && c.compte) { l.compte = c.compte; l.cat = k; l.vcat = k; } } }); pvSplit(it); } } catch (e) { console.warn("ventilation", e); } return r; }; })();

/* acompte déjà versé / reçu : lu sur la pièce */
function pvAcompte(it) { const t = String(it.text || ""); const m = t.match(/acomptes?\s*(?:d[ée]j[àa]\s*)?(?:vers[ée]s?|r[ée]gl[ée]s?|pay[ée]s?|factur[ée]s?|re[çc]us?|d[ée]duits?)[^\n\d-]*-?\s*(\d{1,3}(?:[  .]\d{3})*,\d{2}|\d+[.,]\d{2})/i); if (!m) return 0; const v = parseAmt(m[1]); const T = inboxTotals(it); return v > 0 && v < Math.abs(T.ttc) ? v : 0; }
/* solde du compte d'acompte du tiers (409 en achat, 419 en vente) : HT et TVA déjà passés */
function pvAcSolde(it) { const v = it.sens === "V"; const pre = v ? "419" : "409"; let ht = 0, tva = 0, acc = v ? "419100" : "409100";
  E.forEach(e => { if (e.del || !e.lignes.some(l => l.aux === it.tiers)) return; const a = e.lignes.filter(l => l.compte.startsWith(pre)); if (!a.length) return; acc = a[0].compte; const s = a.reduce((x, l) => x + (v ? l.credit - l.debit : l.debit - l.credit), 0); ht += s;
    const isAc = a.some(l => (v ? l.credit : l.debit) > 0); if (isAc) tva += e.lignes.filter(l => /^4456|^4457/.test(l.compte)).reduce((x, l) => x + (v ? l.credit - l.debit : l.debit - l.credit), 0); });
  return { ht, tva: Math.max(0, tva), acc }; }
(function () { if (typeof inboxEcriture !== "function") return; const _ie = inboxEcriture; inboxEcriture = function (it) { const e = _ie.apply(this, arguments);
  try { if (!it || !pvOn("acpt") || !it.tiers || (it.inv || {}).type === "AV" || (it.lignes || []).every(l => /^4[01]9/.test(l.compte || ""))) return e; const X = pvAcompte(it); if (!X) return e; const so = pvAcSolde(it); if (so.ht <= 0) { if (!/imputé/.test(it.acNote || "")) it.acNote = "Acompte de " + eur(X) + " mentionné : aucun acompte trouvé en " + (it.sens === "V" ? "419" : "409") + " pour ce tiers."; return e; }
    const t = tiersBy(it.tiers); const v = it.sens === "V"; const coll = t ? t.collectif : (v ? "411000" : "401000"); const ht = Math.min(so.ht, X); const tv = Math.max(0, Math.min(so.tva, X - ht)); const ttc = ht + tv; const lib = "Imputation acompte " + (it.piece || "");
    const L = v ? [["419100" === so.acc ? so.acc : so.acc, "", lib, ht, 0], tv ? ["445710", "", lib, tv, 0] : null, [coll, it.tiers, lib, 0, ttc]] : [[coll, it.tiers, lib, ttc, 0], [so.acc, "", lib, 0, ht], tv ? ["445660", "", lib, 0, tv] : null];
    const add = mkEcr({ journal: e.journal, date: e.date, piece: e.piece, libelle: lib, lignes: L.filter(Boolean) }); e.lignes.push(...add.lignes); it.acNote = "Acompte de " + eur(ttc) + " imputé : compte " + so.acc + " soldé" + (tv ? " (TVA déjà déduite " + eur(tv) + " reprise)" : "") + "."; } catch (x) { console.warn("acompte", x); } return e; }; })();
