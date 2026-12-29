import json,os,subprocess as sp,re,concurrent.futures as cf
def run(*cmd):return sp.check_output(cmd,text=True)
def git(*args):return run('git',*args)
groups=json.load(open('suite/ids.json'))
def resolve(o):
 if not o['s']:
  o['s']=run("gh","api","repos/"+os.environ["GITHUB_REPOSITORY"]+"/actions/runs/"+str(o["r"]),"--jq",".head_sha").strip()
 print('MAP '+str(o['r'])+' '+o['s'],flush=True)
with cf.ThreadPoolExecutor(4) as t:list(t.map(resolve,groups))
shas=sorted(set(o['s'] for o in groups))
assert all(re.fullmatch('[a-f0-9]{40}',s) for s in shas)
sp.check_call(['git','fetch','--no-tags','--depth=2','origin',*shas])
for o in groups:
 s=o['s']; files=git('diff','--name-only',s+'^',s).splitlines()
 wf=[p for p in files if p.startswith('.github/workflows/')]
 scripts=[p for p in files if not p.startswith('.github/')];cmds=[]
 for p in wf:
  w=git('show',s+':'+p)
  cmds.extend(l.strip()[:145] for l in w.splitlines() if re.search(r'\bnode |^\s*(?:cd |python|npm run )',l) and not 'secret' in l.lower())
 print('INV '+json.dumps([o['r'],scripts[:24],cmds[:16],wf[:4]],separators=(',',':')))
