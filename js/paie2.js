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
  { d: "2026-01-01", smic: 12.02, smicRg: 12.02, pmss: 4005, phss: 30, tmin: 0.02, tdelta: 0.3781, tdelta50: 0.3821, rgP: 1.75, hsDed20: 1.5, hsDed250: 0.5, hsRed: 11.31, hsPlafIR: 7500, rcRate: 40, mg: 4.25, abCC: 748, smicNet: 1443.11, trMax: 7.32, anRepas: 5.5, anRepasHcr: 4.25, ppvMax: 3000, ppvMaxInt: 6000, rsa: 646.52, saiT: [373.33, 727.50, 1083.33, 1435.83, 1789.17, 2150.83], saiPC: 145, tsS1: 9229, tsS2: 18422, frRepLieu: 7.5, frRepHors: 10.4, frRepResto: 21.4, apPlancher: 8.57, apldPlancher: 9.52, vehElecMax: 4641.6, ijAtPct: 0.834, ijMatMax: 104.02 },
  { d: "2026-04-01", rsa: 651.69 },
  { d: "2026-06-01", smic: 12.31, smicNet: 1477.93, abCC: 766, anRepasHcr: 4.35 },
  { d: "2026-11-01", ijAtPct: 0.226 },
  { d: "2026-12-01", smic: 12.51, smicNet: 1501.94, abCC: 778 }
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
  const mand = s.mandataire === "1"; const stage = /^Stage/i.test(s.contrat || ""), appr = /Apprent/i.test(s.contrat || ""), cdd = /^CDD/i.test(s.contrat || ""), cadre = s.statut === "cadre";
  const G = [], R = [], NS = [], info = [], mtUse = []; const g = (lib, b, tx, mt, k) => { if (mt) G.push({ lib, base: b, tx, mt, k: k || "" }); };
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
    if (a.type === "cp") { const sat = p2Add(au, 1); const j = a.du ? (s.cpOuvres === "1" ? p2Ouvres(du, au, jSem, true) - p2Ouvrables(du, au) - (p2D(au).getUTCDay() === 5 && String(s.jSem || "5") !== "6" && !p2Ferie(p2Add(au, 1)) && a.au === au ? 1 : 0) : 0) + p2Ouvrables(du, au) + (p2D(au).getUTCDay() === 5 && String(s.jSem || "5") !== "6" && !p2Ferie(sat) && a.au === au ? 1 : 0) : pF(a.j); cpJ += j; g("Absence " + lib + " (" + String(j).replace(".", ",") + " j ouvrables)", Math.round(h * 100) / 100, Math.round(base / hrsMois) / 100, -m, "cpa"); /* règle du plus favorable (C. trav. L. 3141-24) : maintien de salaire ou 1/10e de la rémunération brute de la période de référence au prorata des jours pris */
      let ind = m, dixLib = ""; if (s.cp !== "caisse" && j > 0) { const R0 = p2CpRef(s, p); if (R0 && R0.acq > 0 && R0.ref > 0) { const dix = p2R(R0.ref * 0.1 * j / R0.acq); if (dix > m) { ind = dix; dixLib = " — règle du 1/10e (" + eur(R0.ref) + " × 10 % × " + String(j).replace(".", ",") + " / " + String(R0.acq).replace(".", ",") + " j)"; } } else info.push("Congés : rémunération de la période de référence inconnue, indemnité calculée au maintien de salaire (renseignez la reprise des congés pour comparer au 1/10e)."); }
      g("Indemnité de congés payés (" + (dixLib ? "1/10e plus favorable" : "maintien de salaire") + ")", String(j).replace(".", ",") + " j", "", ind, "cpi"); if (dixLib) info.push("Congés payés" + dixLib + "."); return; }
    if (a.type === "rtt") return; /* repos rémunéré : aucune incidence */
    g("Absence " + lib, Math.round(h * 100) / 100, Math.round(base / hrsMois) / 100, -m, "abs"); paidRatioDed += m; if (a.type !== "at" && a.type !== "mat") absWorkLost += h; /* AT/MP et maternité : temps de travail effectif pour les congés (L. 3141-5) */
    if ((a.type === "mal" || a.type === "at") && a.du) { if (a.type === "mal") malJ += cal; const anc = p2Anc(s, a.deb0 || a.du); const deb0 = a.deb0 || a.du; let paidDays = 0;
      if (s.maintien !== "non" && !mand && anc >= 1) { const ext = Math.min(60, 10 * Math.floor(Math.max(0, anc - 1) / 5)); const N1 = 30 + ext, N2 = 30 + ext; const carence = a.type === "at" ? 0 : 7; const dj = cal ? m / cal : 0; let gar = 0;
        /* durées d'indemnisation appréciées sur 12 mois glissants : jours déjà indemnisés au titre d'arrêts antérieurs (C. trav. D. 1226-4) */
        const used = p2MtUsed(s, p, deb0) + mtUse.filter(u => u.deb0 !== deb0).reduce((t, u) => t + u.n, 0); let nIdx = 0;
        for (let x = du; x <= au; x = p2Add(x, 1)) { const k0 = p2Days(deb0, x) - carence; if (k0 <= 0) continue; const k = k0 + used; if (k <= N1) { gar += dj * 0.9; paidDays++; } else if (k <= N1 + N2) { gar += dj * 2 / 3; paidDays++; } }
        const ijb = pN(a.ij); const c = Math.max(0, p2R(gar - ijb)); mtUse.push({ deb0, n: paidDays }); if (used) info.push("Maintien de salaire : " + used + " jour(s) déjà indemnisé(s) sur les 12 derniers mois déduits des durées."); if (!c) paidDays = 0; if (c) { g("Maintien de salaire (garantie légale 90 % / 66,66 %, IJSS déduites)", "", "", c, "mai"); maintien += c; paidRatioDed -= c; } }
      unpaidCal += Math.max(0, cal - paidDays);
    } else if (a.du) unpaidCal += cal;
    if (a.ij && a.subro) { const ijb = pN(a.ij); const n = p2R(ijb * (100 - T.ijCsg - T.ijCrds) / 100); ijNet += n; ijImp += p2R(ijb * (100 - T.ijCsgD) / 100 * (a.type === "at" ? 0.5 : 1)); /* IJ AT/MP imposables à 50 % */ NS.push({ lib: "Indemnités journalières de sécurité sociale nettes (subrogation)" + per, mt: n, k: "ij" }); } });
  /* heures supplémentaires et complémentaires */
  /* heures supplémentaires structurelles (contrat > 35 h, salaire de base sur 151,67 h) : majorées à 25 % jusqu'à 43 h, 50 % au-delà, proratisées en cas d'absence */
  const fj = pF(s.forfaitJ); const pres = base ? Math.max(0, 1 - (paidRatioDed + maintien) / base) : 1; let hsS25 = 0, hsS50 = 0;
  if (!fj && s.mode !== "horaire" && hebdo > 35.001 && H <= 151.68) { hsS25 = Math.round((Math.min(hebdo, 43) - 35) * 52 / 12 * pres * 100) / 100; hsS50 = Math.round(Math.max(0, hebdo - 43) * 52 / 12 * pres * 100) / 100; }
  const hs25 = pF(v.hs25) + hsS25, hs50 = pF(v.hs50) + hsS50, hc10 = pF(v.hc10), hc25 = pF(v.hc25); const mHs25 = p2R(hs25 * th * 1.25), mHs50 = p2R(hs50 * th * 1.5), mHc10 = p2R(hc10 * th * 1.1), mHc25 = p2R(hc25 * th * 1.25);
  g("Heures supplémentaires majorées à 25 %", hs25, Math.round(th * 1.25) / 100, mHs25, "hs"); g("Heures supplémentaires majorées à 50 %", hs50, Math.round(th * 1.5) / 100, mHs50, "hs"); g("Heures complémentaires majorées à 10 %", hc10, Math.round(th * 1.1) / 100, mHc10, "hs"); g("Heures complémentaires majorées à 25 %", hc25, Math.round(th * 1.25) / 100, mHc25, "hs");
  const hsAmt = mHs25 + mHs50 + mHc10 + mHc25, hsH = hs25 + hs50, hcH = hc10 + hc25;
  /* primes, indemnités, avantages */
  const ppvIn = pN(v.ppv); let ppvExo = 0, ppvCsg = 0, ppvIR = 0, ppvFS = 0, ppvFav = false;
  if (ppvIn) { /* prime de partage de la valeur (loi 2022-1158, BOSS) */ const lim = (E0.ppvInt === "1" ? L.ppvMax * 2 : L.ppvMax) * 100; const ppvDeja = (cum && cum.ppv) || 0; ppvExo = Math.max(0, Math.min(ppvIn, lim - ppvDeja)); const exc = ppvIn - ppvExo;
    const r12 = p2Rem12(s, p); ppvFav = eff < 50 && p <= "2026-12" && r12.rem < 3 * r12.smic; if (!ppvFav) { ppvCsg = ppvExo; ppvIR = ppvExo; if (eff >= 250) ppvFS = p2Pct(ppvExo, 20); }
    if (exc) g("Prime de partage de la valeur (fraction au-delà de " + eur(lim) + ")", "", "", exc, "ppvS"); if (ppvExo) NS.push({ lib: "Prime de partage de la valeur (exonérée de cotisations" + (ppvFav ? ", de CSG/CRDS et d'impôt" : "") + ")", mt: ppvExo, k: "ppv" }); }
  const PR = (Array.isArray(v.primes) ? v.primes : []).concat(pN(v.prime) ? [{ lib: v.primeLib || "Prime", mt: v.prime }] : []); PR.forEach(x => g(x.lib || "Prime", "", "", pN(x.mt), "prime"));
  /* avantage en nature nourriture : forfait 5,50 € par repas en 2026 (HCR : minimum garanti), négligé si la participation du salarié atteint 50 % du forfait */
  const nRep = pF(v.repas); let avnRep = 0; if (nRep) { const fo = E0.hcr === "1" ? L.anRepasHcr : L.anRepas; const part = pF(v.repasPart); avnRep = part >= fo / 2 ? 0 : p2R(nRep * (fo - part) * 100); g("Avantage en nature nourriture (" + String(nRep).replace(".", ",") + " repas × " + String(Math.round((fo - part) * 100) / 100).replace(".", ",") + " €)", nRep, fo, avnRep, "avn"); }
  const avn = pN(v.avn) + avnRep; g("Avantage en nature " + (v.avnLib || ""), "", "", pN(v.avn), "avn");
  /* titres-restaurant : part patronale exonérée si comprise entre 50 et 60 % de la valeur et dans la limite de 7,32 € par titre (2026) */
  const trN = pF(v.trNb), trV = pF(E0.trVal || 10), trP = pF(E0.trPat || 60); let trSoum = 0; if (trN) { const patU = trV * trP / 100; const perU = trP < 50 || trP > 60 ? patU : Math.max(0, patU - L.trMax); trSoum = p2R(trN * perU * 100); g("Titres-restaurant : part patronale soumise (" + (trP < 50 || trP > 60 ? "participation hors 50–60 %" : "au-delà de " + String(L.trMax).replace(".", ",") + " € par titre") + ")", trN, Math.round(perU * 100) / 100, trSoum, "trs"); }
  /* majorations pour travail de nuit, du dimanche, des jours fériés (taux conventionnels) ; 1er mai travaillé : indemnité égale au salaire (C. trav. L. 3133-6) */
  [["hNuit", "pNuit", "Majoration travail de nuit"], ["hDim", "pDim", "Majoration travail du dimanche"], ["hFer", "pFer", "Majoration jours fériés travaillés"]].forEach(([hk, pk, lib]) => { const hh = pF(v[hk]), pp = pF(v[pk]); if (hh && pp) g(lib + " (" + String(pp).replace(".", ",") + " %)", hh, Math.round(th * pp / 100) / 100, p2R(hh * th * pp / 100), "maj"); });
  const h1m = pF(v.h1mai); if (h1m) g("Indemnité du 1er mai travaillé (100 %)", h1m, Math.round(th) / 100, p2R(h1m * th), "maj");
  /* activité partielle (C. trav. R. 5122-18) : indemnité 60 % (APLD 70 %) du taux horaire brut, plafond 4,5 SMIC ; plancher au SMIC net horaire pour temps partiel et alternants ; allocation employeur 36 % (APLD 60 %) */
  const apH = pF(v.apH); let apInd = 0, apAlloc = 0;
  if (apH) { const apld = v.apType === "apld"; const sm = L.smic * 100; const tx = apld ? 0.7 : 0.6; const ded = p2R(apH * th); g("Absence activité partielle" + (apld ? " (APLD)" : ""), apH, Math.round(th) / 100, -ded, "ap"); paidRatioDed += ded;
    let tInd = Math.min(th * tx, 4.5 * sm * tx); const smicNetH = Math.round(L.smic * 0.79159 * 100); if (partiel || appr || /Profession/i.test(s.contrat || "")) tInd = Math.max(tInd, Math.min(th, smicNetH)); apInd = p2R(apH * tInd);
    const ta = apld ? 0.6 : 0.36; apAlloc = appr ? p2R(apH * tInd) : p2R(apH * Math.max(Math.min(th * ta, 4.5 * sm * ta), (apld ? L.apldPlancher : L.apPlancher) * 100)); info.push("Activité partielle : " + String(apH).replace(".", ",") + " h indemnisées " + eur(apInd) + " ; allocation à demander à l'ASP : " + eur(apAlloc) + "."); }
  /* avantage en nature véhicule (arrêté du 10/12/2002 modifié, véhicules mis à disposition depuis le 01/02/2025) : achat ≤ 5 ans 15 % (20 % carburant compris), > 5 ans 10 % (15 %), location 50 % du coût global annuel (67 %) ; électrique éco-scoré : abattement 70 % plafonné à 4 641,60 €/an */
  if (pN(s.vehPrix) || pN(s.vehCout)) { const carb = s.vehCarb === "1", md = s.vehMode || "achat"; let an = md === "loc" ? pN(s.vehCout) * (carb ? 0.67 : 0.5) : pN(s.vehPrix) * (md === "achatAncien" ? (carb ? 0.15 : 0.10) : (carb ? 0.20 : 0.15)); if (s.vehElec === "1") an -= Math.min(an * 0.7, L.vehElecMax * 100); const mv = Math.max(0, p2R(an / 12) - pN(s.vehPart)); g("Avantage en nature véhicule" + (s.vehElec === "1" ? " électrique (abattement 70 %)" : "") + (carb ? ", carburant compris" : ""), "", "", mv, "avn"); }
  /* allocations forfaitaires pour frais professionnels : exonérées dans les limites 2026, fraction excédentaire réintégrée */
  const FF = []; const ffLim = (n, mt, l) => { const t = p2R(n * pF(mt) * 100); return [t, Math.min(t, p2R(n * l * 100))]; };
  [["rLieu", "Indemnité de repas sur le lieu de travail", L.frRepLieu], ["rHors", "Indemnité de repas hors des locaux / chantier", L.frRepHors], ["rResto", "Indemnité de repas au restaurant (déplacement)", L.frRepResto]].forEach(([k, lib, l]) => { const n = pF(v[k + "N"]); if (n && pF(v[k + "Mt"])) { const [t, e] = ffLim(n, v[k + "Mt"], l); FF.push({ lib: lib + " (" + String(n).replace(".", ",") + " × " + String(v[k + "Mt"]).replace(".", ",") + " €)", mt: e, k: "frais" }); if (t > e) g(lib + " : fraction au-delà de " + String(l).replace(".", ",") + " €", "", "", t - e, "frs"); } });
  const ttJ = pF(v.ttJ), ttMt = pF(v.ttMt); if (ttJ && ttMt) { const acc = E0.ttAccord === "1"; const t = p2R(ttJ * ttMt * 100), e = Math.min(t, p2R(Math.min(ttJ * (acc ? 3.3 : 2.7), acc ? 72.6 : 59.4) * 100)); FF.push({ lib: "Allocation forfaitaire de télétravail (" + String(ttJ).replace(".", ",") + " j)", mt: e, k: "frais" }); if (t > e) g("Allocation de télétravail : fraction au-delà de la limite", "", "", t - e, "frs"); }
  const ikKm = pF(v.ikKm); let ikKmCum = (cum && cum.ikKm) || 0; if (ikKm) { const cv = pF(s.ikCV) || 5, el = s.ikElec === "1"; const ik = p2R((paieIk(cv, ikKmCum + ikKm, el) - paieIk(cv, ikKmCum, el)) * 100); FF.push({ lib: "Indemnités kilométriques (" + String(ikKm).replace(".", ",") + " km, " + cv + " CV" + (el ? ", électrique +20 %" : "") + ", barème fiscal)", mt: ik, k: "frais" }); }
  const fmd = pN(v.fmd); let fmdExo = 0; if (fmd) { fmdExo = Math.max(0, Math.min(fmd, 60000 - ((cum && cum.fmd) || 0))); FF.push({ lib: "Forfait mobilités durables", mt: fmdExo, k: "frais" }); if (fmd > fmdExo) g("Forfait mobilités durables : fraction au-delà de 600 € par an", "", "", fmd - fmdExo, "frs"); }
  /* retraite supplémentaire obligatoire (PER d'entreprise) : part patronale exclue de l'assiette dans la limite de 5 % de la rémunération (plafonnée à 5 PASS), CSG/CRDS sur la totalité, forfait social à partir de 11 salariés */
  let perPat = 0, perExo = 0; if (pF(s.perP)) { perPat = p2Pct(G.reduce((a, x) => a + x.mt, 0), pF(s.perP)); perExo = Math.min(perPat, p2Pct(Math.min(G.reduce((a, x) => a + x.mt, 0), 5 * L.pmss * 100), 5)); if (perPat > perExo) g("Retraite supplémentaire : part patronale au-delà de la limite d'exclusion", "", "", perPat - perExo, "pers"); }
  /* sortie : indemnités de rupture (calculées dans l'onglet Sorties) */
  const SO = v.sortie || null; let indExo = 0, indSoumis = 0, indFisc = 0, rcContrib = 0, indCsg = 0, ind = null;
  if (SO) { if (pN(SO.icp)) g("Indemnité compensatrice de congés payés (" + String(SO.icpJ || "").replace(".", ",") + " j)", "", "", pN(SO.icp), "icp"); if (pN(SO.prec)) g("Indemnité de fin de contrat (précarité 10 %)", "", "", pN(SO.prec), "prec"); if (pN(SO.preavis)) g("Indemnité compensatrice de préavis", "", "", pN(SO.preavis), "prev"); if (SO.motif === "depret" && pN(SO.indDep)) g("Indemnité de départ volontaire à la retraite (soumise)", "", "", pN(SO.indDep), "indS");
    const ir = pN(SO.ind); if (ir) {
      /* régime des indemnités de rupture (CGI art. 80 duodecies, CSS L. 242-1 et L. 136-1-1, BOSS « Indemnités de rupture ») :
         - impôt : exonération = max(montant légal ou conventionnel ; min(6 PASS [5 PASS mise à la retraite] ; max(2 × rémunération brute N-1 ; 50 % de l'indemnité)))
         - cotisations : exclusion dans la limite de la part non imposable et de 2 PASS (aucune exclusion au-delà de 10 PASS)
         - CSG/CRDS : exclusion dans la limite du montant légal ou conventionnel et de la part exclue des cotisations ; pas d'abattement de 1,75 % */
      const leg = Math.max(0, pN(SO.indLeg)); const PASS = 12 * L.pmss * 100; const y0 = +p.slice(0, 4) - 1;
      let remN1 = pN(SO.remN1); if (!remN1 && s.entree && s.entree < y0 + 1 + "-01-01") { try { const Bp = p2Calc(s, y0 + "-12"); remN1 = (Bp && Bp.cum && Bp.cum.brutReel) || 0; } catch (e) { remN1 = 0; } }
      const retOk = SO.retraiteOk === "1" && SO.motif === "rc"; /* rupture conventionnelle d'un salarié pouvant liquider une pension de retraite : indemnité entièrement soumise */
      const irExo = retOk ? 0 : Math.min(ir, Math.max(leg, Math.min(SO.motif === "retraite" ? 5 * PASS : 6 * PASS, Math.max(2 * remN1, p2R(ir / 2)))));
      const socExo = ir > 10 * PASS || retOk ? 0 : Math.min(irExo, 2 * PASS); const csgExo = ir > 10 * PASS || retOk ? 0 : Math.min(leg, socExo);
      indExo = socExo; indSoumis = ir - socExo; indCsg = socExo - csgExo; indFisc = (ir - irExo) - indSoumis; ind = { ir, leg, remN1, irExo, socExo, csgExo };
      if (indSoumis) g((SO.motif === "rc" ? "Indemnité de rupture conventionnelle" : "Indemnité de licenciement") + " (fraction soumise)", "", "", indSoumis, "indS"); if (SO.motif === "rc" || SO.motif === "retraite") rcContrib = p2Pct(indExo, L.rcRate); } }
  /* avantage en nature logement : barème forfaitaire 2026 selon la rémunération brute du mois et le nombre de pièces */
  if (pF(s.logPieces)) { const b0 = G.reduce((a, x) => a + x.mt, 0); const row = PAIE_LOG.find(r => b0 < r[0]); const n = pF(s.logPieces); const al = Math.max(0, (n <= 1 ? row[1] : row[2] * n) - pN(s.logLoyer)); g("Avantage en nature logement (" + n + " pièce" + (n > 1 ? "s" : "") + ", barème)", n, "", al, "avn"); }
  let brut = G.reduce((a, x) => a + x.mt, 0); if (brut < 0) brut = 0;
  /* stagiaire : franchise 15 % du plafond horaire */
  let assiette = brut; let dfsAb = 0; if (pF(s.dfs)) { /* déduction forfaitaire spécifique (taux 2026 : BTP 7 %…) dans la limite de 7 600 € par an ; la CSG reste calculée sur le brut */ dfsAb = Math.max(0, Math.min(p2Pct(brut, pF(s.dfs)), 760000 - ((cum && cum.dfs) || 0))); assiette = brut - dfsAb; info.push("Déduction forfaitaire spécifique de " + String(pF(s.dfs)).replace(".", ",") + " % : assiette réduite de " + eur(dfsAb) + " (frais remboursés à réintégrer au brut ; réduction générale à contrôler selon les règles propres à la DFS)."); }
  if (stage) { const hp = Math.max(0, p2Ouvres(from, to, jSem, true) * hd); const fr = p2R(L.phss * 100 * 0.15 * hp); assiette = Math.max(0, brut - fr); info.push("Gratification exonérée dans la limite de " + eur(fr) + " (15 % du plafond horaire × " + Math.round(hp) + " h)."); }
  /* plafond proratisé et régularisation progressive */
  let pm = L.pmss * 100; if (partiel && E0.prorPartiel !== "non") pm = p2R(pm * Math.min(1, H / 151.67)); if (fj && fj < 218) pm = p2R(pm * fj / 218); /* forfait jours réduit : plafond × forfait / 218 */ const empCal = Math.max(0, p2Days(from, to) - unpaidCal); const pmM = p2R(pm * empCal / nbJ);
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
  /* ASSURANCE CHÔMAGE */ if (!stage && !mand) { c("Assurance chômage", "urssaf", "Assurance chômage", T4, 0, T.cho, "cho"); c("Assurance chômage", "urssaf", "AGS (garantie des salaires)", T4, 0, T.ags, "ags"); }
  if (cadre) c("Assurance chômage", "retraite", "APEC (cadres)", T4, T.apecS, T.apecP, "apec"); /* APEC : pas d'exonération apprenti */
  /* AUTRES CONTRIBUTIONS DUES PAR L'EMPLOYEUR */
  const A = "Autres contributions dues par l'employeur"; c(A, "urssaf", "Contribution solidarité autonomie", TB, 0, T.csa, "csa"); if (eff >= 50) c(A, "urssaf", "FNAL (50 salariés et plus)", TB, 0, T.fnal50, "fnal"); else c(A, "urssaf", "FNAL", T1, 0, T.fnal, "fnal");
  c(A, "urssaf", "Contribution au dialogue social", TB, 0, T.ds, "ds"); if (eff >= 11 && pF(E0.vm)) c(A, "urssaf", "Versement mobilité", TB, 0, pF(E0.vm), "vm");
  c(A, "urssaf", "Contribution à la formation professionnelle", TB, 0, eff >= 11 ? T.fp11 : T.fp, "fp"); if (E0.taExo !== "1") c(A, "urssaf", "Taxe d'apprentissage (part principale 0,59 % + solde 0,09 %)", TB, 0, T.ta, "ta"); if (cdd) c(A, "urssaf", "Contribution CPF des titulaires de CDD", TB, 0, T.cpfCdd, "cpf");
  if (eff >= 11 && (prevPat + mutPat)) c(A, "urssaf", "Forfait social sur la prévoyance et la complémentaire santé", prevPat + mutPat, 0, T.fs, "fs");
  if (rcContrib) R.push({ grp: A, org: "urssaf", lib: "Contribution patronale sur l'indemnité de rupture (" + L.rcRate + " %)", base: indExo, tS: "", mS: 0, tP: L.rcRate, mP: rcContrib, k: "rc", ob: true });
  if (ppvFS) R.push({ grp: A, org: "urssaf", lib: "Forfait social sur la prime de partage de la valeur (20 %)", base: ppvExo, tS: "", mS: 0, tP: 20, mP: ppvFS, k: "fsppv", ob: true });
  if (perPat || pF(s.perS)) { const perSal = p2Pct(brut, pF(s.perS)); R.push({ grp: "Retraite", org: "prev", lib: "Retraite supplémentaire (PER obligatoire)", base: brut, tS: pF(s.perS) || "", mS: perSal, tP: pF(s.perP) || "", mP: perPat, k: "per", ob: true }); if (eff >= 11 && perExo) R.push({ grp: A, org: "urssaf", lib: "Forfait social sur la retraite supplémentaire", base: perExo, tS: "", mS: 0, tP: pF(E0.fsPer) || 20, mP: p2Pct(perExo, pF(E0.fsPer) || 20), k: "fsper", ob: true }); }
  /* intéressement et participation versés en paie : exclus des cotisations, CSG 9,2 % et CRDS 0,5 % sur la totalité, forfait social 20 % (intéressement à partir de 250 salariés, participation à partir de 50) ; imposables sauf placement sur un plan d'épargne */
  const esI = pN(v.interess), esP = pN(v.particip); let esCsgD = 0, esCsgN = 0;
  if (esI || esP) { const es = esI + esP, place = v.esPlace === "1"; const csg = p2Pct(es, 9.2), crds = p2Pct(es, T.crds); esCsgD = place ? 0 : p2Pct(es, T.csgD); esCsgN = csg + crds - esCsgD; R.push({ grp: "CSG / CRDS", org: "urssaf", lib: "CSG/CRDS sur intéressement et participation (9,20 % + 0,50 %)", base: es, tS: 9.7, mS: csg + crds, tP: "", mP: 0, k: "csges", ob: true });
    const fsI = eff >= 250 ? p2Pct(esI, 20) : 0, fsP = eff >= 50 ? p2Pct(esP, 20) : 0; if (fsI + fsP) R.push({ grp: A, org: "urssaf", lib: "Forfait social sur l'épargne salariale (20 %)", base: (fsI ? esI : 0) + (fsP ? esP : 0), tS: "", mS: 0, tP: 20, mP: fsI + fsP, k: "fses", ob: true });
    if (esI) NS.push({ lib: "Prime d'intéressement" + (place ? " (placée sur le plan d'épargne)" : ""), mt: esI, k: "es" }); if (esP) NS.push({ lib: "Participation" + (place ? " (placée sur le plan d'épargne)" : ""), mt: esP, k: "es" }); }
  /* taxe sur les salaires (employeurs non assujettis à la TVA sur 90 % au moins de leur chiffre d'affaires) : barème progressif CGI art. 231, seuils 2026 en douzièmes, base = assiette de la CSG sans abattement × rapport d'assujettissement */
  if (E0.taxeSal === "1") { const rap = (pF(E0.tsRap) || 100) / 100; const b = p2R((assiette + prevPat + mutPat + ppvCsg) * rap); const s1 = p2R(L.tsS1 * 100 / 12), s2 = p2R(L.tsS2 * 100 / 12); const ts = p2Pct(b, 4.25) + p2Pct(Math.max(0, Math.min(b, s2) - s1), 4.25) + p2Pct(Math.max(0, b - s2), 9.35); if (ts) R.push({ grp: A, org: "dgfip", lib: "Taxe sur les salaires (4,25 % / 8,50 % / 13,60 %)" + (rap < 1 ? " × rapport " + Math.round(rap * 1000) / 10 + " %" : ""), base: b, tS: "", mS: 0, tP: "", mP: ts, k: "ts", ob: true }); info.push("Taxe sur les salaires calculée par douzièmes : régularisation annuelle et abattement des associations (24 256 €) à appliquer sur la déclaration annuelle."); }
  /* CSG / CRDS */
  const hsCsgBase = p2Pct(hsAmt, T.csgAb); let csgAss = apprOld ? 0 : Math.max(0, assiette - exoS - indSoumis); const abat = Math.min(csgAss, 4 * pmM); csgAss += dfsAb; const abat2 = Math.min(csgAss, 4 * pmM); let bCsg = p2Pct(abat2, T.csgAb) + (csgAss - abat2) + prevPat + mutPat + perExo + p2Pct(ppvCsg, T.csgAb);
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
  if (hsH) { /* déduction forfaitaire patronale : toutes entreprises depuis le 01/01/2026 (LFSS 2026) */ const u = eff < 20 ? L.hsDed20 : L.hsDed250; const d = p2R(hsH * u * 100 + 1e-6); R.push({ grp: X, org: "urssaf", lib: "Déduction forfaitaire patronale heures supplémentaires (" + String(u).replace(".", ",") + " € / h)", base: hsH, tS: "", mS: 0, tP: "", mP: -d, k: "hsded", ob: true }); }
  /* RGDU annualisée */
  let rgMonth = 0, C = 0; const cRgB = cum.rgB + (stage ? 0 : TB); let cRgS = cum.rgS;
  if (!stage && !mand && s.rgdu !== "non") { const salFull = base; const paidSal = Math.max(0, base - paidRatioDed); const ratio = salFull ? Math.min(1, paidSal / salFull) : 0; cRgS += p2R(L.smicRg * 100 * ((fj ? 35 * 52 / 12 * Math.min(1, fj / 218) : p2Hn(H)) * ratio + hsH + hcH)); /* forfait jours : SMIC × 151,67 h × forfait / 218 */
    const Tmax = L.tmin + (eff >= 50 ? L.tdelta50 : L.tdelta); if (cRgB > 0 && cRgB < 3 * cRgS) { const x = 0.5 * (3 * cRgS / cRgB - 1); C = Math.min(Tmax, Math.round((L.tmin + (eff >= 50 ? L.tdelta50 : L.tdelta) * Math.pow(Math.max(0, x), L.rgP)) * 10000) / 10000); }
    const rgCum = p2R(C * cRgB); rgMonth = rgCum - cum.rg; cum.rgNew = rgCum;
    if (rgMonth) { const irc = p2R(rgMonth * 0.0601 / Tmax); const urs = rgMonth - irc; R.push({ grp: X, org: "urssaf", lib: "Réduction générale dégressive des cotisations patronales (Urssaf)", base: TB, tS: "", mS: 0, tP: -Math.round(C * 10000) / 100, mP: -urs, k: "rgdu", ob: true }); R.push({ grp: X, org: "retraite", lib: "Réduction générale dégressive (retraite complémentaire)", base: TB, tS: "", mS: 0, tP: "", mP: -irc, k: "rgdu2", ob: true }); } }
  /* CSG/CRDS sur l'indemnité d'activité partielle : 6,20 % (dont 3,80 % déductible) + 0,50 % sur 98,25 %, écrêtées pour ne pas ramener la rémunération totale sous le SMIC brut (CSS L. 136-1-2) */
  let apCsgN = 0; if (apInd) { const b = p2Pct(apInd, T.csgAb); let d = p2Pct(b, 3.8), nd = p2Pct(b, 2.4), cr = p2Pct(b, T.crds); const cot0 = R.reduce((a, r) => a + (r.mS || 0), 0); const smicRef = p2R(L.smic * 100 * Math.min(fj ? 35 * 52 / 12 : p2Hn(H), 35 * 52 / 12)); const marge = brut - cot0 + apInd - smicRef;
    if (marge < d + nd + cr) { let red = (d + nd + cr) - Math.max(0, marge); const r1 = Math.min(nd, red); nd -= r1; red -= r1; const r2 = Math.min(d, red); d -= r2; red -= r2; cr = Math.max(0, cr - red); info.push("CSG/CRDS sur l'activité partielle écrêtées : la rémunération totale ne peut descendre sous le SMIC brut."); }
    NS.push({ lib: "Indemnité d'activité partielle", mt: apInd, k: "ap" }); if (d) R.push({ grp: "CSG / CRDS", org: "urssaf", lib: "CSG déductible sur l'indemnité d'activité partielle (3,80 %)", base: b, tS: 3.8, mS: d, tP: "", mP: 0, k: "csgapd", ob: true }); if (nd + cr) R.push({ grp: "CSG / CRDS", org: "urssaf", lib: "CSG non déductible et CRDS sur l'indemnité d'activité partielle (2,40 % + 0,50 %)", base: b, tS: 2.9, mS: nd + cr, tP: "", mP: 0, k: "csgapn", ob: true }); apCsgN = nd + cr; }
  /* totaux */
  const cotS = R.reduce((a, r) => a + (r.mS || 0), 0), cotP = R.reduce((a, r) => a + (r.mP || 0), 0); const allg = -R.filter(r => r.mP < 0).reduce((a, r) => a + r.mP, 0);
  const csgND = mN + mC + indCsgN + apCsgN + esCsgN; const tr = pF(v.trNb), trVal = pF(E0.trVal || 10), trPct = pF(E0.trPat || 60); const trSal = p2R(tr * trVal * 100 * (100 - trPct) / 100), trPat = p2R(tr * trVal * 100 * trPct / 100);
  const transp = pN(v.transport !== undefined && v.transport !== "" ? v.transport : s.transport); const FR = (Array.isArray(v.frais) ? v.frais : []); FR.forEach(x => NS.push({ lib: x.lib || "Remboursement de frais professionnels", mt: pN(x.mt), k: "frais" })); FF.forEach(x => NS.push(x)); const frais = FR.reduce((a, x) => a + pN(x.mt), 0) + FF.reduce((a, x) => a + x.mt, 0);
  if (transp) NS.push({ lib: "Remboursement des frais de transport (50 % de l'abonnement)", mt: transp, k: "transp" }); if (indExo) NS.push({ lib: (SO.motif === "rc" ? "Indemnité de rupture conventionnelle" : SO.motif === "retraite" ? "Indemnité de mise à la retraite" : "Indemnité de licenciement") + " (fraction exonérée)", mt: indExo, k: "ind" });
  const avnAll = G.filter(x => x.k === "avn").reduce((a, x) => a + x.mt, 0);
  /* rémunération mensuelle minimale (C. trav. L. 3232-1) : salarié à temps plein en activité partielle, complément jusqu'au SMIC net */
  let rmm = 0; if (apInd && !partiel && !appr && !stage && !fj) { const tot = brut - cotS + apInd; rmm = Math.max(0, p2R(L.smicNet * 100) - tot); if (rmm) { NS.push({ lib: "Allocation complémentaire (rémunération mensuelle minimale)", mt: rmm, k: "ap" }); info.push("Rémunération mensuelle minimale : complément de " + eur(rmm) + " pour atteindre le SMIC net (" + eur(p2R(L.smicNet * 100)) + ")."); } }
  const netAv = brut - cotS - avnAll - trSoum - trSal + transp + frais + ijNet + indExo + ppvExo + apInd + rmm + esI + esP;
  /* net imposable */
  let hsExo = 0; if (hsAmt) { const hsCot = Math.max(0, p2Pct(hsAmt, txV + (alsace ? T.malAM : 0)) - hsRed); hsExo = Math.max(0, Math.min(hsAmt - hsCot, L.hsPlafIR * 100 - cum.hsExo)); }
  let netImp = brut - (cotS - csgND) + mutPat - hsExo + ijImp + indFisc + ppvIR + apInd + rmm + (v.esPlace === "1" ? 0 : esI + esP); let apprExo = 0; if (appr || stage) { /* apprentis et stagiaires : exonération d'impôt dans la limite du SMIC annuel (CGI art. 81 bis et 81-36°) */ apprExo = Math.max(0, Math.min(netImp, p2SmicAn(p.slice(0, 4)) - cum.apprExo)); netImp -= apprExo; } netImp = Math.max(0, netImp);
  const neutre = s.pasType === "neutre" || s.pas === "" || s.pas == null;
  /* contrats courts (CDD ou mission de 2 mois au plus) au taux neutre : abattement d'un demi-SMIC net imposable sur l'assiette, pendant les 2 premiers mois (CGI art. 204 H, BOI-BAREME-000037) */
  let basePas = netImp, abCC = 0; const fin = s.finPrevue || s.sortie || ""; if (neutre && (v.pas === undefined || v.pas === "") && cdd && s.entree && fin && fin <= p2Add(p2S(new Date(Date.UTC(+s.entree.slice(0, 4), +s.entree.slice(5, 7) + 1, +s.entree.slice(8, 10)))), -1) && p <= p2S(new Date(Date.UTC(+s.entree.slice(0, 4), +s.entree.slice(5, 7) + 1, 1))).slice(0, 7)) { abCC = (L.abCC || 0) * 100; basePas = Math.max(0, netImp - abCC); }
  const tPas = v.pas !== undefined && v.pas !== "" ? pF(v.pas) : neutre ? p2Neutre(basePas, p) : pF(s.pas); const pas = Math.max(0, p2Pct(basePas, tPas)); if (abCC) info.push("Contrat court au taux neutre : abattement de " + eur(abCC) + " sur l'assiette du prélèvement à la source.");
  const acompte = pN(v.acompte), autres = pN(v.retenue); const saiDem = pN(v.saisie);
  /* saisie sur salaire (C. trav. L. 3252-2 et R. 3252-2, barème 2026) : fraction saisissable calculée sur la rémunération nette après prélèvement à la source, hors remboursements de frais, seuils majorés de 145 € par personne à charge ; le salarié conserve au moins le RSA (personne seule) */
  let saisie = 0, saiQ = 0; if (saiDem) { const baseS = netAv - pas - frais - transp; const pc = pF(s.persCharge) * L.saiPC; const F = [1 / 20, 1 / 10, 1 / 5, 1 / 4, 1 / 3, 2 / 3]; let prev = 0; L.saiT.forEach((t, i) => { const hi = p2R((t + pc) * 100); const part = Math.max(0, Math.min(baseS, hi) - prev); saiQ += part * F[i]; prev = Math.max(prev, hi); }); saiQ += Math.max(0, baseS - prev); saiQ = Math.max(0, Math.min(p2R(saiQ), baseS - p2R(L.rsa * 100)));
    saisie = v.saisieType === "pa" ? Math.min(saiDem, Math.max(0, baseS - p2R(L.rsa * 100))) : Math.min(saiDem, saiQ); if (saisie < saiDem) info.push("Saisie sur salaire limitée à la fraction saisissable : " + eur(saisie) + " retenus sur " + eur(saiDem) + " demandés."); }
  const net = netAv - pas - acompte - autres - saisie;
  const mns = brut - cotS + ijNet + ppvExo + apInd + rmm + esI + esP + (p >= "2027-01" ? prevPat + mutPat + perPat : 0); /* MNS : IJSS subrogées nettes incluses (BOSS) ; part patronale PSC à compter de 2027 */
  const cout = brut + cotP + transp + trPat + frais + indExo + ppvExo + apInd + rmm + esI + esP + perExo;
  /* congés payés acquis sur le mois */
  const wdM = p2Ouvres(d1, dN, jSem, false); const lost = wdM ? Math.min(1, absWorkLost / (wdM * hd)) : 0; const malShare = wdM && malJ ? Math.min(lost, (malJ * 5 / 7) / wdM) : 0;
  const ouv = s.cpOuvres === "1"; const cpAcq = s.cp === "caisse" || mand ? 0 : Math.round(((ouv ? 25 / 12 : 2.5) * (1 - lost) + (ouv ? 2 * 5 / 6 : 2) * malShare + pF(v.cpFract)) * 100) / 100; /* CP en jours ouvrés : 25 j/an ; jours de fractionnement saisis */
  /* cumuls */
  const nc = { brut: cB, plaf: cP, T1: T1c, T2: T2c, T4: T4c, rgB: cRgB, rgS: cRgS, rg: cum.rgNew != null ? cum.rgNew : cum.rg, hsExo: cum.hsExo + hsExo, netImp: cum.netImp + netImp, pas: cum.pas + pas, cotS: cum.cotS + cotS, cotP: cum.cotP + cotP, net: cum.net + net, hs: cum.hs + hsAmt, hsH: (cum.hsH || 0) + hsH, ppv: (cum.ppv || 0) + ppvExo, ikKm: ikKmCum + ikKm, fmd: ((cum && cum.fmd) || 0) + fmdExo, dfs: ((cum && cum.dfs) || 0) + dfsAb, apprExo: cum.apprExo + apprExo, mois: cum.mois + 1, brutReel: (cum.brutReel || 0) + brut };
  return { s, p, H, th, base, G, R, NS, rmm, apInd, apAlloc, avnAll, esI, esP, perPat, basePas, abCC, ind, indCsg, txHs, mtUse, saiQ, saiDem, ppvExo, ppvFav, trSoum, hsS25, hsS50, brut, assiette, T1, T2, T4, TB, pmM, empCal, nbJ, cotS, cotP, allg, netAv, netImp, tPas, neutre, pas, hs: hsAmt, hsH, hsExo, trNb: tr, trSal, trPat, transp, frais, ijNet, acompte, autres: autres + saisie, saisie, avn: avnAll, net, mns, cout, cpPris: cpJ, cpAcq, C, rgMonth, smicM, bCsg, info, cum: nc, eff, indExo, rcContrib, mutPat, prevPat, from, to, empty: false }; }
