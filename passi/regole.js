// Regole pure, senza rete né file: nomi, catene, confronto fra schede, segni di vita. Le usano tutti i passi.
// Catene e franchising: confronto sul nome e sul tag brand.
const CATENE = /feltrinelli|mondadori|giunti|\bubik(libri)?\b|libraccio|librerie?[ .]?coop\b|mel ?bookstore|\bathesia\b|\bpaoline\b|(?:^|libreria )san paolo$|pensieri belli|giuffr[eè]|\bfunside\b|\bricordi\b|libropoli|media ?world|\bfnac\b|edizionisanpaolo|\bdisp\.it\b|fastbook/i;
// Sul titolo di un sito servono parole più precise: "ricordi" e "giunti" da soli non vogliono dire niente.
const CATENE_TITOLO = /mondadori (store|point|bookstore|retail)|libreria [^.|]{0,30}mondadori|la ?feltrinelli|giunti al punto|\bubik\b|libraccio|librerie\.?\s?coop/i;
// Che cosa dice che un posto è di una catena: il nome, il marchio, il dominio del sito o il titolo del sito. undefined = niente, quindi indipendente.
const catena = ({ n, w, marchi = [], titolo }) => CATENE.test(n) ? 'nome' : marchi.some(m => CATENE.test(pulisci(m))) ? 'marchio' : CATENE.test(dominio(w || '')) ? 'indirizzo del sito' : CATENE_TITOLO.test(titolo || '') ? 'titolo del sito' : undefined;
// Domini scaduti e ricomprati da siti di scommesse: il link va tolto e quello che c'è scritto non conta.
const DIROTTATO = /\bslots?\b|slot(gacor|\d)|pusatslot|\bcasin[oò]s?\b|\btogel\b|\bgacor\b|scommess|bookmaker|betting|game ol ?ine|anti blokir|\bviagra\b/i;
// Il titolo del sito a volte dice che non è un negozio di libri o di dischi.
const NON_LIBRI = /software|festival|mostra mercato|progetti editoriali|publishing house/i, SOLO_EDITORE = /\beditore\b|casa editrice|distribu(tore|zione)/i, VENDE_LIBRI = /librer|libraio|fumetter|bookshop|bookstore/i;
const NON_VINILE = /orologi|duplicazion|produzione cd/i, ALTRO_SUONO = /strumenti musicali|noleggio|backline|libri online|funko|hi-?\s?fi\b|servizi|bottega liutaia|\barchi\b|forumfree|abbigliamento/i, VENDE_DISCHI = /vinil|vinyl|disch|\bcds?\b|record ?s|\blp\b|fumetti/i;
const altroGenere = (k, titolo, nome) => k === 'libreria' ? NON_LIBRI.test(titolo) && !/fumetteria|libreria/i.test(nome) || SOLO_EDITORE.test(titolo) && !VENDE_LIBRI.test(titolo + ' ' + nome)
  : k === 'dischi' && (NON_VINILE.test(titolo) || ALTRO_SUONO.test(titolo) && !VENDE_DISCHI.test(titolo + ' ' + nome));
const NON_LIBRERIE = /biglietteria|^(edicol|cartoleria|cartolibreria$|colorific|giornali|bookshop$)|tabacch|copister|bookshop.*(museo|castello|palazzo|nuraxi)|museion/i;
const DISCHI = /disc[oh]|\bdisc\b|vinil|vinyl|record|\bcd\b|groove/i;
const NEGOZIO_DISCHI = /\bdischi\b|record ?(store|shop)|\brecords\b|vinyl|vinil(i|e|eria)\b|(casa|galleria|bottega) del (disco|vinile)/i;
const NON_DISCHI = /abrasiv|diamant|pavim|rivestim|pellicol|adesiv|parati|moquet|linoleum|stampa|duplicaz|discotec|\b(vino|vini|wine|bar|caff[eè]|cafe|bistr\w*|enoteca|ristorante|trattoria|pizz\w*|b&?n?b|apartment|resort|agriturismo|studio|studios|videotec\w*|video|tyres|gomme|lista|lucid\w*)\b/i;
const STRUMENTI = /pianofort|strument|chitarr|guitar|liuter|organ[oi]\b|sala? prov|studio reg|piano\b/i;

const pulisci = s => (s || '').replace(/\s+/g, ' ').trim();
const norm = s => pulisci(s).toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]/g, '');

