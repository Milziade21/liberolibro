// Raccoglie i luoghi (OpenStreetMap) e legge i loro siti per link social ed eventi.
//   node collect.js          tutto: scarica OSM, legge i siti, scrive data/luoghi.json e data/eventi.json
//   node collect.js --osm    scarica solo OSM (serve prima di overture.py)
//   node collect.js --cache  riusa cache/osm.json invece di interrogare Overpass
// Nessuna dipendenza. I social vengono solo linkati: non si legge nulla da Instagram o Facebook.
const fs = require('fs');
const UA = 'LiberoLibro/2.0 (+https://github.com/Milziade21/liberolibro)';
const OVERPASS = 'https://overpass-api.de/api/interpreter';
const COMUNI = 'https://raw.githubusercontent.com/openpolis/geojson-italy/master/geojson/limits_IT_municipalities.geojson';
const QUERY = `[out:json][timeout:170];area["ISO3166-1"="IT"][admin_level=2]->.a;
(nwr["shop"="books"](area.a);nwr["amenity"="library"](area.a);nwr["shop"="music"](area.a);nwr["shop"="vinyl"](area.a););out center meta;`;

// Catene e franchising: confronto sul nome e sul tag brand.
const CATENE = /feltrinelli|mondadori|giunti|\bubik\b|libraccio|librerie?[ .]?coop\b|mel ?bookstore|\bathesia\b|\bpaoline\b|(?:^|libreria )san paolo$|pensieri belli|giuffr[eè]|\bfunside\b|\bricordi\b|libropoli|media ?world|\bfnac\b/i;
const NON_LIBRERIE = /^(edicol|cartoleria|cartolibreria$|colorific|giornali|bookshop$)|tabacch|copister|bookshop.*(museo|castello|palazzo|nuraxi)|museion/i;
const DISCHI = /disc[oh]|\bdisc\b|vinil|vinyl|record|\bcd\b|groove/i;
const STRUMENTI = /pianofort|strument|chitarr|guitar|liuter|organ[oi]\b|sala? prov|studio reg|piano\b/i;

const pulisci = s => (s || '').replace(/\s+/g, ' ').trim();
const norm = s => pulisci(s).toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]/g, '');

function tipo(t) {
  const nome = pulisci(t.name);
  if (!nome || /^(private|no)$/.test(t.access || '')) return null;
  if (t.amenity === 'library') return /^archivio/i.test(nome) ? null : 'biblioteca';
  if ([nome, t.brand, t.operator].some(s => CATENE.test(pulisci(s)))) return null;
  if (t.shop === 'books') return NON_LIBRERIE.test(nome) ? null : 'libreria';
  if (t.shop === 'vinyl' || /vinyl|recorded/.test(`${t.music} ${t['music:type']}`)) return 'dischi';
  if (STRUMENTI.test(nome)) return null;
  return DISCHI.test(nome) ? 'dischi' : 'dischi?'; // '?' = tenuto solo se il sito parla di vinili
}