/* barème avantage en nature logement 2026 (bornes en centimes, 1 pièce, par pièce) */
const PAIE_LOG = [[200250, 7970, 4260], [240300, 9300, 5970], [280350, 10620, 7970], [360450, 11940, 9950], [440550, 14640, 12610], [520650, 17260, 15240], [600750, 19940, 18570], [Infinity, 22560, 21230]];
/* barème fiscal des indemnités kilométriques (voitures, 2026 = 2025) : montant annuel pour d km ; électrique +20 % */
const PAIE_IK = { 3: [[0.529, 0], [0.316, 1065], [0.370, 0]], 4: [[0.606, 0], [0.340, 1330], [0.407, 0]], 5: [[0.636, 0], [0.357, 1395], [0.427, 0]], 6: [[0.665, 0], [0.374, 1457], [0.447, 0]], 7: [[0.697, 0], [0.394, 1515], [0.470, 0]] };
function paieIk(cv, d, el) { const t = PAIE_IK[Math.max(3, Math.min(7, Math.round(cv)))]; const r = d <= 5000 ? t[0] : d <= 20000 ? t[1] : t[2]; return (d * r[0] + r[1]) * (el ? 1.2 : 1); }
/* IJSS accident du travail / maladie professionnelle (CSS R. 433-1 s.) : salaire du mois précédent / 30,42, plafonné à 0,834 % du PASS (0,226 % pour les arrêts débutant depuis le 01/11/2026) ; 60 % jusqu'au 28e jour, 80 % ensuite, dans la limite du gain journalier net (salaire − 21 %) ; jour de l'accident payé par l'employeur */
function p2EstIJat(s, du, au, deb0) { const d0 = deb0 && deb0 < du ? deb0 : du; const pm = d0.slice(0, 7); const prev = p2S(new Date(Date.UTC(+pm.slice(0, 4), +pm.slice(5, 7) - 2, 1))).slice(0, 7); const B = (!s.entree || s.entree.slice(0, 7) <= prev) ? p2Calc(s, prev) : null; const sal = B && !B.vide ? B.assiette : pN(s.salBase); const L = p2Leg(pm); const sjb = Math.min(sal / 30.42, 12 * L.pmss * 100 * L.ijAtPct / 100); const net = sal * 0.79 / 30.42; let t = 0;
  for (let x = du; x <= au; x = p2Add(x, 1)) { const k = p2Days(d0, x) - 1; if (k <= 0) continue; t += Math.round(Math.min(sjb * (k <= 28 ? 0.6 : 0.8), net)); } return t; }
