// Tutte le pagine e tutti i testi, in italiano e in inglese. Un solo posto da modificare.
const fs = require('fs'), path = require('path');
const { PARTE } = require('./esporta.js');
const { oggi } = require('./giorno.js');
const { contatore } = require('./conti.js');
const FOTO = fs.existsSync(path.join(__dirname, 'public/gabriel.jpg')); // metti qui la foto: compare da sola in fondo a «Il progetto»
const NOME = 'LiberoLibro';
const REPO = 'https://github.com/Milziade21/liberolibro';
const SITO = (process.env.SITO || '').replace(/\/$/, '');
const PROFILI = [ // aggiungi qui Instagram: ['Instagram', 'https://www.instagram.com/...']
  ['LinkedIn: Aria Fritta', 'https://www.linkedin.com/company/aria-fritta/'],
  ['Substack: Aria Fritta', 'https://ariafritta.substack.com'],
];

const ROTTE = {
  '/': ['it', 'mappa'], '/biblioteche': ['it', 'biblioteche'], '/librerie': ['it', 'librerie'], '/dischi': ['it', 'dischi'], '/progetto': ['it', 'progetto'], '/contatti': ['it', 'contatti'], '/libreria-del-giorno': ['it', 'giorno'], '/metodo': ['it', 'metodo'], '/privacy': ['it', 'privacy'],
  '/en': ['en', 'mappa'], '/en/libraries': ['en', 'biblioteche'], '/en/bookshops': ['en', 'librerie'], '/en/records': ['en', 'dischi'], '/en/about': ['en', 'progetto'], '/en/contact': ['en', 'contatti'], '/en/bookshop-of-the-day': ['en', 'giorno'], '/en/method': ['en', 'metodo'], '/en/privacy': ['en', 'privacy'],
};
const via = (lang, id) => Object.keys(ROTTE).find(k => ROTTE[k][0] === lang && ROTTE[k][1] === id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const T = {
  it: {
    voci: { mappa: 'La mappa', biblioteche: 'Biblioteche', librerie: 'Librerie indipendenti', dischi: 'Negozi di dischi', progetto: 'Il progetto', contatti: 'Contatti', giorno: 'Libreria del giorno', metodo: 'Come è fatta', privacy: 'Privacy e dati' },
    desc: 'La mappa delle librerie indipendenti, delle biblioteche e dei negozi di dischi in Italia. Da consultare, scaricare e portare nella tua app di mappe.',
    lingua: 'English', salta: 'Vai al contenuto',
    tipi: { libreria: 'Librerie indipendenti', biblioteca: 'Biblioteche', dischi: 'Negozi di dischi' },
    tipo1: { libreria: 'Libreria indipendente', biblioteca: 'Biblioteca', dischi: 'Negozio di dischi' },
    voto: 'Ti è utile?', si: 'Sì', no: 'No', votoTesto: 'Vuoi dirmi perché? (facoltativo, lo leggo solo io)', invia: 'Invia', grazie: 'Grazie, ricevuto.', errore: 'Non ha funzionato. Riprova tra poco.',
    eventi: 'Prossimi appuntamenti', regione: 'Regione', tutta: 'Tutta Italia', filtra: 'Mostra', nessuno: 'Nessun appuntamento trovato per questa scelta.',
    fonteEv: 'Le date arrivano dai siti dei luoghi e possono cambiare: prima di partire, apri il link. Chi pubblica gli eventi solo sui social qui non compare.',
    vedi: 'sulla mappa', fino: 'fino al', codice: 'Codice e dati', osm: 'Dati dei luoghi © OpenStreetMap contributors, licenza ODbL, e Overture Maps Foundation',
  },
  en: {
    voci: { mappa: 'The map', biblioteche: 'Libraries', librerie: 'Independent bookshops', dischi: 'Records', progetto: 'About', contatti: 'Contact', giorno: 'Bookshop of the day', metodo: 'How it is made', privacy: 'Privacy and data' },
    desc: 'The map of independent bookshops, libraries and record shops in Italy. Browse it, download it, take it into your own maps app.',
    lingua: 'Italiano', salta: 'Skip to content',
    tipi: { libreria: 'Independent bookshops', biblioteca: 'Libraries', dischi: 'Record shops' },
    tipo1: { libreria: 'Independent bookshop', biblioteca: 'Library', dischi: 'Record shop' },
    voto: 'Is this useful?', si: 'Yes', no: 'No', votoTesto: 'Want to tell me why? (optional, only I read it)', invia: 'Send', grazie: 'Thank you, received.', errore: 'That did not work. Please try again shortly.',
    eventi: 'Coming up', regione: 'Region', tutta: 'All of Italy', filtra: 'Show', nessuno: 'No events found for this choice.',
    fonteEv: 'Dates come from the venues’ own websites and may change, so open the link before you travel. Places that announce events only on social media do not appear here. Titles are in the original language.',
    vedi: 'on the map', fino: 'until', codice: 'Code and data', osm: 'Place data © OpenStreetMap contributors, ODbL licence, and Overture Maps Foundation',
  },
};

// Testi usati da mappa.js nel browser
const TM = {
  it: { cerca: 'Cerca una città o un nome', nulla: 'Nessun risultato', tuttaCitta: 'Vedi tutti i luoghi di questa città', scarica: 'Scarica la mappa', chiudi: 'Chiudi', sito: 'Sito', ebook: 'Ebook', negozio: 'Negozio online', delgiorno: { libreria: 'Libreria del giorno', biblioteca: 'Biblioteca del giorno', dischi: 'Negozio di dischi del giorno' }, orari: 'Orari', maps: 'Google Maps', apple: 'Apple Maps', nota: 'Dati da fonti aperte: verifica gli orari prima di andare.', usato: 'Anche usato', luoghi: 'luoghi', tuttiGeneri: 'Tutti i tipi', chiuso: 'Ha chiuso? Segnalalo', generi: { libreria: { varia: 'Libri di ogni genere', ragazzi: 'Per bambini e ragazzi', fumetti: 'Fumetti', usato: 'Usato e antiquariato', scuola: 'Scuola e università', specializzate: 'Un tema solo: viaggi, arte, diritto…', religiose: 'Religione', cartolibreria: 'Libri e cartoleria', altro: 'Da classificare' }, biblioteca: { pubblica: 'Comunali e pubbliche', universitaria: 'Università', scolastica: 'Scuole', specializzata: 'Istituti, archivi, enti religiosi', altro: 'Da classificare' } }, da: { nome: 'dal nome', osm: 'da OpenStreetMap', overture: 'da Overture Maps', sito: 'dal suo sito', registro: 'dal registro nazionale', mano: 'controllato a mano' }, tipoDa: 'Tipo ricavato', tipoNo: 'Non so ancora di che tipo è.', correggi: 'Qualcosa da correggere?', scrivi: 'Scrivimi che cosa non va', perche: 'Perché l’ho scelta', indietro: 'Torna alla scheda', altri: 'La pagina della libreria del giorno', parte: 'parte', vuoto: 'Scegli almeno una categoria.', errore: 'La mappa non si è caricata. Puoi comunque cercare un luogo qui sopra o scaricare l’elenco.' },
  en: { cerca: 'Search a town or a name', nulla: 'No results', tuttaCitta: 'See every place in this town', scarica: 'Download the map', chiudi: 'Close', sito: 'Website', ebook: 'Ebooks', negozio: 'Online shop', delgiorno: { libreria: 'Bookshop of the day', biblioteca: 'Library of the day', dischi: 'Record shop of the day' }, orari: 'Opening hours', maps: 'Google Maps', apple: 'Apple Maps', nota: 'Data from open sources: check opening hours before you go.', usato: 'Second-hand too', luoghi: 'places', tuttiGeneri: 'All types', chiuso: 'Has it closed? Tell me', generi: { libreria: { varia: 'All kinds of books', ragazzi: 'For children', fumetti: 'Comics', usato: 'Second-hand and antiquarian', scuola: 'School and university', specializzate: 'One subject: travel, art, law…', religiose: 'Religion', cartolibreria: 'Books and stationery', altro: 'Not classified yet' }, biblioteca: { pubblica: 'Town and public', universitaria: 'University', scolastica: 'School', specializzata: 'Institutes, archives, religious bodies', altro: 'Not classified yet' } }, da: { nome: 'its name', osm: 'OpenStreetMap', overture: 'Overture Maps', sito: 'its own website', registro: 'the national register', mano: 'a check by hand' }, tipoDa: 'Type based on', tipoNo: 'I do not know its type yet.', correggi: 'Something to correct?', scrivi: 'Tell me what is wrong', perche: 'Why I chose it', indietro: 'Back to the card', altri: 'The bookshop of the day page', parte: 'part', vuoto: 'Pick at least one category.', errore: 'The map did not load. You can still search for a place above or download the list.' },
};

const FORMA = {
  libreria: '<svg class="forma" viewBox="0 0 20 20" aria-hidden="true"><rect x="2" y="2" width="16" height="16" fill="var(--libreria)"/></svg>',
  biblioteca: '<svg class="forma" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.5 19 18H1z" fill="var(--biblioteca)"/></svg>',
  dischi: '<svg class="forma" viewBox="0 0 20 20" aria-hidden="true"><path fill-rule="evenodd" d="M10 1a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 7a2 2 0 1 1 0 4 2 2 0 0 1 0-4z" fill="var(--dischi)"/></svg>',
};
const TIPO_DI = { biblioteche: 'biblioteca', librerie: 'libreria', dischi: 'dischi' };
const num = (n, l) => n.toLocaleString(l === 'it' ? 'it-IT' : 'en-GB', { useGrouping: 'always' });

function menu(lang, id) {
  const altra = lang === 'it' ? 'en' : 'it';
  return `<header class="testa"><a class="nome" href="${via(lang, 'mappa')}">${NOME}</a>
<nav aria-label="${lang === 'it' ? 'Principale' : 'Main'}">${['mappa', 'biblioteche', 'librerie', 'dischi', 'progetto', 'contatti'].map(v => `<a href="${via(lang, v)}"${v === id ? ' aria-current="page"' : ''}>${FORMA[TIPO_DI[v]] || ''}${T[lang].voci[v].replace(/ indipendenti|Independent |Negozi di |^La |^Il |^The /, '<span class="lungo">$&</span>')}</a>`).join('')}<a class="lingua" lang="${altra}" hreflang="${altra}" href="${via(altra, id)}">${T[lang].lingua}</a></nav></header>`;
}
const voto = t => `<form class="voto" data-cosa="voto"><fieldset><legend>${t.voto}</legend><button type="submit" name="voto" value="su">${t.si}</button><button type="submit" name="voto" value="giu">${t.no}</button></fieldset><p class="esito" role="status"></p></form>`;
const piede = (lang, d) => `<footer>${voto(T[lang])}<p><a href="${via(lang, 'metodo')}">${T[lang].voci.metodo}</a> <a href="${via(lang, 'privacy')}">${T[lang].voci.privacy}</a> <a href="${REPO}">${T[lang].codice}</a> <a href="${via(lang, 'contatti')}">${lang === 'it' ? 'Aggiungi un luogo' : 'Add a place'}</a></p>
<p class="piccolo"><a href="https://www.openstreetmap.org/copyright">${T[lang].osm}</a>. ${lang === 'it' ? 'Ultimo aggiornamento' : 'Last updated'}: ${data(d.aggiornato.data, lang)}.</p></footer>`;
const citta = (lang, l) => `<a href="${via(lang, 'mappa')}#citta=${encodeURIComponent(`${l.c} (${l.p})`)}">${esc(l.c)}</a>`;
const data = (s, lang, o = { day: 'numeric', month: 'long', year: 'numeric' }) => new Date(s + 'T12:00:00Z').toLocaleDateString(lang === 'it' ? 'it-IT' : 'en-GB', { ...o, timeZone: 'UTC' });

function guscio(lang, id, corpo, script = 'moduli.js') {
  const t = T[lang], altra = lang === 'it' ? 'en' : 'it', titolo = id === 'mappa' ? `${NOME}: ${lang === 'it' ? 'librerie indipendenti e biblioteche d’Italia' : 'independent bookshops and libraries of Italy'}` : `${t.voci[id]} · ${NOME}`;
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${titolo}</title>
<meta name="description" content="${t.desc}"><meta property="og:title" content="${titolo}"><meta property="og:description" content="${t.desc}"><meta property="og:type" content="website">${SITO ? `<link rel="canonical" href="${SITO}${via(lang, id)}">` : ''}
<link rel="alternate" hreflang="${lang}" href="${SITO}${via(lang, id)}"><link rel="alternate" hreflang="${altra}" href="${SITO}${via(altra, id)}">
<link rel="icon" href="/icona.svg" type="image/svg+xml"><link rel="preload" href="/fonts/Ronzino-Bold.woff2" as="font" type="font/woff2" crossorigin>${id === 'mappa' ? '<link rel="stylesheet" href="/vendor/maplibre-gl.css">' : ''}<link rel="stylesheet" href="/stile.css"><script type="module" src="/${script}"></script></head>
<body class="p-${id}" data-ok="${t.grazie}" data-ko="${t.errore}" data-perche="${t.votoTesto}" data-invia="${t.invia}"><a class="salta" href="#contenuto">${t.salta}</a>${menu(lang, id)}${corpo}</body></html>`;
}

// Se il luogo del giorno è stato guardato a mano da /posta lo si scrive; altrimenti niente.
function prova(lang, d, l) {
  const it = lang === 'it', o = l.k === 'dischi' ? 'o' : 'a', v = d.verifiche[l.id], g = x => data(x, lang, { day: 'numeric', month: 'long' });
  if (v?.e === 'aperta') return it ? `Controllat${o} a mano il ${g(v.d)}: è apert${o}.` : `Checked by hand on ${g(v.d)}: it is open.`;
  return '';
}
const CASO = { it: 'Scelta in modo casuale.', en: 'Picked at random.' };
// Perché esiste la libreria del giorno: sta nella pagina delle librerie e dietro la scheda, nei giorni senza un'idea in programma.
const percheGiorno = (lang, d) => { const n = num(d.luoghi.filter(l => l.k === 'libreria').length, lang); return lang === 'it' ? [
  `Controllare ${n} librerie tutte insieme è difficile. Così ho creato la libreria del giorno: ogni giorno te ne faccio scoprire una che forse non conosci.`,
  'Nelle prossime settimane le sceglierò per motivi strani. Per ora decide il caso, ed è anche l’occasione per lavorare un po’ ogni giorno sulla mappa e assicurarmi che quello che ci trovi sia giusto e curato.',
] : [
  `Checking ${n} bookshops in one go is hard. So I created the bookshop of the day: every day, one you may not know yet.`,
  'In the coming weeks I will choose them for odd reasons. For now chance decides, and it is also a reason to do a bit of work on the map every day and make sure that what you find here is right and looked after.',
]; };
const programmaDi = (lang, d) => { const p = d.programma[oggi()]; return p?.id === d.giorno?.id && p?.[lang]; };
function retro(lang, d) { // quello che la scheda mostra quando si preme «Perché l'ho scelta»
  const p = programmaDi(lang, d), v = prova(lang, d, d.giorno);
  return { id: d.giorno.id, via: via(lang, 'giorno'), breve: p ? p.titolo : CASO[lang], testo: [...(p ? p.testo.split('\n\n') : [CASO[lang], ...percheGiorno(lang, d)]), ...(v ? [v] : [])] };
}

function mappa(lang, d) {
  const t = T[lang], m = TM[lang], it = lang === 'it';
  const conto = k => d.luoghi.filter(l => l.k === k).length;
  const regioni = [...new Set(d.luoghi.map(l => l.r))].sort((a, b) => a.localeCompare(b));
  return guscio(lang, 'mappa', `<main id="contenuto"><h1 class="nascosto">${t.desc}</h1><div id="mappa" role="region" aria-label="${t.voci.mappa}"></div>
<div class="cerca"><label class="nascosto" for="q">${m.cerca}</label><input id="q" type="search" placeholder="${m.cerca}" autocomplete="off"><div id="risultati" aria-live="polite"></div><div id="comune" role="status" hidden></div>${d.giorno ? `<button type="button" class="giorno" data-l="${d.giorno.id}">${FORMA[d.giorno.k]}<span><small>${m.delgiorno[d.giorno.k]}</small> <b>${esc(d.giorno.n)}</b> ${esc(d.giorno.c)}</span></button>` : ''}</div>
<div class="legenda">${Object.keys(t.tipi).map(k => `<label><input type="checkbox" name="tipo" value="${k}"${k === 'biblioteca' ? '' : ' checked'}>${FORMA[k]}<span>${t.tipi[k]}</span> <b>${num(conto(k), lang)}</b></label>${m.generi[k] ? `<select id="g-${k}" aria-label="${t.tipi[k]}: ${it ? 'di che tipo' : 'which type'}"><option value="">${m.tuttiGeneri}</option>${Object.entries(m.generi[k]).map(([g, n]) => [g, n, d.luoghi.filter(l => l.k === k && (l.g || 'altro') === g).length]).filter(x => x[2]).map(([g, n, q]) => `<option value="${g}">${n} (${num(q, lang)})</option>`).join('')}</select>` : ''}`).join('')}
<button id="apri" class="scarica" type="button">${m.scarica}</button></div>
<article id="scheda" hidden tabindex="-1"></article>
<div class="fondo">${voto(t)}<a href="${via(lang, 'metodo')}">${t.voci.metodo}</a><a href="${via(lang, 'privacy')}">${t.voci.privacy}</a></div>
<dialog id="scaricare" aria-labelledby="ts"><form method="dialog"><button class="x" aria-label="${m.chiudi}">×</button></form><h2 id="ts">${m.scarica}</h2>
<div class="scelte"><fieldset><legend>${it ? 'Cosa' : 'What'}</legend>${Object.keys(t.tipi).map(k => `<label><input type="checkbox" name="dtipo" value="${k}"${k === 'biblioteca' ? '' : ' checked'}>${FORMA[k]}${t.tipi[k]}</label>`).join('')}</fieldset>
<label>${it ? 'Dove' : 'Where'}<select id="dreg"><option value="">${t.tutta}</option>${regioni.map(r => `<option>${esc(r)}</option>`).join('')}</select></label></div>
<p id="dconto" role="status"></p>
<h3>Google Maps</h3><div id="dkml" class="file"></div>
<ol>${it
    ? `<li>Scarica il file qui sopra.</li><li>Da computer apri <a href="https://www.google.com/mymaps" target="_blank" rel="noopener">Google My Maps</a>, crea una mappa e scegli «Importa».</li><li>La ritrovi nell’app Google Maps, tra i tuoi luoghi salvati, sotto «Mappe».</li>`
    : `<li>Download the file above.</li><li>On a computer, open <a href="https://www.google.com/mymaps" target="_blank" rel="noopener">Google My Maps</a>, create a map and choose “Import”.</li><li>You will find it in the Google Maps app, among your saved places, under “Maps”.</li>`}</ol>
<p class="piccolo">${it ? `My Maps accetta ${num(PARTE, lang)} luoghi per livello: gli elenchi più lunghi sono divisi in parti, da importare una per livello.` : `My Maps takes ${num(PARTE, lang)} places per layer, so longer lists are split into parts. Import one per layer.`}</p>
<h3>Apple Maps</h3><p>${it ? 'Apple Maps non permette di importare un elenco intero. Puoi aprire ogni luogo dalla sua scheda con «Apple Maps» e salvarlo in una guida. Per avere tutta la mappa su iPhone, usa il file di Google Maps qui sopra o aprilo con un’app che legge i KML, come Organic Maps.' : 'Apple Maps does not let you import a whole list. You can open any place from its card with “Apple Maps” and save it to a guide. For the full map on an iPhone, use the Google Maps file above or open it in an app that reads KML, such as Organic Maps.'}</p>
<h3>${it ? 'Altri formati' : 'Other formats'}</h3><p class="file"><a id="dcsv" download>${it ? 'Tabella (CSV)' : 'Spreadsheet (CSV)'}</a><a id="dgeo" download>GeoJSON</a><button id="dpng" type="button">${it ? 'Immagine della vista attuale (PNG)' : 'Picture of the current view (PNG)'}</button></p>
<p class="piccolo">${it ? 'I dati sono liberi (licenza ODbL): se li ripubblichi, cita OpenStreetMap e Overture Maps.' : 'The data is free to use (ODbL licence): if you republish it, credit OpenStreetMap and Overture Maps.'}</p></dialog>
<script type="application/json" id="testi">${JSON.stringify({ ...m, lang, contatti: via(lang, 'contatti'), tipi: t.tipi, tipo1: t.tipo1, parteMax: PARTE, giorno: d.giorno && retro(lang, d) }).replace(/</g, '\\u003c')}</script></main>`, 'mappa.js');
}

function elencoEventi(lang, d, tipi, qs, id) {
  const t = T[lang], oggi = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
  const v = d.eventi.filter(e => tipi.includes(d.perId.get(e.l)?.k) && (e.f || e.d) >= oggi);
  const regioni = [...new Set(v.map(e => d.perId.get(e.l).r))].sort((a, b) => a.localeCompare(b));
  const reg = regioni.includes(qs.get('regione')) ? qs.get('regione') : '';
  const sel = v.filter(e => !reg || d.perId.get(e.l).r === reg).slice(0, 80);
  let mese = '';
  return `<section class="eventi" id="${lang === 'it' ? 'eventi' : 'events'}"><h2>${t.eventi}</h2><form method="get" action="${via(lang, id)}#${lang === 'it' ? 'eventi' : 'events'}"><label>${t.regione} <select name="regione"><option value="">${t.tutta}</option>${regioni.map(r => `<option${r === reg ? ' selected' : ''}>${esc(r)}</option>`).join('')}</select></label><button>${t.filtra}</button></form>
${sel.length ? sel.map(e => { const l = d.perId.get(e.l), g = e.d < oggi ? oggi : e.d, me = data(g, lang, { month: 'long', year: 'numeric' }), testa = me !== mese ? `${mese ? '</ul>' : ''}<h3>${me}</h3><ul>` : ''; mese = me;
    return `${testa}<li><time datetime="${e.d}${e.h ? 'T' + e.h : ''}"><b>${+e.d.slice(8)}</b> ${data(e.d, lang, e.d.slice(0, 7) === g.slice(0, 7) ? { weekday: 'short' } : { month: 'short' })}${e.h ? ' ' + e.h : ''}</time><div><a href="${esc(e.w)}" rel="noopener">${esc(e.n)}</a>${e.f ? ` <span>${t.fino} ${data(e.f, lang, { day: 'numeric', month: 'long' })}</span>` : ''}<p>${esc(l.n)}, ${citta(lang, l)} · <a href="${via(lang, 'mappa')}#${l.id}">${t.vedi}</a></p></div></li>`; }).join('') + '</ul>' : `<p>${t.nessuno}</p>`}
<p class="piccolo">${t.fonteEv}</p></section>`;
}

const pag = (lang, id, d, tipo, titolo, corpo) => guscio(lang, id, `<main id="contenuto"><div class="apertura">${tipo ? FORMA[tipo] : ''}<h1>${titolo}</h1></div>${corpo}</main>${piede(lang, d)}`);

function biblioteche(lang, d, c, qs) {
  const n = num(d.luoghi.filter(l => l.k === 'biblioteca').length, lang);
  return pag(lang, 'biblioteche', d, 'biblioteca', lang === 'it' ? 'Un libro si può avere anche senza comprarlo' : 'You can have a book without buying it', (lang === 'it' ? `<div class="testo">
<p class="grande">In Italia ci sono migliaia di posti dove entri, prendi un libro, lo porti a casa e lo restituisci quando l’hai finito. Su questa mappa ne trovi ${n}.</p>
<p>In una biblioteca pubblica la tessera di solito è gratuita, e spesso vale per tutte le biblioteche della stessa rete. Se il libro che cerchi non c’è, chiedi del prestito interbibliotecario: possono farlo arrivare da un’altra città. Molte prestano anche film, fumetti, riviste ed ebook.</p>
<h2>Perché le biblioteche</h2>
<p>Una biblioteca è uno dei pochi luoghi al chiuso dove si può restare un pomeriggio intero senza dover consumare nulla. Ci va chi studia, chi cerca lavoro, chi impara l’italiano, chi ha figli piccoli, chi vuole stare al caldo. Nessuno chiede perché sei lì.</p>
<p>Tiene anche quello che il mercato lascia andare: i libri fuori catalogo, la storia del paese, i giornali di cinquant’anni fa. Una libreria deve scegliere che cosa può vendere. Una biblioteca può permettersi di conservare.</p>
<p>Ha però bisogno di essere usata. Prestiti e ingressi sono tra i numeri con cui si decidono orari, personale e acquisti. Fare la tessera è un gesto piccolo, e conta.</p>
<p><a class="azione" href="/#biblioteche">Trova la biblioteca più vicina</a></p></div>` : `<div class="testo">
<p class="grande">Italy has thousands of places where you can walk in, pick up a book, take it home and bring it back when you are done. This map shows ${n} of them.</p>
<p>In a public library, membership is usually free and often covers every library in the same network. If the book you want is not there, ask about interlibrary loan: they may be able to bring it in from another town. Many also lend films, comics, magazines and ebooks.</p>
<h2>Why libraries</h2>
<p>A library is one of the few indoor places where you can spend a whole afternoon without having to buy anything. People go there to study, to look for work, to learn Italian, to bring small children, to stay warm. Nobody asks why you are there.</p>
<p>It also keeps what the market lets go: out-of-print books, the history of the town, newspapers from fifty years ago. A bookshop has to choose what it can sell. A library can afford to keep.</p>
<p>But it needs to be used. Loans and visits are among the numbers that decide opening hours, staff and new books. Getting a card is a small act, and it counts.</p>
<p><a class="azione" href="/en#biblioteche">Find your nearest library</a></p></div>`) + elencoEventi(lang, d, ['biblioteca'], qs, 'biblioteche'));
}

// Il testo del giorno viene da data/giorni.json; senza programma si mostra la libreria pescata a caso.
function giorno(lang, d) {
  const l = d.giorno, it = lang === 'it', g = oggi(), breve = x => data(x, lang, { day: 'numeric', month: 'long' });
  const p = programmaDi(lang, d), v = prova(lang, d, l), nome = x => `<a href="${via(lang, 'mappa')}#${x.id}">${esc(x.n)}</a>, ${citta(lang, x)}`;
  const passati = Object.keys(d.programma).filter(x => x < g && d.perId.has(d.programma[x].id)).sort().reverse().slice(0, 30);
  const viste = Object.entries(d.verifiche).filter(([id, v]) => v.e === 'aperta' && d.perId.has(id)).sort((a, b) => b[1].d.localeCompare(a[1].d)).slice(0, 10);
  return guscio(lang, 'giorno', `<main id="contenuto"><div class="apertura"><p>${TM[lang].delgiorno[l.k]}, ${breve(g)}</p><h1>${esc(p ? p.titolo : l.n)}</h1></div><div class="testo">
<p class="grande">${p ? `${esc(l.n)}, ` : ''}${l.a ? esc(l.a) + ', ' : ''}${citta(lang, l)} (${l.p})</p>
${p ? p.testo.split('\n\n').map(x => `<p>${esc(x)}</p>`).join('') : `<p>${CASO[lang]}</p>`}
${v ? `<p>${v}</p>` : ''}
<p><a class="azione" href="${via(lang, 'mappa')}#${l.id}">${it ? 'Vedila sulla mappa' : 'See it on the map'}</a></p>
${passati.length ? `<h2>${it ? 'I giorni scorsi' : 'Previous days'}</h2><ul>${passati.map(x => `<li>${breve(x)}: ${esc(d.programma[x][lang].titolo)}. ${nome(d.perId.get(d.programma[x].id))}</li>`).join('')}</ul>` : ''}
${viste.length ? `<h2>${it ? 'Controllate a mano di recente' : 'Recently checked by hand'}</h2><ul>${viste.map(([id, v]) => `<li>${nome(d.perId.get(id))} (${breve(v.d)})</li>`).join('')}</ul>` : ''}</div></main>${piede(lang, d)}`);
}

function librerie(lang, d, c, qs) {
  const online = num(d.luoghi.filter(l => l.k === 'libreria' && (l.sh || l.eb)).length, lang);
  const n = num(d.luoghi.filter(l => l.k === 'libreria').length, lang);
  return pag(lang, 'librerie', d, 'libreria', lang === 'it' ? 'Qualcuno ha scelto questi libri per te' : 'Someone chose these books for you', (lang === 'it' ? `<div class="testo">
<p class="grande">In una libreria indipendente quello che trovi sul tavolo l’ha deciso una persona che puoi salutare. Qui ne trovi ${n}, dalle Alpi alla Sicilia.</p>
<p>Il prezzo c’entra meno di quanto si pensi. In Italia la legge 15 del 2020 limita gli sconti sui libri nuovi, di norma al 5%: lo stesso libro costa quasi uguale ovunque. Quello che cambia è dove finiscono i tuoi soldi, e che cosa resta aperto nella tua strada.</p>
<h2>Perché le librerie indipendenti</h2>
<p>Un libraio legge, scarta, si ricorda che cosa ti era piaciuto. Tiene in vetrina il piccolo editore che altrove non arriva. Ordina un titolo per una persona sola. La sera sposta i tavoli e ospita una presentazione, un gruppo di lettura, una discussione di quartiere.</p>
<p>È un lavoro culturale, fatto con i conti di un negozio: affitto, bollette, margini stretti. Per questo credo che le librerie indipendenti vadano riconosciute come istituzioni di valore, e non solo come attività commerciali. Dove chiude l’ultima libreria non sparisce soltanto un punto vendita. Sparisce un posto dove si parla di libri.</p>
<h2>Non comprarlo su Amazon. Compralo da loro.</h2>
<p>Se conosci già il titolo, chiama la libreria o scrivile: di solito può ordinarlo, e il prezzo cambia poco. Se vende online o ha gli ebook, trovi il link sulla sua scheda. Finora l’ho trovato per ${online} librerie. Se la tua manca, <a href="/contatti">mandami l’indirizzo</a>.</p>
<p>La mappa serve a questo: a trovarle, soprattutto quando sei lontano da casa.</p>
<h2>Perché la libreria del giorno</h2>
${percheGiorno(lang, d).map(x => `<p>${x}</p>`).join('')}
<p><a href="/libreria-del-giorno">Guarda quella di oggi</a></p>
<p><a class="azione" href="/">Trova una libreria</a></p></div>` : `<div class="testo">
<p class="grande">In an independent bookshop, what you find on the table was decided by a person you can say hello to. Here are ${n} of them, from the Alps to Sicily.</p>
<p>Price matters less than you might think. In Italy, law 15 of 2020 limits discounts on new books, normally to 5%, so the same book costs almost the same everywhere. What changes is where your money goes, and what stays open on your street.</p>
<h2>Why independent bookshops</h2>
<p>A bookseller reads, rejects, remembers what you liked. They put the small publisher in the window when nobody else will. They order a title for one single person. In the evening they push the tables aside for a book launch, a reading group, a neighbourhood argument.</p>
<p>It is cultural work done on a shop’s budget: rent, bills, thin margins. That is why I think independent bookshops should be recognised as institutions of value, and not only as businesses. When the last bookshop in a town closes, a point of sale is not the only thing lost. So is a place where people talk about books.</p>
<h2>Don’t buy it on Amazon. Buy it from them.</h2>
<p>If you already know the title, call the bookshop or write to them: they can usually order it, and the price hardly changes. If they sell online or carry ebooks, the link is on their card. So far I have found one for ${online} bookshops. If yours is missing, <a href="/en/contact">send me the address</a>.</p>
<p>That is what the map is for: finding them, especially when you are far from home.</p>
<h2>Why a bookshop of the day</h2>
${percheGiorno(lang, d).map(x => `<p>${x}</p>`).join('')}
<p><a href="/en/bookshop-of-the-day">See today’s</a></p>
<p><a class="azione" href="/en">Find a bookshop</a></p></div>`) + elencoEventi(lang, d, ['libreria'], qs, 'librerie'));
}

function dischi(lang, d, c, qs) {
  const n = num(d.luoghi.filter(l => l.k === 'dischi').length, lang);
  return pag(lang, 'dischi', d, 'dischi', lang === 'it' ? 'Certi dischi si trovano solo sfogliando' : 'Some records you only find by flipping through', (lang === 'it' ? `<div class="testo">
<p class="grande">In un negozio di dischi passi le copertine una per una, finché una ti ferma. Su questa mappa ne trovi ${n}.</p>
<p>Un’app ti propone musica simile a quella che ascolti già. Dietro un banco c’è una persona che può farti sentire tutt’altro, e dirti perché.</p>
<h2>Perché i negozi di dischi</h2>
<p>Chi tiene un negozio di dischi decide che cosa vale lo spazio di uno scaffale: la ristampa, il gruppo della città, il disco usato che qualcuno ha appena portato via da una casa da svuotare. Molta di questa musica in streaming non c’è, e se nessuno la rimette in giro si perde.</p>
<p>Somigliano alle librerie indipendenti più di quanto sembri. Margini stretti, molta pazienza, qualche concerto tra gli scaffali. Capita che siano lo stesso posto: libri da una parte, vinili dall’altra.</p>
<h2>Ne mancano ancora</h2>
<p>I negozi di dischi sono i più difficili da trovare. Nelle fonti aperte finiscono tra i negozi di strumenti, le videoteche, i bar. Se il tuo non c’è, <a href="/contatti">dimmi come si chiama e dov’è</a>: per me è l’aiuto più utile.</p>
<p><a class="azione" href="/">Trova un negozio di dischi</a></p></div>` : `<div class="testo">
<p class="grande">In a record shop you go through the sleeves one by one, until one stops you. This map shows ${n} of them.</p>
<p>An app suggests music that sounds like what you already play. Behind a counter there is a person who can play you something else entirely, and tell you why.</p>
<h2>Why record shops</h2>
<p>Whoever runs a record shop decides what deserves space on a shelf: the reissue, the local band, the used record somebody just carried out of a house being cleared. Much of this music is not on streaming services, and if nobody passes it on, it is lost.</p>
<p>They are closer to independent bookshops than they look. Thin margins, a lot of patience, the odd gig between the shelves. Sometimes they are the same place: books on one side, vinyl on the other.</p>
<h2>Some are still missing</h2>
<p>Record shops are the hardest places to find. In open data they end up among instrument shops, video rentals and bars. If yours is not here, <a href="/en/contact">tell me its name and where it is</a>: that is the most useful help I can get.</p>
<p><a class="azione" href="/en">Find a record shop</a></p></div>`) + elencoEventi(lang, d, ['dischi'], qs, 'dischi'));
}

function progetto(lang, d, conta) {
  const it = lang === 'it', mesi = Object.keys(conta).sort().reverse().slice(0, 12);
  const c = d.conti, euro = n => n.toLocaleString(it ? 'it-IT' : 'en-GB', { style: 'currency', currency: 'EUR' }), somma = v => v.reduce((a, b) => a + b, 0);
  const t = contatore(c, oggi()), sett = Math.round(t.settimana), limite = c.stima.oreASettimana, oreTesto = n => `${num(n, lang)} ${it ? (n === 1 ? 'ora' : 'ore') : (n === 1 ? 'hour' : 'hours')}`;
  const riquadri = [[it ? 'Ho speso' : 'I have spent', euro(somma(c.costi.map(x => x.euro)))], [it ? 'Ho ricevuto' : 'I have received', euro(c.ricevuto)], [it ? 'Ci ho lavorato' : 'I have worked', oreTesto(Math.round(t.totale))]];
  const nomeMese = m => data(m + '-01', lang, { month: 'long', year: 'numeric' });
  const profili = PROFILI.map(([n, u]) => `<a href="${u}" rel="me noopener">${n}</a>`).join(' ');
  return pag(lang, 'progetto', d, null, it ? 'Una mappa nata cercando librerie' : 'A map that began with looking for bookshops', `<div class="testo">
${it ? `<p class="grande">Cercavo le librerie indipendenti su Google Maps e ne trovavo sempre meno di quante ce ne siano. Così ho iniziato a raccoglierle.</p>
<p>${NOME} è una mappa che mette in un posto solo le librerie indipendenti, le biblioteche e i negozi di dischi d’Italia. Puoi consultarla senza iscriverti, scaricarla e portarla dove vuoi. Nessuna pubblicità, nessuna recensione, nessuna classifica.</p>
<p>I luoghi arrivano da fonti aperte, confrontate tra loro per capire chi è ancora aperto. Ogni giorno c’è una <a href="/libreria-del-giorno">libreria da scoprire</a>. Qui trovi <a href="/metodo">come è fatta e come seleziono i posti</a>.</p>
<p>Il progetto è giovane e ancora in corso. È facile che ci siano errori, ma sono sempre pronto a correggerli con attenzione: se ne trovi uno, <a href="/contatti">scrivimi</a>.</p>` : `<p class="grande">I kept looking for independent bookshops on Google Maps and kept finding fewer than there are. So I started collecting them.</p>
<p>${NOME} is a map that puts Italy’s independent bookshops, libraries and record shops in one place. You can use it without signing up, download it and take it wherever you like. No ads, no reviews, no rankings.</p>
<p>The places come from open sources, compared with each other to work out who is still open. Every day there is <a href="/en/bookshop-of-the-day">a bookshop to discover</a>. Read <a href="/en/method">how it is made and how I select the places</a>.</p>
<p>The project is young and still in progress. There are bound to be mistakes, but I am always ready to correct them with care: if you find one, <a href="/en/contact">write to me</a>.</p>`}
<h2>${it ? 'Sostenere il progetto' : 'Supporting the project'}</h2>
<p>${it ? 'Sto preparando un modo indipendente per ricevere donazioni e coprire le spese del sito. Non è ancora pronto. Intanto qui vedi quanto costa tenerlo in piedi, quanto ho ricevuto e quanto tempo ci metto.' : 'I am setting up an independent way to receive donations to cover the site’s costs. It is not ready yet. Meanwhile, here is what it costs to run, what I have received and how much time I put in.'}</p>
<dl class="conti">${riquadri.map(([n, v]) => `<div><dt>${n}</dt><dd>${v}</dd></div>`).join('')}</dl>
<div class="ore">${it ? `Questa settimana: circa ${oreTesto(sett)}` : `This week: about ${oreTesto(sett)}`}<div><i style="width:${Math.min(100, Math.round(100 * t.settimana / limite))}%"></i></div></div>
<p class="piccolo">${it ? `La spesa, aggiornata al ${data(c.aggiornato, lang)}, è il consumo del sito misurato da Railway, che lo ospita: l’abbonamento, 5 dollari al mese, lo divido con altri miei progetti. Si aggiunge il dominio, circa 10 euro l’anno. Le ore sono una stima che cresce ogni giorno: conto ${limite} ore a settimana per tutto il lavoro, o di più quando le mie sessioni con Claude durano di più.` : `The spending, updated on ${data(c.aggiornato, lang)}, is the site’s usage as measured by Railway, which hosts it: the subscription, 5 dollars a month, is shared with other projects of mine. The domain adds about 10 euros a year. The hours are an estimate that grows every day: I count ${limite} hours a week for all the work, or more when my sessions with Claude run longer.`}</p>
<h3>${it ? 'Quanto viene usata' : 'How much it is used'}</h3>
${mesi.length ? `<table><tr><th>${it ? 'Mese' : 'Month'}</th><th>${it ? 'Visite' : 'Visits'}</th><th>${it ? 'Di chi torna' : 'From people coming back'}</th><th>${it ? 'Mappe scaricate' : 'Maps downloaded'}</th><th>${it ? 'Utile: sì / no' : 'Useful: yes / no'}</th></tr>${mesi.map(m => `<tr><td>${nomeMese(m)}</td><td>${num((conta[m].persone || 0) + (conta[m].ritorni || 0), lang)}</td><td>${num(conta[m].ritorni || 0, lang)}</td><td>${num(conta[m].scaricamenti || 0, lang)}</td><td>${conta[m].su || 0} / ${conta[m].giu || 0}</td></tr>`).join('')}</table>` : ''}
<p class="piccolo">${it ? 'Chi apre il sito più volte nello stesso giorno conta come una visita sola. So se da quel browser qualcuno è già passato, non so chi è. Sono stime: chi usa due dispositivi o cancella i cookie risulta nuovo.' : 'Opening the site several times on the same day counts as one visit. I know whether someone has already come by from that browser, not who they are. These are estimates: anyone using a second device or deleting cookies looks new.'} <a href="${via(lang, 'privacy')}">${it ? 'Come funziona' : 'How it works'}</a>.</p>
<h2>${it ? 'Chi sono' : 'Who I am'}</h2>
<div class="chi">${FOTO ? '<img src="/gabriel.jpg" alt="Gabriel" width="320" height="400" loading="lazy">' : ''}<div><p>${it ? 'Mi chiamo Gabriel e sono un ricercatore. Il progetto nasce da un’idea open source: gestisco l’infrastruttura e la mappa da solo, nel tempo libero, con l’aiuto di Claude nella scrittura del codice. Ho anche una newsletter, Aria Fritta, dove racconterò altri progetti dello stesso genere.' : 'My name is Gabriel and I am a researcher. The project comes from an open source idea: I run the infrastructure and the map on my own, in my spare time, with help from Claude in writing the code. I also have a newsletter, Aria Fritta, where I will write about more projects of this kind.'}</p>
<p class="profili">${profili}</p></div></div></div>`);
}

function contatti(lang, d, c, qs) { // ?luogo=id: si arriva da una scheda, il modulo sa già di che posto si parla
  const it = lang === 'it', l = d.perId.get(qs.get('luogo')), campo = (n, e, x = '', v = '') => `<label>${e}<input name="${n}" value="${esc(v)}" ${x}></label>`;
  const motivi = it ? { aggiungi: 'Manca un luogo', correggi: 'C’è un errore, o un posto ha chiuso', gestisco: 'Il luogo è mio: eventi, ebook, modifiche o rimozione', dati: 'Privacy e dati personali', altro: 'Altro: idee, stampa, collaborazioni' }
    : { aggiungi: 'A place is missing', correggi: 'Something is wrong, or a place has closed', gestisco: 'I run the place: events, ebooks, changes or removal', dati: 'Privacy and personal data', altro: 'Something else: ideas, press, working together' };
  return pag(lang, 'contatti', d, null, it ? 'Scrivimi' : 'Write to me', `<div class="testo">
<p class="grande">${it ? 'C’è una casella sola. Sono da solo, quindi leggo ogni messaggio io, uno per uno e con attenzione.' : 'There is one inbox. I am on my own, so I read every message myself, one by one and with care.'}</p>
<p>${it ? 'Hai una libreria, una biblioteca o un negozio di dischi? Mandami il link agli ebook o al negozio online, e il feed RSS o il calendario degli eventi se ne hai uno: proverò a collegarli.' : 'Do you run a bookshop, a library or a record shop? Send me the link to your ebooks or online shop, and your RSS feed or events calendar if you have one: I will try to connect them.'}</p>
<form class="modulo" data-cosa="luogo">
<label>${it ? 'Di che cosa si tratta' : 'What it is about'}<select name="motivo">${Object.entries(motivi).map(([k, v]) => `<option value="${k}"${l && k === 'correggi' ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
<div class="posto">${campo('nome', it ? 'Nome del luogo' : 'Name of the place', 'required maxlength="200"', l?.n)}
<label>${it ? 'Che cos’è' : 'What it is'}<select name="tipo">${Object.entries(T[lang].tipo1).map(([k, v]) => `<option value="${k}"${l?.k === k ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
${campo('citta', it ? 'Città e indirizzo' : 'Town and address', 'required maxlength="200"', l && [l.c, l.a].filter(Boolean).join(', '))}
${campo('sito', it ? 'Sito, profilo social, ebook o negozio online' : 'Website, social profile, ebooks or online shop', 'maxlength="300"')}
${campo('feed', it ? 'Feed RSS o calendario degli eventi' : 'RSS feed or events calendar', 'maxlength="300"')}
</div>
${campo('email', it ? 'La tua email, se vuoi una risposta' : 'Your email, if you want a reply', 'type="email" maxlength="200" autocomplete="email"')}
<label>${it ? 'Messaggio' : 'Message'}<textarea name="testo" rows="4" maxlength="2000"></textarea></label>
<label class="trappola" aria-hidden="true">Azienda<input name="azienda" tabindex="-1" autocomplete="off"></label>
<button>${T[lang].invia}</button><p class="esito" role="status"></p>
<p class="piccolo">${it ? 'I messaggi li leggo solo io e si cancellano dopo 12 mesi.' : 'Only I read the messages, and they are deleted after 12 months.'} <a href="${via(lang, 'privacy')}">${T[lang].voci.privacy}</a></p></form></div>`);
}

const quota = (d, k) => { const v = d.luoghi.filter(l => l.k === k); return Math.round(100 * v.filter(l => l.g).length / v.length); };
function metodo(lang, d) {
  const it = lang === 'it', a = d.aggiornato, f = num(a.falliti + a.vietati, lang);
  return pag(lang, 'metodo', d, null, it ? 'Come è fatta' : 'How it is made', it ? `<div class="testo">
<p class="grande">Ogni scelta qui dentro esclude qualcosa. Queste sono le mie, così puoi non essere d’accordo.</p>
<h2>Che cosa vuol dire indipendente</h2><p>Tolgo le librerie di una catena o di un franchising: Feltrinelli, Mondadori, Giunti al Punto, Ubik, Libraccio, Librerie.coop e altre. Le riconosco da quattro cose: il nome, il marchio, l’indirizzo del sito e il titolo del sito. Alcune librerie in franchising appartengono a chi ci lavora e sono molto legate alla loro città. Restano fuori comunque, perché è una regola che riesco ad applicare a tutti allo stesso modo.</p><p>Chi resta fuori è scritto in un <a href="${REPO}/blob/main/data/scarti.json">elenco pubblico</a>, con il motivo. Se ci trovi una libreria indipendente, <a href="/contatti">dimmelo</a>.</p>
<p>Fumetterie, librerie dell’usato, scolastiche e religiose ci sono, e sulla mappa si possono filtrare per tipo. Ci sono anche le cartolibrerie, con una voce a parte. Le librerie di una diocesi o di un convento contano come indipendenti; le reti nazionali Paoline e San Paolo no. Edicole, tabaccherie e negozi dei musei no, quando si riconoscono dal nome. Qualche errore resta: se lo vedi, <a href="/contatti">segnalalo</a>.</p>
<h2>Da dove vengono i luoghi</h2><p>Da <a href="https://www.openstreetmap.org">OpenStreetMap</a>, la mappa libera scritta da volontari, e da <a href="https://overturemaps.org">Overture Maps</a>, una raccolta aperta che unisce dati di più aziende. Per le librerie guardo anche l’<a href="https://biblioteche.cultura.gov.it/it/Attivita/Albo-librerie-di-qualita/">Albo delle librerie di qualità</a> del Ministero della cultura. Per librerie e negozi di dischi uso anche l’elenco pubblico dei <a href="https://cartegiovani.cultura.gov.it/giovanimeritoBeneficiario/#/doveUsareBuoni">negozi che accettano le Carte Cultura</a>, sempre del Ministero. Le guide di <a href="https://www.rockol.it/news-643219/record-store-day-2015-italia-lista-negozi">Rockol</a> e <a href="https://www.rockit.it/gallery/il-giro-ditalia-in-20-negozi-di-dischi/31401">Rockit</a> mi dicono quali nomi sono negozi di dischi; hanno qualche anno, quindi non bastano per dire che un negozio c’è ancora. Se un posto manca, <a href="/contatti">dimmelo</a> o aggiungilo su OpenStreetMap: servirà a tutti.</p>
<h2>Come capisco se una libreria è ancora aperta</h2><p>Confronto le due fonti. Una libreria resta sulla mappa se Overture la dà per esistente con buona probabilità, oppure se qualcuno ha aggiornato la sua scheda su OpenStreetMap da poco. Quando il nome non basta, guardo il suo sito: deve presentarsi come libreria o negozio di dischi e, nei casi dubbi, nominare l’anno in corso. Se risulta chiusa, o se non trovo segni recenti, la tolgo. Al momento ne tengo da parte ${num(d.daVerificare.filter(l => l.k === 'libreria').length, lang)}: alcune saranno aperte e le rimetterò quando ne avrò conferma.</p>
<p>Nessuna fonte è certa. Su ogni scheda c’è «Ha chiuso? Segnalalo»: è il controllo migliore che ci sia.</p>
<p>In più c’è la <a href="/libreria-del-giorno">libreria del giorno</a>, scelta con un’idea o, se manca l’idea, a caso. Provo a guardarla di persona in un paio di minuti: quando l’ho fatto, lo trovi scritto nella sua pagina.</p>
<p>Per le biblioteche escludo quelle segnate come private. Alcune di università, istituti o diocesi hanno però accesso limitato: conviene controllare prima di andare.</p>
<h2>Come decido di che tipo è un posto</h2><p>Per le biblioteche uso l’<a href="https://anagrafe.iccu.sbn.it">Anagrafe delle biblioteche italiane</a>, il registro nazionale, nella copia libera che sta su Wikidata. Dove il registro non arriva guardo il nome.</p>
<p>Per le librerie un registro così non c’è. Raccolgo quindi più prove: il nome, le etichette di OpenStreetMap e Overture, e come la libreria si presenta sul suo sito. Ogni prova ha un peso e vince il tipo che ne ha di più. Se le prove sono poche o si contraddicono, non tiro a indovinare: il posto resta «Da classificare». Oggi so di che tipo sono ${quota(d, 'libreria')} librerie su 100 e ${quota(d, 'biblioteca')} biblioteche su 100.</p>
<p>Su ogni scheda, sotto «Qualcosa da correggere?», c’è scritto da dove viene la risposta. Se è sbagliata, <a href="/contatti">dimmelo</a>: una correzione a mano vale più di tutte le altre prove.</p>
<h2>Perché da lontano vedi dei puntini</h2><p>I luoghi sono migliaia e i segnaposto, tutti insieme, si coprono. Da lontano ogni luogo è un puntino e solo alcuni hanno il segnaposto. Avvicinandoti compaiono tutti. Chi ha il segnaposto da lontano ce l’ha per lo spazio attorno: non è una classifica.</p>
<h2>Da dove vengono gli eventi</h2><p>Un programma visita i siti dei luoghi e legge le date scritte in un formato che un computer capisce (schema.org o iCalendar). Prendo solo titolo, data e link. All’ultimo giro ha provato ${num(a.siti, lang)} siti: ${f} non hanno risposto o chiedono di non essere letti dai programmi, e quella richiesta viene rispettata.</p>
<p>Non leggo Instagram e Facebook, perché le loro regole non lo permettono. Molte librerie annunciano gli incontri solo lì, quindi il calendario è molto incompleto. Trovi il link al profilo sulla scheda del luogo, quando lo conosco.</p>
<h2>Perché niente commenti e niente stelle</h2><p>Una libreria non è un ristorante, e un voto medio non dice se fa per te. I commenti pubblici, poi, andrebbero moderati ogni giorno e porterebbero dati personali da custodire. C’è un «Ti è utile?» in fondo a ogni pagina, con uno spazio per scrivermi.</p>
<h2>Perché un quadrato, un triangolo e un cerchio</h2><p>È un omaggio a Bruno Munari, che a queste tre forme ha dedicato tre libri. E chi non distingue il rosso dal verde riconosce comunque i segnaposto.</p>
<h2>Con quali strumenti</h2><p>La mappa usa <a href="https://maplibre.org">MapLibre</a> e <a href="https://openfreemap.org">OpenFreeMap</a>, il carattere è Ronzino di <a href="https://www.collletttivo.it">Collletttivo</a>, il rilievo viene dai <a href="https://registry.opendata.aws/terrain-tiles/">Terrain Tiles</a>. Ho scritto il codice con l’aiuto di Claude, un’intelligenza artificiale. <a href="${REPO}">È pubblico</a>, come i dati.</p></div>` : `<div class="testo">
<p class="grande">Every choice in here leaves something out. These are mine, so that you can disagree.</p>
<h2>What independent means</h2><p>I remove bookshops that belong to a chain or franchise: Feltrinelli, Mondadori, Giunti al Punto, Ubik, Libraccio, Librerie.coop and others. Four things give them away: the name, the brand, the web address and the title of the website. Some franchise shops belong to the people who work there and are deeply part of their town. They are still left out, because this is a rule I can apply to everyone in the same way.</p><p>Every shop left out is in a <a href="${REPO}/blob/main/data/scarti.json">public list</a>, with the reason. If you find an independent bookshop there, <a href="/en/contact">tell me</a>.</p>
<p>Comic shops, second-hand, school and religious bookshops are in, and you can filter them by type on the map. Shops that sell both books and stationery are in too, under their own heading. A bookshop run by a diocese or a convent counts as independent; the national Paoline and San Paolo networks do not. Newsstands, tobacconists and museum shops are out, when the name gives them away. Some mistakes remain: if you see one, <a href="/en/contact">tell me</a>.</p>
<h2>Where the places come from</h2><p>From <a href="https://www.openstreetmap.org">OpenStreetMap</a>, the free map written by volunteers, and from <a href="https://overturemaps.org">Overture Maps</a>, an open collection that combines data from several companies. For bookshops I also check the Ministry of Culture’s <a href="https://biblioteche.cultura.gov.it/it/Attivita/Albo-librerie-di-qualita/">register of quality bookshops</a>. For bookshops and record shops I also use the Ministry’s public list of <a href="https://cartegiovani.cultura.gov.it/giovanimeritoBeneficiario/#/doveUsareBuoni">shops that accept the youth culture cards</a>. The guides by <a href="https://www.rockol.it/news-643219/record-store-day-2015-italia-lista-negozi">Rockol</a> and <a href="https://www.rockit.it/gallery/il-giro-ditalia-in-20-negozi-di-dischi/31401">Rockit</a> tell me which names are record shops; they are a few years old, so they are not enough to say a shop is still there. If a place is missing, <a href="/en/contact">tell me</a> or add it to OpenStreetMap, where everyone benefits.</p>
<h2>How I tell whether a bookshop is still open</h2><p>I compare the two sources. A bookshop stays on the map if Overture considers it likely to exist, or if someone recently updated its entry on OpenStreetMap. When the name is not enough, I look at its website: it has to present itself as a bookshop or record shop and, in doubtful cases, mention the current year. If it is listed as closed, or I find no recent sign of it, I take it off. Right now I am holding back ${num(d.daVerificare.filter(l => l.k === 'libreria').length, lang)}: some of them will be open, and I will put them back once I have confirmation.</p>
<p>No source is certain. Every card has “Has it closed? Tell me”, and that is the best check there is.</p>
<p>There is also the <a href="/en/bookshop-of-the-day">bookshop of the day</a>, picked with an idea in mind or, without one, at random. I try to look at it myself for a couple of minutes: when I have, its page says so.</p>
<p>I leave out libraries marked as private. Some university, institute or diocesan libraries still have limited access, so check before you go.</p>
<h2>How I decide what type a place is</h2><p>For libraries I use the <a href="https://anagrafe.iccu.sbn.it">national register of Italian libraries</a>, in the free copy kept on Wikidata. Where the register does not reach, I look at the name.</p>
<p>Bookshops have no such register. So I gather several pieces of evidence: the name, the labels on OpenStreetMap and Overture, and how the shop presents itself on its own website. Each has a weight, and the type with the most evidence wins. If there is too little evidence, or it conflicts, I do not guess: the place stays “Not classified yet”. Today I know the type of ${quota(d, 'libreria')} bookshops in 100 and ${quota(d, 'biblioteca')} libraries in 100.</p>
<p>On every card, under “Something to correct?”, you can read where the answer came from. If it is wrong, <a href="/en/contact">tell me</a>: a correction by hand outweighs all other evidence.</p>
<h2>Why you see dots from far away</h2><p>There are thousands of places, and all their pins at once cover each other. From far away every place is a dot and only some get a pin. As you move closer, they all appear. Having a pin from afar depends on the space around it: it is not a ranking.</p>
<h2>Where the events come from</h2><p>A program visits the venues’ websites and reads dates written in a format a computer understands (schema.org or iCalendar). I take only the title, the date and the link. On the last run it tried ${num(a.siti, lang)} sites: ${f} did not answer or ask not to be read by programs, and that request is respected.</p>
<p>I do not read Instagram or Facebook, because their rules do not allow it. Many bookshops announce their events only there, so the calendar is very incomplete. When I know a place’s profile, the link is on its card.</p>
<h2>Why no comments and no stars</h2><p>A bookshop is not a restaurant, and an average score does not tell you whether it is right for you. Public comments would also need moderating every day and would bring personal data to look after. There is an “Is this useful?” at the bottom of every page, with room to write to me.</p>
<h2>Why a square, a triangle and a circle</h2><p>It is a tribute to Bruno Munari, who devoted three books to these three shapes. It also means that people who cannot tell red from green can still read the pins.</p>
<h2>What it is built with</h2><p>The map uses <a href="https://maplibre.org">MapLibre</a> and <a href="https://openfreemap.org">OpenFreeMap</a>, the typeface is Ronzino by <a href="https://www.collletttivo.it">Collletttivo</a>, and the relief comes from <a href="https://registry.opendata.aws/terrain-tiles/">Terrain Tiles</a>. I wrote the code with help from Claude, an artificial intelligence. <a href="${REPO}">It is public</a>, and so is the data.</p></div>`);
}

function privacy(lang, d) {
  return pag(lang, 'privacy', d, null, lang === 'it' ? 'Privacy e dati' : 'Privacy and data', lang === 'it' ? `<div class="testo">
<p class="grande">Un cookie solo, per contare. Niente pubblicità, niente profili. Qui sotto c’è tutto quello che succede ai dati.</p>
<h2>Chi è responsabile</h2><p>Gabriel Rossi, titolare del trattamento. Puoi scrivermi dal <a href="/contatti">modulo dei contatti</a>: lascia la tua email se vuoi una risposta.</p>
<h2>Quando visiti il sito</h2><p>Il sito è ospitato da Railway, una società statunitense, su server nei Paesi Bassi. Railway, per far funzionare e proteggere il servizio, tratta dati tecnici come l’indirizzo IP. Le immagini della mappa arrivano da OpenFreeMap: quando sposti la mappa, il tuo browser chiede loro i riquadri che stai guardando e comunica quindi anche a loro il tuo indirizzo IP. La base giuridica è il legittimo interesse a offrire un sito che funzioni (art. 6.1.f GDPR).</p>
<h2>Il cookie</h2><p>Per capire se la mappa serve a qualcuno conto quante visite riceve ogni mese, e quante sono di chi era già venuto. Il cookie si chiama «visita» e contiene solo la data dell’ultima volta che sei passato, per esempio 2027-01-04: è uguale per tutti quelli venuti quel giorno. Mi dice che da quel browser qualcuno è già passato, non chi sei né che cosa hai guardato. Dura sei mesi, lo legge solo questo sito e serve solo a fare totali mensili, che pubblico nella <a href="/progetto">pagina del progetto</a>. Per questo non ti chiedo il consenso con un banner. La base giuridica è il legittimo interesse. Se non vuoi essere contato, cancella o blocca i cookie nel browser, oppure attiva «Global Privacy Control» o «Do Not Track»: li rispetto.</p>
<p>Conto anche quante mappe vengono scaricate, sempre come totale. L’indirizzo IP di chi invia un modulo resta in memoria al massimo un’ora, per bloccare gli abusi, e non viene salvato.</p>
<h2>Se usi la tua posizione</h2><p>Il pulsante della posizione funziona solo se dai il permesso. La posizione resta nel tuo browser. La mappa si sposta lì, quindi OpenFreeMap riceve la richiesta dei riquadri di quella zona.</p>
<h2>Se mi scrivi</h2><p>Conservo quello che scrivi nel modulo, compresa l’email se la lasci, solo per risponderti e aggiornare la mappa. I messaggi si cancellano in automatico dopo 12 mesi. Non li pubblico e non li passo a nessuno, a parte il fornitore che ospita il sito.</p>
<h2>I dati dei luoghi</h2><p>Nome, indirizzo, orari, sito e profili social vengono da OpenStreetMap, da Overture Maps e dai siti dei luoghi stessi. Non pubblico telefoni ed email, perché a volte sono di una persona. Se gestisci un luogo e vuoi correggerlo o toglierlo, scrivimi dal modulo: lo rimuovo e non tornerà agli aggiornamenti successivi.</p>
<h2>I tuoi diritti</h2><p>Puoi chiedere di vedere, correggere o cancellare i tuoi dati, limitarne l’uso o opporti. Puoi anche presentare un reclamo al <a href="https://www.garanteprivacy.it">Garante per la protezione dei dati personali</a>.</p>
<h2>Avvertenze</h2><p>Le informazioni possono essere sbagliate o vecchie: controlla sempre con il luogo prima di partire. ${NOME} non è affiliato ai luoghi sulla mappa, e i siti collegati hanno le loro regole.</p></div>` : `<div class="testo">
<p class="grande">One cookie, for counting. No ads, no profiles. Below is everything that happens to data here.</p>
<h2>Who is responsible</h2><p>Gabriel Rossi, data controller. You can write to me through <a href="/en/contact">the contact form</a>. Leave your email if you want a reply.</p>
<h2>When you visit</h2><p>The site is hosted by Railway, a US company, on servers in the Netherlands. Railway handles technical data such as your IP address to run and protect the service. Map images come from OpenFreeMap: as you move the map, your browser asks them for the tiles you are looking at, so they receive your IP address too. The legal basis is the legitimate interest in offering a working website (art. 6(1)(f) GDPR).</p>
<h2>The cookie</h2><p>To know whether the map is useful to anyone, I count how many visits it gets each month, and how many come from people who had been here before. The cookie is called “visita” and holds only the date you last came by, for example 2027-01-04: it is the same for everyone who came that day. It tells me that someone has already come by from that browser, not who you are or what you looked at. It lasts six months, only this site reads it, and it is used only for monthly totals, which I publish on the <a href="/en/about">about page</a>. That is why there is no consent banner. The legal basis is legitimate interest. If you do not want to be counted, delete or block cookies in your browser, or turn on Global Privacy Control or Do Not Track: I respect both.</p>
<p>I also count how many maps are downloaded, again only as a total. The IP address of anyone who sends a form stays in memory for an hour at most, to block abuse, and is not saved.</p>
<h2>If you use your location</h2><p>The location button only works if you give permission. Your position stays in your browser. The map moves there, so OpenFreeMap receives a request for the tiles of that area.</p>
<h2>If you write to me</h2><p>I keep what you write in the form, including your email if you leave one, only to reply and to update the map. Messages are deleted automatically after 12 months. I do not publish them or pass them on to anyone except the provider hosting the site.</p>
<h2>Data about places</h2><p>Names, addresses, opening hours, websites and social profiles come from OpenStreetMap, Overture Maps and the places’ own websites. I do not publish phone numbers or emails, because they sometimes belong to a person. If you run a place and want it corrected or removed, write to me through the form: I will remove it, and later updates will not bring it back.</p>
<h2>Your rights</h2><p>You can ask to see, correct or delete your data, restrict its use or object to it. You can also complain to the Italian data protection authority, the <a href="https://www.garanteprivacy.it">Garante</a>.</p>
<h2>Please note</h2><p>Information may be wrong or out of date, so always check with the place before you travel. ${NOME} is not affiliated with the places on the map, and linked websites have their own rules.</p></div>`);
}

// Casella privata: in alto il luogo di oggi e dei prossimi giorni da controllare, sotto i messaggi.
const PROVE = { aperta: 'è aperta', chiusa: 'ha chiuso', annulla: 'annulla' };
function postaHtml(messaggi, giorni, d, tutti, forse) {
  const bottoni = (id, v) => `<form method="post"><input type="hidden" name="id" value="${esc(id)}">${v.map(e => `<button name="esito" value="${e}">${PROVE[e]}</button>`).join(' ')}</form>`;
  const link = l => [['mappa', `/#${l.id}`], ['sito', l.w], ['Instagram', l.ig], ['Facebook', l.fb], ['Google Maps', 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(`${l.n}, ${l.c}`)]].filter(x => x[1]).map(([n, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${n}</a>`).join(' ');
  const chiuse = tutti.filter(l => d.verifiche[l.id]?.e === 'chiusa');
  return `<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Posta · ${NOME}</title><link rel="stylesheet" href="/stile.css"></head><body class="posta"><main>
<h1>Da controllare</h1><p>Apri il sito o i social, cerca un segno recente, poi rispondi. «Ha chiuso» toglie subito il luogo dalla mappa.</p>
${giorni.filter(x => x[1]).map(([g, l]) => `<article><b>${data(g, 'it', { weekday: 'long', day: 'numeric', month: 'long' })}</b>: ${esc(l.n)}, ${esc(l.c)}<p>${link(l)}</p>${d.verifiche[l.id] ? `<p>Controllata il ${data(d.verifiche[l.id].d, 'it')}</p>${bottoni(l.id, ['annulla'])}` : bottoni(l.id, ['aperta', 'chiusa'])}</article>`).join('')}
${forse.length ? `<h1>Negozi di dischi da confermare (${forse.length})</h1><p>Li ho trovati nelle fonti aperte, senza una prova che esistano ancora. Bastano due o tre al giorno: «è aperta» li mette subito sulla mappa.</p>${forse.slice(0, 10).map(l => `<article><b>${esc(l.n)}</b>, ${[l.a, l.c].filter(Boolean).map(esc).join(', ')} (${l.p})<p>${link(l).replace(/^<a [^>]*>mappa<\/a> ?/, '')}</p>${bottoni(l.id, ['aperta', 'chiusa'])}</article>`).join('')}` : ''}
<h1>Messaggi (${messaggi.length})</h1>${messaggi.map(m => { const l = m.cosa === 'chiuso' && d.perId.get(m.id); return `<article>${Object.entries(m).map(([k, v]) => `<div><small>${esc(k)}</small> ${esc(v)}</div>`).join('')}${l ? `<p>${link(l)}</p>${bottoni(l.id, ['aperta', 'chiusa'])}` : ''}<form method="post"><button name="via" value="${esc(m.t)}">elimina messaggio</button></form></article>`; }).join('') || '<p>Nessun messaggio.</p>'}
${chiuse.length ? `<h1>Tolte dalla mappa a mano</h1>${chiuse.map(l => `<article>${esc(l.n)}, ${esc(l.c)}${bottoni(l.id, ['annulla'])}</article>`).join('')}` : ''}</main></body></html>`;
}

const PAGINE = { mappa, biblioteche, librerie, dischi, progetto, contatti, giorno, metodo, privacy };
const pagina = (p, d, conta, qs) => PAGINE[ROTTE[p][1]](ROTTE[p][0], d, conta, qs);
module.exports = { pagina, postaHtml, ROTTE };
