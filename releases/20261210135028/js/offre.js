/* ============================================================
   Offre client : ce que voit et peut faire un client abonné
   1. Aperçu client fidèle à 100 % : l'éditeur quitte son rôle (accès client de l'offre, modules
      de l'offre, éléments éditeur masqués) jusqu'à « Quitter l'aperçu ».
   2. Éléments réservés à l'éditeur, figés pour les clients (réglable par catégorie) :
      libellés, paramétrage des modules et menus, apparence, réglages avancés, éditions, outils.
   3. Accès strictement limité aux modules de l'abonnement : tous les écrans sont rattachés à
      un module (y compris ceux qui ne l'étaient pas), menus verrouillés ou masqués.
   Espace éditeur › Offres : carte « Offre client : éléments réservés à l'éditeur ».
   ============================================================ */
(function () {
  if (typeof ABO_MODS === "undefined" || typeof aboOK !== "function") return;
  /* ---------- 3. rattachement de tous les écrans à un module ---------- */
  if (!ABO_MODS.some(m => m.k === "ohada")) ABO_MODS.push({ k: "ohada", lib: "Comptabilité et juridique OHADA", desc: "Plan SYSCOHADA, TVA, états financiers et actes OHADA", ico: "doc", v: [] });
  const EXTRA = { connMail: "compta", portef: "compta", monCab: "compta", offModels: "fisc", fiscRefEd: "fisc", cptDet: "compta", agee: "compta", analy: "rap", empRecap: "immo", payFou: "fou", expHist: "rap", numFac: "cli", auxCli: "cli", auxFou: "fou", tftFr: "rap", grilleCfg: "compta", pubs: "rap", liasseEd: "rap", liasseApc: "rap", pubSit: "rap", fg2067: "fisc", ctlCalc: "clo", prvBin: "compta", bkHist: "bq", ecf: "fisc",
    cnsAlert: "finance", finPrev: "finance", cnsDash: "finance", rdxCns: "finance", rdxEval: "finance", cjHub: "finance", cjForme: "finance", cjCrea: "finance", cjEvt: "finance", cjTpl: "finance", cjTrans: "finance", finStrat: "finance",
    rdxPp: "pp", rapGest: "juridique", rdxCdg: "cdg", rdxPat: "pat", equipe: "equipe" };
  try { NAV2.forEach(n => { if (n[0] === "ohc" || n[0] === "ohj") (n[2] || []).forEach(v => { EXTRA[v] ||= "ohada"; }); }); } catch (e) { }
  Object.entries(EXTRA).forEach(([v, k]) => { if (!ABO_V2M[v] && ABO_MODS.some(m => m.k === k)) { ABO_V2M[v] = k; const m = ABO_MODS.find(x => x.k === k); if (m && !m.v.includes(v)) m.v.push(v); } });
  try { if (typeof ABO_KEYS !== "undefined") ABO_MODS.forEach(m => { if (!ABO_KEYS.includes(m.k)) ABO_KEYS.push(m.k); }); } catch (e) { }
  const lockWrap = v => { const f = VIEWS[v]; if (typeof f !== "function" || f._abo2) return; const g = function () { const k = aboViewMod(v); if (k && !aboOK(k)) return aboLockHTML(k); return f.apply(this, arguments); }; g._abo2 = true; VIEWS[v] = g; };
  const lockAll = () => Object.keys(ABO_V2M).forEach(lockWrap); lockAll(); setTimeout(lockAll, 0);
  /* groupes du menu : verrouillés quand aucun de leurs écrans n'est accessible */
  const grpMods = k => { const n = NAV2.find(x => x[0] === k); if (!n) return []; return [...new Set((n[2] || []).map(v => ABO_V2M[v]).filter(Boolean))]; };
  const ALWAYS = new Set(["dossiers", "accueil", "params", "vente", "learn", "contacts"]);
  const grpLocked = k => { if (ALWAYS.has(k) || !aboMods()) return false; const M = grpMods(k); if (!M.length) return false; if (k === "compta") return M.every(m => !aboOK(m)); const n = NAV2.find(x => x[0] === k); const first = n && (n[2] || []).map(v => ABO_V2M[v]).find(Boolean); return first ? !aboOK(first) : M.every(m => !aboOK(m)); };
  /* côté client (et en aperçu) : les modules non inclus n'existent pas dans les menus, sans cadenas */
  const isCli = () => !!UI._aboPrev || (typeof isAdmin === "function" && !isAdmin());
  const _nv = navVisible; navVisible = function (k) { if (grpLocked(k) && (isCli() || !aboLockShow())) return false; return _nv.apply(this, arguments); };
  const _nl = navLabel; navLabel = function (k, l) { const s = _nl.apply(this, arguments); return grpLocked(k) && !/🔒/.test(s) ? s + " 🔒" : s; };
  const hideSub = () => { NAV2.forEach(n => { const d = Object.getOwnPropertyDescriptor(n, 3); if (!d || (d.get && d.get._ofc)) return; const g = d.get, val = d.value; if (!g && !Array.isArray(val)) return;
      const nd = { get() { const L = g ? g.call(n) : val; if (!Array.isArray(L) || !isCli() || !aboMods()) return L; return L.filter(x => aboViewOK(x[0])).map(x => [x[0], String(x[1]).replace(/\s*🔒/g, "")].concat(x.slice(2))); }, set(v) { if (d.set) d.set.call(n, v); else if (Array.isArray(val)) val.splice(0, val.length, ...v); }, enumerable: true, configurable: true }; nd._ofc = 1; Object.defineProperty(n, 3, nd); Object.getOwnPropertyDescriptor(n, 3).get._ofc = 1; }); };
  hideSub(); setTimeout(hideSub, 0);
  /* onglets des espaces : seuls ceux des modules inclus */
  const SP_RAW = {}; const spMain = k => SP_RAW[k] !== undefined ? SP_RAW[k] : null;
  const hideTabs = () => { try { Object.values(SPACES).forEach(sp => { if (!sp || sp._ofcT) return; const T = sp.tabs; if (!Array.isArray(T)) return; sp._ofcT = 1; try { const k0 = Object.keys(SPACES).find(x => SPACES[x] === sp); SP_RAW[k0] = T.map(t => ABO_V2M[t[0]]).find(Boolean) || null; } catch (e) { } Object.defineProperty(sp, "tabs", { get() { if (!isCli() || !aboMods()) return T; return T.filter(t => aboViewOK(t[0])); }, set(v) { T.splice(0, T.length, ...v); }, enumerable: true, configurable: true }); }); } catch (e) { } };
  hideTabs(); setTimeout(hideTabs, 0);

  /* ---------- 2. éléments réservés à l'éditeur ---------- */
  const CATS = [["lbl", "Modifier les libellés et les textes", "Bouton « ✎ Modifier », Dénominations, Langues"], ["mod", "Paramétrer les modules, menus et onglets", "Boutons « ⚙ Paramétrer », ordre des modules, onglets des espaces"],
    ["look", "Apparence du logiciel", "Couleur, style, logo et écran d'ouverture, animations, présentation de l'accueil et de la balance"], ["adv", "Réglages avancés du logiciel", "Ergonomie, navigation, clavier, pagination, contrôles, GED, révision, publications, arrondis…"],
    ["edi", "Filigrane, couleurs et mentions des éditions", "Menus « Filigrane » et « Couleurs », réglages des éditions"], ["tools", "Outils de l'éditeur", "Maintenance, barèmes, journal d'activité"]];
  const frz = () => { let z = null; try { z = ((typeof CONFIG !== "undefined" && CONFIG && CONFIG.vente) || {}).frz || (venteCfg() || {}).frz; } catch (e) { } return Object.assign({ lbl: 1, mod: 1, look: 1, adv: 1, edi: 1, tools: 1 }, z || {}); };
  const client = () => !!UI._aboPrev || !isAdmin();
  const F = k => client() && !!frz()[k];
  window.ofcFrozen = F;
  const VIEW_CAT = { noms: "lbl", langs: "lbl", modOrder: "mod", maint: "tools", baremes: "tools", actLog: "tools", gedCfg: "adv", grilleCfg: "adv", studio: "mod", admin: "tools" };
  const EDITOR_VIEWS = ["venteAdm", "ventePay", "venteSite", "licences", "contrats", "heberg", "admin", "studio"];
  const lockEd = (title, txt) => `<div class="abo-lock"><div class="abo-lock-ic">${ico("lock")}</div><div class="eyebrow">Réservé à l'éditeur</div><h1>${esc(title)}</h1><p class="lead">${esc(txt)}</p><div class="row" style="justify-content:center;gap:8px;margin-top:16px"><button class="btn pri" data-act="go" data-v="dashboard">Retour à l'accueil</button></div></div>`;
  const wrapEd = () => { Object.entries(VIEW_CAT).forEach(([v, c]) => { const f = VIEWS[v]; if (typeof f !== "function" || f._ofc) return; const g = function () { if (F(c)) return lockEd("Fonction de l'éditeur", "Cet écran sert à adapter le logiciel ; il est géré par l'éditeur de Speedix."); return f.apply(this, arguments); }; g._ofc = 1; VIEWS[v] = g; });
    EDITOR_VIEWS.forEach(v => { const f = VIEWS[v]; if (typeof f !== "function" || f._ofc) return; const g = function () { if (client()) return lockEd("Espace éditeur", "Cet espace est réservé à l'éditeur du logiciel."); return f.apply(this, arguments); }; g._ofc = 1; VIEWS[v] = g; }); };
  wrapEd(); setTimeout(wrapEd, 0);
  /* actions éditeur bloquées */
  const ACT_CAT = { modCfg: "mod", modSave: "mod", spCfg: "mod", wmMenu: "edi", edColMenu: "edi", nmToggle: "lbl" };
  setTimeout(() => { Object.entries(ACT_CAT).forEach(([a, c]) => { const f = ACT[a]; if (typeof f !== "function" || f._ofc) return; const g = function () { if (F(c)) { toast("Réservé à l'éditeur du logiciel."); return; } return f.apply(this, arguments); }; g._ofc = 1; ACT[a] = g; });
    if (typeof nmToggle === "function") { const _t = nmToggle; nmToggle = function (v) { if (F("lbl") && v !== false) { toast("Réservé à l'éditeur du logiciel."); return; } return _t.apply(this, arguments); }; } }, 0);
  /* classes sur <html> : masquage instantané des boutons concernés */
  const ACT_MOD = { facture: "cli", factureRapide: "cli", venteNew: "cli", payInv: "cli", tiersFiche: null };
  const prune = () => { if (!isCli() || !aboMods()) return; const root = document.querySelector(".main-in"); if (!root) return;
    root.querySelectorAll("[data-act=spTab][data-sp]").forEach(e => { if (e.classList.contains("sp-tab")) return; const sp = SPACES[e.dataset.sp]; if (!sp) return; const T = sp.tabs || []; const main = (spMain(e.dataset.sp)); if (!T.length || (main && !aboOK(main))) e.style.display = "none"; });
    root.querySelectorAll("[data-act=go][data-v]").forEach(e => { if (!aboViewOK(e.dataset.v)) e.style.display = "none"; });
    root.querySelectorAll("[data-act]").forEach(e => { const k = ACT_MOD[e.dataset.act]; if (k && !aboOK(k)) e.style.display = "none"; }); };
  const flags = () => { try { prune(); } catch (e) { } const h = document.documentElement; CATS.forEach(([k]) => h.classList.toggle("ofc-" + k, F(k))); h.classList.toggle("ofc-client", client()); h.classList.toggle("ofc-noia", !aboOK("ia")); };
  if (typeof modAfterRender === "function") { const _m = modAfterRender; modAfterRender = function () { const r = _m.apply(this, arguments); try { flags(); } catch (e) { } return r; }; }
  /* Paramètres : le client ne garde que les réglages de son entreprise */
  const SEC = [[/Filigrane|Couleurs des éditions|Mentions sur les éditions|Diaporama/i, "edi"], [/Couleur du logiciel|Apparence|Logo et ouverture|Animations|Accueil|présentation pro/i, "look"], [/^(Identité de l'entreprise|Activité et régimes|Régimes fiscaux|Exercices|Sauvegarde)$/i, "keep"]];
  const secCat = t => { for (const [re, c] of SEC) if (re.test(t)) return c; return "adv"; };
  const _p = VIEWS.params; if (typeof _p === "function") VIEWS.params = function () { const h = _p.apply(this, arguments); if (!client() || typeof document === "undefined") return h;
    const t = document.createElement("template"); t.innerHTML = h; let n = 0;
    t.content.querySelectorAll("section").forEach(s => { const h2 = s.querySelector(":scope > .panel-h h2, :scope > .card-h h2, h2"); if (!h2) return; const c = secCat(h2.textContent.replace(/^[^A-Za-zÀ-ÿ]+/, "").trim()); if (c !== "keep" && F(c)) { s.remove(); n++; } });
    const w = document.createElement("div"); w.appendChild(t.content.cloneNode(true)); return w.innerHTML; };

  /* ---------- 1. aperçu client fidèle ---------- */
  const enter = id => { const o = aboOffer(id); if (!o) return; if (!UI._ofcSave) UI._ofcSave = { access: UI.access, owner: UI.isOwner, view: UI.view };
    UI.access = { role: "client", statut: "actif", offre: o.id, offres: [o.id], modules: Array.isArray(offMods(o)) ? offMods(o).slice() : null, apercu: true }; if (!Array.isArray(offMods(o))) delete UI.access.modules; UI.isOwner = false; UI._aboPrev = o.id; };
  const leave = () => { const s = UI._ofcSave; UI._aboPrev = null; if (s) { UI.access = s.access; UI.isOwner = s.owner; } UI._ofcSave = null; };
  ACT.aboPrev = el => { if (UI.modal) closeModal(); enter(el.dataset.o); flags(); go("dashboard"); toast("Aperçu client : vous voyez exactement ce que voit un client de l'offre « " + ((aboOffer(el.dataset.o) || {}).nom || "") + " »."); };
  ACT.aboPrevExit = () => { leave(); flags(); go("abonnement"); toast("Retour à l'espace éditeur."); };
  ACT.ofcPrevSwitch = el => { const id = el.value || el.dataset.o; if (!id) return; enter(id); flags(); render(); };
  CHG.ofcPrevSwitch = el => ACT.ofcPrevSwitch(el);
  const _sh = shell; shell = function () { let h = _sh.apply(this, arguments); if (!UI._aboPrev) return h; const o = aboOffer(UI._aboPrev) || {}; const M = aboMods();
    const bar = `<div class="ofc-bar"><span class="ofc-eye">👁</span><div><b>Aperçu client · offre ${esc(o.nom || "")}${o.prix != null ? " · " + eur0(o.prix) + " HT" : ""}</b><small>Vous êtes dans la peau d'un client : ${M ? M.length + " module(s) inclus" : "tous les modules"}, modules non inclus invisibles, fonctions éditeur masquées. Données du dossier ouvert.</small></div><select class="in sm" data-ch="ofcPrevSwitch" title="Voir une autre offre">${(venteCfg().offres || []).map(x => `<option value="${esc(x.id)}" ${x.id === o.id ? "selected" : ""}>${esc(x.nom)}</option>`).join("")}</select><button class="btn sm pri" data-act="aboPrevExit">Quitter l'aperçu</button></div>`;
    h = h.replace(/<div class="banner abo-prevbar">[\s\S]*?Quitter l'aperçu<\/button><\/div>/, ""); return h.replace('<div class="main-in">', '<div class="main-in">' + bar); };

  /* ---------- carte éditeur : éléments figés ---------- */
  CHG.ofcFrz = async el => { const k = el.dataset.k, v = el.checked ? 1 : 0; try { await aboPublishOffers(b => { b.frz = Object.assign(frz(), { [k]: v }); }, "Offre client : éléments réservés à l'éditeur"); toast("Réglage publié pour tous les clients ✓"); } catch (e) { toast("Enregistrement impossible : " + ((e && e.code) || e.message || e)); } render(); };
  const _ab = VIEWS.abonnement; VIEWS.abonnement = function () { let h = _ab.apply(this, arguments); if (!isAdmin() || UI._aboPrev) return h; const z = frz();
    const card = `<section class="card ofc-card"><div class="card-h"><h2>🧊 Offre client : éléments réservés à l'éditeur</h2><span class="small muted">cochés = invisibles et non modifiables pour vos clients</span></div><div class="card-b"><div class="ofc-grid">${CATS.map(([k, l, d]) => `<label class="ofc-c ${z[k] ? "on" : ""}"><input type="checkbox" data-ch="ofcFrz" data-k="${k}" ${z[k] ? "checked" : ""}><span><b>${esc(l)}</b><small>${esc(d)}</small></span></label>`).join("")}</div>
      <p class="small muted" style="margin:12px 0 0">Toujours réservés à l'éditeur : Espace éditeur (offres, licences, contrats, site, hébergement), console d'administration, publication pour tous, suppression définitive. Le client garde : les modules de son offre, les fiches de son entreprise (identité, régimes, exercices, sauvegarde), ses contacts, la formation et la page d'abonnement. Bouton « Aperçu » d'une offre : vous voyez exactement l'écran du client.</p></div></section>`;
    const j = h.indexOf('<div class="vt-offres">'); return j < 0 ? h + card : h.slice(0, j) + card + h.slice(j); };

  const css = `
html.ofc-lbl .nm-btn,html.ofc-mod [data-act=modCfg],html.ofc-mod .sp-cfg,html.ofc-mod [data-act=spCfg],html.ofc-edi [data-act=wmMenu],html.ofc-edi [data-act=edColMenu],html.ofc-edi .wm-chip,html.ofc-edi .ed-chip{display:none!important}
html.ofc-client .rail [data-v=admin],html.ofc-client .rail [data-v=studio],html.ofc-client .rail [data-v=venteAdm],html.ofc-client .rail [data-v=ventePay],html.ofc-client .rail [data-v=venteSite],html.ofc-client .rail [data-v=licences],html.ofc-client .rail [data-v=contrats],html.ofc-client .rail [data-v=heberg]{display:none!important}
html.ofc-mod .rail [data-v=modOrder],html.ofc-lbl .rail [data-v=noms],html.ofc-lbl .rail [data-v=langs],html.ofc-tools .rail [data-v=maint],html.ofc-tools .rail [data-v=baremes],html.ofc-tools .rail [data-v=actLog],html.ofc-adv .sp-tab[data-v=gedCfg],html.ofc-adv [data-act=gedCfgGo],html.ofc-adv .subnav [data-v=gedCfg]{display:none!important}
html.ofc-noia .ai-fab{display:none!important}
.ofc-bar{display:flex;align-items:center;gap:14px;margin:0 0 16px;padding:12px 16px;border-radius:16px;color:#fff;background:linear-gradient(135deg,#4338CA,#6D28D9);box-shadow:0 16px 34px -22px rgba(67,56,202,.9)}.ofc-bar>div{flex:1;min-width:0}.ofc-bar b{display:block}.ofc-bar small{color:rgba(255,255,255,.8)}.ofc-eye{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:rgba(255,255,255,.16);font-size:20px}
.ofc-bar select{width:auto;max-width:200px;background:rgba(255,255,255,.14)!important;color:#fff!important;border-color:rgba(255,255,255,.3)!important}.ofc-bar select option{color:#111}.ofc-bar .btn.pri{background:#fff!important;color:#4338CA!important;border:0}
.ofc-card{margin-bottom:16px}.ofc-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:8px}
.ofc-c{display:flex;gap:10px;align-items:flex-start;padding:10px 12px;border-radius:12px;border:1px solid var(--line,#E5E7EB);cursor:pointer}.ofc-c.on{border-color:#6D28D9;background:#F5F3FF}.ofc-c b{display:block;font-size:13px}.ofc-c small{color:#6B7280}.ofc-c input{margin-top:3px;accent-color:#6D28D9}`;
  const s = document.createElement("style"); s.textContent = css; document.head.appendChild(s);
  try { flags(); } catch (e) { }
})();