/* IJSS maternité / paternité / naissance : 3 derniers salaires plafonnés au PMSS, moins 21 %, / 91,25, plafond 104,02 €/j (2026) */
function p2EstIJmat(s, du, au, deb0) { const d0 = deb0 && deb0 < du ? deb0 : du; const pm = d0.slice(0, 7); let tot = 0; for (let i = 1; i <= 3; i++) { const k = p2S(new Date(Date.UTC(+pm.slice(0, 4), +pm.slice(5, 7) - 1 - i, 1))).slice(0, 7); const ok = !s.entree || s.entree.slice(0, 7) <= k; const B = ok ? p2Calc(s, k) : null; tot += Math.min(B && !B.vide ? B.assiette : 0, p2Leg(k).pmss * 100); } const ij = Math.min(Math.round(tot * 0.79 / 91.25), p2Leg(pm).ijMatMax * 100); return ij * p2Days(du, au); }
/* période de référence des congés en cours de prise (1er juin N-1 – 31 mai N) : rémunération brute et droits acquis */
function p2CpRef(s, p) { const y = +p.slice(0, 4), m = +p.slice(5, 7); const end = (m >= 6 ? y : y - 1) + "-05"; const start = (m >= 6 ? y - 1 : y - 2) + "-06";
  if (pN(s.cpRefBrut) && s.cpRefPer === start) return { ref: pN(s.cpRefBrut), acq: pF(s.cpRefAcq) || 30 };
  if (s.entree && s.entree.slice(0, 7) > end) return null; try { const C = paieCP(s, end); if (!C || !C.ref) return null; return { ref: C.ref, acq: C.acq }; } catch (e) { return null; } }
