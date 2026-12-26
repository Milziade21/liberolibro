# LiberoLibro

**La mappa delle librerie indipendenti, delle biblioteche e dei negozi di dischi in Italia.** In italiano e in inglese, senza pubblicità, senza iscrizione, senza stelline.

*A map of independent bookshops, libraries and record shops in Italy. In Italian and English, with no ads, no sign-up and no star ratings. [English below](#in-english).*

- **Una mappa in 3D** con ricerca e filtri. Scegli una città e la mappa ci va, con i suoi luoghi in evidenza. Le biblioteche si accendono con un clic.
- **La libreria del giorno**: una al giorno, scelta con un'idea strana o a caso, con scritto come è stata controllata.
- **Non comprarlo su Amazon, compralo da loro**: quando esistono, sulla scheda ci sono i link agli ebook e al negozio online della libreria.
- **Da portare via**: file per Google My Maps (KML), tabella (CSV), GeoJSON, immagine.
- **Appuntamenti** letti dai siti dei luoghi, mai dai social.

Una libreria manca, ha chiuso o è sbagliata? Usa la pagina «Contatti» del sito, oppure [apri una segnalazione](https://github.com/Milziade21/liberolibro/issues).

## Che cosa c'è e che cosa no

Restano fuori le catene e i franchising, riconosciuti dal nome. Ci sono fumetterie, librerie dell'usato, scolastiche e religiose, filtrabili per tipo.

Per capire se una libreria è ancora aperta si confrontano più fonti. Resta sulla mappa se vale almeno una di queste condizioni:

- Overture Maps la dà per esistente con probabilità di almeno 0,75;
- la sua scheda su OpenStreetMap è stata toccata negli ultimi 18 mesi, e Overture non la dà per improbabile;
- il suo sito parla di libri e riporta date recenti.

Le altre finiscono in [`data/da-verificare.json`](data/da-verificare.json). Nessuna fonte è certa: su ogni scheda c'è «Ha chiuso? Segnalalo».

## Usarlo sul tuo computer

Serve solo Node 20 o più recente. Non ci sono dipendenze da installare né compilazione.

```sh
npm start         # http://localhost:8642
npm run check     # controlla dati, filtri, esportazioni e pagine
npm run collect   # aggiorna i dati e rilegge i siti (qualche minuto)
```

| File | Che cosa fa |
|---|---|
| [`pagine.js`](pagine.js) | tutte le pagine e tutti i testi, nelle due lingue |
| [`public/stile.css`](public/stile.css) | l'aspetto; colori e identità sono nelle variabili in cima, e la mappa le legge da lì |
| [`public/mappa.js`](public/mappa.js) | la mappa: segnaposto, ricerca, schede, download |
| [`server.js`](server.js) | server, contatori anonimi, moduli, casella `/posta` |
| [`giorno.js`](giorno.js) | sceglie la libreria del giorno: prima il programma in [`data/giorni.json`](data/giorni.json), poi il caso |
| [`esporta.js`](esporta.js) | KML, CSV e GeoJSON |
| [`collect.js`](collect.js) | raccolta da OpenStreetMap, confronto con Overture, lettura dei siti |
| [`overture.py`](overture.py) | estrae librerie e negozi di dischi da Overture Maps (`pip install duckdb`) |
| [`controllo.js`](controllo.js) | i controlli |
| [`data/a-mano.json`](data/a-mano.json) | luoghi aggiunti, corretti o rimossi a mano: gli aggiornamenti li rispettano |

<details><summary>Correggere i dati a mano</summary>

L'`id` di un luogo si legge nell'indirizzo quando apri la sua scheda (`/#n4708391689`). Le modifiche a `data/a-mano.json` valgono dal successivo aggiornamento.

```json
{
  "rimossi": ["n123"],
  "confermati": ["n321"],
  "senzaEventi": ["n789"],
  "correzioni": { "n456": { "eb": "https://..." } },
  "aggiunti": [{ "id": "m2", "k": "libreria", "n": "Nome", "c": "Comune", "p": "RM", "r": "Lazio", "a": "Via 1", "y": 41.9, "x": 12.5, "w": "https://..." }]
}
```

- `confermati`: aperto di sicuro, anche se le fonti non lo dicono.
- `senzaEventi`: ignora il calendario di chi ripubblica eventi non suoi.
- `k` è `libreria`, `biblioteca` o `dischi`. Tra i link: `w` sito, `eb` ebook, `sh` negozio online, `ig` Instagram, `fb` Facebook, `dc` Discogs.

`data/giorni.json` è il programma della libreria del giorno:

```json
{ "2027-01-01": { "id": "n123", "it": { "titolo": "...", "testo": "Un paragrafo.\n\nUn altro." }, "en": { "titolo": "...", "testo": "..." } } }
```

I costi mensili pubblicati sul sito stanno in `data/costi.json`: `[{ "mese": "2027-01", "voce": "Hosting", "euro": 5 }]`
</details>

<details><summary>Pubblicazione</summary>

Il sito gira su Railway, in Europa (Amsterdam), e lì serve soltanto pagine già pronte. Tutto il lavoro pesante (raccolta, confronto, lettura dei siti) lo fa [GitHub Actions](.github/workflows/aggiorna.yml) il lunedì e il giovedì. Ogni commit su `main` ripubblica il sito.

Servono un volume montato su `/store` e queste variabili:

- `STORE_DIR=/store`: contatori, messaggi e controlli a mano;
- `ADMIN_PASSWORD`: apre `/posta`, la casella privata con i messaggi e i luoghi da controllare (il nome utente è libero);
- `SITO=https://...`: l'indirizzo pubblico.
</details>

## In English

LiberoLibro maps Italy's independent bookshops, libraries and record shops. You can search and filter the map, download it for Google My Maps, and discover a different place each day. Shop cards link to the shop's own ebooks and online store when it has them, so you do not need Amazon.

Chains and franchises are left out by name. Whether a shop is still open is judged by comparing OpenStreetMap, Overture Maps and the shop's own website. No source is certain, so every card has a button to report a closure. To run it you only need Node 20 or later: `npm start`.

## Chi ci lavora

- **Gabriel** ([@Milziade21](https://github.com/Milziade21)): idea, scelte, controlli.
- **Claude**, l'intelligenza artificiale di Anthropic: gran parte del codice e una prima stesura dei testi. È indicata come coautrice nei commit.

## Licenze

Codice: [MIT](LICENSE). Dati: © OpenStreetMap contributors, [ODbL](https://opendatacommons.org/licenses/odbl/); Overture Maps Foundation (CDLA Permissive 2.0, Apache 2.0, CC0). MapLibre GL JS (BSD-3), carattere Ronzino di Collletttivo (OFL), rilievo Terrain Tiles, mappa di base OpenFreeMap.
