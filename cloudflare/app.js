// Funk Transporte App: Benachrichtigungen und Verabredungen.
// Die App zeigt die normale Website unter /app/ und bekommt dazu das, was im Ordner "app" liegt.
const WEB = 'https://botvonjeremy88-stack.github.io/funk-transporte/';
const MIN = 60000, STD = 60 * MIN, TAG = 24 * STD;
// Diese Android-Apps gehören uns (Fingerabdruck der Unterschrift). Nach dem Hochladen im Play Store kommt der von Google dazu.
// com.VtcFunkTransporte ist die App im Play Store, der andere Name die Testfassung zum direkten Installieren.
const ANDROID = { pakete: ['com.VtcFunkTransporte', 'de.vtcfunktransporte.app'], fingerabdruecke: ['EB:00:CF:33:9A:B5:FA:C5:70:5E:53:D3:5F:0C:EE:7C:15:25:27:D4:21:FC:79:0B:5A:AB:A0:3D:76:84:85:1E'] };
// Nur an diese Dienste werden Benachrichtigungen geschickt (Google, Apple, Mozilla, Microsoft)
const DIENSTE = /^(fcm\.googleapis\.com|web\.push\.apple\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)+notify\.windows\.com)$/;

// ---------- Verschlüsselte Benachrichtigungen (Web Push, RFC 8291 und 8292) ----------
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const bytes = s => new TextEncoder().encode(s);
const kette = (...t) => { const a = new Uint8Array(t.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of t) { a.set(x, i); i += x.length; } return a; };
async function hkdf(salt, ikm, info, laenge) {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, laenge * 8));
}
export async function verschluesseln(text, p256dh, auth) {
  const ihr = unb64(p256dh), salt = crypto.getRandomValues(new Uint8Array(16)), kurve = { name: 'ECDH', namedCurve: 'P-256' };
  const paar = await crypto.subtle.generateKey(kurve, true, ['deriveBits']);
  const mein = new Uint8Array(await crypto.subtle.exportKey('raw', paar.publicKey));
  const geheim = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', ihr, kurve, false, []) }, paar.privateKey, 256));
  const ikm = await hkdf(unb64(auth), geheim, kette(bytes('WebPush: info\0'), ihr, mein), 32);
  const cek = await hkdf(salt, ikm, bytes('Content-Encoding: aes128gcm\0'), 16), iv = await hkdf(salt, ikm, bytes('Content-Encoding: nonce\0'), 12);
  const k = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const daten = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, kette(bytes(text), new Uint8Array([2]))));
  return kette(salt, new Uint8Array([0, 0, 16, 0, mein.length]), mein, daten);
}
export async function ausweis(endpunkt, schluessel, jetzt) {
  const teil = o => b64(bytes(JSON.stringify(o)));
  const kopf = teil({ typ: 'JWT', alg: 'ES256' }) + '.' + teil({ aud: new URL(endpunkt).origin, exp: Math.floor(jetzt / 1000) + 12 * 3600, sub: 'https://www.vtc-funk-transporte.de' });
  const k = await crypto.subtle.importKey('jwk', schluessel.privat, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  return 'vapid t=' + kopf + '.' + b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, bytes(kopf))) + ', k=' + schluessel.offen;
}

