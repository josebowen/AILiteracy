"""Turns the raw sheet export into data/programs.json and data/programs.csv.
Coordinates, vehicle, effort and start year are hand coded in coding.txt."""
import json,re,csv,os
H=os.path.dirname(os.path.abspath(__file__)); D=os.path.join(H,'..','data')
code={}
for l in open(os.path.join(H,'coding.txt'),encoding='utf8'):
    p=l.split()
    if p: code[p[0]]=p[1:]
VEH={'S':'Stand-alone course','E':'Inside an existing course or program','M':'Online module or short course','W':'Workshops or live sessions','C':'Certificate, minor or course set','P':'Policy: delivery left to institutions'}
EFF={'0':'Not stated or varies','1':'2 hours or less','2':'2 to 12 hours','3':'About one course','4':'Several courses'}
REG={'USA':'United States','Canada':'Canada','Mexico':'Latin America','Uruguay':'Latin America','Brazil':'Latin America','Chile':'Latin America',
'UK':'Europe','Germany':'Europe','Italy':'Europe','Netherlands':'Europe','Austria':'Europe','Ireland':'Europe','Spain':'Europe','Finland':'Europe','France':'Europe','EU':'Europe',
'South Korea':'East Asia','China':'East Asia','Hong Kong SAR':'East Asia','Taiwan':'East Asia','Japan':'East Asia',
'Singapore':'Southeast Asia','Vietnam':'Southeast Asia','Indonesia':'Southeast Asia','Thailand':'Southeast Asia','Philippines':'Southeast Asia',
'India':'South and Central Asia','Pakistan':'South and Central Asia','Kazakhstan':'South and Central Asia','Sri Lanka':'South and Central Asia',
'UAE':'Middle East','Saudi Arabia':'Middle East','Türkiye':'Middle East','South Africa':'Africa','Ghana':'Africa',"Côte d'Ivoire":'Africa','Australia':'Oceania','New Zealand':'Oceania'}
TOP=[('How AI works',r"how (generative |different types of )?(ai|llms?|genai|it|the tools?|ai tools|ai systems|language models|large language models|types of ai|ai-based tools|these tools)\b[^.;]{0,40}work|what (generative )?ai (is|can)|machine learning|neural|deep learning|ai (basics|fundamentals|foundations|concepts)|(fundamentals?|foundations?|basics) of (generative )?(ai|artificial)|generative ai (basics|foundations)|algorithm|large language models|technical foundations|introduction to ai|ai history|history of (what )?ai"),
('Ethics',r'ethic|moral|human dignity|social good|responsib'),
('Prompting',r'prompt'),
('Checking AI output',r'evaluat|verif|check|critical(ly)? (analy|think|eval|assess)|assessing|assess accuracy|fact-check|accuracy|hallucinat|double-check|discern|false information|limits|limitation'),
('Use in the discipline or job',r"disciplin|clinical|legal|business|workflow|workforce|professional|industr|career|own (major|field)|tailored to field|for nursing|patient|in the major"),
('Bias and fairness',r'bias|fairness|equity|justice'),
('Privacy and data protection',r'privacy|data protection|confidential|sovereignty|surveillance'),
('Academic integrity',r'integrity|authorship|citing|academic work|academic use'),
('Social and labor effects',r'societ|social|labor|labour|humanit|civic|employment'),
('Environmental cost',r'environment|energy|water'),
('Coding or data skills',r'python|programming(?! tools)|data science|data analysis|coding(?! \()|statistics|computational thinking|data literacy'),
('Copyright and law',r'copyright|intellectual property|\blaw\b|legal issues|legal aspects|regulat')]
NEG={'Coding or data skills':r"non-coding|won't teach you to code|without programming|not a programming|no coding"}
def clean(s):
    s=(s or '').strip()
    s=re.sub(r'\s*\n\s*','; ',s)
    s=re.sub(r'^(No|Yes|Optional|Not stated)\s+—\s+',r'\1, ',s)
    s=re.sub(r'\[!\]\s*','',s); s=re.sub(r'\s*\[verify[^\]]*\]','',s)
    s=re.sub(r'(?<=\S)—(?=\S)',', ',s); s=re.sub(r'\s+–\s+',': ',s)
    s=re.sub(r'\s*—\s*',': ',s); s=s.replace('–','-')
    s=re.sub(r'\s--\s',': ',s)
    return s.strip(' ;')
def req(s):
    s=clean(s); s=re.sub(r'^(REQUIRED|Required)\b[:;, ]*','',s); s=re.sub(r'^PLANNED: ','',s); s=re.sub(r'^Optional\b[:;, ]*','',s)
    s=s.lstrip('()') if s.startswith('(national') else s
    return s[:1].upper()+s[1:] if s else 'All undergraduates'