// Genere di una libreria, dedotto dal nome: serve al filtro e dice con chiarezza che cosa si trova.
function tipoOverture(o) {
  const n = o.n;
  if (/san ?paolo|paoline/i.test(dominio(o.w)) || /^librerie?,? (edizioni )?san paolo\b/i.test(n) || /moquette|paviment|\bbar\b|bistr|trattor|\bwine|vini\b|vineri|\blive\b|b&?n?b$|beauty|focacc/i.test(n)) return null;
  if (CATENE.test(n) || CATENE.test(dominio(o.w)) || NON_LIBRERIE.test(n) || /cartolibr|cartoler|edicol|giornal|tabacc|copy|copie|copist|stampa|tipograf|buffetti|giocatt|bookcrossing|casetta|little free|editor[ei]\b|edizioni|editrice|distribu|ingrosso|bibliotec|amazon|ufficio|videogioc|games?\b/i.test(n)) return null;
  if (o.t === 'vinyl_record_store') return (DISCHI.test(n) || /music|moon/i.test(n)) && !STRUMENTI.test(n) ? 'dischi' : null;
  if (o.t === 'music_and_dvd_store') return /disch|disco\b|vinil|vinyl|record/i.test(n) && !/discotec|\bbar\b|studio/i.test(n) ? 'dischi' : null;
  return /bookstore|used_books|comic/.test(o.t || '') && /libr|book|fumett|comic|lettur|pagin|lettor|scaffal|legg|romanz|\bstori[ae]|carta|inchiostr|parol/i.test(n) ? 'libreria' : null;
}
function genere(nome, usato) {
  const n = norm(nome);
  if (/fumett|comics?\b|manga/.test(n)) return 'fumetti';
  if (/cattolic|diocesan|arcivescov|vescovil|salesian|elledici|\bancora\b|claudiana|francescan|domenican|carmelit|santuario|parrocchi|religios|libreria sacr|paolina|edizioni messaggero|\bcoletti\b|buona stampa|evangelic|cristian/.test(n)) return 'religiose';
  if (/scolastic|didattic|universitar|dello studente|\bcusl?\b|\bclu\w{0,2}\b|testi scol|giuridic|scientific|medic[ao]/.test(n)) return 'scuola';
  if (/ragazz|bambin|\bbimb|infanzia|piccoli lettori/.test(n)) return 'ragazzi';
  if (usato || /usat[io]|antiquari|remainder|vecchi libri|libri antichi/.test(n)) return 'usato';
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

// ---------- lettura dei siti ----------
const htmlDec = s => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const testo = s => pulisci(htmlDec(htmlDec(String(s ?? ''))).replace(/<[^>]*>/g, ' '));

async function scarica(url, ms = 9000) {
  const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'text/html,text/calendar,application/json;q=0.9,*/*;q=0.5' }, signal: AbortSignal.timeout(ms) });
  if (!r.ok) { r.body?.cancel(); throw new Error(r.status); }
  let s = ''; const dec = new TextDecoder();
  for await (const c of r.body) { s += dec.decode(c, { stream: true }); if (s.length > 2e6) break; }
  return { s, url: r.url };
}
const robots = new Map();
function permesso(url) { // rispetta robots.txt (gruppo * oppure liberolibro)
  const { origin, pathname, search } = new URL(url);
  if (!robots.has(origin)) robots.set(origin, scarica(origin + '/robots.txt', 5000).then(({ s }) => {
    const no = []; let vale = false, inAgenti = false;
    for (const riga of s.split(/\r?\n/)) {
      const m = riga.replace(/#.*/, '').match(/^\s*([\w-]+)\s*:\s*(.*?)\s*$/); if (!m) continue;
      const k = m[1].toLowerCase();
      if (k === 'user-agent') { const q = m[2] === '*' || /liberolibro/i.test(m[2]); vale = inAgenti ? vale || q : q; inAgenti = true; }
      else { inAgenti = false; if (/^(dis)?allow$/.test(k) && vale && m[2]) no.push([k === 'allow', m[2]]); }
    }
    return no;
  }, () => []));
  return robots.get(origin).then(regole => consentito(regole, pathname + search));
}
// RFC 9309: vince la regola più lunga, a parità vince Allow; * e $ sono caratteri speciali.
const consentito = (regole, p) => regole.filter(([, r]) => new RegExp('^' + r.replace(/[.+?^{}()|[\]\\]/g, '\\$&').replace(/\*+/g, '.*').replace(/\$(?!$)/g, '\\$')).test(p))
  .sort((a, b) => b[1].length - a[1].length || b[0] - a[0])[0]?.[0] ?? true;

function quando(v) { // -> ['AAAA-MM-GG', 'HH:MM'|undefined] in ora italiana
  const s = String(v ?? '');
  const m = s.match(/^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2}))?/); if (!m) return null;
  if (/Z$/.test(s) && m[2]) {
    const d = new Date(s); if (isNaN(d)) return null;
    const [g, o] = d.toLocaleString('sv-SE', { timeZone: 'Europe/Rome' }).split(' ');
    return [g, o.slice(0, 5)];
  }
  return [m[1], m[2] === '00:00' ? undefined : m[2]];
}
function eventiJsonLd(html, base) {
  const out = [];
  for (const [, j] of html.matchAll(/<script[^>]+ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    let d; try { d = JSON.parse(j.trim()); } catch { continue; }
    (function visita(n) {
      if (Array.isArray(n)) return n.forEach(visita);
      if (!n || typeof n !== 'object') return;
      if ([n['@type']].flat().some(t => /Event$/.test(t || '')) && n.name && n.startDate && !/Cancelled/.test(n.eventStatus || ''))
        out.push({ nome: testo(n.name), da: n.startDate, a: n.endDate, url: urlSicuro(typeof n.url === 'string' ? n.url : base, base) });
      Object.values(n).forEach(visita);
    })(d);
  }
  return out;
}
function eventiIcs(s, base) {
  const iso = v => v?.replace(/^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)(Z?))?.*/, (_, a, b, c, h, m, sec, z) => `${a}-${b}-${c}` + (h ? `T${h}:${m}:${sec}${z}` : ''));
  return s.replace(/\r?\n[ \t]/g, '').split('BEGIN:VEVENT').slice(1).map(e => {
    const g = k => e.match(new RegExp(`^${k}(?:;[^:\\r\\n]*)?:(.*)$`, 'm'))?.[1].trim();
    return /CANCELLED/.test(g('STATUS') || '') ? null
      : { nome: testo((g('SUMMARY') || '').replace(/\\([,;\\])/g, '$1').replace(/\\n/gi, ' ')), da: iso(g('DTSTART')), a: iso(g('DTEND')), url: urlSicuro(g('URL') || base, base) };
  }).filter(Boolean);
}
// Un link a un prodotto o a un reparto diventa la pagina principale del negozio: /shop/ se è quello, altrimenti il sito.
const vetrina = h => { if (!h) return; const u = new URL(h); return u.origin + (/^\/([a-z]{2}\/)?(shop|store|shop-online|negozio-online|e-?commerce)\/?$/i.test(u.pathname) ? u.pathname : '/'); };
// Dove comprare senza passare da Amazon: pagina ebook e negozio online sul sito della libreria; MLOL per gli ebook in prestito.
// Bookdealer non c'è di proposito: dal 2024 paga le librerie in ritardo (ilpost.it, 3 ottobre 2025).
function negozioOnline(href, host) {
  const primo = f => href.find(h => { try { return f(new URL(h)); } catch { return false; } });
  const mio = u => u.hostname.replace(/^www\./, '').endsWith(host.replace(/^www\./, ''));
  return {
    eb: primo(u => (mio(u) && /(^|[\/_-])e-?books?([\/_.-]|$)/i.test(u.pathname) && !/\.(pdf|jpe?g|png|css|js|epub)$/i.test(u.pathname)) || (/(^|\.)(medialibrary|mlol)\.it$/.test(u.hostname))),
    sh: vetrina(primo(u => mio(u) && (/^(shop|store)\./.test(u.hostname) || /^\/([a-z]{2}\/)?(shop|store|shop-online|negozio-online|e-?commerce|product-category|categoria-prodotto)(\/|$)/i.test(u.pathname)))),
  };
}
async function leggiSito(sito, attesa) {
  const r = { ev: [] };
  if (!await permesso(sito)) return { ...r, vietato: true };
  const { s: html, url } = await scarica(sito, attesa);
  const host = new URL(url).hostname;
  const href = [...html.matchAll(/href\s*=\s*["']([^"'#]+)["']/gi)].map(m => urlSicuro(htmlDec(m[1]), url)).filter(Boolean);
  const primo = re => href.find(h => re.test(h));
  r.ig = primo(/^https?:\/\/(www\.)?instagram\.com\/(?!p\/|reel|explore|accounts|share|stories|wix\b|squarespace|wordpress)[\w.]+\/?(\?.*)?$/i);
  r.fb = primo(/^https?:\/\/([\w-]+\.)?facebook\.com\/(?!sharer|share|dialog|plugins|tr\b|policy|events|wix\b|squarespace|wordpress|\d{4}\/)[\w.\-/]+\/?(\?.*)?$/i);
  r.dc = primo(/^https?:\/\/(www\.)?discogs\.com\/([a-z]{2}\/)?(seller|user)\/[^/?]+/i);
  for (const k of ['ig', 'fb', 'dc']) if (r[k]) r[k] = r[k].split('?')[0];
  r.finito = /domain (is )?for sale|dominio (è )?in vendita|parkingcrew|sedoparking|ha chiuso definitivamente|chiusura definitiva|cessat[ao] (l.)?attivit/i.test(html);
  // Segno di vita: nomina l'anno in corso, il prossimo o, nei primi sei mesi, quello appena finito.
  const anni = [new Date(Date.now() - ANNO / 2).getFullYear(), new Date().getFullYear(), new Date().getFullYear() + 1];
  r.recente = new RegExp(anni.join('|')).test(html) && /libr[oi]|librer|fumett|disch|vinil/i.test(html);
  Object.assign(r, negozioOnline(href, host));
  r.vinili = /vinil|vinyl|\bLP\b/i.test(html);
  r.ev.push(...eventiJsonLd(html, url));
  const interni = [...new Set(href)].filter(h => new URL(h).hostname === host && h.split('?')[0] !== url.split('?')[0] && !/\.(jpe?g|png|pdf|css|js|xml)(\?|$)|\/feed\/?$/i.test(h));
  const pagine = [...interni.filter(h => /\.ics\b|ical=1/i.test(h)).slice(0, 1),
    ...interni.filter(h => /\/(eventi?|events?|agenda|calendario|appuntamenti|incontri)\/?$/i.test(h.split('?')[0])).slice(0, 2)];
  if (/tribe-events|the-events-calendar/i.test(html)) pagine.push(new URL('/?post_type=tribe_events&ical=1&eventDisplay=list', url).href);
  for (const p of new Set(pagine)) try {
    if (!await permesso(p)) continue;
    const { s, url: u } = await scarica(p);
    r.ev.push(...(s.includes('BEGIN:VCALENDAR') ? eventiIcs(s, url) : eventiJsonLd(s, u)));
  } catch { /* una pagina che non risponde non ferma le altre */ }
  return r;
}