/* jours de maintien déjà indemnisés au titre d'autres arrêts au cours des 12 mois précédant le mois p */
function p2MtUsed(s, p, deb0) { const lim = p2Add(deb0, -365); let n = 0; for (let i = 1; i <= 12; i++) { const k = p2S(new Date(Date.UTC(+p.slice(0, 4), +p.slice(5, 7) - 1 - i, 1))).slice(0, 7); if (s.entree && s.entree.slice(0, 7) > k) break; const P = paieSt(); if (!P.per[k] || !P.per[k][s.id] || !(P.per[k][s.id].abs || []).some(a => a.type === "mal" || a.type === "at")) continue; const B = p2Calc(s, k); (B.mtUse || []).forEach(u => { if (u.deb0 !== deb0 && u.deb0 >= lim) n += u.n; }); } return n; }
/* rémunération brute des 12 mois précédents et SMIC correspondant (condition de la PPV) */
function p2Rem12(s, p) { let rem = 0, smic = 0; for (let i = 1; i <= 12; i++) { const k = p2S(new Date(Date.UTC(+p.slice(0, 4), +p.slice(5, 7) - 1 - i, 1))).slice(0, 7); if (s.entree && s.entree.slice(0, 7) > k) break; const B = p2Calc(s, k); if (B.vide) continue; rem += B.brut; smic += p2R(p2SmicM(k) * Math.min(1, p2Hn(B.H) / (35 * 52 / 12))); } if (!smic) { smic = p2SmicM(p); rem = pN(s.salBase); } return { rem, smic }; }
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
  acq = Math.min((s.cpOuvres === "1" ? 25 : 30) + 2, Math.round(acq * 100) / 100); const n1 = pF(s.cpN1); const prisN1 = Math.min(n1, pris); return { acq, pris, n1, solde: Math.round((n1 + acq - pris) * 100) / 100, soldeN1: Math.round((n1 - prisN1) * 100) / 100, soldeN: Math.round((acq - (pris - prisN1)) * 100) / 100, ref, dixieme: p2R(ref / 10) }; };
