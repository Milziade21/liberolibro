// Di che tipo è un posto? Ogni fonte porta una prova con un peso; vince il tipo con più prove, se sono abbastanza e senza pari merito.
// Senza prove sufficienti non si indovina: il posto resta «non ancora classificato». `da` dice da dove viene la risposta e compare sulla scheda.
const piatto = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’`]/g, "'").replace(/\s+/g, ' ');

const LIBRERIE = {
  fumetti: /fumett|\bcomics?\b|manga\b|graphic novel/,
  religiose: /cattolic|diocesan|diocesi|arcivescov|vescovil|salesian|elledici|\bancora\b|claudiana|francescan|domenican|carmelit|santuario|parrocchi|religios|libreria sacr|arte sacra|articoli sacri|santa casa|paolina|edizioni messaggero|\bcoletti\b|buona stampa|evangelic|cristian[aei]\b|seminario|liturgi|libri e sacro/,
  scuola: /scolastic|didattic|universitar|dello studente|\bcusl?\b|\bclu\w{0,2}\b|libri di testo|testi scol|per insegnanti|\bconcorsi\b/,
  ragazzi: /ragazz|bambin|\bbimb|infanzia|piccoli lettori|per l'infanzia|libri illustrati per|albi illustrati/,
  usato: /usat[io]\b|antiquari|remainder|vecchi libri|libri antichi|libri vecchi|libri rari|rari e antichi|libri d'epoca|d'occasione|delle occasioni|esauriti|second ?hand|fuori catalogo/,
  specializzate: /giuridic|scientific[ao]\b|\bmedic[ao]\b|tecnica\b|professional|del viaggi|di viaggi|viaggiator|mappe|montagna|alpin|nautic|del mare|architett|dello spettacolo|del cinema|teatral|musicale|esoteric|orientali|francese|inglese|tedesc|english book|lingue|filosofic|psicolog|femminist|delle donne|\blgbt|poesia|fotografi|libri d'arte|militar|enogastronom/,
  cartolibreria: /cartolibr|cartoler|cancelleria/,
};
const OSM = [['fumetti', /comic|manga/], ['usato', /antiqu|used|rare/], ['religiose', /relig/], ['scuola', /academic|textbook|school/], ['ragazzi', /child/], ['specializzate', /law|travel|mountain|art\b|music|military|english|japanese|language|science|medic/]];
const OVERTURE = { comic_books_store: 'fumetti', used_bookstore: 'usato', academic_bookstore: 'scuola' };
const VARI = [/narrativa|romanz/, /saggistica|saggi\b/, /ragazzi|bambini/, /cucina|gastronom/, /viagg/, /\barte\b/, /fumett/, /classici/, /poesia/, /gialli|thriller/];

/** { nome, usato, sito, osm: tag di OpenStreetMap, ov: categoria di Overture, testa: titolo e descrizione del sito, testo: testo della pagina } -> { g, da } */
function libreria({ nome, usato, sito, osm = {}, ov, testa, testo }) {
  const punti = {}, prove = {};
  const dai = (g, n, da) => { punti[g] = (punti[g] || 0) + n; if (!prove[g] || n > prove[g][0]) prove[g] = [n, da]; };
  const n = piatto(nome), t = piatto(testa), x = piatto(testo);
  for (const [g, re] of Object.entries(LIBRERIE)) if (re.test(n)) dai(g, 5, 'nome');
  const voci = String(osm.books || '').split(';').filter(Boolean), tipi = OSM.filter(([, re]) => voci.some(v => re.test(v)));
  if (tipi.length > 2 || voci.includes('adults')) dai('varia', 4, 'osm'); else for (const [g] of tipi) dai(g, 4, 'osm');
  if (osm.second_hand === 'only') dai('usato', 5, 'osm'); else if (usato) dai('usato', 2, 'osm');
  if (OVERTURE[ov]) dai(OVERTURE[ov], 3, 'overture');
  if (/diocesi|santuario|artesacra|chiesacattolica/.test(sito || '')) dai('religiose', 5, 'sito');
  const nTesta = Object.entries(LIBRERIE).filter(([, re]) => re.test(t)).map(e => e[0]);
  // Una presentazione che nomina molti generi è di una libreria di varia; una che ne nomina uno solo dice la specialità.
  if (nTesta.length > 2) dai('varia', 3, 'sito'); else for (const g of nTesta) dai(g, nTesta.length === 1 ? 4 : 2, 'sito');
  if (!nTesta.length) { if (/specializzat/.test(t)) dai('specializzate', 3, 'sito'); else if (/generalista|(libri|titoli) di ogni (tipo|genere)|vasto assortimento|ampia scelta|per tutti i gusti/.test(t)) dai('varia', 3, 'sito'); }
  if (x.length > 300) {
    const conta = re => (x.match(new RegExp(re.source, 'g')) || []).length, v = Object.entries(LIBRERIE).map(([g, re]) => [g, conta(re)]).sort((a, b) => b[1] - a[1]);
    if (v[0][1] >= 5 && v[0][1] >= 3 * v[1][1] && v[0][0] !== 'cartolibreria') dai(v[0][0], 2, 'sito');
    const reparti = VARI.filter(re => re.test(x)).length;
    if (reparti >= 4) dai('varia', 3, 'sito'); else if (reparti >= 2 && /librer/.test(x)) dai('varia', 1, 'sito');
  }
  const [a, b] = Object.entries(punti).sort((p, q) => q[1] - p[1]);
  return a && a[1] >= 3 && a[1] > (b?.[1] || 0) ? { g: a[0], da: prove[a[0]][1] } : {};
}

// Le voci dell'Anagrafe delle biblioteche italiane (ICCU), come sono riportate su Wikidata.
function tipoRegistro(t) {
  return /scolastica/.test(t) ? 'scolastica' : /universitaria|accademica/.test(t) ? 'universitaria' : /biblioteca (comunale|pubblica)/.test(t) ? 'pubblica'
    : /specializzata|conservazione|privata|ricerca|capitolare|Ministero/.test(t) ? 'specializzata' : /territoriale/.test(t) ? 'pubblica' : undefined;
}
function biblioteca({ nome, osm = {}, registro }) {
  if (registro) return { g: registro, da: 'registro' };
  const n = piatto(`${nome} ${osm.operator || ''}`), ente = osm['operator:type'];
  if (/scolastic|\bliceo\b|istituto (comprensivo|tecnico|superiore|professionale)|\biis\b|\bscuola (media|primaria|elementare)/.test(n)) return { g: 'scolastica', da: 'nome' };
  if (/universit|facolta|dipartiment|ateneo|politecnic|campus|\bbiblioteca di (ingegneria|economia|lettere|medicina|matematica|fisica|chimica|giurisprudenza|scienze|architettura|psicologia)/.test(n) || ente === 'university') return { g: 'universitaria', da: 'nome' };
  if (/diocesan|seminario|convent|monaster|parrocch|francescan|capitolare|abbazia|cappuccin|pontific|vescov|fondazione|istituto|museo|\bcnr\b|ospedal|centro (di )?documentazione|centro studi|archivio|accademia|conservatorio|associazione/.test(n) || /religious|private/.test(ente)) return { g: 'specializzata', da: 'nome' };
  if (/comunale|civic[ao]|municipale|pubblic|offentliche|rionale|quartiere|provinciale|regionale|nazionale|statale|comune di|intercomunale/.test(n) || /public|government/.test(ente)) return { g: 'pubblica', da: 'nome' };
  return {};
}
module.exports = { libreria, biblioteca, tipoRegistro };
