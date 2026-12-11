// Tenant-local regularized regression; no external training service or customer features.
const DAY=86400000,round=n=>Math.round(n*100)/100,valid=new Set(["Confirmed","Processing","Shipped","Delivered"]);
const nonnegative=x=>Number.isFinite(x)?Math.max(0,x):0;
const mean=x=>x.reduce((a,b)=>a+b,0)/Math.max(1,x.length);
const features=(i,epoch,n)=>[1,(i-n/2)/Math.max(n,1),...Array.from({length:6},(_,k)=>new Date(epoch+i*DAY).getUTCDay()===k?1:0)];
function fit(y,epoch){
 const n=y.length,p=8,A=Array.from({length:p},()=>Array(p+1).fill(0));
 for(let i=0;i<n;i++){const x=features(i,epoch,n);for(let j=0;j<p;j++){for(let k=0;k<p;k++)A[j][k]+=x[j]*x[k];A[j][p]+=x[j]*y[i];}}
 for(let j=1;j<p;j++)A[j][j]+=2;
 for(let j=0;j<p;j++){let k=j;for(let l=j+1;l<p;l++)if(Math.abs(A[l][j])>Math.abs(A[k][j]))k=l;[A[j],A[k]]=[A[k],A[j]];const divisor=A[j][j];if(!Number.isFinite(divisor)||Math.abs(divisor)<1e-9)return null;for(let c=j;c<=p;c++)A[j][c]/=divisor;for(let l=0;l<p;l++)if(l!==j){const f=A[l][j];for(let c=j;c<=p;c++)A[l][c]-=f*A[j][c];}}
 const beta=A.map(row=>row[p]);return i=>nonnegative(features(i,epoch,n).reduce((sum,v,j)=>sum+v*beta[j],0));
}
const predict=(f,from,n)=>Array.from({length:n},(_,i)=>f(from+i));
const error=(actual,pred)=>actual.map((v,i)=>Math.abs(v-pred[i]));
const metrics=(actual,pred)=>{const e=error(actual,pred),total=actual.reduce((a,b)=>a+b,0);return {mae:round(mean(e)),wape:total>0?round(100*e.reduce((a,b)=>a+b,0)/total):null};};
function model(y,epoch,horizon){
 const holdout=14,n=y.length,train=y.slice(0,-holdout),actual=y.slice(-holdout),base=mean(train.slice(-28)),f=fit(train,epoch),ml=f?predict(f,train.length,holdout):Array(holdout).fill(base),baseline=Array(holdout).fill(base);
 const mlError=mean(error(actual,ml)),baseError=mean(error(actual,baseline)),useML=!!f&&mlError<baseError*0.99;
 const refit=useML?fit(y,epoch):null,point=refit?predict(refit,n,horizon):Array(horizon).fill(mean(y.slice(-28)));
 const validation=useML&&refit?ml:baseline,residuals=error(actual,validation).sort((a,b)=>a-b),width=residuals[Math.min(residuals.length-1,Math.ceil(residuals.length*0.9)-1)];
 return {method:useML&&refit?"ridge-regression":"28-day-mean",trained:!!f,selectedML:!!refit,validation:{days:holdout,ml:metrics(actual,ml),baseline:metrics(actual,baseline),actual:actual.map(round),predicted:validation.map(round)},forecast:point.map((v,i)=>({date:new Date(epoch+(n+i)*DAY).toISOString().slice(0,10),value:round(v),low:round(Math.max(0,v-width)),high:round(v+width)})),total:round(point.reduce((a,b)=>a+b,0)),band:"Illustrative per-day residual range from 14-day holdout; not a calibrated confidence interval."};
}
export function trainSalesForecast(shop,horizon=14,now=Date.now()){
 if(![7,14,30].includes(horizon))throw Object.assign(Error("Select 7, 14 or 30 forecast days."),{status:400});
 const end=Math.floor(now/DAY)*DAY,created=Date.parse(shop.createdAt),orders=shop.orders||[];
 let earliest=Infinity;for(const o of orders){const t=Date.parse(o.createdAt);if(Number.isFinite(t)&&t<end)earliest=Math.min(earliest,t);}
 // Start on first full observed day; never assume history before the store exists.
 const observed=Number.isFinite(created)?created:earliest,epoch=Math.max(end-180*DAY,Math.ceil(observed/DAY)*DAY),days=Math.floor((end-epoch)/DAY);
 if(!Number.isFinite(days)||days<84)return {available:false,days:Math.max(0,Number.isFinite(days)?days:0),minimumDays:84,reason:"At least 84 complete observed UTC days are required."};
 const counts=Array(days).fill(0),values=Array(days).fill(0);
 for(const o of orders){const at=Date.parse(o.createdAt);if(!Number.isFinite(at)||at<epoch||at>=end||!valid.has(o.status)||(!o.isCod&&!o.paymentVerified))continue;const i=Math.floor((at-epoch)/DAY);counts[i]++;values[i]+=typeof o.total==="number"?nonnegative(o.total):0;}
 const total=counts.reduce((a,b)=>a+b,0),nonzero=counts.filter(x=>x>0).length;if(total<30||nonzero<14||counts.slice(0,-14).reduce((a,b)=>a+b,0)<20)return {available:false,days,minimumDays:84,reason:"At least 30 eligible orders across 14 selling days, including 20 training orders, are required."};
 return {available:true,days,horizon,trainedAt:new Date(now).toISOString(),from:new Date(epoch).toISOString().slice(0,10),through:new Date(end-DAY).toISOString().slice(0,10),orders:model(counts,epoch,horizon),orderValue:model(values,epoch,horizon),history:counts.map((v,i)=>({date:new Date(epoch+i*DAY).toISOString().slice(0,10),orders:v,orderValue:round(values[i])})),method:"Regularized regression fitted to daily trend and weekday features; 14-day chronological holdout, baseline selection, then refit on full history. Gross eligible order value, not net revenue. No customer data or external model."};
}
