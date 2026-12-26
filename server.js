// Server di LiberoLibro: pagine, dati, esportazioni, moduli. Solo moduli nativi di Node.
// Variabili: PORT, STORE_DIR (volume persistente), ADMIN_PASSWORD (attiva /posta), SITO (indirizzo pubblico).
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const { pagina, postaHtml, ROTTE } = require('./pagine.js');
const { esporta } = require('./esporta.js');
const { delGiorno, oggi } = require('./giorno.js');

const PORT = process.env.PORT || 8642;
const STORE = process.env.STORE_DIR || path.join(__dirname, 'store');
const PUB = path.join(__dirname, 'public');
fs.mkdirSync(STORE, { recursive: true });

const leggi = f => JSON.parse(fs.readFileSync(path.join(__dirname, 'data', f)));
const tutti = leggi('luoghi.json');
const dati = { luoghi: tutti, eventi: leggi('eventi.json'), aggiornato: leggi('aggiornato.json'), conti: leggi('conti.json'), daVerificare: leggi('da-verificare.json'), programma: leggi('giorni.json') };
const zippati = new Map();

// ---------- controlli a mano (da /posta): { id: { d: 'AAAA-MM-GG', e: 'aperta'|'chiusa' } }. Un luogo chiuso sparisce subito. ----------
const FV = path.join(STORE, 'verifiche.json');
dati.verifiche = {}; try { dati.verifiche = JSON.parse(fs.readFileSync(FV)); } catch { /* primo avvio */ }
let luoghiJson, scelto = {};
// Negozi di dischi trovati ma senza conferma: entrano sulla mappa quando da /posta qualcuno dice che sono aperti.
const forse = dati.daVerificare.filter(l => l.k === 'dischi' && l.y && !tutti.some(t => t.id === l.id));
function applica() {
  dati.luoghi = [...tutti, ...forse.filter(l => dati.verifiche[l.id]?.e === 'aperta')].filter(l => dati.verifiche[l.id]?.e !== 'chiusa');
  dati.perId = new Map(dati.luoghi.map(l => [l.id, l]));
  luoghiJson = JSON.stringify(dati.luoghi); zippati.delete('luoghi'); scelto = {};
}
applica();
const giorno = () => { const g = oggi(); if (scelto.g !== g) scelto = { g, l: delGiorno(dati.luoghi, g, dati.programma) }; return scelto.l; };
const scrivi = (f, s) => { fs.writeFileSync(f + '.tmp', s); fs.renameSync(f + '.tmp', f); };

// ---------- contatori anonimi: solo totali per mese, nessun identificativo ----------
const FC = path.join(STORE, 'conta.json');
let conta = {}; try { conta = JSON.parse(fs.readFileSync(FC)); } catch { /* primo avvio */ }
let sporco = false;
const piu = k => { const m = new Date().toISOString().slice(0, 7); (conta[m] ||= {})[k] = (conta[m][k] || 0) + 1; sporco = true; };
const salva = () => { if (!sporco) return; scrivi(FC, JSON.stringify(conta)); sporco = false; };
setInterval(salva, 10e3).unref();
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { salva(); process.exit(0); });

// ---------- visite: un cookie con dentro solo la data dell'ultima visita, uguale per tutti quelli venuti quel giorno. Niente identificativi. ----------
// ponytail: la chiamata si può falsificare e chi cancella i cookie conta due volte. Per capire se il sito è usato basta.
function visita(req, res) {
  if (req.headers['sec-gpc'] === '1' || req.headers.dnt === '1' || /bot|crawl|spider|preview|curl|headless/i.test(req.headers['user-agent'] || 'bot')) return rispondi(req, res, 204);
  const g = oggi(), prima = (req.headers.cookie || '').match(/(?:^|; )visita=(\d{4}-\d\d-\d\d)(?:;|$)/)?.[1];
  if (prima === g) return rispondi(req, res, 204);
  piu(prima ? 'ritorni' : 'persone'); // persone = prime visite; la somma dei due sono le visite, al massimo una al giorno per browser
  rispondi(req, res, 204, undefined, undefined, { 'Set-Cookie': `visita=${g}; Path=/; Max-Age=15552000; SameSite=Lax; HttpOnly${/https/.test(req.headers['x-forwarded-proto']) ? '; Secure' : ''}` });
}

