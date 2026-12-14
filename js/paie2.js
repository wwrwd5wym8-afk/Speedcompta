/* ============================================================
   PAIE PRO — moteur de calcul conforme 2026 et cycle complet
   Remplace le calcul du module Paie (paie.js) et ajoute :
   - paramètres légaux datés (SMIC 12,02 € / 12,31 € au 01/06 / 12,51 € au 01/12/2026, PMSS 4 005 €,
     SMIC de la RGDU gelé à 12,02 € pour 2026, grilles de taux neutre avant / après le 01/05/2026) ;
   - absences datées (congés payés, maladie, accident du travail, maternité / paternité, sans solde,
     absence injustifiée) valorisées en heures réelles du mois, jours fériés, maintien de salaire légal
     (carence 7 j, 90 % puis 66,66 %, durées selon l'ancienneté), IJSS en subrogation ;
   - entrées / sorties en cours de mois, temps partiel, heures supplémentaires et complémentaires ;
   - plafond proratisé (jours calendaires d'emploi / jours du mois, temps partiel) et régularisation
     progressive annuelle des tranches ; réduction générale dégressive unique (RGDU) annualisée avec
     régularisation progressive et part Agirc-Arrco ;
   - toutes les cotisations 2026 (régime général), CSG/CRDS, forfait social, versement mobilité, CPF-CDD,
     apprentis, stagiaires, Alsace-Moselle ; réduction salariale et déduction patronale des heures sup. ;
   - net imposable (exonération HS dans la limite de 7 500 €), prélèvement à la source (taux personnalisé
     ou neutre), montant net social, coût employeur ;
   - congés payés (acquisition 2,5 j / mois, 2 j en maladie, compteurs N-1 / N, contrôle du 1/10e) ;
   - sorties : indemnité compensatrice de CP (maintien ou 1/10e), précarité, indemnité légale de
     licenciement / rupture conventionnelle (régime social et fiscal, contribution patronale 40 %),
     certificat de travail, reçu pour solde de tout compte ;
   - bulletin clarifié, échéancier des déclarations et paiements, fichier DSN (NEODeS) de préparation.
   ============================================================ */
