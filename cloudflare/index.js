// Funk Transporte: Live-Daten von SpedHub für die Website.
// Der Schlüssel steht NICHT hier, sondern als Secret "SPEDHUB_KEY" in den Einstellungen.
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

export default {
  async fetch(anfrage, env) {
    const antwort = (daten, status = 200) => new Response(JSON.stringify(daten), { status, headers: {
      'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': SEITE, 'Cache-Control': 'no-store' } });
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
