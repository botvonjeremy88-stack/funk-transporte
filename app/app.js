// Funk Transporte App: Leiste unten, Verabredungen und Benachrichtigungen. Läuft nur in der App, nicht auf der normalen Website.
(() => {
const merk = (k, w) => { try { if (w === undefined) return localStorage.getItem('funk-app-' + k); localStorage.setItem('funk-app-' + k, w); } catch { return null; } };
const geraet = merk('geraet') || crypto.randomUUID(); merk('geraet', geraet);
const el = (art, eig = {}, ...kinder) => { const e = document.createElement(art); for (const [k, w] of Object.entries(eig)) k in e ? e[k] = w : e.setAttribute(k, w); e.append(...kinder.filter(x => x != null && x !== '')); return e; };
async function daten(was, d = {}) {
  let r, a;
  try { r = await fetch('/app-daten/' + was, was === 'schluessel' ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ geraet, ...d }) }); a = await r.json(); }
  catch { throw new Error('Gerade keine Verbindung. Versuch es gleich noch einmal.'); }
  if (!r.ok) throw new Error(a.fehler || 'Das hat nicht geklappt.');
  return a;
}
const zeichen = { web: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', treffen: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c.4-4 3-6 6.500-6s6.100 2 6.500 6M16 4.800a3.500 3.500 0 010 6.400M18 14.500c2 .8 3.200 2.600 3.500 5.500"/>', meldungen: '<path d="M6 16V10a6 6 0 0112 0v6l2 2H4zM10 21h4"/>' };
const leiste = el('div', { className: 'a-leiste', role: 'navigation', 'aria-label': 'App' }), fenster = {}, knoepfe = {};
for (const [k, t] of [['web', 'Webseite'], ['treffen', 'Verabreden'], ['meldungen', 'Meldungen']]) {
  const b = knoepfe[k] = el('button', { type: 'button', innerHTML: '<svg viewBox="0 0 24 24" aria-hidden="true">' + zeichen[k] + '</svg>' }, el('span', {}, t));
  b.onclick = () => zeige(k); leiste.append(b);
  if (k !== 'web') document.body.append(fenster[k] = el('section', { className: 'a-fenster', hidden: true, tabIndex: -1, 'aria-label': t }));
}
document.body.append(leiste);

let offen = 'web';
function zeige(k, vonZurueck) {
  if (k === offen) { if (k === 'web') scrollTo({ top: 0 }); return; }
  if (!vonZurueck) { if (k === 'web') return history.back(); offen === 'web' ? history.pushState({ app: k }, '') : history.replaceState({ app: k }, ''); }
  offen = k;
  for (const [n, f] of Object.entries(fenster)) f.hidden = n !== k;
  for (const [n, b] of Object.entries(knoepfe)) n === k ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
  if (k === 'treffen') laden();
  if (k === 'meldungen') meldungen();
  fenster[k]?.scrollTo(0, 0); fenster[k]?.focus({ preventScroll: true });
}
addEventListener('popstate', e => zeige(fenster[e.state?.app] ? e.state.app : 'web', true));
// Aus einer Benachrichtigung heraus geöffnet
function ziel(z) {
  if (fenster[z]) return zeige(z);
  if (offen !== 'web') zeige('web');
  setTimeout(() => document.getElementById('live')?.scrollIntoView(), 300);
}