// ---------- Was ist seit dem letzten Blick auf SpedHub passiert? ----------
const kurz = n => String(n || '').replace(/^Funk Transporte\s+/i, '').trim().slice(0, 40) || 'Ein Fahrer';
// alt: gemerkter Stand, zeilen: wer gerade fährt, touren: Zahl der fertigen Touren der Firma (oder null)
export function vergleiche(alt, zeilen, touren, jetzt) {
  const meldungen = [], frisch = !alt || jetzt - alt.zeit > 20 * MIN; // nach einer Pause erst wieder einen Anfangsstand merken
  const neu = { zeit: jetzt, touren: touren ?? alt?.touren ?? null, fahrer: {}, zuletzt: {}, fertig: frisch ? [] : alt.fertig.filter(k => jetzt - k.seit < 20 * MIN), offen: frisch ? [] : [...alt.offen] };
  if (!frisch) for (const [n, t] of Object.entries(alt.zuletzt)) if (jetzt - t < TAG) neu.zuletzt[n] = t;
  for (const z of zeilen) {
    if (z.idle || !z.name) continue;
    const f = { tour: [z.cargo, z.from, z.to].join('|'), fracht: z.cargo, von: z.from, nach: z.to, prozent: Number(z.progress) || 0 }, vorher = alt?.fahrer[z.name];
    neu.fahrer[z.name] = f;
    if (frisch) { neu.zuletzt[z.name] = jetzt; continue; }
    if (jetzt - (alt.zuletzt[z.name] || 0) > 30 * MIN) meldungen.push({ art: 'online', titel: kurz(z.name) + ' ist online',
      text: f.von && f.nach ? 'Unterwegs von ' + f.von + ' nach ' + f.nach + '. Fährst du mit?' : 'Fährst du mit?' });
    neu.zuletzt[z.name] = jetzt;
    if (vorher && vorher.tour !== f.tour && vorher.fracht) neu.fertig.push({ ...vorher, name: z.name, seit: jetzt });
    else neu.fertig = neu.fertig.filter(k => !(k.name === z.name && k.tour === f.tour)); // fährt dieselbe Tour weiter
  }
  if (frisch) return { neu, meldungen };
  for (const [name, f] of Object.entries(alt.fahrer)) if (!neu.fahrer[name] && f.fracht) neu.fertig.push({ ...f, name, seit: jetzt });
  // Erst wenn SpedHub wirklich eine Tour mehr zählt, gilt sie als abgeschlossen
  if (touren != null && alt.touren != null) for (let i = 0; i < Math.min(touren - alt.touren, 10); i++) neu.offen.push(jetzt);
  neu.fertig.sort((a, b) => b.prozent - a.prozent);
  neu.offen = neu.offen.filter(seit => {
    const k = neu.fertig[0]?.prozent >= 60 ? neu.fertig.shift() : null;
    if (k) meldungen.push({ art: 'tour', titel: kurz(k.name) + ' hat eine Fahrt geschafft', text: [k.von && k.nach ? k.von + ' → ' + k.nach : '', k.fracht || ''].filter(Boolean).join(', ') });
    else if (jetzt - seit > 5 * MIN) meldungen.push({ art: 'tour', titel: 'Eine Fahrt ist abgeschlossen', text: 'Zusammen sind es jetzt ' + neu.touren + ' Touren.' });
    else return true;
    return false;
  });
  return { neu, meldungen };
}

const wann = (zeit, jetzt) => {
  const o = { timeZone: 'Europe/Berlin' }, tag = t => new Date(t).toLocaleDateString('de-DE', o), uhr = new Date(zeit).toLocaleTimeString('de-DE', { ...o, hour: '2-digit', minute: '2-digit' }) + ' Uhr';
  if (Math.abs(zeit - jetzt) < 5 * MIN) return 'Jetzt gleich';
  if (tag(zeit) === tag(jetzt)) return 'Heute, ' + uhr;
  if (tag(zeit) === tag(jetzt + TAG)) return 'Morgen, ' + uhr;
  return new Date(zeit).toLocaleDateString('de-DE', { ...o, weekday: 'short', day: 'numeric', month: 'numeric' }) + ', ' + uhr;
};
const geraetOk = g => typeof g === 'string' && /^[a-f0-9-]{36}$/.test(g);

