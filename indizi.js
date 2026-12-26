// node indizi.js: dagli elenchi delle Carte Cultura (cache/carte-*.json, scritti da carte.py) a data/indizi.json.
// Tiene solo chi ha un nome da libreria o da negozio di dischi, o è già noto a Overture: il resto (cartolerie, ipermercati, persone) non serve.
const fs = require('fs'), { griglia, corrisponde, CATENE, parole } = require('./passi/regole.js');
const leggi = f => JSON.parse(fs.readFileSync(f));
const vicini = griglia(leggi('data/overture.json'));
const NO = /electa|muse[oi]\b|commercio al|san paolo|paoline|cartol|cartoler|edicol|tabacc|copy|copie|copisteri|giocattol|ufficio|office|coop\b|conad|esselunga|carrefour|mediaworld|unieuro|euronics|expert|trony|comet\b|mondadori|feltrinelli|giunti|libraccio|scuola|accadem|associazion|teatro|strument|music academy|recording/i;
const LIBRI = /libr[ei]|book|fumett|comic|manga/i, DISCHI = /\bdisc(hi|o|hivolanti|ografic\w*)\b|\brecords?\b|vinyl|vinil/i;
// "VARESE DISCHI S.A.S. DI ROSSI MARIO & C." -> "Varese Dischi": niente forma giuridica e niente nome del titolare.
const nome = s => s.replace(/^["'!\s\d]*(?=["' ]*\p{L}{3})/u, '').replace(/["“”]/g, ' ')
  .replace(/[ ,.-]+(s\.?\s?[anr]\.?\s?[scl]\.?(\s?[sa]\.?)?|snc|sas|srls?|soc(ieta'?)?\.? .*|ditta .*|impresa .*|unipersonale.*)(?=\W|$).*/i, '')
  .replace(/ (di|del dott\.?) (\p{L}+['’]?\s?){2,5}$/iu, '').replace(/\s+/g, ' ').trim()
  .toLowerCase().replace(/(^|[\s'’(&.-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase())
  .replace(/ (Di|Del|Della|Dei|Delle|Degli|Il|La|Le|E|Ed|In|A|Al|Per|Da|Dal|Con|Tra)(?= )/g, m => m.toLowerCase());
if (require.main === module) {
  const out = [];
  for (const k of ['dischi', 'libri']) for (const x of leggi(`cache/carte-${k}.json`)) {
    const o = { id: 'c' + x.id, k: k === 'libri' ? 'libreria' : k, n: nome(x.n), c: x.c, a: x.a, y: +(+x.y).toFixed(5), x: +(+x.x).toFixed(5), w: x.w };
    if (!(o.y > 35 && o.x > 6) || NO.test(x.n) || CATENE.test(x.n) || o.n.length < 3) continue;
    o.s = (k === 'libri' ? /\blibreri[ae]\b|fumetteria|\bbookshop\b/i : DISCHI).test(x.n) || undefined; // il nome dice da solo che cos'è
    // Se Overture lo conosce uso il suo nome, che è quello dell'insegna; altrimenti serve un nome che dica qualcosa. Così non restano nomi di persone.
    const v = vicini(o).filter(v => corrisponde(o, v)).sort((a, b) => (b.cf || 0) - (a.cf || 0))[0];
    if (v) o.n = v.n; else if (!parole(o.n).length || !o.s && !(k === 'libri' && LIBRI.test(o.n))) continue;
    if (!CATENE.test(o.n)) out.push(o);
  }
  out.sort((a, b) => a.k.localeCompare(b.k) || a.c.localeCompare(b.c) || a.n.localeCompare(b.n));
  fs.writeFileSync('data/indizi.json', '[\n' + out.map(x => JSON.stringify(x)).join(',\n') + '\n]\n');
  console.log(out.filter(x => x.k === 'dischi').length, 'negozi di dischi', out.filter(x => x.k === 'libreria').length, 'librerie; con nome chiaro', out.filter(x => x.s).length);
}
module.exports = { nome };
