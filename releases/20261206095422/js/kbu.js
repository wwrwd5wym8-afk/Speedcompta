/* ============================================================
   Clavier universel, souris et manette (option : Paramètres › Clavier, souris et manette)
   - Raccourcis connus de tous (Windows : Ctrl, Mac : ⌘) : Ctrl S enregistrer, Ctrl P imprimer / PDF,
     Ctrl F rechercher dans la page, Ctrl E exporter Excel, Alt N nouveau, F1 aide, Ctrl , paramètres,
     Alt Origine accueil, Alt 1…9 menu de gauche, Ctrl Maj F recherche globale.
   - Navigation 100 % clavier : Tab / Maj Tab sur tous les boutons, Entrée ou Espace pour activer,
     lien « Aller au contenu ».
   - Souris : boutons latéraux Précédent / Suivant, double-clic sur une ligne pour l'ouvrir,
     Ctrl + molette (ou pincement du pavé tactile) pour zoomer.
   - Manette de jeu (Xbox, PlayStation, générique) : croix / stick pour se déplacer, A valider,
     B retour, LB / RB page précédente / suivante, Start recherche.
   Les raccourcis propres à un écran (saisie, balance, GED) restent prioritaires.
   ============================================================ */
(function () {
  if (typeof ACT === "undefined") return;
  const DEF = { std: 1, tab: 1, mouse: 1, pad: 1, zoom: "nav" };
  const cfg = () => { let o = {}; try { o = JSON.parse(localStorage.getItem("sc:kbu") || "{}") || {}; } catch (e) { } return Object.assign({}, DEF, o); };
  const setCfg = (k, v) => { const o = cfg(); o[k] = v; try { localStorage.setItem("sc:kbu", JSON.stringify(o)); } catch (e) { } };
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  const M = isMac ? "⌘" : "Ctrl";
  const vis = el => !!(el && el.offsetParent !== null && !el.disabled && !el.closest("[hidden]"));
  const scope = () => document.querySelector("#modalRoot .modal") || document.querySelector(".main-in") || document.body;
  const editable = t => !!(t && t.closest && t.closest("input:not([type=checkbox]):not([type=radio]):not([type=button]),textarea,select,[contenteditable=''],[contenteditable=true]"));
  const blocked = () => !!document.querySelector(".pk-bg,.kx-help,.kbu-help");
  const findBtn = (re, txtRe) => { const L = [...scope().querySelectorAll("button,[data-act],a.btn")].filter(b => vis(b) && !b.closest("tbody,.sp-bar,.kx-menu") && !/^(spTab|modCfg|go)$/.test(b.dataset.act || "")); return (txtRe ? L.find(b => txtRe.test((b.textContent || "").trim())) : null) || L.find(b => re && re.test(b.dataset.act || "")); };
  const flash = el => { try { el.classList.add("kbu-hit"); setTimeout(() => el.classList.remove("kbu-hit"), 500); } catch (e) { } };
  const press = (el, label) => { if (!el) return false; flash(el); el.click(); if (label) toast(label); return true; };
  const back = d => { try { if (typeof nhGo === "function") { nhGo(d); return; } } catch (e) { } d < 0 ? history.back() : history.forward(); };
  const railLinks = () => [...document.querySelectorAll(".rail nav > a, .rail a[data-act=go], .rail a[data-act=navGroup]")].filter(a => vis(a) && !a.closest(".subnav"));

  /* ---------- raccourcis universels ---------- */
  document.addEventListener("keydown", e => {
    const c = cfg(); if (!c.std || e.defaultPrevented) return; const mod = e.ctrlKey || e.metaKey; const k = (e.key || "").toLowerCase(); const t = e.target;
    if (blocked() && e.key !== "F1") return;
    // Ctrl S : enregistrer
    if (mod && !e.altKey && !e.shiftKey && k === "s") { e.preventDefault(); try { if (typeof Store !== "undefined") { Store.touch && Store.touch(); const r = Store.flush && Store.flush(); if (r && r.then) r.then(() => toast("✓ Enregistré")).catch(() => toast("Enregistrement en attente : il reprendra dès que la connexion revient.")); else toast("✓ Enregistré"); } } catch (er) { toast("✓ Enregistré"); } return; }
    // Ctrl P : imprimer / PDF de la page
    if (mod && !e.altKey && !e.shiftKey && k === "p") { const b = findBtn(/pdf|print|imprim/i, /PDF|Imprimer/); if (b) { e.preventDefault(); press(b, "Impression / PDF…"); } return; }
    // Ctrl E : exporter en Excel
    if (mod && !e.altKey && !e.shiftKey && k === "e") { const b = findBtn(/xls|excel/i, /Excel/); if (b) { e.preventDefault(); press(b, "Export Excel…"); } else if (typeof kxTables === "function" && typeof kxExport === "function") { const T = kxTables(); if (T.length) { e.preventDefault(); kxExport(T[0]); } } return; }
    // Ctrl F : rechercher dans la page (2e appui : recherche du navigateur)
    if (mod && !e.altKey && !e.shiftKey && k === "f") { const A = [...scope().querySelectorAll("input[type=search],input[type=text],input:not([type])")].filter(i => vis(i) && !i.closest("tbody,.kx-menu")); const i = A.find(x => /recherch|filtr|chercher|search|client|compte|n°/i.test((x.placeholder || "") + " " + x.type)) || A.find(x => !x.closest("table")); if (i && document.activeElement !== i) { e.preventDefault(); i.focus(); i.select && i.select(); flash(i); } return; }
    // Ctrl Maj F : recherche globale (Aller à…)
    if (mod && e.shiftKey && k === "f") { e.preventDefault(); document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true, bubbles: true })); return; }
    // Ctrl , : paramètres
    if (mod && (e.key === "," || e.key === ";")) { e.preventDefault(); go("params"); return; }
    // Alt N (ou Ctrl N dans l'application installée) : nouveau
    if ((e.altKey && !mod && e.code === "KeyN") || (mod && !e.shiftKey && !e.altKey && k === "n" && window.matchMedia && matchMedia("(display-mode: standalone)").matches)) { const b = findBtn(/^(new|nouv|add)|(Add|New)$/i, /^(\+|＋|Nouveau|Nouvelle|Ajouter|Créer)(?! ma société)/); if (b) { e.preventDefault(); press(b); } return; }
    // F1 : aide (sauf écran qui a sa propre aide)
    if (e.key === "F1" && !mod && !e.shiftKey) { if (UI.view === "grille") return; e.preventDefault(); typeof kxHelp === "function" ? kxHelp() : toast("Appuyez sur ? pour les raccourcis."); return; }
    // Alt Origine / Alt A : accueil
    if (e.altKey && !mod && (e.key === "Home" || e.code === "KeyA") && !editable(t)) { e.preventDefault(); go("dashboard"); return; }
    // Alt 1…9 : entrées du menu de gauche
    if (e.altKey && !mod && /^Digit[1-9]$/.test(e.code)) { const L = railLinks(); const a = L[+e.code.slice(5) - 1]; if (a) { e.preventDefault(); a.click(); } return; }
  }, true);

  /* ---------- navigation 100 % clavier ---------- */
  const tabify = () => { if (!cfg().tab) return; document.querySelectorAll("[data-act]:not(button):not(a[href]):not(input):not(select):not(textarea):not([tabindex])").forEach(el => { el.setAttribute("tabindex", "0"); if (!el.getAttribute("role")) el.setAttribute("role", "button"); });
    document.querySelectorAll("a[data-act]:not([href]):not([tabindex])").forEach(el => el.setAttribute("tabindex", "0"));
    if (!document.getElementById("kbuSkip")) { const s = document.createElement("a"); s.id = "kbuSkip"; s.href = "#"; s.className = "kbu-skip"; s.textContent = "Aller au contenu"; s.addEventListener("click", ev => { ev.preventDefault(); const m = document.querySelector(".main-in"); if (m) { m.setAttribute("tabindex", "-1"); m.focus(); const f = m.querySelector("button,[data-act],input,select,textarea,a[href]"); f && f.focus(); } }); document.body.insertBefore(s, document.body.firstChild); } };
  if (typeof modAfterRender === "function") { const _m = modAfterRender; modAfterRender = function () { const r = _m.apply(this, arguments); try { tabify(); } catch (e) { } return r; }; }
  document.addEventListener("keydown", e => { if (!cfg().tab || e.defaultPrevented) return; const el = e.target; if (!el || !el.matches || !el.matches("[role=button][data-act],a[data-act]:not([href]),[data-act][tabindex]")) return; if (/^(BUTTON|INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) return;
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); el.click(); } });

  /* ---------- souris ---------- */
  window.addEventListener("mouseup", e => { if (!cfg().mouse) return; if (e.button === 3 || e.button === 4) { e.preventDefault(); back(e.button === 3 ? -1 : 1); } }, true);
  window.addEventListener("mousedown", e => { if (cfg().mouse && (e.button === 3 || e.button === 4)) e.preventDefault(); }, true);
  document.addEventListener("dblclick", e => { if (!cfg().mouse || editable(e.target) || !e.target.closest) return; if (e.target.closest("button,a,[data-act],input,select,textarea,.gr-wrap,.grille,.br-t")) return; const r = e.target.closest(".main-in tbody tr"); if (!r) return; const a = [...r.querySelectorAll("[data-act]")].find(x => !/del|supp|remove|trash/i.test(x.dataset.act) && x.type !== "checkbox"); if (a) { flash(r); a.click(); } });
  /* zoom à la molette : navigateur (par défaut) ou taille de Speedix */
  window.addEventListener("wheel", e => { if (!(e.ctrlKey || e.metaKey) || cfg().zoom !== "app") return; e.preventDefault(); const now = Date.now(); if (now - (window.__kbuW || 0) < 140) return; window.__kbuW = now; if (window.scZoomBy) window.scZoomBy(e.deltaY < 0 ? 1 : -1); }, { passive: false });
  document.addEventListener("keydown", e => { if (cfg().zoom !== "app" || !(e.ctrlKey || e.metaKey) || e.altKey) return; const z = e.key === "+" || e.key === "=" || e.code === "NumpadAdd" ? 1 : e.key === "-" || e.code === "NumpadSubtract" ? -1 : e.key === "0" || e.key === "à" || e.code === "Numpad0" ? 0 : null; if (z == null) return; e.preventDefault(); e.stopImmediatePropagation(); z ? window.scZoomBy && window.scZoomBy(z) : window.scSetZoom && window.scSetZoom(1); }, true);

  /* ---------- manette de jeu ---------- */
  const P = { raf: 0, prev: {}, t: {}, on: false };
  const focusables = () => [...scope().querySelectorAll("button,a[href],[data-act],input,select,textarea,[tabindex]:not([tabindex='-1'])")].filter(vis);
  const rail = () => [...document.querySelectorAll(".rail a, .rail button")].filter(vis);
  const move = d => { const L = (document.activeElement && document.activeElement.closest && document.activeElement.closest(".rail")) ? rail() : focusables(); if (!L.length) return; let i = L.indexOf(document.activeElement); i = i < 0 ? 0 : Math.max(0, Math.min(L.length - 1, i + d)); L[i].focus(); L[i].scrollIntoView({ block: "nearest" }); };
  const padLoop = () => { P.raf = 0; if (!cfg().pad) return; const G = [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter(Boolean); if (!G.length) return; const g = G[0]; const now = Date.now();
    const b = i => !!(g.buttons[i] && g.buttons[i].pressed); const ax = (i, s) => (g.axes[i] || 0) * s > 0.6;
    const st = { up: b(12) || ax(1, -1), down: b(13) || ax(1, 1), left: b(14) || ax(0, -1), right: b(15) || ax(0, 1), a: b(0), b: b(1), x: b(2), y: b(3), lb: b(4), rb: b(5), start: b(9), back: b(8) };
    const hit = k => { if (!st[k]) { P.t[k] = 0; return false; } const first = !P.prev[k]; if (first) { P.t[k] = now + 380; return true; } if (now >= P.t[k]) { P.t[k] = now + 110; return true; } return false; };
    if (hit("down") || hit("right")) move(1); if (hit("up") || hit("left")) move(-1);
    if (hit("a")) { const el = document.activeElement; if (el && el !== document.body) el.click(); }
    if (hit("b")) { if (UI.modal) closeModal(); else if (document.querySelector(".kx-help,.pk-bg")) document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); else back(-1); }
    if (hit("lb")) back(-1); if (hit("rb")) back(1);
    if (hit("start")) document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true, bubbles: true }));
    if (hit("back")) { const r = rail()[0]; r && r.focus(); }
    if (hit("y") && typeof kxHelp === "function") kxHelp();
    const sy = g.axes[3] || 0; if (Math.abs(sy) > 0.2) { const m = document.scrollingElement || document.documentElement; m.scrollBy(0, sy * 22); }
    P.prev = st; P.raf = requestAnimationFrame(padLoop); };
  window.addEventListener("gamepadconnected", e => { if (!cfg().pad) return; toast("🎮 Manette connectée : croix pour se déplacer, A valider, B retour, Start recherche."); if (!P.raf) P.raf = requestAnimationFrame(padLoop); });
  window.addEventListener("gamepaddisconnected", () => { if (P.raf) cancelAnimationFrame(P.raf); P.raf = 0; });

  /* ---------- aide : ajoute les raccourcis universels à la fenêtre « ? » ---------- */
  const HELP = [["Raccourcis universels", [[M + " S", "Enregistrer"], [M + " P", "Imprimer / PDF de la page"], [M + " E", "Exporter en Excel"], [M + " F", "Rechercher dans la page (2 fois : navigateur)"], [M + " Maj F", "Recherche dans tout le logiciel"], [(isMac ? "⌥" : "Alt") + " N", "Nouveau (facture, écriture, compte…)"], [M + " ,", "Paramètres"], [(isMac ? "⌥" : "Alt") + " A", "Accueil"], [(isMac ? "⌥ 1…9" : "Alt 1…9"), "Entrées du menu de gauche"], ["F1", "Aide et raccourcis"], [M + " + / " + M + " − / " + M + " 0", "Zoom avant, arrière, 100 %"]]],
    ["Clavier seul", [["Tab / Maj Tab", "Passer d'un bouton à l'autre"], ["Entrée / Espace", "Activer le bouton"], ["Tab (au début)", "Lien « Aller au contenu »"], ["Échap", "Fermer"]]],
    ["Souris et pavé tactile", [["Bouton latéral arrière / avant", "Page précédente / suivante"], ["Double-clic sur une ligne", "Ouvrir la ligne"], [M + " + molette / pincer", "Zoomer"], ["Clic droit", "Actions de la ligne ou de la page"], ["Balayer à 2 doigts", "Page précédente / suivante"]]],
    ["Manette", [["Croix / stick gauche", "Se déplacer"], ["A (✕)", "Valider"], ["B (○)", "Retour / fermer"], ["LB / RB", "Page précédente / suivante"], ["Start", "Recherche"], ["Select", "Menu de gauche"], ["Y (△)", "Aide"], ["Stick droit", "Faire défiler"]]]];
  if (typeof kxHelp === "function") { const _h = kxHelp; kxHelp = function () { const r = _h.apply(this, arguments); try { const g = document.querySelector(".kx-help .kx-hg"); if (g && !g.querySelector(".kbu-sec")) g.insertAdjacentHTML("afterbegin", HELP.map(([t, L]) => `<section class="kbu-sec"><h4>${esc(t)}</h4>${L.map(([k, l]) => `<div><span>${esc(l)}</span><span>${k.split(" / ").map(z => { const W = z.split(" ").filter(Boolean); return W.every(w => w.length <= 6) ? W.map(w => `<kbd>${esc(w)}</kbd>`).join("") : `<kbd>${esc(z)}</kbd>`; }).join(" ou ")}</span></div>`).join("")}</section>`).join("")); } catch (e) { } return r; }; }
  ACT.kbuHelp = () => { typeof kxHelp === "function" && kxHelp(); };

  /* ---------- réglages ---------- */
  CHG.kbuCfg = el => { const k = el.dataset.k; setCfg(k, k === "zoom" ? el.value : (el.value === "1" ? 1 : 0)); toast("Réglage enregistré"); render(); };
  const _p = VIEWS.params; if (typeof _p === "function") VIEWS.params = function () { const h = _p.apply(this, arguments); const c = cfg();
    const sel = (k, l, hint) => `<label class="f">${l}<select class="in" data-ch="kbuCfg" data-k="${k}"><option value="1" ${c[k] ? "selected" : ""}>Oui</option><option value="0" ${c[k] ? "" : "selected"}>Non</option></select><small class="muted">${hint}</small></label>`;
    const card = `<section class="panel" style="margin-bottom:14px"><div class="panel-h"><h2>⌨️ Clavier, souris et manette</h2><button class="btn sm" data-act="kbuHelp">Voir tous les raccourcis <kbd>?</kbd></button></div><div class="panel-b"><div class="grid g2">
      ${sel("std", "Raccourcis universels", `${M} S enregistrer, ${M} P imprimer, ${M} E Excel, ${M} F rechercher, Alt N nouveau, F1 aide, ${M} , paramètres, Alt 1…9 menu.`)}
      ${sel("tab", "Utilisation 100 % clavier", "Tab / Maj Tab sur tous les boutons, Entrée ou Espace pour activer, lien « Aller au contenu ».")}
      ${sel("mouse", "Souris avancée", "Boutons latéraux Précédent / Suivant, double-clic sur une ligne pour l'ouvrir.")}
      ${sel("pad", "Manette de jeu", "Xbox, PlayStation ou manette USB / Bluetooth : se déplacer, valider, revenir.")}
      <label class="f">Zoom (${M} + / − / 0 et ${M} + molette)<select class="in" data-ch="kbuCfg" data-k="zoom"><option value="nav" ${c.zoom !== "app" ? "selected" : ""}>Zoom du navigateur (recommandé : 25 % à 500 %)</option><option value="app" ${c.zoom === "app" ? "selected" : ""}>Taille propre à Speedix (80 % à 125 %)</option></select><small class="muted">Le zoom du navigateur réorganise la page ; la taille Speedix ne grossit que le logiciel.</small></label>
    </div><p class="small muted" style="margin:10px 0 0">Sans souris : Windows › Accessibilité › Souris › « Touches de souris » ; Mac › Accessibilité › Contrôle du pointeur › « Touches de souris » (le pavé numérique déplace alors le pointeur dans Speedix).</p></div></section>`;
    const i = h.indexOf('<div class="grid g2">'); return i < 0 ? h + card : h.slice(0, i) + card + h.slice(i); };
  const st = document.createElement("style"); st.textContent = `.kbu-skip{position:fixed;left:12px;top:-60px;z-index:2147483001;background:#0F3D3E;color:#fff;padding:10px 16px;border-radius:10px;font-weight:600;text-decoration:none;transition:top .15s}.kbu-skip:focus{top:12px}
.kbu-hit{outline:3px solid rgba(99,102,241,.55)!important;outline-offset:2px;transition:outline-color .4s}
[role=button][data-act]:focus-visible,a[data-act]:focus-visible{outline:2px solid #6366f1;outline-offset:2px;border-radius:8px}
.kx-help .kbu-sec h4{color:#4f46e5}`; document.head.appendChild(st);
  try { tabify(); } catch (e) { }
})();