/* ---------- contrôles supplémentaires ---------- */
(function () { const _a = paieAlerts; paieAlerts = function (p) { const A = _a.apply(this, arguments).filter(a => !/inférieur au SMIC/.test(a.txt)); const P = paieSt(); const L = p2Leg(p);
  pActifs(p).forEach(s => { const B = p2Calc(s, p); if (B.vide) return; const add = (lvl, txt) => A.push({ lvl, s, txt }); const H = B.H; const min = p2R(L.smic * 100 * p2Hn(H));
    if (!/Apprent|Professionnal|Stage/i.test(s.contrat || "") && B.base < min) add("ko", "Salaire de base (" + eur(B.base) + ") inférieur au SMIC en vigueur (" + String(L.smic).replace(".", ",") + " €/h × " + String(H).replace(".", ",") + " h = " + eur(min) + ").");
    if (s.statut === "cadre" && !pF(s.prevP) && !B.prevPat) add("warn", "Cadre : prévoyance décès 1,50 % T1 obligatoire (ANI 2017).");
    if (B.net < 0) add("ko", "Net à payer négatif : vérifier les retenues et acomptes.");
    const cont = pF(P.ets.contingent) || 220; if (B.cum && B.cum.hsH > cont) add("warn", "Heures supplémentaires : " + String(Math.round(B.cum.hsH * 100) / 100).replace(".", ",") + " h depuis le 1er janvier, au-delà du contingent annuel de " + cont + " h (contrepartie obligatoire en repos à accorder, C. trav. L. 3121-30).");
    if (B.hsS25 && s.mode !== "horaire") { } if (pF(s.hebdo) > 48) add("ko", "Durée hebdomadaire supérieure à 48 h : maximum légal dépassé (C. trav. L. 3121-20).");
    if (/Apprent/i.test(s.contrat || "") && s.naiss) { const age = p2Anc({ entree: s.naiss }, p + "-01"); const an = Math.min(3, 1 + Math.floor(p2Anc({ entree: s.dateContrat || s.entree }, p + "-01"))); const G2 = [[27, 39, 55], [43, 51, 67], [53, 61, 78], [100, 100, 100]]; const ti = age < 18 ? 0 : age < 21 ? 1 : age < 26 ? 2 : 3; const pct = G2[ti][an - 1]; const mn = p2R(p2SmicM(p) * pct / 100 * Math.min(1, p2Hn(B.H) / (35 * 52 / 12))); if (B.base < mn) add("ko", "Apprenti de " + Math.floor(age) + " ans en " + an + "e année : salaire inférieur au minimum légal de " + pct + " % du SMIC (" + eur(mn) + ", C. trav. D. 6222-26)."); }
    if (/^Stage/i.test(s.contrat || "")) { const hp = p2Ouvres(B.from, B.to, +(s.jSem || 5), true) * (pF(s.hebdo) || 35) / (+(s.jSem || 5)); const mn = p2R(L.phss * 100 * 0.15 * hp); if (B.base < mn) add("warn", "Stagiaire : gratification inférieure au minimum de 15 % du plafond horaire (4,50 €/h, obligatoire au-delà de 2 mois de stage) : " + eur(mn) + " pour " + Math.round(hp) + " h."); }
    const trP = pF(P.ets.trPat || 60); if (pF(pVars(p, s.id).trNb) && (trP < 50 || trP > 60)) add("warn", "Titres-restaurant : participation patronale de " + trP + " % hors de la fourchette 50–60 %, la part patronale est entièrement soumise à cotisations.");
    if (pN(pVars(p, s.id).saisie)) add("warn", "Saisie sur salaire : vérifier la quotité saisissable (barème des saisies) et la fraction insaisissable.");
    (pVars(p, s.id).abs || []).forEach(a => { if ((a.type === "mal" || a.type === "at") && !pN(a.ij) && p2Anc(s, a.du || p + "-01") >= 1) add("warn", "Arrêt " + (a.type === "mal" ? "maladie" : "AT") + " du " + frDate(a.du) + " : montant des IJSS non saisi (le maintien est calculé IJSS non déduites)."); });
    if (B.empCal < B.nbJ && !s.entree && !s.sortie && B.pmM < (L.pmss * 100)) { } });
  return A; }; })();
