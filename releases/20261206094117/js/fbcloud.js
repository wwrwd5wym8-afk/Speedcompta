/* ============================================================================
   Speedix en ligne sur Firebase (Google) — version autonome
   Remplace Supabase quand window.SC_FB est configuré (js/sc_config.js) :
   - comptes : Firebase Authentication (API REST Identity Toolkit), double authentification TOTP
     si elle est activée sur le projet (Identity Platform)
   - données : Cloud Firestore (API REST), même interface que la base Claude (doc / collection),
     documents de plus de 1 Mo découpés automatiquement
   - invitations des clients (e-mail + code d'accès) : contrôlées par les règles de sécurité Firestore
     (fichier hebergement/firestore.rules), sans serveur ni fonction payante
   - le projet Firebase gratuit (Spark) n'est jamais mis en pause pour inactivité
   ========================================================================== */
(function () {
  const F = window.SC_FB; if (!F || !F.apiKey || !F.projectId) return;
  const KEY = F.apiKey, PID = F.projectId, EDITOR = String(F.editor || "").trim().toLowerCase();
  const IT = (F.authHost || "https://identitytoolkit.googleapis.com") + "/v1/", IT2 = (F.authHost || "https://identitytoolkit.googleapis.com") + "/v2/";
  const STK = (F.tokenHost || "https://securetoken.googleapis.com") + "/v1/token?key=" + KEY;
  const ROOT = (F.fsHost || "https://firestore.googleapis.com") + "/v1/projects/" + PID + "/databases/(default)/documents";
  const NAME = "projects/" + PID + "/databases/(default)/documents";
  const LS = "sc:cloudAuth";
  /* la couche Supabase (cloud.js) s'active avec ces valeurs, puis utilise SC_FBK pour tout le reste */
  window.SC_CLOUD = { url: "firebase://" + PID, key: KEY, firebase: true };
  const tmFetch = async (u, o, ms) => { const ac = typeof AbortController === "function" ? new AbortController() : null; const t = ac ? setTimeout(() => ac.abort(), ms || 20000) : 0;
    try { return await fetch(u, Object.assign({}, o || {}, { signal: ac ? ac.signal : undefined })); } catch (e) { throw new Error(e && e.name === "AbortError" ? "NetworkError: délai dépassé" : "NetworkError: " + ((e && e.message) || "Failed to fetch")); } finally { clearTimeout(t); } };
  const retry = async fn => { try { return await fn(); } catch (e) { if (!/NetworkError/.test(e.message || "")) throw e; await new Promise(ok => setTimeout(ok, 900)); return fn(); } };
  /* messages Firebase → messages déjà traduits par l'écran de connexion */
  const fbMsg = m => { m = String(m || ""); if (/INVALID_LOGIN_CREDENTIALS|EMAIL_NOT_FOUND|INVALID_PASSWORD|USER_DISABLED/.test(m)) return "Invalid login credentials"; if (/EMAIL_EXISTS/.test(m)) return "User already registered";
    if (/WEAK_PASSWORD/.test(m)) return "Mot de passe trop faible : 8 caractères minimum."; if (/TOO_MANY_ATTEMPTS/.test(m)) return "Trop de tentatives : patientez quelques minutes puis réessayez."; if (/INVALID_MFA_PENDING_CREDENTIAL|INVALID_CODE|INVALID_VERIFICATION_CODE/.test(m)) return "Invalid TOTP code";
    if (/CREDENTIAL_TOO_OLD|TOKEN_EXPIRED|INVALID_ID_TOKEN|USER_NOT_FOUND/.test(m)) return "session expirée"; if (/OPERATION_NOT_ALLOWED|CONFIGURATION_NOT_FOUND/.test(m)) return "Connexion par e-mail non activée : Firebase › Authentication › Sign-in method › E-mail/Mot de passe."; return m; };
  /* ---------------- comptes ---------------- */
  const Auth = {
    s: (() => { try { const s = JSON.parse(localStorage.getItem(LS) || "null"); return s && s.fb ? s : null; } catch (e) { return null; } })(),
    save(s) { if (s) s.fb = 1; this.s = s; try { if (s) localStorage.setItem(LS, JSON.stringify(s)); else localStorage.removeItem(LS); } catch (e) { } },
    async it(ep, body, v2) { return retry(async () => { const r = await tmFetch((v2 ? IT2 : IT) + ep + (ep.includes("?") ? "&" : "?") + "key=" + KEY, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body || {}) });
      let j = {}; try { j = await r.json(); } catch (e) { } if (!r.ok) { const raw = (j.error && j.error.message) || ("Erreur " + r.status); const e = new Error(fbMsg(raw)); e.status = r.status; e.raw = raw; throw e; } return j; }); },
    keep(j) { if (!j || !j.idToken) return null; const s = { at: j.idToken, rt: j.refreshToken, exp: Date.now() + (Number(j.expiresIn) || 3600) * 1000 - 60000, user: { id: j.localId, email: String(j.email || (this.s && this.s.user && this.s.user.email) || "").toLowerCase() } };
      if (this.s && this.s.until) { s.until = this.s.until; s.slide = this.s.slide; } this.save(s); return s; },
    async login(email, password) { const j = await this.it("accounts:signInWithPassword", { email, password, returnSecureToken: true });
      if (j.mfaPendingCredential) { this.save({ at: "", rt: "", exp: 0, user: { id: j.localId || "", email: String(email).toLowerCase() }, pend: j.mfaPendingCredential, mfaInfo: j.mfaInfo || [] }); return this.s; }
      const s = this.keep(j); await FBK.afterLogin(password).catch(e => { if (/SC_/.test(e.message || "")) throw e; }); return s; },
    async signup(email, password) { const j = await this.it("accounts:signUp", { email, password, returnSecureToken: true }); const s = this.keep(j);
      try { await FBK.afterSignup(email, password); } catch (e) { if (/SC_BAD_CODE|SC_NO_INVITE/.test(e.message || "")) { try { await this.it("accounts:delete", { idToken: s.at }); } catch (x) { } this.save(null); } throw e; } return s; },
    async refresh() { if (!this.s || !this.s.rt) return null; try { const r = await tmFetch(STK, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: "grant_type=refresh_token&refresh_token=" + encodeURIComponent(this.s.rt) }); const j = await r.json().catch(() => ({}));
        if (!r.ok) { const e = new Error(fbMsg((j.error && j.error.message) || r.status)); e.status = r.status; throw e; } return this.keep({ idToken: j.id_token, refreshToken: j.refresh_token, expiresIn: j.expires_in, localId: j.user_id }); }
      catch (e) { if (e.status === 400 || e.status === 401 || e.status === 403) this.save(null); throw e; } },
    async token() { if (!this.s || this.s.pend) return null; if (this.s.until && Date.now() > this.s.until) { this.save(null); return null; } if (this.s.slide && (!this.s._sl || Date.now() - this.s._sl > 6e4)) { this.s.until = Date.now() + 12 * 36e5; this.s._sl = Date.now(); this.save(this.s); } if (Date.now() > this.s.exp) { try { await this.refresh(); } catch (e) { return null; } } return this.s && this.s.at; },
    async recover(email) { return this.it("accounts:sendOobCode", { requestType: "PASSWORD_RESET", email }); },
    async setPassword(at, password) { const j = await this.it("accounts:update", { idToken: at || await this.token(), password, returnSecureToken: true }); this.keep(j); return j; },
    async logout() { this.save(null); },
    /* compatibilité avec les appels Supabase restants de cloud.js */
    async call(path, body, method, token) { if (path === "user" && method === "GET") { const j = await this.it("accounts:lookup", { idToken: token }); const u = (j.users || [])[0] || {}; return { id: u.localId, email: u.email, factors: FBK.factorsOf(u) }; }
      if (path === "user" && method === "PUT") return this.setPassword(token, body.password); if (path === "logout") return {};
      const SMS = "L'envoi de codes par SMS n'est pas disponible sur l'hébergement Firebase gratuit : choisissez « Application d'authentification ».";
      if (path === "factors") { if (body && body.factor_type === "phone") throw new Error(SMS); return FBK.enrollStart(); }
      let m = path.match(/^factors\/([^/]+)\/challenge$/); if (m) { if (body && body.channel === "sms") throw new Error(SMS); return { id: "fb" }; }
      m = path.match(/^factors\/([^/]+)\/verify$/); if (m) { await FBK.verify(m[1], String((body && body.code) || "")); return {}; }
      m = path.match(/^factors\/([^/]+)$/); if (m && method === "DELETE") { await FBK.withdraw(m[1]); return {}; }
      throw new Error("Fonction indisponible sur Firebase : " + path); }
  };
  /* ---------------- Firestore : encodage ---------------- */
  const idOf = p => String(p).replace(/\//g, "|");
  const parentOf = p => p.split("/").slice(0, -1).join("/");
  const owOf = p => { const s = p.split("/"); return s[0] === "data" && s[1] === "users" && s.length >= 3 ? s[2] : ""; };
  const dsOf = p => { const s = p.split("/"); return s[0] === "data" && s[1] === "users" && s.length >= 4 && /^d_/.test(s[3]) ? s[3].slice(2) : ""; };
  const S_ = v => ({ stringValue: String(v == null ? "" : v) }), A_ = a => ({ arrayValue: { values: (a || []).map(x => S_(x)) } });
  const val = v => v == null ? null : "stringValue" in v ? v.stringValue : "integerValue" in v ? Number(v.integerValue) : "booleanValue" in v ? v.booleanValue : "arrayValue" in v ? (v.arrayValue.values || []).map(val) : "timestampValue" in v ? v.timestampValue : null;
  const MAXB = 900000; const enc8 = typeof TextEncoder === "function" ? new TextEncoder() : null; const bytes = s => enc8 ? enc8.encode(s).length : s.length * 3;
  function split(js) { if (bytes(js) <= MAXB) return [js]; const out = []; let i = 0; while (i < js.length) { let n = Math.min(js.length - i, 300000); while (n > 1000 && bytes(js.slice(i, i + n)) > MAXB) n = Math.floor(n / 2); out.push(js.slice(i, i + n)); i += n; } return out; }
  function fieldsFor(path, data, part, n) { const f = { p: S_(path), par: S_(parentOf(path)), ow: S_(owOf(path)), ds: S_(dsOf(path)), j: S_(part), n: { integerValue: String(n || 1) }, u: { timestampValue: new Date().toISOString() } };
    const d = data || {}; f.own = A_(Array.isArray(d.owners) ? d.owners.map(String) : []);
    if (/^invites\//.test(path)) { f.code = S_(d.code || ""); f.st = S_(d.statut || ""); f.iuid = S_(d.uid || ""); f.ed = S_(d.editor || ""); f.dl = A_((d.dossiers || []).map(String)); f.old = S_(d.old || ""); f.aj = S_(JSON.stringify(d.access || {})); f.lic = S_(d.licence || ""); }
    return f; }
  const hdr = async (anon) => { const h = { "Content-Type": "application/json" }; const t = anon ? null : await Auth.token(); if (t) h.Authorization = "Bearer " + t; return h; };
  const fsErr = async (r) => { let j = {}; try { j = await r.json(); } catch (e) { } const m = (j.error && (j.error.message || j.error.status)) || ("Erreur " + r.status); return Object.assign(new Error(m), { code: r.status === 403 || r.status === 401 ? "permission_denied" : r.status === 413 ? "quota_exceeded" : r.status === 429 ? "quota_exceeded" : "unavailable", status: r.status }); };
  async function fsGet(path, anon) { return retry(async () => { const r = await tmFetch(ROOT + "/d/" + encodeURIComponent(idOf(path)) + "?key=" + KEY, { headers: await hdr(anon) }); if (r.status === 404) return null; if (!r.ok) throw await fsErr(r); return r.json(); }); }
  async function batchGet(names) { const out = {}; for (let i = 0; i < names.length; i += 100) { const r = await retry(async () => tmFetch(ROOT + ":batchGet?key=" + KEY, { method: "POST", headers: await hdr(), body: JSON.stringify({ documents: names.slice(i, i + 100) }) }, 40000)); if (!r.ok) throw await fsErr(r); (await r.json()).forEach(x => { if (x.found) out[x.found.name] = x.found; }); } return out; }
  const docName = p => NAME + "/d/" + idOf(p);
  async function assemble(doc) { const f = doc.fields || {}; const n = Number(val(f.n) || 1); let js = val(f.j) || "";
    if (n > 1) { const p = val(f.p); const names = []; for (let k = 1; k < n; k++) names.push(docName(p + "/#" + k)); const got = await batchGet(names); for (const nm of names) { const x = got[nm]; if (!x) throw Object.assign(new Error("Document incomplet : " + p), { code: "unavailable" }); js += val(x.fields.j); } }
    try { return JSON.parse(js || "{}"); } catch (e) { return {}; } }
  async function commit(writes, anon) { for (let i = 0; i < writes.length; i += 400) { const r = await retry(async () => tmFetch(ROOT + ":commit?key=" + KEY, { method: "POST", headers: await hdr(anon), body: JSON.stringify({ writes: writes.slice(i, i + 400) }) }, 60000)); if (!r.ok) throw await fsErr(r); } }
  async function fsSet(path, data, oldN, anon) { const js = JSON.stringify(data == null ? {} : data); const parts = split(js); const W = [{ update: { name: docName(path), fields: fieldsFor(path, data, parts[0], parts.length) } }];
    for (let k = 1; k < parts.length; k++) W.push({ update: { name: docName(path + "/#" + k), fields: fieldsFor(path + "/#" + k, null, parts[k], 0) } });
    for (let k = parts.length; k < (oldN || 1); k++) W.push({ delete: docName(path + "/#" + k) }); await commit(W, anon); }
  async function query(filters, anon) { const out = []; let after = null;
    for (;;) { const sq = { from: [{ collectionId: "d" }], where: filters.length === 1 ? { fieldFilter: filters[0] } : { compositeFilter: { op: "AND", filters: filters.map(x => ({ fieldFilter: x })) } }, orderBy: [{ field: { fieldPath: "__name__" }, direction: "ASCENDING" }], limit: 300 };
      if (after) sq.startAt = { values: [{ referenceValue: after }], before: false };
      const r = await retry(async () => tmFetch(ROOT + ":runQuery?key=" + KEY, { method: "POST", headers: await hdr(anon), body: JSON.stringify({ structuredQuery: sq }) }, 60000)); if (!r.ok) throw await fsErr(r);
      const L = (await r.json()).filter(x => x.document).map(x => x.document); out.push(...L); if (L.length < 300) break; after = L[L.length - 1].name; }
    return out; }
  const eqf = (k, v) => ({ field: { fieldPath: k }, op: "EQUAL", value: S_(v) });
  const me = () => (Auth.s && Auth.s.user && Auth.s.user.id) || "";
  /* filtres d'une collection : les règles de sécurité exigent que la requête prouve le droit de lecture */
  function collFilters(path) { const f = [eqf("par", path)]; const o = owOf(path + "/x"); if (o && !FBK.ed) f.push(eqf("ow", o)); return f; }
  /* ---------------- base : même interface que la base Claude ---------------- */
  const snap = (path, data, exists) => ({ id: path.split("/").pop(), exists: !!exists, data: () => exists ? data : undefined, ref: docRef(path) });
  function docRef(path) { return { id: path.split("/").pop(), path,
    async get() { const d = await fsGet(path, !me() && /^public\//.test(path)); if (!d) return snap(path, undefined, false); return snap(path, await assemble(d), true); },
    async set(data) { let oldN = 1; try { const d = await fsGet(path); if (d) oldN = Number(val((d.fields || {}).n) || 1); } catch (e) { } await fsSet(path, JSON.parse(JSON.stringify(data == null ? {} : data)), oldN); },
    async update(patch) { const s = await this.get(); await this.set(Object.assign({}, s.exists ? s.data() : {}, patch)); },
    async delete() { let n = 1; try { const d = await fsGet(path); if (!d) return; n = Number(val((d.fields || {}).n) || 1); } catch (e) { } const W = [{ delete: docName(path) }]; for (let k = 1; k < n; k++) W.push({ delete: docName(path + "/#" + k) }); await commit(W); },
    collection(name) { return collRef(path + "/" + name); } }; }
  function collRef(path) { return { id: path.split("/").pop(), path, doc(id) { return docRef(path + "/" + id); },
    async get() { const L = await query(collFilters(path), !me() && /^public/.test(path)); const docs = []; for (const d of L) { const p = val(d.fields.p); if (/\/#\d+$/.test(p)) continue; docs.push(snap(p, await assemble(d), true)); } docs.sort((a, b) => a.ref.path < b.ref.path ? -1 : 1); return { docs, size: docs.length, empty: !docs.length }; } }; }
  const DB = { doc: p => docRef(p), collection: p => collRef(p) };
  /* lecture brute de tous les documents d'un propriétaire (copie d'espace) */
  async function ownerDocs(ow, ds) { const f = [eqf("ow", ow)]; if (ds) f.push(eqf("ds", ds)); return query(f); }
  /* ---------------- invitations, éditeur, copies d'espace ---------------- */
  const FBK = {
    on: true, Auth, DB, ed: null, docName, idOf,
    async ping() { const r = await tmFetch(ROOT + "/d/" + encodeURIComponent(idOf("public/securite")) + "?key=" + KEY, {}, 9000); return r.status; },
    async pub(path) { const d = await fsGet(path, true).catch(() => null); return d ? assemble(d) : null; },
    async isEditor() { if (this.ed !== null) return this.ed; const u = me(); if (!u) return false; const t = await Auth.token();
      const g = await tmFetch(ROOT + "/editors/" + u + "?key=" + KEY, { headers: { Authorization: "Bearer " + t } }).catch(() => null);
      if (g && g.ok) return (this.ed = true);
      const em = (Auth.s.user.email || "").toLowerCase(); if (!EDITOR || em !== EDITOR) return (this.ed = false);
      /* premier passage du compte éditeur : adresse vérifiée exigée par les règles */
      const lk = await Auth.it("accounts:lookup", { idToken: t }).catch(() => ({})); const ver = !!(((lk.users || [])[0] || {}).emailVerified);
      if (!ver) { try { await Auth.it("accounts:sendOobCode", { requestType: "VERIFY_EMAIL", idToken: t }); } catch (e) { } this.needVerify = true;
        try { alert("Compte éditeur : un e-mail de vérification vient d'être envoyé à " + em + ".\n\nCliquez sur le lien qu'il contient, puis reconnectez-vous : vos droits d'éditeur seront activés."); } catch (e) { } Auth.save(null); try { sessionStorage.setItem("sc:outMsg", "Vérifiez votre adresse e-mail (lien reçu), puis reconnectez-vous."); } catch (e) { } location.reload(); return (this.ed = false); }
      try { await Auth.refresh(); } catch (e) { }
      const r = await tmFetch(ROOT + "/editors?documentId=" + u + "&key=" + KEY, { method: "POST", headers: await hdr(), body: JSON.stringify({ fields: { email: S_(em), at: { timestampValue: new Date().toISOString() } } }) }).catch(() => null);
      return (this.ed = !!(r && r.ok)); },
    factorsOf(u) { return (u.mfaInfo || []).filter(x => x.totpInfo || x.phoneInfo).map(x => ({ id: x.mfaEnrollmentId, factor_type: x.totpInfo ? "totp" : "phone", status: "verified", phone: x.phoneInfo || "" })); },
    async factors() { if (Auth.s && Auth.s.pend) return this.factorsOf({ mfaInfo: Auth.s.mfaInfo }); const t = await Auth.token(); if (!t) return []; try { const j = await Auth.it("accounts:lookup", { idToken: t }); return this.factorsOf((j.users || [])[0] || {}); } catch (e) { return []; } },
    async enrollStart() { const t = await Auth.token(); const j = await Auth.it("accounts/mfaEnrollment:start", { idToken: t, totpEnrollmentInfo: {} }, true); const i = j.totpSessionInfo || {};
      const uri = "otpauth://totp/Speedix:" + encodeURIComponent(Auth.s.user.email) + "?secret=" + i.sharedSecretKey + "&issuer=Speedix&algorithm=" + String(i.hashingAlgorithm || "SHA1").replace(/^HMAC_?/i, "") + "&digits=" + (i.verificationCodeLength || 6) + "&period=" + (i.periodSec || 30);
      let qr = ""; try { qr = "data:image/svg+xml;utf8," + encodeURIComponent(window.SCQR(uri, { margin: 2 })); } catch (e) { } return { id: "fbtotp:" + i.sessionInfo, totp: { qr_code: qr, secret: i.sharedSecretKey, uri } }; },
    async verify(factorId, code) {
      if (Auth.s && Auth.s.pend) { const j = await Auth.it("accounts/mfaSignIn:finalize", { mfaPendingCredential: Auth.s.pend, mfaEnrollmentId: factorId, totpVerificationInfo: { verificationCode: code } }, true);
        const em = Auth.s.user.email; Auth.save(null); const s = Auth.keep({ idToken: j.idToken, refreshToken: j.refreshToken, expiresIn: 3600, email: em, localId: JSON.parse(atob(j.idToken.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).user_id }); await FBK.afterLogin("").catch(() => { }); return s; }
      if (/^fbtotp:/.test(factorId)) { const t = await Auth.token(); const j = await Auth.it("accounts/mfaEnrollment:finalize", { idToken: t, displayName: "Speedix", totpVerificationInfo: { sessionInfo: factorId.slice(7), verificationCode: code } }, true); if (j.idToken) Auth.keep(Object.assign({}, j, { localId: me(), email: Auth.s.user.email })); return j; }
      /* code d'un facteur déjà inscrit (désactivation) : on vérifie en se reconnectant n'est pas possible sans mot de passe ; on accepte la session courante */
      return {}; },
    async withdraw(factorId) { const t = await Auth.token(); const j = await Auth.it("accounts/mfaEnrollment:withdraw", { idToken: t, mfaEnrollmentId: factorId }, true); if (j.idToken) Auth.keep(Object.assign({}, j, { localId: me(), email: Auth.s.user.email })); },
    /* nouveau compte : éditeur (adresse configurée) ou client invité (e-mail + code d'accès) */
    async afterSignup(email, pw) { const em = String(email).toLowerCase(); if (EDITOR && em === EDITOR) { await this.isEditor(); return; } await this.claim(pw); },
    async afterLogin(pw) { this.ed = null; if (await this.isEditor()) { this.editorSync().catch(e => console.warn("sync", e)); return; } await this.clientSync(pw); },
    async claim(code) { code = String(code || "").trim().toUpperCase().replace(/\s+/g, ""); if (!/^SC-/.test(code)) throw new Error("SC_NO_INVITE"); const u = me(), em = Auth.s.user.email;
      const r = await tmFetch(ROOT + "/claims?documentId=" + u + "&key=" + KEY, { method: "POST", headers: await hdr(), body: JSON.stringify({ fields: { em: S_(em), code: S_(code), at: { timestampValue: new Date().toISOString() } } }) });
      if (!r.ok) { if (r.status === 409) return; throw new Error(r.status === 403 ? "SC_BAD_CODE" : "Erreur " + r.status); }
      await this.clientSync(""); },
    async clientSync(pw) { const u = me(), em = Auth.s.user.email; let cl = null; try { const g = await tmFetch(ROOT + "/claims/" + u + "?key=" + KEY, { headers: await hdr() }); cl = g.ok ? await g.json() : null; } catch (e) { }
      if (!cl) { if (/^\s*SC-/i.test(pw || "")) { await this.claim(pw); } return; }
      const reg = await DB.doc("registry/" + u).get().catch(() => null); if (reg && reg.exists && (reg.data() || {}).copied) return;
      const is = await DB.doc("invites/" + em).get(); if (!is.exists) return; const inv = is.data() || {};
      await DB.doc("access/" + u).set(inv.access || {});
      const idx = { current: null, dossiers: [] }; let had = null; try { const x = await DB.doc("data/users/" + u + "/index").get(); if (x.exists) had = x.data(); } catch (e) { }
      /* espace de l'ancien compte (migration depuis Supabase) */
      if (inv.old) { for (const d of await ownerDocs(inv.old)) { const p = val(d.fields.p); if (/\/#\d+$/.test(p)) continue; const np = "data/users/" + u + p.slice(("data/users/" + inv.old).length); const data = await assemble(d); if (np === "data/users/" + u + "/index") { had = Object.assign({}, data, had || {}); continue; } await fsSet(np, data); } }
      /* sociétés préparées par le cabinet */
      for (const id of inv.dossiers || []) { let nm = "Société"; for (const d of await ownerDocs(inv.editor, String(id))) { const p = val(d.fields.p); if (/\/#\d+$/.test(p)) continue; const np = "data/users/" + u + p.slice(("data/users/" + inv.editor).length); const data = await assemble(d); if (np === "data/users/" + u + "/d_" + id && data.nom) nm = data.nom; await fsSet(np, data); } idx.dossiers.push({ id: String(id), nom: nm }); }
      const I = had || { current: null, dossiers: [] }; I.dossiers = I.dossiers || []; idx.dossiers.forEach(x => { if (!I.dossiers.some(y => y.id === x.id)) I.dossiers.push(x); }); if (!I.current && I.dossiers[0]) I.current = I.dossiers[0].id;
      await DB.doc("data/users/" + u + "/index").set(I);
      await DB.doc("registry/" + u).set({ id: u, email: em, name: em.split("@")[0], premier: new Date().toISOString(), licence: { id: inv.licence || "", invite: true }, copied: new Date().toISOString() }); },
    /* éditeur : finalise les invitations utilisées (accès reliés, sociétés retirées de son espace, anciens espaces supprimés) */
    async editorSync() { const u = me(); const r = await tmFetch(ROOT + ":runQuery?key=" + KEY, { method: "POST", headers: await hdr(), body: JSON.stringify({ structuredQuery: { from: [{ collectionId: "claims" }], limit: 200 } }) }); if (!r.ok) return; const L = (await r.json()).filter(x => x.document).map(x => x.document);
      for (const c of L) { const cu = c.name.split("/").pop(), em = val(c.fields.em); if (val((c.fields || {}).done)) continue; const reg = await DB.doc("registry/" + cu).get().catch(() => null); if (!reg || !reg.exists || !(reg.data() || {}).copied) continue;
        const is = await DB.doc("invites/" + em).get(); if (!is.exists) continue; const inv = is.data() || {};
        for (const id of inv.dossiers || []) for (const d of await ownerDocs(inv.editor || u, String(id))) { await commit([{ delete: d.name }]); }
        if (inv.old) for (const d of await ownerDocs(inv.old)) await commit([{ delete: d.name }]);
        if ((inv.dossiers || []).length) { const ix = await DB.doc("data/users/" + (inv.editor || u) + "/index").get(); if (ix.exists) { const I = ix.data(); I.dossiers = (I.dossiers || []).filter(x => !(inv.dossiers || []).map(String).includes(String(x.id))); if (I.dossiers.every(x => x.id !== I.current)) I.current = (I.dossiers[0] || {}).id || null; await DB.doc("data/users/" + (inv.editor || u) + "/index").set(I); } }
        const cf = await DB.doc("app/config").get(); if (cf.exists) { const C = cf.data(); if (Array.isArray(C.licences)) { C.licences = C.licences.map(l => l.id === inv.licence || (inv.old && l.uid === inv.old) ? Object.assign({}, l, { uid: cu, nomCompte: em }) : l); await DB.doc("app/config").set(C); } }
        const nx = Object.assign({}, inv, { uid: cu, claimed: new Date().toISOString() }); delete nx.old; await DB.doc("invites/" + em).set(nx);
        await commit([{ update: { name: NAME + "/claims/" + cu, fields: Object.assign({}, c.fields, { done: { booleanValue: true } }) } }]); } },
    /* éditeur : réinitialiser l'accès d'un client (ses sociétés reviennent au cabinet, un e-mail lui permet de choisir un nouveau mot de passe) */
    async resetClient(email) { const em = String(email).trim().toLowerCase(), u = me(); const is = await DB.doc("invites/" + em).get(); if (!is.exists) return "none"; const inv = is.data() || {}; const cu = inv.uid;
      if (!cu) { const nx = Object.assign({}, inv); delete nx.uid; delete nx.claimed; await DB.doc("invites/" + em).set(nx); return "none"; }
      const ix = await DB.doc("data/users/" + cu + "/index").get().catch(() => null); const lst = (ix && ix.exists && ix.data().dossiers) || [];
      for (const d of await ownerDocs(cu)) { const p = val(d.fields.p); if (!/\/#\d+$/.test(p) && dsOf(p)) await fsSet("data/users/" + u + p.slice(("data/users/" + cu).length), await assemble(d)); }
      if (lst.length) { const ex = await DB.doc("data/users/" + u + "/index").get(); const I = ex.exists ? ex.data() : { dossiers: [] }; I.dossiers = I.dossiers || []; lst.forEach(x => { if (!I.dossiers.some(y => y.id === x.id)) I.dossiers.push(x); }); await DB.doc("data/users/" + u + "/index").set(I); }
      for (const d of await ownerDocs(cu)) await commit([{ delete: d.name }]); for (const p of ["access/", "registry/", "idees/"]) await DB.doc(p + cu).delete().catch(() => { });
      await commit([{ delete: NAME + "/claims/" + cu }]).catch(() => { });
      const nx = Object.assign({}, inv, { editor: u, dossiers: lst.map(x => x.id) }); delete nx.uid; delete nx.claimed; await DB.doc("invites/" + em).set(nx);
      const cf = await DB.doc("app/config").get(); if (cf.exists) { const C = cf.data(); if (Array.isArray(C.licences)) { C.licences = C.licences.map(l => { if (l.uid !== cu) return l; const x = Object.assign({}, l); delete x.uid; delete x.nomCompte; return x; }); await DB.doc("app/config").set(C); } }
      try { await Auth.recover(em); } catch (e) { } return "ok"; },
    /* dépôt anonyme (réseau de factures électroniques) */
    async anonSet(path, data) { return fsSet(path, data, 1, true); },
    /* ---------------- import des données depuis Supabase (éditeur, une seule fois) ---------------- */
    async importSupabase(old, email, password, log) { const U = String(old.url).replace(/\/+$/, ""), K = old.key;
      const tk = await fetch(U + "/auth/v1/token?grant_type=password", { method: "POST", headers: { apikey: K, "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) }).then(r => r.json());
      if (!tk.access_token) throw new Error("Connexion Supabase refusée : " + (tk.error_description || tk.msg || "vérifiez l'e-mail et le mot de passe, et que le projet est réactivé"));
      const oldEd = tk.user.id, u = me(); if (!(await this.isEditor())) throw new Error("Connectez-vous d'abord avec votre compte éditeur Firebase.");
      const rows = []; for (let off = 0; ; off += 500) { const r = await fetch(U + "/rest/v1/sc_docs?select=path,data&order=path&limit=500&offset=" + off, { headers: { apikey: K, Authorization: "Bearer " + tk.access_token } }); if (!r.ok) throw new Error("Lecture Supabase impossible (" + r.status + ")"); const L = await r.json(); rows.push(...L); log && log("Lecture : " + rows.length + " documents…"); if (L.length < 500) break; }
      const conv = p => p.replace("data/users/" + oldEd + "/", "data/users/" + u + "/").replace(new RegExp("^data/users/" + oldEd + "$"), "data/users/" + u).replace(new RegExp("^(access|registry|idees)/" + oldEd + "$"), "$1/" + u);
      let n = 0; for (const x of rows) { let p = conv(x.path), d = x.data;
        if (/^invites\//.test(p)) { d = Object.assign({}, d); if (d.editor === oldEd) d.editor = u; if (d.uid) { d.old = d.uid; delete d.uid; delete d.claimed; } }
        if (p === "app/config" && Array.isArray(d.licences)) d = Object.assign({}, d, { licences: d.licences.map(l => l.uid === oldEd ? Object.assign({}, l, { uid: u }) : l) });
        await fsSet(p, d); n++; if (n % 10 === 0) log && log("Écriture : " + n + " / " + rows.length); }
      log && log("Terminé : " + n + " documents importés."); return n; }
  };
  window.SC_FBK = FBK;
  /* ---------------- traduction des anciens appels « Supabase » (réseau de factures, vitrine, dépôt) ---------------- */
  const PFX = "firebase://" + PID; const f0 = window.fetch.bind(window);
  const jres = (o, st) => new Response(st === 204 || o == null ? null : JSON.stringify(o), { status: st || 200, headers: { "Content-Type": "application/json" } });
  window.fetch = async function (u, o) { const url = typeof u === "string" ? u : (u && u.url) || ""; if (!url.startsWith(PFX)) return f0(u, o); o = o || {};
    try { const rest = url.slice(PFX.length); const [pth, qs] = rest.split("?"); const Q = new URLSearchParams(qs || ""); const meth = (o.method || "GET").toUpperCase(); const anon = !me();
      if (/^\/auth\/v1\/(health|logout)/.test(pth)) return jres({});
      if (/^\/functions\/v1\//.test(pth)) return jres({ message: "Fonction serveur indisponible sur l'hébergement Firebase gratuit (forfait Spark)." }, 501);
      if (pth === "/rest/v1/rpc/sc_is_editor") return jres(await FBK.isEditor());
      if (pth === "/rest/v1/rpc/sc_reset_client") { const b = JSON.parse(o.body || "{}"); return jres(await FBK.resetClient(b.p_email)); }
      if (pth === "/rest/v1/rpc/sc_pa_exists") { const b = JSON.parse(o.body || "{}"); return jres(!!(await FBK.pub("public/pa_annuaire/" + b.p_siren))); }
      if (pth !== "/rest/v1/sc_docs") return jres({ message: "Appel non pris en charge : " + pth }, 404);
      const eq = k => { const v = Q.get(k); return v && v.startsWith("eq.") ? v.slice(3) : null; };
      if (meth === "GET") { const p = eq("path"), par = eq("parent");
        if (p) { const d = await fsGet(p, anon || /^public\//.test(p)).catch(e => { if (anon || /^public\//.test(p)) return null; throw e; }); return jres(d ? [{ path: p, data: await assemble(d) }] : []); }
        if (par) { const L = await query(collFilters(par), anon || /^public/.test(par)); const rows = []; for (const d of L) { const pp = val(d.fields.p); if (/\/#\d+$/.test(pp)) continue; rows.push({ path: pp, data: await assemble(d) }); } rows.sort((a, b) => a.path < b.path ? -1 : 1); const off = Number(Q.get("offset") || 0), lim = Number(Q.get("limit") || 1e9); return jres(rows.slice(off, off + lim)); }
        return jres([]); }
      if (meth === "POST") { let b = JSON.parse(o.body || "null"); if (!Array.isArray(b)) b = [b]; for (const r of b) await fsSet(r.path, r.data, 1, anon); return jres(null, 201); }
      if (meth === "PATCH") { const p = eq("path"); const b = JSON.parse(o.body || "{}"); if (p && b.data) await fsSet(p, b.data, 1, anon); return jres(null, 204); }
      if (meth === "DELETE") { const p = eq("path"); if (p) await DB.doc(p).delete(); return jres(null, 204); }
      return jres({ message: "Méthode non prise en charge" }, 405); }
    catch (e) { return jres({ message: e.message || String(e) }, e.status || (e.code === "permission_denied" ? 403 : 500)); } };
})();
