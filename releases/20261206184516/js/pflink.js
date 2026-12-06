/* ============================================================================
   N° de dossier Speedix + lier un client Speedix existant à un cabinet
   - chaque société a un numéro unique et permanent : SPX-XXXX-XXXX (calculé depuis
     l'identifiant du dossier : identique partout, jamais réattribué), affiché dans
     Mes sociétés, l'accueil, les portefeuilles ; bouton copier
   - cabinet (votre cabinet ou un cabinet client) : « 🔗 Lier un client Speedix »
     recherche par nom, SIREN, SIRET, N° Speedix ou e-mail parmi vos clients et vos
     dossiers, puis lie :
       · accès partagé (recommandé) : le client garde son accès, le cabinet devient
         son expert-comptable et suit le dossier
       · reprise : le cabinet reprend seul le dossier, l'accès du client est suspendu
     délier, historique des deux côtés ; le client voit son cabinet et peut lui
     ouvrir sa comptabilité (Équipe › Inviter)
   ========================================================================== */
const SPX_A = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
function spxNum(id) { if (!id) return ""; let h1 = 0x811c9dc5, h2 = 0x01000193 ^ 0x5bd1e995; const s = String(id); for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619) >>> 0; h2 = Math.imul(h2 ^ c, 2246822519) >>> 0; }
  let n = (BigInt(h1) << 32n) | BigInt(h2), out = ""; for (let i = 0; i < 8; i++) { out = SPX_A[Number(n % 32n)] + out; n /= 32n; } return "SPX-" + out.slice(0, 4) + "-" + out.slice(4); }
const spxNorm = q => String(q || "").toUpperCase().replace(/[^0-9A-Z]/g, "").replace(/^SPX/, "");
const spxEsc = s => typeof esc === "function" ? esc(s) : String(s);
ACT.spxCopy = async el => { try { await navigator.clipboard.writeText(el.dataset.n); toast("N° de dossier copié ✓ " + el.dataset.n); } catch (e) { toast(el.dataset.n); } };
const spxChip = n => `<button class="spx-c" data-act="spxCopy" data-n="${spxEsc(n)}" title="N° de dossier Speedix : cliquez pour copier">${spxEsc(n)}</button>`;
/* affichage : Mes sociétés (liste et cartes), accueil */
(function () { const _m = modAfterRender; modAfterRender = function () { _m.apply(this, arguments); try {
  document.querySelectorAll(".dl-r[data-id] .dl-n small, .ds-card[data-id] small, [data-act='dsRow'][data-id] .dl-n small").forEach(sm => { if (sm.querySelector(".spx-c")) return; const r = sm.closest("[data-id]"); const id = r && r.dataset.id; if (!id) return; sm.insertAdjacentHTML("beforeend", " · " + spxChip(spxNum(id))); });
  if (UI.view === "dashboard" && typeof S !== "undefined" && S && S.id) { const h = document.querySelector(".page-h p, .dash-h p, .pg-h p"); if (h && !h.querySelector(".spx-c")) h.insertAdjacentHTML("beforeend", ` <span class="spx-w">Dossier ${spxChip(spxNum(S.id))}</span>`); } } catch (e) { } }; })();
/* ---------- candidats : vos clients et vos dossiers ---------- */
function plCands(cabId) { const out = [];
  licList().forEach(l => { if (l.id === cabId || pfType(l) === "cabinet") return; const ids = [].concat(l.dossiers || []); const dos = (l.pf && l.pf.dos) || []; out.push({ k: "lic", id: l.id, nom: l.client || l.email, email: l.email || "", siren: (dos.map(d => d.siren).find(Boolean)) || "", spx: ids.map(spxNum).concat(dos.map(d => d.spx).filter(Boolean)), sub: dos.map(d => d.nom).join(", "), l }); });
  if (cabId !== "me") ((typeof INDEX !== "undefined" && INDEX && INDEX.dossiers) || []).filter(d => !d.demo).forEach(d => out.push({ k: "dos", id: d.id, nom: d.nom, email: "", siren: (d.sum && d.sum.siren) || "", spx: [spxNum(d.id)], sub: "Dossier de votre espace", d }));
  return out; }