const P2_LEG = [
  { d: "2026-01-01", smic: 12.02, smicRg: 12.02, pmss: 4005, phss: 30, tmin: 0.02, tdelta: 0.3781, tdelta50: 0.3821, rgP: 1.75, hsDed20: 1.5, hsDed250: 0.5, hsRed: 11.31, hsPlafIR: 7500, rcRate: 40, mg: 4.25, abCC: 748 },
  { d: "2026-06-01", smic: 12.31, abCC: 766 },
  { d: "2026-12-01", smic: 12.51, abCC: 778 }
];
/* taux 2026 (régime général, cas général) */
const P2_TX = { mal: 13, malAM: 1.3, vpS: 6.9, vpP: 8.55, vdS: 0.4, vdP: 2.11, af: 5.25, csa: 0.3, fnal: 0.1, fnal50: 0.5, ds: 0.016, cho: 4, ags: 0.25, t1S: 3.15, t1P: 4.72, ceg1S: 0.86, ceg1P: 1.29, t2S: 8.64, t2P: 12.95, ceg2S: 1.08, ceg2P: 1.62, cetS: 0.14, cetP: 0.21, apecS: 0.024, apecP: 0.036, prevC: 1.5, csgD: 6.8, csgN: 2.4, crds: 0.5, csgAb: 98.25, fp11: 1, fp: 0.55, ta: 0.68, cpfCdd: 1, fs: 8, ijCsg: 6.2, ijCsgD: 3.8, ijCrds: 0.5 };
/* grilles de taux neutre (métropole) : bornes mensuelles en euros (borne haute exclue) */
const P2_NEUTRE = {
  "2025-01": [[1620, 0], [1683, 0.5], [1791, 1.3], [1911, 2.1], [2042, 2.9], [2151, 3.5], [2294, 4.1], [2714, 5.3], [3107, 7.5], [3539, 9.9], [3983, 11.9], [4648, 13.8], [5574, 15.8], [6974, 17.9], [8711, 20], [12091, 24], [16376, 28], [25706, 33], [55062, 38], [Infinity, 43]],
  "2026-05": [[1635, 0], [1698, 0.5], [1807, 1.3], [1928, 2.1], [2060, 2.9], [2170, 3.5], [2315, 4.1], [2738, 5.3], [3135, 7.5], [3571, 9.9], [4019, 11.9], [4690, 13.8], [5624, 15.8], [7037, 17.9], [8789, 20], [12200, 24], [16523, 28], [25937, 33], [55558, 38], [Infinity, 43]]
};
function p2Leg(p) { const d = p + "-01"; const o = {}; P2_LEG.filter(x => x.d <= d).forEach(x => Object.assign(o, x)); if (!o.smic) Object.assign(o, P2_LEG[0]); try { const N = (typeof CONFIG === "object" && CONFIG.paieLeg) || []; N.filter(x => x.d <= d).forEach(x => Object.assign(o, x)); } catch (e) { } return o; }
function p2Neutre(netImpC, p) { const k = Object.keys(P2_NEUTRE).filter(x => x <= p).sort().pop() || "2025-01"; const v = netImpC / 100; for (const [b, t] of P2_NEUTRE[k]) if (v < b) return t; return 43; }
/* ---------- calendrier ---------- */
const p2D = s => new Date(s + "T12:00:00Z"); const p2S = d => d.toISOString().slice(0, 10); const p2Add = (s, n) => p2S(new Date(p2D(s).getTime() + n * 864e5));
const p2Days = (a, b) => Math.round((p2D(b) - p2D(a)) / 864e5) + 1;
function p2Paques(y) { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1; return y + "-" + String(mo).padStart(2, "0") + "-" + String(da).padStart(2, "0"); }
const P2_FER = {}; function p2Feries(y, am) { const key = y + (am ? "am" : ""); if (P2_FER[key]) return P2_FER[key]; const e = p2Paques(y); const S2 = new Set(["01-01", "05-01", "05-08", "07-14", "08-15", "11-01", "11-11", "12-25"].map(x => y + "-" + x)); [1, 39, 50].forEach(n => S2.add(p2Add(e, n))); if (am) { S2.add(p2Add(e, -2)); S2.add(y + "-12-26"); } return (P2_FER[key] = S2); }
let P2_AM = false; /* Alsace-Moselle : Vendredi saint et 26 décembre fériés (positionné par p2Core) */
const p2Ferie = s => p2Feries(+s.slice(0, 4), P2_AM).has(s);
/* durée légale mensuelle exacte : 35 h × 52 / 12 = 151,666… h (le SMIC mensuel officiel 1 823,03 € = 12,02 € × 151,666…) */
const p2Hn = h => Math.abs(h - 151.67) < 0.005 ? 35 * 52 / 12 : h;
const p2SmicM = p => p2R(p2Leg(p).smic * 100 * 35 * 52 / 12);
/* SMIC annuel de l'année civile (somme des SMIC mensuels en vigueur, arrondie à l'euro) : plafond d'exonération d'impôt des apprentis et stagiaires */
const p2SmicAn = y => { let t = 0; for (let m = 1; m <= 12; m++) t += p2SmicM(y + "-" + String(m).padStart(2, "0")); return Math.round(t / 100) * 100; };
/* jours ouvrés (lun.–ven., ou lun.–sam. si 6 j) ; fer : exclure les jours fériés */
function p2Ouvres(a, b, jSem, fer) { let n = 0; for (let s = a; s <= b; s = p2Add(s, 1)) { const w = p2D(s).getUTCDay(); const ok = jSem >= 6 ? w !== 0 : w !== 0 && w !== 6; if (ok && !(fer && p2Ferie(s))) n++; } return n; }
const p2Ouvrables = (a, b) => { let n = 0; for (let s = a; s <= b; s = p2Add(s, 1)) { if (p2D(s).getUTCDay() !== 0 && !p2Ferie(s)) n++; } return n; };
const p2Last = p => p2S(new Date(Date.UTC(+p.slice(0, 4), +p.slice(5, 7), 0)));
function p2Anc(s, at) { if (!s.entree) return 0; const a = p2D(s.entree), b = p2D(at); return (b - a) / (365.25 * 864e5); }
const p2R = x => Math.round(x); const p2Pct = (b, t) => p2R(b * t / 100);
/* ---------- calcul d'un mois (avec cumuls de l'année) ---------- */
function p2Core(s, p, cum) { const L = p2Leg(p); const P = paieSt(); const E0 = P.ets; const v = pVars(p, s.id); const T = P2_TX;
  const alsace = s.alsace === "1" || E0.alsace === "1"; P2_AM = alsace; const d1 = p + "-01", dN = p2Last(p), nbJ = p2Days(d1, dN); const from = s.entree && s.entree > d1 ? s.entree : d1, to = s.sortie && s.sortie < dN ? s.sortie : dN;
  const eff = pF(E0.effectif) || P.sal.filter(x => !x.sortie || x.sortie >= d1).length || 1; const jSem = +(s.jSem || 5); const partiel = s.temps === "partiel";
  const H = pF(s.heures) || 151.67; const hebdo = pF(s.hebdo) || Math.round(H * 12 / 52 * 100) / 100; const hd = hebdo / jSem;
  const base = s.mode === "horaire" ? p2R(pF(s.tauxH) * 100 * H) : pN(s.salBase); const th = H ? base / H : 0;
  const stage = /^Stage/i.test(s.contrat || ""), appr = /Apprent/i.test(s.contrat || ""), cdd = /^CDD/i.test(s.contrat || ""), cadre = s.statut === "cadre";
  const G = [], R = [], NS = [], info = []; const g = (lib, b, tx, mt, k) => { if (mt) G.push({ lib, base: b, tx, mt, k: k || "" }); };
  if (from > to) return { s, p, vide: true, G, R, NS, brut: 0, net: 0, netAv: 0, netImp: 0, pas: 0, cotS: 0, cotP: 0, cout: 0, cum };
  const hrsMois = p2Ouvres(d1, dN, jSem, false) * hd; const val = h => p2R(base * h / hrsMois);
  g("Salaire de base", Math.round(H * 100) / 100, Math.round(th) / 100, base, "base");
  let unpaidCal = 0, paidRatioDed = 0, cpJ = 0, malJ = 0, absWorkLost = 0, ijNet = 0, ijImp = 0, maintien = 0;
  /* entrée / sortie en cours de mois */
  if (from > d1 || to < dN) { const hOut = (from > d1 ? p2Ouvres(d1, p2Add(from, -1), jSem, false) : 0) + (to < dN ? p2Ouvres(p2Add(to, 1), dN, jSem, false) : 0); const m = val(hOut * hd); g((from > d1 ? "Entrée le " + frDate(from) : "") + (from > d1 && to < dN ? " · " : "") + (to < dN ? "Sortie le " + frDate(to) : "") + " (heures réelles du mois)", Math.round(hOut * hd * 100) / 100, Math.round(base / hrsMois) / 100, -m, "es"); paidRatioDed += m; absWorkLost += hOut * hd; }
  /* absences datées */
  const ABS = (Array.isArray(v.abs) ? v.abs : []).slice(); if (pF(v.absH)) ABS.push({ type: "ss", h: pF(v.absH), lib: v.absLib || "Absence non rémunérée" });
  const AL = { cp: "Congés payés", mal: "Maladie", at: "Accident du travail / maladie prof.", mat: "Maternité / paternité / naissance", ss: "Absence non rémunérée (sans solde)", inj: "Absence injustifiée", rtt: "Repos (RTT, récupération)" };
  ABS.forEach(a => { const du = a.du ? (a.du < from ? from : a.du) : from, au = a.au ? (a.au > to ? to : a.au) : du; if (a.du && du > au) return; const h = a.h != null && a.h !== "" ? pF(a.h) : p2Ouvres(du, au, jSem, true) * hd; const cal = a.du ? p2Days(du, au) : 0; const m = val(h); const per = a.du ? " du " + frDate(du) + " au " + frDate(au) : ""; const lib = (a.lib || AL[a.type] || "Absence") + per;
    if (a.type === "cp") { const sat = p2Add(au, 1); const j = a.du ? p2Ouvrables(du, au) + (p2D(au).getUTCDay() === 5 && String(s.jSem || "5") !== "6" && !p2Ferie(sat) && a.au === au ? 1 : 0) : pF(a.j); cpJ += j; g("Absence " + lib + " (" + String(j).replace(".", ",") + " j ouvrables)", Math.round(h * 100) / 100, Math.round(base / hrsMois) / 100, -m, "cpa"); g("Indemnité de congés payés (maintien de salaire)", String(j).replace(".", ",") + " j", "", m, "cpi"); return; }
    if (a.type === "rtt") return; /* repos rémunéré : aucune incidence */
    g("Absence " + lib, Math.round(h * 100) / 100, Math.round(base / hrsMois) / 100, -m, "abs"); paidRatioDed += m; if (a.type !== "at" && a.type !== "mat") absWorkLost += h; /* AT/MP et maternité : temps de travail effectif pour les congés (L. 3141-5) */
    if ((a.type === "mal" || a.type === "at") && a.du) { if (a.type === "mal") malJ += cal; const anc = p2Anc(s, a.deb0 || a.du); const deb0 = a.deb0 || a.du; let paidDays = 0;
      if (s.maintien !== "non" && anc >= 1) { const ext = Math.min(60, 10 * Math.floor(Math.max(0, anc - 1) / 5)); const N1 = 30 + ext, N2 = 30 + ext; const carence = a.type === "at" ? 0 : 7; const dj = cal ? m / cal : 0; let gar = 0;
        for (let x = du; x <= au; x = p2Add(x, 1)) { const k = p2Days(deb0, x) - carence; if (k <= 0) continue; if (k <= N1) { gar += dj * 0.9; paidDays++; } else if (k <= N1 + N2) { gar += dj * 2 / 3; paidDays++; } }
        const ijb = pN(a.ij); const c = Math.max(0, p2R(gar - ijb)); if (!c) paidDays = 0; if (c) { g("Maintien de salaire (garantie légale 90 % / 66,66 %, IJSS déduites)", "", "", c, "mai"); maintien += c; paidRatioDed -= c; } }
      unpaidCal += Math.max(0, cal - paidDays);
    } else if (a.du) unpaidCal += cal;
    if (a.ij && a.subro) { const ijb = pN(a.ij); const n = p2R(ijb * (100 - T.ijCsg - T.ijCrds) / 100); ijNet += n; ijImp += p2R(ijb * (100 - T.ijCsgD) / 100 * (a.type === "at" ? 0.5 : 1)); /* IJ AT/MP imposables à 50 % */ NS.push({ lib: "Indemnités journalières de sécurité sociale nettes (subrogation)" + per, mt: n, k: "ij" }); } });
  /* heures supplémentaires et complémentaires */
  const hs25 = pF(v.hs25), hs50 = pF(v.hs50), hc10 = pF(v.hc10), hc25 = pF(v.hc25); const mHs25 = p2R(hs25 * th * 1.25), mHs50 = p2R(hs50 * th * 1.5), mHc10 = p2R(hc10 * th * 1.1), mHc25 = p2R(hc25 * th * 1.25);
  g("Heures supplémentaires majorées à 25 %", hs25, Math.round(th * 1.25) / 100, mHs25, "hs"); g("Heures supplémentaires majorées à 50 %", hs50, Math.round(th * 1.5) / 100, mHs50, "hs"); g("Heures complémentaires majorées à 10 %", hc10, Math.round(th * 1.1) / 100, mHc10, "hs"); g("Heures complémentaires majorées à 25 %", hc25, Math.round(th * 1.25) / 100, mHc25, "hs");
  const hsAmt = mHs25 + mHs50 + mHc10 + mHc25, hsH = hs25 + hs50, hcH = hc10 + hc25;
  /* primes, indemnités, avantages */
  const PR = (Array.isArray(v.primes) ? v.primes : []).concat(pN(v.prime) ? [{ lib: v.primeLib || "Prime", mt: v.prime }] : []); PR.forEach(x => g(x.lib || "Prime", "", "", pN(x.mt), "prime"));
  const avn = pN(v.avn); g("Avantage en nature " + (v.avnLib || ""), "", "", avn, "avn");
  /* sortie : indemnités de rupture (calculées dans l'onglet Sorties) */
  const SO = v.sortie || null; let indExo = 0, indSoumis = 0, indFisc = 0, rcContrib = 0, indCsg = 0, ind = null;
  if (SO) { if (pN(SO.icp)) g("Indemnité compensatrice de congés payés (" + String(SO.icpJ || "").replace(".", ",") + " j)", "", "", pN(SO.icp), "icp"); if (pN(SO.prec)) g("Indemnité de fin de contrat (précarité 10 %)", "", "", pN(SO.prec), "prec"); if (pN(SO.preavis)) g("Indemnité compensatrice de préavis", "", "", pN(SO.preavis), "prev");
    const ir = pN(SO.ind); if (ir) {
      /* régime des indemnités de rupture (CGI art. 80 duodecies, CSS L. 242-1 et L. 136-1-1, BOSS « Indemnités de rupture ») :
         - impôt : exonération = max(montant légal ou conventionnel ; min(6 PASS [5 PASS mise à la retraite] ; max(2 × rémunération brute N-1 ; 50 % de l'indemnité)))
         - cotisations : exclusion dans la limite de la part non imposable et de 2 PASS (aucune exclusion au-delà de 10 PASS)
         - CSG/CRDS : exclusion dans la limite du montant légal ou conventionnel et de la part exclue des cotisations ; pas d'abattement de 1,75 % */
      const leg = Math.max(0, pN(SO.indLeg)); const PASS = 12 * L.pmss * 100; const y0 = +p.slice(0, 4) - 1;
      let remN1 = pN(SO.remN1); if (!remN1 && s.entree && s.entree < y0 + 1 + "-01-01") { try { const Bp = p2Calc(s, y0 + "-12"); remN1 = (Bp && Bp.cum && Bp.cum.brutReel) || 0; } catch (e) { remN1 = 0; } }
      const irExo = Math.min(ir, Math.max(leg, Math.min(SO.motif === "retraite" ? 5 * PASS : 6 * PASS, Math.max(2 * remN1, p2R(ir / 2)))));
      const socExo = ir > 10 * PASS ? 0 : Math.min(irExo, 2 * PASS); const csgExo = ir > 10 * PASS ? 0 : Math.min(leg, socExo);
      indExo = socExo; indSoumis = ir - socExo; indCsg = socExo - csgExo; indFisc = (ir - irExo) - indSoumis; ind = { ir, leg, remN1, irExo, socExo, csgExo };
      if (indSoumis) g((SO.motif === "rc" ? "Indemnité de rupture conventionnelle" : "Indemnité de licenciement") + " (fraction soumise)", "", "", indSoumis, "indS"); if (SO.motif === "rc" || SO.motif === "retraite") rcContrib = p2Pct(indExo, L.rcRate); } }
  let brut = G.reduce((a, x) => a + x.mt, 0); if (brut < 0) brut = 0;
  /* stagiaire : franchise 15 % du plafond horaire */
  let assiette = brut; if (stage) { const hp = Math.max(0, p2Ouvres(from, to, jSem, true) * hd); const fr = p2R(L.phss * 100 * 0.15 * hp); assiette = Math.max(0, brut - fr); info.push("Gratification exonérée dans la limite de " + eur(fr) + " (15 % du plafond horaire × " + Math.round(hp) + " h)."); }
  /* plafond proratisé et régularisation progressive */
  let pm = L.pmss * 100; if (partiel && E0.prorPartiel !== "non") pm = p2R(pm * Math.min(1, H / 151.67)); const empCal = Math.max(0, p2Days(from, to) - unpaidCal); const pmM = p2R(pm * empCal / nbJ);
  cum = Object.assign({ brut: 0, plaf: 0, T1: 0, T2: 0, T4: 0, rgB: 0, rgS: 0, rg: 0, hsExo: 0, netImp: 0, pas: 0, cotS: 0, cotP: 0, net: 0, hs: 0, apprExo: 0, mois: 0 }, cum || {});
  const cB = cum.brut + assiette, cP = cum.plaf + pmM; const T1c = Math.min(cB, cP), T2c = Math.max(0, Math.min(cB, 8 * cP) - cP), T4c = Math.min(cB, 4 * cP);
  const T1 = T1c - cum.T1, T2 = T2c - cum.T2, T4 = T4c - cum.T4; const TB = assiette;
  /* apprenti : exonération salariale sur la part ≤ 50 % du SMIC */
  const smicM = p2R(L.smic * 100 * p2Hn(H)); const apprOld = appr && (s.dateContrat || s.entree || "") < "2025-03-01"; /* contrats conclus avant le 01/03/2025 : 79 % du SMIC, pas de CSG/CRDS */
  let exoS = 0; if (appr) exoS = Math.min(assiette, p2R(smicM * (apprOld ? 0.79 : 0.5) * (empCal / nbJ)));
  const bS = b => Math.max(0, b - exoS); /* assiette salariale apprenti */
  const c = (grp, org, lib, b, tS, tP, k, o) => { const mS = tS ? p2Pct(o && o.sb != null ? o.sb : b, tS) : 0, mP = tP ? p2Pct(b, tP) : 0; if (mS || mP) R.push({ grp, org, lib, base: b, tS: tS || "", mS, tP: tP || "", mP, k: k || "", ob: !(o && o.fac) }); };
  const at = pF(E0.at) || 0;
  const prevPat = (cadre ? p2Pct(Math.max(0, T1), T.prevC) : 0) + p2Pct(Math.max(0, T1), pF(s.prevP)); const prevSal = p2Pct(Math.max(0, T1), pF(s.prevS)); const mutPat = pN(s.mutPat), mutSal = pN(s.mutSal);
  /* SANTÉ */
  c("Santé", "urssaf", "Sécurité sociale - Maladie, maternité, invalidité, décès", TB, alsace ? T.malAM : 0, T.mal, "mal", { sb: bS(TB) });
  if (prevPat || prevSal) R.push({ grp: "Santé", org: "prev", lib: "Complémentaire incapacité, invalidité, décès (prévoyance)" + (cadre ? " - cadre 1,50 % T1" : ""), base: Math.max(0, T1), tS: pF(s.prevS) || "", mS: prevSal, tP: (cadre ? T.prevC : 0) + pF(s.prevP) || "", mP: prevPat, k: "prev", ob: true });
  if (mutSal || mutPat) R.push({ grp: "Santé", org: "prev", lib: "Complémentaire santé (frais de santé)", base: "", tS: "", mS: mutSal, tP: "", mP: mutPat, k: "mut", ob: true });
  /* ACCIDENTS DU TRAVAIL */
  c("Accidents du travail - maladies professionnelles", "urssaf", "Accidents du travail et maladies professionnelles", TB, 0, at, "at");
  /* RETRAITE */
  c("Retraite", "urssaf", "Sécurité sociale plafonnée", T1, T.vpS, T.vpP, "vp", { sb: bS(T1) }); c("Retraite", "urssaf", "Sécurité sociale déplafonnée", TB, T.vdS, T.vdP, "vd", { sb: bS(TB) });
  c("Retraite", "retraite", "Complémentaire Tranche 1 (Agirc-Arrco)", T1, T.t1S, T.t1P, "t1", { sb: bS(T1) }); c("Retraite", "retraite", "Contribution d'équilibre général T1 (CEG)", T1, T.ceg1S, T.ceg1P, "ceg1", { sb: bS(T1) });
  if (T2) { c("Retraite", "retraite", "Complémentaire Tranche 2 (Agirc-Arrco)", T2, T.t2S, T.t2P, "t2"); c("Retraite", "retraite", "Contribution d'équilibre général T2 (CEG)", T2, T.ceg2S, T.ceg2P, "ceg2"); }
  if (cB > cP && (T1 + T2) > 0) c("Retraite", "retraite", "Contribution d'équilibre technique (CET)", T1 + T2, T.cetS, T.cetP, "cet");
  /* FAMILLE */ c("Famille", "urssaf", "Allocations familiales", TB, 0, T.af, "af");
  /* ASSURANCE CHÔMAGE */ if (!stage) { c("Assurance chômage", "urssaf", "Assurance chômage", T4, 0, T.cho, "cho"); c("Assurance chômage", "urssaf", "AGS (garantie des salaires)", T4, 0, T.ags, "ags"); }
  if (cadre) c("Assurance chômage", "retraite", "APEC (cadres)", T4, T.apecS, T.apecP, "apec"); /* APEC : pas d'exonération apprenti */
  /* AUTRES CONTRIBUTIONS DUES PAR L'EMPLOYEUR */
  const A = "Autres contributions dues par l'employeur"; c(A, "urssaf", "Contribution solidarité autonomie", TB, 0, T.csa, "csa"); if (eff >= 50) c(A, "urssaf", "FNAL (50 salariés et plus)", TB, 0, T.fnal50, "fnal"); else c(A, "urssaf", "FNAL", T1, 0, T.fnal, "fnal");
  c(A, "urssaf", "Contribution au dialogue social", TB, 0, T.ds, "ds"); if (eff >= 11 && pF(E0.vm)) c(A, "urssaf", "Versement mobilité", TB, 0, pF(E0.vm), "vm");
  c(A, "urssaf", "Contribution à la formation professionnelle", TB, 0, eff >= 11 ? T.fp11 : T.fp, "fp"); if (E0.taExo !== "1") c(A, "urssaf", "Taxe d'apprentissage (part principale 0,59 % + solde 0,09 %)", TB, 0, T.ta, "ta"); if (cdd) c(A, "urssaf", "Contribution CPF des titulaires de CDD", TB, 0, T.cpfCdd, "cpf");
  if (eff >= 11 && (prevPat + mutPat)) c(A, "urssaf", "Forfait social sur la prévoyance et la complémentaire santé", prevPat + mutPat, 0, T.fs, "fs");
  if (rcContrib) R.push({ grp: A, org: "urssaf", lib: "Contribution patronale sur l'indemnité de rupture (" + L.rcRate + " %)", base: indExo, tS: "", mS: 0, tP: L.rcRate, mP: rcContrib, k: "rc", ob: true });
  /* CSG / CRDS */
  const hsCsgBase = p2Pct(hsAmt, T.csgAb); let csgAss = apprOld ? 0 : Math.max(0, assiette - exoS - indSoumis); const abat = Math.min(csgAss, 4 * pmM); let bCsg = p2Pct(abat, T.csgAb) + (csgAss - abat) + prevPat + mutPat;
  const bD = Math.max(0, bCsg - hsCsgBase); const mD = p2Pct(bD, T.csgD), mN = p2Pct(bCsg, T.csgN) + p2Pct(hsCsgBase, T.csgD), mC = p2Pct(bCsg, T.crds);
  if (mD) R.push({ grp: "CSG / CRDS", org: "urssaf", lib: "CSG déductible de l'impôt sur le revenu", base: bD, tS: T.csgD, mS: mD, tP: "", mP: 0, k: "csgd", ob: true });
  R.push({ grp: "CSG / CRDS", org: "urssaf", lib: "CSG/CRDS non déductible de l'impôt sur le revenu" + (hsCsgBase ? " (dont CSG sur heures sup.)" : ""), base: bCsg, tS: Math.round((T.csgN + T.crds) * 100) / 100, mS: mN + mC, tP: "", mP: 0, k: "csgn", ob: true });
  /* CSG/CRDS sur l'indemnité de rupture : sans abattement ; déductible seulement pour la part imposable */
  const indB = indSoumis + indCsg; let indCsgD = 0, indCsgN = 0; if (indB) { const tx = Math.max(0, Math.min(indB, ind ? ind.ir - ind.irExo : indB)); indCsgD = p2Pct(tx, T.csgD); indCsgN = p2Pct(indB - tx, T.csgD) + p2Pct(indB, T.csgN) + p2Pct(indB, T.crds);
    R.push({ grp: "CSG / CRDS", org: "urssaf", lib: "CSG/CRDS sur l'indemnité de rupture (part excédant le montant légal ou conventionnel)", base: indB, tS: Math.round((T.csgD + T.csgN + T.crds) * 100) / 100, mS: indCsgD + indCsgN, tP: "", mP: 0, k: "csgind", ob: true }); }
  /* EXONÉRATIONS ET ALLÈGEMENTS */
  const X = "Exonérations, écrêtements et allègements de cotisations"; let hsRed = 0;
  /* réduction salariale HS (CSS L. 241-17, D. 241-21) : taux = cotisations salariales d'assurance vieillesse et de retraite complémentaire / rémunération, dans la limite de 11,31 % */
  const vieilS = R.filter(r => ["vp", "vd", "t1", "ceg1", "t2", "ceg2", "cet"].includes(r.k)).reduce((a, r) => a + (r.mS || 0), 0); const txV = TB ? Math.floor(vieilS / TB * 1e6) / 1e4 : 0; const txHs = Math.min(L.hsRed, txV);
  if (hsAmt && txHs > 0) { hsRed = p2Pct(hsAmt, txHs); R.push({ grp: X, org: "urssaf", lib: "Réduction de cotisations salariales sur heures supplémentaires et complémentaires", base: hsAmt, tS: -txHs, mS: -hsRed, tP: "", mP: 0, k: "hsred", ob: true }); }
  if (hsH) { /* déduction forfaitaire patronale : toutes entreprises depuis le 01/01/2026 (LFSS 2026) */ const u = eff < 20 ? L.hsDed20 : L.hsDed250; const d = p2R(hsH * u * 100); R.push({ grp: X, org: "urssaf", lib: "Déduction forfaitaire patronale heures supplémentaires (" + String(u).replace(".", ",") + " € / h)", base: hsH, tS: "", mS: 0, tP: "", mP: -d, k: "hsded", ob: true }); }
  /* RGDU annualisée */
  let rgMonth = 0, C = 0; const cRgB = cum.rgB + (stage ? 0 : TB); let cRgS = cum.rgS;
  if (!stage && s.rgdu !== "non") { const salFull = base; const paidSal = Math.max(0, base - paidRatioDed); const ratio = salFull ? Math.min(1, paidSal / salFull) : 0; cRgS += p2R(L.smicRg * 100 * (p2Hn(H) * ratio + hsH + hcH));
    const Tmax = L.tmin + (eff >= 50 ? L.tdelta50 : L.tdelta); if (cRgB > 0 && cRgB < 3 * cRgS) { const x = 0.5 * (3 * cRgS / cRgB - 1); C = Math.min(Tmax, Math.round((L.tmin + (eff >= 50 ? L.tdelta50 : L.tdelta) * Math.pow(Math.max(0, x), L.rgP)) * 10000) / 10000); }
    const rgCum = p2R(C * cRgB); rgMonth = rgCum - cum.rg; cum.rgNew = rgCum;
    if (rgMonth) { const irc = p2R(rgMonth * 0.0601 / Tmax); const urs = rgMonth - irc; R.push({ grp: X, org: "urssaf", lib: "Réduction générale dégressive des cotisations patronales (Urssaf)", base: TB, tS: "", mS: 0, tP: -Math.round(C * 10000) / 100, mP: -urs, k: "rgdu", ob: true }); R.push({ grp: X, org: "retraite", lib: "Réduction générale dégressive (retraite complémentaire)", base: TB, tS: "", mS: 0, tP: "", mP: -irc, k: "rgdu2", ob: true }); } }
  /* totaux */
  const cotS = R.reduce((a, r) => a + (r.mS || 0), 0), cotP = R.reduce((a, r) => a + (r.mP || 0), 0); const allg = -R.filter(r => r.mP < 0).reduce((a, r) => a + r.mP, 0);
  const csgND = mN + mC + indCsgN; const tr = pF(v.trNb), trVal = pF(E0.trVal || 10), trPct = pF(E0.trPat || 60); const trSal = p2R(tr * trVal * 100 * (100 - trPct) / 100), trPat = p2R(tr * trVal * 100 * trPct / 100);
  const transp = pN(v.transport !== undefined && v.transport !== "" ? v.transport : s.transport); const FR = (Array.isArray(v.frais) ? v.frais : []); FR.forEach(x => NS.push({ lib: x.lib || "Remboursement de frais professionnels", mt: pN(x.mt), k: "frais" })); const frais = FR.reduce((a, x) => a + pN(x.mt), 0);
  if (transp) NS.push({ lib: "Remboursement des frais de transport (50 % de l'abonnement)", mt: transp, k: "transp" }); if (indExo) NS.push({ lib: (SO.motif === "rc" ? "Indemnité de rupture conventionnelle" : SO.motif === "retraite" ? "Indemnité de mise à la retraite" : "Indemnité de licenciement") + " (fraction exonérée)", mt: indExo, k: "ind" });
  const netAv = brut - cotS - avn - trSal + transp + frais + ijNet + indExo;
  /* net imposable */
  let hsExo = 0; if (hsAmt) { const hsCot = Math.max(0, p2Pct(hsAmt, txV + (alsace ? T.malAM : 0)) - hsRed); hsExo = Math.max(0, Math.min(hsAmt - hsCot, L.hsPlafIR * 100 - cum.hsExo)); }
  let netImp = brut - (cotS - csgND) + mutPat - hsExo + ijImp + indFisc; let apprExo = 0; if (appr || stage) { /* apprentis et stagiaires : exonération d'impôt dans la limite du SMIC annuel (CGI art. 81 bis et 81-36°) */ apprExo = Math.max(0, Math.min(netImp, p2SmicAn(p.slice(0, 4)) - cum.apprExo)); netImp -= apprExo; } netImp = Math.max(0, netImp);
  const neutre = s.pasType === "neutre" || s.pas === "" || s.pas == null;
  /* contrats courts (CDD ou mission de 2 mois au plus) au taux neutre : abattement d'un demi-SMIC net imposable sur l'assiette, pendant les 2 premiers mois (CGI art. 204 H, BOI-BAREME-000037) */
  let basePas = netImp, abCC = 0; const fin = s.finPrevue || s.sortie || ""; if (neutre && (v.pas === undefined || v.pas === "") && cdd && s.entree && fin && fin <= p2Add(p2S(new Date(Date.UTC(+s.entree.slice(0, 4), +s.entree.slice(5, 7) + 1, +s.entree.slice(8, 10)))), -1) && p <= p2S(new Date(Date.UTC(+s.entree.slice(0, 4), +s.entree.slice(5, 7) + 1, 1))).slice(0, 7)) { abCC = (L.abCC || 0) * 100; basePas = Math.max(0, netImp - abCC); }
  const tPas = v.pas !== undefined && v.pas !== "" ? pF(v.pas) : neutre ? p2Neutre(basePas, p) : pF(s.pas); const pas = Math.max(0, p2Pct(basePas, tPas)); if (abCC) info.push("Contrat court au taux neutre : abattement de " + eur(abCC) + " sur l'assiette du prélèvement à la source.");
  const acompte = pN(v.acompte), autres = pN(v.retenue), saisie = pN(v.saisie); const net = netAv - pas - acompte - autres - saisie;
  const mns = brut - cotS + ijNet + (p >= "2027-01" ? prevPat + mutPat : 0); /* MNS : IJSS subrogées nettes incluses (BOSS) ; part patronale PSC à compter de 2027 */
  const cout = brut + cotP + transp + trPat + frais + indExo;
  /* congés payés acquis sur le mois */
  const wdM = p2Ouvres(d1, dN, jSem, false); const lost = wdM ? Math.min(1, absWorkLost / (wdM * hd)) : 0; const malShare = wdM && malJ ? Math.min(lost, (malJ * 5 / 7) / wdM) : 0;
  const cpAcq = s.cp === "caisse" ? 0 : Math.round((2.5 * (1 - lost) + 2 * malShare) * 100) / 100;
  /* cumuls */
  const nc = { brut: cB, plaf: cP, T1: T1c, T2: T2c, T4: T4c, rgB: cRgB, rgS: cRgS, rg: cum.rgNew != null ? cum.rgNew : cum.rg, hsExo: cum.hsExo + hsExo, netImp: cum.netImp + netImp, pas: cum.pas + pas, cotS: cum.cotS + cotS, cotP: cum.cotP + cotP, net: cum.net + net, hs: cum.hs + hsAmt, apprExo: cum.apprExo + apprExo, mois: cum.mois + 1, brutReel: (cum.brutReel || 0) + brut };
  return { s, p, H, th, base, G, R, NS, basePas, abCC, ind, indCsg, txHs, brut, assiette, T1, T2, T4, TB, pmM, empCal, nbJ, cotS, cotP, allg, netAv, netImp, tPas, neutre, pas, hs: hsAmt, hsH, hsExo, trNb: tr, trSal, trPat, transp, frais, ijNet, acompte, autres: autres + saisie, saisie, avn, net, mns, cout, cpPris: cpJ, cpAcq, C, rgMonth, smicM, bCsg, info, cum: nc, eff, indExo, rcContrib, mutPat, prevPat, from, to, empty: false }; }
