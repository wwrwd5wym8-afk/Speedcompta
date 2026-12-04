/* ============================================================================
   Speedix Ultra — thème visuel moderne de tout le logiciel (Paramètres › Apparence moderne › Style)
   Menu latéral sombre aux reflets menthe, en-tête épuré, cartes flottantes, onglets en pastilles,
   boutons dégradés, champs doux, tableaux aérés, fenêtres arrondies. Sans flou coûteux : fluide.
   ========================================================================== */
(function () {
  const css = `
html.uix{--ux-ink:#0B1F20;--ux-ink2:#4B5F60;--ux-mut:#7A8C8C;--ux-teal:#0F3D3E;--ux-teal2:#13585A;--ux-mint:#2BB3A0;--ux-gold:#F5B700;--ux-bg:#F2F5F5;--ux-line:rgba(15,61,62,.08);--ux-sh:0 1px 2px rgba(11,31,32,.04),0 14px 34px -20px rgba(11,31,32,.22);--ux-sh2:0 2px 4px rgba(11,31,32,.05),0 22px 44px -22px rgba(11,31,32,.32)}
html.uix body{background:radial-gradient(1100px 520px at 100% -8%,rgba(43,179,160,.10),transparent 62%),radial-gradient(800px 420px at 30% -18%,rgba(245,183,0,.07),transparent 60%),var(--ux-bg)!important;color:var(--ux-ink);letter-spacing:-.003em}
/* ---------- menu latéral ---------- */
html.uix .rail{background:linear-gradient(180deg,#0F3A3B 0%,#0B2C2D 55%,#092425 100%)!important;color:rgba(255,255,255,.74)!important;border-right:0!important;box-shadow:inset -1px 0 0 rgba(255,255,255,.04)}
html.uix .rail .brand2 .logo{color:#fff!important}html.uix .rail .brand2 .tag{color:rgba(255,255,255,.55)!important}
html.uix .rail .sc-mk .m-arc{stroke:#fff!important}html.uix .rail .sc-mk .m-hub{fill:#fff!important}html.uix .rail .sc-mk svg{filter:drop-shadow(0 4px 12px rgba(43,179,160,.45))}
html.uix .rail .nav2 a{color:rgba(255,255,255,.74)!important;border-radius:12px!important;margin:1px 10px!important;transition:background .15s,color .15s}
html.uix .rail .nav2 a .ic,html.uix .rail .nav2 a svg{stroke:currentColor;opacity:.85}
html.uix .rail .nav2 a:hover{background:rgba(255,255,255,.07)!important;color:#fff!important}
html.uix .rail .nav2 a.on{background:linear-gradient(90deg,rgba(43,179,160,.30),rgba(43,179,160,.10))!important;color:#fff!important;font-weight:700;box-shadow:inset 3px 0 0 var(--ux-gold),0 8px 22px -14px rgba(43,179,160,.8)!important}
html.uix .rail .nav2 a.on svg,html.uix .rail .nav2 a.on .ic{opacity:1;color:#7EE2D2}
html.uix .rail .navsep{border-color:rgba(255,255,255,.08)!important;background:rgba(255,255,255,.08)!important}
html.uix .rail .subnav{border-left-color:rgba(255,255,255,.14)!important}
html.uix .rail .subnav a{color:rgba(255,255,255,.62)!important;background:transparent!important;border:0!important;border-radius:9px!important}
html.uix .rail .subnav a:hover{color:#fff!important;background:rgba(255,255,255,.06)!important}
html.uix .rail .subnav a.on{color:#fff!important;background:rgba(255,255,255,.10)!important;font-weight:600;box-shadow:inset 2px 0 0 var(--ux-gold)!important}
html.uix .rail .nav2 .nb{background:var(--ux-gold)!important;color:#3A2A00!important;font-weight:700}
html.uix .rail .railbox{background:rgba(255,255,255,.05)!important;border:1px solid rgba(255,255,255,.08)!important;color:rgba(255,255,255,.72)!important;border-radius:16px!important}
html.uix .rail .railbox b,html.uix .rail .railbox .rb-t{color:#fff!important}
html.uix .rail .rb-btn{background:linear-gradient(135deg,var(--ux-mint),#1F8E80)!important;color:#fff!important;border:0!important;border-radius:10px!important}
html.uix .rail .rb-link{color:#7EE2D2!important}
html.uix .rail *{scrollbar-color:rgba(255,255,255,.18) transparent}
/* ---------- en-tête ---------- */
html.uix .hdr{background:rgba(255,255,255,.92)!important;border-bottom:1px solid var(--ux-line)!important;box-shadow:0 8px 24px -22px rgba(11,31,32,.4);backdrop-filter:none!important}
html.uix .hdr .srch input,html.uix .hdr .srch .in{background:#EEF3F3!important;border:1px solid transparent!important;border-radius:999px!important;height:40px;transition:background .15s,box-shadow .15s}
html.uix .hdr .srch input:focus{background:#fff!important;border-color:rgba(43,179,160,.5)!important;box-shadow:0 0 0 4px rgba(43,179,160,.14)!important}
html.uix .hdr .btn,html.uix .hdr button.btn{border-radius:12px!important}
html.uix .nh-host>*{border-radius:14px!important}
/* ---------- titres ---------- */
html.uix .pg-h h1,html.uix .topbar h1{font-size:30px!important;font-weight:800!important;letter-spacing:-.028em!important;color:var(--ux-ink)!important;line-height:1.12}
html.uix .eyebrow{color:var(--ux-teal2)!important;font-weight:700!important;letter-spacing:.12em!important;font-family:inherit!important;font-size:11px!important}
html.uix .eyebrow::before{content:"";display:inline-block;width:6px;height:6px;border-radius:50%;background:var(--ux-mint);margin-right:7px;vertical-align:middle;box-shadow:0 0 0 3px rgba(43,179,160,.18)}
html.uix .lead{color:var(--ux-ink2)!important}
/* ---------- onglets d'espace ---------- */
html.uix .sp-bar{background:#fff!important;border:1px solid var(--ux-line)!important;border-radius:18px!important;box-shadow:var(--ux-sh)!important;padding:10px 12px 12px!important;overflow:visible!important}
html.uix .sp-tabs{gap:4px!important;flex-wrap:wrap}
html.uix .sp-tab{border:0!important;border-radius:10px!important;padding:8px 14px!important;color:var(--ux-ink2)!important;background:transparent!important;box-shadow:none!important;font-weight:600;transition:background .15s,color .15s}
html.uix .sp-tab:hover{background:#EEF4F3!important;color:var(--ux-ink)!important}
html.uix .sp-tab.on{background:linear-gradient(135deg,#145A5B,#0F3D3E)!important;color:#fff!important;box-shadow:0 8px 18px -10px rgba(15,61,62,.7)!important}
html.uix .sp-tab.sp-cfg{border:1px solid var(--ux-line)!important}
/* ---------- cartes ---------- */
html.uix .card,html.uix .panel,html.uix .kcard,html.uix .sp-tile,html.uix .mod,html.uix .cta,html.uix .promo{border-radius:18px!important;border:1px solid var(--ux-line)!important;box-shadow:var(--ux-sh)!important;background:#fff}
html.uix .card-h,html.uix .panel-h{border-bottom:1px solid rgba(15,61,62,.05)!important}
html.uix .card-h h2,html.uix .panel-h h2{font-weight:750;letter-spacing:-.01em;color:var(--ux-ink)}
html.uix .kcard,html.uix .mod,html.uix .sp-tile,html.uix .wx-qi{transition:transform .18s ease,box-shadow .18s ease}
html.uix .kcard:hover,html.uix .mod:hover,html.uix .sp-tile:hover{transform:translateY(-3px);box-shadow:var(--ux-sh2)!important}
html.uix .kic{border-radius:14px!important;box-shadow:0 8px 18px -12px currentColor}
html.uix .cta{background:radial-gradient(400px 200px at 100% 0,rgba(43,179,160,.35),transparent 60%),linear-gradient(160deg,#145A5B,#0B2C2D)!important;border:0!important}
html.uix .banner{border-radius:14px!important;border:1px solid rgba(245,183,0,.35)!important;background:linear-gradient(90deg,#FFF8E1,#FFFBEF)!important}
/* ---------- boutons et champs ---------- */
html.uix .btn{border-radius:12px!important;font-weight:600;border-color:rgba(15,61,62,.12)!important;background:#fff;transition:transform .08s,box-shadow .15s,background .15s}
html.uix .btn:hover{background:#F3F8F7!important;box-shadow:0 6px 14px -10px rgba(11,31,32,.35)}
html.uix .btn.pri{background:linear-gradient(135deg,#17696A,#0F3D3E)!important;color:#fff!important;border-color:transparent!important;box-shadow:0 10px 20px -12px rgba(15,61,62,.75)!important}
html.uix .btn.pri:hover{background:linear-gradient(135deg,#1B7A7A,#124849)!important}
html.uix .btn.danger,html.uix .btn.ghost.danger{color:#C0362C!important}
html.uix .in,html.uix input.in,html.uix select.in,html.uix textarea.in{border-radius:12px!important;background:#F8FAFA;border-color:rgba(15,61,62,.12)!important}
html.uix .in:focus,html.uix select.in:focus,html.uix textarea.in:focus{background:#fff;border-color:rgba(43,179,160,.6)!important;box-shadow:0 0 0 4px rgba(43,179,160,.14)!important}
html.uix .pill{border-radius:999px!important}
/* ---------- tableaux ---------- */
html.uix .t th{background:#F7FAFA!important;color:#6B7F7F!important;font-size:10.5px!important;letter-spacing:.08em!important;border-bottom:1px solid var(--ux-line)!important}
html.uix .t td{border-bottom:1px solid rgba(15,61,62,.05)!important}
html.uix .t tbody tr:hover td{background:#F1F8F6!important}
html.uix .tw{border-radius:14px}
/* ---------- fenêtres, menus, notifications ---------- */
html.uix .modal-bg{background:rgba(8,22,22,.42)!important}
html.uix .modal{border-radius:22px!important;border:1px solid var(--ux-line);box-shadow:0 40px 90px -30px rgba(8,22,22,.55)!important}
html.uix .modal-h{border-bottom:0!important}
html.uix .toast{background:#0B1F20!important;color:#fff!important;border-radius:14px!important;box-shadow:0 18px 40px -16px rgba(0,0,0,.45)!important;border:1px solid rgba(255,255,255,.06)!important}
html.uix .kx-menu,html.uix .wx-ctx,html.uix .pk-box{border-radius:16px!important;box-shadow:0 24px 60px -24px rgba(8,22,22,.45)!important}
@media (max-width:900px){html.uix .pg-h h1,html.uix .topbar h1{font-size:24px!important}}`;
  const st = document.createElement("style"); st.id = "uixCss"; st.textContent = css; document.head.appendChild(st);
  const apply = () => { let c = {}; try { c = typeof uimCfg === "function" ? uimCfg() : {}; } catch (e) { } document.documentElement.classList.toggle("uix", c.on !== 0 && (c.style || "ultra") === "ultra"); };
  apply(); window.uixApply = apply;
  if (typeof modAfterRender === "function") { const _m = modAfterRender; modAfterRender = function () { const r = _m.apply(this, arguments); try { apply(); } catch (e) { } return r; }; }
})();
