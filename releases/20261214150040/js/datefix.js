/* ============================================================
   Saisie des dates au clavier (tous les champs date, mois, heure du logiciel)
   Le navigateur signale une « modification » à chaque chiffre tapé (année 0002, 0020, 0202…) :
   l'écran se rafraîchissait alors et le curseur repartait sur le mauvais segment.
   Désormais, pendant la frappe, la valeur est gardée dans le champ et n'est validée qu'à la
   sortie du champ (Tab, clic ailleurs) ou à la touche Entrée. Une date incomplète ou hors
   limites est refusée avec un message, l'ancienne valeur est rétablie. Le calendrier (souris)
   reste immédiat.
   ============================================================ */
(function () {
  const DT = /^(date|month|datetime-local|time|week)$/;
  const isDT = el => el && el.tagName === "INPUT" && DT.test(el.type);
  const ok = el => { const v = el.value; if (!v) return true; if (el.type === "time") return true; const y = +v.slice(0, 4); if (!(y >= 1900 && y <= 2100)) return false; if (el.min && v < el.min) return false; if (el.max && v > el.max) return false; return true; };
  const commit = el => { if (!el._dtPend) return; el._dtPend = false; if (!ok(el)) { const prev = el._dtPrev != null ? el._dtPrev : el.defaultValue; const why = el.min && el.value && el.value < el.min ? "avant le " + (typeof frDate === "function" ? frDate(el.min) : el.min) : el.max && el.value && el.value > el.max ? "après le " + (typeof frDate === "function" ? frDate(el.max) : el.max) : "incomplète"; el.value = prev; try { toast("Date " + why + " : valeur précédente rétablie."); } catch (e) { } return; } el._dtCommit = true; try { el.dispatchEvent(new Event("change", { bubbles: true })); } finally { el._dtCommit = false; } };
  window.addEventListener("focusin", e => { const el = e.target; if (isDT(el) && !el._dtPend) el._dtPrev = el.value; }, true);
  window.addEventListener("keydown", e => { const el = e.target; if (!isDT(el)) return; if (e.key === "Enter") { el._dtKey = 0; if (el._dtPend) { e.preventDefault(); commit(el); } return; } if (e.key === "Escape" && el._dtPend) { el._dtPend = false; el.value = el._dtPrev != null ? el._dtPrev : el.defaultValue; e.stopPropagation(); return; } if (e.key.length === 1 || /^(Backspace|Delete|ArrowUp|ArrowDown)$/.test(e.key)) el._dtKey = Date.now(); }, true);
  const hold = e => { const el = e.target; if (!isDT(el) || el._dtCommit) return; const typing = Date.now() - (el._dtKey || 0) < 2500; if (!typing) return; e.stopImmediatePropagation(); if (e.type === "change") el._dtPend = true; };
  window.addEventListener("change", hold, true); window.addEventListener("input", hold, true);
  let RND = false; window.addEventListener("focusout", e => { const el = e.target; if (isDT(el) && !RND) commit(el); }, true);
  /* un rafraîchissement d'écran pendant la frappe ne doit pas faire perdre la saisie */
  if (typeof render === "function") { const _r = render; render = function () { RND = true; try { return rnd.apply(this, arguments); } finally { RND = false; } }; const rnd = function () { const a = document.activeElement; if (isDT(a) && a._dtPend) { const sel = a.dataset && (a.dataset.ch || a.dataset.m || a.dataset.f || a.id); const v = a.value; const r = _r.apply(this, arguments); try { const n = [...document.querySelectorAll("input")].find(x => isDT(x) && (x.dataset.ch || x.dataset.m || x.dataset.f || x.id) === sel && (x.dataset.i || "") === (a.dataset.i || "") && (x.dataset.j || "") === (a.dataset.j || "")); if (n && n !== a) { n.value = v; n._dtPend = true; n._dtPrev = a._dtPrev; n.focus(); } } catch (e) { } return r; } return _r.apply(this, arguments); }; }
})();
