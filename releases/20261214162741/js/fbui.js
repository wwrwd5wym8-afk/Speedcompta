/* ============================================================================
   Hébergement Firebase : carte dans Paramètres (éditeur) + import des données depuis Supabase
   ========================================================================== */
(function () {
  if (!window.SC_FBK) return;
  const K = window.SC_FBK; const esc2 = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const _p = VIEWS.params; if (typeof _p === "function") VIEWS.params = function () { const h = _p.apply(this, arguments); if (!(typeof isAdmin === "function" && isAdmin())) return h; const old = window.SC_SUPA;
    const card = `<section class="panel" style="margin-bottom:14px"><div class="panel-h"><h2>☁️ Hébergement des données : Firebase (Google)</h2><span class="pill ok">actif</span></div><div class="panel-b">
      <p class="small" style="margin:0 0 8px">Projet <b>${esc2(window.SC_FB.projectId)}</b> · offre gratuite Spark, <b>jamais mise en pause</b> pour inactivité. Comptes, invitations des clients et données sont protégés par les règles de sécurité Firestore.</p>
      <ul class="small muted" style="margin:0 0 10px;padding-left:18px"><li>Double authentification : par application (TOTP), si elle est activée sur le projet. Les codes par SMS nécessitent le forfait Blaze de Firebase.</li><li>Réception des factures par e-mail et synchronisation bancaire : fonctions serveur non disponibles sur l'offre gratuite.</li></ul>
      ${old && old.url ? `<button class="btn" data-act="fbImport">⇩ Importer mes données depuis l'ancien serveur (Supabase)</button>` : ""}</div></section>`;
    const i = h.indexOf('<div class="grid g2">'); return i < 0 ? h + card : h.slice(0, i) + card + h.slice(i); };
  ACT.fbImport = () => openModal({ type: "fbImport", log: [] });
  ACT.fbImportGo = async () => { const M = UI.modal; if (!M) return; const em = (document.getElementById("fbiEm") || {}).value || "", pw = (document.getElementById("fbiPw") || {}).value || ""; if (!em || !pw) { toast("Indiquez l'e-mail et le mot de passe de votre ancien compte."); return; }
    M.run = true; M.log = ["Connexion à l'ancien serveur…"]; render(); const log = t => { M.log.push(t); const b = document.getElementById("fbiLog"); if (b) { b.textContent = M.log.slice(-8).join("\n"); } };
    try { const n = await K.importSupabase(window.SC_SUPA, em.trim(), pw, log); M.done = n; toast(n + " documents importés : rechargement…"); setTimeout(() => location.reload(), 1800); } catch (e) { log("✕ " + (e.message || e)); M.run = false; render(); } };
  const _rm = renderModal; renderModal = function () { const M = UI.modal; if (!M || M.type !== "fbImport") return _rm.apply(this, arguments);
    const body = `<p class="small" style="margin:0 0 10px">Copie <b>toutes</b> les données de l'ancien serveur Supabase vers Firebase : configuration, offres, clients et invitations, sociétés, écritures, pièces. L'ancien serveur doit être <b>réactivé</b> (supabase.com › votre projet › Resume project). Rien n'est supprimé sur l'ancien serveur.</p>
      <div class="grid g2"><label class="f">E-mail de votre ancien compte éditeur<input class="in" id="fbiEm" type="email" autocomplete="off" value="${esc2(UI.userEmail || "")}"></label><label class="f">Mot de passe de l'ancien compte<input class="in" id="fbiPw" type="password" autocomplete="off"></label></div>
      <p class="small muted" style="margin:8px 0 0">Vos clients se reconnectent ensuite avec leur e-mail et leur code d'accès (SC-…) : leurs sociétés sont reprises automatiquement à leur première connexion.</p>
      <pre id="fbiLog" style="margin-top:10px;background:#F4F7F6;border-radius:8px;padding:8px 10px;font-size:12px;min-height:40px;white-space:pre-wrap">${esc2((M.log || []).slice(-8).join("\n"))}</pre>`;
    return modalFrame("Importer les données depuis Supabase", body, cancelBtn + `<button class="btn pri" data-act="fbImportGo" ${M.run ? "disabled" : ""}>${M.run ? "Import en cours…" : "Lancer l'import"}</button>`); };
})();