export function machApp({ pruefName, BOESE, schlicht }) {
  const boese = t => BOESE.test(schlicht(t)) || BOESE.test(t.toLowerCase().replace(/[ ._-]/g, ''));
  const zeile = (roh, max) => String(roh ?? '').normalize('NFC').replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, max);
  const fehler = (text, status = 400) => Response.json({ fehler: text }, { status });

  return class App {
    constructor(ctx, env) {
      this.ctx = ctx; this.env = env; this.sql = ctx.storage.sql; this.takte = new Map();
      for (const t of ['abo (endpunkt TEXT PRIMARY KEY, p256dh TEXT, auth TEXT, geraet TEXT, online INTEGER, tour INTEGER, treffen INTEGER, zeit INTEGER)',
        'merken (schl TEXT PRIMARY KEY, wert TEXT)',
        'treffen (id TEXT PRIMARY KEY, geraet TEXT, name TEXT, was TEXT, ort TEXT, text TEXT, zeit INTEGER, erinnert INTEGER DEFAULT 0)',
        'dabei (id TEXT, geraet TEXT, name TEXT, PRIMARY KEY (id, geraet))', 'gemeldet (id TEXT, geraet TEXT, PRIMARY KEY (id, geraet))',
        'post (nr INTEGER PRIMARY KEY AUTOINCREMENT, endpunkt TEXT, inhalt TEXT, versuch INTEGER DEFAULT 0)']) this.sql.exec('CREATE TABLE IF NOT EXISTS ' + t);
    }
    alle(q, ...w) { return this.sql.exec(q, ...w).toArray(); }
    lies(schl) { const r = this.alle('SELECT wert FROM merken WHERE schl = ?', schl)[0]; return r ? JSON.parse(r.wert) : null; }
    merk(schl, wert) { this.sql.exec('INSERT OR REPLACE INTO merken VALUES (?, ?)', schl, JSON.stringify(wert)); }
    async schluessel() {
      let s = this.lies('vapid');
      if (!s) {
        const p = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
        const paar = { privat: await crypto.subtle.exportKey('jwk', p.privateKey), offen: b64(await crypto.subtle.exportKey('raw', p.publicKey)) };
        s = this.lies('vapid'); if (!s) this.merk('vapid', s = paar);
      }
      return s;
    }
    // Nachricht an alle, die diese Art eingeschaltet haben (oder nur an bestimmte Geräte)
    async melde(m, { ohne = '', nur = null } = {}) {
      const inhalt = JSON.stringify({ titel: m.titel, text: m.text, art: m.art, zeit: Date.now() });
      let n = 0;
      for (const a of this.alle(`SELECT endpunkt, geraet FROM abo WHERE ${{ online: 'online', tour: 'tour' }[m.art] || 'treffen'} = 1`))
        if (a.geraet !== ohne && (!nur || nur.includes(a.geraet))) { this.sql.exec('INSERT INTO post (endpunkt, inhalt) VALUES (?, ?)', a.endpunkt, inhalt); n++; }
      if (n && !(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now());
    }
    // Gibt die Antwort des Zustelldienstes zurück (201 = angenommen), 0 = nicht erreichbar
    async schicke(abo, inhalt, schluessel, jetzt) {
      try {
        const r = await fetch(abo.endpunkt, { method: 'POST', body: await verschluesseln(inhalt, abo.p256dh, abo.auth), signal: AbortSignal.timeout(10000),
          headers: { Authorization: await ausweis(abo.endpunkt, schluessel, jetzt), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '3600', Urgency: 'high' } });
        await r.body?.cancel(); return r.status;
      } catch { return 0; }
    }
    async alarm() {
      const s = await this.schluessel(), jetzt = Date.now(); let spaeter = 0;
      // Cloudflare erlaubt 50 Abrufe je Durchgang, der Rest kommt gleich danach
      await Promise.all(this.alle('SELECT nr, endpunkt, inhalt, versuch, p256dh, auth, zeit FROM post JOIN abo USING (endpunkt) ORDER BY nr LIMIT 40').map(async p => {
        const status = await this.schicke(p, p.inhalt, s, jetzt);
        // Ganz neue Anmeldungen kennt der Zustelldienst manchmal erst nach ein paar Sekunden: dann noch einmal versuchen statt löschen
        const weg = status === 404 || status === 410, jung = jetzt - p.zeit < STD;
        if (weg && !jung) this.sql.exec('DELETE FROM abo WHERE endpunkt = ?', p.endpunkt); // App gelöscht oder abgeschaltet
        if ((status === 0 || status === 429 || status >= 500 || (weg && jung)) && p.versuch < 5) { this.sql.exec('UPDATE post SET versuch = versuch + 1 WHERE nr = ?', p.nr); spaeter++; }
        else this.sql.exec('DELETE FROM post WHERE nr = ?', p.nr);
      }));
      this.sql.exec('DELETE FROM post WHERE endpunkt NOT IN (SELECT endpunkt FROM abo)');
      if (this.alle('SELECT 1 FROM post LIMIT 1').length) await this.ctx.storage.setAlarm(Date.now() + (spaeter ? 15000 : 0));
    }
    // Läuft alle 2 Minuten
    async takt() {
      const jetzt = Date.now();
      for (const t of this.alle('SELECT id, name, was, ort, zeit FROM treffen WHERE erinnert = 0 AND zeit BETWEEN ? AND ?', jetzt, jetzt + 15 * MIN)) {
        this.sql.exec('UPDATE treffen SET erinnert = 1 WHERE id = ?', t.id);
        await this.melde({ art: 'treffen', titel: 'Gleich geht’s los: ' + t.was, text: wann(t.zeit, jetzt) + (t.ort ? ', ' + t.ort : '') }, { nur: this.alle('SELECT geraet FROM dabei WHERE id = ?', t.id).map(x => x.geraet) });
      }
      for (const t of this.alle('SELECT id FROM treffen WHERE zeit < ?', jetzt - 6 * STD)) this.loesche(t.id);
      const key = (this.env.SPEDHUB_KEY || '').trim();
      if (!key || !this.alle('SELECT 1 FROM abo LIMIT 1').length || jetzt < (this.pause || 0)) return; // niemand hört zu: SpedHub in Ruhe lassen
      const hol = async pfad => {
        const r = await fetch((this.env.SPEDHUB_API || 'https://sped-hub.com/api/') + pfad, { headers: { 'X-Api-Key': key }, signal: AbortSignal.timeout(15000) });
        if (r.status === 429) this.pause = jetzt + 10 * MIN;
        if (!r.ok) throw new Error('SpedHub antwortet mit ' + r.status);
        return r.json();
      };
      const d = await hol('company/on-road');
      if (!Array.isArray(d?.rows)) throw new Error('Unerwartete Antwort von SpedHub');
      const t = Number((await hol('company').catch(() => null))?.stats?.deliveries);
      const { neu, meldungen } = vergleiche(this.lies('stand'), d.rows, Number.isInteger(t) && t > 0 ? t : null, jetzt);
      this.merk('stand', neu);
      for (const m of meldungen) await this.melde(m);
    }
    loesche(id) { for (const t of ['treffen', 'dabei', 'gemeldet']) this.sql.exec(`DELETE FROM ${t} WHERE id = ?`, id); }
    liste(geraet) {
      return this.alle('SELECT * FROM treffen WHERE zeit > ? ORDER BY zeit', Date.now() - 3 * STD).filter(t => t.geraet === geraet || this.alle('SELECT COUNT(*) AS n FROM gemeldet WHERE id = ?', t.id)[0].n < 2).map(t => {
        const d = this.alle('SELECT geraet, name FROM dabei WHERE id = ? ORDER BY rowid', t.id);
        return { id: t.id, name: t.name, was: t.was, ort: t.ort, text: t.text, zeit: t.zeit, meins: t.geraet === geraet, dabei: d.map(x => x.name), ich: d.some(x => x.geraet === geraet) };
      });
    }
    zuviel(wer, art, hoechstens, fenster) {
      const schl = art + wer, jetzt = Date.now(), t = (this.takte.get(schl) || []).filter(q => jetzt - q < fenster);
      if (this.takte.size > 5000) this.takte.clear();
      if (t.length >= hoechstens) return true;
      this.takte.set(schl, [...t, jetzt]); return false;
    }
    async fetch(anfrage) {
      const { was, d, wer } = await anfrage.json();
      if (was === 'takt') { await this.takt(); return Response.json({ ok: true }); }
      if (was === 'schluessel') return Response.json({ schluessel: (await this.schluessel()).offen });
      if (!geraetOk(d.geraet)) return fehler('Die Anfrage ist unvollständig.');
      if (was === 'treffen') return Response.json({ treffen: this.liste(d.geraet) });
      if (this.zuviel(wer, 'alles', 40, MIN)) return fehler('Das ging gerade zu schnell. Warte eine Minute.', 429);

      if (was === 'abo') {
        let u = null; try { u = new URL(d.abo.endpoint); } catch {}
        const p = d.abo?.keys?.p256dh, a = d.abo?.keys?.auth;
        if (!u || u.protocol !== 'https:' || u.port || !DIENSTE.test(u.hostname) || u.href.length > 1000 || !/^[\w-]{87}=?$/.test(p) || !/^[\w-]{22}=*$/.test(a)) return fehler('Diese Benachrichtigung geht auf deinem Gerät nicht.');
        this.sql.exec('DELETE FROM abo WHERE geraet = ?', d.geraet);
        if (this.alle('SELECT COUNT(*) AS n FROM abo')[0].n >= 2000) return fehler('Gerade sind alle Plätze belegt.', 503);
        const an = x => (d.an?.[x] === false ? 0 : 1);
        this.sql.exec('INSERT OR REPLACE INTO abo VALUES (?, ?, ?, ?, ?, ?, ?, ?)', u.href, p, a, d.geraet, an('online'), an('tour'), an('treffen'), Date.now());
        if (d.probe) {
          const inhalt = JSON.stringify({ titel: 'Benachrichtigungen sind an', text: 'So sieht es aus, wenn bei Funk Transporte etwas los ist.', art: 'probe', zeit: Date.now() });
          this.sql.exec('INSERT INTO post (endpunkt, inhalt) VALUES (?, ?)', u.href, inhalt);
          if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + 5000);
        }
        return Response.json({ ok: true });
      }
      if (was === 'abo-weg') { this.sql.exec('DELETE FROM abo WHERE geraet = ?', d.geraet); return Response.json({ ok: true }); }
      if (was === 'neu') {
        const n = pruefName(d.name), jetzt = Date.now(), titel = zeile(d.was, 40), ort = zeile(d.ort, 60), text = zeile(d.text, 200), zeit = Math.max(Number(d.zeit), jetzt);
        if (n.fehler) return fehler(n.fehler);
        if (titel.length < 2) return fehler('Schreib kurz dazu, was ihr macht.');
        if (!Number.isFinite(zeit) || Number(d.zeit) < jetzt - 10 * MIN) return fehler('Diese Uhrzeit ist schon vorbei.');
        if (zeit > jetzt + 90 * TAG) return fehler('Das ist zu weit weg. Höchstens 90 Tage im Voraus.');
        if ([titel, ort, text].some(boese)) return fehler('Dieser Text geht nicht. Schreib es bitte anders.');
        if (/https?:|www\.|\.(com|de|net|gg|ru|io)\b/i.test([titel, ort, text].join(' '))) return fehler('Links gehen hier nicht.');
        if (this.alle('SELECT COUNT(*) AS n FROM treffen WHERE geraet = ? AND zeit > ?', d.geraet, jetzt - 3 * STD)[0].n >= 3) return fehler('Du hast schon drei Verabredungen offen. Sag erst eine ab.');
        if (this.alle('SELECT COUNT(*) AS n FROM treffen')[0].n >= 100 || this.zuviel(wer, 'neu', 6, STD)) return fehler('Das waren gerade zu viele Verabredungen. Versuch es später noch einmal.', 429);
        const id = crypto.randomUUID();
        this.sql.exec('INSERT INTO treffen VALUES (?, ?, ?, ?, ?, ?, ?, ?)', id, d.geraet, n.name, titel, ort, text, zeit, zeit - jetzt < 20 * MIN ? 1 : 0);
        this.sql.exec('INSERT INTO dabei VALUES (?, ?, ?)', id, d.geraet, n.name);
        await this.melde({ art: 'treffen', titel: n.name + ' sucht Mitfahrer', text: titel + ' · ' + wann(zeit, jetzt) + (ort ? ' · ' + ort : '') }, { ohne: d.geraet });
        return Response.json({ treffen: this.liste(d.geraet) });
      }
      const t = this.alle('SELECT * FROM treffen WHERE id = ?', String(d.id))[0];
      if (!t) return fehler('Diese Verabredung gibt es nicht mehr.', 404);
      if (was === 'dabei') {
        const n = pruefName(d.name), war = this.alle('SELECT 1 FROM dabei WHERE id = ? AND geraet = ?', t.id, d.geraet).length;
        if (!d.dabei) this.sql.exec('DELETE FROM dabei WHERE id = ? AND geraet = ?', t.id, d.geraet);
        else {
          if (n.fehler) return fehler(n.fehler);
          if (!war && this.alle('SELECT COUNT(*) AS n FROM dabei WHERE id = ?', t.id)[0].n >= 60) return fehler('Diese Verabredung ist voll.');
          this.sql.exec('INSERT OR REPLACE INTO dabei VALUES (?, ?, ?)', t.id, d.geraet, n.name);
          if (!war && t.geraet !== d.geraet) await this.melde({ art: 'treffen', titel: n.name + ' ist dabei', text: t.was + ' · ' + wann(t.zeit, Date.now()) }, { nur: [t.geraet] });
        }
      } else if (was === 'absagen') {
        if (t.geraet !== d.geraet) return fehler('Absagen kann nur, wer die Verabredung gemacht hat.', 403);
        const leute = this.alle('SELECT geraet FROM dabei WHERE id = ?', t.id).map(x => x.geraet);
        this.loesche(t.id);
        if (t.zeit > Date.now()) await this.melde({ art: 'treffen', titel: 'Abgesagt: ' + t.was, text: t.name + ' hat die Verabredung abgesagt.' }, { nur: leute, ohne: d.geraet });
      } else if (was === 'melden') this.sql.exec('INSERT OR IGNORE INTO gemeldet VALUES (?, ?)', t.id, d.geraet);
      else return fehler('Das geht hier nicht.', 404);
      return Response.json({ treffen: this.liste(d.geraet) });
    }
  };
}

