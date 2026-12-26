// node controllo.js: controlla dati, filtri, date, esportazioni e pagine. Fallisce se qualcosa non torna.
const a = require('assert'), fs = require('fs');
const { consentito, tipo, quando, eventiJsonLd, eventiIcs, social } = require('./collect.js');
const { esporta, PARTE } = require('./esporta.js');
const { pagina, ROTTE } = require('./pagine.js');
const leggi = f => JSON.parse(fs.readFileSync(`${__dirname}/data/${f}`));

for (const n of ['La Feltrinelli', 'Mondadori Point', 'Giunti al Punto', 'Libreria Ubik', 'Librerie.Coop', 'San Paolo']) a.equal(tipo({ shop: 'books', name: n }), null, n);
for (const n of ['Libreria Cooperativa', 'Modo Infoshop', 'Libreria San Paolo Fuori le Mura', 'Emily Bookshop']) a.equal(tipo({ shop: 'books', name: n }), 'libreria', n);
a.equal(tipo({ shop: 'music', name: 'Bottega del Pianoforte' }), null);
a.equal(tipo({ shop: 'music', name: 'Dischi Volanti' }), 'dischi');
a.equal(tipo({ amenity: 'library', name: 'X', access: 'private' }), null);
a.equal(social('instagram', '@modo'), 'https://www.instagram.com/modo');
a.equal(social('instagram', 'javascript:alert(1)//instagram.com'), undefined);
const { negozioOnline } = require('./collect.js'), { delGiorno } = require('./giorno.js');
a.deepEqual(negozioOnline(['https://x.it/notebook', 'https://altro.it/ebook/', 'https://x.it/ebook/', 'https://x.it/product-category/bebe/'], 'www.x.it'), { eb: 'https://x.it/ebook/', sh: 'https://x.it/' });
const { stato, genere, corrisponde, tipoOverture } = require('./collect.js'), ora = Date.parse('2026-12-26');
a.equal(stato('2019-06-21', [{ cf: .39 }], ora), 'dubbia'); // Parnaso, Pozzallo: ha chiuso davvero
a.equal(stato('2026-05-01', [{ cf: .96 }], ora), 'aperta'); // Eirene, Ragusa
a.equal(stato('2015-01-01', [], ora), 'dubbia');
a.equal(stato('2026-06-01', [], ora), 'aperta');
a.equal(stato('2022-01-01', [{ cf: 0, st: 'permanently_closed' }], ora), 'chiusa');
a.equal(stato('2022-01-01', [{ cf: 0, st: 'permanently_closed' }, { cf: .9 }], ora), 'aperta'); // cambio di gestione
a.equal(genere('Didattica Libri Eirene'), 'scuola'); a.equal(genere('Libreria Diocesana'), 'religiose'); a.equal(genere('Modo Infoshop'), undefined);
a(corrisponde({ n: 'Parnaso', y: 36.72371, x: 14.84151 }, { n: 'Libreria Parnaso Pozzallo', y: 36.72429, x: 14.84248 }));
a(!corrisponde({ n: 'Libreria Rossi', y: 45, x: 9 }, { n: 'Libreria Bianchi', y: 45.0002, x: 9 }));
a.equal(tipoOverture({ n: 'Cartolibreria Gloria', t: 'bookstore' }), null); a.equal(tipoOverture({ n: 'Mondadori Bookstore', t: 'bookstore' }), null);
const R = [[false, '/wp-admin/'], [false, '/*?s='], [false, '/*.pdf$'], [false, '/x'], [true, '/x/ok']];
a.deepEqual(['/', '/eventi/', '/?s=a', '/a.pdf', '/x/no', '/x/ok/1'].map(p => consentito(R, p)), [true, true, false, false, false, true]);
a.equal(consentito([[false, '/']], '/eventi'), false);
a.deepEqual(quando('2027-01-08T17:00:00Z'), ['2027-01-08', '18:00']); // UTC -> ora italiana
a.deepEqual(quando('2027-07-08T22:30:00Z'), ['2027-07-09', '00:30']); // ora legale e cambio di giorno
a.deepEqual(quando('2027-01-08T17:00:00+01:00'), ['2027-01-08', '17:00']);
a.equal(eventiJsonLd('<script type="application/ld+json">{"@graph":[{"@type":"Event","name":"A &amp; B","startDate":"2027-01-01","url":"javascript:x"}]}</script>', 'https://x.it')[0].url, undefined);
a.deepEqual(eventiIcs('BEGIN:VEVENT\r\nSUMMARY:Ciao\\, a\r\n  tutti\r\nDTSTART;TZID=Europe/Rome:20270108T170000\r\nEND:VEVENT', 'https://x.it/')[0], { nome: 'Ciao, a tutti', da: '2027-01-08T17:00:00', a: undefined, url: 'https://x.it/' });