/* mois successifs de l'année jusqu'à p (régularisation progressive) */
const P2_MEMO = new Map(); let P2_VER = 0;
function p2Key(s, p) { const P = paieSt(); const y = p.slice(0, 4); const per = Object.keys(P.per).filter(k => k.slice(0, 4) === y && k <= p).sort().map(k => [k, P.per[k][s.id] || null]); return JSON.stringify([s, P.ets, per, p]); }
function p2Calc(s, p) { const key = p2Key(s, p); if (P2_MEMO.has(key)) return P2_MEMO.get(key); const y = p.slice(0, 4); let cum = null, B = null;
  for (let m = 1; m <= +p.slice(5, 7); m++) { const k = y + "-" + String(m).padStart(2, "0"); if (s.entree && s.entree.slice(0, 7) > k) continue; if (s.sortie && s.sortie.slice(0, 7) < k) break; B = p2Core(s, k, cum); if (!B.vide) cum = B.cum; }
  if (!B || B.p !== p) B = p2Core(s, p, cum); B.cumPrev = cum; if (P2_MEMO.size > 400) P2_MEMO.clear(); P2_MEMO.set(key, B); return B; }
paieCalc = p2Calc;
paieCumuls = function (s, p) { const B = p2Calc(s, p); const c = B.cum || {}; return { brut: c.brutReel || 0, netImp: c.netImp || 0, pas: c.pas || 0, cotS: c.cotS || 0, cotP: c.cotP || 0, net: c.net || 0, hs: c.hs || 0, cpPris: 0, mois: c.mois || 0, plaf: c.plaf || 0, T1: c.T1 || 0, rg: c.rg || 0, hsExo: c.hsExo || 0 }; };
/* congés payés : période du 1er juin au 31 mai */
paieCP = function (s, p) { const P = paieSt(); const y = +p.slice(0, 4), m = +p.slice(5, 7); const refStart = (m >= 6 ? y : y - 1) + "-06"; let acq = s.cpInitRef === refStart ? pF(s.cpAcqInit) : 0, pris = s.cpInitRef === refStart ? pF(s.cpPrisInit) : 0, ref = 0;
  for (let k = refStart; k <= p; k = (() => { const d = new Date(Date.UTC(+k.slice(0, 4), +k.slice(5, 7), 1)); return d.toISOString().slice(0, 7); })()) { if ((s.entree && s.entree.slice(0, 7) > k) || (s.sortie && s.sortie.slice(0, 7) < k)) continue; const B = p2Calc(s, k); if (B.vide) continue; acq += B.cpAcq; pris += B.cpPris; ref += B.brut; const vv = P.per[k] && P.per[k][s.id]; if (vv && pF(vv.cpPris) && !(vv.abs || []).some(a => a.type === "cp")) pris += pF(vv.cpPris); }
  acq = Math.min(30, Math.round(acq * 100) / 100); const n1 = pF(s.cpN1); const prisN1 = Math.min(n1, pris); return { acq, pris, n1, solde: Math.round((n1 + acq - pris) * 100) / 100, soldeN1: Math.round((n1 - prisN1) * 100) / 100, soldeN: Math.round((acq - (pris - prisN1)) * 100) / 100, ref, dixieme: p2R(ref / 10) }; };
