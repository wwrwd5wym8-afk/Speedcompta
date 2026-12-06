/* ============================================================
   Mises à jour du logiciel avec validation (version autonome)
   - L'éditeur reçoit chaque mise à jour immédiatement (dernière version, à la racine du site).
   - Chaque mise à jour publiée est conservée dans releases/<version>/ (instantané figé).
   - Les clients restent sur la version validée par l'éditeur : générale, par offre ou par client.
   - L'éditeur annonce la mise à jour (bandeau chez les clients), puis la valide ; les clients
     basculent automatiquement à leur prochaine ouverture et voient les nouveautés.
   Espace éditeur › Mises à jour.
   ============================================================ */
(function () {
  const me = [...document.scripts].find(s => /js\/rel\.js/.test(s.src || ""));
  const BUILD = (me && (me.src.match(/[?&]v=(\d{8,})/) || [])[1]) || "";
  window.SC_BUILD = BUILD;
  const SA = !!document.querySelector('script[src*="standalone.js"]');
  const href = location.href.split("#")[0].split("?")[0];
  const IN_REL = /\/releases\/\d{8,}\//.test(href);
  const ROOT = IN_REL ? href.split("/releases/")[0] + "/" : href.replace(/[^/]*$/, "");
  window.SC_ROOT = IN_REL ? ROOT : "";
  const fmtV = v => !v || v === "latest" ? "Dernière version" : v.length >= 12 ? v.slice(6, 8) + "/" + v.slice(4, 6) + "/" + v.slice(0, 4) + " " + v.slice(8, 10) + ":" + v.slice(10, 12) : v;
  window.relFmt = fmtV;
  const R = () => (typeof CONFIG !== "undefined" && CONFIG.rel) || {};
  const valide = () => R().mode === "valide";
  /* version attribuée à un client */
  function relFor(a) { const r = R(); if (!valide()) return "latest"; a = a || UI.access || {};
    if (a.licence && r.lic && r.lic[a.licence]) return r.lic[a.licence];
    const em = String(a.email || "").toLowerCase(); if (em && r.mail && r.mail[em]) return r.mail[em];
    if (a.offre && r.off && r.off[a.offre]) return r.off[a.offre];
    return r.stable || "latest"; }
  window.relFor = relFor;
  const exists = async v => { try { const x = await fetch(ROOT + "releases/" + v + "/version.txt?t=" + Date.now(), { cache: "no-store" }); return x.ok; } catch (e) { return false; } };
  const curr = () => IN_REL ? (href.match(/\/releases\/(\d{8,})\//) || [])[1] : "latest";
  const veil = t => { try { const d = document.createElement("div"); d.className = "rel-veil"; d.innerHTML = `<div><b>Speedix</b><span>${t}</span></div>`; document.body.appendChild(d); } catch (e) { } };
  async function gate() { if (!SA || typeof isAdmin !== "function" || isAdmin() || UI._aboPrev || UI.isOwner) return; const t = relFor(); const c = curr();
    if (t === c || (t === "latest" && !IN_REL)) return; const k = "sc:relJump"; const n = +(sessionStorage.getItem(k) || 0); if (n > 2) return;
    if (t === "latest") { sessionStorage.setItem(k, n + 1); veil("Ouverture de la dernière version…"); location.replace(ROOT); return; }
    if (await exists(t)) { sessionStorage.setItem(k, n + 1); veil("Ouverture de votre version de Speedix…"); location.replace(ROOT + "releases/" + t + "/" + location.hash); } }
  if (typeof loadAccess === "function") { const _la = loadAccess; loadAccess = async function () { const r = await _la.apply(this, arguments); try { await gate(); } catch (e) { console.warn("rel", e); } return r; }; }
  window.addEventListener("load", () => setTimeout(() => { try { sessionStorage.removeItem("sc:relJump"); } catch (e) { } }, 8000));

  /* ---------- côté client : annonce et nouveautés ---------- */
  const seen = k => { try { return localStorage.getItem("sc:rel:" + k) === "1"; } catch (e) { return false; } };
  const markSeen = k => { try { localStorage.setItem("sc:rel:" + k, "1"); } catch (e) { } };
  const target = n => { const a = UI.access || {}; if (!n.cible || n.cible === "all") return true; if (n.cible === "off") return (n.offres || []).includes(a.offre); if (n.cible === "lic") return (n.lics || []).includes(a.licence); return true; };
  ACT.relSeen = el => { markSeen(el.dataset.k); render(); };
  const banners = () => { const cli = UI._aboPrev || (typeof isAdmin === "function" && !isAdmin()); if (!cli) return ""; const r = R(); let h = ""; const n = r.notice;
    if (n && n.on && target(n) && !seen("n" + n.id)) h += `<div class="rel-ban"><span class="rel-ic">🔔</span><div><b>${esc(n.titre || "Mise à jour de Speedix")}</b><small>${n.date ? "Prévue le " + frDate(n.date) + " · " : ""}${esc(n.msg || "")}</small></div><button class="btn sm" data-act="relSeen" data-k="n${esc(n.id)}">J'ai compris</button></div>`;
    const v = IN_REL ? curr() : (valide() ? relFor() : ""); const notes = v && v !== "latest" && r.notes && r.notes[v];
    if (notes && !seen("v" + v)) h += `<div class="rel-ban new"><span class="rel-ic">✨</span><div><b>Speedix a été mis à jour (version du ${fmtV(v)})</b><small>${esc(notes)}</small></div><button class="btn sm" data-act="relSeen" data-k="v${v}">Fermer</button></div>`;
    return h; };
  const _sh = shell; shell = function () { const h = _sh.apply(this, arguments); const b = banners(); return b ? h.replace('<div class="main-in">', '<div class="main-in">' + b) : h; };

  /* ---------- espace éditeur : Mises à jour ---------- */
  let IDX = null, IDX_T = 0;
  const loadIdx = async () => { try { const x = await fetch(ROOT + "releases/index.json?t=" + Date.now(), { cache: "no-store" }); IDX = x.ok ? await x.json() : []; } catch (e) { IDX = []; } IDX_T = Date.now(); render(); };
  const save = async (mut, note) => { CONFIG.rel = deep(CONFIG.rel || {}); mut(CONFIG.rel); try { await ADM.save(note || "Mises à jour du logiciel"); toast("Enregistré et publié ✓"); } catch (e) { toast("Enregistrement impossible : " + ((e && e.code) || e.message || e)); } render(); };
  const offres = () => (typeof venteCfg === "function" ? venteCfg().offres : []) || [];
  const lics = () => (typeof licList === "function" ? licList() : []) || [];
  const vOpts = (cur, withInherit, inheritLab) => { const L = (IDX || []).map(x => x.v); if (cur && cur !== "latest" && !L.includes(cur)) L.unshift(cur);
    return (withInherit ? `<option value="" ${!cur ? "selected" : ""}>${esc(inheritLab || "Comme la version générale")}</option>` : "") + `<option value="latest" ${cur === "latest" ? "selected" : ""}>Dernière version (comme l'éditeur)</option>` + L.map(v => `<option value="${v}" ${cur === v ? "selected" : ""}>Version du ${fmtV(v)}${v === BUILD ? " · actuelle" : ""}</option>`).join(""); };
  VIEWS.majRel = () => { if (typeof isAdmin === "function" && !isAdmin()) return `<div class="banner">Réservé à l'éditeur.</div>`; if (!IDX || Date.now() - IDX_T > 60000) { if (!IDX) IDX = []; setTimeout(loadIdx, 0); }
    const r = R(); const st = r.stable || "latest"; const n = r.notice || {}; const latestSnap = (IDX && IDX[0]) || null; const pending = valide() && latestSnap && st !== latestSnap.v && st !== "latest";
    const cnt = v => lics().filter(l => relFor({ licence: l.id, offre: l.offre, email: l.email }) === v).length;
    const step = (i, t, d, on, done) => `<div class="rel-st ${on ? "on" : ""} ${done ? "done" : ""}"><span>${done ? "✓" : i}</span><div><b>${t}</b><small>${d}</small></div></div>`;
    return `<div class="topbar"><div><div class="eyebrow">Éditeur · cycle des versions</div><h1>Mises à jour du logiciel</h1><p class="lead">Vous recevez chaque mise à jour tout de suite ; vos clients restent sur la version que vous avez validée, jusqu'à votre feu vert.</p></div></div>
    ${!SA ? `<div class="banner"><span>Les mises à jour par étapes concernent la <b>version autonome</b> utilisée par vos clients et prospects. Ouvrez votre espace éditeur sur la version autonome pour les piloter ; les réglages sont communs.</span></div>` : ""}
    <section class="rel-hero"><div class="rel-k"><small>Votre version (éditeur)</small><b>${BUILD ? fmtV(BUILD) : "—"}</b><em>reçue automatiquement</em></div><div class="rel-arrow">→</div><div class="rel-k"><small>Version de vos clients</small><b>${valide() ? fmtV(st) : "Dernière version"}</b><em>${valide() ? "après votre validation" : "mises à jour automatiques"}</em></div>
      <div class="rel-mode"><label class="f">Mode de mise à jour des clients<select class="in" data-ch="relMode"><option value="valide" ${valide() ? "selected" : ""}>Avec validation de l'éditeur (recommandé)</option><option value="auto" ${!valide() ? "selected" : ""}>Automatique, comme l'éditeur</option></select></label></div></section>
    <div class="rel-steps">${step(1, "Testez chez vous", "Chaque mise à jour arrive d'abord dans votre espace éditeur.", true, true)}${step(2, "Informez vos clients", "Annonce affichée dans leur logiciel (et e-mail préparé).", !!(n.on), !!(n.on))}${step(3, "Validez la mise à jour", "Pour tous, pour une offre ou pour un client.", valide(), valide() && !pending)}</div>
    ${pending ? `<div class="banner rel-pend"><span>🆕 Une version plus récente est disponible (${fmtV(latestSnap.v)}) : vos clients sont encore sur la version du ${fmtV(st)}.</span><button class="btn pri sm" data-act="relValAll" data-v="${latestSnap.v}">Valider pour tous les clients</button></div>` : ""}
    <div class="grid g2" style="align-items:start">
    <section class="card"><div class="card-h"><h2>📣 Informer les clients</h2>${n.on ? '<span class="pill warn">Annonce en ligne</span>' : '<span class="pill">Aucune annonce</span>'}</div><div class="card-b">
      <label class="f">Titre<input class="in" id="relT" value="${esc(n.titre || "Mise à jour de Speedix")}"></label>
      <label class="f">Message<textarea class="in" id="relM" rows="4" placeholder="ex. Nouvelle GED, onglet Administration fiscale, corrections…">${esc(n.msg || "")}</textarea></label>
      <div class="grid g2"><label class="f">Date prévue<input class="in" type="date" id="relD" value="${esc(n.date || "")}"></label><label class="f">Destinataires<select class="in" id="relC"><option value="all" ${!n.cible || n.cible === "all" ? "selected" : ""}>Tous les clients</option>${offres().map(o => `<option value="off:${esc(o.id)}" ${n.cible === "off" && (n.offres || []).includes(o.id) ? "selected" : ""}>Offre ${esc(o.nom)}</option>`).join("")}</select></label></div>
      <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px"><button class="btn pri" data-act="relNotice">Publier l'annonce</button>${n.on ? `<button class="btn" data-act="relNoticeOff">Retirer l'annonce</button>` : ""}<button class="btn" data-act="relMail">✉ Préparer l'e-mail</button></div></div></section>
    <section class="card"><div class="card-h"><h2>📝 Notes de version</h2><span class="small muted">montrées aux clients après la mise à jour</span></div><div class="card-b">
      <label class="f">Version<select class="in" id="relNv">${(IDX || []).map(x => `<option value="${x.v}">${fmtV(x.v)}</option>`).join("") || `<option value="${BUILD}">${fmtV(BUILD)}</option>`}</select></label>
      <label class="f">Nouveautés<textarea class="in" id="relNt" rows="4" placeholder="ce qui change pour le client">${esc((r.notes || {})[(IDX && IDX[0] && IDX[0].v) || BUILD] || "")}</textarea></label><button class="btn" data-act="relNoteSave">Enregistrer les notes</button></div></section></div>
    <section class="card"><div class="card-h"><h2>🗂 Versions disponibles</h2><button class="btn sm ghost" data-act="relReload">↻ Actualiser</button></div>${(IDX || []).length ? `<div class="tw"><table class="t"><thead><tr><th>Version</th><th>Notes</th><th class="r">Clients dessus</th><th></th></tr></thead><tbody>${IDX.map(x => `<tr><td><b>${fmtV(x.v)}</b>${x.v === BUILD ? ' <span class="pill info">la vôtre</span>' : ""}${valide() && x.v === st ? ' <span class="pill ok">clients</span>' : ""}</td><td class="small">${esc(((r.notes || {})[x.v] || "").slice(0, 120))}</td><td class="r">${cnt(x.v)}</td><td class="r nw"><a class="btn sm ghost" href="${ROOT}releases/${x.v}/" target="_blank" rel="noopener">Ouvrir</a> <button class="btn sm ${x.v === st ? "" : "pri"}" data-act="relValAll" data-v="${x.v}">${x.v === st ? "Version générale" : "Valider pour tous"}</button></td></tr>`).join("")}</tbody></table></div>` : `<div class="card-b muted">${SA ? "Chargement de la liste des versions…" : "La liste des versions est disponible sur la version autonome."}</div>`}</section>
    <section class="card"><div class="card-h"><h2>🎯 Par offre et par client</h2><span class="small muted">une version précise pour une offre ou un client (test, retour arrière…)</span></div><div class="card-b">
      <div class="rel-rows">${offres().map(o => `<div class="rel-row"><span><b>Offre ${esc(o.nom)}</b><small>${lics().filter(l => l.offre === o.id).length} client(s)</small></span><select class="in sm" data-ch="relOff" data-k="${esc(o.id)}">${vOpts((r.off || {})[o.id] || "", true)}</select></div>`).join("")}</div>
      ${lics().length ? `<div class="rel-rows" style="margin-top:10px">${lics().map(l => `<div class="rel-row"><span><b>${esc(l.client || l.email || l.id)}</b><small>${esc(l.email || "")} · offre ${esc((offres().find(o => o.id === l.offre) || {}).nom || l.offre || "")} · actuellement : ${fmtV(relFor({ licence: l.id, offre: l.offre, email: l.email }))}</small></span><select class="in sm" data-ch="relLic" data-k="${esc(l.id)}">${vOpts((r.lic || {})[l.id] || "", true, "Comme son offre")}</select></div>`).join("")}</div>` : `<p class="small muted" style="margin:10px 0 0">Aucun client enregistré dans Espace éditeur › Clients et accès.</p>`}</div></section>`; };
  Object.assign(ACT, {
    relReload: () => { IDX = null; loadIdx(); },
    relValAll: el => { const v = el.dataset.v; confirmBox("Valider la mise à jour", `Tous les clients (sauf réglage particulier par offre ou par client) passeront à la version du <b>${fmtV(v)}</b> à leur prochaine ouverture du logiciel.`, "Valider pour tous", () => save(r => { r.mode = "valide"; r.stable = v; if (r.notice && r.notice.on) { r.notice.on = false; } }, "Mise à jour validée : " + v)); },
    relNotice: () => { const c = ($("#relC") || {}).value || "all"; save(r => { r.notice = { id: uid(), on: true, titre: ($("#relT") || {}).value || "", msg: ($("#relM") || {}).value || "", date: ($("#relD") || {}).value || "", cible: c === "all" ? "all" : "off", offres: c.startsWith("off:") ? [c.slice(4)] : [], le: todayISO() }; }, "Annonce de mise à jour"); },
    relNoticeOff: () => save(r => { if (r.notice) r.notice.on = false; }, "Annonce retirée"),
    relNoteSave: () => { const v = ($("#relNv") || {}).value; if (!v) return; save(r => { (r.notes ||= {})[v] = ($("#relNt") || {}).value || ""; }, "Notes de version"); },
    relMail: () => { const n = R().notice || {}; const to = [...new Set(lics().map(l => l.email).filter(Boolean))]; const sub = encodeURIComponent(($("#relT") || {}).value || n.titre || "Mise à jour de Speedix"); const d = ($("#relD") || {}).value || n.date; const body = encodeURIComponent("Bonjour,\n\n" + (($("#relM") || {}).value || n.msg || "Une mise à jour de Speedix est prévue.") + (d ? "\n\nDate prévue : " + frDate(d) + "." : "") + "\n\nVotre logiciel se mettra à jour automatiquement à votre prochaine connexion après cette date.\n\nCordialement,"); location.href = "mailto:?bcc=" + encodeURIComponent(to.join(",")) + "&subject=" + sub + "&body=" + body; }
  });
  Object.assign(CHG, {
    relMode: el => { const v = el.value; save(r => { r.mode = v; if (v === "valide" && !r.stable) r.stable = (IDX && IDX[0] && IDX[0].v) || BUILD || "latest"; }, "Mode de mise à jour : " + v); },
    relOff: el => save(r => { r.off ||= {}; if (el.value) r.off[el.dataset.k] = el.value; else delete r.off[el.dataset.k]; }, "Version de l'offre " + el.dataset.k),
    relLic: el => save(r => { r.lic ||= {}; if (el.value) r.lic[el.dataset.k] = el.value; else delete r.lic[el.dataset.k]; }, "Version d'un client")
  });
  /* menu Espace éditeur */
  try { const n = NAV2.find(x => x[0] === "vente"); if (n) { if (!n[2].includes("majRel")) n[2].push("majRel"); const d = Object.getOwnPropertyDescriptor(n, 3); const g = d && d.get; Object.defineProperty(n, 3, { get() { const s = g ? g.call(n) : d && d.value; if (typeof isAdmin !== "function" || !isAdmin() || UI._aboPrev || !s) return s; return s.filter(x => x[0] !== "majRel").concat([["majRel", "Mises à jour"]]); }, set(v) { if (d && d.set) d.set.call(n, v); }, enumerable: true, configurable: true }); } } catch (e) { }
  const css = `.rel-veil{position:fixed;inset:0;z-index:2147483600;display:grid;place-items:center;background:#fff}.rel-veil div{display:flex;flex-direction:column;align-items:center;gap:6px;color:#0F3D3E}.rel-veil b{font-size:22px}
.rel-ban{display:flex;align-items:center;gap:12px;margin:0 0 12px;padding:12px 16px;border-radius:14px;background:#FFF8E1;border:1px solid #F5D77A}.rel-ban.new{background:#ECFDF5;border-color:#86EFAC}.rel-ban>div{flex:1}.rel-ban b{display:block}.rel-ban small{color:#4B5563}.rel-ic{font-size:20px}
.rel-hero{display:grid;grid-template-columns:1fr auto 1fr 1.3fr;gap:14px;align-items:center;padding:18px 20px;border-radius:20px;background:#fff;border:1px solid var(--line,#E5E7EB);margin-bottom:14px}.rel-k small{display:block;color:#6B7280;font-size:12px}.rel-k b{display:block;font-size:20px;margin:2px 0}.rel-k em{font-style:normal;font-size:12px;color:#0F766E}.rel-arrow{font-size:22px;color:#94A3B8}
.rel-steps{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:14px}.rel-st{display:flex;gap:10px;align-items:flex-start;padding:12px 14px;border-radius:16px;border:1px solid var(--line,#E5E7EB);background:#fff}.rel-st>span{width:28px;height:28px;border-radius:50%;display:grid;place-items:center;font-weight:800;background:#F1F5F9;color:#475569;flex:none}.rel-st.done>span{background:#12B886;color:#fff}.rel-st b{display:block;font-size:13.5px}.rel-st small{color:#6B7280;font-size:12px}
.rel-pend{display:flex;align-items:center;gap:10px;justify-content:space-between}.rel-rows{display:flex;flex-direction:column;gap:6px}.rel-row{display:flex;align-items:center;gap:10px;justify-content:space-between;padding:8px 10px;border-radius:12px;background:#F8FAFC}.rel-row b{display:block;font-size:13px}.rel-row small{color:#6B7280;font-size:11.5px}.rel-row select{max-width:280px}
@media (max-width:1000px){.rel-hero,.rel-steps{grid-template-columns:1fr}.rel-arrow{display:none}}`;
  const s = document.createElement("style"); s.textContent = css; document.head.appendChild(s);
})();
