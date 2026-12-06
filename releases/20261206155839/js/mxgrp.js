/* ============================================================================
   Détail d'un compte : vue « par fournisseur / client »
   - comme une seconde balance : chaque fournisseur (ou client, ou prestataire) du compte,
     nombre de factures, total, part du compte, première et dernière date
   - un clic déplie ses factures, dans l'ordre chronologique, avec cumul ; un clic sur une
     facture ouvre l'écriture
   - par défaut sur les comptes de charges et de produits (classes 6 et 7) ; bascule
     « Chronologique » pour la liste habituelle (lettrage, sélection…)
   - le nom vient du tiers de l'écriture (401 / 411 de la même pièce), du logo reconnu,
     sinon du libellé nettoyé
   ========================================================================== */
const MXG_STOP = /\b(FACTURE|FACT|FAC|FCT|PRLV|PRELEVEMENT|SEPA|CB|CARTE|VIR|VIREMENT|RECU|EMIS|PAIEMENT|ACHAT|ACHATS|REGLEMENT|REGL|AVOIR|NUM|NO|N|REF|DU|DE|LA|LE|LES|DES|ET|EN|AU|AUX|SUR|POUR|MOIS|ECHEANCE|ABONNEMENT|COTISATION)\b/g;
function mxgName(e, l) { try { if (l.aux && typeof tiersBy === "function") { const t = tiersBy(l.aux); if (t && t.nom) return t.nom; }
  const tl = (e.lignes || []).find(x => x !== l && x.aux && /^(40|41)/.test(x.compte || "")); if (tl && typeof tiersBy === "function") { const t = tiersBy(tl.aux); if (t && t.nom) return t.nom; }
  const b = typeof scBrandLine === "function" ? scBrandLine(e, l) : null; if (b && b.n) return b.n; } catch (x) { }
  let raw = String(l.lib || e.libelle || "").toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  raw = raw.replace(/\d{1,2}[\/.-]\d{1,2}([\/.-]\d{2,4})?/g, " ").replace(/[^A-Z&' ]+/g, " ");
  /* on coupe à l'adresse (« RUE », « AVENUE »…) et on retire cumul, total, formes juridiques */
  const cut = raw.search(/\b(RUE|AVENUE|AV|BD|BOULEVARD|CHEMIN|ROUTE|ALLEE|IMPASSE|PLACE|QUAI|ZI|ZA|ZAC|CEDEX|BP|LIEU DIT)\b/); if (cut > 0) raw = raw.slice(0, cut);
  const w = raw.replace(MXG_STOP, " ").replace(/\b(CUMUL|CUMULS|TOTAL|SOLDE|REPRISE|OD|SAS|SASU|SARL|EURL|SA|SNC|SCI|SELARL|ETS|STE|SOCIETE)\b/g, " ").replace(/\s+/g, " ").trim().split(" ").filter(x => x.length > 1).slice(0, 2).join(" ");
  if (w && typeof scBrand === "function") { try { const b2 = scBrand(w); if (b2 && b2.n) return b2.n; } catch (x) { } }
  return w ? w.toLowerCase().replace(/(^|\s|&)\p{L}/gu, m => m.toUpperCase()) : "Sans libellé"; }
const mxgLib = t => String(t || "").replace(/^\s*cumuls?\s*[:\-–]?\s*/i, "").trim() || String(t || "");
const mxgKey = n => String(n || "").toUpperCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Z0-9]/g, "");
function mxgDefault(s) { return !s.aux && /^[67]/.test(s.num || ""); }
function mxgOn() { const st = mxdSt(); const s = mxdSel(); const g = st.mxd.g; return g === "grp" || (g == null && mxgDefault(s)); }
function mxgHTML() { const st = mxdSt(); const d = st.mxd; const s = mxdSel(); const L = mxdFilter(mxdLines()); const G = new Map();
  L.forEach(x => { const n = mxgName(x.e, x.l); const k = mxgKey(n) || n; const g = G.get(k) || { k, n, L: [], v: 0, b: null }; g.L.push(x); g.v += (x.l.debit || 0) - (x.l.credit || 0); if (!g.b) { try { g.b = typeof scBrandLine === "function" ? scBrandLine(x.e, x.l) : null; } catch (e) { } } G.set(k, g); });
  const A = [...G.values()].sort((a, b) => Math.abs(b.v) - Math.abs(a.v)); const tot = A.reduce((a, g) => a + Math.abs(g.v), 0) || 1; const max = Math.max(1, ...A.map(g => Math.abs(g.v))); const open = d.go || {}; const all = !!d.gall;
  const sens = v => v < 0 ? "crédit" : "débit";
  return `<div class="mxg"><div class="mxg-h"><b>${A.length} ${/^7/.test(s.num) ? "client" : "fournisseur"}${A.length > 1 ? "s" : ""} ou prestataire${A.length > 1 ? "s" : ""}</b><span class="small muted">· ${L.length} écriture${L.length > 1 ? "s" : ""} · triés par montant</span><button class="btn sm ghost" data-act="mxgAll">${all ? "Tout replier" : "Tout déplier"}</button></div>
    ${A.length ? A.map(g => { const op = all || open[g.k]; let run = 0; const ls = g.L.slice().sort((a, b) => a.e.date.localeCompare(b.e.date) || String(a.e.piece || "").localeCompare(String(b.e.piece || "")));
      const first = ls[0].e.date, last = ls[ls.length - 1].e.date;
      return `<div class="mxg-g ${op ? "op" : ""}"><button class="mxg-r" data-act="mxgTog" data-k="${esc(g.k)}" aria-expanded="${op ? "true" : "false"}">${g.b && typeof scLogo === "function" ? scLogo(g.b) : typeof lgIni === "function" ? lgIni(g.n) : ""}<span class="mxg-n"><b>${esc(g.n)}</b><small>${g.L.length} facture${g.L.length > 1 ? "s" : ""} · ${first === last ? frDate(first) : "du " + frDate(first) + " au " + frDate(last)}</small></span><i class="mxg-bar"><i style="width:${Math.max(3, Math.round(Math.abs(g.v) / max * 100))}%"></i></i><span class="mxg-p">${Math.round(Math.abs(g.v) / tot * 100)} %</span><span class="mxg-v ${g.v < 0 ? "neg" : ""}">${eur(Math.abs(g.v))}<small>${sens(g.v)}</small></span><span class="mxg-ch">›</span></button>
        ${op ? `<div class="mxg-l"><div class="mxg-lh"><span>Date</span><span>Libellé</span><span>Pièce</span><span class="r">Montant</span><span class="r">Total à date</span><span></span></div>${ls.map(x => { const a = (x.l.debit || 0) - (x.l.credit || 0); run += a; return `<button class="mxg-li" data-act="brOpenE" data-e="${x.e.id}" data-l="${x.l.id}" title="Ouvrir l'écriture"><span class="mono">${frDate(x.e.date)}</span><span class="mxg-lb">${esc(mxgLib(x.l.lib || x.e.libelle || ""))}</span><span class="small muted">${esc(x.e.journal || "")} ${esc(x.e.piece || "")}</span><span class="r ${a < 0 ? "neg" : ""}">${a < 0 ? "−" : ""}${eur(Math.abs(a))}</span><span class="r muted">${eur(run)}</span><span class="mxg-go">↗</span></button>`; }).join("")}<div class="mxg-tot"><span>Total ${esc(g.n)}</span><b>${eur(g.v)}</b></div></div>` : ""}</div>`; }).join("") : `<p class="mxd-none">Aucun mouvement pour ces filtres.</p>`}</div>`; }