/* ---------- contrôles supplémentaires ---------- */
(function () { const _a = paieAlerts; paieAlerts = function (p) { const A = _a.apply(this, arguments).filter(a => !/inférieur au SMIC/.test(a.txt)); const P = paieSt(); const L = p2Leg(p);
  pActifs(p).forEach(s => { const B = p2Calc(s, p); if (B.vide) return; const add = (lvl, txt) => A.push({ lvl, s, txt }); const H = B.H; const min = p2R(L.smic * 100 * p2Hn(H));
    if (!/Apprent|Professionnal|Stage/i.test(s.contrat || "") && B.base < min) add("ko", "Salaire de base (" + eur(B.base) + ") inférieur au SMIC en vigueur (" + String(L.smic).replace(".", ",") + " €/h × " + String(H).replace(".", ",") + " h = " + eur(min) + ").");
    if (s.statut === "cadre" && !pF(s.prevP) && !B.prevPat) add("warn", "Cadre : prévoyance décès 1,50 % T1 obligatoire (ANI 2017).");
    if (B.net < 0) add("ko", "Net à payer négatif : vérifier les retenues et acomptes.");
    if (pN(pVars(p, s.id).saisie)) add("warn", "Saisie sur salaire : vérifier la quotité saisissable (barème des saisies) et la fraction insaisissable.");
    (pVars(p, s.id).abs || []).forEach(a => { if ((a.type === "mal" || a.type === "at") && !pN(a.ij) && p2Anc(s, a.du || p + "-01") >= 1) add("warn", "Arrêt " + (a.type === "mal" ? "maladie" : "AT") + " du " + frDate(a.du) + " : montant des IJSS non saisi (le maintien est calculé IJSS non déduites)."); });
    if (B.empCal < B.nbJ && !s.entree && !s.sortie && B.pmM < (L.pmss * 100)) { } });
  return A; }; })();
