// node controllo.js: controlla dati, filtri, date, esportazioni e pagine. Fallisce se qualcosa non torna.
const a = require('assert'), fs = require('fs');
const { tipo, social, stato, corrisponde, tipoOverture, nomeDi } = require('./passi/regole.js'), { cercaRegistro } = require('./passi/1-fonti.js');
const { consentito, quando, eventiJsonLd, eventiIcs, negozioOnline } = require('./passi/3-siti.js');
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
const { delGiorno } = require('./giorno.js');
a.deepEqual(negozioOnline(['https://x.it/notebook', 'https://altro.it/ebook/', 'https://x.it/ebook/', 'https://x.it/product-category/bebe/'], 'www.x.it'), { eb: 'https://x.it/ebook/', sh: 'https://x.it/' });
const ora = Date.parse('2026-12-26');
a.equal(stato('2019-06-21', [{ cf: .39 }], ora), 'dubbia'); // Parnaso, Pozzallo: ha chiuso davvero
a.equal(stato('2026-05-01', [{ cf: .96 }], ora), 'aperta'); // Eirene, Ragusa
a.equal(stato('2015-01-01', [], ora), 'dubbia');
a.equal(stato('2026-06-01', [], ora), 'aperta');
a.equal(stato('2022-01-01', [{ cf: 0, st: 'permanently_closed' }], ora), 'chiusa');
a.equal(stato('2022-01-01', [{ cf: 0, st: 'permanently_closed' }, { cf: .9 }], ora), 'aperta'); // cambio di gestione
// Classificazione: nome, OpenStreetMap, Overture e sito portano prove; senza prove non si indovina.
const { libreria, biblioteca } = require('./classifica.js'), tipoDi = (nome, x = {}) => { const { g, da } = libreria({ nome, ...x }); return g && `${g} ${da}`; };
a.equal(tipoDi('Didattica Libri Eirene'), 'scuola nome'); a.equal(tipoDi('Libreria Diocesana'), 'religiose nome'); a.equal(tipoDi('Libreria Manzoni'), undefined);
a.equal(tipoDi('Libreria San Jacopo', { sito: 'diocesipistoia.it' }), 'religiose sito'); a.equal(tipoDi('Alastor', { ov: 'comic_books_store' }), 'fumetti overture');
a.equal(tipoDi('Il Dito e la Luna', { osm: { books: 'children' } }), 'ragazzi osm'); a.equal(tipoDi('X', { osm: { books: 'comic;children;adults;textbook' } }), 'varia osm');
a.equal(tipoDi('X', { testa: 'Libreria indipendente. Narrativa, libri per bambini, fumetti, libri usati' }), 'varia sito'); a.equal(tipoDi('X', { testa: 'Libreria per ragazzi a Torino' }), 'ragazzi sito');
a.equal(tipoDi('X', { testo: 'Benvenuti. '.repeat(40) }), undefined);
const reg = cercaRegistro([{ i: 'IT-1', n: 'Biblioteca Comunale di Chieti', x: 14.1, y: 42.3, t: 'pubblica' }, { i: 'IT-2', n: 'Biblioteca del Seminario', x: 14.1001, y: 42.3, t: 'specializzata' }]);
a.equal(reg({ n: 'Biblioteca Comunale', x: 14.1002, y: 42.3 }), 'pubblica'); a.equal(reg({ n: 'Altro', x: 9, y: 45 }, 'IT-2'), 'specializzata'); a.equal(biblioteca({ nome: 'Biblioteca di Ingegneria' }).g, 'universitaria');
a.equal(tipo({ shop: 'books', name: 'Libreria S.Paolo', website: 'https://www.disp.it/librerie-san-paolo/' }), null);
a(corrisponde({ n: 'Parnaso', y: 36.72371, x: 14.84151 }, { n: 'Libreria Parnaso Pozzallo', y: 36.72429, x: 14.84248 }));
const { catena } = require('./passi/regole.js'); // indipendente? nome, marchio, dominio, titolo del sito
a.equal(catena({ n: 'Libreria della Torre', w: 'https://chieri.ubiklibri.it/' }), 'indirizzo del sito'); a.equal(catena({ n: 'Libreria Fiore', titolo: 'Libreria Fiore Mondadori | Libri' }), 'titolo del sito');
a.equal(catena({ n: 'X', marchi: ['Mondadori'] }), 'marchio'); a.equal(catena({ n: 'Libreria Minerva', w: 'https://minerva.it', titolo: 'Libri e ricordi di viaggio' }), undefined);
const { DIROTTATO, altroGenere } = require('./passi/regole.js');
for (const x of ['Migliori Casino Non AAMS 2026', 'PUSATSLOT : Pusat Game Slot', 'Migliori Siti Scommesse Stranieri', 'RSLOT77: Platform Slot']) a(DIROTTATO.test(x), x);
for (const x of ['Biblioteca di Casinalbo', 'Libreria Slowfood']) a(!DIROTTATO.test(x), x);
a(altroGenere('dischi', 'Cherubini Strumenti Musicali Roma', 'Cherubini') && !altroGenere('dischi', 'Strumenti musicali, vinili e CD', 'Musicò') && altroGenere('libreria', 'Software gestionale per librerie', 'Winvaria') && !altroGenere('libreria', 'Libreria e casa editrice', 'Odos') && altroGenere('libreria', 'Guido Tommasi Editore', 'Guido Tommasi Editore'));
a.equal(tipoDi('Libreria Brighenti', { testa: 'Libreria Antiquaria Brighenti, libri rari', testo: 'narrativa saggistica viaggi arte poesia '.repeat(12) }), 'usato sito');
const { nome } = require('./indizi.js'); // guide e Carte Cultura
a(nomeDi('Riva', 'Riva Musica') && nomeDi('Disclan', 'disclan') && !nomeDi('Casa Del Disco', 'Casa Della Musica') && !nomeDi('Mariposa Duomo', 'Duomo') && !nomeDi('Music Point', 'Mondadori Point'));
a.equal(nome('VARESE DISCHI S.A.S. DI ROSSI MARIO & C.'), 'Varese Dischi'); a.equal(nome('LIBRERIA DEL VIALE'), 'Libreria del Viale'); a.equal(nome("DISCO D'ORO S.A.S."), "Disco D'Oro");
a(!corrisponde({ n: 'Libreria Rossi', y: 45, x: 9 }, { n: 'Libreria Bianchi', y: 45.0002, x: 9 }));
a.equal(tipoOverture({ n: 'Cartolibreria Gloria', t: 'bookstore' }), null);
for (const [n, t, k] of [['Pianopiano Record Store', 'vinyl_record_store', 'dischi'], ['PunkFunk • Record Shop Music Bar', 'vinyl_record_store', 'dischi'], ['Youm', 'music_and_dvd_store', 'dischi?'], ['Vini e Vinili', 'wine_bar', null], ['Giannini Pianoforti', 'music_and_dvd_store', null], ['Avangard Dischi Diamantati', 'shopping', null], ['Blockbuster Village', 'music_and_dvd_store', null], ['Mondo Marilù', 'bookstore', 'libreria?']]) a.equal(tipoOverture({ n, t }), k, n);
a.equal(tipo({ shop: 'electronics', name: 'Dischivolanti' }), null); a.equal(tipo({ shop: 'gift', name: 'Solo Vinili Libri' }), 'dischi?'); a.equal(tipo({ shop: 'tyres', name: 'Rinnova Dischi' }), null); a.equal(tipoOverture({ n: 'Mondadori Bookstore', t: 'bookstore' }), null);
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

