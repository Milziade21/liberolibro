// Passo 4. Per ogni candidato tre domande, nell'ordine: è aperto? è indipendente? di che tipo è? -> data/luoghi.json e gli altri file pubblici.
// Non usa la rete: si può rifare in pochi secondi con `node collect.js --decidi` ogni volta che cambia una regola.
const fs = require('fs'), classifica = require('../classifica.js');
const { norm, dominio, parole, catena, DIROTTATO, altroGenere, righe } = require('./regole.js'), { quando } = require('./3-siti.js'), { cercaRegistro } = require('./1-fonti.js');
const leggi = f => JSON.parse(fs.readFileSync(f));

function decidi() {
  let luoghi = leggi('cache/candidati.json');
  const siti = leggi('cache/siti.json'), mano = leggi('data/a-mano.json'), daVerificare = leggi('cache/in-attesa.json');
  const prove = new Map(luoghi.map(l => [l.id, { tag: l.tag, cat: l.cat, sito: l.leggi && siti[l.w] || {} }]));
  const oggi = quando(new Date().toISOString())[0], limite = quando(new Date(Date.now() + 180 * 864e5).toISOString())[0];
  const eventi = [], motivi = {}, esito = { siti: 0, letti: 0, vietati: 0, falliti: 0 };

  // ---------- è aperto? ----------
  const dubita = (l, perche) => { if (!mano.confermati.includes(l.id)) l.attesa = { id: l.id, k: l.k, n: l.n, c: l.c, p: l.p, stato: 'dubbia', perche, w: l.w }; };
  // Se manca la rete spariscono tutti i domini insieme: in quel caso non si tocca nessun link.
  const letture = Object.values(siti), reteOk = letture.filter(r => r.errore === 'ENOTFOUND').length < letture.length * .3;
  for (const l of luoghi) {
    const r = prove.get(l.id).sito; if (l.leggi) esito.siti++; delete l.leggi; delete l.tag; delete l.cat;
    if (DIROTTATO.test(r.testa || '')) { console.log('sito finito a un gioco d’azzardo, tolgo il link:', l.n, l.c, l.w); delete l.w; prove.get(l.id).sito = {}; continue; }
    if (r.errore) {
      esito.falliti++; motivi[r.errore] = (motivi[r.errore] || 0) + 1;
      // Trovata solo su Overture e con il dominio sparito: troppo poco per dire che è aperta.
      if (l.id[0] === 'o' && /ENOTFOUND|ECONNREFUSED/.test(r.errore)) dubita(l, 'dominio sparito');
      if (r.errore === 'ENOTFOUND' && reteOk) delete l.w; // un link morto non serve a nessuno
      continue;
    }
    if (r.vietato) { esito.vietati++; continue; }
    if (!r.quando) continue;
    esito.letti++;
    if (r.finito && l.k !== 'biblioteca') { dubita(l, 'sito dismesso'); continue; }
    if (r.recente) { delete l.attesa; l.v = 1; } // il sito parla di libri e nomina l'anno in corso: è un segno di vita
    for (const k of ['ig', 'fb', 'dc', 'eb', 'sh']) if (k !== 'sh' || l.k !== 'biblioteca') l[k] ||= r[k];
    // Un nome che non dice nulla passa se è il sito a presentarsi come libreria o negozio di dischi.
    const suo = l.k[0] === 'd' ? r.dc || r.vinili : l.k === 'libreria' ? r.recente : r.titolo;
    if (suo && l.k !== 'libreria?' || suo && r.recente) l.k = l.k.replace('?', '');
    if (l.forse && suo && !l.k.endsWith('?') && (r.recente || l.forse >= .75)) delete l.forse;
    // di un appuntamento ricorrente si tiene solo la prossima data
    r.ev.sort((a, b) => String(a.da).localeCompare(String(b.da)));
    const gia = new Set(); let n = 0;
    for (const e of mano.senzaEventi.includes(l.id) ? [] : r.ev) {
      const da = quando(e.da), a = quando(e.a) || da;
      if (!da || !e.nome || a[0] < oggi || da[0] > limite || gia.has(norm(e.nome)) || /chius[aeiou]|chiusura|\bpilates|\byoga|ginnastica/i.test(e.nome) || n >= 15) continue;
      gia.add(norm(e.nome)); n++;
      eventi.push({ l: l.id, n: e.nome.slice(0, 160), d: da[0], h: da[1], f: a[0] !== da[0] ? a[0] : undefined, w: e.url || l.w });
    }
  }
  daVerificare.push(...luoghi.filter(l => l.attesa && !l.k.endsWith('?')).map(l => l.attesa));
  // I negozi di dischi senza conferma vanno interi in lista: da /posta basta un «è aperta» per metterli sulla mappa. Gli altri restano scritti fra gli scarti.
  const scarti = leggi('cache/scarti.json'), scarta = (l, perche, prova) => scarti.push({ id: l.id, n: l.n, c: l.c, p: l.p, perche, prova });
  for (const { forse, attesa, ...l } of luoghi) if (attesa ? l.k.endsWith('?') : forse || l.k.endsWith('?')) {
    const { cat, sito } = prove.get(l.id), dischi = l.k === 'dischi' || l.k === 'dischi?' && (cat === 'vinyl_record_store' || /disc[oh]|vinil|record/i.test(l.n));
    if (dischi && !altroGenere('dischi', sito.testa || '', l.n)) daVerificare.push({ ...l, k: 'dischi', stato: 'dubbia', overture: forse }); else scarta(l, 'senza conferma', sito.errore ? 'sito non raggiungibile' : sito.quando ? 'il sito non lo dice' : 'nessun sito letto');
  }
  luoghi = luoghi.filter(l => !l.k.endsWith('?') && !l.forse && !l.attesa).sort((a, b) => a.r.localeCompare(b.r) || a.c.localeCompare(b.c) || a.n.localeCompare(b.n));

  // ---------- è indipendente? Il nome l'ha già guardato il passo 2; qui parlano il dominio (anche quello arrivato da Overture) e il titolo del sito ----------
  luoghi = luoghi.filter(l => {
    if (l.k === 'biblioteca') return true;
    const titolo = prove.get(l.id).sito.testa || '', prova = !mano.indipendenti.includes(l.id) && catena({ ...l, titolo });
    if (prova) { scarta(l, 'catena', prova); return false; }
    // Vale solo per chi viene da Overture o dalle Carte Cultura: su OpenStreetMap una persona ha visto il negozio.
    if (/^[oc]/.test(l.id) && !mano.confermati.includes(l.id) && altroGenere(l.k, titolo, l.n)) { scarta(l, 'altro genere di negozio', 'titolo del sito'); return false; }
    return true;
  });
  // Stesso dominio e stessa parola nel nome in tre comuni o più: può essere una rete. Non la tolgo da solo, la segno perché decida una persona.
  const reti = {};
  for (const l of luoghi) if (l.k !== 'biblioteca' && l.w && !/instagram|facebook|ebay|linktr|google|wordpress|wix/.test(l.w)) for (const p of new Set(parole(l.n))) (reti[dominio(l.w).split('.').slice(-2).join('.') + ' ' + p] ||= []).push(l);
  const inRete = Object.entries(reti).filter(([, v]) => new Set(v.map(l => l.c)).size > 2).map(([k, v]) => ({ rete: k, luoghi: v.map(l => `${l.n}, ${l.c} (${l.id})`) }));

  // ---------- di che tipo è? classifica.js pesa le prove; le correzioni a mano hanno sempre l'ultima parola ----------
  const nelRegistro = cercaRegistro(leggi('data/registro.json'));
  for (const l of luoghi) {
    const { tag: osm, cat: ov, sito: p } = prove.get(l.id), c = mano.correzioni[l.id] || l;
    if (c.g !== undefined) { l.g = c.g || undefined; l.da = c.g ? 'mano' : undefined; continue; }
    if (l.k === 'libreria') Object.assign(l, classifica.libreria({ nome: l.n, usato: l.u, sito: dominio(l.w), osm, ov, testa: p.testa, testo: p.testo }));
    if (l.k === 'biblioteca') Object.assign(l, classifica.biblioteca({ nome: l.n, osm, registro: nelRegistro(l, osm?.['ref:isil']) }));
  }
  const tenuti = new Set(luoghi.map(l => l.id));
  const evOk = eventi.filter(e => tenuti.has(e.l)).sort((a, b) => a.d.localeCompare(b.d) || (a.h || '').localeCompare(b.h || ''));
  daVerificare.sort((a, b) => a.p.localeCompare(b.p) || a.c.localeCompare(b.c));
  fs.writeFileSync('data/luoghi.json', righe(luoghi));
  fs.writeFileSync('data/da-verificare.json', righe(daVerificare));
  fs.writeFileSync('data/scarti.json', righe(scarti.sort((a, b) => a.p.localeCompare(b.p) || a.c.localeCompare(b.c) || a.n.localeCompare(b.n))));
  fs.writeFileSync('data/reti.json', righe(inRete));
  fs.writeFileSync('data/eventi.json', righe(evOk));
  fs.writeFileSync('data/aggiornato.json', JSON.stringify({ data: oggi, ...esito }) + '\n');
  console.log('fuori:', scarti.reduce((a, x) => (a[x.perche] = (a[x.perche] || 0) + 1, a), {}), '| in attesa di conferma:', daVerificare.length, '| possibili reti:', inRete.length);
  console.log(luoghi.length, 'luoghi', Object.fromEntries(['libreria', 'biblioteca', 'dischi'].map(k => [k, luoghi.filter(l => l.k === k).length])), evOk.length, 'eventi', esito, motivi);
}
module.exports = { decidi };
