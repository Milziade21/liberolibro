// Passo 1. Scarica le fonti così come sono: OpenStreetMap -> cache/osm.json, registro delle biblioteche -> data/registro.json, confini dei comuni -> cache/comuni.geojson.
// Overture ha il suo script (overture.py), le Carte Cultura pure (carte.py e indizi.js, a mano).
const fs = require('fs'), classifica = require('../classifica.js');
const { UA, griglia, metri, somiglia } = require('./regole.js');
const OVERPASS = 'https://overpass-api.de/api/interpreter';
const COMUNI = 'https://raw.githubusercontent.com/openpolis/geojson-italy/master/geojson/limits_IT_municipalities.geojson';
const QUERY = `[out:json][timeout:170];area["ISO3166-1"="IT"][admin_level=2]->.a;
(nwr["shop"="books"](area.a);nwr["amenity"="library"](area.a);nwr["shop"="music"](area.a);nwr["shop"="vinyl"](area.a);nwr["shop"]["name"~"dischi|vinil|vinyl|record ?s(tore|hop)|records$",i](area.a););out center meta;`;

// Anagrafe delle biblioteche italiane (ICCU) nella copia libera (CC0) su Wikidata: dice di che tipo è ogni biblioteca.
async function registro() {
  const query = `SELECT ?i (SAMPLE(?l) AS ?n) (SAMPLE(?c) AS ?p) (GROUP_CONCAT(DISTINCT ?tl;separator="|") AS ?t) WHERE { ?q wdt:P791 ?i; wdt:P31 ?ty. FILTER(STRSTARTS(?i,"IT-")) ?ty rdfs:label ?tl FILTER(LANG(?tl)="it")
    OPTIONAL { ?q rdfs:label ?l FILTER(LANG(?l)="it") } OPTIONAL { ?q wdt:P625 ?c } } GROUP BY ?i`;
  const r = await fetch('https://query.wikidata.org/sparql?query=' + encodeURIComponent(query), { headers: { 'User-Agent': UA, Accept: 'application/sparql-results+json' }, signal: AbortSignal.timeout(90000) });
  if (!r.ok) throw new Error('Wikidata ' + r.status);
  const v = (await r.json()).results.bindings.map(b => { const [, x, y] = b.p?.value.match(/Point\(([-\d.]+) ([-\d.]+)/) || [];
    return { i: b.i.value, n: b.n?.value, x: x && +(+x).toFixed(5), y: y && +(+y).toFixed(5), t: classifica.tipoRegistro(b.t.value) }; }).filter(b => b.t);
  if (v.length < 8000) throw new Error('troppe poche righe: ' + v.length);
  fs.writeFileSync('data/registro.json', '[\n' + v.sort((a, b) => a.i < b.i ? -1 : 1).map(b => JSON.stringify(b)).join(',\n') + '\n]\n');
}
// Prima il codice ISIL; se manca, la biblioteca più vicina con un nome compatibile.
function cercaRegistro(v) {
  const codici = new Map(v.map(b => [b.i, b])), vicine = griglia(v.filter(b => b.y)), nudo = s => s.replace(/bibliote\w*|comunal\w*|civic\w*|pubblic\w*|mediatec\w*/gi, ' ');
  return (l, isil) => (codici.get(isil) || vicine(l).map(b => ({ b, m: metri(l, b) })).filter(({ b, m }) => {
    const pubblica = /comunal|civica|pubblica/i.test(l.n);
    return m < 400 && !(pubblica && b.t !== 'pubblica') && (somiglia(nudo(l.n), nudo(b.n || ''), 999) >= .5 || m < 60 || (pubblica && m < 400));
  }).sort((a, b) => a.m - b.m)[0]?.b)?.t;
}

async function osm() {
  const r = await fetch(OVERPASS, { method: 'POST', headers: { 'User-Agent': UA }, body: new URLSearchParams({ data: QUERY }) });
  if (!r.ok) throw new Error('Overpass ' + r.status);
  const t = await r.text();
  if (JSON.parse(t).elements.length < 5000) throw new Error('Overpass ha risposto con troppi pochi dati: non sovrascrivo');
  fs.writeFileSync('cache/osm.json', t);
}
async function comuni() { if (!fs.existsSync('cache/comuni.geojson')) fs.writeFileSync('cache/comuni.geojson', await (await fetch(COMUNI)).text()); }
module.exports = { osm, registro, comuni, cercaRegistro };
