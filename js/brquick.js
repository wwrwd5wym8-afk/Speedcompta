/* ============================================================
   Balance de révision — saisie rapide sans quitter la balance
   Une petite fenêtre flottante (réductible en pastille) pour passer, depuis le compte
   sélectionné : une écriture oubliée ou une écriture d'inventaire (charges à payer, produits
   à recevoir, charges et produits constatés d'avance, dépréciation de créance, écart de
   caisse…). Contrepartie proposée, montant unique ou lignes libres, équilibre en direct,
   impact sur le solde du compte, extourne automatique à l'ouverture de l'exercice suivant,
   enregistrement en brouillard ou validation, annulation immédiate.
   Ouverture : bouton « ＋ Écriture » de la balance et des mouvements, « ＋ » au survol d'une
   ligne de la balance, ou touche E. Réglage : Paramètres de la balance (Oui / Non).
   ============================================================ */
const BQ_TPL = {
  oubli: { l: "Écriture oubliée", ic: "✍️", j: "OD", lib: "", free: 1 },
  cap: { l: "Charge à payer", ic: "⏳", j: "OD", lib: "Charge à payer", cp: "408100", sens: "D", inv: 1, hint: "Facture non parvenue : charge en débit, 408 « Fournisseurs - factures non parvenues » au crédit." },
  par: { l: "Produit à recevoir", ic: "📥", j: "OD", lib: "Produit à recevoir", cp: "418100", sens: "C", inv: 1, hint: "Facture à établir : 418 « Clients - factures à établir » au débit, produit au crédit." },
  cca: { l: "Charge constatée d'avance", ic: "⏩", j: "OD", lib: "Charge constatée d'avance", cp: "486000", sens: "C", inv: 1, hint: "Part de la charge qui concerne l'exercice suivant : 486 au débit, charge au crédit." },
  pca: { l: "Produit constaté d'avance", ic: "⏪", j: "OD", lib: "Produit constaté d'avance", cp: "487000", sens: "D", inv: 1, hint: "Part du produit qui concerne l'exercice suivant : produit au débit, 487 au crédit." },
  dep: { l: "Dépréciation de créance", ic: "📉", j: "OD", lib: "Dépréciation créance douteuse", cp: "681700", sens: "C", inv: 0, hint: "Dotation 6817 au débit, 491 « Dépréciation des comptes clients » au crédit (montant HT de la créance)." },
  int: { l: "Intérêts courus", ic: "🏦", j: "OD", lib: "Intérêts courus à payer", cp: "168800", sens: "D", inv: 1, hint: "Intérêts de l'emprunt courus non échus : 6611 au débit, 1688 au crédit." }
};
const bqUI = () => UI.bq ||= { open: false, min: false, t: "oubli", rows: [], amt: "", date: "", jr: "OD", piece: "", lib: "", ext: true, keep: false, last: null };
const bqOn = () => { try { return !(S && S.brq === "0"); } catch (e) { return true; } };
function bqSel() { try { const st = brState(); const k = st.sel || ""; if (!k) return null; if (k.startsWith("T:")) { const code = k.slice(2); const t = tiersBy(code); return t ? { compte: t.collectif || "411000", aux: code, lib: t.nom } : null; } return { compte: k, aux: "", lib: accLib(k) || "" }; } catch (e) { return null; } }
function bqDateDef(t) { const ex = exCur(); if (BQ_TPL[t] && (BQ_TPL[t].inv || t === "dep")) return ex.fin; const d = todayISO(); return d < ex.debut ? ex.debut : d > ex.fin ? ex.fin : d; }
function bqInit(t) { const u = bqUI(); const T = BQ_TPL[t] || BQ_TPL.oubli; const s = bqSel(); u.t = t; u.jr = T.j; u.date = bqDateDef(t); u.lib = T.lib || (s ? s.lib : ""); u.amt = ""; u.ext = !!T.inv;
  if (T.free) u.rows = [{ c: s ? s.compte : "", a: s ? s.aux : "", d: "", k: "" }, { c: "", a: "", d: "", k: "" }];
  else { if (t === "dep") { u.rows = [{ c: "681700", a: "", d: "", k: "" }, { c: "491100", a: "", d: "", k: "" }]; return; } if (t === "int") { u.rows = [{ c: "661100", a: "", d: "", k: "" }, { c: "168800", a: "", d: "", k: "" }]; return; }
    const need = { cap: /^6/, cca: /^6/, par: /^7/, pca: /^7/ }[t]; const okSel = s && (!need || need.test(s.compte)); const main = { c: okSel ? s.compte : "", a: okSel ? s.aux : "", d: "", k: "" }, cp = { c: T.cp, a: "", d: "", k: "" }; u.rows = T.sens === "D" ? [main, cp] : [cp, main]; } }