// ---------- Verabredungen ----------
const wann = z => {
  const t = new Date(z), jetzt = Date.now(), tag = x => new Date(x).toDateString(), uhr = t.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) + ' Uhr';
  if (z <= jetzt + 60000) return 'Läuft seit ' + uhr;
  return (tag(z) === tag(jetzt) ? 'Heute' : tag(z) === tag(jetzt + 864e5) ? 'Morgen' : t.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })) + ', ' + uhr;
};
const f = fenster.treffen, info = el('p', { className: 'a-info', role: 'status' }), liste = el('div'), formular = el('form', { className: 'a-form', hidden: true });
const sag = (t, schlecht) => { info.textContent = t; info.classList.toggle('schlecht', !!schlecht); };
const neuKnopf = el('button', { type: 'button', className: 'a-knopf breit', textContent: 'Neue Verabredung' });
f.append(el('h1', {}, 'Verabreden'), el('p', {}, 'Wann fahren wir zusammen? Alle mit der App bekommen Bescheid.'), neuKnopf, formular, info, liste);
formular.innerHTML = `<label for="a-name">Dein Name <small>(am besten ein Spitzname)</small></label><input id="a-name" name="name" required minlength="2" maxlength="16" autocomplete="nickname">
<label for="a-was">Was macht ihr?</label><input id="a-was" name="was" required minlength="2" maxlength="40" placeholder="Zum Beispiel: Konvoi nach Oslo">
<fieldset><legend>Wann?</legend><div class="a-wahl"><label><input type="radio" name="zeitart" value="jetzt" checked><span>Jetzt gleich</span></label><label><input type="radio" name="zeitart" value="spaeter"><span>Später</span></label></div></fieldset>
<div class="a-spaeter" hidden><label for="a-zeit">Tag und Uhrzeit</label><input id="a-zeit" name="zeit" type="datetime-local"></div>
<label for="a-ort">Treffpunkt <small>(wenn du magst)</small></label><input id="a-ort" name="ort" maxlength="60" placeholder="Zum Beispiel: Discord oder Parkplatz Kiel">
<label for="a-text">Noch etwas? <small>(wenn du magst)</small></label><textarea id="a-text" name="text" rows="2" maxlength="200"></textarea>
<div class="a-reihe"><button class="a-knopf">Eintragen und Bescheid geben</button><button type="button" class="a-text">Abbrechen</button></div>`;
const feld = formular.elements;
const auf = an => { formular.hidden = !an; neuKnopf.hidden = an; if (an) { sag(''); feld.name.value ||= merk('name') || ''; (feld.name.value ? feld.was : feld.name).focus(); } };
neuKnopf.onclick = () => auf(true); formular.querySelector('.a-text').onclick = () => { auf(false); sag(''); };
formular.addEventListener('change', () => {
  const s = feld.zeitart.value === 'spaeter', lokal = z => new Date(z - new Date(z).getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  formular.querySelector('.a-spaeter').hidden = !s; feld.zeit.required = s;
  if (s) { feld.zeit.min = lokal(Date.now()); feld.zeit.value ||= lokal(Math.ceil((Date.now() + 36e5) / 18e5) * 18e5); }
});
formular.onsubmit = async e => {
  e.preventDefault(); const k = formular.querySelector('.a-knopf'); k.disabled = true;
  try {
    const a = await daten('neu', { name: feld.name.value, was: feld.was.value, ort: feld.ort.value, text: feld.text.value, zeit: feld.zeitart.value === 'jetzt' ? Date.now() : new Date(feld.zeit.value).getTime() });
    merk('name', feld.name.value.trim()); for (const n of ['was', 'ort', 'text', 'zeit']) feld[n].value = '';
    auf(false); male(a.treffen); sag('Eingetragen. Alle anderen bekommen jetzt Bescheid.');
  } catch (x) { sag(x.message, true); } finally { k.disabled = false; }
};
async function tu(was, d, text) { try { male((await daten(was, d)).treffen); sag(text); } catch (x) { sag(x.message, true); } }
// Zweimal tippen statt Rückfrage-Fenster
const sicher = (t, frage, los) => { const b = el('button', { type: 'button', className: 'a-text', textContent: t }); b.onclick = () => { if (b.textContent === frage) return los(); b.textContent = frage; setTimeout(() => b.textContent = t, 4000); }; return b; };
function karte(t) {
  const reihe = el('div', { className: 'a-reihe' }), k = el('article', { className: 'a-karte' }, el('p', { className: 'zeit' }, wann(t.zeit)), el('h3', {}, t.was), t.ort && el('p', {}, 'Treffpunkt: ' + t.ort), t.text && el('p', {}, t.text), el('p', {}, el('b', {}, 'Dabei: '), t.dabei.join(', ') || 'noch niemand'), reihe);
  if (t.meins) { reihe.append(sicher('Absagen', 'Wirklich absagen?', () => tu('absagen', { id: t.id }, 'Abgesagt.'))); return k; }
  const b = el('button', { type: 'button', className: 'a-knopf' + (t.ich ? ' an' : ''), textContent: t.ich ? 'Du bist dabei' : 'Ich bin dabei' });
  b.onclick = () => {
    if (t.ich) return tu('dabei', { id: t.id, dabei: false }, 'Du bist nicht mehr dabei.');
    const name = merk('name'); if (name) return tu('dabei', { id: t.id, dabei: true, name }, 'Du bist dabei. Kurz vorher erinnern wir dich.');
    const n = el('input', { id: 'a-dabei', required: true, minLength: 2, maxLength: 16, autocomplete: 'nickname' }), fm = el('form', { className: 'a-form' }, el('label', { htmlFor: 'a-dabei' }, 'Dein Name'), n, el('button', { className: 'a-knopf', textContent: 'Ich bin dabei' }));
    fm.onsubmit = e => { e.preventDefault(); daten('dabei', { id: t.id, dabei: true, name: n.value }).then(a => { merk('name', n.value.trim()); male(a.treffen); sag('Du bist dabei. Kurz vorher erinnern wir dich.'); }, x => sag(x.message, true)); };
    reihe.replaceWith(fm); n.focus();
  };
  reihe.append(b, sicher('Melden', 'Als unpassend melden?', () => tu('melden', { id: t.id }, 'Danke, ist gemeldet.')));
  return k;
}
function male(t) {
  liste.replaceChildren(el('h2', {}, 'Steht an'), ...(t.length ? t.map(karte) : [el('p', {}, 'Gerade ist nichts geplant. Mach den Anfang!')]));
  knoepfe.treffen.querySelector('i')?.remove(); if (t.length) knoepfe.treffen.append(el('i', { 'aria-label': t.length + ' geplant' }, String(t.length)));
}
const laden = () => daten('treffen').then(a => male(a.treffen), x => { if (offen === 'treffen') sag(x.message, true); });

// ---------- Benachrichtigungen ----------
const m = fenster.meldungen, mInfo = el('p', { className: 'a-info', role: 'status' }), arten = [['online', 'Jemand ist online', 'Wenn ein Fahrer losfährt'], ['tour', 'Fahrt geschafft', 'Wenn jemand eine Tour abgeschlossen hat'], ['treffen', 'Verabredungen', 'Neue Treffen, Zusagen und eine Erinnerung kurz vorher']];
const mSag = (t, schlecht) => { mInfo.textContent = t; mInfo.classList.toggle('schlecht', !!schlecht); };
const an = () => { try { return JSON.parse(merk('an')) || {}; } catch { return {}; } };
const kann = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window, iPhone = /iPhone|iPad|iPod/.test(navigator.userAgent) || /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
const dienst = 'serviceWorker' in navigator ? navigator.serviceWorker.register('app/sw.js', { scope: '/app/' }).then(() => navigator.serviceWorker.ready).catch(() => null) : Promise.resolve(null);
const abo = async () => (await (await dienst)?.pushManager?.getSubscription()) || null;
async function einschalten() {
  if (await Notification.requestPermission() !== 'granted') throw new Error('Du hast Benachrichtigungen nicht erlaubt. Du kannst das in den Einstellungen deines Handys bei dieser App ändern.');
  const r = await dienst; if (!r) throw new Error('Das geht auf diesem Gerät leider nicht.');
  const k = (await daten('schluessel')).schluessel, roh = Uint8Array.from(atob(k.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const a = await r.pushManager.getSubscription() || await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: roh }).catch(() => { throw new Error('Das Einschalten hat nicht geklappt. Versuch es gleich noch einmal.'); });
  const p = await daten('abo', { abo: a.toJSON(), an: an(), probe: true }); merk('zuletzt', Date.now());
  return p.zugestellt ? 'Eingeschaltet. Gleich kommt eine Probe-Nachricht.' : 'Eingeschaltet, aber die Probe-Nachricht ging nicht raus (Code ' + p.status + ').';
}
async function meldungen() {
  const link = el('p', {}, el('a', { href: 'app/datenschutz.html' }, 'Datenschutz der App')), kopf = [el('h1', {}, 'Meldungen')];
  if (!kann) {
    m.replaceChildren(...kopf, iPhone && !navigator.standalone ? el('p', {}, 'Auf dem iPhone gehen Benachrichtigungen erst, wenn die App auf deinem Home-Bildschirm liegt: Tippe in Safari auf „Teilen“, dann auf „Zum Home-Bildschirm“ und öffne sie von dort.') : el('p', {}, 'Dein Gerät kann hier leider keine Benachrichtigungen anzeigen.'), link); return;
  }
  const a = Notification.permission === 'granted' ? await abo() : null, knopf = el('button', { type: 'button', className: 'a-knopf' + (a ? ' hell' : ' breit'), textContent: a ? 'Alle ausschalten' : 'Benachrichtigungen einschalten' });
  knopf.onclick = async () => {
    knopf.disabled = true; mSag('Einen Moment …');
    try { if (a) { await daten('abo-weg'); await a.unsubscribe(); mSag('Benachrichtigungen sind aus.'); } else { mSag(await einschalten()); } await meldungen(); }
    catch (x) { mSag(x.message, true); knopf.disabled = false; }
  };
  const wahl = el('div', {}, ...arten.map(([k, t, u]) => {
    const s = el('input', { type: 'checkbox', checked: an()[k] !== false }); s.setAttribute('role', 'switch');
    s.onchange = async () => { const neu = { ...an(), [k]: s.checked }; try { await daten('abo', { abo: a.toJSON(), an: neu }); merk('an', JSON.stringify(neu)); mSag('Gespeichert.'); } catch (x) { s.checked = !s.checked; mSag(x.message, true); } };
    return el('label', { className: 'a-schalter' }, el('span', {}, el('b', {}, t), el('small', {}, u)), s);
  }));
  m.replaceChildren(...kopf, el('p', {}, a ? 'Wähle aus, wobei dein Handy sich melden soll.' : 'Dein Handy sagt dir Bescheid, wenn jemand losfährt, eine Fahrt geschafft hat oder sich zum Zocken verabreden will.'), ...(a ? [wahl, el('div', { className: 'a-reihe' }, knopf)] : [knopf]), mInfo, link);
}
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => e.data?.zeige && ziel(e.data.zeige));
// Einmal am Tag die Anmeldung auffrischen, falls sich die Adresse für Benachrichtigungen geändert hat
if (kann && Notification.permission === 'granted' && Date.now() - merk('zuletzt') > 864e5) abo().then(a => a && daten('abo', { abo: a.toJSON(), an: an() }).then(() => merk('zuletzt', Date.now()))).catch(() => {});
document.addEventListener('visibilitychange', () => { if (!document.hidden && formular.hidden) laden(); });
knoepfe.web.setAttribute('aria-current', 'page'); laden();
const z = new URLSearchParams(location.search).get('zeige'); if (z) { history.replaceState(null, '', '/app/' + location.hash); ziel(z); }
})();
