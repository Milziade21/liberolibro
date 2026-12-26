// Passo 3. Legge il sito di ogni candidato, rispettando robots.txt, e annota solo quello che c'è scritto -> cache/siti.json. Non decide nulla.
// I social vengono solo linkati: non si legge nulla da Instagram o Facebook.
const fs = require('fs');
const { UA, ANNO, CATENE, pulisci, urlSicuro } = require('./regole.js');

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
  r.vinili = /vinil[ei]|vinyl|\bLP\b/i.test(html);
  const testa = [html.match(/<title[^>]*>([^<]*)/i)?.[1], html.match(/<meta[^>]+name=["']description["'][^>]*>/i)?.[0]].join(' ');
  r.testa = testo(testa.replace(/<meta|name=|content=|description|["'>]/gi, ' ')).slice(0, 400);
  r.testo = testo(html.replace(/<(script|style|noscript|svg)[\s\S]*?<\/\1>/gi, ' ')).slice(0, 8000);
  r.titolo = /librer|fumett|bookshop|libri (usati|antichi|per bambini)|libraio/i.test(testa) && !/editor[ei]\b|edizioni|casa editrice|cartoler/i.test(testa) && !CATENE.test(testa);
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

// Il timeout di fetch ogni tanto non scatta e tutto il giro resta fermo: qui c'è un limite vero, per sito.
const entro = (ms, p) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error('oltre il tempo massimo')), ms); })]).finally(() => clearTimeout(t)); };
async function siti(candidati, riusa) {
  let prima = {}; if (riusa) try { prima = JSON.parse(fs.readFileSync('cache/siti.json')); } catch { /* prima lettura */ }
  const letti = {};
  let coda = candidati.filter(l => l.leggi).map(l => l.w);
  // Due giri: il secondo, più lento, riprova solo chi non ha risposto.
  for (const [insieme, attesa] of [[40, 9000], [30, 15000]]) {
    let i = 0; const falliti = [];
    await Promise.all(Array.from({ length: insieme }, async () => {
      while (i < coda.length) {
        const w = coda[i++], p = prima[w];
        try { letti[w] = p && !p.errore && Date.now() - p.quando < 5 * 864e5 ? p : { ...await entro(attesa * 3, leggiSito(w, attesa)), quando: Date.now() }; }
        catch (e) { letti[w] = { errore: e.cause?.code || e.name + ' ' + e.message, quando: Date.now() }; falliti.push(w); }
      }
    }));
    coda = falliti;
    fs.writeFileSync('cache/siti.json', JSON.stringify(letti)); // anche a metà: se il giro si ferma, --riusa riparte da qui
  }
}
module.exports = { siti, vetrina, negozioOnline, consentito, quando, eventiJsonLd, eventiIcs };