const bqN = v => { const x = parseAmt(String(v || "").replace(/\s/g, "")); return isNaN(x) ? 0 : Math.round(Math.abs(x)); };
/* lignes effectives : en modèle, le montant unique alimente débit (ligne 1) et crédit (ligne 2) */
function bqLines() { const u = bqUI(); const T = BQ_TPL[u.t] || {}; if (!T.free) { const m = bqN(u.amt); return [[u.rows[0].c, u.rows[0].a, u.lib, m, 0], [u.rows[1].c, u.rows[1].a, u.lib, 0, m]]; } return u.rows.map(r => [r.c, r.a, u.lib, bqN(r.d), bqN(r.k)]); }
function bqTot() { const L = bqLines(); const d = L.reduce((a, x) => a + x[3], 0), c = L.reduce((a, x) => a + x[4], 0); return { d, c, ok: d === c && d > 0 && L.filter(x => x[3] || x[4]).every(x => x[0]) }; }
function bqSolde(compte, aux) { const ex = exCur(); let s = 0; for (const e of E) { if (e.del || e.date < ex.debut || e.date > ex.fin) continue; for (const l of e.lignes) if (l.compte === compte && (!aux || l.aux === aux)) s += l.debit - l.credit; } return s; }
function bqPanel() { if (UI.view !== "balrev" || !bqOn()) return ""; const u = bqUI(); const ex = exCur(); const sel = bqSel();
  if (!u.open) return `<button class="bq-fab" data-act="bqOpen" title="Ajouter une écriture sans quitter la balance (touche E)">＋ <span>Écriture</span></button>`;
  const T = BQ_TPL[u.t]; const tot = bqTot(); const lock = ex.cloture; const werr = canWriteAt(u.date || ex.fin); const fut = (u.date || "") > todayISO();
  if (u.min) return `<button class="bq-pill" data-act="bqMax">✍️ ${esc(T.l)} ${tot.d ? "· " + eur(tot.d) : ""} <b>${tot.ok ? "✓" : "…"}</b></button>`;
  const L = bqLines(); const tgt = sel ? L.find(x => x[0] === sel.compte && (!sel.aux || x[1] === sel.aux)) : null; const s0 = sel ? bqSolde(sel.compte, sel.aux) : 0; const s1 = tgt ? s0 + tgt[3] - tgt[4] : s0;
  const acc = allAccounts(); const dl = `<datalist id="bqAcc">${acc.slice(0, 4000).map(a => `<option value="${esc(a.num)}">${esc(a.lib)}</option>`).join("")}</datalist>`;
  const row = (r, i) => `<div class="bq-ln"><input class="in mono" list="bqAcc" value="${esc(r.c)}" placeholder="Compte" data-ch="bqR" data-i="${i}" data-f="c"><span class="bq-al" title="${esc(accLib(r.c) || "")}">${esc(accLib(r.c) || (r.c ? "Compte à créer" : ""))}${r.a ? " · " + esc(r.a) : ""}</span>${T.free ? `<input class="in num" value="${esc(r.d)}" placeholder="Débit" data-ch="bqR" data-i="${i}" data-f="d"><input class="in num" value="${esc(r.k)}" placeholder="Crédit" data-ch="bqR" data-i="${i}" data-f="k">${u.rows.length > 2 ? `<button class="bq-x" data-act="bqDelR" data-i="${i}" title="Retirer la ligne">✕</button>` : "<i></i>"}` : `<b class="bq-sens">${i === 0 ? "Débit" : "Crédit"}</b>`}</div>`;
  return `<div class="bq-win" role="dialog" aria-label="Saisie rapide">${dl}
    <div class="bq-h"><b>✍️ Saisie rapide</b><span class="bq-ctx">${sel ? "Compte " + esc(sel.aux || sel.compte) + " · " + esc(sel.lib) : "Sélectionnez un compte dans la balance"}</span><button class="bq-ib" data-act="bqMin" title="Réduire">—</button><button class="bq-ib" data-act="bqClose" title="Fermer (Échap)">✕</button></div>
    <div class="bq-tpl">${Object.entries(BQ_TPL).map(([k, x]) => `<button class="${u.t === k ? "on" : ""}" data-act="bqT" data-v="${k}" title="${esc(x.hint || "Écriture libre sur plusieurs lignes")}">${x.ic} ${esc(x.l)}</button>`).join("")}</div>
    ${T.hint ? `<div class="bq-hint">${esc(T.hint)}</div>` : ""}
    <div class="bq-g"><label><span>Date</span><input class="in" type="date" value="${esc(u.date)}" min="${ex.debut}" max="${ex.fin}" data-ch="bqF" data-f="date"></label><label><span>Journal</span><select class="in" data-ch="bqF" data-f="jr">${S.journaux.map(j => `<option value="${esc(j.code)}" ${j.code === u.jr ? "selected" : ""}>${esc(j.code)} · ${esc(j.lib)}</option>`).join("")}</select></label><label><span>Pièce</span><input class="in" value="${esc(u.piece)}" placeholder="auto" data-ch="bqF" data-f="piece"></label></div>
    <label class="bq-lib"><span>Libellé</span><input class="in" value="${esc(u.lib)}" placeholder="Ex. : facture EDF décembre non parvenue" data-ch="bqF" data-f="lib"></label>
    ${T.free ? "" : `<label class="bq-amt"><span>Montant</span><input class="in num" id="bqAmt" value="${esc(u.amt)}" placeholder="0,00" data-ch="bqF" data-f="amt"></label>`}
    <div class="bq-lines">${u.rows.map(row).join("")}${T.free ? `<div class="row" style="gap:6px"><button class="lnk sm" data-act="bqAddR">+ Ligne</button><button class="lnk sm" data-act="bqBal">⚖ Équilibrer la dernière ligne</button></div>` : ""}</div>
    <div class="bq-st"><span class="${tot.ok ? "ok" : "ko"}">${tot.ok ? "✓ Équilibrée" : tot.d || tot.c ? "Écart " + eur(tot.d - tot.c) : "Saisissez un montant"}</span><span>Débit <b>${eur(tot.d)}</b> · Crédit <b>${eur(tot.c)}</b></span>${sel && tgt ? `<span class="bq-imp">Solde ${esc(sel.aux || sel.compte)} : ${eur(s0)} → <b>${eur(s1)}</b></span>` : ""}</div>
    ${T.inv ? `<label class="bq-ext"><input type="checkbox" data-ch="bqF" data-f="ext" ${u.ext ? "checked" : ""}> Extourner au 1er jour de l'exercice suivant ${S.exercices.some(x => x.debut === addDays(ex.fin, 1)) ? "" : "<small>(dès sa création)</small>"}</label>` : ""}
    ${lock || werr ? `<div class="bq-warn">${esc(lock ? "Exercice clôturé : saisie impossible." : werr)}</div>` : ""}
    <div class="bq-f"><label class="bq-keep"><input type="checkbox" data-ch="bqF" data-f="keep" ${u.keep ? "checked" : ""}> Enchaîner</label><span style="flex:1"></span><button class="btn sm" data-act="bqSave" data-v="0" ${tot.ok && !lock && !werr ? "" : "disabled"}>Enregistrer en brouillard</button><button class="btn sm pri" data-act="bqSave" data-v="1" ${tot.ok && !lock && !werr && !fut ? "" : "disabled"} title="${fut ? "Validable à partir du " + frDate(u.date) + " (date de validation postérieure à la date de l'écriture)" : "Valider : écriture numérotée et définitive"}">Enregistrer et valider</button></div></div>`; }

function bqPiece(t) { const p = t === "oubli" ? "OD" : "INV"; const n = E.filter(e => String(e.piece || "").startsWith(p + "-")).length + 1; return p + "-" + String(n).padStart(3, "0"); }
Object.assign(ACT, {
  bqOpen: () => { const u = bqUI(); u.open = true; u.min = false; bqInit(u.t || "oubli"); render(); setTimeout(() => { const i = document.querySelector(".bq-win #bqAmt") || document.querySelector(".bq-win .bq-ln input"); if (i) i.focus(); }, 40); },
  bqRow: (el, ev) => { if (ev) ev.stopPropagation(); const st = brState(); st.sel = el.dataset.k; ACT.bqOpen(); },
  bqClose: () => { bqUI().open = false; render(); },
  bqMin: () => { bqUI().min = true; render(); },
  bqMax: () => { bqUI().min = false; render(); },
  bqT: el => { bqInit(el.dataset.v); render(); },
  bqAddR: () => { bqUI().rows.push({ c: "", a: "", d: "", k: "" }); render(); },
  bqDelR: el => { bqUI().rows.splice(+el.dataset.i, 1); render(); },
  bqBal: () => { const u = bqUI(); const L = u.rows; const last = L[L.length - 1]; const d = L.slice(0, -1).reduce((a, r) => a + bqN(r.d) - bqN(r.k), 0); last.d = d < 0 ? toIn(-d) : ""; last.k = d > 0 ? toIn(d) : ""; render(); },
  bqSave: el => { const u = bqUI(); const ex = exCur(); const tot = bqTot(); if (!tot.ok) return; const w = canWriteAt(u.date); if (w) { toast(w); return; }
    const L = bqLines().filter(x => x[3] || x[4]); L.forEach(x => { if (x[0] && !accLib(x[0])) { (S.comptes ||= {})[x[0]] = x[2] || "Compte créé en révision"; } });
    const e = mkEcr({ journal: u.jr, date: u.date, piece: u.piece || bqPiece(u.t), libelle: u.lib || (BQ_TPL[u.t] || {}).l, lignes: L, tag: u.t === "oubli" ? "" : "INV" }); e.src = "revision"; addEcr(e); const ids = [e.id];
    if (el.dataset.v === "1" && typeof gValidList === "function") gValidList([e], ex);
    if ((BQ_TPL[u.t] || {}).inv && u.ext) { const nx = S.exercices.find(x => x.debut === addDays(ex.fin, 1)); const lx = L.map(x => [x[0], x[1], "Extourne " + (u.lib || ""), x[4], x[3]]); if (nx) { const r = mkEcr({ journal: u.jr, date: nx.debut, piece: "EXT-" + e.piece, libelle: "Extourne " + (u.lib || ""), lignes: lx, tag: "EXT" }); r.src = "revision"; r.extDe = e.id; addEcr(r); ids.push(r.id); } else { (S.extPend ||= []).push({ de: e.id, j: u.jr, piece: "EXT-" + e.piece, lib: "Extourne " + (u.lib || ""), lignes: lx }); } }
    Store.touch(e.date.slice(0, 7)); if (typeof DATA_V !== "undefined") { try { DATA_V++; } catch (x) { } }
    u.last = ids; toast("✓ Écriture " + e.piece + " " + (e.statut === "valide" ? "validée" : "enregistrée en brouillard") + " · " + eur(tot.d) + (ids.length > 1 ? " · extourne préparée" : "") + " — « ↶ Annuler » en bas de l\'écran si besoin.");
    if (u.keep) { bqInit(u.t); u.piece = ""; } else { u.open = false; } render(); },
  bqUndo: () => { const u = bqUI(); if (!u.last) return; try { ecrDelete(u.last, "Annulation saisie rapide (balance)"); } catch (e) { E.splice(0, E.length, ...E.filter(x => !u.last.includes(x.id))); } u.last = null; toast("Saisie annulée (écriture placée dans la corbeille, restaurable)."); render(); }
});
Object.assign(CHG, {
  bqF: el => { const u = bqUI(); const f = el.dataset.f; u[f] = el.type === "checkbox" ? el.checked : el.value; if (f === "date" && el.value) u.date = el.value; render(); if (f === "amt") setTimeout(() => { const i = document.getElementById("bqAmt"); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 0); },
  bqR: el => { const r = bqUI().rows[+el.dataset.i]; if (!r) return; r[el.dataset.f] = el.dataset.f === "c" ? el.value.trim() : el.value; render(); }
});
/* extournes en attente : créées dès que l'exercice suivant existe */
function bqExtPend() { try { if (!S || !(S.extPend || []).length) return; const keep = []; S.extPend.forEach(p => { const e0 = E.find(e => e.id === p.de); if (!e0) return; const x = exOf(e0.date); const nx = x && S.exercices.find(y => y.debut === addDays(x.fin, 1)); if (!nx) { keep.push(p); return; } const r = mkEcr({ journal: p.j, date: nx.debut, piece: p.piece, libelle: p.lib, lignes: p.lignes, tag: "EXT" }); r.extDe = p.de; addEcr(r); }); if (keep.length !== S.extPend.length) { S.extPend = keep; Store.touch(); } } catch (e) { } }
/* injection dans la balance */
(function () { const _v = VIEWS.balrev; if (!_v) return; VIEWS.balrev = function () { let h = _v.apply(this, arguments); bqExtPend(); if (!bqOn()) return h; const u = bqUI();
  h = h.replace('data-act="brSideT"', 'data-act="brSideT"').replace(/(<button class="btn sm [^"]*" data-act="brSideT"[^>]*>📝 Révision<\/button>)/, `$1<button class="btn sm bq-mini" data-act="bqOpen" title="Écriture oubliée ou d'inventaire sur ce compte (touche E)">＋ Écriture</button>`);
  if (u.last) h = h.replace('<div class="bq-st">', '<div class="bq-st">');
  return h + bqPanel() + (u.last && u.open ? "" : u.last ? `<button class="bq-undo" data-act="bqUndo">↶ Annuler la dernière saisie</button>` : ""); }; })();
/* « ＋ » au survol de chaque ligne de compte */
(function () { const mo = new MutationObserver(() => { if (UI.view !== "balrev" || !bqOn()) return; document.querySelectorAll("tr.br-r:not([data-bq])").forEach(tr => { tr.setAttribute("data-bq", "1"); const td = tr.querySelector("td:nth-child(3)") || tr.lastElementChild; if (!td) return; const b = document.createElement("button"); b.className = "bq-row"; b.dataset.act = "bqRow"; b.dataset.k = tr.dataset.k; b.title = "Saisir une écriture sur ce compte"; b.textContent = "＋"; td.appendChild(b); }); }); const go = () => mo.observe(document.body, { childList: true, subtree: true }); if (document.body) go(); else document.addEventListener("DOMContentLoaded", go); })();
document.addEventListener("keydown", ev => { if (UI.view !== "balrev" || !bqOn() || ev.ctrlKey || ev.metaKey || ev.altKey) return; const t = ev.target; const typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)); if (ev.key === "Escape" && bqUI().open && !UI.modal) { ACT.bqClose(); return; } if (!typing && (ev.key === "e" || ev.key === "E") && !UI.modal) { ev.preventDefault(); ACT.bqOpen(); } });
document.head.appendChild(Object.assign(document.createElement("style"), { textContent: `
.bq-fab{position:fixed;right:24px;bottom:92px;z-index:30;border:0;border-radius:999px;padding:11px 16px;font:700 13.5px/1 inherit;color:#fff;background:linear-gradient(135deg,#0F3D3E,#17605C);box-shadow:0 12px 28px -10px rgba(15,61,62,.6);cursor:pointer;display:flex;gap:6px;align-items:center;transition:transform .15s}.bq-fab:hover{transform:translateY(-2px)}
.bq-win{position:fixed;right:22px;bottom:22px;z-index:35;width:min(470px,calc(100vw - 24px));max-height:calc(100vh - 110px);overflow:auto;background:rgba(255,255,255,.94);backdrop-filter:blur(18px) saturate(1.5);-webkit-backdrop-filter:blur(18px) saturate(1.5);border:1px solid rgba(15,23,42,.1);border-radius:20px;box-shadow:0 30px 70px -24px rgba(15,23,42,.45);padding:12px 14px 12px;display:flex;flex-direction:column;gap:8px;animation:bqIn .2s cubic-bezier(.2,.9,.25,1.1);font-size:13px}
@keyframes bqIn{from{opacity:0;transform:translateY(12px) scale(.98)}to{opacity:1;transform:none}}
.bq-h{display:flex;align-items:center;gap:8px}.bq-h b{font-size:14px}.bq-ctx{flex:1;color:#64748B;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bq-ib{border:0;background:#F1F5F9;border-radius:8px;width:26px;height:26px;cursor:pointer;font-weight:700;color:#334155}.bq-ib:hover{background:#E2E8F0}
.bq-tpl{display:flex;flex-wrap:wrap;gap:5px}.bq-tpl button{border:1px solid #E2E8F0;background:#fff;border-radius:999px;padding:4px 9px;font:600 11.5px/1.3 inherit;cursor:pointer;color:#334155}.bq-tpl button.on{background:#0F3D3E;color:#fff;border-color:#0F3D3E}.bq-tpl button:hover:not(.on){border-color:#14746D}
.bq-hint{font-size:11.5px;color:#475569;background:#F1FAF8;border:1px solid #CFE9E4;border-radius:10px;padding:6px 9px}
.bq-g{display:grid;grid-template-columns:1.1fr 1.4fr 1fr;gap:6px}.bq-g label,.bq-lib,.bq-amt{display:flex;flex-direction:column;gap:2px;font-size:11px;color:#64748B;font-weight:600}.bq-g .in,.bq-lib .in,.bq-amt .in{font-size:13px;padding:6px 8px}
.bq-amt .in{font-size:18px;font-weight:800;text-align:right;letter-spacing:-.01em}
.bq-lines{display:flex;flex-direction:column;gap:5px;background:#F8FAFC;border-radius:12px;padding:7px}.bq-ln{display:grid;grid-template-columns:92px 1fr auto auto auto;gap:5px;align-items:center}.bq-ln .in{padding:5px 7px;font-size:12.5px}.bq-ln .num{width:86px;text-align:right}.bq-al{font-size:11.5px;color:#475569;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bq-sens{font-size:11px;color:#14746D;background:#E6F4F1;border-radius:999px;padding:2px 8px}.bq-x{border:0;background:none;color:#94A3B8;cursor:pointer}
.bq-st{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:center;font-size:12px;color:#475569}.bq-st .ok{color:#047857;font-weight:800}.bq-st .ko{color:#B45309;font-weight:800}.bq-imp{background:#EEF2FF;color:#3730A3;border-radius:999px;padding:2px 9px}
.bq-ext,.bq-keep{display:flex;gap:6px;align-items:center;font-size:12px;color:#334155}.bq-ext small{color:#94A3B8}.bq-warn{background:#FEF2F2;color:#991B1B;border-radius:10px;padding:6px 9px;font-size:12px}
.bq-f{display:flex;gap:6px;align-items:center;border-top:1px solid #EEF2F6;padding-top:8px}
.bq-pill{position:fixed;right:24px;bottom:92px;z-index:35;border:1px solid rgba(15,23,42,.1);background:rgba(255,255,255,.95);backdrop-filter:blur(12px);border-radius:999px;padding:9px 14px;font:600 12.5px inherit;box-shadow:0 14px 30px -14px rgba(15,23,42,.45);cursor:pointer}
.bq-undo{position:fixed;left:50%;transform:translateX(-50%);bottom:20px;z-index:34;border:0;border-radius:999px;background:#0F172A;color:#fff;padding:8px 14px;font:600 12.5px inherit;box-shadow:0 12px 28px -12px rgba(15,23,42,.7);cursor:pointer}
.bq-row{opacity:0;margin-left:6px;border:0;border-radius:7px;width:20px;height:20px;line-height:18px;font-size:13px;font-weight:800;color:#fff;background:#14746D;cursor:pointer;vertical-align:middle;transition:opacity .12s}tr.br-r:hover .bq-row,tr.br-r.on .bq-row{opacity:1}
.bq-mini{border-color:#14746D!important;color:#0F3D3E!important;background:#EAF6F4!important}
@media (max-width:640px){.bq-win{right:12px;left:12px;bottom:12px;width:auto}.bq-g{grid-template-columns:1fr 1fr}}
` }));
/* Paramètres : activer / désactiver la saisie rapide de la balance (par dossier) */
Object.assign(CHG, { brqCfg: el => { S.brq = el.value; Store.touch(); toast(el.value === "0" ? "Saisie rapide de la balance désactivée." : "Saisie rapide de la balance activée."); render(); } });
(function () { const _p = VIEWS.params; if (!_p) return; VIEWS.params = function () { const h = _p.apply(this, arguments); if (!S) return h; return h + `<section class="card lgo-set"><h3 style="margin:0 0 4px">✍️ Balance : saisie rapide</h3><label class="lgo-row"><span><b>Saisir une écriture depuis la balance de révision</b><small>Fenêtre flottante : écriture oubliée ou d'inventaire (charges à payer, produits à recevoir, CCA, PCA, dépréciation, intérêts courus), extourne automatique, touche E.</small></span><select class="in sm" data-ch="brqCfg"><option value="1" ${S.brq !== "0" ? "selected" : ""}>Oui</option><option value="0" ${S.brq === "0" ? "selected" : ""}>Non</option></select></label></section>`; }; })();
