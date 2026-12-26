// La libreria del giorno: prima il programma scritto a mano, poi il caso. Decide la data, senza lavori programmati. Si pesca tra i luoghi il cui sito ha risposto all'ultimo giro (v).
const crypto = require('crypto');
const oggi = (piu = 0) => new Date(Date.now() + piu * 864e5).toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
const peso = s => crypto.createHash('md5').update(s).digest('hex');
/** Se il giorno è in programma (data/giorni.json) vale quello; altrimenti, o se quel posto non è più sulla mappa, una libreria a caso. */
function delGiorno(luoghi, giorno, programma = {}) {
  const scelto = programma[giorno] && luoghi.find(l => l.id === programma[giorno].id);
  if (scelto) return scelto;
  const giusti = luoghi.filter(l => l.w && l.k === 'libreria'), vivi = giusti.filter(l => l.v);
  let m, pm = 'g';
  for (const l of vivi.length ? vivi : giusti) { const p = peso(giorno + l.id); if (p < pm) { pm = p; m = l; } }
  return m;
}
module.exports = { delGiorno, oggi };