/* ---------- estimation des IJSS (maladie) ---------- */
function p2EstIJ(s, du, au, deb0) { /* IJSS maladie (CSS R. 323-4) : 50 % de 1/91,25 des salaires bruts des 3 mois civils précédant l'arrêt, chacun plafonné à 1,4 SMIC mensuel (SMIC en vigueur le dernier jour du mois précédant l'arrêt) ; carence de 3 jours à compter du début de l'arrêt */
  const P = paieSt(); const d0 = deb0 && deb0 < du ? deb0 : du; const pm = d0.slice(0, 7); const prev = p2S(new Date(Date.UTC(+pm.slice(0, 4), +pm.slice(5, 7) - 1, 0))).slice(0, 7); const cap = p2R(p2SmicM(prev) * 1.4); let tot = 0;
  for (let i = 1; i <= 3; i++) { const k = p2S(new Date(Date.UTC(+pm.slice(0, 4), +pm.slice(5, 7) - 1 - i, 1))).slice(0, 7); const ok = !s.entree || s.entree.slice(0, 7) <= k; const B = ok ? p2Calc(s, k) : null; const b = B && !B.vide ? B.assiette : 0; tot += Math.min(b, cap); }
  const ij = Math.round(tot / 91.25 * 0.5); let n = 0; for (let x = du; x <= au; x = p2Add(x, 1)) { if (p2Days(d0, x) > 3) n++; } return ij * n; }
