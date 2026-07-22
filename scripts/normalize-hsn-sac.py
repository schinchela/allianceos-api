from pathlib import Path
import zipfile, xml.etree.ElementTree as ET, re, csv, json, hashlib, shutil, datetime

BASE=Path(__file__).resolve().parents[1]
OUT=BASE
(OUT/'scripts').mkdir(parents=True, exist_ok=True)
(OUT/'data/canonical').mkdir(parents=True, exist_ok=True)
(OUT/'reports').mkdir(parents=True, exist_ok=True)

NS='{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'

def colnum(ref):
    m=re.match(r'([A-Z]+)',ref); s=m.group(1); n=0
    for ch in s: n=n*26+ord(ch)-64
    return n

def read_sheet(path, sheet_xml):
    z=zipfile.ZipFile(path)
    strings=[]
    if 'xl/sharedStrings.xml' in z.namelist():
        root=ET.fromstring(z.read('xl/sharedStrings.xml'))
        for si in root.findall(NS+'si'):
            strings.append(''.join(t.text or '' for t in si.iter(NS+'t')))
    root=ET.fromstring(z.read('xl/'+sheet_xml))
    rows=[]
    for row in root.iter(NS+'row'):
        vals={}
        for c in row.findall(NS+'c'):
            idx=colnum(c.attrib.get('r','A1'))
            typ=c.attrib.get('t'); v=c.find(NS+'v'); inline=c.find(NS+'is')
            val=''
            if typ=='s' and v is not None: val=strings[int(v.text)]
            elif typ=='inlineStr' and inline is not None: val=''.join(x.text or '' for x in inline.iter(NS+'t'))
            elif v is not None: val=v.text or ''
            vals[idx]=str(val).strip()
        rows.append(vals)
    return rows

def clean_desc(s):
    return re.sub(r'\s+',' ',(s or '').strip())

def hierarchy(system, code):
    n=len(code)
    if system=='HSN':
        if n==2: return ('CHAPTER',None,None,code,None,None,None)
        if n==4: return ('HEADING',code[:2],None,code[:2],code,None,None)
        if n==6: return ('SUBHEADING',code[:4],None,code[:2],code[:4],code,None)
        if n==8: return ('TARIFF_ITEM',code[:6],None,code[:2],code[:4],code[:6],code)
    else:
        if n==2: return ('CHAPTER',None,None,code,None,None,None)
        if n==4: return ('GROUP',code[:2],None,code[:2],code,None,None)
        if n==5: return ('CLASS',code[:4],None,code[:2],code[:4],code,None)
        if n==6: return ('CODE',code[:5],None,code[:2],code[:4],code[:5],code)
    return (None,None,None,None,None,None,None)

def record(system,code,desc,source,section=None,note=None):
    level,parent,sec,chapter,heading,subheading,tariff=hierarchy(system,code)
    return {
      'code':code,'description':clean_desc(desc),'shortDescription':None,
      'parentCode':parent,'hierarchyLevel':level,'sectionCode':section or sec,
      'chapterCode':chapter,'headingCode':heading,'subheadingCode':subheading,
      'tariffItemCode':tariff,'unitOfQuantityCode':None,'keywords':[],
      'sourceSerialNumber':None,'sourceNote':note,'effectiveFrom':'2017-07-01',
      'effectiveTo':None,'active':True,'metadata':{'sourceWorkbook':source}
    }

hsn_rows=read_sheet(BASE/'HSN_SAC(1).xlsx','worksheets/sheet1.xml')[1:]
sac_master_rows=read_sheet(BASE/'HSN_SAC(1).xlsx','worksheets/sheet2.xml')[1:]
svc_rows=read_sheet(BASE/'Classification Scheme for Services under GST(1).xlsx','worksheets/sheet1.xml')[2:]