// Nomi e indirizzi delle fonti a volte contengono un'email, spesso di una persona: non si pubblica.
const EMAIL = /\s*[\w.+-]+(@|%40)[\w-]+(\.[\w-]+)+/gi;
function senzaEmail(l) {
  for (const k of ['n', 'a', 'o']) if (l[k]) l[k] = pulisci(l[k].replace(EMAIL, '')) || undefined;
  for (const k of ['w', 'sh', 'eb']) if (l[k]?.replace(EMAIL, '') !== l[k]) delete l[k];
  return l;
}

async function main() {
  fs.mkdirSync('cache', { recursive: true });
  if (!process.argv.includes('--cache')) {
    const r = await fetch(OVERPASS, { method: 'POST', headers: { 'User-Agent': UA }, body: new URLSearchParams({ data: QUERY }) });
    if (!r.ok) throw new Error('Overpass ' + r.status);
    const t = await r.text();
    if (JSON.parse(t).elements.length < 5000) throw new Error('Overpass ha risposto con troppi pochi dati: non sovrascrivo');
    fs.writeFileSync('cache/osm.json', t);
  }
  if (process.argv.includes('--osm')) return;
  if (!fs.existsSync('cache/comuni.geojson')) fs.writeFileSync('cache/comuni.geojson', await (await fetch(COMUNI)).text());
  const comuneDi = cercaComune(JSON.parse(fs.readFileSync('cache/comuni.geojson')));
  const mano = JSON.parse(fs.readFileSync('data/a-mano.json'));

  let luoghi = [];
  const overture = JSON.parse(fs.readFileSync('data/overture.json')), vicini = griglia(overture);
  const visto = {};
  for (const el of JSON.parse(fs.readFileSync('cache/osm.json')).elements) {
    const t = el.tags || {}, k = tipo(t), y = el.lat ?? el.center?.lat, x = el.lon ?? el.center?.lon;
    const id = el.type[0] + el.id;
    if (!k || y == null || mano.rimossi.includes(id)) continue;
    const c = comuneDi([x, y]); if (!c) continue;
    visto[id] = t.check_date || t['check_date:opening_hours'] || t['survey:date'] || el.timestamp;
    if (!(Date.parse(visto[id]) > Date.parse(el.timestamp))) visto[id] = el.timestamp;
    luoghi.push({ id, k, n: pulisci(t.name), c: c.name.split('/')[0], p: c.prov_acr, r: c.reg_name.split('/')[0],
      a: pulisci([t['addr:street'], t['addr:housenumber']].filter(Boolean).join(' ')) || undefined, y: +y.toFixed(5), x: +x.toFixed(5),
      w: urlSicuro(t.website || t['contact:website'] || t.url || 'x:'), ig: social('instagram', t['contact:instagram'] || t.instagram),
      fb: social('facebook', t['contact:facebook'] || t.facebook), dc: social('discogs', t['contact:discogs']),
      o: t.opening_hours, u: /^(only|yes)$/.test(t.second_hand || '') || /usat[io]|remainder/i.test(t.name) || undefined });
  }
  // Doppioni: stesso tipo e nome entro ~150 m. Tiene la scheda con più informazioni.
  luoghi.sort((a, b) => Object.values(b).filter(Boolean).length - Object.values(a).filter(Boolean).length);
  const visti = new Map();
  luoghi = luoghi.filter(l => {
    const k = `${l.k}|${norm(l.n)}|${l.c}`, v = visti.get(k) || [];
    if (v.some(o => Math.abs(o.y - l.y) < .0015 && Math.abs(o.x - l.x) < .002)) return false;
    visti.set(k, [...v, l]); return true;
  });
  // Librerie e dischi: confronto con Overture per sapere se sono aperti e per aggiungere quelli che mancano.
  const usati = new Set(), daVerificare = [];
  luoghi = luoghi.filter(l => {
    if (l.k === 'biblioteca') return true;
    const t = vicini(l).filter(o => corrisponde(l, o));
    t.forEach(o => usati.add(o.id));
    const s = mano.confermati.includes(l.id) ? 'aperta' : stato(visto[l.id], t);
    if (s !== 'aperta' && l.k === 'dischi?') return false;
    if (s !== 'aperta') { l.attesa = { id: l.id, k: l.k, n: l.n, c: l.c, p: l.p, stato: s, osm: visto[l.id].slice(0, 10), overture: t[0]?.cf ?? null, w: l.w }; return s === 'dubbia' && !!l.w || (daVerificare.push(l.attesa), false); }
    const m = t.filter(o => o.st !== 'permanently_closed').sort((a, b) => (b.cf || 0) - (a.cf || 0))[0];
    if (m) { l.w ||= urlSicuro(m.w || 'x:'); l.fb ||= social('facebook', m.fb); l.ig ||= social('instagram', m.ig); l.a ||= m.a && pulisci(m.a.replace(',', '')); }
    return true;
  });
  const nuovi = [], qui = griglia(luoghi.filter(l => l.k !== 'biblioteca'));
  for (const o of overture) {
    if (usati.has(o.id) || o.st === 'permanently_closed' || (o.cf || 0) < .9 || !(o.w || o.fb || o.ig)) continue;
    const id = 'o' + o.id.slice(0, 13).replace('-', ''), k = tipoOverture(o);
    if (!k || mano.rimossi.includes(id) || qui(o).some(l => metri(l, o) < 60 || corrisponde(l, o)) || nuovi.some(l => corrisponde(l, o))) continue;
    const c = comuneDi([o.x, o.y]); if (!c) continue;
    nuovi.push({ id, k, n: pulisci(o.n), c: c.name.split('/')[0], p: c.prov_acr, r: c.reg_name.split('/')[0], a: o.a && pulisci(o.a.replace(',', '')), y: o.y, x: o.x,
      w: urlSicuro(o.w || 'x:'), ig: social('instagram', o.ig), fb: social('facebook', o.fb) });
  }
  // Un nome presente in quattro o più comuni è quasi sempre una catena che non conoscevo.
  const comuniPer = {}; for (const l of nuovi) (comuniPer[norm(l.n)] ||= new Set()).add(l.c);
  luoghi.push(...nuovi.filter(l => comuniPer[norm(l.n)].size < 4));
  console.log('aggiunti da Overture', nuovi.length, 'da verificare', daVerificare.length, 'possibili catene', Object.entries(comuniPer).filter(e => e[1].size > 3).map(e => e[0]));
  for (const l of luoghi) { if (l.k === 'libreria') l.g = genere(l.n, l.u); Object.assign(l, mano.correzioni[l.id]); }
  luoghi.push(...mano.aggiunti);
  for (const l of luoghi) senzaEmail(l);

  for (const l of luoghi) if (/\.business\.site$|^bit\.ly$/.test(dominio(l.w))) delete l.w; // i siti gratuiti di Google sono spenti dal 2024
  // Un sito usato da più luoghi (comune, rete bibliotecaria) non dice di chi è un evento o un profilo: lo si salta.
  const perHost = {};
  const host = l => new URL(l.w).hostname.replace(/^www\./, '');
  for (const l of luoghi) if (l.w) perHost[host(l)] = (perHost[host(l)] || 0) + 1;
  const siti = luoghi.filter(l => l.w && perHost[host(l)] === 1 && !/^comune\.|facebook|instagram|google|wikipedia|\.gov\.it|beniculturali|iccu\.sbn/.test(host(l)));
  const oggi = quando(new Date().toISOString())[0], limite = quando(new Date(Date.now() + 180 * 864e5).toISOString())[0];
  const eventi = []; const esito = { letti: 0, vietati: 0, falliti: 0 };
  // Due giri: il secondo, più lento, riprova solo chi non ha risposto.
  const dubita = (l, perche) => { if (!mano.confermati.includes(l.id)) l.attesa = { id: l.id, k: l.k, n: l.n, c: l.c, p: l.p, stato: 'dubbia', perche, w: l.w }; };
  let coda = siti, falliti = []; const motivi = {};
  for (const [insieme, attesa] of [[30, 9000], [12, 15000]]) {
  let i = 0; falliti = []; if (process.argv.includes('--senza-siti')) break;
  await Promise.all(Array.from({ length: insieme }, async () => {
    while (i < coda.length) {
      const l = coda[i++];
      try {
        const r = await leggiSito(l.w, attesa);
        if (r.vietato) { esito.vietati++; continue; }
        esito.letti++;
        if (r.finito && l.k !== 'biblioteca') { dubita(l, 'sito dismesso'); continue; }
        if (l.k === 'biblioteca') delete r.sh;
        if (r.recente) { delete l.attesa; l.v = 1; } // il sito parla di libri e nomina l'anno in corso: è un segno di vita
        for (const k of ['ig', 'fb', 'dc', 'eb', 'sh']) l[k] ||= r[k];
        if (l.k === 'dischi?' && (r.dc || r.vinili)) l.k = 'dischi';
        // di un appuntamento ricorrente si tiene solo la prossima data
        r.ev.sort((a, b) => String(a.da).localeCompare(String(b.da)));
        const gia = new Set(); let n = 0;
        for (const e of mano.senzaEventi.includes(l.id) ? [] : r.ev) {
          const da = quando(e.da), a = quando(e.a) || da;
          if (!da || !e.nome || a[0] < oggi || da[0] > limite || gia.has(norm(e.nome)) || /chius[aeiou]|chiusura|\bpilates|\byoga|ginnastica/i.test(e.nome) || n >= 15) continue;
          gia.add(norm(e.nome)); n++;
          eventi.push({ l: l.id, n: e.nome.slice(0, 160), d: da[0], h: da[1], f: a[0] !== da[0] ? a[0] : undefined, w: e.url || l.w });
        }
      } catch (e) {
        // Trovata solo su Overture e con il dominio sparito: troppo poco per dire che è aperta.
        if (insieme === 12 && l.id[0] === 'o' && /ENOTFOUND|ECONNREFUSED/.test(e.cause?.code)) dubita(l, 'dominio sparito');
        falliti.push(l); if (insieme === 12) { const m = e.cause?.code || e.name + ' ' + e.message; motivi[m] = (motivi[m] || 0) + 1; } }
    }
  }));
  coda = falliti;
  }
  esito.falliti = falliti.length;
  daVerificare.push(...luoghi.filter(l => l.attesa).map(l => l.attesa));
  luoghi = luoghi.filter(l => l.k !== 'dischi?' && !l.attesa).sort((a, b) => a.r.localeCompare(b.r) || a.c.localeCompare(b.c) || a.n.localeCompare(b.n));
  const tenuti = new Set(luoghi.map(l => l.id));
  const evOk = eventi.filter(e => tenuti.has(e.l)).sort((a, b) => a.d.localeCompare(b.d) || (a.h || '').localeCompare(b.h || ''));
  daVerificare.sort((a, b) => a.p.localeCompare(b.p) || a.c.localeCompare(b.c));
  const righe = v => '[\n' + v.map(x => JSON.stringify(x)).join(',\n') + '\n]\n'; // una riga per voce: diff leggibili
  fs.writeFileSync('data/luoghi.json', righe(luoghi));
  fs.writeFileSync('data/da-verificare.json', righe(daVerificare));
  fs.writeFileSync('data/eventi.json', righe(evOk));
  fs.writeFileSync('data/aggiornato.json', JSON.stringify({ data: oggi, siti: siti.length, ...esito }) + '\n');
  console.log(luoghi.length, 'luoghi', Object.fromEntries(['libreria', 'biblioteca', 'dischi'].map(k => [k, luoghi.filter(l => l.k === k).length])), evOk.length, 'eventi', esito, motivi);
}
module.exports = { senzaEmail, vetrina, negozioOnline, stato, genere, corrisponde, tipoOverture, consentito, tipo, quando, eventiJsonLd, eventiIcs, social };
if (require.main === module) main().then(() => process.exit(0), e => { console.error(e); process.exit(1); });
