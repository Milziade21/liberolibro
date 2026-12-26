// La catena di lavoro, un passo alla volta. Ogni passo legge un file e ne scrive un altro: si può guardare in mezzo e ripartire da lì.
//   1 fonti    scarica OpenStreetMap, registro, comuni     -> cache/osm.json, data/registro.json   (overture.py -> data/overture.json)
//   2 unisci   confronta le fonti, toglie i doppioni       -> cache/candidati.json
//   3 siti     legge i siti dei candidati                  -> cache/siti.json
//   4 decidi   aperto? indipendente? di che tipo?          -> data/luoghi.json, da-verificare.json, scarti.json, eventi.json
//   5 controllo.js ferma tutto se qualcosa non torna
// node collect.js           tutti i passi            node collect.js --osm      solo il passo 1 (serve prima di overture.py)
// node collect.js --cache   dal passo 2              node collect.js --riusa    dal passo 2, senza rileggere i siti letti da poco
// node collect.js --decidi  passi 2 e 4, senza rete: dopo aver cambiato una regola, pochi secondi
process.env.UV_THREADPOOL_SIZE = 64; // Node cerca solo 4 indirizzi alla volta: i domini morti bloccavano la fila e i siti vivi scadevano aspettando
const fonti = require('./passi/1-fonti.js'), { unisci } = require('./passi/2-unisci.js'), { siti } = require('./passi/3-siti.js'), { decidi } = require('./passi/4-decidi.js');
const con = f => process.argv.includes(f);

async function main() {
  require('fs').mkdirSync('cache', { recursive: true });
  if (con('--registro')) return fonti.registro();
  if (!con('--cache') && !con('--riusa') && !con('--decidi')) {
    await fonti.osm();
    await fonti.registro().catch(e => console.warn('registro delle biblioteche non aggiornato:', e.message));
  }
  if (con('--osm')) return;
  await fonti.comuni();
  const candidati = unisci();
  if (!con('--decidi')) await siti(candidati, con('--riusa'));
  decidi();
}
if (require.main === module) main().then(() => process.exit(0), e => { console.error(e); process.exit(1); });
