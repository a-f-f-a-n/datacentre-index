"""One-time address validation. Review matches manually before updating area points."""
from pathlib import Path
import json, time
from urllib.parse import quote
import httpx

addresses=json.loads(Path('app/addresses.json').read_text(encoding='utf8'))
cache=Path('.collection/locations.json')
cache.parent.mkdir(exist_ok=True)
results=json.loads(cache.read_text(encoding='utf8')) if cache.exists() else {}
with httpx.Client(timeout=9, headers={'User-Agent':'DatacentreIndex/1.0 address review'}) as client:
    for code,(street,city,region,url) in addresses.items():
        query=f'{street} {city} {region}'
        if query in results:continue
        try:
            response=client.get('https://www.geolocator.api.geo.ca/geolocation/en/locate?q='+quote(query))
            response.raise_for_status()
            results[query]=[dict(name=r['title'],type=r['qualifier'],point=r['geometry']['coordinates']) for r in response.json()[:4]]
            cache.write_text(json.dumps(results,ensure_ascii=False),encoding='utf8')
        except Exception as exc:
            print(code,exc)
        time.sleep(1)
