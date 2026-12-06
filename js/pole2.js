/* ============================================================================
   Pôle Comptabilité (éditeur) : une seule liste de clients, lisible
   - chaque client est une ligne : cabinets (le vôtre en premier), groupes, entreprises
   - un clic sur un cabinet déplie ses dossiers juste en dessous ; pour votre cabinet,
     ce sont vos sociétés (CA, résultat, trésorerie, à traiter, ouvrir) : plus de bloc
     « Mes sociétés » à part
   - facturation : total mensuel HT par client (somme des tarifs de ses dossiers)
   ========================================================================== */
function p2Me() { return typeof cabMine === "function" ? cabMine() : null; }
function p2Fact(l) { const D = (l.pf && l.pf.dos) || []; return D.filter(d => d.st !== "pause").reduce((a, d) => a + (Number(d.tarif) || 0), 0); }
(function () { if (typeof acpHTML !== "function") return; const _h = acpHTML; acpHTML = function () { let h = _h.apply(this, arguments); const st = UI.sub.acp || {}; const c = p2Me();
  if (!(typeof pfEd === "function" && pfEd()) || st.k !== "compta" || !c) return h;
  /* 1. on retire l'ancien en-tête du cabinet et le bloc de vos dossiers */
  h = h.replace(/<div class="cab-ph">[\s\S]*?Fiche du cabinet ›<\/button><\/div>/, "");
  const i0 = h.indexOf('<div class="acp-pf">'), i1 = h.indexOf("<!--acp-pf--></div>", i0); let pf = "";
  if (i0 >= 0 && i1 > i0) { h = h.slice(0, i0) + h.slice(i1 + "<!--acp-pf--></div>".length); pf = `<div class="acp-pf p2-pf"><!--acp-pf--></div>`; }
  /* 2. la ligne de votre cabinet, comme un client */
  const D = (typeof cabDos === "function" ? cabDos() : []).filter(d => cabIn(c, d.id)); const ca = D.reduce((a, d) => a + ((d.sum && d.sum.ca) || 0), 0); const todo = D.filter(d => d.sum && (d.sum.br || d.sum.late || d.sum.brouil)).length; const op = !!st.cabx;
  const row = `<div class="acp-r pf-ar p2-me ${op ? "op" : ""}">${pfAv(c.nom, "cabinet")}<div class="acp-rn"><b>${esc(c.nom)} ${pfBadge("cabinet", 1)} <span class="p2-you">Votre cabinet</span></b><small><button class="pf-xb" data-act="p2Cab">${op ? "▾" : "▸"} ${D.length} dossier${D.length > 1 ? "s" : ""}</button> · CA cumulé ${acpMoney(ca)}${todo ? ` · <span class="neg">${todo} à traiter</span>` : ""}</small></div><div class="acp-m"></div><div class="acp-a"><button class="btn sm" data-act="go" data-v="monCab">Fiche du cabinet</button><button class="btn sm pri" data-act="p2Cab">${op ? "Replier" : "Voir les dossiers"}</button></div></div>`
    + (op ? pf : `<div style="display:none">${pf}</div>`);
  /* 3. en tête de liste (créée si aucun client abonné) */
  if (h.includes('<div class="acp-l">')) h = h.replace('<div class="acp-l">', '<div class="acp-l">' + row);
  else { const k = h.lastIndexOf("</div>"); h = h.slice(0, k) + `<div class="acp-l">${row}</div>` + h.slice(k); }
  /* 4. facturation par client */
  (typeof licList === "function" ? licList() : []).forEach(l => { const f = p2Fact(l); if (!f) return; const nm = esc(l.client || l.email); const k = `<b>${nm} `; const i = h.indexOf(k); if (i < 0) return; const j = h.indexOf("Client abonné", i); if (j < 0) return; h = h.slice(0, j) + `💶 ${acpMoney(f)} HT / mois · ` + h.slice(j); });
  return h; }; })();
ACT.p2Cab = () => { const st = UI.sub.acp ||= {}; st.cabx = !st.cabx; render(); };
/* titres : « Mes sociétés » devient « Dossiers du cabinet … » dans le pôle */
(function () { const _d = VIEWS.dossiers; if (!_d) return; VIEWS.dossiers = function () { let h = _d.apply(this, arguments); const c = p2Me(); const st = UI.sub.acp || {}; if (!c || !(typeof pfEd === "function" && pfEd()) || st.k !== "compta") return h;
  return h.replace(/<h1([^>]*)>Mes sociétés<\/h1>/, `<h1$1>Dossiers du cabinet ${esc(c.nom)}</h1>`).replace("Choisissez une société et un exercice, en cours ou clôturé, pour travailler dessus.", "Les sociétés que votre cabinet gère en interne : choisissez-en une et un exercice pour travailler dessus."); }; })();
