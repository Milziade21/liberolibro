// Esporta i luoghi in KML, CSV o GeoJSON. Google My Maps accetta 2.000 righe per livello: ?parte= divide i file.
const PARTE = 2000;
const TIPI = {
  libreria: { nome: 'Librerie indipendenti', colore: 'E3170A' },
  biblioteca: { nome: 'Biblioteche', colore: '1446D2' },
  dischi: { nome: 'Negozi di dischi', colore: '00853E' },
};
const xml = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '');
const csv = s => { s = String(s ?? ''); if (/^[=+\-@\t]/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const link = l => [l.w, l.ig, l.fb, l.dc].filter(Boolean);
const indirizzo = l => [l.a, `${l.c} (${l.p})`].filter(Boolean).join(', ');

function esporta(luoghi, q) {
  const tipi = (q.get('tipi') || Object.keys(TIPI).join()).split(',').filter(t => Object.hasOwn(TIPI, t));
  const reg = q.get('regione') || '', formato = q.get('formato') || 'kml', parte = +q.get('parte') || 0;
  let v = luoghi.filter(l => tipi.includes(l.k) && (!reg || l.r === reg));
  if (parte) v = v.slice((parte - 1) * PARTE, parte * PARTE);
  if (!v.length) return null;
  const nome = ['liberolibro', tipi.length < 3 && tipi.join('-'), reg.toLowerCase().normalize('NFD').replace(/[^a-z]+/g, '-'), parte && `parte${parte}`].filter(Boolean).join('_') + '.' + formato;
  if (formato === 'kml') return { nome, tipo: 'application/vnd.google-earth.kml+xml; charset=utf-8', corpo:
    `<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>LiberoLibro${reg && ' · ' + xml(reg)}</name><description>Dati © OpenStreetMap contributors, ODbL; Overture Maps Foundation</description>\n`
    + tipi.map(t => { const c = TIPI[t].colore; return `<Style id="${t}"><IconStyle><color>ff${c.slice(4)}${c.slice(2, 4)}${c.slice(0, 2)}</color><Icon><href>https://www.gstatic.com/mapspro/images/stock/503-wht-blank_maps.png</href></Icon></IconStyle></Style>`; }).join('\n') + '\n'
    + v.map(l => `<Placemark><name>${xml(l.n)}</name><description>${xml([TIPI[l.k].nome, indirizzo(l), ...link(l)].join('\n'))}</description><styleUrl>#${l.k}</styleUrl><Point><coordinates>${l.x},${l.y}</coordinates></Point></Placemark>`).join('\n')
    + '\n</Document></kml>\n' };
  if (formato === 'csv') return { nome, tipo: 'text/csv; charset=utf-8', corpo:
    '\ufeffnome,tipo,categoria,indirizzo,comune,provincia,regione,latitudine,longitudine,sito,instagram,facebook,discogs\n'
    + v.map(l => [l.n, TIPI[l.k].nome, l.g, l.a, l.c, l.p, l.r, l.y, l.x, l.w, l.ig, l.fb, l.dc].map(csv).join(',')).join('\n') + '\n' };
  if (formato === 'geojson') return { nome, tipo: 'application/geo+json; charset=utf-8', corpo: JSON.stringify({ type: 'FeatureCollection', attribution: '© OpenStreetMap contributors, ODbL; Overture Maps Foundation',
    features: v.map(({ x, y, ...p }) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [x, y] }, properties: p })) }) };
  return null;
}
module.exports = { esporta, PARTE };
