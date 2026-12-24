/* Accounts for the game's own website: a name and a password, kept by Firebase (a free Google service). The game never stores a password,
   only the pass that Firebase gives back for it. LOGIN.key and LOGIN.project come from the Firebase console and are meant to be public:
   firestore.rules decides who may read and write what. While they are empty there are no accounts and progress stays in the browser. */
const LOGIN = {
  key: '', project: '',
  auth: 'https://identitytoolkit.googleapis.com/v1', token: 'https://securetoken.googleapis.com/v1', store: 'https://firestore.googleapis.com/v1'
};
const Login = {
  me: null, id: '', till: 0, asking: null, // me: { uid, name, refresh }. id: the pass for the next hour
  get on() { return !!(LOGIN.key && LOGIN.project); },
  /* Firebase wants an email address. Someone who gives only a name gets one that can never receive mail. */
  mail(n) { n = String(n).trim().toLowerCase(); return n.includes('@') ? n : n + '@duelchess.example.com'; },
  named(n) { n = String(n).trim(); return /^[a-z0-9_]{3,18}$/i.test(n) || (n.length < 200 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(n)); },
  async call(url, { method = 'POST', body, pass, keep } = {}) {
    let r, o; const text = body && JSON.stringify(body);
    try { r = await fetch(url, { method, body: text, keepalive: !!keep && text.length < 60000, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(pass ? { Authorization: 'Bearer ' + pass } : {}) }, signal: AbortSignal.timeout?.(15000) }); o = await r.json().catch(() => ({})); } catch (e) { throw Object.assign(new Error('offline'), { code: 'OFFLINE' }); }
    if (r.ok) return o; const e = (Array.isArray(o) ? o[0] : o)?.error || {}, code = url.startsWith(LOGIN.store) ? e.status : String(e.message || '').split(/[ :]/)[0]; throw Object.assign(new Error(e.message || 'failed'), { code: code || 'FAILED', status: r.status });
  },
  auth(what, body) { return this.call(`${LOGIN.auth}/accounts:${what}?key=${encodeURIComponent(LOGIN.key)}`, { body }); },
  keep() { try { this.me ? localStorage.setItem('duelchess.login', JSON.stringify(this.me)) : localStorage.removeItem('duelchess.login'); } catch (e) {} },
  load() { try { const o = JSON.parse(localStorage.getItem('duelchess.login')); if (this.on && o?.uid && o.refresh) this.me = { uid: String(o.uid), name: String(o.name || ''), refresh: String(o.refresh) }; } catch (e) {} },
  enter(o, name) { this.me = { uid: o.localId, name, refresh: o.refreshToken }; this.id = o.idToken; this.till = Date.now() + (+o.expiresIn || 3600) * 1000 - 120000; this.keep(); },
  async create(name, word) { this.enter(await this.auth('signUp', { email: this.mail(name), password: word, returnSecureToken: true }), name.trim()); },
  async signIn(name, word) { this.enter(await this.auth('signInWithPassword', { email: this.mail(name), password: word, returnSecureToken: true }), name.trim()); },
  forgot(mail) { return this.auth('sendOobCode', { requestType: 'PASSWORD_RESET', email: this.mail(mail) }); },
  /* Both ask for the password once more, so nobody can do them on a computer that was left signed in. */
  async change(old, word) { const { name } = this.me; await this.signIn(name, old); this.enter({ localId: this.me.uid, ...await this.auth('update', { idToken: this.id, password: word, returnSecureToken: true }) }, name); },
  async erase(word) { const { name, uid } = this.me; await this.signIn(name, word); await this.db.doc('ladder/' + uid).delete(); await this.db.doc('saves/' + uid).delete(); await this.auth('delete', { idToken: this.id }); this.drop(); },
  drop() { this.me = null; this.id = ''; this.till = 0; this.keep(); },
  /* The pass runs out every hour and is swapped for a new one. If Firebase says this sign-in is over, the player has to sign in again. */
  async pass() {
    if (!this.me) throw Object.assign(new Error('signed out'), { code: 'OUT' }); if (this.id && Date.now() < this.till) return this.id;
    return this.asking || (this.asking = (async () => {
      const me = this.me; try { const o = await this.call(`${LOGIN.token}/token?key=${encodeURIComponent(LOGIN.key)}`, { body: { grant_type: 'refresh_token', refresh_token: me.refresh } }); if (this.me !== me) throw Object.assign(new Error('signed out'), { code: 'OUT' }); me.refresh = o.refresh_token || me.refresh; this.id = o.id_token; this.till = Date.now() + (+o.expires_in || 3600) * 1000 - 120000; this.keep(); return this.id; }
      catch (e) { if (this.me === me && /^(TOKEN_EXPIRED|USER_DISABLED|USER_NOT_FOUND|INVALID_REFRESH_TOKEN|MISSING_REFRESH_TOKEN|INVALID_GRANT)$/.test(e.code)) this.drop(); throw e; } finally { this.asking = null; }
    })());
  },
  /* A call to the database as the signed-in player. A pass that is refused early is swapped for a new one, once. */
  async data(url, o) { try { return await this.call(url, { ...o, pass: await this.pass() }); } catch (e) { if (e.code !== 'UNAUTHENTICATED') throw e; this.id = ''; return this.call(url, { ...o, pass: await this.pass() }); } },
  says(e) { return { OFFLINE: 'Could not reach the account service. Check your internet and try again.', EMAIL_EXISTS: 'That name is taken. Pick another, or sign in if it is yours.', INVALID_LOGIN_CREDENTIALS: 'That name and password do not match.', EMAIL_NOT_FOUND: 'That name and password do not match.', INVALID_PASSWORD: 'That name and password do not match.', WEAK_PASSWORD: 'Pick a longer password.', PASSWORD_DOES_NOT_MEET_REQUIREMENTS: 'Pick a longer password.', INVALID_EMAIL: 'That email address does not look right.', TOO_MANY_ATTEMPTS_TRY_LATER: 'Too many tries. Wait a few minutes and try again.', USER_DISABLED: 'This account has been switched off.' }[e?.code] || 'That did not work. Try again in a moment.'; },
  /* The part of the database the game uses, with the same calls as the one on claude.ai: saves/<player> holds a whole save, ladder/<player> one line of the leaderboard. */
  db: {
    get root() { return `${LOGIN.store}/projects/${LOGIN.project}/databases/(default)/documents`; },
    box: v => typeof v === 'number' ? { integerValue: String(Math.round(v)) } : { stringValue: String(v) }, open: f => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, v.integerValue !== undefined ? +v.integerValue : v.doubleValue !== undefined ? +v.doubleValue : v.stringValue])),
    doc(path) {
      const url = `${this.root}/${path}`, save = path.startsWith('saves/'), db = this; let seen = null; // seen: which version of a save this page last read or wrote, so it never writes over one it has not seen
      return {
        async get() { let o = null; try { o = await Login.data(url, { method: 'GET' }); } catch (e) { if (e.code !== 'NOT_FOUND') throw e; } seen = o ? o.updateTime : ''; const d = o && db.open(o.fields); return { exists: !!o, metadata: {}, data: () => save ? { ...JSON.parse(d.v), t: d.t } : d }; },
        async set(o) {
          const { t, ...rest } = o, put = save ? { t, v: JSON.stringify(rest) } : { nick: o.nick, elo: o.elo, w: o.w, l: o.l }, when = !save || seen === null ? '' : seen ? '?currentDocument.updateTime=' + encodeURIComponent(seen) : '?currentDocument.exists=false';
          try { const r = await Login.data(url + when, { method: 'PATCH', keep: true, body: { fields: Object.fromEntries(Object.entries(put).map(([k, v]) => [k, db.box(v)])) } }); if (save) seen = r.updateTime; }
          catch (e) { if (when && /^(FAILED_PRECONDITION|ALREADY_EXISTS|NOT_FOUND|ABORTED)$/.test(e.code)) e.code = 'changed'; throw e; }
        },
        async delete() { await Login.data(url, { method: 'DELETE' }); seen = ''; }
      };
    },
    /* Only what the leaderboard asks for: the best of a list. Anyone may read it, signed in or not. */
    collection(from) { const q = { from: [{ collectionId: from }] }, api = { orderBy(f, way) { q.orderBy = [{ field: { fieldPath: f }, direction: way === 'desc' ? 'DESCENDING' : 'ASCENDING' }]; return api; }, limit(n) { q.limit = n; return api; }, get: async () => ({ docs: (await Login.call(this.root + ':runQuery', { body: { structuredQuery: q } })).filter(r => r.document).map(r => ({ id: r.document.name.split('/').pop(), data: () => this.open(r.document.fields) })) }) }; return api; }
  }
};
Login.load();
/* Another tab of the game signed in or out: this one starts again as the same player. */
addEventListener('storage', e => { if (e.key !== 'duelchess.login' || !Login.on) return; const was = Login.me?.uid; Login.me = null; Login.load(); if (Login.me?.uid !== was) location.reload(); });