// ---------- Adressen der App ----------
const appFach = env => env.APP.get(env.APP.idFromName('alle'));
const frag = (env, koerper) => appFach(env).fetch('https://app.intern/', { method: 'POST', body: JSON.stringify(koerper) });
export const appTakt = env => frag(env, { was: 'takt' }).then(r => r.body?.cancel());

// Gibt eine Antwort zurück oder null, wenn die Adresse nicht zur App gehört
export async function appAdresse(anfrage, env) {
  const url = new URL(anfrage.url), pfad = url.pathname;
  if (pfad === '/.well-known/assetlinks.json') return Response.json(ANDROID.pakete.map(paket => ({ relation: ['delegate_permission/common.handle_all_urls'],
    target: { namespace: 'android_app', package_name: paket, sha256_cert_fingerprints: ANDROID.fingerabdruecke } })));
  if (pfad.startsWith('/app-daten/')) {
    const was = pfad.slice(11), kein = { headers: { 'Cache-Control': 'no-store' } };
    if (was === 'schluessel' && anfrage.method === 'GET') return new Response((await frag(env, { was })).body, { ...kein, headers: { ...kein.headers, 'Content-Type': 'application/json' } });
    if (anfrage.method !== 'POST' || anfrage.headers.get('Origin') !== url.origin) return Response.json({ fehler: 'Das geht nur in der App.' }, { status: 403 });
    let d = null; const roh = await anfrage.text();
    try { if (roh.length < 4000) d = JSON.parse(roh); } catch {}
    if (!d || typeof d !== 'object' || was === 'takt') return Response.json({ fehler: 'Die Anfrage ist unvollständig.' }, { status: 400 });
    const r = await frag(env, { was, d, wer: anfrage.headers.get('CF-Connecting-IP') || '?' });
    return new Response(r.body, { status: r.status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
  }
  if (pfad === '/app') return Response.redirect(url.origin + '/app/' + url.search, 301);
  if (!pfad.startsWith('/app/')) return null;
  if (anfrage.method !== 'GET' && anfrage.method !== 'HEAD') return new Response(null, { status: 405 });
  const start = pfad === '/app/' || pfad === '/app/index.html', kopf = new Headers();
  for (const k of start ? [] : ['Range', 'If-None-Match', 'If-Modified-Since', 'If-Range']) if (anfrage.headers.has(k)) kopf.set(k, anfrage.headers.get(k));
  const r = await fetch((env.WEBSEITE || WEB) + (start ? '' : pfad.slice(5)), { method: anfrage.method, headers: kopf });
  const h = new Headers();
  for (const k of ['Content-Type', 'Cache-Control', 'ETag', 'Last-Modified', 'Content-Range', 'Accept-Ranges']) if (r.headers.has(k)) h.set(k, r.headers.get(k));
  h.set('X-Content-Type-Options', 'nosniff');
  if (pfad === '/app/app/sw.js') { h.set('Service-Worker-Allowed', '/app/'); h.set('Cache-Control', 'no-cache'); }
  if (!start || !r.ok) return new Response(r.body, { status: r.status, headers: h });
  h.delete('ETag'); h.delete('Last-Modified'); h.set('Cache-Control', 'no-cache'); h.set('X-Frame-Options', 'DENY');
  const html = (await r.text()).replace('</head>', () => '<link rel="manifest" href="app/manifest.webmanifest"><meta name="theme-color" content="#ffffff"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Funk Transporte"><link rel="apple-touch-icon" href="app/icon-192.png"><link rel="stylesheet" href="app/app.css"></head>')
    .replace(/<\/body>(?![\s\S]*<\/body>)|$/, m => '<script src="app/app.js"></script>' + m);
  return new Response(html, { status: r.status, headers: h });
}
