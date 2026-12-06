/* ============================================================================
   Filigrane et Couleurs : dans la fenêtre d'export, plus sur les pages
   - les puces « Filigrane » et « Couleurs » ne s'affichent plus à côté des boutons (partout)
   - au clic sur un bouton PDF / Imprimer / Éditer : une fenêtre « Options du PDF » s'ouvre,
     avec en bas Filigrane et Couleurs, puis « Générer le PDF »
   - Excel et les autres exports ne sont pas concernés (pas de filigrane dans un tableur)
   - Paramètres : Oui / Non (revenir aux puces visibles, ou ne plus demander à chaque PDF)
   ========================================================================== */
function exoCfg() { const d = { hide: "1", ask: "1" }; try { const C = typeof CONFIG !== "undefined" && CONFIG && CONFIG.exo; Object.assign(d, C || {}, JSON.parse(localStorage.getItem("sc:exo") || "{}")); } catch (e) { } return d; }
function exoSet(k, v) { let o = {}; try { o = JSON.parse(localStorage.getItem("sc:exo") || "{}") || {}; } catch (e) { } o[k] = v; try { localStorage.setItem("sc:exo", JSON.stringify(o)); } catch (e) { } }
const EXO_RX = /pdf|imprimer|impression|🖨/i;
function exoIsPdf(b) { if (!b || b.matches(".modal-bg,.modal,[data-act=modalBg]") || b.querySelector("input,select,textarea,button,.modal") || b.closest("#exoPop,.mx-pop,.edc-card,.wm-chip,.ptb-b[data-act=edColMenu],nav,.rail,[role=tab],.tabs,.tab,.seg,.ws-bar,.sp-bar,.pb-tabs,.sub-tabs,.gr-tabs,.brp-tabs,input,select,label") || b.matches("input,select,[role=tab],.tab")) return false; const a = b.dataset && b.dataset.act || ""; if (/^(wm|edCol|exo)/.test(a)) return false;
  if (/^brPdf$|Pdf$|pdf$|^print|Print$|^pubPrint|^consultPdf$/i.test(a)) return true; const t = ((b.textContent || "") + " " + (b.title || "")).trim(); return EXO_RX.test(t) && !/excel|csv|xls|fec|word|docx|json|xml|zip/i.test(t); }
