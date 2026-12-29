// Recovery telemetry never authorizes publication.
const schema="CREATE TABLE IF NOT EXISTS workspace_recovery_progress(recovery_id TEXT NOT NULL,sequence INTEGER PRIMARY KEY AUTOINCREMENT,phase TEXT NOT NULL,step TEXT NOT NULL,at INTEGER NOT NULL)";
const labels={stage:["Authenticate and reserve","Validate source and revision","Validate candidate integrity","Verify pre-recovery backup","Encrypt isolated candidate","Authenticate candidate read-back","Quarantine candidate"],publish:["Authenticate publication","Verify revision and candidate","Verify external evidence","Validate replacement integrity","Verify tenant pre-publication backup","Prepare atomic writes and undo journal","Reserve atomic publication","Commit tenant replacement","Verify post-publication read-back"]};
async function init(db){await db.prepare(schema).run();}
export async function recoveryCheckpoint(db,id,phase,step){
 if(!labels[phase]?.includes(step))throw Error("Unknown recovery checkpoint");
 try{await init(db);await db.prepare("INSERT INTO workspace_recovery_progress(recovery_id,phase,step,at) VALUES(?,?,?,?)").bind(id,phase,step,Date.now()).run();}catch{}
}
export async function recoveryProgress(db,r){
 let events=[],available=true;
 try{await init(db);events=(await db.prepare("SELECT sequence,phase,step,at FROM workspace_recovery_progress WHERE recovery_id=? ORDER BY sequence DESC LIMIT 100").bind(r.id).all()).results.reverse();}catch{available=false;}
 const phases=Object.entries(labels).map(([phase,steps])=>{
 const start=events.findLastIndex(e=>e.phase===phase&&e.step===steps[0]);const recent=start<0?[]:events.slice(start).filter(e=>e.phase===phase);
 return {phase,steps:steps.map(step=>{const event=recent.findLast(e=>e.step===step);return {step,status:event?"Completed":"Not recorded",at:event?.at??null};})};
 });
 return {status:r.status,createdAt:r.created_at,available,phases,events,preBackup:r.pre_backup||null,error:r.error||""};
}