function plMatch(c, q) { const t = String(q || "").trim(); if (!t) return true; const n = spxNorm(t), dig = t.replace(/\D/g, ""), lo = t.toLowerCase();
  if (dig.length >= 9 && c.siren && dig.slice(0, 9) === c.siren.replace(/\D/g, "").slice(0, 9)) return true;
  if (n.length >= 4 && c.spx.some(s => spxNorm(s).includes(n))) return true;
  return (c.nom || "").toLowerCase().includes(lo) || (c.email || "").toLowerCase().includes(lo) || (c.sub || "").toLowerCase().includes(lo); }
function plLinked(cabId, c) { if (c.k === "lic") { const r = typeof ecRefOf === "function" ? ecRefOf(c.l) : ""; return r === cabId; } const K = licList().find(x => x.id === cabId); return !!(K && pfOf(K).dos.some(d => d.linkDos === c.id)); }
ACT.pfLink = el => { const cab = el.dataset.id; const K = cab === "me" ? (typeof cabMine === "function" && cabMine()) : licList().find(x => x.id === cab); if (!K) { toast("Cabinet introuvable"); return; } const nomCab = cab === "me" ? K.nom : K.client;
  const d = acpPop(`<div class="cb-pop"><div class="row" style="justify-content:space-between;align-items:center"><b style="font-size:18px">🔗 Lier un client Speedix à ${spxEsc(nomCab)}</b><button class="btn sm ghost" data-x>✕</button></div>
    <p class="small muted">Le client utilisait déjà Speedix ? Retrouvez-le par son <b>nom</b>, son <b>SIREN / SIRET</b>, son <b>N° de dossier Speedix</b> (SPX-…) ou son <b>e-mail</b>, puis liez-le : pas besoin de recréer son dossier.</p>
    <input class="in pl-q" placeholder="Nom, SIREN, SIRET, SPX-XXXX-XXXX ou e-mail" autofocus>
    <div class="pl-mode"><label><input type="radio" name="plm" value="share" checked><span><b>Accès partagé</b> <em>recommandé</em><small>Le client garde son accès. Votre cabinet devient son expert-comptable et suit son dossier.</small></span></label><label><input type="radio" name="plm" value="take"><span><b>Reprise du dossier</b><small>Le cabinet reprend seul le dossier ; l'accès du client est suspendu (réactivable).</small></span></label></div>
    <div class="pl-res"></div></div>`); d.querySelector(".exo").style.width = "min(640px,100%)";
  const res = d.querySelector(".pl-res"), q = d.querySelector(".pl-q"); const C = plCands(cab);
  const draw = () => { const L = C.filter(c => plMatch(c, q.value)).slice(0, 30); res.innerHTML = L.length ? L.map((c, i) => { const on = plLinked(cab, c); return `<div class="pl-r">${pfAv(c.nom, c.k === "lic" ? pfType(c.l) : "entreprise")}<div class="pl-n"><b>${spxEsc(c.nom)}</b><small>${spxEsc([c.k === "lic" ? "Client Speedix" + (c.email ? " · " + c.email : "") : c.sub, c.siren ? "SIREN " + c.siren : "", c.spx[0] || ""].filter(Boolean).join(" · "))}</small></div>${on ? `<span class="pill ok">Déjà lié</span>` : `<button class="btn sm pri" data-i="${C.indexOf(c)}">Lier</button>`}</div>`; }).join("") : `<p class="small muted" style="padding:10px 0">Aucun client trouvé. Vérifiez le numéro, ou créez-lui un accès depuis Offres et tarifs.</p>`;
    res.querySelectorAll("[data-i]").forEach(b => b.onclick = async () => { const c = C[Number(b.dataset.i)]; const take = (d.querySelector("input[name=plm]:checked") || {}).value === "take"; await plDo(cab, K, c, take); d.remove(); }); };
  q.addEventListener("input", draw); draw(); setTimeout(() => q.focus(), 50); d.querySelector("[data-x]").onclick = () => d.remove(); };
