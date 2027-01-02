// Funk Transporte: Live-Daten von SpedHub für die Website.
// Der Schlüssel steht NICHT hier, sondern als Secret "SPEDHUB_KEY" in den Einstellungen.
import { appAdresse, appTakt, machApp } from './app.js';

const API = 'https://sped-hub.com/api/';
const FRISCH = 18;             // Live-Fahrer höchstens etwa alle 20 Sekunden neu holen
const FRISCH_ZAHLEN = 170;     // Kilometer, Touren und Mitarbeiter höchstens alle 3 Minuten
const FRISCH_PREISE = 1800;    // Auszeichnungen höchstens alle 30 Minuten
const SEITE = 'https://botvonjeremy88-stack.github.io';
let merker = null, preise = null, firma = null, pauseBis = 0;

const text = x => (typeof x === 'string' && x ? x.slice(0, 80) : null);
const zahl = x => (typeof x === 'number' && isFinite(x) ? x : null);

async function hol(pfad, key) {
  const r = await fetch(API + pfad, { headers: { 'X-Api-Key': key }, signal: AbortSignal.timeout(15000) });
  if (r.status === 429) pauseBis = Date.now() + 300000; // SpedHub sind es zu viele Abrufe: 5 Minuten Pause
  if (!r.ok) throw new Error('SpedHub antwortet mit ' + r.status);
  return r.json();
}

async function neu(key) {
  const d = await hol('company/on-road', key);
  if (!Array.isArray(d?.rows)) throw new Error('Unerwartete Antwort von SpedHub');
  if (!firma || Date.now() - firma.zeit > FRISCH_ZAHLEN * 1000) {
    const c = await hol('company', key).catch(() => null);
    const z = { km: Math.round(Number(c?.stats?.km)), touren: Number(c?.stats?.deliveries), mitarbeiter: Number(c?.stats?.members) };
    if (Object.values(z).every(x => Number.isInteger(x) && x > 0)) firma = { zeit: Date.now(), daten: z };
  }
  if (!preise || Date.now() - preise.zeit > FRISCH_PREISE * 1000) {
    try {
      const a = await hol('companies/funk-transporte/achievements', key);
      const liste = (a?.items || []).filter(x => x.unlocked_at && text(x.name)).sort((x, y) => (x.unlocked_at < y.unlocked_at ? 1 : -1)).map(x => ({
        id: text(x.key), name: text(x.name), datum: x.unlocked_at, n: zahl(x.n),
        aufgabe: String(x.hint || '').replace('{n}', Number(x.n).toLocaleString('de-DE') + (x.money ? ' €' : '')).slice(0, 200) }));
      if (liste.length && Number.isInteger(a.unlocked)) preise = { zeit: Date.now(), daten: { anzahl: a.unlocked, gesamt: a.total, punkte: a.points, liste } };
    } catch {}
  }
  const fahrer = d.rows.filter(f => !f.idle).map(f => ({
    name: text(f.name), fracht: text(f.cargo), tonnen: zahl(f.mass_t), von: text(f.from), nach: text(f.to),
    prozent: zahl(f.progress), rest: zahl(f.remaining_km), ankunft: text(f.eta_at), pause: f.status === 'pause' }));
  return { stand: new Date().toISOString(), zahlen: firma?.daten ?? null, auszeichnungen: preise?.daten ?? null, fahrer };
}

// Ranglisten der Spiele: je Spiel und Name bleibt nur das beste Ergebnis stehen.
// von/bis: was in dem Spiel überhaupt möglich ist. weniger: die kleinste Zahl gewinnt (Zeit in Sekunden).
const SPIELE = { sim: { bis: 100000 }, nacht: { bis: 1000000 }, turm: { bis: 200000 }, slalom: { bis: 200000 },
  berg: { bis: 3900 }, parken: { bis: 100000 }, duell: { von: 8, bis: 300, weniger: true } };
