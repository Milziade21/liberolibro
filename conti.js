// node conti.js: aggiorna data/conti.json. Si lancia a mano dal Mac di Gabriel, quando si vuole: servono l'accesso a Railway (`railway login`) e gli orari delle sessioni di Claude Code.
// A mano si scrivono solo: "ricevuto" (euro), "stima" (ore a settimana per tutto il lavoro, anche fuori dalle chat, e da quando vale) e le voci di "costi" diverse da Railway, come il dominio.
const fs = require('fs'), os = require('os'), path = require('path'), { execSync } = require('child_process');
const FILE = path.join(__dirname, 'data/conti.json'), conti = JSON.parse(fs.readFileSync(FILE));
const PREZZI = { MEMORY_USAGE_GB: .000231, CPU_USAGE: .000463, DISK_USAGE_GB: .000003472222222, NETWORK_TX_GB: .05 }; // dollari al minuto, la rete al GB: docs.railway.com/reference/pricing/plans

/** Ore di lavoro per giorno dagli orari dei messaggi: le pause sotto l'ora contano, e ogni sessione vale 15 minuti in più per scrivere il primo messaggio. */
function ore(tempi, pausa = 36e5, avvio = 9e5) {
  const m = {}; let prima = 0;
  for (const t of [...tempi].sort((a, b) => a - b)) { const k = new Date(t).toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' }); m[k] = (m[k] || 0) + (t - prima < pausa ? t - prima : avvio); prima = t; }
  return Object.fromEntries(Object.entries(m).map(([k, v]) => [k, +(v / 36e5).toFixed(1)]));
}

/** Il contatore del sito: per ogni settimana, da lunedì, vale il numero più alto tra le ore misurate nelle chat e la stima, che matura un settimo al giorno. */
function contatore({ ore, stima }, oggi) {
  const sett = {}, fine = Date.parse(oggi);
  for (let t = Date.parse(stima.dal); t <= fine; t += 864e5) {
    const g = new Date(t).toISOString().slice(0, 10), lun = t - (new Date(t).getUTCDay() + 6) % 7 * 864e5, s = sett[lun] ||= { mis: 0, sti: 0 };
    s.mis += ore[g] || 0; s.sti += stima.oreASettimana / 7;
  }
  const v = Object.keys(sett).sort((a, b) => a - b).map(k => Math.max(sett[k].mis, sett[k].sti));
  const prima = Object.entries(ore).filter(([g]) => g < stima.dal).reduce((a, x) => a + x[1], 0);
  return { totale: prima + v.reduce((a, b) => a + b, 0), settimana: v.at(-1) || 0 };
}

function messaggi() { // solo gli orari dei messaggi scritti da una persona, nelle sessioni che parlano davvero di questo progetto
  const base = path.join(os.homedir(), '.claude/projects'), t = [];
  for (const f of fs.readdirSync(base, { recursive: true })) {
    if (!f.endsWith('.jsonl') || f.includes('subagents')) continue;
    const s = fs.readFileSync(path.join(base, f), 'utf8');
    if (s.toLowerCase().split('liberolibro').length <= 100) continue; // ponytail: soglia a occhio, una sessione lunga su più progetti conta per intero
    for (const r of s.split('\n')) {
      let o; try { o = JSON.parse(r); } catch { continue; }
      if (o.type !== 'user' || o.isMeta || o.isSidechain || o.toolUseResult) continue;
      const c = o.message.content, x = (typeof c === 'string' ? c : c.filter(y => y.type === 'text').map(y => y.text).join(' ')).trim();
      if (x && !/^(<task-|<local-|<command|<system|\[SYSTEM|This session is being)/.test(x)) t.push(Date.parse(o.timestamp));
    }
  }
  return t;
}

async function railway() {
  const u = JSON.parse(fs.readFileSync(path.join(os.homedir(), '.railway/config.json'))).user;
  const id = JSON.parse(execSync('railway status --json', { cwd: __dirname })).id;
  const chiedi = async (query, variables) => {
    const r = await (await fetch('https://backboard.railway.com/graphql/v2', { method: 'POST', headers: { Authorization: `Bearer ${u.accessToken || u.token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ query, variables }) })).json();
    if (r.errors) throw Error('Railway: ' + r.errors[0].message);
    return r.data;
  };
  const cambio = (await (await fetch('https://api.frankfurter.dev/v1/latest?base=USD&symbols=EUR')).json()).rates.EUR; // Banca centrale europea
  const voci = [];
  for (let d = new Date('2026-12-01T00:00:00Z'); d < new Date();) {
    const da = d.toISOString(); d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1));
    const { usage } = await chiedi('query($p:String,$m:[MetricMeasurement!]!,$a:DateTime,$b:DateTime){usage(projectId:$p,measurements:$m,startDate:$a,endDate:$b,groupBy:[PROJECT_ID]){measurement value}}', { p: id, m: Object.keys(PREZZI), a: da, b: d.toISOString() });
    voci.push({ mese: da.slice(0, 7), voce: 'Railway', euro: +(usage.reduce((a, x) => a + x.value * PREZZI[x.measurement], 0) * cambio).toFixed(4) });
  }
  return voci;
}

module.exports = { ore, contatore };
if (require.main === module) (async () => {
  conti.costi = [...conti.costi.filter(c => c.voce !== 'Railway'), ...await railway()];
  for (const [m, n] of Object.entries(ore(messaggi()))) conti.ore[m] = Math.max(n, conti.ore[m] || 0); // le chat vecchie possono sparire dal disco: il conto non scende
  conti.aggiornato = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
  fs.writeFileSync(FILE, JSON.stringify(conti, null, 1) + '\n');
  console.log(conti);
})();
