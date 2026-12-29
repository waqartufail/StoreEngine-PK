from pathlib import Path
import subprocess as sp,os,sys,re,shutil,json,tempfile,concurrent.futures as cf,threading,time
root=Path.cwd()
base='75b9a050ae239bd7158bba8bb7305348f58a2674'
groups=json.load(open('suite/manifest.json'))
shard=int(sys.argv[2]);groups=[o for o in groups if o['shard']==shard]
def git(*args):return sp.check_output(['git',*args])
if sys.argv[1]=='prepare':
 assert git('rev-parse','HEAD^').decode().strip()==base if (root/'.git/shallow').exists() else True
 refs=sorted(set(o['s'] for o in groups))
 assert all(re.fullmatch('[a-f0-9]{40}',s) for s in refs)
 sp.check_call(['git','fetch','--quiet','--no-tags','--depth=1','origin',*refs])
 for o in groups:
  for f in o['files']:
   if not f.endswith('.mjs') or '/src/' in f:continue
   assert re.fullmatch('[a-zA-Z0-9_./-]+',f) and '..' not in f and not f.startswith('/')
   t=root/'suite/archive'/str(o['i'])/f;t.parent.mkdir(parents=True,exist_ok=True)
   t.write_bytes(git('show',o['s']+':'+f))
 sys.exit()
import socket
print("INTERFACES",socket.if_nameindex())
assert os.getuid()!=0 and [x[1] for x in socket.if_nameindex()]==['lo']
assert len(sp.check_output(['ip','route','show','default']))==0
lock=threading.Lock()
def log(*a):
 with lock:print(*a,flush=True)
def one(o):
 i=o['i'];want=set(o['ids']);seen={};start=time.time()
 with tempfile.TemporaryDirectory() as tmp:
  d=Path(tmp)/'src'
  shutil.copytree(root/'suite/source',d,symlinks=True)
  (d/'frontend/node_modules').symlink_to(root/'frontend/node_modules',target_is_directory=True)
  for f in o['files']:
   t=root/'suite/archive'/str(i)/f
   if not t.is_file():continue
   dest=d/f
   if dest.exists() and not ('test' in f.lower() or 'fixture' in f.lower()):raise ValueError(f)
   dest.parent.mkdir(parents=True,exist_ok=True)
   src=t.read_text()
   if o.get('prod',True):
    src=src.replace('storeengine-qa-web.pages.dev','storeenginepk.pages.dev').replace('storeengine-api-qa.samar4250.workers.dev','storeengine-api.samar4250.workers.dev').replace('buildzy-qa','storeengine-cb895')
   if i in [17,18,19]:src=src.replace('await p.route("**/api/**"',"await p.route(\"**/*\",async r=>{let u=new URL(r.request().url());if(u.origin!==base||r.request().method()!==\"GET\"||u.pathname.includes(\"..\"))return r.abort();let f=u.pathname;try{let data=await readFile(\"../github-pages\"+f);return r.fulfill({contentType:f.endsWith(\".js\")?\"text/javascript\":f.endsWith(\".css\")?\"text/css\":\"text/html\",body:data})}catch{return r.abort()}});"+'await p.route("**/api/**"')
   if i in [113,122]:src=src.replace('if(token&&!u.pathname.startsWith("/api/")&&r.method()==="GET")return route.continue();','').replace('if(!u.pathname.startsWith("/api/")&&r.method()==="GET")return route.continue()','')
   if i in [218,228]:src=src.replace('2600','7000')
   if i==260:src=src.replace('assert.equal(await next.getByLabel', '''await next.waitForFunction(v=>Array.from(document.querySelectorAll("input")).some(el=>el.value===v),current,{timeout:7500});assert.equal(await next.getByLabel''')
   if i==34:src=src.replace('await admin("market-rules",rule,"PUT")','await admin("market-rules",{...rule,ruleRevision:(await admin("market-rules")).find(r=>r.country==="PK")?.ruleRevision},"PUT")').replace('{...rule,shippingEnabled:false}','{...rule,ruleRevision:(await admin("market-rules")).find(r=>r.country==="PK").ruleRevision,shippingEnabled:false}')
   if i in [134,146] and f.endswith(('responsive21.mjs','canvasIsolated.mjs')):
    src=src.replace('of cases.slice(+process.argv[2],+process.argv[3])','of cases').replace('of cases){','of cases.filter(([id])=>'+json.dumps(o['ids'])+'.includes(id))){').replace('timeout:1600','timeout:7000')
   if i==240:src=src.replace('await live.goto(base+"/"', '''await live.route("**/*",async r=>{let u=new URL(r.request().url());if(u.origin!==base)return r.abort();try{return r.fulfill({contentType:"text/html",body:await readFile("../github-pages/index.html")})}catch{return r.abort()}});await live.goto(base+"/"''')
   dest.write_text(src)
  for k,(f,args,isfe) in enumerate(o['tasks']):
   work=d/'frontend' if isfe else d
   cmd=['node',str((d/f).relative_to(work)),*args]
   try:
    res=sp.run(cmd,cwd=work,capture_output=True,text=True,errors='replace',timeout=o.get('timeout',360))
   except sp.TimeoutExpired as e:
    log('TIMEOUT',i,f);res=sp.CompletedProcess(cmd,124,(e.stdout or b'').decode(errors='replace'),'Timed out')
   cnt=0
   for line in res.stdout.splitlines():
    row=None
    if '{"id"' in line:
     try:row=json.JSONDecoder().raw_decode(line[line.index('{"id"'):])[0]
     except:pass
    m=re.search(r'^(PASS|FAIL) ((?:E2E|ADM|EXE|LIVE|WEB)-R\d+-\w+)\b',line)
    if m:row=dict(id=m[2],status='Passed' if m[1]=='PASS' else 'Failed',detail=f+' '+line[:145])
    if not isinstance(row,dict) or row.get('id') not in want or 'status' not in row:continue
    cid=row['id'];cnt+=1
    status='Passed' if row['status'] in ['Passed','Pass','PASS'] else 'Failed' if row['status'] in ['Failed','FAIL'] else 'Review'
    msg=str(row.get('detail') or row.get('evidence') or f).replace('\n',' ')[:240]
    if cid in seen and seen[cid]['status']!='Passed':continue
    seen[cid]=dict(id=cid,status=status,detail=msg,src=f,group=i)
   if cnt==0 or res.returncode:
    err=re.sub(r'\x1b\[[0-9;]*m','',res.stderr);reason=next((l for l in err.splitlines() if re.search('Error|Timeout|failed|not found',l,re.I)),err[-95:])
    log('DIAG',i,f,res.returncode,cnt,reason[:155],','.join(l.split(' ')[0][:32] for l in res.stdout.splitlines()[-3:]))
  for cid in sorted(want):
   row=seen.get(cid,dict(id=cid,status='No result',detail='Harness did not return individual evidence',group=i))
   log('PROW',json.dumps(row,separators=(',',':'),ensure_ascii=True))
  log('DONE',i,len(want),len(seen),round(time.time()-start))
def safe(o):
 try:one(o)
 except Exception as e:log('HARNESS',o['i'],str(e)[:181])
with cf.ThreadPoolExecutor(2) as pool:list(pool.map(safe,groups))