function tipo(t) {
  const nome = pulisci(t.name);
  if (!nome || /^(private|no)$/.test(t.access || '')) return null;
  if (t.amenity === 'library') return /^archivio/i.test(nome) ? null : 'biblioteca';
  if (catena({ n: nome, w: t.website || t['contact:website'], marchi: [t.brand, t.operator] })) return null;
  if (t.shop === 'books') return NON_LIBRERIE.test(nome) ? null : 'libreria';
  if (t.shop !== 'vinyl' && t.shop !== 'music') return NEGOZIO_DISCHI.test(nome) && !NON_DISCHI.test(nome) && !/tyres|car|furniture|paint|deli/.test(t.shop) ? 'dischi?' : null;
  if (t.shop === 'vinyl' || /vinyl|recorded/.test(`${t.music} ${t['music:type']}`)) return 'dischi';
  if (STRUMENTI.test(nome)) return null;
  return DISCHI.test(nome) ? 'dischi' : 'dischi?'; // '?' = tenuto solo se il sito parla di vinili
}

const MUSICA = /^(vinyl_record_store|music_and_dvd_store)$/;
function tipoOverture(o) {
  const n = o.n;
  if (MUSICA.test(o.t || '') && /record ?(shop|store)|negozio di dischi|vinyl shop/i.test(n)) return 'dischi';
  if (/san ?paolo|paoline/i.test(dominio(o.w)) || /^librerie?,? (edizioni )?san paolo\b/i.test(n) || /moquette|paviment|\bbar\b|bistr|trattor|\bwine|vini\b|vineri|\blive\b|b&?n?b$|beauty|focacc/i.test(n)) return null;
  if (CATENE.test(n) || CATENE.test(dominio(o.w)) || NON_LIBRERIE.test(n) || /cartolibr|cartoler|edicol|giornal|tabacc|copy|copie|copist|stampa|tipograf|buffetti|giocatt|bookcrossing|casetta|little free|editor[ei]\b|edizioni|editrice|distribu|ingrosso|bibliotec|amazon|ufficio|videogioc|games?\b/i.test(n)) return null;
  if (MUSICA.test(o.t || '')) {
    if (STRUMENTI.test(n) || NON_DISCHI.test(n) || !/disc(o|hi)\b/i.test(n) && /fisarmonic|accordion|percuss|drum|liutai|\barp[ae]\b|tamburi|video|dvd|blockbuster|cinema|film|kobo|vodafone|\btim\b|elettronic/i.test(n)) return null;
    return NEGOZIO_DISCHI.test(n) || /disco\b|\bcd\b|(gira|mangia)dischi/i.test(n) ? 'dischi' : 'dischi?';
  }
  return /bookstore|used_books|comic/.test(o.t || '') && /libr|book|fumett|comic|lettur|pagin|lettor|scaffal|legg|romanz|\bstori[ae]|carta|inchiostr|parol/i.test(n) ? 'libreria'
    : /bookstore|used_books|comic/.test(o.t || '') ? 'libreria?'
    : NEGOZIO_DISCHI.test(n) && !NON_DISCHI.test(n) && !/restaurant|bar$|pub$|cafe|hotel|lodging|manufactur|construction|building|repair|paint|contractor|supplier|winery|liquor|barber|dance|label|venue/.test(o.t || '') ? 'dischi?' : null;
}

