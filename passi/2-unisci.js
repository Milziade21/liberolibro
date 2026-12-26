// Passo 2. Mette insieme le fonti, toglie i doppioni e tiene le schede che possono entrare -> cache/candidati.json.
// Chi resta fuori finisce in `scarti` con il motivo. Le decisioni che dipendono dal sito le prende il passo 4.
const fs = require('fs');
const { catena, MUSICA, pulisci, norm, parole, tipo, tipoOverture, metri, dominio, somiglia, griglia, corrisponde, stretto, nomeDi, stato, urlSicuro, social, cercaComune, senzaEmail, righe } = require('./regole.js');

function unisci() {
  const comuneDi = cercaComune(JSON.parse(fs.readFileSync('cache/comuni.geojson')));
  const mano = JSON.parse(fs.readFileSync('data/a-mano.json'));

  let luoghi = [];
  // Ogni esclusione lascia scritto il motivo: data/scarti.json si può controllare come tutto il resto.
  const scarti = [], scarta = (id, n, p, perche, prova) => { const c = comuneDi([p.x, p.y]); if (c) scarti.push({ id, n: pulisci(n), c: c.name.split('/')[0], p: c.prov_acr, perche, prova }); };
  const overture = JSON.parse(fs.readFileSync('data/overture.json')), vicini = griglia(overture);
  const visto = {}, tagDi = {}, catDi = {};
  // Albo ministeriale delle librerie di qualità: chi c'è era aperto quando ha fatto domanda.
  const albo = JSON.parse(fs.readFileSync('data/albo.json')), trovateAlbo = new Set();
  const inAlbo = (o, c) => {
    const nome = albo.filter(x => somiglia(o.n, x.n, 999) === 1); if (!nome.length) return false;
    c ||= comuneDi([o.x, o.y])?.name?.split('/')[0]; const m = nome.find(x => x.c.toLowerCase() === c?.toLowerCase());
    if (m) trovateAlbo.add(m); return !!m;
  };
  // Altre due prove. Carte Cultura: il Ministero sa che lì si vendono libri o dischi, e l'elenco è recente. Guide di Rockol e Rockit: dicono che cos'è, non se c'è ancora.
  const indizi = JSON.parse(fs.readFileSync('data/indizi.json')), indiziVicini = griglia(indizi), guide = JSON.parse(fs.readFileSync('data/guide.json')), usatiIndizi = new Set();
  const nelleCarte = (o, k) => { const v = indiziVicini(o).filter(x => x.k === k && corrisponde(o, x)); v.forEach(x => usatiIndizi.add(x)); return v.length > 0; };
  const nelleGuide = (o, c) => { const v = guide.filter(g => nomeDi(g.n, o.n) && g.c === (c || comuneDi([o.x, o.y])?.name?.split('/')[0])); v.forEach(g => usatiIndizi.add(g)); return v.length > 0; };
  for (const el of JSON.parse(fs.readFileSync('cache/osm.json')).elements) {
    const t = el.tags || {}, k = tipo(t), y = el.lat ?? el.center?.lat, x = el.lon ?? el.center?.lon;
    const id = el.type[0] + el.id;
    if (y == null) continue;
    if (mano.rimossi.includes(id)) { scarta(id, t.name, { x, y }, 'tolto a mano'); continue; }
    if (!k) { if (/^(books|vinyl)$/.test(t.shop) && t.name) { const m = catena({ n: t.name, w: t.website || t['contact:website'], marchi: [t.brand, t.operator] }); scarta(id, t.name, { x, y }, m ? 'catena' : 'altro genere di negozio', m); } continue; }
    const c = comuneDi([x, y]); if (!c) continue;
    visto[id] = t.check_date || t['check_date:opening_hours'] || t['survey:date'] || el.timestamp;
    if (!(Date.parse(visto[id]) > Date.parse(el.timestamp))) visto[id] = el.timestamp;
    tagDi[id] = t;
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
    t.forEach(o => usati.add(o.id)); catDi[l.id] = t.map(o => o.t).find(c => /comic|used_book|academic/.test(c));
    let s = mano.confermati.includes(l.id) || l.k === 'libreria' && inAlbo(l, l.c) ? 'aperta' : stato(visto[l.id], t);
    if (l.k[0] === 'd' && nelleGuide(l, l.c)) l.k = 'dischi';
    if (nelleCarte(l, l.k.replace('?', '')) && s === 'dubbia') s = 'aperta';
    if (s !== 'aperta' && l.k === 'dischi?' && !l.w) { scarta(l.id, l.n, l, 'senza conferma', 'nessun sito'); return false; }
    if (s !== 'aperta') { l.attesa = { id: l.id, k: l.k, n: l.n, c: l.c, p: l.p, stato: s, osm: visto[l.id].slice(0, 10), overture: t[0]?.cf ?? null, w: l.w }; return s === 'dubbia' && !!l.w || (daVerificare.push(l.attesa), false); }
    const m = t.filter(o => o.st !== 'permanently_closed').sort((a, b) => (b.cf || 0) - (a.cf || 0))[0];
    if (m) { l.w ||= urlSicuro(m.w || 'x:'); l.fb ||= social('facebook', m.fb); l.ig ||= social('instagram', m.ig); l.a ||= m.a && pulisci(m.a.replace(',', '')); }
    return true;
  });
  const nuovi = [], qui = griglia(luoghi.filter(l => l.k !== 'biblioteca'));
  // Prima i nomi chiari: fra due schede dello stesso negozio non deve vincere quella incerta.
  const chiaro = o => /^(libreria|dischi)$/.test(tipoOverture(o)) && (o.cf || 0) >= .9;
  for (const o of overture.toSorted((a, b) => chiaro(b) - chiaro(a) || (b.cf || 0) - (a.cf || 0))) {
    if (usati.has(o.id)) continue;
    const suo = /bookstore|used_books|comic|vinyl/.test(o.t || ''), idO = 'o' + o.id.slice(0, 13).replace('-', '');
    if (o.st === 'permanently_closed') { if (suo) scarta(idO, o.n, o, 'chiusa', 'Overture'); continue; }
    if (suo && !tipoOverture(o) && (o.cf || 0) >= .5) { const m = catena(o); scarta(idO, o.n, o, m ? 'catena' : 'altro genere di negozio', m); }
    const id = 'o' + o.id.slice(0, 13).replace('-', ''), cf = o.cf || 0; let k = tipoOverture(o);
    const DA_DISCHI = MUSICA.test(o.t || '') || /record_label|music_venue|musical_instr|video_game/.test(o.t || '');
    const carte = k ? nelleCarte(o, k.replace('?', '')) : false;
    if (k === 'dischi?' && carte || k !== 'libreria' && DA_DISCHI && nelleGuide(o)) k = 'dischi';
    // Nome chiaro e buona probabilità: entra. Altrimenti entra solo se lo conferma il suo sito, o una persona da /posta.
    const sicuro = /^(libreria|dischi)$/.test(k) && cf >= .9 && (o.w || o.fb || o.ig || k === 'dischi') || k === 'libreria' && inAlbo(o) || carte && cf >= .5 && !k.endsWith('?') || mano.confermati.includes(id);
    if (!sicuro && !(cf >= .5 && (o.w || k === 'dischi'))) continue;
    if (!k || mano.rimossi.includes(id) || qui(o).some(l => metri(l, o) < 60 || corrisponde(l, o)) || nuovi.some(l => corrisponde(l, o))) continue;
    const c = comuneDi([o.x, o.y]); if (!c) continue;
    // Stesso nome e stesso indirizzo a pochi chilometri: una delle due schede ha le coordinate sbagliate.
    if (o.a && parole(o.n).length && [...luoghi, ...nuovi].some(l => l.k !== 'biblioteca' && l.a && norm(l.a) === norm(pulisci(o.a.replace(',', ''))) && norm(l.n) === norm(o.n) && metri(l, o) < 30000)) continue;
    if (k[0] === 'd' && nuovi.some(l => l.k[0] === 'd' && l.c === c.name.split('/')[0] && metri(l, o) < 3000 && (nomeDi(l.n, o.n) || nomeDi(o.n, l.n)))) continue;
    catDi[id] = o.t;
    nuovi.push({ id, k: sicuro ? k.replace('?', '') : k, forse: sicuro ? undefined : cf, n: pulisci(o.n.replace(/^iqos partner -\s*/i, '')), c: c.name.split('/')[0], p: c.prov_acr, r: c.reg_name.split('/')[0], a: o.a && pulisci(o.a.replace(',', '')), y: o.y, x: o.x,
      w: urlSicuro(o.w || 'x:'), ig: social('instagram', o.ig), fb: social('facebook', o.fb) });
  }
  // Chi sta solo nelle Carte Cultura entra se il nome dice da solo che cos'è e il comune torna; chi sta solo nelle guide va in lista su /posta.
  const comune = s => norm(s.replace(/[.'’-]/g, ' ')).split(' ').filter(p => p.length > 3)[0];
  for (const x of [...indizi.filter(x => x.s), ...guide.filter(g => g.x)]) {
    const id = x.id || 'g' + stretto(x.n + x.c).slice(0, 24);
    if (usatiIndizi.has(x) || mano.rimossi.includes(id) || overture.some(o => o.st === 'permanently_closed' && Math.abs(o.y - x.y) < .01 && corrisponde(x, o))) continue;
    if ([...qui(x), ...nuovi].some(l => metri(l, x) < 40 || corrisponde(l, x) || x.f && (nomeDi(x.n, l.n) || nomeDi(l.n, x.n)) && l.c === x.c)) continue;
    const c = comuneDi([x.x, x.y]); if (!c || !norm(c.name.replace(/[.'’-]/g, ' ')).includes(comune(x.c) || '-')) continue;
    nuovi.push({ id, k: x.k || 'dischi', forse: x.f && !mano.confermati.includes(id) ? .3 : undefined, n: x.n.replace(/^iqos partner -\s*/i, ''), c: c.name.split('/')[0], p: c.prov_acr, r: c.reg_name.split('/')[0], a: x.a, y: x.y, x: x.x, w: urlSicuro(x.w || 'x:') });
  }
  luoghi.push(...nuovi);
  console.log('da Overture', nuovi.length, 'di cui da confermare', nuovi.filter(l => l.forse).length, 'da verificare', daVerificare.length);
  for (const l of luoghi) Object.assign(l, mano.correzioni[l.id]);
  luoghi.push(...mano.aggiunti);
  for (const l of luoghi) senzaEmail(l);

  for (const l of luoghi) if (/\.business\.site$|^bit\.ly$|^(maps\.)?google\.|^img\.|chatgpt\.site$/.test(dominio(l.w)) || /\.(jpe?g|png|webp)$/i.test(l.w || '')) delete l.w; // i siti gratuiti di Google sono spenti dal 2024
  // Un sito usato da più luoghi (comune, rete bibliotecaria) non dice di chi è un evento o un profilo: lo si salta.
  const perHost = {};
  const host = l => new URL(l.w).hostname.replace(/^www\./, '');
  for (const l of luoghi) if (l.w) perHost[host(l)] = (perHost[host(l)] || 0) + 1;
  const siti = luoghi.filter(l => l.w && perHost[host(l)] === 1 && !/^comune\.|facebook|instagram|google|wikipedia|\.gov\.it|beniculturali|iccu\.sbn/.test(host(l)));
  for (const l of siti) l.leggi = 1;
  fs.writeFileSync('cache/candidati.json', righe(luoghi.map(l => ({ ...l, tag: tagDi[l.id], cat: catDi[l.id] }))));
  fs.writeFileSync('cache/scarti.json', righe(scarti));
  fs.writeFileSync('cache/in-attesa.json', righe(daVerificare));
  return luoghi;
}
module.exports = { unisci };
