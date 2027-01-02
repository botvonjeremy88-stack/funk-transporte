// Eigene News und Termine einfach oben einfügen. Auszeichnungen und die News dazu kommen automatisch von SpedHub;
// die Liste unten ist nur der Ersatz, falls SpedHub nicht erreichbar ist.
const NEWS=[
 {datum:'2026-12-29',titel:'Unsere Website ist da',text:'Moin zusammen! Ab sofort findet ihr uns auch im Netz: mit unseren LKWs, unserem Team und den aktuellen Zahlen von SpedHub. Schaut euch in Ruhe um und sagt uns auf Discord, wie es euch gefällt.',bild:'mercedes.jpg',alt:'Mercedes Actros von Funk Transporte'},
 {datum:'2026-12-27',titel:'Vier Auszeichnungen an einem Tag',text:'Was für ein Tag! „Pünktlichkeitsgarantie“, „Rushhour“, „Sichere Flotte“ und „Auftragsbuch voll“ sind bei SpedHub freigeschaltet. Danke an alle, die dafür Kilometer gemacht haben.',bild:'chef-jeremy.jpg',alt:'Scania von Jeremy bei Nacht im Schnee'},
 {datum:'2026-12-26',titel:'50.000 Kilometer geknackt',text:'Nur wenige Tage nach dem Start haben wir zusammen die ersten 50.000 Kilometer geschafft. Dazu stehen jetzt schon zehn eigene LKWs auf dem Hof.',bild:'volvo-fh16.jpg',alt:'Volvo FH16 von Funk Transporte'},
 {datum:'2026-12-23',titel:'Funk Transporte geht an den Start',text:'Heute haben wir unsere virtuelle Spedition bei SpedHub gegründet. Sitz ist Kiel, das Ziel ist klar: gemeinsam fahren und Spaß haben.',bild:'chef-kevin.jpg',alt:'Sattelzug von Kevin vor blauem Abendhimmel'}
];

// Konvois und Events. Vergangene Termine verschwinden von allein. Beispiel für einen Eintrag:
// {datum:'2027-01-15',zeit:'20:00',titel:'Neujahrskonvoi',start:'Kiel',ziel:'Hamburg',text:'Treffpunkt ist um 19:45 Uhr auf Discord.'},
// text darf auch eine Liste mit mehreren Absätzen sein, punkte sind Zeilen wie ['Treffpunkt','Berlin'].
// Mit Bild: bild, breite, hoehe und alt (Beschreibung für Blinde) dazuschreiben.
const EVENTS=[
 {datum:'2027-01-08',zeit:'19:00',titel:'🚛 Truckertreffen in Berlin',
  text:['Wir veranstalten ein gemeinsames Truckertreffen mit verschiedenen LKWs. Nach dem Treffen besteht die Möglichkeit, gemeinsam eine kleine Route von Berlin bis zum Hamburg Container Port zu fahren.','Jeder Fahrer von HaulMP darf kommen. Du brauchst keine Anmeldung.','Wir freuen uns auf zahlreiche Teilnehmer, schöne LKWs und ein entspanntes gemeinsames Treffen! 🔥'],
  punkte:[['📍 Treffpunkt','Berlin Parkplatz'],['🏁 Ziel','Hamburg Container Port'],['🚛 Gemeinsame Fahrt','Freiwillig, jeder kann selbst entscheiden, ob er mitfahren möchte.']],
  bild:'event-truckertreffen-2027-01-08.webp',breite:1672,hoehe:941,alt:'Plakat zum Truckertreffen am 8. Januar 2027 um 19 Uhr, Treffpunkt Berlin Parkplatz: Auflieger von Funk Transporte auf einer nassen Brücke im Sonnenuntergang'}
];

