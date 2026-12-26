// Il luogo del giorno: lo decide la data, senza lavori programmati. Si pesca tra i luoghi il cui sito ha risposto all'ultimo giro (v).
const crypto = require('crypto');
const oggi = (piu = 0) => new Date(Date.now() + piu * 864e5).toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
const peso = s => crypto.createHash('md5').update(s).digest('hex');
/** La domenica una biblioteca, gli altri giorni una libreria o un negozio di dischi. Se il luogo scelto sparisce, tocca al successivo. */
function delGiorno(luoghi, giorno) {
  const dom = new Date(giorno + 'T12:00:00Z').getUTCDay() === 0;
  const giusti = luoghi.filter(l => l.w && (l.k === 'biblioteca') === dom), vivi = giusti.filter(l => l.v);
  let m, pm = 'g';
  for (const l of vivi.length ? vivi : giusti) { const p = peso(giorno + l.id); if (p < pm) { pm = p; m = l; } }
  return m;
}
module.exports = { delGiorno, oggi };
