/* ============================================================
   Finitions d'interface (audit bouton par bouton)
   - Un seul bouton « ⚙ Paramétrer » par écran : celui de la barre du module (les doublons
     de l'en-tête et du titre de page sont masqués quand il est présent).
   ============================================================ */
document.head.appendChild(Object.assign(document.createElement("style"), { textContent: `
body:has(.sp-cfg) .hdr-r .modgear, body:has(.sp-cfg) .pg-h .modgear2 { display: none !important; }
` }));
document.head.appendChild(Object.assign(document.createElement("style"), { textContent: `body:has(.sp-cfg) .main-in [data-act="modCfg"]:not(.sp-cfg) { display: none !important; }` }));
