"""python -P inspect-animals.py folder  - lists meshes, materials, joints and clips of the glb files in it."""
import json,struct,glob,os,sys
for f in sorted(glob.glob(sys.argv[1]+'/*.glb')):
    b=open(f,'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);A=j['accessors']
    print('==',os.path.basename(f),'| clips',len(j.get('animations',[])))
    if 'wolf' in f: print('  ',' | '.join(q.get('name','?')[-30:]+' %.1f'%max(A[s['input']]['max'][0] for s in q['samplers']) for q in j['animations']))
    for i,nd in enumerate(j['nodes']):
        if 'mesh' in nd:
            for p in j['meshes'][nd['mesh']]['primitives']:
                m=j['materials'][p['material']];d=(m.get('extensions',{}).get('KHR_materials_pbrSpecularGlossiness') or m.get('pbrMetallicRoughness',{}));t=d.get('diffuseTexture') or d.get('baseColorTexture');a=A[p['attributes']['POSITION']]
                print('  ',(nd.get('name') or '')[-26:],'|',m.get('name'),m.get('alphaMode'),'tex',t and t['index'],'verts',a['count'],'tris',A[p['indices']]['count']//3 if 'indices' in p else '-','min',[round(x,2) for x in a['min']],'max',[round(x,2) for x in a['max']],'targets',len(p.get('targets',[])),'skin',nd.get('skin'),[k for k in p['attributes'] if k!='POSITION'])
    if j.get('skins'): print('   joints:',' '.join((j['nodes'][k].get('name') or '?')[-20:] for k in j['skins'][0]['joints'])[:1000])