/* portefeuille d'un client : tarif mensuel par dossier (suivi de facturation) */
(function () { if (typeof pfDetail !== "function") return; const _d = pfDetail; pfDetail = function (l) { let h = _d.apply(this, arguments); const p = pfOf(l); const tot = p2Fact(l);
  h = h.replace('<div class="pf-tr h"><span>Dossier</span><span>SIREN</span><span>Forme</span><span>Statut</span><span>Ajouté le</span><span></span></div>', '<div class="pf-tr h p2t"><span>Dossier</span><span>SIREN</span><span>Forme</span><span>Statut</span><span>Tarif HT / mois</span><span></span></div>');
  /* colonne « Ajouté le » remplacée par le tarif (date en infobulle) */
  let n = 0; h = h.replace(/<span class="muted">([^<]*)<\/span><span class="row" style="gap:4px;justify-content:flex-end">/g, (m, at) => { const d = p.dos[n++]; if (!d) return m; return `<span class="p2-tf"><input class="in sm" type="number" min="0" step="0.01" data-ch="p2Tarif" data-l="${esc(l.id)}" data-id="${esc(d.id)}" value="${d.tarif ? (d.tarif / 100).toFixed(2) : ""}" placeholder="0,00" title="Ajouté le ${esc(at)}"><small>€</small></span><span class="row" style="gap:4px;justify-content:flex-end">`; });
  { const ia = h.indexOf('<div class="pf-add">'); const ic = ia > 0 ? h.lastIndexOf("</div>", ia) : -1; if (ic > 0 && h.indexOf('<div class="pf-tb">') >= 0 && h.indexOf('<div class="pf-tb">') < ic) h = h.slice(0, ic) + `<div class="pf-tr p2-tot"><span><b>Total facturable</b></span><span></span><span></span><span class="small muted">${p.dos.filter(d => d.st !== "pause").length} dossier(s) actif(s)</span><span><b>${eur(tot)} €</b> <small class="muted">HT / mois</small></span><span></span></div>` + h.slice(ic); }
  return h.replace('<div class="pf-cg">', `<div class="pf-cg"><div class="p2-bill"><small>Facturation mensuelle</small><b>${eur(tot)} € HT</b></div>`); }; })();
CHG.p2Tarif = async el => { const l = licList().find(x => x.id === el.dataset.l); if (!l) return; const d = pfOf(l).dos.find(x => x.id === el.dataset.id); if (!d) return; const v = Math.max(0, Math.round((parseFloat(String(el.value).replace(",", ".")) || 0) * 100)); if ((d.tarif || 0) === v) return; const prev = d.tarif || 0; d.tarif = v; pfLog(l, "Tarif " + d.nom + " : " + eur(prev) + " € → " + eur(v) + " € HT / mois"); render(); await pfSave("Portefeuille : tarif"); toast("Tarif enregistré ✓"); };
/* carte de portefeuille : facturation */
(function () { const _v = VIEWS.portef; VIEWS.portef = function () { let h = _v.apply(this, arguments); if ((UI.sub.pf || {}).id) return h; licList().forEach(l => { const f = p2Fact(l); if (!f) return; const k = `data-act="pfOpen" data-id="${esc(l.id)}">`; const i = h.indexOf(k); if (i < 0) return; const j = h.indexOf('<span class="pf-go">', i); if (j < 0) return; h = h.slice(0, j) + `<div class="ec-tag">💶 Facturation : <b>${eur(f)} € HT / mois</b></div>` + h.slice(j); }); return h; }; })();
document.head.appendChild(Object.assign(document.createElement("style"), { textContent: `.p2-me{background:linear-gradient(120deg,#F4FAF8,#fff);border:1px solid #D5E8E3!important}.p2-me.op{border-bottom-left-radius:0;border-bottom-right-radius:0}.p2-you{font-size:11px;font-weight:700;color:#0F766E;background:#E7F1EF;border-radius:6px;padding:2px 7px}
.p2-pf{border:1px solid #D5E8E3;border-top:0;border-radius:0 0 16px 16px;padding:14px 14px 6px;margin:-2px 0 12px;background:#fff}.p2-pf .pg-h{margin-top:0}
.p2-tf{display:flex;align-items:center;gap:4px}.p2-tf input{width:92px;text-align:right}.p2-tf small{color:#94A3B8}.p2-tot{background:#F7FAF9}.p2-bill{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:8px}.p2-bill small{font-size:11px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:#94A3B8}.p2-bill b{font-size:18px;color:#0F3D3E}` }));
