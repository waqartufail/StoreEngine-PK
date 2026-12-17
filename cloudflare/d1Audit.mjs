// Read-only analytics. This command never submits SQL or uses a deployment key.
import {auditUsage} from "./d1Budget.mjs";
try {
 const day=process.argv[2];
 if(day&&!/^\d{4}-\d{2}-\d{2}$/.test(day))throw Error("Expected YYYY-MM-DD");
 const now=day?Date.parse(day+"T00:00:00Z"):Date.now();
 if(day&&(new Date(now).toISOString().slice(0,10)!==day||now>Date.now()))throw Error("Invalid day");
 const report=await auditUsage(process.env,now);
 console.log(JSON.stringify({...report,checkedAt:new Date().toISOString()},null,2));
}catch{
 console.error("D1 usage audit unavailable. Check the UTC date, BUILDZY_D1_ACCOUNT_ID and read-only BUILDZY_D1_ANALYTICS_TOKEN.");
 process.exitCode=1;
}