// ---------- messaggi: una riga JSON ciascuno, cancellati dopo 12 mesi ----------
const FM = path.join(STORE, 'messaggi.jsonl');
const messaggi = () => { try { return fs.readFileSync(FM, 'utf8').split('\n').filter(Boolean).map(r => JSON.parse(r)); } catch { return []; } };
const salvaMessaggi = v => scrivi(FM, v.map(m => JSON.stringify(m) + '\n').join(''));
function scadenza() {
  const v = messaggi(), ok = v.filter(m => Date.now() - Date.parse(m.t) < 365 * 864e5);
  if (ok.length < v.length) salvaMessaggi(ok);
}
scadenza(); setInterval(scadenza, 864e5).unref();

// ponytail: limite in memoria, si azzera a ogni riavvio e vale per un solo processo. Con più istanze serve un archivio comune.
let colpi = new Map(), totale = 0;
setInterval(() => { colpi = new Map(); totale = 0; }, 36e5).unref();
const troppi = ip => { const n = (colpi.get(ip) || 0) + 1; colpi.set(ip, n); return n > 10 || ++totale > 300; };

const CAMPI = { chiuso: ['id', 'nome'], voto: ['voto', 'testo', 'pagina'], luogo: ['motivo', 'nome', 'tipo', 'citta', 'sito', 'feed', 'email', 'testo'] };
function ricevi(req, res) {
  let s = '';
  req.setEncoding('utf8');
  req.on('data', c => { s += c; if (s.length > 8000) { rispondi(req, res, 413, 'text/plain', 'troppo lungo'); req.destroy(); } });
  req.on('end', () => { try { elabora(); } catch (e) { console.error(e); if (!res.headersSent) rispondi(req, res, 500, 'text/plain', '500'); } });
  function elabora() {
    if (res.writableEnded) return;
    let d; try { d = JSON.parse(s); } catch { return rispondi(req, res, 400, 'text/plain', 'dati non validi'); }
    const campi = Object.hasOwn(CAMPI, d?.cosa) && CAMPI[d.cosa];
    if (!campi || (d.cosa === 'luogo' && !(d.nome && d.citta) && !d.testo) || (d.cosa === 'voto' && !/^(su|giu)$/.test(d.voto)) || (d.cosa === 'chiuso' && !dati.perId.has(d.id)))
      return rispondi(req, res, 400, 'text/plain', 'dati non validi');
    if (d.azienda) return rispondi(req, res, 204); // campo trappola: lo compilano solo i bot
    if (troppi(req.headers['x-real-ip'] || req.socket.remoteAddress)) return rispondi(req, res, 429, 'text/plain', 'troppe richieste');
    const m = { t: new Date().toISOString(), cosa: d.cosa };
    for (const k of campi) if (d[k]) m[k] = String(d[k]).slice(0, k === 'testo' ? 2000 : 300);
    if (d.cosa === 'voto') piu(d.voto);
    if (d.cosa !== 'voto' || m.testo) fs.appendFileSync(FM, JSON.stringify(m) + '\n');
    rispondi(req, res, 204);
  }
}

function posta(req, res) { // casella privata: HTTP Basic, esiste solo se la password è impostata
  const attesa = process.env.ADMIN_PASSWORD;
  if (!attesa) return rispondi(req, res, 404, 'text/plain', '404');
  const data = Buffer.from((req.headers.authorization || '').replace(/^Basic /, ''), 'base64').toString().split(':').slice(1).join(':');
  const h = s => crypto.createHash('sha256').update(s).digest();
  if (!crypto.timingSafeEqual(h(data), h(attesa))) {
    if (data && troppi(req.headers['x-real-ip'] || req.socket.remoteAddress)) return rispondi(req, res, 429, 'text/plain', 'troppi tentativi');
    res.setHeader('WWW-Authenticate', 'Basic realm="posta"'); return rispondi(req, res, 401, 'text/plain', '401');
  }
  if (req.method !== 'POST') return rispondi(req, res, 200, 'text/html; charset=utf-8', postaHtml(messaggi().reverse(), Array.from({ length: 7 }, (_, i) => [oggi(i), delGiorno(dati.luoghi, oggi(i), dati.programma)]), dati, [...tutti, ...forse], forse.filter(l => !dati.verifiche[l.id])), { 'Cache-Control': 'no-store' });
  // Il browser rimanda la password da solo: si accettano solo invii partiti da questa stessa pagina.
  let da; try { da = new URL(req.headers.origin).host; } catch { /* assente o 'null' */ }
  if (da !== req.headers.host) return rispondi(req, res, 403, 'text/plain', '403');
  let s = ''; req.setEncoding('utf8');
  req.on('data', c => { s += c; if (s.length > 2000) req.destroy(); });
  req.on('end', () => { try {
    const d = new URLSearchParams(s), id = d.get('id'), e = d.get('esito');
    if (d.get('via')) salvaMessaggi(messaggi().filter(m => m.t !== d.get('via')));
    else if ([...tutti, ...forse].some(l => l.id === id) && ['aperta', 'chiusa', 'annulla'].includes(e)) {
      if (e === 'annulla') delete dati.verifiche[id]; else dati.verifiche[id] = { d: oggi(), e };
      scrivi(FV, JSON.stringify(dati.verifiche)); applica();
    } else return rispondi(req, res, 400, 'text/plain', '400');
    rispondi(req, res, 303, 'text/plain', '', { Location: '/posta' });
  } catch (x) { console.error(x); if (!res.headersSent) rispondi(req, res, 500, 'text/plain', '500'); } });
}

