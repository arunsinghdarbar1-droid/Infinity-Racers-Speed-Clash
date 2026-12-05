"""Acquire an attributed OSM snapshot during build, never during default gameplay."""
import json, urllib.request, urllib.parse, pathlib, xml.etree.ElementTree as ET
root=pathlib.Path(__file__).resolve().parents[1]
out=root/'real-map'/'data'; out.mkdir(parents=True,exist_ok=True)
headers={'User-Agent':'InfinityRacers-MapSnapshot/1.0 (https://github.com/arunsinghdarbar1-droid/Infinity-Racers-Speed-Clash)'}
bbox=(22.747,75.887,22.759,75.901)
allowed=set('motorway trunk primary secondary tertiary unclassified residential living_street service motorway_link trunk_link primary_link secondary_link tertiary_link'.split())
query='[out:json][timeout:60];(way["highway"~"^('+'|'.join(sorted(allowed))+')$"]('+','.join(map(str,bbox))+');way["building"]('+','.join(map(str,bbox))+'););out geom;'
def fetch(url):
    with urllib.request.urlopen(urllib.request.Request(url,headers=headers),timeout=100) as r:
        return r.read(30000001)
def validate(data):
    if data.get('remark') or not isinstance(data.get('elements'),list): raise ValueError('Incomplete response')
    roads=[w for w in data['elements'] if w.get('tags',{}).get('highway') in allowed and len(w.get('geometry',[]))>1]
    if len(roads)<10: raise ValueError('Insufficient road geometry')
    return data
data=None
for endpoint in ['https://overpass-api.de/api/interpreter','https://overpass.private.coffee/api/interpreter']:
    try:
        data=validate(json.loads(fetch(endpoint+'?data='+urllib.parse.quote(query))))
        print('Source:',endpoint,flush=True);break
    except Exception as e: print('Map request failed:',str(e),flush=True)
if data is None:
    s,w,n,e=bbox
    endpoint=f'https://api.openstreetmap.org/api/0.6/map?bbox={w},{s},{e},{n}'
    xml=ET.fromstring(fetch(endpoint))
    nodes={p.attrib['id']:{'lat':float(p.attrib['lat']),'lon':float(p.attrib['lon'])} for p in xml.findall('node')}
    ways=[]
    for way in xml.findall('way'):
        tags={t.attrib['k']:t.attrib['v'] for t in way.findall('tag')}
        if tags.get('highway') not in allowed and 'building' not in tags: continue
        refs=[nd.attrib['ref'] for nd in way.findall('nd')]
        if not all(ref in nodes for ref in refs): continue
        ways.append({'type':'way','id':int(way.attrib['id']),'tags':tags,'geometry':[nodes[ref] for ref in refs]})
    data=validate({'elements':ways,'generator':'OSM XML conversion'})
    print('Source:',endpoint,flush=True)
data['attribution']='© OpenStreetMap contributors, ODbL https://www.openstreetmap.org/copyright'
(out/'indore.json').write_text(json.dumps(data,separators=(',',':')),encoding='utf-8')
print('Saved map elements:',len(data['elements']),flush=True)
