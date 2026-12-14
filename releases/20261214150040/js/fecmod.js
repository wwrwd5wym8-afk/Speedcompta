/* ============================================================
   FEC › Modèles d'import
   - Modèles à télécharger : FEC réglementaire (18 colonnes), modèle simplifié Excel / CSV,
     variante Montant + Sens, avec exemples équilibrés et mode d'emploi.
   - Import de tout fichier d'écritures : FEC (tabulation ou |), CSV, TXT, Excel .xlsx / .xls,
     OpenDocument .ods. Colonnes reconnues automatiquement (noms FEC, Sage, Cegid, EBP, ACD,
     Quadra, Pennylane, Excel…), sinon correspondance à choisir colonne par colonne.
   - Options : débit / crédit, montant signé ou montant + sens, regroupement des lignes en
     écritures (n° d'écriture, journal + date + pièce, ou équilibre), contrôle avant import.
   - Modèles personnels : la correspondance s'enregistre et se réapplique seule au fichier suivant
     qui a les mêmes colonnes.
   ============================================================ */
const FM_F = [
  ["JournalCode", "Code journal", /^(code )?(du )?journal$|^jnl$|^journalcode$|^code jnl$|^jal$|^cod(e)? ?jal$/, 1],
  ["JournalLib", "Libellé du journal", /^(lib|libelle|intitule) (du )?journal$|^journallib$/],
  ["EcritureNum", "N° d'écriture", /^(n|no|num|numero)\.? ?(d'?)?ecriture$|^ecriturenum$|^n.? ?mouvement$|^mouvement$|^n.? ?mvt$|^num(ero)? (de )?mouvement$/],
  ["EcritureDate", "Date de l'écriture", /^date( (de l'?)?(ecriture|comptable|operation|mouvement))?$|^ecrituredate$|^date ecr$/, 1],
  ["CompteNum", "N° de compte", /^(n|no|num|numero)?\.? ?(de )?compte( general| num(ero)?)?$|^comptenum$|^compte g(e|é)n(e|é)ral$|^cpte$|^general$/, 1],
  ["CompteLib", "Libellé du compte", /^(lib|libelle|intitule) (du )?compte( general)?$|^comptelib$/],
  ["CompAuxNum", "Compte auxiliaire (tiers)", /^(compte )?aux(iliaire)?$|^compauxnum$|^(code|compte|n.?) ?tiers$|^tiers$|^compte (client|fournisseur)$/],
  ["CompAuxLib", "Nom du tiers", /^compauxlib$|^(nom|libelle|intitule) (du )?(tiers|compte auxiliaire|auxiliaire)$/],
  ["PieceRef", "N° de pièce", /^(n|no|num|numero)?\.? ?(de )?piece$|^pieceref$|^reference$|^ref(\.|erence)? piece$|^n.? ?facture$|^document$/],
  ["PieceDate", "Date de la pièce", /^date (de la )?piece$|^piecedate$|^date facture$/],
  ["EcritureLib", "Libellé de l'écriture", /^lib(elle)?( (de l'?)?(ecriture|operation|mouvement|ligne))?$|^ecriturelib$|^designation$|^intitule$|^description$/, 1],
  ["Debit", "Débit", /^(montant )?debit$|^debit eur$|^debit \(e(ur)?\)$/],
  ["Credit", "Crédit", /^(montant )?credit$|^credit eur$|^credit \(e(ur)?\)$/],
  ["Montant", "Montant (signé ou avec sens)", /^montant( signe| eur| \(eur\))?$|^amount$|^solde$/],
  ["Sens", "Sens (D / C)", /^sens$|^d\/c$|^dc$|^debit\/credit$/],
  ["EcritureLet", "Lettrage", /^lettr(age)?$|^ecriturelet$|^code lettrage$/],
  ["DateLet", "Date de lettrage", /^date (de )?lettrage$|^datelet$/],
  ["ValidDate", "Date de validation", /^date (de )?validation$|^validdate$/]
];
const FM_FECH = ["JournalCode", "JournalLib", "EcritureNum", "EcritureDate", "CompteNum", "CompteLib", "CompAuxNum", "CompAuxLib", "PieceRef", "PieceDate", "EcritureLib", "Debit", "Credit", "EcritureLet", "DateLet", "ValidDate", "Montantdevise", "Idevise"];
const FM_SOFT = "FEC (tous logiciels), Sage, Cegid, EBP, ACD, Quadra, Pennylane, Tiime, Excel / CSV";
const fmModels = () => { try { return JSON.parse(localStorage.getItem("sc:fecModels") || "{}"); } catch (e) { return {}; } };
const fmSaveModels = m => { try { localStorage.setItem("sc:fecModels", JSON.stringify(m)); } catch (e) { } };
const fmH = h => bkN(h).replace(/[°º]/g, "").replace(/[_:]/g, " ").replace(/\s+/g, " ").trim();
const fmSig = H => H.map(fmH).filter(Boolean).join("|");
/* --- modèles à télécharger --- */
function fmTplSheets() { const y = new Date().getFullYear();
  const fec = [{ style: "head", cells: FM_FECH }, { cells: ["VT", "Ventes", "VT000001", y + "0115", "411000", "Clients", "CDUPONT", "Dupont SA", "F2026-001", y + "0115", "Facture F2026-001 Dupont", "1200,00", "0,00", "", "", y + "0131", "", ""] }, { cells: ["VT", "Ventes", "VT000001", y + "0115", "706000", "Prestations de services", "", "", "F2026-001", y + "0115", "Facture F2026-001 Dupont", "0,00", "1000,00", "", "", y + "0131", "", ""] }, { cells: ["VT", "Ventes", "VT000001", y + "0115", "445711", "TVA collectée 20 %", "", "", "F2026-001", y + "0115", "Facture F2026-001 Dupont", "0,00", "200,00", "", "", y + "0131", "", ""] }];
  const simple = [{ style: "head", cells: ["Journal", "Date", "N° pièce", "Compte", "Compte tiers", "Libellé", "Débit", "Crédit"] },
    { cells: ["VT", "15/01/" + y, "F2026-001", "411000", "CDUPONT", "Facture Dupont", "1200,00", ""] }, { cells: ["VT", "15/01/" + y, "F2026-001", "706000", "", "Facture Dupont", "", "1000,00"] }, { cells: ["VT", "15/01/" + y, "F2026-001", "445711", "", "Facture Dupont", "", "200,00"] },
    { cells: ["HA", "18/01/" + y, "FA-778", "606400", "", "Fournitures bureau", "150,00", ""] }, { cells: ["HA", "18/01/" + y, "FA-778", "445660", "", "Fournitures bureau", "30,00", ""] }, { cells: ["HA", "18/01/" + y, "FA-778", "401000", "FBUREAU", "Fournitures bureau", "", "180,00"] },
    { cells: ["BQ", "31/01/" + y, "REL01", "512000", "", "Règlement Dupont", "1200,00", ""] }, { cells: ["BQ", "31/01/" + y, "REL01", "411000", "CDUPONT", "Règlement Dupont", "", "1200,00"] }];
  const ms = [{ style: "head", cells: ["Journal", "Date", "N° écriture", "Compte", "Libellé", "Montant", "Sens"] }, { cells: ["OD", "31/12/" + y, "1", "681100", "Dotation aux amortissements", "2500,00", "D"] }, { cells: ["OD", "31/12/" + y, "1", "281830", "Dotation aux amortissements", "2500,00", "C"] }];
  const help = [{ style: "title", cells: ["Import d'écritures dans Speedix"] }, { cells: ["Formats acceptés : FEC (.txt, tabulation ou |), CSV / TXT (; , ou tabulation), Excel .xlsx / .xls, OpenDocument .ods."] }, { cells: ["Logiciels d'origine : " + FM_SOFT + ". Le plus simple : exportez le FEC de l'ancien logiciel, il est reconnu tel quel."] }, { cells: ["Colonnes obligatoires : journal, date, compte, libellé, et soit Débit / Crédit, soit Montant (signé, ou avec une colonne Sens D / C)."] }, { cells: ["Une écriture = toutes les lignes de même n° d'écriture ; sans ce numéro, Speedix regroupe par journal + date + n° de pièce, ou par équilibre (lignes successives jusqu'à débit = crédit)."] }, { cells: ["Dates : JJ/MM/AAAA, AAAA-MM-JJ ou AAAAMMJJ. Montants : virgule ou point décimal, sans symbole €."] }, { cells: ["Comptes de tiers : compte collectif (411000, 401000…) + code du tiers dans « Compte tiers » ; les tiers sont créés à l'import."] }, { cells: ["Chaque écriture doit être équilibrée : Speedix le contrôle avant l'import et signale les lignes en anomalie."] }];
  return [{ name: "Modèle simplifié", rows: simple }, { name: "FEC réglementaire", rows: fec }, { name: "Montant et sens", rows: ms }, { name: "Mode d'emploi", rows: help }]; }
/* --- lecture d'un fichier --- */
async function fmRead(file) { const bytes = new Uint8Array(await file.arrayBuffer()); const txt = !(latin1(bytes.subarray(0, 2)) === "PK" || (bytes[0] === 0xD0 && bytes[1] === 0xCF));
  if (txt) { const t = fecDecode(bytes.buffer); const first = t.split(/\r?\n/)[0] || ""; if (/journalcode/i.test(first) && /ecriturenum/i.test(first) && /comptenum/i.test(first)) return { fec: t }; const sep = /\t/.test(first) ? "\t" : first.split("|").length > first.split(";").length ? "|" : null; if (sep) return { book: [{ name: file.name, rows: t.split(/\r?\n/).filter(r => r.trim()).map(r => r.split(sep).map(x => x.replace(/^"|"$/g, "").trim())) }] }; return { book: [{ name: file.name, rows: readCSVRows(t) }] }; }
  return { book: await bkReadBook(bytes, file.name) }; }
function fmGuessHead(rows) { let best = 0, bs = -1; for (let i = 0; i < Math.min(rows.length, 25); i++) { const H = (rows[i] || []).map(fmH); const sc = FM_F.filter(([, , re]) => H.some(h => h && re.test(h))).length; if (sc > bs) { bs = sc; best = i; } } return best; }
function fmGuess(rows, head) { const H = (rows[head] || []).map(fmH); const map = {}; FM_F.forEach(([k, , re]) => { const i = H.findIndex((h, j) => h && re.test(h) && !Object.values(map).includes(j)); if (i >= 0) map[k] = i; }); return map; }
function fmAmt(v) { if (typeof v === "number") return Math.round(v * 100); let s = String(v ?? "").trim().replace(/[€\s  ]|EUR/gi, ""); if (!s) return 0; let neg = false; if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); } if (/-$/.test(s)) { neg = true; s = s.slice(0, -1); } if (/^-/.test(s)) { neg = !neg; s = s.slice(1); } if (/,\d{1,2}$/.test(s)) s = s.replace(/\./g, "").replace(",", "."); else s = s.replace(/,/g, ""); const n = Math.round(parseFloat(s) * 100); return isFinite(n) ? (neg ? -n : n) : NaN; }
/* conversion en écritures (texte FEC standard) + contrôles */
function fmConvert(rows, head, map, o) { const g = (r, k) => map[k] != null && map[k] >= 0 ? r[map[k]] : ""; const out = [], err = []; const pad = n => String(n).padStart(6, "0");
  const L = []; rows.slice(head + 1).forEach((r, i) => { const cpt = String(g(r, "CompteNum") ?? "").trim(); let d = 0, c = 0;
    if (map.Debit != null || map.Credit != null) { d = fmAmt(g(r, "Debit")); c = fmAmt(g(r, "Credit")); } else if (map.Montant != null) { const m = fmAmt(g(r, "Montant")); const s = bkN(g(r, "Sens")); if (map.Sens != null && s) { if (/^(c|cr|credit|-)/.test(s)) c = Math.abs(m); else d = Math.abs(m); } else if (m < 0) c = -m; else d = m; }
    if (!cpt && !d && !c) return; if (isNaN(d) || isNaN(c)) { err.push("Ligne " + (head + i + 2) + " : montant illisible"); return; } if (d < 0) { c -= d; d = 0; } if (c < 0) { d -= c; c = 0; }
    const date = bkDate(g(r, "EcritureDate")); if (!date) { err.push("Ligne " + (head + i + 2) + " : date illisible (« " + g(r, "EcritureDate") + " »)"); return; } if (!cpt) { err.push("Ligne " + (head + i + 2) + " : compte manquant"); return; }
    L.push({ j: String(g(r, "JournalCode") || o.jdef || "OD").trim().toUpperCase().slice(0, 8), jl: g(r, "JournalLib"), n: String(g(r, "EcritureNum") || "").trim(), date, cpt: cpt.replace(/\s/g, ""), cl: g(r, "CompteLib"), aux: String(g(r, "CompAuxNum") || "").trim(), al: g(r, "CompAuxLib"), pc: String(g(r, "PieceRef") || "").trim(), pd: bkDate(g(r, "PieceDate")) || date, lib: String(g(r, "EcritureLib") || "").trim(), d, c, let: g(r, "EcritureLet"), dl: bkDate(g(r, "DateLet")), vd: bkDate(g(r, "ValidDate")) }); });
  /* regroupement */ const grp = o.group === "auto" ? (map.EcritureNum != null ? "num" : map.PieceRef != null ? "jdp" : "bal") : o.group; let k = 0, run = 0, cur = null;
  L.forEach(x => { let key; if (grp === "num") key = x.j + "|" + x.n; else if (grp === "jdp") key = x.j + "|" + x.date + "|" + x.pc; else { if (!cur || run === 0 || cur.j !== x.j) { k++; cur = { j: x.j }; run = 0; } key = "B" + k; run += x.d - x.c; } x.key = key; });
  const E2 = new Map(); L.forEach(x => { if (!E2.has(x.key)) E2.set(x.key, []); E2.get(x.key).push(x); }); const nums = {}; let unb = 0;
  const f2 = v => (v / 100).toFixed(2).replace(".", ","); const d8 = s => s ? s.replace(/-/g, "") : "";
  const lines = [FM_FECH.join("\t")]; for (const [key, G] of E2) { const s = G.reduce((a, x) => a + x.d - x.c, 0); if (s) { unb++; if (err.length < 30) err.push("Écriture déséquilibrée : " + G[0].j + " du " + frDate(G[0].date) + (G[0].pc ? " pièce " + G[0].pc : "") + " (écart " + eur(Math.abs(s)) + ")"); }
    const j = G[0].j; nums[j] = (nums[j] || 0) + 1; const num = G[0].n || (j + pad(nums[j]));
    G.forEach(x => lines.push([j, x.jl || "", num, d8(G[0].date), x.cpt, x.cl || "", x.aux, x.al || "", x.pc || num, d8(x.pd), (x.lib || G[0].lib || "Écriture importée").replace(/[\t\r\n]/g, " "), f2(x.d), f2(x.c), x.let || "", d8(x.dl), o.keepValid && x.vd ? d8(x.vd) : "", "", ""].map(v => String(v ?? "").replace(/\t/g, " ")).join("\t"))); }
  return { text: lines.join("\r\n"), n: E2.size, nl: L.length, unb, err, grp }; }
/* --- fenêtre de correspondance --- */
const _rmFM = renderModal; renderModal = function () { const M = UI.modal; if (!M || M.type !== "fecMap") return _rmFM.apply(this, arguments);
  const rows = M.book[M.si].rows; const H = rows[M.head] || []; const cv = fmConvert(rows, M.head, M.map, M.o); M.cv = cv; const ncol = Math.max(...rows.slice(M.head, M.head + 8).map(r => r.length), 0);
  const col = k => `<select class="in sm" data-ch="fmMapF" data-f="${k}"><option value="-1">—</option>${Array.from({ length: ncol }, (_, i) => `<option value="${i}" ${M.map[k] === i ? "selected" : ""}>${esc(String(H[i] ?? "Colonne " + (i + 1)).slice(0, 40)) || "Colonne " + (i + 1)}</option>`).join("")}</select>`;
  const need = FM_F.filter(f => f[3]).filter(([k]) => M.map[k] == null || M.map[k] < 0); const amtOk = (M.map.Debit >= 0 || M.map.Credit >= 0 || M.map.Montant >= 0);
  const body = `<div class="fm-top">${M.book.length > 1 ? `<label>Feuille <select class="in sm" data-ch="fmSheet">${M.book.map((s, i) => `<option value="${i}" ${i === M.si ? "selected" : ""}>${esc(s.name)}</option>`).join("")}</select></label>` : ""}<label>Ligne des titres <select class="in sm" data-ch="fmHead">${rows.slice(0, 25).map((r, i) => `<option value="${i}" ${i === M.head ? "selected" : ""}>${i + 1} : ${esc(r.filter(Boolean).slice(0, 4).join(" · ").slice(0, 60))}</option>`).join("")}</select></label><label>Regrouper les lignes <select class="in sm" data-ch="fmOpt" data-f="group">${[["auto", "Automatique"], ["num", "Par n° d'écriture"], ["jdp", "Par journal + date + pièce"], ["bal", "Par équilibre (débit = crédit)"]].map(([v, l]) => `<option value="${v}" ${M.o.group === v ? "selected" : ""}>${l}</option>`).join("")}</select></label><label>Journal par défaut <input class="in sm" style="width:70px" value="${esc(M.o.jdef || "OD")}" data-ch="fmOpt" data-f="jdef"></label>${M.model ? `<span class="pill ok">Modèle « ${esc(M.model)} » appliqué</span>` : ""}</div>
    <div class="fm-grid">${FM_F.map(([k, lib, , req]) => `<label class="${req && !(M.map[k] >= 0) ? "need" : M.map[k] >= 0 ? "ok" : ""}"><span>${esc(lib)}${req ? " *" : ""}</span>${col(k)}</label>`).join("")}</div>
    <div class="fm-chk ${cv.err.length || need.length || !amtOk ? "ko" : "ok"}"><b>${need.length ? "Colonnes obligatoires à indiquer : " + need.map(f => f[1]).join(", ") : !amtOk ? "Indiquez Débit / Crédit ou Montant" : cv.unb || cv.err.length ? "⚠ " + cv.n + " écriture(s), " + cv.nl + " ligne(s) · " + cv.err.length + " point(s) à vérifier" : "✓ " + cv.n + " écriture(s) équilibrée(s), " + cv.nl + " ligne(s) prêtes à importer"}</b>${cv.err.length ? `<ul>${cv.err.slice(0, 8).map(e => `<li>${esc(e)}</li>`).join("")}${cv.err.length > 8 ? `<li>… et ${cv.err.length - 8} autre(s)</li>` : ""}</ul>` : ""}<small>Regroupement utilisé : ${{ num: "n° d'écriture", jdp: "journal + date + pièce", bal: "équilibre des lignes" }[cv.grp]}.</small></div>
    <div class="tw" style="max-height:200px;overflow:auto"><table class="t small"><thead><tr>${H.slice(0, ncol).map((h, i) => `<th>${esc(String(h ?? "")) || "Col. " + (i + 1)}${Object.entries(M.map).filter(([, v]) => v === i).map(([k]) => `<br><span class="pill n">${esc((FM_F.find(f => f[0] === k) || [0, k])[1])}</span>`).join("")}</th>`).join("")}</tr></thead><tbody>${rows.slice(M.head + 1, M.head + 7).map(r => `<tr>${Array.from({ length: ncol }, (_, i) => `<td>${esc(String(r[i] ?? ""))}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
    <label class="chk" style="margin-top:8px"><input type="checkbox" data-ch="fmSave" ${M.save ? "checked" : ""}> Enregistrer comme modèle d'import <input class="in sm" style="width:220px" placeholder="Nom du modèle (ex. Export Sage)" value="${esc(M.mname || "")}" data-ch="fmName"></label>`;
  return modalFrame("Import d'écritures · « " + esc(M.nom) + " »", body, `<button class="btn" data-act="closeModal">Annuler</button><button class="btn pri" data-act="fmGo" ${need.length || !amtOk || !cv.n ? "disabled" : ""}>${cv.unb ? "Continuer malgré les écarts" : "Continuer"} → contrôle final</button>`, true); };
Object.assign(CHG, {
  fmFile: async el => { const f = el.files && el.files[0]; el.value = ""; if (!f) return; UI.fdlName = f.name; let R; try { R = await fmRead(f); } catch (e) { toast("Lecture impossible : " + (e.message || e)); return; }
    const forced = UI.sub.fec && UI.sub.fec.model; if (R.fec && (!forced || forced === "auto" || forced === "fec")) { try { const p = parseFEC(R.fec); if (!p.ecr.length) throw new Error("Aucune écriture trouvée."); openModal({ type: "fecImport", p }); } catch (e) { toast("Import impossible : " + e.message); } return; }
    const book = R.book || [{ name: f.name, rows: R.fec.split(/\r?\n/).filter(Boolean).map(r => r.split(/\t|\|/)) }]; const si = Math.max(0, book.findIndex(s => s.rows.length > 1)); const rows = book[si].rows; const head = fmGuessHead(rows);
    const M = { type: "fecMap", nom: f.name, book, si, head, map: fmGuess(rows, head), o: { group: "auto", jdef: "OD" }, save: false, mname: "" };
    const lib = fmModels(); const sig = fmSig(rows[head] || []); const pick = forced && lib[forced] ? lib[forced] : Object.values(lib).find(m => m.sig === sig); if (pick) { M.map = Object.assign({}, pick.map); M.o = Object.assign({}, M.o, pick.o); M.model = pick.nom; }
    else if (forced === "ms") M.o.group = "num"; openModal(M); },
  fmMapF: el => { const M = UI.modal; const v = +el.value; M.map[el.dataset.f] = v; if (v >= 0) Object.keys(M.map).forEach(k => { if (k !== el.dataset.f && M.map[k] === v) M.map[k] = -1; }); render(); },
  fmSheet: el => { const M = UI.modal; M.si = +el.value; M.head = fmGuessHead(M.book[M.si].rows); M.map = fmGuess(M.book[M.si].rows, M.head); render(); },
  fmHead: el => { const M = UI.modal; M.head = +el.value; M.map = fmGuess(M.book[M.si].rows, M.head); render(); },
  fmOpt: el => { UI.modal.o[el.dataset.f] = el.value; render(); },
  fmSave: el => { UI.modal.save = el.checked; }, fmName: el => { UI.modal.mname = el.value; },
  fmModel: el => { (UI.sub.fec ||= { sep: "\t" }).model = el.value; render(); }
});
Object.assign(ACT, {
  fmGo: () => { const M = UI.modal; const cv = M.cv || fmConvert(M.book[M.si].rows, M.head, M.map, M.o);
    if (M.save) { const lib = fmModels(); const id = "m" + Date.now().toString(36); lib[id] = { nom: M.mname || M.nom.replace(/\.[^.]+$/, ""), sig: fmSig(M.book[M.si].rows[M.head] || []), map: Object.assign({}, M.map), o: Object.assign({}, M.o), date: todayISO() }; fmSaveModels(lib); toast("Modèle « " + lib[id].nom + " » enregistré : il sera appliqué aux prochains fichiers de même format."); }
    try { const p = parseFEC(cv.text); if (!p.ecr.length) throw new Error("Aucune écriture."); openModal({ type: "fecImport", p }); } catch (e) { toast("Import impossible : " + e.message); } },
  fmTplX: () => deliverFile("Modeles_import_ecritures_Speedix.xlsx", buildXLSX(fmTplSheets()), "xlsx", null, { cat: "Modèles", lib: "Modèles d'import d'écritures (FEC)" }),
  fmTplFec: () => { const sh = fmTplSheets()[1].rows.map(r => r.cells.join("\t")).join("\r\n"); deliverFile("Modele_FEC_Speedix.txt", new TextEncoder().encode(sh), "txt", null, { cat: "Modèles", lib: "Modèle FEC (18 colonnes)" }); },
  fmTplCsv: () => { const sh = "﻿" + fmTplSheets()[0].rows.map(r => r.cells.join(";")).join("\r\n"); deliverFile("Modele_import_ecritures_Speedix.csv", new TextEncoder().encode(sh), "csv", null, { cat: "Modèles", lib: "Modèle d'import CSV" }); },
  fmDel: el => { const lib = fmModels(); const n = (lib[el.dataset.k] || {}).nom; delete lib[el.dataset.k]; fmSaveModels(lib); if ((UI.sub.fec || {}).model === el.dataset.k) UI.sub.fec.model = "auto"; toast("Modèle « " + n + " » supprimé."); render(); }
});
/* panneau « Importer » de l'écran FEC */
(function () { const _v = VIEWS.fec; VIEWS.fec = function () { let h = _v.apply(this, arguments); const st = UI.sub.fec ||= { sep: "\t" }; const lib = fmModels(); const sel = st.model || "auto";
  const panel = `<div class="panel"><div class="panel-h"><h2>Importer des écritures</h2><span class="small muted">FEC, Excel, CSV</span></div><div class="panel-b fm-pan">
    <p class="small" style="margin-top:0">Reprenez l'historique d'un autre logiciel (${esc(FM_SOFT)}) : écritures, journaux, comptes et tiers sont recréés, avec contrôle de l'équilibre avant l'import.</p>
    <div class="fm-tpl"><b>📥 Modèles à télécharger</b><div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn sm" data-act="fmTplX" title="Modèle simplifié, FEC réglementaire, Montant et sens, mode d'emploi">Modèles Excel (.xlsx)</button><button class="btn sm" data-act="fmTplCsv">Modèle simplifié (.csv)</button><button class="btn sm" data-act="fmTplFec">FEC vierge 18 colonnes (.txt)</button></div></div>
    <label class="fm-sel"><span>Modèle d'import</span><select class="in sm" data-ch="fmModel"><option value="auto" ${sel === "auto" ? "selected" : ""}>Automatique (reconnaissance des colonnes)</option><option value="fec" ${sel === "fec" ? "selected" : ""}>FEC réglementaire (A47 A-1)</option><option value="simple" ${sel === "simple" ? "selected" : ""}>Modèle simplifié Speedix (Excel / CSV)</option><option value="ms" ${sel === "ms" ? "selected" : ""}>Montant + sens D/C</option>${Object.entries(lib).length ? `<optgroup label="Mes modèles">${Object.entries(lib).map(([k, m]) => `<option value="${esc(k)}" ${sel === k ? "selected" : ""}>${esc(m.nom)}</option>`).join("")}</optgroup>` : ""}</select></label>
    <label class="fm-drop"><input type="file" hidden accept=".txt,.csv,.tsv,.xlsx,.xls,.xlsm,.ods,text/plain,text/csv" data-ch="fmFile"><span>📄</span><div><b>Choisir le fichier d'écritures</b><small>.txt, .csv, .xlsx, .xls, .ods · colonnes reconnues automatiquement, correspondance modifiable</small></div><span class="btn sm pri">Parcourir</span></label>
    ${Object.keys(lib).length ? `<div class="fm-mine"><b>Mes modèles</b>${Object.entries(lib).map(([k, m]) => `<span class="fm-chip">${esc(m.nom)} <small>${esc(m.date ? frDate(m.date) : "")}</small><button class="bq-x" data-act="fmDel" data-k="${esc(k)}" title="Supprimer ce modèle">✕</button></span>`).join("")}</div>` : ""}</div></div>`;
  const a = h.indexOf('<div class="panel"><div class="panel-h"><h2>Importer un FEC</h2>'); if (a < 0) return h + panel; const b = h.indexOf('data-ch="fecFile"></div></div>', a); if (b < 0) return h; return h.slice(0, a) + panel + h.slice(b + 'data-ch="fecFile"></div></div>'.length); }; })();
document.head.appendChild(Object.assign(document.createElement("style"), { textContent: `
.fm-pan{display:flex;flex-direction:column;gap:10px}.fm-tpl{display:flex;flex-direction:column;gap:6px;background:#F3FBF9;border:1px solid #DCEFEA;border-radius:12px;padding:10px}.fm-sel{display:flex;gap:8px;align-items:center;font-size:13px}.fm-sel select{flex:1}
.fm-drop{display:flex;align-items:center;gap:12px;padding:12px 14px;border:1.5px dashed rgba(20,116,109,.45);border-radius:14px;cursor:pointer;background:linear-gradient(135deg,rgba(20,116,109,.05),rgba(79,70,229,.04))}.fm-drop>div{flex:1;display:flex;flex-direction:column}.fm-drop small{color:#64748B}.fm-drop>span:first-of-type{font-size:22px}
.fm-mine{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:12.5px}.fm-chip{background:#fff;border:1px solid #E2E8F0;border-radius:999px;padding:3px 6px 3px 10px;display:inline-flex;gap:4px;align-items:center}.fm-chip small{color:#94A3B8}
.fm-top{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;margin-bottom:10px;font-size:13px}.fm-top label{display:flex;gap:6px;align-items:center}
.fm-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px 12px}.fm-grid label{display:flex;flex-direction:column;gap:2px;font-size:12px;color:#475569}.fm-grid label.need span{color:#B91C1C;font-weight:700}.fm-grid label.ok span{color:#0F5D57;font-weight:600}
.fm-chk{margin:10px 0;padding:9px 12px;border-radius:12px;font-size:13px}.fm-chk.ok{background:#ECFDF5;border:1px solid #A7F3D0}.fm-chk.ko{background:#FFF7ED;border:1px solid #FED7AA}.fm-chk ul{margin:4px 0;padding-left:18px;font-size:12px}.fm-chk small{display:block;color:#64748B}
@media (max-width:800px){.fm-grid{grid-template-columns:1fr 1fr}}
` }));
