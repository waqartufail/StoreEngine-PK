// Atomic recovery history transition and revision verification run inside the D1 batch.
// A guard row is ephemeral and cannot be used to bypass the workspace CAS.
export async function initRecoveryCommitGuard(db){
 await db.prepare("CREATE TABLE IF NOT EXISTS workspace_recovery_commit_guard(id TEXT PRIMARY KEY, expected_revision INTEGER NOT NULL)").run();
 await db.prepare("CREATE TRIGGER IF NOT EXISTS workspace_recovery_commit_guard_insert BEFORE INSERT ON workspace_recovery_commit_guard WHEN NOT EXISTS(SELECT 1 FROM workspace_transactional_recovery WHERE id=NEW.id AND status='Publishing' AND expected_revision=NEW.expected_revision) OR NOT EXISTS(SELECT 1 FROM workspace_meta WHERE id=1 AND revision=NEW.expected_revision) BEGIN SELECT RAISE(ABORT,'recovery_conflict'); END").run();
 await db.prepare("CREATE TRIGGER IF NOT EXISTS workspace_recovery_commit_guard_delete BEFORE DELETE ON workspace_recovery_commit_guard WHEN NOT EXISTS(SELECT 1 FROM workspace_transactional_recovery WHERE id=OLD.id AND status='Restored') OR NOT EXISTS(SELECT 1 FROM workspace_meta WHERE id=1 AND revision=OLD.expected_revision+1) BEGIN SELECT RAISE(ABORT,'recovery_conflict'); END").run();
}
export function recoveryCommitStatements(db,id,revision){
 if(typeof id!=="string"||!id||!Number.isSafeInteger(revision)||revision<0||revision>=Number.MAX_SAFE_INTEGER)throw Object.assign(Error("Invalid recovery commit identity."),{status:409});
 return {before:db.prepare("INSERT INTO workspace_recovery_commit_guard(id,expected_revision) VALUES(?,?)").bind(id,revision),after:db.prepare("DELETE FROM workspace_recovery_commit_guard WHERE id=?").bind(id)};
}
export function recoveryFailureState(outcome){
 if(outcome?.status==="Restored")return "Restored";
 if(outcome?.status==="Publishing")return "Review";
 return "Unknown";
}