function exoWmOpts(cat) { const c = wmCfg(); const cur = c.on && c.cats[cat] ? c.txt : "none"; return [["auto", "Automatique (PROVISOIRE si non clôturé)"], ["PROJET", "PROJET"], ["PROVISOIRE", "PROVISOIRE"], ["BROUILLON", "BROUILLON"], ["DOCUMENT DE TRAVAIL", "DOCUMENT DE TRAVAIL"], ["CONFIDENTIEL", "CONFIDENTIEL"], ["NON AUDITÉ", "NON AUDITÉ"], ["none", "Aucun filigrane"]].map(([v, l]) => `<option value="${esc(v)}" ${cur === v ? "selected" : ""}>${esc(l)}</option>`).join(""); }
let EXO_BTN = null, EXO_OK = false;
function exoOpen(btn) { EXO_BTN = btn; const old = document.getElementById("exoPop"); if (old) old.remove(); const cat = typeof wmCatView === "function" ? wmCatView() : "etats"; const lab = typeof WM_CATS !== "undefined" ? (WM_CATS.find(x => x[0] === cat) || ["", ""])[1] : "";
  const ec = typeof edColCfg === "function" ? edColCfg() : { k: "orig" }; const pal = typeof ED_PAL !== "undefined" ? ED_PAL.filter(x => x[0] !== "perso" || ec.k === "perso") : [];
  const name = (btn.textContent || "PDF").replace(/\s+/g, " ").trim().slice(0, 60);
  const d = document.createElement("div"); d.id = "exoPop"; d.className = "exo-veil"; d.innerHTML = `<div class="exo" role="dialog" aria-label="Options du PDF"><div class="exo-h"><b>Options du PDF</b><button class="exo-x" data-exo="x" aria-label="Fermer">✕</button></div>
    <div class="exo-b"><div class="exo-doc">📄 ${esc(name)}</div><p class="small muted" style="margin:6px 0 0">Le filigrane et les couleurs s'appliquent uniquement au document exporté, jamais à l'écran.</p></div>
    <div class="exo-f"><label><span>💧 Filigrane <small>${esc(lab)}</small></span><select id="exoWm">${typeof wmCfg === "function" ? exoWmOpts(cat) : '<option value="none">Aucun</option>'}</select></label>
      ${pal.length ? `<label><span>🎨 Couleurs</span><select id="exoCol">${pal.map(([k, l]) => `<option value="${esc(k)}" ${ec.k === k ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></label>` : ""}
      <label class="exo-ck"><input type="checkbox" id="exoAsk"> Ne plus demander (réactivable dans Paramètres)</label>
      <div class="exo-a"><button class="btn" data-exo="x">Annuler</button><button class="btn pri" data-exo="go">⤓ Générer le PDF</button></div></div></div>`;
  document.body.appendChild(d); d.dataset.cat = cat; setTimeout(() => { const b = d.querySelector("[data-exo=go]"); if (b) b.focus(); }, 30); }
function exoGo() { const d = document.getElementById("exoPop"); if (!d) return; const cat = d.dataset.cat; const w = (d.querySelector("#exoWm") || {}).value, col = (d.querySelector("#exoCol") || {}).value;
  try { if (w && typeof wmCfg === "function") { const k = wmCfg(); if (w === "none") k.cats[cat] = 0; else { k.on = 1; k.cats[cat] = 1; k.txt = w; } wmSave(k); } } catch (e) { }
  try { if (col && typeof edColSet === "function") edColSet("k", col); } catch (e) { }
  if ((d.querySelector("#exoAsk") || {}).checked) exoSet("ask", "0"); d.remove(); const b = EXO_BTN; EXO_BTN = null;
  if (b) { EXO_OK = true; try { scReclick(b); } finally { EXO_OK = false; } } }
/* relance le bouton d'export ; s'il a disparu (menu refermé entre-temps), on appelle directement son action */
function scReclick(b) { if (b.isConnected) { b.click(); return; } const a = b.dataset && b.dataset.act; const fn = a && typeof ACT === "object" && ACT[a]; if (fn) { try { fn(b); } catch (e) { console.error(e); toast("Export impossible : " + (e.message || e)); } } else toast("La page a changé : relancez l'export."); }
document.addEventListener("click", ev => { const t = ev.target; const x = t.closest && t.closest("[data-exo]"); if (x) { ev.preventDefault(); ev.stopPropagation(); if (x.dataset.exo === "go") exoGo(); else { const d = document.getElementById("exoPop"); if (d) d.remove(); EXO_BTN = null; } return; }
  if (t.id === "exoPop") { t.remove(); EXO_BTN = null; return; }
  if (EXO_OK || exoCfg().ask === "0") return; if (t.closest && t.closest("input,select,textarea,label,option")) return; const b = t.closest && t.closest("button, a.btn, [data-act]"); if (!b || !exoIsPdf(b)) return;
  if (typeof edsReportView === "function" && !edsReportView(UI.view) && !b.closest(".modal")) return; ev.preventDefault(); ev.stopImmediatePropagation(); exoOpen(b); }, true);
document.addEventListener("keydown", ev => { const d = document.getElementById("exoPop"); if (!d) return; if (ev.key === "Escape") { d.remove(); EXO_BTN = null; } if (ev.key === "Enter" && !/SELECT/.test(ev.target.tagName)) { ev.preventDefault(); exoGo(); } }, true);
/* les puces visibles disparaissent des pages (elles restent dans « Exporter ▾ » de la balance et dans cette fenêtre) */
function exoHide() { if (exoCfg().hide === "0") return; const mi = document.querySelector(".main-in"); if (!mi) return; mi.querySelectorAll(".wm-chip, .ptb-b[data-act=edColMenu]").forEach(x => { if (!x.closest(".brp-exp,.brp-pop,.kx-menu,.exo")) x.remove(); }); }
(function () { const _mar = modAfterRender; modAfterRender = function () { _mar.apply(this, arguments); try { exoHide(); } catch (e) { } }; let t = 0; new MutationObserver(() => { clearTimeout(t); t = setTimeout(() => { try { exoHide(); } catch (e) { } }, 40); }).observe(document.documentElement, { childList: true, subtree: true }); })();
/* Paramètres */
(function () { const _p = VIEWS.params; if (!_p) return; VIEWS.params = function () { const h = _p.apply(this, arguments); const c = exoCfg(); const yn = (k, lib, d) => `<label class="lgo-row"><span><b>${lib}</b><small>${d}</small></span><select class="in sm" data-ch="exoCfg" data-k="${k}"><option value="1" ${c[k] !== "0" ? "selected" : ""}>Oui</option><option value="0" ${c[k] === "0" ? "selected" : ""}>Non</option></select></label>`;
  return h + `<section class="card lgo-set"><h3 style="margin:0 0 4px">💧 Filigrane et couleurs des exports</h3><p class="small muted" style="margin:0 0 10px">Le filigrane et les couleurs ne concernent que les documents exportés (PDF, impression), jamais l'écran.</p>
    ${yn("hide", "Masquer les puces Filigrane et Couleurs sur les pages", "Elles ne s'affichent plus à côté des boutons d'export")}${yn("ask", "Proposer Filigrane et Couleurs au clic sur PDF", "Une fenêtre « Options du PDF » s'ouvre avant de générer le document")}</section>`; }; })();
CHG.exoCfg = el => { exoSet(el.dataset.k, el.value); toast("Réglage enregistré"); render(); };
document.head.appendChild(Object.assign(document.createElement("style"), { textContent: `
.exo-veil{position:fixed;inset:0;z-index:99990;background:rgba(15,23,42,.32);display:grid;place-items:center;padding:16px;animation:mxIn .12s ease-out}
.exo{width:min(460px,100%);background:#fff;border-radius:18px;box-shadow:0 24px 60px rgba(15,23,42,.25);overflow:hidden}.exo-h{display:flex;justify-content:space-between;align-items:center;padding:16px 18px 6px}.exo-h b{font-size:17px;color:#0F3D3E}.exo-x{border:0;background:#F1F5F9;border-radius:50%;width:30px;height:30px;cursor:pointer;color:#475569}
.exo-b{padding:4px 18px 14px}.exo-doc{font-weight:600;color:#0F172A;background:#F8FAFC;border:1px solid #EEF1F4;border-radius:10px;padding:10px 12px}
.exo-f{display:grid;gap:10px;padding:14px 18px 16px;background:#F8FAFC;border-top:1px solid #EEF1F4}.exo-f label{display:flex;justify-content:space-between;align-items:center;gap:12px;font-size:13.5px;color:#1E293B}.exo-f label span{display:flex;flex-direction:column}.exo-f small{color:#64748B;font-size:11.5px}
.exo-f select{border:1px solid #D1D5DB;border-radius:10px;padding:8px 10px;font:inherit;font-size:13px;width:240px;flex:none;background:#fff}.exo-ck{justify-content:flex-start!important;gap:8px!important;color:#64748B!important;font-size:12.5px!important}.exo-a{display:flex;justify-content:flex-end;gap:8px;margin-top:4px}` }));