const d = { luoghi, eventi, aggiornato: leggi('aggiornato.json'), conti: leggi('conti.json'), daVerificare: leggi('da-verificare.json'), verifiche: {}, programma, perId: new Map(luoghi.map(l => [l.id, l])) };
d.giorno = g1;
a(!pagina('/libreria-del-giorno', { ...d, programma: { [require('./giorno.js').oggi()]: { id: g1.id, it: { titolo: '<b>T', testo: 'uno\n\ndue' } } } }, {}, q({})).includes('<b>T'));
for (const r in ROTTE) { const h = pagina(r, d, { '2026-12': { pagine: 1 } }, q({ regione: '<script>' })); a(!/undefined|NaN|\[object/.test(h), r); a(!h.includes('<script>"'), r); }
const sch = r => JSON.parse(pagina(r, d, {}, q({})).match(/id="testi">(.*?)<\/script>/)[1]).giorno;
a(sch('/').id === g1.id && sch('/').breve === 'Scelta in modo casuale.' && sch('/en').testo.length > 1); // «Perché l'ho scelta», giorno senza idea
const mod = pagina('/contatti', d, {}, q({ luogo: g1.id })); a(/value="correggi" selected/.test(mod) && mod.includes(g1.n.replace(/&/g, '&amp;').replace(/'/g, '&#39;').replace(/"/g, '&quot;')));
const { ore, contatore } = require('./conti.js'), T0 = Date.UTC(2026, 11, 5), min = n => T0 + n * 6e4; // 2 sessioni: 30 minuti e un messaggio solo, più 15 minuti ciascuna
a.deepEqual(ore([min(30), min(0), min(300)]), { '2026-12-05': 1 });
const cont = (g, o) => { const c = contatore({ ore: o, stima: { dal: '2026-12-25', oreASettimana: 7 } }, g); return [c.totale, c.settimana].map(x => +x.toFixed(6)); }; // il 25 è venerdì: 3 giorni, poi una settimana nuova
a.deepEqual(cont('2026-12-27', { '2026-07-11': 2 }), [5, 3]); a.deepEqual(cont('2026-12-28', { '2026-12-26': 10 }), [11, 1]); a.deepEqual(cont('2027-01-03', {}), [10, 7]);
console.log(`OK: ${luoghi.length} luoghi, ${eventi.length} eventi, ${Object.keys(ROTTE).length} pagine`);
