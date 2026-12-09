"""Independent stdlib XLSX reader (no app code)."""
import zipfile, re, sys, json
from xml.etree import ElementTree as ET
NS={'m':'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
def col2n(c):
    n=0
    for ch in c: n=n*26+ord(ch)-64
    return n
def read(path):
    z=zipfile.ZipFile(path)
    ss=[]
    root=ET.fromstring(z.read('xl/sharedStrings.xml'))
    for si in root.findall('m:si',NS):
        ss.append(''.join(t.text or '' for t in si.iter('{%s}t'%NS['m'])))
    st=ET.fromstring(z.read('xl/styles.xml'))
    xfs=[int(x.get('numFmtId',0)) for x in st.find('m:cellXfs',NS).findall('m:xf',NS)]
    wb=ET.fromstring(z.read('xl/workbook.xml'))
    rels=ET.fromstring(z.read('xl/_rels/workbook.xml.rels'))
    rmap={r.get('Id'):r.get('Target') for r in rels}
    out={}
    for sh in wb.find('m:sheets',NS):
        rid=sh.get('{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id')
        x=ET.fromstring(z.read('xl/'+rmap[rid].lstrip('/').replace('xl/','')))
        rows={}
        for row in x.find('m:sheetData',NS):
            r=int(row.get('r'))
            for c in row:
                ref=c.get('r'); col=re.match(r'[A-Z]+',ref).group(0)
                t=c.get('t'); s=int(c.get('s',0)); v=c.find('m:v',NS); f=c.find('m:f',NS)
                val=None if v is None else v.text
                if t=='s' and val is not None: val=ss[int(val)]
                elif t=='inlineStr':
                    val=''.join(tt.text or '' for tt in c.iter('{%s}t'%NS['m']))
                rows.setdefault(r,{})[col]={'t':t,'fmt':xfs[s] if s<len(xfs) else None,'v':val,'f':None if f is None else (f.text or '')}
        out[sh.get('name')]=rows
    return out
if __name__=='__main__':
    d=read(sys.argv[1])
    for name,rows in d.items():
        print('=====',name)
        for r in sorted(rows):
            print(r, ' | '.join(f"{c}:{x['v']!r}{'[f='+x['f']+']' if x['f'] is not None else ''}{'#'+str(x['fmt']) if x['fmt'] else ''}{'('+x['t']+')' if x['t'] and x['t']!='s' else ''}" for c,x in sorted(rows[r].items(), key=lambda kv: col2n(kv[0])) if x['v'] is not None or x['f']))