async function plDo(cab, K, c, take) { const nomCab = cab === "me" ? K.nom : K.client; const now = new Date().toISOString();
  if (c.k === "lic") { const l = c.l; const p = pfOf(l); p.ec = Object.assign(p.ec || {}, { ref: cab, linkedAt: now, mode: take ? "take" : "share" }); pfLog(l, "Lié au cabinet " + nomCab + (take ? " (reprise : accès suspendu)" : " (accès partagé)")); if (take) { l.statutAvant = l.statut || "actif"; l.statut = "suspendu"; }
    if (cab !== "me") { const P = pfOf(K); if (!P.dos.some(x => x.link === l.id)) P.dos.push({ id: pfId(), at: now, nom: (p.dos[0] && p.dos[0].nom) || l.client || l.email, siren: c.siren || "", forme: (p.dos[0] && p.dos[0].forme) || "", st: "actif", note: take ? "Repris" : "Accès partagé", link: l.id, spx: c.spx[0] || "" }); pfLog(K, "Client lié : " + (l.client || l.email) + (take ? " (reprise)" : " (accès partagé)")); }
    else { const M = cabMine(); if (M) cabLog(M, "Client lié : " + (l.client || l.email) + (take ? " (reprise)" : " (accès partagé)")); } }
  else { const dd = c.d; const P = pfOf(K); if (!P.dos.some(x => x.linkDos === dd.id)) P.dos.push({ id: pfId(), at: now, nom: dd.nom, siren: (dd.sum && dd.sum.siren) || "", forme: (dd.sum && dd.sum.forme) || "", st: "actif", note: take ? "Transféré au cabinet" : "Suivi partagé", linkDos: dd.id, spx: spxNum(dd.id) });
    if (take) { K.dossiers = [...new Set([].concat(K.dossiers || [], [dd.id]))]; } pfLog(K, "Dossier lié : " + dd.nom + " (" + spxNum(dd.id) + ")" + (take ? " · transféré à la première connexion du cabinet" : "")); }
  render(); try { if (cab === "me") await ADM.save("Cabinet : client lié"); await pfSave("Portefeuille : client lié"); } catch (e) { } toast("🔗 " + c.nom + " est lié à " + nomCab + " ✓"); }
ACT.plUnlink = async el => { const K = licList().find(x => x.id === el.dataset.cab); const id = el.dataset.id; const l = licList().find(x => x.id === id);
  if (l) { const p = pfOf(l); if (p.ec && p.ec.mode === "take" && l.statut === "suspendu") l.statut = l.statutAvant || "actif"; p.ec = { ref: "" }; pfLog(l, "Délié du cabinet " + (K ? K.client : "") + (l.statut !== "suspendu" ? " · accès rétabli" : "")); }
  if (K) { const P = pfOf(K); const i = P.dos.findIndex(x => x.link === id || x.linkDos === id); if (i >= 0) { const [x] = P.dos.splice(i, 1); pfLog(K, "Délié : " + x.nom); } } else { const M = cabMine(); if (M) cabLog(M, "Client délié : " + (l ? l.client || l.email : id)); }
  render(); try { await pfSave("Portefeuille : client délié"); if (!K) await ADM.save("Cabinet : client délié"); } catch (e) { } toast("Lien supprimé"); };