CAT={'Required':'Required','Non-credit student':'Non-credit, students','Educators':'Educators','For-credit UG':'Credit course or certificate','For-credit micro':'Credit microcredential','Grad/Professional':'Graduate or professional','Adjacent':'Vendor career credential','Planned':'Planned','Policy driver (footnote)':'Policy driver','Minor':'Minor or major','Major':'Minor or major'}
out=[]
main=json.load(open(os.path.join(H,'main.raw.json'),encoding='utf8'))['values']
mins=json.load(open(os.path.join(H,'minors.raw.json'),encoding='utf8'))['values']
def add(k,inst,prog,date,country,fmt,length,rq,badge,cert,cur,url,note,cat,scope,src,added):
    c=code[k]; country_c=re.sub(r'\s*\(.*','',country)
    glob='global' in country
    group={'All students':'all','First-year or entering':'all','National or regional policy':'all','One school or college':'some','Access-gated':'some','Planned':'plan','Policy driver':'policy'}.get(scope,'opt')
    cur=clean(cur); t=[]
    for n,rx in TOP:
        if re.search(rx,cur+' '+prog,re.I) and not (n in NEG and re.search(NEG[n],cur,re.I)): t.append(n)
    described=len(cur)>45 and not re.match(r'Not (stated|itemized|described)',cur)
    note=clean(note) if (added=='Dec 2026' or scope=='Policy driver' or re.search(r'Status changed|Checked Dec 2026|Moved from the student|Access-gated|earlier versions|Private Franciscan|compulsory vehicle|The Standard \(8|redirects to|Launched fall 2026\. Free|One section of 25',note or '')) else ''
    note=re.sub(r'\s*Added Dec 2026\.','',note); note=re.sub(r"\s*Category left as 'Required' for now\.",'',note)
    note=re.sub(r"^Almost certainly.*?Checked Dec 2026: t",'T',note)
    out.append(dict(id=k,inst=clean(inst),prog=clean(prog),date=clean(date),country=country_c,region=REG[country_c],global_=glob,format=clean(fmt),length=clean(length),who=req(rq),badge=clean(badge),cert=clean(cert),cur=cur,url=url.strip(),note=note,cat=CAT.get(cat,'Minor or major'),scope=scope,group=group,src=src,isnew=added=='Dec 2026',
     lat=float(c[0]),lon=float(c[1]),veh=VEH[c[2]],eff=EFF[c[3]],year=None if c[4]=='-' else int(c[4]),topics=t if described else [],described=described))
for i,r in enumerate(main,1):
    r=r+['']*(16-len(r))
    if i==1 or not r[12]: continue
    add(str(i),*r[:16])
for i,r in enumerate(mins,1):
    r=r+['']*(8-len(r))
    if i==1 or not r[0]: continue
    new='Added Dec 2026' in r[6]
    add('M%d'%i,r[0],r[1],r[2],r[3],'For-credit','', 'Optional: undergraduates','Not stated','Minor or major',r[4],r[5],r[6],r[7],'Optional','Official' if 'student newspaper' not in r[6] else 'News','Dec 2026' if new else 'Before Dec 2026')
for o in out: o['global']=o.pop('global_')
json.dump(out,open(os.path.join(D,'programs.json'),'w',encoding='utf8'),ensure_ascii=False,indent=0)
cols=['inst','prog','country','region','scope','cat','who','date','year','format','veh','length','eff','badge','cert','cur','topics','note','src','isnew','url','lat','lon']
names=['Institution','Program','Country','Region','Scope','Category','Who it covers','Start (as reported)','Start year','Format','Vehicle (coded)','Length','Effort (coded)','Badge','Certificate','Curriculum','Topics (coded)','Note','Source type','Added Dec 2026','Source URL','Lat (approx)','Lon (approx)']
with open(os.path.join(D,'programs.csv'),'w',newline='',encoding='utf-8-sig') as f:
    w=csv.writer(f); w.writerow(names)
    for o in out: w.writerow(['; '.join(o[c]) if c=='topics' else ('yes' if o[c] is True else 'no' if o[c] is False else '' if o[c] is None else o[c]) for c in cols])
import collections
print(len(out),collections.Counter(o['group'] for o in out),collections.Counter(o['region'] for o in out))
print(sum(o['described'] for o in out),collections.Counter(x for o in out for x in o['topics']))
bad=[(o['id'],k) for o in out for k,v in o.items() if isinstance(v,str) and k!='url' and re.search('[—–]',v)]
print('dash/internal:',bad)
for o in out[:14]: print(o['inst'],'|',o['prog'],'|',o['date'],'|',o['who'],'|',o['length'],'|',o['note'][:90])