/* ---------- estimation des IJSS (maladie) ---------- */
function p2EstIJ(s, du, au, deb0) { /* IJSS maladie (CSS R. 323-4) : 50 % de 1/91,25 des salaires bruts des 3 mois civils précédant l'arrêt, chacun plafonné à 1,4 SMIC mensuel (SMIC en vigueur le dernier jour du mois précédant l'arrêt) ; carence de 3 jours à compter du début de l'arrêt */
  const P = paieSt(); const d0 = deb0 && deb0 < du ? deb0 : du; const pm = d0.slice(0, 7); const prev = p2S(new Date(Date.UTC(+pm.slice(0, 4), +pm.slice(5, 7) - 1, 0))).slice(0, 7); const cap = p2R(p2SmicM(prev) * 1.4); let tot = 0;
  for (let i = 1; i <= 3; i++) { const k = p2S(new Date(Date.UTC(+pm.slice(0, 4), +pm.slice(5, 7) - 1 - i, 1))).slice(0, 7); const ok = !s.entree || s.entree.slice(0, 7) <= k; const B = ok ? p2Calc(s, k) : null; const b = B && !B.vide ? B.assiette : 0; tot += Math.min(b, cap); }
  const ij = Math.round(tot / 91.25 * 0.5); let n = 0; for (let x = du; x <= au; x = p2Add(x, 1)) { if (p2Days(d0, x) > 3) n++; } return ij * n; }
