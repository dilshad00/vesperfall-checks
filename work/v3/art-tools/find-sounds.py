"""Searches Freesound for CC0 recordings: python -I find-sounds.py out.txt  (queries from stdin, one a line: key|query|max seconds)"""
import sys,re,html,urllib.parse,urllib.request
from concurrent.futures import ThreadPoolExecutor
def one(line):
    key,q,mx=line.strip().split('|')
    u='https://freesound.org/search/?q='+urllib.parse.quote_plus(q)+'&f=license:%22Creative+Commons+0%22+duration:%5B0.1+TO+'+mx+'%5D&s=Downloads'
    for t in range(3):
        try: s=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=30).read().decode('utf8','replace');break
        except Exception as e: s='';err=e
    out=[]
    for b in s.split('data-mp3="')[1:9]:
        mp3=b.split('"',1)[0]; m=re.search(r'/people/([^/"]+)/sounds/(\d+)/',b); t=re.search(r'title="([^"]{3,120})"',b); d=re.search(r'data-duration="([\d.]+)"',b)
        if m: out.append(' '.join([m[2],d[1][:5] if d else '?','CC0' if 'Creative Commons 0' in b else '??',m[1],'|',html.unescape(t[1])[:70] if t else '?','|',mp3.replace('-lq.mp3','-hq.mp3')]))
    return '# '+key+'\n'+'\n'.join(out)
lines=[l for l in sys.stdin if '|' in l]
with ThreadPoolExecutor(4) as ex: r=list(ex.map(one,lines))
open(sys.argv[1],'w',encoding='utf8').write('\n'.join(r))
print(len(r),'queries',sum(x.count('CC0') for x in r),'hits')
