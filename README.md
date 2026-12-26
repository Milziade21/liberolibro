# LiberoLibro

**La mappa delle librerie indipendenti, delle biblioteche e dei negozi di dischi in Italia.** In italiano e in inglese, senza pubblicità, senza iscrizione, senza stelline.

*A map of independent bookshops, libraries and record shops in Italy. In Italian and English, with no ads, no sign-up and no star ratings. [English below](#in-english).*

- **Una mappa in 3D** con ricerca e filtri. Scegli una città e la mappa ci va, con i suoi luoghi in evidenza. Le biblioteche si accendono con un clic.
- **La libreria del giorno**: una al giorno, scelta con un'idea strana o a caso. Sulla sua scheda, «Perché l'ho scelta» racconta il motivo.
- **Non comprarlo su Amazon, compralo da loro**: quando esistono, sulla scheda ci sono i link agli ebook e al negozio online della libreria.
- **Da portare via**: file per Google My Maps (KML), tabella (CSV), GeoJSON, immagine.
- **Appuntamenti** letti dai siti dei luoghi, mai dai social.

Una libreria manca, ha chiuso o è sbagliata? Usa la pagina «Contatti» del sito, oppure [apri una segnalazione](https://github.com/Milziade21/liberolibro/issues).

## Che cosa c'è e che cosa no

Restano fuori le catene e i franchising, riconosciuti dal nome, dal marchio, dall'indirizzo o dal titolo del loro sito. Ci sono fumetterie, librerie dell'usato, scolastiche e religiose, filtrabili per tipo.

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
| [`classifica.js`](classifica.js) | decide di che tipo è un posto, pesando le prove; se non bastano lascia «da classificare» |
| [`giorno.js`](giorno.js) | sceglie la libreria del giorno: prima il programma in [`data/giorni.json`](data/giorni.json), poi il caso |
| [`esporta.js`](esporta.js) | KML, CSV e GeoJSON |
| [`collect.js`](collect.js), [`passi/`](passi) | la raccolta, un passo alla volta: vedi sotto |
| [`overture.py`](overture.py) | estrae librerie e negozi di dischi da Overture Maps (`pip install duckdb`) |
| [`controllo.js`](controllo.js) | i controlli |
| [`data/registro.json`](data/registro.json) | tipo delle biblioteche: Anagrafe delle biblioteche italiane, da Wikidata (CC0) |
| [`data/albo.json`](data/albo.json) | librerie indipendenti nell'Albo ministeriale delle librerie di qualità 2024-2026 |
| [`carte.py`](carte.py), [`indizi.js`](indizi.js) | una o due volte l'anno, a mano: chi vende libri e dischi secondo le Carte Cultura del Ministero, in [`data/indizi.json`](data/indizi.json) |
| [`data/guide.json`](data/guide.json) | negozi di dischi nominati da Rockol e Rockit: indizi da confermare |
| [`conti.js`](conti.js) | spese e ore di lavoro pubblicate su «Il progetto»: si lancia a mano, scrive [`data/conti.json`](data/conti.json) |
| [`rilievo.py`](rilievo.py) | prepara i riquadri del rilievo, che sfuma attorno all'Italia |
| [`data/a-mano.json`](data/a-mano.json) | luoghi aggiunti, corretti o rimossi a mano: gli aggiornamenti li rispettano |

## Come lavora la raccolta

Ogni passo legge un file e ne scrive un altro. Si può guardare che cosa c'è in mezzo e ripartire da lì.

| Passo | Che cosa fa | Che cosa scrive |
|---|---|---|
| 1. [Fonti](passi/1-fonti.js) | scarica i dati così come sono: OpenStreetMap, Overture, registro delle biblioteche | `cache/osm.json`, `data/overture.json`, `data/registro.json` |
| 2. [Unisci](passi/2-unisci.js) | confronta le fonti e toglie i doppioni | `cache/candidati.json` |
| 3. [Siti](passi/3-siti.js) | legge i siti dei candidati, se lo permettono, e annota soltanto | `cache/siti.json` |
| 4. [Decidi](passi/4-decidi.js) | tre domande per ogni posto: è aperto? è indipendente? di che tipo è? | `data/luoghi.json` e i file qui sotto |
| 5. [Controllo](controllo.js) | se qualcosa non torna, non si pubblica niente | |

Le regole stanno in [`passi/regole.js`](passi/regole.js) e [`classifica.js`](classifica.js). Dopo averne cambiata una basta `node collect.js --decidi`: pochi secondi, senza rete.

Quello che non entra non sparisce:

- [`data/scarti.json`](data/scarti.json): chi è rimasto fuori, con il motivo e la prova (catena, chiusa, altro genere di negozio);
- [`data/da-verificare.json`](data/da-verificare.json): chi potrebbe essere aperto ma non ha conferme;
- [`data/reti.json`](data/reti.json): possibili piccole reti, da guardare a mano. Non vengono tolte da sole.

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
- `indipendenti`: non è una catena, anche se il nome o il sito lo fanno credere.
- `senzaEventi`: ignora il calendario di chi ripubblica eventi non suoi.
- `k` è `libreria`, `biblioteca` o `dischi`. `g` è il tipo: per le librerie `varia`, `ragazzi`, `fumetti`, `usato`, `scuola`, `specializzate`, `religiose`, `cartolibreria`; per le biblioteche `pubblica`, `universitaria`, `scolastica`, `specializzata`. `da` dice quale prova lo ha deciso.
- Tra i link: `w` sito, `eb` ebook, `sh` negozio online, `ig` Instagram, `fb` Facebook, `dc` Discogs.

`data/giorni.json` è il programma della libreria del giorno:

```json
{ "2027-01-01": { "id": "n123", "it": { "titolo": "...", "testo": "Un paragrafo.\n\nUn altro." }, "en": { "titolo": "...", "testo": "..." } } }
```

Spese, donazioni e ore stanno in `data/conti.json`. `node conti.js` aggiorna il consumo di Railway e le ore. A mano si scrivono `ricevuto`, `stima` (ore a settimana, da quando) e le altre voci di `costi`, per esempio `{ "mese": "2026-12", "voce": "Dominio", "euro": 10 }`. Il sito ricalcola le ore ogni giorno: per ogni settimana vale il numero più alto tra la stima e le ore misurate nelle chat.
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

Chains and franchises are left out, recognised by name, brand, web address or site title. Whether a shop is still open is judged by comparing OpenStreetMap, Overture Maps and the shop's own website. No source is certain, so every card has a button to report a closure. To run it you only need Node 20 or later: `npm start`.

## Chi ci lavora

- **Gabriel** ([@Milziade21](https://github.com/Milziade21)): idea, scelte, controlli.
- **Claude**, l'intelligenza artificiale di Anthropic: gran parte del codice e una prima stesura dei testi. È indicata come coautrice nei commit.

## Licenze

Codice: [MIT](LICENSE). Dati: © OpenStreetMap contributors, [ODbL](https://opendatacommons.org/licenses/odbl/); Overture Maps Foundation (CDLA Permissive 2.0, Apache 2.0, CC0). MapLibre GL JS (BSD-3), carattere Ronzino di Collletttivo (OFL), rilievo Terrain Tiles, mappa di base OpenFreeMap.