const TIPI = { '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.geojson': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };
const CSP = "default-src 'self'; connect-src 'self' https://tiles.openfreemap.org; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'";
function rispondi(req, res, stato, tipo, corpo, extra = {}, chiave) {
  const h = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'Content-Security-Policy': CSP, 'Cache-Control': 'no-cache', ...extra };
  if (tipo) h['Content-Type'] = tipo;
  if (corpo && corpo.length > 1400 && /text|json|xml|kml/.test(tipo) && /gzip/.test(req.headers['accept-encoding'] || '')) {
    const z = (chiave && zippati.get(chiave)) || zlib.gzipSync(corpo);
    if (chiave) zippati.set(chiave, z);
    corpo = z; h['Content-Encoding'] = 'gzip'; h.Vary = 'Accept-Encoding';
  }
  res.writeHead(stato, h); res.end(req.method === 'HEAD' ? undefined : corpo);
}

function gestisci(req, res) {
  let u; try { u = new URL(req.url, 'http://x'); u.p = decodeURIComponent(u.pathname); } catch { return rispondi(req, res, 400, 'text/plain', '400'); }
  if (u.p.includes('\0')) return rispondi(req, res, 400, 'text/plain', '400');
  if (req.method === 'POST' && u.p === '/api/messaggio') return ricevi(req, res);
  if (req.method === 'POST' && u.p === '/api/visita') return visita(req, res);
  if (u.p === '/posta') return posta(req, res);
  if (req.method !== 'GET' && req.method !== 'HEAD') return rispondi(req, res, 405, 'text/plain', '405');
  if (u.p === '/salute') return rispondi(req, res, 200, 'text/plain', 'ok');
  if (u.p === '/luoghi.json') return rispondi(req, res, 200, 'application/json', luoghiJson, { 'Cache-Control': 'public, max-age=3600' }, 'luoghi');
  if (u.p === '/esporta') {
    const f = esporta(dati.luoghi, u.searchParams);
    if (!f) return rispondi(req, res, 400, 'text/plain', '400');
    if (req.method === 'GET') piu('scaricamenti');
    return rispondi(req, res, 200, f.tipo, f.corpo, { 'Content-Disposition': `attachment; filename="${f.nome}"` });
  }
  const p = u.p.length > 1 ? u.p.replace(/\/$/, '') : u.p;
  if (ROTTE[p]) {
    dati.giorno = giorno();
    return rispondi(req, res, 200, 'text/html; charset=utf-8', pagina(p, dati, conta, u.searchParams));
  }
  const file = path.join(PUB, path.normalize(u.p));
  if (!file.startsWith(PUB + path.sep)) return rispondi(req, res, 404, 'text/plain', '404');
  fs.readFile(file, (err, b) => {
    if (err) return rispondi(req, res, 404, 'text/plain; charset=utf-8', '404: questa pagina non esiste / page not found');
    const lungo = /^\/(vendor|fonts|terrain)\//.test(u.p);
    rispondi(req, res, 200, TIPI[path.extname(file)] || 'application/octet-stream', b, { 'Cache-Control': lungo ? 'public, max-age=2592000' : 'no-cache' }, lungo ? u.p : undefined);
  });
}
http.createServer((req, res) => { // un errore su una richiesta non deve spegnere il sito
  try { gestisci(req, res); } catch (e) { console.error(e); if (!res.headersSent) rispondi(req, res, 500, 'text/plain', '500'); }
}).listen(PORT, () => console.log(`LiberoLibro su http://localhost:${PORT} (${dati.luoghi.length} luoghi)`));
