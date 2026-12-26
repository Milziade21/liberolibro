"""Punti vendita fisici delle Carte Cultura (Ministero della Cultura): chi vende libri e chi vende musica registrata.
Legge la pagina pubblica https://cartegiovani.cultura.gov.it/giovanimeritoBeneficiario/#/doveUsareBuoni in un browser
visibile, una richiesta ogni 3 secondi (5 minuti in tutto). Email e telefoni non vengono salvati.
Uso, a mano, una o due volte l'anno: python3 carte.py cache && node indizi.js   (richiede playwright)"""
import json, sys, time
from playwright.sync_api import sync_playwright
U = 'https://cartegiovani.cultura.gov.it/giovanimeritoBeneficiario/#/doveUsareBuoni'
TIENI = {'idPuntoVendita': 'id', 'denominazione': 'n', 'indirizzo': 'a', 'comune': 'c', 'codProvincia': 'p', 'latitudine': 'y', 'longitudine': 'x', 'urlSito': 'w'}
BENI = {'dischi': (15, 30), 'libri': (4, 7)}  # ambito e bene: "musica registrata" (CD, DVD musicali, vinile) e "libro"
with sync_playwright() as p:
    b = p.chromium.launch(headless=False)
    pg = b.new_page(locale='it-IT'); post = []
    pg.on('request', lambda r: post.append((r.url, json.loads(r.post_data))) if r.url.endswith('/puntiVendita') else None)
    pg.goto(U, wait_until='domcontentloaded', timeout=30000); time.sleep(6)
    url, corpo = post[-1]
    for k, (ambito, bene) in BENI.items():
        tutti = {}
        for n in range(1, 151):
            c = {**corpo, 'pageNum': n, 'elementsXPage': 100, 'idAmbito': ambito, 'idBene': bene, 'flagFisicoOnline': False}
            r = pg.evaluate("async([u,c])=>{const r=await fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(c)});if(!r.ok)throw Error(r.status);return r.json()}", [url, c])
            v = r.get('listaRisultati') or []
            for x in v: tutti[x['idPuntoVendita']] = {b: x[a] for a, b in TIENI.items() if x.get(a) not in (None, '')}
            if len(v) < 100: break
            time.sleep(3)
        assert len(tutti) > 500, f'troppo pochi: {k} {len(tutti)}'
        json.dump(list(tutti.values()), open(f'{sys.argv[1]}/carte-{k}.json', 'w'), ensure_ascii=False)
        print(k, len(tutti), 'su', r.get('size'))
    b.close()
