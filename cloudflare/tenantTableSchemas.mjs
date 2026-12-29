// Exact application-owned schemas; never execute DDL supplied by an archive.
const schemas={
 "acquisition_spend": "store_id INTEGER NOT NULL,id TEXT NOT NULL,date TEXT NOT NULL,source TEXT NOT NULL,campaign TEXT NOT NULL,amount INTEGER NOT NULL,note TEXT NOT NULL,PRIMARY KEY(store_id,id)",
 "report_carts": "store_id INTEGER NOT NULL,id TEXT NOT NULL,source TEXT NOT NULL,campaign TEXT NOT NULL,stage TEXT NOT NULL,value INTEGER NOT NULL,firstAt INTEGER NOT NULL,lastAt INTEGER NOT NULL,abandonedAt INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(store_id,id)",
 "accounting_audit": "store_id TEXT NOT NULL,id TEXT NOT NULL,at INTEGER NOT NULL,kind TEXT NOT NULL,status TEXT NOT NULL,detail TEXT NOT NULL,PRIMARY KEY(store_id,id)",
 "report_recovery_acceptance": "store_id TEXT NOT NULL,id TEXT NOT NULL,acceptedAt INTEGER NOT NULL,PRIMARY KEY(store_id,id)",
 "ad_spend_daily": "store_id INTEGER NOT NULL,provider TEXT NOT NULL,account TEXT NOT NULL,date TEXT NOT NULL,currency TEXT NOT NULL,micros INTEGER NOT NULL,observed_at INTEGER NOT NULL,PRIMARY KEY(store_id,provider,account,date)",
 "ad_spend_campaign": "store_id INTEGER NOT NULL,provider TEXT NOT NULL,account TEXT NOT NULL,date TEXT NOT NULL,campaign_id TEXT NOT NULL,campaign_name TEXT NOT NULL,currency TEXT NOT NULL,micros INTEGER NOT NULL,pkr_minor INTEGER,fx_rate REAL,fx_date TEXT,fx_source TEXT,observed_at INTEGER NOT NULL,PRIMARY KEY(store_id,provider,account,date,campaign_id)",
 "ad_spend_snapshots": "store_id INTEGER NOT NULL,provider TEXT NOT NULL,account TEXT NOT NULL,date TEXT NOT NULL,observed_at INTEGER NOT NULL,currency TEXT NOT NULL,fx_ready INTEGER NOT NULL,PRIMARY KEY(store_id,provider,account,date)",
 "ad_spend_history": "store_id INTEGER NOT NULL,id TEXT NOT NULL,provider TEXT NOT NULL,account TEXT NOT NULL,date TEXT NOT NULL,mode TEXT NOT NULL,started_at INTEGER NOT NULL,finished_at INTEGER,status TEXT NOT NULL,campaigns INTEGER NOT NULL DEFAULT 0,error TEXT NOT NULL DEFAULT '',PRIMARY KEY(store_id,id)",
 "search_daily": "store_id INTEGER NOT NULL, day TEXT NOT NULL, term TEXT NOT NULL, searches INTEGER NOT NULL, misses INTEGER NOT NULL, PRIMARY KEY(store_id,day,term)",
 "store_media": "store_id TEXT NOT NULL,id TEXT NOT NULL,name TEXT NOT NULL,created_at TEXT NOT NULL,PRIMARY KEY(store_id,id)",
 "public_media": "id TEXT PRIMARY KEY,mime TEXT NOT NULL,content TEXT NOT NULL",
 "store_fonts": "store_id TEXT NOT NULL,id TEXT NOT NULL,name TEXT NOT NULL,content TEXT NOT NULL,PRIMARY KEY(store_id,id)",
 "account_enum_runs": "store_id INTEGER NOT NULL,channel TEXT NOT NULL,payout_id TEXT NOT NULL,connection TEXT NOT NULL,fingerprint TEXT NOT NULL,run_id TEXT NOT NULL,revision INTEGER NOT NULL,phase TEXT NOT NULL,cursor TEXT,status TEXT NOT NULL,updated_at INTEGER NOT NULL,PRIMARY KEY(store_id,channel,payout_id)",
 "account_enum_rows": "run_id TEXT NOT NULL,scope TEXT NOT NULL,id TEXT NOT NULL,body TEXT NOT NULL,amount TEXT NOT NULL,currency TEXT NOT NULL,PRIMARY KEY(run_id,scope,id)",
 "account_enum_tokens": "run_id TEXT NOT NULL,scope TEXT NOT NULL,token TEXT NOT NULL,PRIMARY KEY(run_id,scope,token)",
 "account_enum_done": "run_id TEXT NOT NULL,scope TEXT NOT NULL,PRIMARY KEY(run_id,scope)",
 "account_enum_verify": "run_id TEXT NOT NULL,scope TEXT NOT NULL,last_id TEXT NOT NULL,sum TEXT NOT NULL,count INTEGER NOT NULL,currency TEXT NOT NULL,PRIMARY KEY(run_id,scope)",
 "design_schedule": "id TEXT PRIMARY KEY,store_id TEXT NOT NULL,due INTEGER NOT NULL,kind TEXT NOT NULL,payload TEXT NOT NULL,status TEXT NOT NULL,created INTEGER NOT NULL,finished INTEGER,error TEXT",
 "marketing_jobs": "id TEXT PRIMARY KEY,store_id TEXT NOT NULL,channel TEXT NOT NULL,recipient TEXT NOT NULL,subject TEXT NOT NULL,message TEXT NOT NULL,due INTEGER NOT NULL,status TEXT NOT NULL,kind TEXT NOT NULL,reference TEXT,error TEXT",
 "marketing_rules": "store_id TEXT PRIMARY KEY,settings TEXT NOT NULL",
 "gsc_keywords": "store_id TEXT PRIMARY KEY,settings TEXT NOT NULL",
 "marketplace_oauth_revocation_history": "store_id TEXT NOT NULL,channel TEXT NOT NULL,event_id TEXT NOT NULL,status TEXT NOT NULL,created_at TEXT NOT NULL,PRIMARY KEY(store_id,channel,event_id)"
};
export const restorableTenantTables=new Set(Object.keys(schemas));
export function tenantTableColumns(name){if(!Object.hasOwn(schemas,name))return null;return schemas[name].split(",").map(x=>x.trim().match(/^([a-z_][a-z0-9_]*)\s+(?:TEXT|INTEGER|REAL)\b/i)?.[1]).filter(Boolean); }
// Certification progress, issuance/revocation history and email delivery state stay current during commerce recovery. Restoring old rows could reissue revoked credentials or resend mail.
export const preservedTenantTables=new Set(["manual_guide_progress","certification_registry","certification_email_outbox","workspace_tenant_backup_policy","tenant_maintenance","tenant_operation_lease","auth_sessions","public_api_policy","public_api_keys","public_api_audit","developer_apps","developer_app_audit","developer_refresh_grants","developer_callbacks","app_market_listings","app_market_installs","app_market_reviews","app_market_history","app_market_payment_details","app_market_settlements","app_market_billing","app_market_publishers","app_market_test_destinations","app_market_test_transfers","app_market_subscription_plans","app_market_provider_subscriptions","app_market_subscription_events","app_market_live_receipts","app_market_live_destinations","app_market_live_payouts","app_market_entitlements","app_market_renewals","ai_center_policy","ai_center_usage","ai_design_usage","ai_shopper_policy","ai_support_policy","outbound_webhooks","webhook_deliveries","webhook_attempts","mobile_push_devices","admin_presence","user_presence","user_activity_history","customer_google_handoff","portal_mfa_challenge","portal_audit","portal_audit_v2","analytics_sessions","marketplace_read_credentials","marketplace_connections","marketplace_webhook_identity","marketplace_oauth_pending","marketplace_oauth_discovery","marketplace_oauth_revocations","ad_spend_connections","gsc_credentials","supplier_api_credentials","merchant_channel_google","recovery_reconciliation_checks","workspace_backup_history","workspace_restore_history","workspace_transactional_recovery","workspace_recovery_commit_guard","workspace_tenant_external_recovery","workspace_recovery_undo","workspace_recovery_undo_rows","workspace_recovery_rollback_guard"]);
export const derivedTenantTables=new Set(["account_enum_scheduler","entity_read_ready","product_read_rows","order_read_rows","customer_read_rows","channel_maintenance_cursor","account_enumeration_cursor","marketing_workflow_cursor","commerce_maintenance_cursor","partition_directory","partition_slugs"]);
export const tableOnlyId=id=>typeof id==="string"&&/^tables-[a-f0-9-]{36}$/.test(id);
export function recoveryConfirmation(id,storeId,action){return action.toUpperCase()+"-"+(tableOnlyId(id)?"TABLES":"TRANSACTIONS")+"-"+storeId;}
export function prepareTenantSchemas(db,archive,live){
 const tables={...live.tables},statements=[],needed=new Set(Object.keys(archive.tables||{}).filter(n=>restorableTenantTables.has(n)));
 if(needed.has("store_media"))needed.add("public_media");
 if([...needed].some(n=>n.startsWith("account_enum_")))for(const n of restorableTenantTables)if(n.startsWith("account_enum_"))needed.add(n);
 for(const name of needed){if(Array.isArray(tables[name]))continue;
 if(!(archive.tables[name]||[]).length&&name!=="public_media"&&!name.startsWith("account_enum_"))continue;
 if((live.unclassified||[]).includes(name)&&name!=="public_media")throw Object.assign(Error("Existing tenant table has incompatible ownership: "+name),{status:409});
 statements.push(db.prepare("CREATE TABLE IF NOT EXISTS "+name+" ("+schemas[name]+")"));tables[name]=[];
 }
 return {live:{...live,tables},statements};
}

// Do not serialize or rewrite logical workspace data for a table-only recovery.
// The existing recovery trigger verifies reservation + revision at both ends.
export async function commitIndependentTables(db,revision,extra,history,guard){
 if(!Number.isSafeInteger(revision)||revision<0||!guard?.before||!guard?.after||!history||!Array.isArray(extra)||extra.length>40)throw Object.assign(Error("Invalid independent recovery batch."),{status:409});
 return db.batch([guard.before,db.prepare("UPDATE workspace_meta SET revision=revision+1,write_token=? WHERE id=1 AND revision=?").bind(crypto.randomUUID(),revision),...extra,history,guard.after]);
}

export function assertTenantTableCoverage(archive){for(const name of Object.keys(archive?.tables||{}))if(!restorableTenantTables.has(name)&&!preservedTenantTables.has(name)&&!derivedTenantTables.has(name))throw Object.assign(Error("Tenant table has no reviewed recovery policy: "+name),{status:409});}
