from pathlib import Path
import subprocess as sp,os,sys,re,shutil,json,tempfile,concurrent.futures as cf,threading,time
root=Path.cwd()
base='75b9a050ae239bd7158bba8bb7305348f58a2674'
groups=json.load(open('suite/manifest.json'))
shard=int(sys.argv[2]);groups=[o for o in groups if o['shard']==shard]
def git(*args):return sp.check_output(['git',*args])
if sys.argv[1]=='prepare':
 assert git('rev-parse','HEAD^').decode().strip()==base if (root/'.git/shallow').exists() else True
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
   dest.write_text(src)
  for k,(f,args,isfe) in enumerate(o['tasks']):
   work=d
   (d/'firebase.json').write_text('{"emulators":{"auth":{"host":"127.0.0.1","port":9099},"ui":{"enabled":false}}}')
   cmd=[str(root/'suite/auth/node_modules/.bin/firebase'),'emulators:exec','--only','auth','--project','demo-buildzy-qa','node '+f]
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
    err=re.sub(r'\x1b\[[0-9;]*m','',res.stderr);log("EMU",res.stdout[-330:],res.stderr[-210:]);reason=next((l for l in err.splitlines() if re.search('Error|Timeout|failed|not found',l,re.I)),err[-95:])
    log('DIAG',i,f,res.returncode,cnt,reason[:155],','.join(l.split(' ')[0][:32] for l in res.stdout.splitlines()[-3:]))
  for cid in sorted(want):
   row=seen.get(cid,dict(id=cid,status='No result',detail='Harness did not return individual evidence',group=i))
   log('PROW',json.dumps(row,separators=(',',':'),ensure_ascii=True))
  log('DONE',i,len(want),len(seen),round(time.time()-start))
def safe(o):
 try:one(o)
 except Exception as e:log('HARNESS',o['i'],str(e)[:181])
with cf.ThreadPoolExecutor(1) as pool:list(pool.map(safe,groups))
