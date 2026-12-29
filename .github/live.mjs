// Holt die laufenden Fahrten von SpedHub. Nur das, was auf der Website steht, wird gespeichert.
import { appendFileSync, writeFileSync } from 'node:fs';
// Mit Namen erscheint nur, wer zugestimmt hat (so steht es in der Datenschutzerklärung). Alle anderen: "Fahrer von Funk Transporte".
// Namen wie bei SpedHub eintragen.
const NAMEN = 'alle'; // 29.12.2026: alle Fahrer haben laut Jeremy zugestimmt
const darf = name => NAMEN === 'alle' || NAMEN.includes(name);

const key = (process.env.SPEDHUB_KEY || '').trim();
const ende = text => { console.log(text); process.exit(0); };
if (!key) ende('SPEDHUB_KEY fehlt noch.');
let r;
try { r = await fetch('https://sped-hub.com/api/company/on-road', { headers: { 'X-Api-Key': key }, signal: AbortSignal.timeout(20000) }); }
catch (e) { ende('::warning::SpedHub nicht erreichbar: ' + e.name); }
if (!r.ok) ende('::warning::SpedHub antwortet mit ' + r.status);
const d = await r.json().catch(() => null);
if (!Array.isArray(d?.rows)) ende('::warning::Unerwartete Antwort von SpedHub');
const zahl = x => (typeof x === 'number' && isFinite(x) ? x : null);
// Kilometer, Touren und Mitarbeiter (gleiche Zahlen wie im Firmenprofil bei SpedHub)
let zahlen = null;
try {
  const c = await (await fetch('https://sped-hub.com/api/company', { headers: { 'X-Api-Key': key }, signal: AbortSignal.timeout(20000) })).json();
  const z = { km: Math.round(Number(c?.stats?.km)), touren: Number(c?.stats?.deliveries), mitarbeiter: Number(c?.stats?.members) };
  if (Object.values(z).every(x => Number.isInteger(x) && x > 0)) zahlen = z; else console.log('::warning::Firmenzahlen fehlen: ' + Object.keys(c || {}).slice(0, 30));
} catch (e) { console.log('::warning::Firmenzahlen nicht lesbar: ' + e.name); }
const text = x => (typeof x === 'string' && x ? x.slice(0, 80) : null);
// Auszeichnungen (daraus schreibt die Website auch die automatischen News)
let auszeichnungen = null;
try {
  const a = await (await fetch('https://sped-hub.com/api/companies/funk-transporte/achievements', { headers: { 'X-Api-Key': key }, signal: AbortSignal.timeout(20000) })).json();
  const liste = (a?.items || []).filter(x => x.unlocked_at && text(x.name)).sort((x, y) => (x.unlocked_at < y.unlocked_at ? 1 : -1)).map(x => ({
    id: text(x.key), name: text(x.name), datum: x.unlocked_at, n: zahl(x.n),
    aufgabe: String(x.hint || '').replace('{n}', Number(x.n).toLocaleString('de-DE') + (x.money ? ' €' : '')).slice(0, 200) }));
  if (liste.length && Number.isInteger(a.unlocked)) auszeichnungen = { anzahl: a.unlocked, gesamt: a.total, punkte: a.points, liste };
  else console.log('::warning::Auszeichnungen fehlen: ' + (a?.error || Object.keys(a || {})));
} catch (e) { console.log('::warning::Auszeichnungen nicht lesbar: ' + e.name); }
const fahrer = d.rows.filter(f => !f.idle).map(f => ({
  name: darf(f.name) ? text(f.name) : null,
  fracht: text(f.cargo), tonnen: zahl(f.mass_t), von: text(f.from), nach: text(f.to),
  prozent: zahl(f.progress), rest: zahl(f.remaining_km), ankunft: text(f.eta_at), pause: f.status === 'pause'
}));
writeFileSync('live.json', JSON.stringify({ stand: new Date().toISOString(), zahlen, auszeichnungen, fahrer }));
appendFileSync(process.env.GITHUB_OUTPUT, 'neu=ja\n');
console.log(fahrer.length + ' Fahrer unterwegs, ' + (auszeichnungen?.anzahl ?? 0) + ' Auszeichnungen');