// Galerie: neue Beiträge einfach oben einfügen. Ein Beitrag hat ein oder mehrere Bilder und eine Unterschrift.
// titel und zeilen = Unterschrift, alt = Beschreibung für Blinde
const GALERIE=[
 {titel:'Neujahrs-Event von HaulMP',zeilen:['Geschäftsführer Philipp, stellvertretender Inhaber Kevin und Inhaber Jeremy waren auf diesem Event vertreten und liefern euch hiermit ein paar coole Fotos, damit auch ihr, wenn ihr nicht dabei wart, einmal alles gesehen habt.'],bilder:[
  {datei:'galerie-haulmp-neujahr-1.webp',breite:2400,hoehe:1005,alt:'Mercedes und zwei Scania von Funk Transporte nebeneinander vor der HaulMP-Bühne, darüber goldenes Feuerwerk'},
  {datei:'galerie-haulmp-neujahr-2.webp',breite:2400,hoehe:1005,alt:'Drei LKWs von Funk Transporte schräg von vorn, der vordere Scania mit roter Unterbodenbeleuchtung, am Himmel Feuerwerk'},
  {datei:'galerie-haulmp-neujahr-3.webp',breite:2400,hoehe:1005,alt:'Mercedes und zwei Scania von Funk Transporte frontal aus niedriger Perspektive, dahinter Feuerwerk und ein Heißluftballon'},
  {datei:'galerie-haulmp-neujahr-4.webp',breite:2400,hoehe:1005,alt:'Scania von Jeremy aus der Nähe mit Kipper und Stadtmotiv, dahinter die beiden anderen LKWs und Feuerwerk'}]},
 {titel:'Vorbereitung fürs Neujahr',zeilen:['Flo und Jeremy stehen gerade in Hamburg AI und bereiten sich seelisch und moralisch zusammen mit dem ganzen Team schon aufs neue Jahr vor.','Wir wünschen euch ein frohes neues Jahr. Guten Rutsch!'],bilder:[
  {datei:'galerie-neujahr.webp',breite:2400,hoehe:1005,alt:'Scania mit roter Unterbodenbeleuchtung und DAF von Funk Transporte nebeneinander auf einem Parkplatz in der Abenddämmerung'}]},
 {titel:'Flo on Tour',zeilen:['Flo hat heute die wunderschöne Landschaft in Richtung Honningsvåg erkundet.','Nach einigen Stunden Fahrt und vielen wunderschönen Sehenswürdigkeiten wurde der Flügel schließlich erfolgreich abgeliefert.'],bilder:[
  {datei:'galerie-nordkap.webp',breite:1920,hoehe:1080,alt:'DAF von Funk Transporte im Sonnenuntergang neben der großen Weltkugel am Nordkap'},
  {datei:'galerie-honningsvag.webp',breite:1920,hoehe:1080,alt:'DAF von Funk Transporte mit einem Windradflügel auf dem Tieflader im Abendrot'}]},
 {titel:'Die erste große Fahrt auf den Großglockner',zeilen:['Geladen: 23 Tonnen Steine im Kipper und 5 Tonnen medizinische Impfstoffe im Kühler.','Natürlich haben wir mal angehalten, um die schöne Aussicht zu genießen.'],bilder:[
  {datei:'galerie-grossglockner-1.webp',breite:2400,hoehe:1005,alt:'Scania und DAF von Funk Transporte nebeneinander auf einem verschneiten Parkplatz in den Bergen'},
  {datei:'galerie-grossglockner-2.webp',breite:2400,hoehe:1005,alt:'Scania V8 von Funk Transporte auf einer verschneiten Bergstraße mit Flaggen'}]}
];

// Auszeichnungen von SpedHub, Stand 29.12.2026
const AUSZEICHNUNGEN={anzahl:30,punkte:555,stand:'2026-12-29',liste:[
 ['Pünktlichkeitsgarantie','Mindestens 95 Prozent unserer Termin-Lieferungen kamen in einem Monat rechtzeitig an.','2026-12-27'],
 ['Rushhour','Zehn Fahrer haben in derselben Woche geliefert.','2026-12-27'],
 ['Sichere Flotte','50 Touren mit dem Bonus für sicheres Fahren.','2026-12-27'],
 ['Auftragsbuch voll','50 Lieferungen als Firma geschafft.','2026-12-27'],
 ['Zehn Zugmaschinen','Zehn eigene LKWs stehen auf dem Hof.','2026-12-26'],
 ['Auf dem Weg nach oben','Zusammen 50.000 Kilometer gefahren.','2026-12-26'],
 ['Gefragter Arbeitgeber','Zehn Bewerbungen sind bei uns eingegangen.','2026-12-26'],
 ['Mit Samthandschuhen','Einen Monat lang im Schnitt unter einem Prozent Frachtschaden.','2026-12-26'],
 ['International','Lieferungen in Städte in zehn Ländern.','2026-12-25']
]};