// Namen löschen: hier klein geschrieben eintragen, dann verschwinden sie beim nächsten Abruf aus allen Ranglisten.
const WEG = [];
const BOESE = /hitler|nazi|siegheil|himmler|goebbels|fuck|fick|fotze|hure|nutte|schlampe|wichs|arschl|schwuchtel|kanak|nigg|neger|spast|mongo|missgeburt|porn|penis|vagina|bitch|cunt|slut|vergewalt|kinderf|judens|zigeuner|kkk|1488/;
const schlicht = n => n.toLowerCase().replace(/[013457@$]/g, z => 'oieastas'['013457@$'.indexOf(z)]).replace(/[^a-zäöüß]/g, '');
export function pruefName(roh) {
  const name = String(roh ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();
  if (!/^[\p{L}\p{N} ._-]{2,16}$/u.test(name) || !/[\p{L}\p{N}]/u.test(name)) return { fehler: 'Der Name braucht 2 bis 16 Buchstaben oder Zahlen.' };
  if (BOESE.test(schlicht(name)) || BOESE.test(name.toLowerCase().replace(/[ ._-]/g, ''))) return { fehler: 'Dieser Name geht nicht. Nimm bitte einen anderen.' };
  return { name };
}

export class Rangliste {
  constructor(ctx) {
    this.sql = ctx.storage.sql;
    this.takt = new Map(); // wie oft jemand gerade schreibt, nur im Arbeitsspeicher
    this.sql.exec('CREATE TABLE IF NOT EXISTS rang (spiel TEXT, schl TEXT, name TEXT, wert REAL, zeit INTEGER, PRIMARY KEY (spiel, schl))');
    for (const n of WEG) this.sql.exec('DELETE FROM rang WHERE schl = ?', n);
  }
  liste(spiel, name) {
    const w = SPIELE[spiel].weniger, schl = String(name || '').toLowerCase();
    const top = this.sql.exec(`SELECT name, wert FROM rang WHERE spiel = ? ORDER BY wert ${w ? 'ASC' : 'DESC'}, zeit LIMIT 50`, spiel).toArray();
    const anzahl = this.sql.exec('SELECT COUNT(*) AS n FROM rang WHERE spiel = ?', spiel).one().n;
    const ich = this.sql.exec('SELECT name, wert, zeit FROM rang WHERE spiel = ? AND schl = ?', spiel, schl).toArray()[0];
    const platz = ich ? 1 + this.sql.exec(`SELECT COUNT(*) AS n FROM rang WHERE spiel = ? AND (wert ${w ? '<' : '>'} ? OR (wert = ? AND zeit < ?))`, spiel, ich.wert, ich.wert, ich.zeit).one().n : null;
    return { top, anzahl, ich: ich ? { name: ich.name, wert: ich.wert, platz } : null };
  }
  async fetch(anfrage) {
    const d = await anfrage.json();
    if (d.wert !== undefined) {
      const jetzt = Date.now(), t = (this.takt.get(d.wer) || []).filter(q => jetzt - q < 60000);
      if (t.length >= 30) return Response.json({ fehler: 'Das waren gerade zu viele Einträge. Warte eine Minute.' }, { status: 429 });
      if (this.takt.size > 5000) this.takt.clear();
      this.takt.set(d.wer, [...t, jetzt]);
      const w = SPIELE[d.spiel].weniger, schl = d.name.toLowerCase();
      this.sql.exec(`INSERT INTO rang VALUES (?, ?, ?, ?, ?) ON CONFLICT (spiel, schl) DO UPDATE SET name = excluded.name, wert = excluded.wert, zeit = excluded.zeit WHERE excluded.wert ${w ? '<' : '>'} rang.wert`, d.spiel, schl, d.name, d.wert, jetzt);
      // Höchstens 3000 Namen je Spiel behalten
      this.sql.exec(`DELETE FROM rang WHERE spiel = ?1 AND schl IN (SELECT schl FROM rang WHERE spiel = ?1 ORDER BY wert ${w ? 'ASC' : 'DESC'}, zeit LIMIT -1 OFFSET 3000)`, d.spiel);
    }
    return Response.json(this.liste(d.spiel, d.name));
  }
}

// Benachrichtigungen und Verabredungen der App, siehe app.js
export const App = machApp({ pruefName, BOESE, schlicht });

async function rang(anfrage, env, antwort) {
  const url = new URL(anfrage.url), frag = async d => {
    const r = await env.RANG.get(env.RANG.idFromName('alle')).fetch('https://rang.intern/', { method: 'POST', body: JSON.stringify(d) });
    return antwort(await r.json(), r.status);
  };
  if (!env.RANG) return antwort({ fehler: 'Die Rangliste ist noch nicht eingerichtet.' }, 503);
  if (anfrage.method === 'GET') {
    const spiel = url.searchParams.get('spiel');
    if (!Object.hasOwn(SPIELE, spiel || '')) return antwort({ fehler: 'Dieses Spiel gibt es nicht.' }, 400);
    return frag({ spiel, name: (url.searchParams.get('name') || '').slice(0, 40) });
  }
  if (anfrage.method !== 'POST') return antwort({ fehler: 'Das geht hier nicht.' }, 405);
  if (![SEITE, url.origin].includes(anfrage.headers.get('Origin'))) return antwort({ fehler: 'Einträge gehen nur über die Website.' }, 403);
  const roh = await anfrage.text();
  let d = null;
  try { if (roh.length < 500) d = JSON.parse(roh); } catch {}
  if (!d || typeof d !== 'object') return antwort({ fehler: 'Der Eintrag ist unvollständig.' }, 400);
  const n = pruefName(d.name);
  if (n.fehler) return antwort({ fehler: n.fehler, name: false }, 400);
  if (d.spiel === undefined) return antwort({ name: n.name }); // nur den Namen prüfen
  if (typeof d.spiel !== 'string' || !Object.hasOwn(SPIELE, d.spiel)) return antwort({ fehler: 'Dieses Spiel gibt es nicht.' }, 400);
  const s = SPIELE[d.spiel], wert = d.wert;
  if (typeof wert !== 'number' || !Number.isFinite(wert) || wert < (s.von ?? 1) || wert > s.bis) return antwort({ fehler: 'Dieses Ergebnis ist nicht möglich.' }, 400);
  return frag({ spiel: d.spiel, name: n.name, wert: s.weniger ? Math.round(wert * 100) / 100 : Math.round(wert), wer: anfrage.headers.get('CF-Connecting-IP') || '?' });
}

export default {
  // Alle 2 Minuten: schauen, ob es etwas zu melden gibt
  async scheduled(ereignis, env) { if (env.APP) await appTakt(env); },
  async fetch(anfrage, env) {
    if (env.APP) {
      const a = await appAdresse(anfrage, env).catch(() => Response.json({ fehler: 'Das hat gerade nicht geklappt. Versuch es gleich noch einmal.' }, { status: 502 }));
      if (a) return a;
    }
    const antwort = (daten, status = 200) => new Response(JSON.stringify(daten), { status, headers: {
      'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': SEITE, 'Cache-Control': 'no-store' } });
    if (new URL(anfrage.url).pathname === '/rang') return rang(anfrage, env, antwort).catch(() => antwort({ fehler: 'Die Rangliste macht kurz Pause.' }, 500));
    if (anfrage.method !== 'GET') return antwort({ fehler: 'Nur lesen erlaubt' }, 405);
    const key = (env.SPEDHUB_KEY || '').trim();
    if (!key) return antwort({ fehler: 'Das Secret SPEDHUB_KEY fehlt noch.' }, 500);

    const alt = () => (merker ? (Date.now() - Date.parse(merker.stand)) / 1000 : Infinity);
    const ablage = globalThis.caches?.default, adresse = new Request('https://funk-live.intern/live.json');
    if (alt() > FRISCH && ablage) {
      const r = await ablage.match(adresse).catch(() => null);
      if (r) { const d = await r.json().catch(() => null); if (d && (!merker || d.stand > merker.stand)) merker = d; }
    }
    if (alt() > FRISCH) {
      try {
        if (Date.now() < pauseBis) throw new Error('SpedHub macht kurz Pause');
        merker = await neu(key);
        await ablage?.put(adresse, new Response(JSON.stringify(merker), { headers: { 'Cache-Control': 'max-age=' + FRISCH } })).catch(() => {});
      } catch (e) {
        // SpedHub kurz weg: lieber den letzten Stand zeigen, aber höchstens 30 Minuten alt
        if (alt() > 1800) return antwort({ fehler: String(e.message || e) }, 502);
      }
    }
    return antwort(merker);
  }
};
