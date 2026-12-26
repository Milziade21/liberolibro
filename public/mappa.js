import { manda } from './moduli.js';
import * as ml from '/vendor/maplibre-gl.mjs';
const T = JSON.parse(document.getElementById('testi').textContent);
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const css = n => getComputedStyle(document.documentElement).getPropertyValue('--' + n).trim();
const K = ['biblioteca', 'libreria', 'dischi']; // ordine di disegno: le biblioteche, più numerose, stanno sotto
const ITALIA = [[6.6, 36.4], [18.6, 47.1]];
const fermo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const piatto = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const chiave = l => `${l.c} (${l.p})`; // il comune scelto; la sigla distingue gli omonimi
const nudo = s => piatto(s).replace(/ (?:di |nell['’])/g, ' '); // «Reggio Emilia» sull'etichetta, «Reggio nell'Emilia» nei dati
const INGLESE = T.lang === 'en' ? { Roma: 'Rome', Milano: 'Milan', Torino: 'Turin', Firenze: 'Florence', Venezia: 'Venice', Napoli: 'Naples', Genova: 'Genoa', Padova: 'Padua', Mantova: 'Mantua', Siracusa: 'Syracuse' } : {};
const forma = k => $(`.legenda input[value=${k}] + svg`).outerHTML;

const luoghiP = fetch('/luoghi.json').then(r => r.json()).then(v => { for (const l of v) l.s = piatto(`${l.n} ${l.c}`); return v; });

// ---------- segnaposto: forma + spillo, disegnati su canvas ----------
function spillo(k) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 104;
  const g = c.getContext('2d');
  g.strokeStyle = '#111'; g.lineWidth = 5; g.beginPath(); g.moveTo(32, 50); g.lineTo(32, 102); g.stroke();
  g.fillStyle = css(k); g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath();
  if (k === 'libreria') g.rect(7, 6, 50, 50);
  else if (k === 'biblioteca') { g.moveTo(32, 3); g.lineTo(61, 57); g.lineTo(3, 57); g.closePath(); }
  else g.arc(32, 31, 27, 0, 7);
  g.stroke(); g.fill();
  if (k === 'dischi') { g.fillStyle = '#fff'; g.beginPath(); g.arc(32, 31, 6, 0, 7); g.fill(); }
  return g.getImageData(0, 0, 64, 104);
}

const vet = (id, livello, type, paint, extra = {}) => ({ id, type, source: 'omt', 'source-layer': livello, paint, ...extra });
const nomeLuogo = ['coalesce', ['get', T.lang === 'it' ? 'name:it' : 'name:en'], ['get', 'name']];
const etichetta = (id, filter, size, minzoom, maxzoom = 24, font = 'Noto Sans Regular') => ({ id, type: 'symbol', source: 'omt', 'source-layer': 'place', filter, minzoom, maxzoom,
  layout: { 'text-field': nomeLuogo, 'text-font': [font], 'text-size': size, 'text-max-width': 7 }, paint: { 'text-color': '#111', 'text-halo-color': '#fff', 'text-halo-width': 1.6 } });
const stile = {
  version: 8, glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources: {
    omt: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' },
    rilievo: { type: 'raster-dem', tiles: [location.origin + '/terrain/{z}/{x}/{y}.png?v=2'], encoding: 'terrarium', tileSize: 256, minzoom: 4, maxzoom: 7, bounds: [5.6, 35.1, 19.4, 47.9] },
    ombre: { type: 'raster-dem', tiles: [location.origin + '/terrain/{z}/{x}/{y}.png?v=2'], encoding: 'terrarium', tileSize: 256, minzoom: 4, maxzoom: 7, bounds: [5.6, 35.1, 19.4, 47.9] },
    italia: { type: 'geojson', data: '/italia.geojson' },
  },
  terrain: { source: 'rilievo', exaggeration: 2 },
  sky: { 'sky-color': css('mare'), 'horizon-color': css('mare'), 'fog-color': css('mare'), 'sky-horizon-blend': 1, 'horizon-fog-blend': 1, 'fog-ground-blend': .9 },
  layers: [
    { id: 'fondo', type: 'background', paint: { 'background-color': css('estero') } },
    { id: 'italia', type: 'fill', source: 'italia', paint: { 'fill-color': css('terra'), 'fill-antialias': false } },
    { id: 'italia-bordo', type: 'line', source: 'italia', paint: { 'line-color': css('terra'), 'line-width': 1.5 } },
    vet('verde', 'landcover', 'fill', { 'fill-color': '#e4eedd', 'fill-opacity': .7 }, { minzoom: 9, filter: ['in', ['get', 'class'], ['literal', ['wood', 'grass']]] }),
    vet('parchi', 'park', 'fill', { 'fill-color': '#d9ead0', 'fill-opacity': .6 }, { minzoom: 11 }),
    { id: 'ombre', type: 'hillshade', source: 'ombre', maxzoom: 12, paint: { 'hillshade-exaggeration': ['interpolate', ['linear'], ['zoom'], 5, .45, 11, .1], 'hillshade-shadow-color': '#6b6450', 'hillshade-highlight-color': '#ffffff', 'hillshade-accent-color': '#8d8468' } },
    vet('acqua', 'water', 'fill', { 'fill-color': css('mare') }),
    vet('fiumi', 'waterway', 'line', { 'line-color': css('mare'), 'line-width': 1.5 }, { minzoom: 8 }),
    vet('vie', 'transportation', 'line', { 'line-color': '#c9c9c4', 'line-width': ['interpolate', ['exponential', 1.6], ['zoom'], 12, .6, 18, 9] }, { minzoom: 12, filter: ['in', ['get', 'class'], ['literal', ['minor', 'service', 'tertiary', 'path']]] }),
    vet('strade', 'transportation', 'line', { 'line-color': '#a9a9a2', 'line-width': ['interpolate', ['exponential', 1.5], ['zoom'], 7, .4, 12, 1.6, 18, 14] }, { minzoom: 7, filter: ['in', ['get', 'class'], ['literal', ['motorway', 'trunk', 'primary', 'secondary']]] }),
    vet('confini', 'boundary', 'line', { 'line-color': '#111', 'line-width': ['case', ['==', ['get', 'admin_level'], 2], 1.2, .5], 'line-opacity': .7 }, { filter: ['all', ['in', ['get', 'admin_level'], ['literal', [2, 4]]], ['!=', ['get', 'maritime'], 1]] }),
    vet('case', 'building', 'fill-extrusion', { 'fill-extrusion-color': '#ecebe6', 'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 6], 'fill-extrusion-opacity': .9 }, { minzoom: 14.5 }),
    { id: 'nomi-vie', type: 'symbol', source: 'omt', 'source-layer': 'transportation_name', minzoom: 14.5, layout: { 'symbol-placement': 'line', 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Regular'], 'text-size': 12 }, paint: { 'text-color': '#444', 'text-halo-color': '#fff', 'text-halo-width': 1.5 } },
    etichetta('paesi', ['in', ['get', 'class'], ['literal', ['town', 'village', 'suburb']]], 13, 9.5),
    etichetta('citta', ['==', ['get', 'class'], 'city'], ['interpolate', ['linear'], ['zoom'], 5, 11, 10, 18], 5.8, 14, 'Noto Sans Bold'),
  ],
};

// Vista iniziale: l'inclinazione rimpicciolisce il nord, quindi si calcola a occhio sullo spazio libero.
function inquadra() {
  const w = $('#mappa').clientWidth, h = $('#mappa').clientHeight, stretto = w < 760;
  mappa.jumpTo({ center: [stretto ? 12.9 : 12.4, stretto ? 40.4 : 41.1], zoom: Math.log2(Math.min(w / (stretto ? 24 : 26), (h - (stretto ? 180 : 0)) / 24)) + .53, pitch: 48 });
}
let mappa, luoghi = [], perId = new Map(), attesa, scelta = '';
try {
  mappa = new ml.Map({ container: 'mappa', style: stile, bounds: ITALIA, pitch: 48, minZoom: 3.4, maxZoom: 18.5, maxPitch: 70,
    maxBounds: [[-3, 32.5], [28, 50]], attributionControl: { compact: true, customAttribution: 'Terrain Tiles' }, canvasContextAttributes: { preserveDrawingBuffer: true } });
  inquadra();
  mappa.addControl(new ml.NavigationControl({ visualizePitch: true }), 'bottom-right');
  mappa.addControl(new ml.GeolocateControl({ fitBoundsOptions: { maxZoom: 13 } }), 'bottom-right');
  mappa.on('load', async () => {
    luoghi = await luoghiP;
    mappa.addSource('luoghi', { type: 'geojson', data: { type: 'FeatureCollection', features: luoghi.map(l => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [l.x, l.y] }, properties: { id: l.id, k: l.k, n: l.n, g: l.g || 'altro', c: chiave(l) } })) } });
    // Da lontano ogni luogo è un puntino e i segnaposto compaiono solo dove c'è spazio; da vicino si vedono tutti.
    const VICINO = 11.5;
    for (const k of K) mappa.addLayer({ id: k + '-punti', type: 'circle', source: 'luoghi', maxzoom: VICINO, filter: ['==', ['get', 'k'], k],
      paint: { 'circle-color': css(k), 'circle-radius': ['interpolate', ['linear'], ['zoom'], 5, k === 'biblioteca' ? 1.1 : 1.7, 11, k === 'biblioteca' ? 3 : 4], 'circle-stroke-color': '#fff', 'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 6, 0, 9, 1] } }, 'paesi');
    for (const k of K) {
      mappa.addImage(k, spillo(k), { pixelRatio: 2 });
      mappa.addLayer({ id: k, type: 'symbol', source: 'luoghi', filter: ['==', ['get', 'k'], k],
        layout: { 'icon-image': k, 'icon-anchor': 'bottom', 'icon-allow-overlap': ['step', ['zoom'], false, VICINO, true], 'icon-ignore-placement': ['step', ['zoom'], false, VICINO, true], 'icon-padding': ['interpolate', ['linear'], ['zoom'], 5, 9, 11, 3],
          'icon-size': ['interpolate', ['linear'], ['zoom'], 4.5, k === 'biblioteca' ? .24 : .34, 7, k === 'biblioteca' ? .36 : .46, 10, .6, 14, .9],
          'text-field': ['step', ['zoom'], '', 14, ['get', 'n']], 'text-font': ['Noto Sans Bold'], 'text-size': 12, 'text-anchor': 'top', 'text-offset': [0, .3], 'text-optional': true, 'text-max-width': 9 },
        paint: { 'text-color': css(k), 'text-halo-color': '#fff', 'text-halo-width': 1.8 } }, 'paesi');
    }
    const TOCCA = K.flatMap(k => [k + '-punti', k]);
    mappa.on('mouseenter', TOCCA, () => mappa.getCanvas().style.cursor = 'pointer');
    mappa.on('mouseleave', TOCCA, () => mappa.getCanvas().style.cursor = '');
    mappa.on('click', e => { // un margine attorno al dito o al puntatore
      const r = 6, { x, y } = e.point, f = mappa.queryRenderedFeatures([[x - r, y - r], [x + r, y + r]], { layers: TOCCA });
      f.sort((a, b) => a.layer.id.endsWith('-punti') - b.layer.id.endsWith('-punti')); // prima i segnaposto, poi i puntini
      if (f.length) return apri(f[0].properties.id, mappa.getZoom() < 9);
      const nome = mappa.queryRenderedFeatures(e.point, { layers: ['citta', 'paesi'] })[0]?.properties;
      const c = nome && comuneDi(nome['name:it'] || nome.name, e.lngLat);
      if (c) scegli(c); else chiudi();
    });
    if (innerWidth < 760) $('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show');
    filtra();
    document.documentElement.dataset.pronta = '1';
  });
} catch (e) { console.error(e); $('#mappa').textContent = T.errore; }

const CON_TIPO = ['libreria', 'biblioteca'], genere = k => $('#g-' + k)?.value || '';
const passa = l => $(`input[name=tipo][value=${l.k}]`).checked && (!genere(l.k) || (l.g || 'altro') === genere(l.k));
const scelti = n => $$(`input[name=${n}]:checked`).map(i => i.value);
function filtra() {
  const s = scelti('tipo');
  striscia();
  if (!mappa?.getLayer('libreria')) return;
  for (const k of K) for (const id of [k, k + '-punti']) mappa.setLayoutProperty(id, 'visibility', s.includes(k) ? 'visible' : 'none');
  for (const k of CON_TIPO) for (const id of [k, k + '-punti']) mappa.setFilter(id, ['all', ['==', ['get', 'k'], k], ...(genere(k) ? [['==', ['get', 'g'], genere(k)]] : [])]);
  // Il comune scelto resta a colori pieni e passa davanti; il resto sbiadisce.
  const qui = ['==', ['get', 'c'], scelta], forza = scelta ? ['case', qui, 1, .15] : 1;
  for (const k of K) {
    mappa.setLayoutProperty(k, 'symbol-sort-key', ['case', scelta ? qui : ['==', ['get', 'id'], T.giorno?.id || ''], 0, 1]);
    for (const p of ['icon-opacity', 'text-opacity']) mappa.setPaintProperty(k, p, forza);
    for (const p of ['circle-opacity', 'circle-stroke-opacity']) mappa.setPaintProperty(k + '-punti', p, forza);
  }
}
function mostra(k, g = '') { // accende il filtro che nasconderebbe il luogo richiesto
  const i = $(`input[name=tipo][value=${k}]`);
  if (!i.checked) i.checked = true;
  if (genere(k) && genere(k) !== g) $('#g-' + k).value = '';
  filtra();
}
$('.legenda').addEventListener('change', filtra);

// ---------- città ----------
const accesi = () => luoghi.filter(l => chiave(l) === scelta && passa(l));
function striscia() {
  const s = $('#comune'); s.hidden = !scelta;
  if (!scelta) return s.replaceChildren();
  const v = accesi(), conta = Object.keys(T.tipi).map(k => [k, v.filter(l => l.k === k).length]).filter(x => x[1]);
  s.innerHTML = `<b>${esc(scelta.replace(/^.*(?= \()/, c => INGLESE[c] || c))}</b><span>${conta.map(([k, n]) => `${forma(k)} ${n}<span class="nascosto"> ${T.tipi[k]}</span>`).join(' ') || T.nulla}</span><button type="button" class="x" aria-label="${T.chiudi}">×</button>`;
  s.querySelector('.x').onclick = lascia;
}
function lascia() { scelta = ''; filtra(); if ($('#scheda').hidden) chiudi(); }
function comuneDi(nome, { lng, lat }) { // dall'etichetta della mappa al comune nei dati; la distanza esclude gli omonimi
  const l = luoghi.find(l => nudo(l.c) === nudo(nome) && Math.hypot(l.x - lng, l.y - lat) < .4);
  return l && chiave(l);
}
function scegli(c) {
  const suoi = luoghi.filter(l => chiave(l) === c); if (!suoi.length) return;
  scelta = c;
  if (!accesi().length) { // solo biblioteche, o un filtro che nasconde tutto: si accende quello che c'è
    for (const k of CON_TIPO) $('#g-' + k).value = '';
    if (!accesi().length) for (const l of suoi) $(`input[name=tipo][value=${l.k}]`).checked = true;
  }
  filtra(); chiudi(); $('#risultati').replaceChildren(); $('#q').value = '';
  const v = accesi(), stretto = innerWidth < 760, q = new ml.LngLatBounds();
  // Nei comuni grandi si inquadra il grosso dei luoghi, senza farsi allargare la vista dai più lontani.
  const taglia = d => { const o = v.map(l => l[d]).sort((a, b) => a - b), t = Math.floor(o.length * .05); return [o[t], o[o.length - 1 - t]]; };
  const [x1, x2] = taglia('x'), [y1, y2] = taglia('y'); q.extend([x1, y1]); q.extend([x2, y2]);
  mappa?.fitBounds(q, { padding: stretto ? { top: 150, bottom: 210, left: 40, right: 40 } : 110, maxZoom: 14, pitch: 48, bearing: 0, animate: !fermo });
}

// ---------- scheda ----------
const GIORNI = { Mo: 'lun', Tu: 'mar', We: 'mer', Th: 'gio', Fr: 'ven', Sa: 'sab', Su: 'dom', PH: 'festivi', off: 'chiuso', closed: 'chiuso' };
const orari = o => (T.lang === 'it' ? o.replace(/\b(Mo|Tu|We|Th|Fr|Sa|Su|PH|off|closed)\b/g, g => GIORNI[g]) : o.replace(/\bPH\b/g, 'holidays').replace(/\boff\b/g, 'closed')).replace(/;\s*/g, '\n');
function apri(id, vola = true) {
  const l = perId.get(id); if (!l) return;
  if (chiave(l) !== scelta) scelta = '';
  mostra(l.k, l.g || 'altro');
  const q = encodeURIComponent([l.n, l.a, l.c].filter(Boolean).join(', '));
  const link = [[T.sito, l.w], [T.negozio, l.sh], [T.ebook, l.eb], ['Instagram', l.ig], ['Facebook', l.fb], ['Discogs', l.dc]].filter(x => x[1]);
  const s = $('#scheda'), oggi = T.giorno?.id === l.id && T.giorno;
  s.style.setProperty('--c', `var(--${l.k})`);
  s.innerHTML = `<button class="x" aria-label="${T.chiudi}">×</button><div><h2>${esc(l.n)}</h2><p>${T.tipo1[l.k]}${l.g ? ` · ${T.generi[l.k][l.g]}` : ''}${l.u && l.g !== 'usato' ? `. ${T.usato}` : ''}</p><p>${l.a ? esc(l.a) + '<br>' : ''}<a href="#citta=${encodeURIComponent(chiave(l))}" title="${T.tuttaCitta}">${esc(chiave(l))}</a></p>`
    + (oggi ? `<p><b>${T.delgiorno[l.k]}</b>. ${esc(oggi.breve)}<br><button type="button" class="testuale gira">${T.perche}</button></p>` : '')
    + (link.length ? `<p class="link">${link.map(([n, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${n}</a>`).join('')}</p>` : '')
    + (l.o ? `<p><b>${T.orari}</b><br>${esc(orari(l.o)).replace(/\n/g, '<br>')}</p>` : '')
    + `<p class="link"><a href="https://www.google.com/maps/search/?api=1&query=${q}" target="_blank" rel="noopener">${T.maps}</a><a href="https://maps.apple.com/?ll=${l.y},${l.x}&q=${encodeURIComponent(l.n)}" target="_blank" rel="noopener">${T.apple}</a></p><p class="piccolo">${T.nota}</p><button type="button" class="testuale chiuso">${T.chiuso}</button>
<details><summary class="testuale">${T.correggi}</summary><p>${l.da ? `${T.tipoDa} ${T.da[l.da]}. ` : T.generi[l.k] ? `${T.tipoNo} ` : ''}<a href="${T.contatti}?luogo=${encodeURIComponent(l.id)}">${T.scrivi}</a></p></details></div>`
    + (oggi ? `<div class="retro" hidden><h2>${T.perche}</h2>${oggi.testo.map(x => `<p>${esc(x)}</p>`).join('')}<p class="link"><button type="button" class="testuale gira">${T.indietro}</button><a href="${oggi.via}">${T.altri}</a></p></div>` : '');
  s.hidden = false; s.scrollTop = 0; s.focus({ preventScroll: true });
  s.querySelector('.x').onclick = chiudi;
  for (const b of s.querySelectorAll('.gira')) b.onclick = () => { for (const x of s.querySelectorAll(':scope > div')) x.hidden = !x.hidden; s.scrollTop = 0; s.focus({ preventScroll: true }); };
  s.querySelector('.chiuso').onclick = async e => {
    const b = e.target; b.disabled = true;
    try { await manda({ cosa: 'chiuso', id: l.id, nome: `${l.n}, ${l.c}` }); b.textContent = document.body.dataset.ok; } catch { b.textContent = document.body.dataset.ko; b.disabled = false; }
  };
  history.replaceState(null, '', '#' + id);
  if (vola && mappa) mappa[fermo ? 'jumpTo' : 'flyTo']({ center: [l.x, l.y], zoom: 15.5, pitch: 55 });
}
function chiudi() { $('#scheda').hidden = true; history.replaceState(null, '', scelta ? '#citta=' + encodeURIComponent(scelta) : location.pathname); }
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#scaricare').open) { $('#risultati').replaceChildren(); if ($('#scheda').hidden && scelta) lascia(); else chiudi(); } });

// ---------- ricerca ----------
function cerca() {
  const v = piatto($('#q').value.trim()), r = $('#risultati');
  if (v.length < 2) return r.replaceChildren();
  const parole = v.split(/\s+/), comuni = new Map(), inizia = c => piatto(INGLESE[c] || c).startsWith(v) || piatto(c).startsWith(v);
  for (const l of luoghi) { const c = chiave(l); if (comuni.has(c)) comuni.get(c).n++; else if (inizia(l.c) || nudo(l.c).startsWith(nudo(v))) comuni.set(c, { l, n: 1 }); }
  const nomi = luoghi.filter(l => parole.every(p => l.s.includes(p)));
  nomi.sort((a, b) => (piatto(b.n).startsWith(v) - piatto(a.n).startsWith(v)) || (a.k === 'biblioteca') - (b.k === 'biblioteca'));
  r.innerHTML = [...comuni].sort((a, b) => b[1].n - a[1].n).slice(0, 4).map(([c, { l, n }]) => `<button type="button" data-c="${esc(c)}"><b>${esc(INGLESE[l.c] || l.c)}</b> <small>${l.p}, ${n} ${T.luoghi}</small></button>`).join('')
    + nomi.slice(0, 40).map(l => `<button type="button" data-l="${l.id}">${forma(l.k)}<span>${esc(l.n)} <small>${esc(l.c)}</small></span></button>`).join('') || `<p>${T.nulla}</p>`;
  r.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    r.replaceChildren();
    if (b.dataset.l) return apri(b.dataset.l);
    scegli(b.dataset.c); $('#q').blur();
  };
}
$('.giorno')?.addEventListener('click', e => apri(e.currentTarget.dataset.l));
$('#q').addEventListener('input', () => { clearTimeout(attesa); attesa = setTimeout(cerca, 120); });
$('#q').addEventListener('keydown', e => { if (e.key === 'Enter') { clearTimeout(attesa); cerca(); $('#risultati button')?.click(); } });

// ---------- scarica ----------
function aggiornaScarica() {
  const tipi = scelti('dtipo'), reg = $('#dreg').value, n = luoghi.filter(l => tipi.includes(l.k) && (!reg || l.r === reg)).length;
  const url = (f, p) => '/esporta?' + new URLSearchParams({ formato: f, tipi: tipi.join(), ...(reg && { regione: reg }), ...(p && { parte: p }) });
  $('#dconto').textContent = n ? `${n.toLocaleString(T.lang === 'it' ? 'it-IT' : 'en-GB', { useGrouping: 'always' })} ${T.luoghi}` : T.vuoto;
  const parti = Math.ceil(n / T.parteMax);
  $('#dkml').innerHTML = Array.from({ length: parti }, (_, i) => `<a download href="${esc(url('kml', parti > 1 ? i + 1 : 0))}">KML${parti > 1 ? `, ${T.parte} ${i + 1}` : ''}</a>`).join('');
  for (const [s, f] of [['#dcsv', 'csv'], ['#dgeo', 'geojson']]) { $(s).hidden = !n; $(s).href = url(f); }
}
$('#apri').onclick = () => { aggiornaScarica(); $('#scaricare').showModal(); };
$('#scaricare').addEventListener('change', aggiornaScarica);
$('#dpng').onclick = () => {
  const m = mappa.getCanvas(), c = document.createElement('canvas'), g = c.getContext('2d'), h = Math.round(m.width / 45);
  c.width = m.width; c.height = m.height; g.drawImage(m, 0, 0);
  g.font = `500 ${h * .6}px Ronzino, sans-serif`; const t = 'LiberoLibro · © OpenStreetMap contributors, Overture Maps Foundation · OpenFreeMap © OpenMapTiles';
  g.fillStyle = '#fff'; g.fillRect(0, c.height - h, g.measureText(t).width + h, h); g.fillStyle = '#111'; g.fillText(t, h / 2, c.height - h * .32);
  c.toBlob(b => { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(b), download: 'liberolibro.png' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); });
};

luoghi = await luoghiP;
perId = new Map(luoghi.map(l => [l.id, l]));
const daHash = () => {
  const c = new URLSearchParams(location.hash.slice(1)).get('citta');
  if (c) scegli(c); else if (location.hash === '#biblioteche') mostra('biblioteca'); else apri(location.hash.slice(1));
};
daHash();
addEventListener('hashchange', daHash);