(function () { const _v = VIEWS.cptDet; VIEWS.cptDet = function () { let h = _v.apply(this, arguments); try { const s = mxdSel(); if (!s.k) return h; const on = mxgOn();
  const sw = `<div class="mxg-sw" role="tablist"><button class="${on ? "on" : ""}" data-act="mxgMode" data-v="grp">👥 Par ${/^7/.test(s.num) ? "client" : "fournisseur"}</button><button class="${on ? "" : "on"}" data-act="mxgMode" data-v="chr">📅 Chronologique</button></div>`;
  h = h.replace('<div class="mxd-bar"><div class="mxd-chips">', '<div class="mxd-bar">' + sw + '<div class="mxd-chips">');
  if (on) { h = h.replace('<div class="mxd-card">', '<div class="mxd-card mxg-on">').replace('<div class="mxd-tw">', mxgHTML() + '<div class="mxd-tw">'); }
  h = h.replace(/(<span class="lgo-t"><b>|<small>)\s*cumuls?\s*[:\-–]?\s+/gi, "$1"); } catch (e) { console.warn("mxg", e); } return h; }; })();
Object.assign(ACT, {
  mxgMode: el => { mxdSt().mxd.g = el.dataset.v; render(); },
  mxgTog: el => { const d = mxdSt().mxd; d.go ||= {}; d.go[el.dataset.k] = !d.go[el.dataset.k]; if (d.gall) { d.gall = false; } render(); },
  mxgAll: () => { const d = mxdSt().mxd; d.gall = !d.gall; if (!d.gall) d.go = {}; render(); }
});
document.head.appendChild(Object.assign(document.createElement("style"), { textContent: `.mxg-on .mxd-tw,.mxg-on .mxd-f{display:none}
.mxg-sw{display:inline-flex;gap:4px;padding:4px;background:#F1F5F4;border-radius:12px;margin-right:10px}.mxg-sw button{all:unset;cursor:pointer;padding:6px 12px;border-radius:9px;font-size:13px;font-weight:600;color:#475569}.mxg-sw button.on{background:#fff;color:#0F3D3E;box-shadow:0 1px 3px rgba(15,23,42,.1)}
.mxg{padding:4px 0 8px}.mxg-h{display:flex;align-items:center;gap:8px;padding:8px 4px 10px}.mxg-h .btn{margin-left:auto}
.mxg-g{border-radius:14px;border:1px solid transparent;margin-bottom:2px}.mxg-g.op{border-color:#E3EBEA;background:#FAFCFB}
.mxg-r{all:unset;box-sizing:border-box;cursor:pointer;display:grid;grid-template-columns:36px minmax(0,1.6fr) minmax(80px,1fr) 52px 140px 14px;gap:12px;align-items:center;width:100%;padding:10px 12px;border-radius:14px}.mxg-r:hover{background:#F4F7F6}
.mxg-n b{display:block;font-size:14.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mxg-n small{font-size:12px;color:#94A3B8}
.mxg-bar{display:block;height:6px;border-radius:6px;background:#EEF2F1;overflow:hidden}.mxg-bar i{display:block;height:100%;border-radius:6px;background:linear-gradient(90deg,#14B8A6,#0F766E)}
.mxg-p{font-size:12px;color:#94A3B8;text-align:right}.mxg-v{text-align:right;font-weight:700;font-variant-numeric:tabular-nums}.mxg-v small{display:block;font-size:10.5px;font-weight:500;color:#94A3B8}.mxg-v.neg{color:#B91C1C}.mxg-ch{color:#94A3B8;transition:transform .15s}.op .mxg-ch{transform:rotate(90deg)}
.mxg-l{padding:0 12px 10px 60px}.mxg-lh,.mxg-li{display:grid;grid-template-columns:92px minmax(0,1fr) 150px 110px 110px 16px;gap:10px;align-items:center}.mxg-lh{font-size:10.5px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:#94A3B8;padding:4px 8px}.mxg-li{all:unset;box-sizing:border-box;display:grid;grid-template-columns:92px minmax(0,1fr) 150px 110px 110px 16px;gap:10px;align-items:center;width:100%;cursor:pointer;padding:7px 8px;border-radius:9px;font-size:13px;font-variant-numeric:tabular-nums}.mxg-li:hover{background:#fff;box-shadow:0 1px 4px rgba(15,23,42,.08)}.mxg-lb{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mxg-li .r,.mxg-lh .r{text-align:right}.mxg-li .neg{color:#B91C1C}.mxg-go{color:#0F766E}
.mxg-tot{display:flex;justify-content:space-between;padding:8px 8px 2px;border-top:1px dashed #DDE6E4;margin-top:4px;font-size:13px}
@media (max-width:800px){.mxg-r{grid-template-columns:32px minmax(0,1fr) 110px 14px}.mxg-bar,.mxg-p{display:none}.mxg-l{padding-left:12px}.mxg-lh{display:none}.mxg-li{grid-template-columns:78px minmax(0,1fr) 90px}.mxg-li>span:nth-child(3),.mxg-li>span:nth-child(5),.mxg-go{display:none}.mxg-sw{margin-bottom:6px}}` }));