/* boutons « Lier » : portefeuille d'un cabinet, fiche Votre cabinet */
(function () { if (typeof pfDetail !== "function") return; const _d = pfDetail; pfDetail = function (l) { let h = _d.apply(this, arguments); if (pfType(l) !== "cabinet") return h;
  h = h.replace(/(<div class="pf-dh"><h3>[\s\S]*?<\/h3>)/, `$1<button class="btn sm pri" data-act="pfLink" data-id="${spxEsc(l.id)}">🔗 Lier un client Speedix</button>`);
  pfOf(l).dos.forEach(x => { if (!x.link && !x.linkDos) return; const tag = `<b class="pf-dn">${spxEsc(x.nom)}</b>`; h = h.replace(tag, tag + `<span class="pl-tag">🔗 ${x.link ? "client Speedix" : "dossier lié"}</span>${x.spx ? spxChip(x.spx) : ""}`); });
  return h.replace(/<button class="btn sm ghost" data-act="pfDel" data-id="([^"]+)"/g, (m, did) => { const x = pfOf(l).dos.find(y => y.id === did); return x && (x.link || x.linkDos) ? `<button class="btn sm ghost" data-act="plUnlink" data-cab="${spxEsc(l.id)}" data-id="${spxEsc(x.link || x.linkDos)}" title="Délier">⛓ Délier</button>` + m : m; }); }; })();
(function () { const _v = VIEWS.monCab; if (!_v) return; VIEWS.monCab = function () { let h = _v.apply(this, arguments); if (!cabMine()) return h;
  h = h.replace('<button class="btn sm" data-act="newSoc">＋ Nouvelle société</button>', '<span class="row" style="gap:6px"><button class="btn sm pri" data-act="pfLink" data-id="me">🔗 Lier un client Speedix</button><button class="btn sm" data-act="newSoc">＋ Nouvelle société</button></span>');
  return h.replace(/(<button class="ec-li" data-act="pfOpen" data-id="([^"]+)">[\s\S]*?<\/button>)/g, (m, all, id) => `<div class="pl-li">${all}<button class="btn sm ghost" data-act="plUnlink" data-id="${id}">⛓ Délier</button></div>`); }; })();
/* portefeuilles : N° Speedix des sous-dossiers liés à vos dossiers ; pfOf(l).dos[i].spx */
/* côté client : son cabinet sur Speedix et l'ouverture de sa comptabilité */
(function () { const _d = VIEWS.dossiers; if (!_d) return; VIEWS.dossiers = function () { const h = _d.apply(this, arguments); if (typeof pfEd === "function" && pfEd()) return h; try { const l = UI.access && UI.access.licence && licList().find(x => x.id === UI.access.licence); const e = l && typeof ecOf === "function" ? ecOf(l) : null; if (!e || e.src === "free") return h;
  const tip = `<div class="pl-cli">🔗 <span><b>${spxEsc(e.nom)}</b> suit votre dossier sur Speedix. Pour qu'il travaille directement dans votre comptabilité, invitez-le dans votre équipe : il gardera ses propres accès, vous les vôtres.</span>${VIEWS.equipe ? `<button class="btn sm pri" data-act="go" data-v="equipe">Inviter mon cabinet ›</button>` : ""}</div>`;
  const i = h.indexOf('<div class="ec-me">'); if (i < 0) return tip + h; const j = h.indexOf("</div>", h.indexOf("</div>", i) + 6) + 6; return h.slice(0, j) + tip + h.slice(j); } catch (x) { return h; } }; })();
document.head.appendChild(Object.assign(document.createElement("style"), { textContent: `.spx-c{all:unset;cursor:pointer;font:600 11px ui-monospace,Menlo,monospace;letter-spacing:.04em;color:#0F766E;background:#E7F1EF;border-radius:6px;padding:1px 6px;white-space:nowrap}.spx-c:hover{background:#D3E8E3}.spx-w{font-size:12.5px;color:#64748B;margin-left:6px}
.pl-q{width:100%;box-sizing:border-box;margin:10px 0;font-size:15px;padding:11px 12px}
.pl-mode{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px}.pl-mode label{display:flex;gap:8px;align-items:flex-start;padding:10px 12px;border:1px solid #E3EBEA;border-radius:12px;cursor:pointer}.pl-mode label:has(input:checked){border-color:#0F766E;background:#F4FAF8}.pl-mode b{font-size:13.5px}.pl-mode em{font-style:normal;font-size:11px;color:#0F766E;font-weight:700;margin-left:4px}.pl-mode small{display:block;font-size:12px;color:#64748B;margin-top:2px}
.pl-res{display:grid;gap:4px;max-height:46vh;overflow:auto}.pl-r{display:grid;grid-template-columns:40px minmax(0,1fr) auto;gap:10px;align-items:center;padding:8px 10px;border-radius:12px;border:1px solid #F0F3F2}.pl-r:hover{background:#FAFCFB}.pl-n b{display:block}.pl-n small{font-size:12px;color:#94A3B8}
.pl-tag{font-size:11px;font-weight:600;color:#0369A1;background:#E0F2FE;border-radius:6px;padding:1px 6px;margin-left:6px;white-space:nowrap}.pf-tr .spx-c{margin-left:6px}
.pl-li{display:flex;align-items:center;gap:6px}.pl-li .ec-li{flex:1}
.pl-cli{display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:12px 16px;margin:0 0 14px;border-radius:16px;background:#F0F9FF;border:1px solid #BAE6FD;font-size:13.5px;color:#0C4A6E}.pl-cli>span{flex:1;min-width:220px}
@media (max-width:700px){.pl-mode{grid-template-columns:1fr}}` }));
