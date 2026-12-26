// Voto «Ti è utile?» e modulo per aggiungere un luogo.
const b = document.body.dataset;
export const manda = d => fetch('/api/messaggio', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) }).then(r => { if (!r.ok) throw 0; });

document.addEventListener('submit', async e => {
  const f = e.target.closest('form[data-cosa]'); if (!f) return;
  e.preventDefault();
  const esito = f.querySelector('.esito'), d = { cosa: f.dataset.cosa, pagina: location.pathname, ...Object.fromEntries(new FormData(f)) };
  if (e.submitter?.name) d[e.submitter.name] = e.submitter.value;
  f.querySelectorAll('button').forEach(x => x.disabled = true);
  try {
    if (d.cosa === 'voto' && !f.dataset.voto) { // primo clic: chiede il perché, poi invia tutto insieme
      f.dataset.voto = d.voto;
      f.querySelector('fieldset').remove();
      f.insertAdjacentHTML('afterbegin', `<div class="perche"><label for="perche">${b.perche}</label><textarea id="perche" name="testo" rows="2" maxlength="2000"></textarea><button>${b.invia}</button></div>`);
      f.querySelector('textarea').focus();
      return;
    }
    if (f.dataset.voto) d.voto = f.dataset.voto;
    await manda(d);
    f.replaceChildren(Object.assign(document.createElement('p'), { textContent: b.ok, role: 'status' }));
  } catch { esito.textContent = b.ko; f.querySelectorAll('button').forEach(x => x.disabled = false); }
});

// Contatti: i campi del luogo servono solo se il messaggio parla di un luogo.
const mot = document.querySelector('[name=motivo]');
if (mot) {
  const f = mot.form, adatta = () => {
    const m = mot.value, senza = m === 'altro' || m === 'dati';
    f.querySelector('.posto').hidden = senza;
    f.nome.required = f.citta.required = m === 'aggiungi';
    f.testo.required = m !== 'aggiungi';
  };
  mot.addEventListener('change', adatta); adatta();
}

if (navigator.cookieEnabled) fetch('/api/visita', { method: 'POST' }).catch(() => {}); // conta le persone: vedi la pagina privacy