report={'generatedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'sources':{},'HSN':{},'SAC':{}}

hsn=[]; hsn_rej=[]; seen={}
for i,r in enumerate(hsn_rows,2):
    code=re.sub(r'\D','',r.get(1,'')); desc=clean_desc(r.get(2,''))
    issues=[]
    if not code: issues.append('CODE_REQUIRED')
    if len(code) not in (2,4,6,8): issues.append('CODE_LENGTH_INVALID')
    if not desc: issues.append('DESCRIPTION_REQUIRED')
    if code in seen: issues.append('DUPLICATE_CODE')
    if issues:
        hsn_rej.append({'row':i,'code':code,'description':desc,'issues':issues}); continue
    seen[code]=i; hsn.append(record('HSN',code,desc,'HSN_SAC(1).xlsx / HSN_MSTR'))

# Parse detailed services hierarchy
svc_detail={}; svc_sections={}; current_section=None
for i,r in enumerate(svc_rows,3):
    a=clean_desc(r.get(1,'')); b=re.sub(r'\D','',r.get(2,'')); c=clean_desc(r.get(3,''))
    m=re.match(r'Section\s+(\d+)\s*:\s*(.*)',a,re.I)
    if m:
        current_section=m.group(1); svc_sections[current_section]=clean_desc(m.group(2)); continue
    mh=re.match(r'Heading\s+No\.?\s*(\d+)',a,re.I)
    mg=re.match(r'Group\s+(\d+)',a,re.I)
    if mh:
        code=mh.group(1); svc_detail[code]=(c,current_section,i,'HEADING'); continue
    if mg:
        code=mg.group(1); svc_detail[code]=(c,current_section,i,'GROUP'); continue
    if b:
        svc_detail[b]=(c,current_section,i,'CODE')

sac=[]; sac_rej=[]; conflicts=[]; seen={}
# master 2,4,6
for i,r in enumerate(sac_master_rows,2):
    code=re.sub(r'\D','',r.get(1,'')); desc=clean_desc(r.get(2,'')); issues=[]
    if not code: issues.append('CODE_REQUIRED')
    if len(code) not in (2,4,5,6): issues.append('CODE_LENGTH_INVALID')
    if not desc: issues.append('DESCRIPTION_REQUIRED')
    if code in seen: issues.append('DUPLICATE_CODE')
    if issues:
        sac_rej.append({'source':'SAC_MSTR','row':i,'code':code,'description':desc,'issues':issues}); continue
    detail=svc_detail.get(code)
    section=detail[1] if detail else None
    if detail and clean_desc(detail[0]).casefold()!=desc.casefold():
        conflicts.append({'code':code,'masterDescription':desc,'schemeDescription':clean_desc(detail[0]),'selected':'SAC_MSTR'})
    seen[code]=True; sac.append(record('SAC',code,desc,'HSN_SAC(1).xlsx / SAC_MSTR',section))
# add 5-digit groups/classes and any missing 4/6 from detailed scheme
for code,(desc,section,rownum,kind) in sorted(svc_detail.items()):
    issues=[]
    if len(code) not in (2,4,5,6): issues.append('CODE_LENGTH_INVALID')
    if not desc: issues.append('DESCRIPTION_REQUIRED')
    if issues:
        sac_rej.append({'source':'Classification Scheme','row':rownum,'code':code,'description':desc,'issues':issues}); continue
    if code not in seen:
        seen[code]=True; sac.append(record('SAC',code,desc,'Classification Scheme for Services under GST(1).xlsx',section))

# validate parents exist; do not reject roots
for system, records, rejected in [('HSN',hsn,hsn_rej),('SAC',sac,sac_rej)]:
    codes={x['code'] for x in records}
    for x in records:
        p=x['parentCode']
        if p and p not in codes:
            x['sourceNote']=f'Parent {p} not present in supplied source catalogue; retained for lookup and flagged.'
            x['metadata']['missingParent']=p

hsn.sort(key=lambda x:(len(x['code']),x['code']))
sac.sort(key=lambda x:(len(x['code']),x['code']))

def dataset(system,records,doc,version):
    body={'datasetId':f'INDIA-GST-{system}-2017-CANONICAL-01','classificationSystem':system,
      'sourceAuthority':'Goods and Services Tax Network / Government of India source workbook supplied by user',
      'sourceDocumentName':doc,'sourceDocumentReference':None,'sourceDocumentDate':None,
      'sourceVersion':version,'sourceUrl':None,'checksumSha256':None,'lawVersion':'GST-2017',
      'effectiveFrom':'2017-07-01','effectiveTo':None,'records':records,
      'metadata':{'generatedBy':'Arthavya HSN/SAC Population Package','reviewRequired':True}}
    raw=json.dumps(body,ensure_ascii=False,separators=(',',':')).encode()
    body['checksumSha256']=hashlib.sha256(raw).hexdigest()
    return body

hsn_ds=dataset('HSN',hsn,'HSN_SAC(1).xlsx - HSN_MSTR','user-supplied-2026-07')
sac_ds=dataset('SAC',sac,'HSN_SAC(1).xlsx + Classification Scheme for Services under GST(1).xlsx','user-supplied-2026-07')

for name,obj in [('india-hsn-canonical.dataset.json',hsn_ds),('india-sac-canonical.dataset.json',sac_ds)]:
    (OUT/'data/canonical'/name).write_text(json.dumps(obj,ensure_ascii=False,indent=2),encoding='utf-8')

def write_csv(name,records):
    fields=['code','description','shortDescription','parentCode','hierarchyLevel','sectionCode','chapterCode','headingCode','subheadingCode','tariffItemCode','unitOfQuantityCode','keywords','sourceSerialNumber','sourceNote','effectiveFrom','effectiveTo','active']
    with (OUT/'data/canonical'/name).open('w',newline='',encoding='utf-8-sig') as f:
        w=csv.DictWriter(f,fieldnames=fields); w.writeheader()
        for x in records:
            y={k:x.get(k) for k in fields}; y['keywords']='|'.join(y['keywords'] or []); w.writerow(y)
write_csv('india-hsn-canonical.csv',hsn)
write_csv('india-sac-canonical.csv',sac)

report['sources']={'HSN_SAC_HSN_rows':len(hsn_rows),'HSN_SAC_SAC_rows':len(sac_master_rows),'ServiceScheme_data_rows':len(svc_rows)}
report['HSN']={'accepted':len(hsn),'rejected':len(hsn_rej),'byLength':{str(n):sum(len(x['code'])==n for x in hsn) for n in (2,4,6,8)},'missingParentCount':sum(bool(x['metadata'].get('missingParent')) for x in hsn),'checksumSha256':hsn_ds['checksumSha256']}
report['SAC']={'accepted':len(sac),'rejected':len(sac_rej),'byLength':{str(n):sum(len(x['code'])==n for x in sac) for n in (2,4,5,6)},'missingParentCount':sum(bool(x['metadata'].get('missingParent')) for x in sac),'descriptionConflictCount':len(conflicts),'checksumSha256':sac_ds['checksumSha256']}
report['rejectedHSN']=hsn_rej; report['rejectedSAC']=sac_rej; report['sacDescriptionConflicts']=conflicts
(OUT/'reports/normalization-report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')

# concise CSV reports
for fname,rows,fields in [
 ('rejected-hsn.csv',hsn_rej,['row','code','description','issues']),
 ('rejected-sac.csv',sac_rej,['source','row','code','description','issues']),
 ('sac-description-conflicts.csv',conflicts,['code','masterDescription','schemeDescription','selected'])]:
    with (OUT/'reports'/fname).open('w',newline='',encoding='utf-8-sig') as f:
        w=csv.DictWriter(f,fieldnames=fields); w.writeheader()
        for r in rows:
            rr=dict(r)
            if isinstance(rr.get('issues'),list): rr['issues']='|'.join(rr['issues'])
            w.writerow(rr)

# scripts
# make distributable with relative inputs/output
# prevent deleting package when rerun

ps='''param(\n  [string]$ApiBase = "http://127.0.0.1:8787",\n  [string]$TenantId = "ASSOC_ROWEPAL",\n  [string]$UserId = "local-import-user",\n  [switch]$Activate\n)\n\n$ErrorActionPreference = "Stop"\n$root = Split-Path -Parent $PSScriptRoot\n$importer = Join-Path $root "scripts\\import-india-classifications.ps1"\nif (-not (Test-Path $importer)) { throw "Copy the existing import-india-classifications.ps1 into this package's scripts folder or run this script from the backend root after copying package files." }\n\n$common = @{\n  SourceAuthority = "GSTN / Government of India source workbook supplied by user"\n  SourceVersion = "user-supplied-2026-07"\n  EffectiveFrom = "2017-07-01"\n  LawVersion = "GST-2017"\n  ApiBase = $ApiBase\n  TenantId = $TenantId\n  UserId = $UserId\n  Import = $true\n}\nif ($Activate) { $common.Activate = $true }\n\n& $importer @common -SourceFile (Join-Path $root "data\\canonical\\india-hsn-canonical.dataset.json") -ClassificationSystem HSN -SourceDocumentName "HSN_SAC(1).xlsx - HSN_MSTR"\n& $importer @common -SourceFile (Join-Path $root "data\\canonical\\india-sac-canonical.dataset.json") -ClassificationSystem SAC -SourceDocumentName "HSN_SAC(1).xlsx + Classification Scheme for Services under GST(1).xlsx"\n'''
(OUT/'scripts/import-canonical-hsn-sac.ps1').write_text(ps,encoding='utf-8')

readme=f'''# Arthavya HSN/SAC Population Package\n\nThis package normalizes the two supplied workbooks into reviewable India GST classification datasets.\n\n## Generated catalogue\n\n- HSN accepted: {len(hsn):,}\n- HSN rejected: {len(hsn_rej):,}\n- SAC accepted: {len(sac):,}\n- SAC rejected: {len(sac_rej):,}\n- SAC description differences requiring review: {len(conflicts):,}\n\nSee `reports/normalization-report.json` before import. Rows with unsupported code lengths are not imported. Rows with missing parent hierarchy nodes are retained but flagged in metadata because the source workbook may omit intermediate nodes.\n\n## Copy into backend\n\nCopy the package folders into the backend root. Also retain your existing `scripts/import-india-classifications.ps1` beside `scripts/import-canonical-hsn-sac.ps1`.\n\n## Dry normalization\n\n```powershell\npython .\\scripts\\normalize-hsn-sac.py\n```\n\n## Import as reviewable batches (recommended first run)\n\n```powershell\n.\\scripts\\import-canonical-hsn-sac.ps1\n```\n\n## Import and activate only after reviewing reports and test output\n\n```powershell\n.\\scripts\\import-canonical-hsn-sac.ps1 -Activate\n```\n\n## Required verification\n\nRun the existing backend tests:\n\n```powershell\n.\\scripts\\test-india-classification-import.ps1\n.\\scripts\\test-india-classification-batch-activation.ps1\n.\\scripts\\test-india-classification-routes.ps1\n```\n\n## Important\n\nThis package populates classification codes only. GST rate schedules remain a separate controlled dataset and should not be inferred from HSN/SAC descriptions.\n'''
(OUT/'README.md').write_text(readme,encoding='utf-8')
print(json.dumps(report,indent=2)[:4000])



