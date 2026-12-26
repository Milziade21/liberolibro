"""Estrae da Overture Maps le librerie e i negozi di dischi in Italia -> data/overture.json
Serve a collect.js per capire quali luoghi sono ancora aperti e per trovarne di nuovi.
Uso: pip install duckdb && python3 overture.py   (qualche minuto; richiede cache/osm.json, che scrive collect.js)"""
import json, re, urllib.request, duckdb
B = "overturemaps-us-west-2"
x = urllib.request.urlopen(f"https://{B}.s3.amazonaws.com/?list-type=2&prefix=release/&delimiter=/").read().decode()
# Nomi già noti da OpenStreetMap: così si trova anche una libreria che Overture chiama "bar" o "negozio".
def nudo(s): return re.sub(r"^(la |il )?(libreria|fumetteria) ", "", s.lower().strip())
noti = sorted({nudo(e["tags"]["name"]) for e in json.load(open("cache/osm.json"))["elements"]
               if e["tags"].get("shop") in ("books", "vinyl", "music") and len(nudo(e["tags"].get("name", ""))) > 3})
rel = sorted(set(re.findall(r"release/(\d{4}-[\d.-]+)/", x)))[-1]
c = duckdb.connect()
c.execute("create table noti as select unnest(?) n", [noti])
c.execute("install httpfs; load httpfs; set s3_region='us-west-2'")
righe = c.execute(f"""
select id, names.primary, taxonomy.primary, round(confidence, 2), operating_status, websites[1],
  list_filter(socials, lambda s: s like '%facebook.com%')[1], list_filter(socials, lambda s: s like '%instagram.com%')[1],
  addresses[1].freeform, round(bbox.xmin, 5), round(bbox.ymin, 5), list_distinct(list_transform(sources, lambda s: s.dataset))
from read_parquet('s3://{B}/release/{rel}/theme=places/type=place/*')
where bbox.xmin between 6.6 and 18.6 and bbox.ymin between 35.4 and 47.1 and addresses[1].country = 'IT' and names.primary is not null
  and (taxonomy.primary in ('bookstore','used_bookstore','academic_bookstore','comic_books_store','vinyl_record_store','music_and_dvd_store','books_music_and_video_store')
       or regexp_matches(lower(names.primary), 'libreri|dischi|vinil')
       or regexp_replace(lower(names.primary), '^(la |il )?(libreria|fumetteria) ', '') in (select n from noti))""").fetchall()
assert len(righe) > 8000, f"troppo poche righe: {len(righe)}"
K = ["id", "n", "t", "cf", "st", "w", "fb", "ig", "a", "x", "y", "src"]
EMAIL = re.compile(r"\s*[\w.+-]+(@|%40)[\w-]+(\.[\w-]+)+", re.I)  # niente email nei dati pubblici
righe = [tuple(EMAIL.sub("", v).strip() if isinstance(v, str) and not v.startswith("http") else None if isinstance(v, str) and EMAIL.search(v) else v for v in r) for r in righe]
righe.sort(key=lambda r: r[0])
with open("data/overture.json", "w") as f:
    f.write("[\n" + ",\n".join(json.dumps({k: v for k, v in zip(K, r) if v}, ensure_ascii=False, separators=(",", ":")) for r in righe) + "\n]\n")
print(rel, len(righe))
