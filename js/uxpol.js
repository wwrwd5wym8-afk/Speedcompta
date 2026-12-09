/* ============================================================
   Finitions d'interface (audit bouton par bouton)
   - Un seul bouton « ⚙ Paramétrer » par écran : celui de la barre du module (les doublons
     de l'en-tête et du titre de page sont masqués quand il est présent).
   ============================================================ */
document.head.appendChild(Object.assign(document.createElement("style"), { textContent: `
body:has(.sp-cfg) .hdr-r .modgear, body:has(.sp-cfg) .pg-h .modgear2 { display: none !important; }
` }));
document.head.appendChild(Object.assign(document.createElement("style"), { textContent: `body:has(.sp-cfg) .main-in [data-act="modCfg"]:not(.sp-cfg) { display: none !important; }` }));
/* Boîtes de dialogue modernes à la place des fenêtres du navigateur (confirm / prompt / alert) :
   même style que le logiciel, et elles fonctionnent aussi dans la version Claude où les fenêtres
   natives sont bloquées. L'action est relancée automatiquement après la réponse. */
(function () { const A = window.SC_ASK ||= { d: 0, ok: {}, val: {} };
  const nc = window.confirm ? window.confirm.bind(window) : () => false, np = window.prompt ? window.prompt.bind(window) : () => null;
  window.confirm = function (m) { m = String(m == null ? "" : m); if (A.ok[m]) { delete A.ok[m]; return true; } if (A.d > 0) throw { __ask: "confirm", msg: m }; return nc(m); };
  window.prompt = function (m, def) { m = String(m == null ? "" : m); if (Object.prototype.hasOwnProperty.call(A.val, m)) { const v = A.val[m]; delete A.val[m]; return v; } if (A.d > 0) throw { __ask: "prompt", msg: m, def: def == null ? "" : String(def) }; return np(m, def); };
  window.alert = function (m) { if (typeof toast === "function") toast(String(m == null ? "" : m)); };
  const rerun = fn => { A.d++; try { const r = fn(); if (r && r.catch) r.catch(e => { if (!scAsk(e, fn)) { logErr("action", e); toast("Action impossible (" + (e.message || e) + ")."); } }); } catch (e) { if (!scAsk(e, fn)) { logErr("action", e); toast("Action impossible (" + (e.message || e) + ")."); } } finally { A.d--; } };
  window.scAsk = function (e, fn) { if (!e || !e.__ask) return false; const html = esc(e.msg).replace(/\n/g, "<br>");
    if (e.__ask === "confirm") { const head = e.msg.split(/[\n?]/)[0].slice(0, 70); confirmBox(head.length > 4 ? head + (e.msg.includes("?") ? " ?" : "") : "Confirmation", html, "Confirmer", () => { A.ok[e.msg] = 1; setTimeout(() => rerun(fn), 0); }, /supprim|effac|réinitialis/i.test(e.msg)); return true; }
    openModal({ type: "scPrompt", msg: e.msg, d: { v: e.def }, fn }); setTimeout(() => { const i = document.getElementById("scPromptIn"); if (i) { i.focus(); i.select(); } }, 60); return true; };
  Object.assign(ACT, { scPromptOk: () => { const M = UI.modal; if (!M || M.type !== "scPrompt") return; const v = (document.getElementById("scPromptIn") || {}).value || ""; A.val[M.msg] = v; const fn = M.fn; closeModal(); setTimeout(() => rerun(fn), 0); } });
  const _rm = renderModal; renderModal = function () { const M = UI.modal; if (!M || M.type !== "scPrompt") return _rm.apply(this, arguments);
    return modalFrame("Saisie", `<label class="f"><span>${esc(M.msg).replace(/\n/g, "<br>")}</span><input class="in" id="scPromptIn" value="${esc(M.d.v)}" onkeydown="if(event.key==='Enter'){event.preventDefault();ACT.scPromptOk();}"></label>`, `<button class="btn" data-act="closeModal">Annuler</button><button class="btn pri" data-act="scPromptOk">Valider</button>`); }; })();
/* gestionnaires manquants relevés par l'audit (boutons et champs sans effet) */
(function () {
  if (typeof TX === "function") Object.assign(ACT, {
    ptxClr: el => { const st = TX(); String(el.dataset.f || "").split(",").forEach(k => { st[k] = k === "f" ? "all" : ""; }); st.page = 0; render(); },
    ptxAna: el => { const st = TX(); const r = (S.releves || []).find(x => x.id === el.dataset.id); st.ana = st.ana === (r && r.ana) ? "" : (r && r.ana) || ""; st.page = 0; render(); },
    ptxCols: () => openModal({ type: "ptxCols" })
  });
  if (typeof gdUI === "function") { Object.assign(CHG, { gedQ: el => { gdUI().q = el.value; render(); }, gedEx: el => { gdUI().ex = el.value; render(); } });
    let t; document.addEventListener("input", ev => { const el = ev.target; if (!el || !el.dataset || el.dataset.ch !== "gedQ") return; clearTimeout(t); t = setTimeout(() => { const pos = el.selectionStart; gdUI().q = el.value; render(); const n = document.querySelector('[data-ch="gedQ"]'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) { } } }, 250); }); }
})();
(function () {
  /* boutons « Offres sur l'écran de connexion » : gestionnaire déclaré côté « modification » */
  if (!ACT.vaOffLog) ACT.vaOffLog = el => { const f = (typeof CHG !== "undefined" && CHG.vaOffLog) || (typeof VACHG !== "undefined" && VACHG.vaOffLog); if (f) f(el); };
  /* variables d'audit : retour visible quand aucun modèle n'est ouvert */
  const _av = ACT.audVar; if (_av) ACT.audVar = function (el) { if (!document.getElementById("audTxt")) { toast("Ouvrez d'abord un modèle de document pour y insérer « {{" + el.dataset.v + "}} »."); return; } return _av.apply(this, arguments); };
  const _rn = ACT.relNoteSave; if (_rn) ACT.relNoteSave = function () { if (!((document.getElementById("relNv") || {}).value)) { toast("Choisissez la version à documenter."); return; } return _rn.apply(this, arguments); };
})();
/* bouton dont l'action a été déclarée parmi les « modifications » (CHG) : exécutée quand même */
document.addEventListener("click", ev => { const el = ev.target.closest && ev.target.closest("[data-act]"); if (!el) return; const a = el.dataset.act; if (!a || ACT[a]) return;
  const f = (typeof CHG !== "undefined" && CHG[a]) || (typeof F2CHG !== "undefined" && F2CHG[a]) || (typeof F2ACT !== "undefined" && F2ACT[a]); if (!f) return; try { f(el, ev); } catch (e) { logErr("action " + a, e); toast("Action impossible (" + (e.message || e) + ")."); } });