// ---------- è ancora aperta? ----------
const VUOTE = new Set('libreria librerie libri libro negozio cartolibreria la il lo le i gli l di de del della dei delle da d e ed a al alla in snc sas srl srls s n c r ditta fumetteria book books bookshop store shop dischi disco records record'.split(' '));
const parole = s => norm(s.replace(/['’.&-]/g, ' ')).split(/\s+/).filter(p => p && !VUOTE.has(p));
const metri = (a, b) => Math.hypot((a.y - b.y) * 111e3, (a.x - b.x) * 111e3 * Math.cos(a.y * Math.PI / 180));
const dominio = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
// 0..1: quante parole distintive hanno in comune. Nomi senza parole distintive ("Libreria") contano solo se vicinissimi.
function somiglia(a, b, m) {
  const A = new Set(parole(a)), Bp = new Set(parole(b));
  if (!A.size || !Bp.size) return m < 40 ? .6 : 0;
  return [...A].filter(p => Bp.has(p) || [...Bp].some(q => p.length > 4 && q.length > 4 && (p.startsWith(q) || q.startsWith(p)))).length / Math.min(A.size, Bp.size);
}
function griglia(v) {
  const g = new Map(), k = (y, x) => Math.floor(y * 100) + ',' + Math.floor(x * 100);
  for (const o of v) { const q = k(o.y, o.x); g.get(q)?.push(o) || g.set(q, [o]); }
  return l => [-1, 0, 1].flatMap(i => [-1, 0, 1].flatMap(j => g.get(k(l.y + i / 100, l.x + j / 100)) || []));
}
const corrisponde = (l, o) => { const m = metri(l, o); return m < 800 && (somiglia(l.n, o.n, m) >= (m < 250 ? .5 : 1) || (l.w && o.w && dominio(l.w) === dominio(o.w) && !/facebook|instagram/.test(dominio(l.w)))); };
// Un nome letto su una guida coincide solo se c'è tutto: "Casa della Musica" non è "Casa del Disco".
const GENERICHE = /^(casa|musica|music|galleria|centro|point|dj)$/, stretto = s => norm(s).replace(/ /g, '');
const nomeDi = (guida, n) => { const G = parole(guida).filter(p => !GENERICHE.test(p)), N = parole(n); return stretto(guida) === stretto(n) || G.join('').length > 2 && G.every(p => N.includes(p)); };
const ANNO = 365 * 864e5;
/** aperta | chiusa | dubbia, con la prova. visto = data dell'ultima modifica o controllo su OpenStreetMap. */
function stato(visto, trovati, adesso = Date.now()) {
  const eta = (adesso - Date.parse(visto)) / ANNO;
  const vive = trovati.filter(o => o.st !== 'permanently_closed'), cf = Math.max(0, ...vive.map(o => o.cf || 0));
  // «chiusa» ma con probabilità alta di esistere: le fonti di Overture si contraddicono, quindi non si sa.
  if (trovati.length && !vive.length) return eta < .5 || trovati.some(o => o.cf >= .75) ? 'dubbia' : 'chiusa';
  if (cf >= .75) return 'aperta';
  if (eta < 1.5 && (!vive.length || cf >= .5)) return 'aperta';
  return 'dubbia';
}

function urlSicuro(u, base) {
  try {
    const x = new URL(/^[a-z]+:/i.test(u) || base ? u : 'https://' + u, base);
    return /^https?:$/.test(x.protocol) ? x.href : undefined;
  } catch { return undefined; }
}
function social(rete, v) {
  if (!v) return undefined;
  if (!/[/.]/.test(v) || v.startsWith('@')) v = `https://www.${rete}.com/${v.replace('@', '')}`;
  const u = urlSicuro(v);
  return u && new URL(u).hostname.endsWith(`${rete}.com`) ? u.split('?')[0] : undefined;
}

const dentro = ([x, y], anello) => {
  let d = false;
  for (let i = 0, j = anello.length - 1; i < anello.length; j = i++) {
    const [a, b] = anello[i], [c, e] = anello[j];
    if ((b > y) !== (e > y) && x < ((c - a) * (y - b)) / (e - b) + a) d = !d;
  }
  return d;
};
function cercaComune(geo) {
  const ix = geo.features.map(f => {
    const poli = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
    const b = [Infinity, Infinity, -Infinity, -Infinity];
    for (const p of poli) for (const [x, y] of p[0]) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); }
    return { b, poli, c: f.properties };
  });
  return p => ix.find(({ b, poli }) => p[0] >= b[0] && p[0] <= b[2] && p[1] >= b[1] && p[1] <= b[3]
    && poli.some(q => dentro(p, q[0]) && !q.slice(1).some(buco => dentro(p, buco))))?.c;
}

// Nomi e indirizzi delle fonti a volte contengono un'email, spesso di una persona: non si pubblica.
const EMAIL = /\s*[\w.+-]+(@|%40)[\w-]+(\.[\w-]+)+/gi;
function senzaEmail(l) {
  for (const k of ['n', 'a', 'o']) if (l[k]) l[k] = pulisci(l[k].replace(EMAIL, '')) || undefined;
  for (const k of ['w', 'sh', 'eb']) if (l[k]?.replace(EMAIL, '') !== l[k]) delete l[k];
  return l;
}
const righe = v => '[\n' + v.map(x => JSON.stringify(x)).join(',\n') + '\n]\n'; // una riga per voce: diff leggibili
const UA = 'LiberoLibro/2.0 (+https://github.com/Milziade21/liberolibro)';
module.exports = { CATENE, catena, DIROTTATO, altroGenere, MUSICA, NON_LIBRERIE, pulisci, norm, tipo, tipoOverture, parole, metri, dominio, somiglia, griglia, corrisponde, stretto, nomeDi, ANNO, stato, urlSicuro, social, cercaComune, senzaEmail, righe, UA };