const luoghi = leggi('luoghi.json'), eventi = leggi('eventi.json'), ids = new Set(luoghi.map(l => l.id));
a(luoghi.length > 5000 && ids.size === luoghi.length, 'id doppi o dati mancanti');
for (const l of luoghi) {
  a(l.n && l.c && l.r && ['libreria', 'biblioteca', 'dischi'].includes(l.k), l.id);
  a(l.y > 35 && l.y < 47.2 && l.x > 6.5 && l.x < 18.6, 'fuori dall’Italia: ' + l.id);
  a(!/[\w.+-]+(@|%40)[\w-]+\.\w/.test([l.n, l.a, l.o, l.w].join(' ')), 'email pubblicata: ' + l.id);
  for (const k of ['w', 'ig', 'fb', 'dc', 'eb', 'sh']) a(!l[k] || /^https?:\/\//.test(l[k]), l.id + ' ' + k);
}
for (const e of eventi) a(ids.has(e.l) && /^\d{4}-\d\d-\d\d$/.test(e.d) && (!e.w || /^https?:/.test(e.w)), JSON.stringify(e));

// Libreria del giorno: stesso giorno stessa libreria, giorni diversi librerie diverse, il programma ha la precedenza, mai una appena segnata chiusa.
const g1 = delGiorno(luoghi, '2026-12-28');
a(g1.k === 'libreria' && g1.w && delGiorno([...luoghi].reverse(), '2026-12-28') === g1);
a.equal(delGiorno(luoghi, '2026-12-28', { '2026-12-28': { id: luoghi[7].id } }), luoghi[7]);
a.equal(delGiorno(luoghi, '2026-12-28', { '2026-12-28': { id: 'sparita' } }), g1);
const programma = leggi('giorni.json');
for (const [g, p] of Object.entries(programma)) {
  a(/^\d{4}-\d\d-\d\d$/.test(g) && p.id && ['it', 'en'].every(x => p[x]?.titolo && p[x]?.testo), 'giorni.json: ' + g);
  if (!ids.has(p.id)) console.warn(`ATTENZIONE: il posto del ${g} non è sulla mappa, quel giorno uscirà una libreria a caso`); // non blocca l'aggiornamento dei dati
}
a.notEqual(delGiorno(luoghi.filter(l => l !== g1), '2026-12-28').id, g1.id);
a(new Set(Array.from({ length: 28 }, (_, i) => delGiorno(luoghi, `2027-02-${String(i + 1).padStart(2, '0')}`).id)).size > 24);

const q = o => new URLSearchParams(o), B = luoghi.filter(l => l.k === 'biblioteca').length;
let somma = 0;
for (let p = 1; p <= Math.ceil(B / PARTE); p++) { const f = esporta(luoghi, q({ formato: 'kml', tipi: 'biblioteca', parte: p })); const n = f.corpo.split('<Placemark>').length - 1; a(n <= PARTE); a(Buffer.byteLength(f.corpo) < 5e6, 'KML oltre 5 MB'); somma += n; }
a.equal(somma, B, 'le parti non coprono tutto');
a.equal(esporta(luoghi, q({ tipi: 'constructor', regione: 'Atlantide' })), null);
a(esporta([{ ...luoghi[0], n: '=1+1' }], q({ formato: 'csv' })).corpo.includes("'=1+1"));

const d = { luoghi, eventi, aggiornato: leggi('aggiornato.json'), costi: leggi('costi.json'), daVerificare: leggi('da-verificare.json'), verifiche: {}, programma, perId: new Map(luoghi.map(l => [l.id, l])) };
d.giorno = g1;
a(!pagina('/libreria-del-giorno', { ...d, programma: { [require('./giorno.js').oggi()]: { id: g1.id, it: { titolo: '<b>T', testo: 'uno\n\ndue' } } } }, {}, q({})).includes('<b>T'));
for (const r in ROTTE) { const h = pagina(r, d, { '2026-12': { pagine: 1 } }, q({ regione: '<script>' })); a(!/undefined|NaN|\[object/.test(h), r); a(!h.includes('<script>"'), r); }
console.log(`OK: ${luoghi.length} luoghi, ${eventi.length} eventi, ${Object.keys(ROTTE).length} pagine`);
