// PDF uses standard Helvetica. Unsupported characters are explicitly transliterated
// or replaced; browser print provides a Unicode-capable alternative.
const ascii=s=>String(s??"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^\x20-\x7e]/g,"?");
const literal=s=>ascii(s).replace(/([\\()])/g,"\\$1");
const cash=n=>"PKR "+Number(n||0).toFixed(2);
function wrap(value,max=85){
 const text=String(value??"").replace(/\s+/g," ").trim(),lines=[];
 for(let i=0;i<text.length;){let end=Math.min(text.length,i+max);if(end<text.length){const space=text.lastIndexOf(" ",end);if(space>i)end=space;}lines.push(text.slice(i,end));i=end;while(text[i]===" ")i++;}
 return lines.length?lines:[""];
}
const recipient=o=>"To: Mr/Miss "+String(o.customerName||"");
const origin=(o,config)=>o.shippedCity||o.shipFromCity||(o.fulfillment==="pickup"?"Local pickup":config?.shipping?.homeCity?config.shipping.homeCity:"Not recorded");
const destination=o=>[o.address,o.city].filter(Boolean).join(", ");
export const totals=o=>[["Subtotal",cash(o.subtotal)],["Coupon / newsletter discount",cash(Number(o.couponDiscount||0)+Number(o.newsletterDiscount||0))],...(Number(o.loyaltyDiscount)?[["Loyalty discount",cash(o.loyaltyDiscount)],["Points redeemed",String(o.loyaltyPoints||0)]]:[]),["Shipping",cash(o.shipping)],...(Number(o.tax)?[["Tax",cash(o.tax)]]:[]),["Total",cash(o.total)],...(Number(o.giftCardAmount)?[["Gift card paid",cash(o.giftCardAmount)],["Balance due",cash(Math.max(0,o.total-o.giftCardAmount))]]:[]),...(o.refunds?.length?[["Recorded refunds",cash(o.refunds.reduce((n,r)=>n+r.amount,0))]]:[])];
export function invoicePdf(order,brand,config){
 const pages=[];let commands=[],y=790;
 const txt=(v,x,yy,size=11)=>commands.push("BT /F1 "+size+" Tf 1 0 0 1 "+x+" "+yy+" Tm ("+literal(v)+") Tj ET");
 const line=(x1,y1,x2,y2)=>commands.push("0.5 w "+x1+" "+y1+" m "+x2+" "+y2+" l S");
 const width=(v,size)=>[...ascii(v)].reduce((n,c)=>n+(" ilI.,:;!|\u0027".includes(c)?.25:"MW@%".includes(c)?.85:/[A-Z]/.test(c)?.67:.53),0)*size;
 const right=(v,x,yy,size=11)=>txt(v,Math.max(45,x-width(v,size)),yy,size);
 const center=(v,yy,size)=>txt(v,Math.max(45,(595-width(v,size))/2),yy,size);
 function header(){center(ascii(brand.name).slice(0,65),y,18);y-=25;center("ORDER INVOICE #"+order.id,y,13);y-=25;txt("Date: "+new Date(order.createdAt).toLocaleDateString("en-GB"),45,y);y-=22;for(const [i,l] of wrap(recipient(order),85).entries()){txt(l,45,y);line(i===0?45+width("To: Mr/Miss ",11):45,y-3,Math.min(550,45+width(l,11)),y-3);y-=17;}for(const v of ["Phone: "+(order.phone||""),"From: "+origin(order,config),"Destination: "+destination(order)])for(const l of wrap(v,85)){txt(l,45,y);y-=16;}y-=12;}
 const cols=[45,92,312,402,450,550];
 function tableHeader(){const top=y;line(45,y,550,y);y-=18;["Sr #","Items","Price","Qty","Amount"].forEach((v,i)=>txt(v,cols[i]+5,y,10));y-=7;line(45,y,550,y);for(const x of cols)line(x,top,x,y);y-=15;}
 function nextPage(){pages.push(commands.join("\n"));commands=[];y=790;header();tableHeader();}
 header();tableHeader();
 for(const [i,item] of order.items.entries()){const names=wrap(item.productName,34);const height=Math.max(25,names.length*14+10);if(y-height<85)nextPage();txt(String(i+1),50,y,10);names.forEach((v,j)=>txt(v,97,y-j*14,10));right(cash(item.unitPrice),398,y,10);right(String(item.quantity),445,y,10);right(cash(item.unitPrice*item.quantity),545,y,10);const top=y+15;y-=height;line(45,y+15,550,y+15);for(const x of cols)line(x,top,x,y+15);}
 const summary=totals(order);if(y-summary.length*20<70){pages.push(commands.join("\n"));commands=[];y=790;header();}
 y-=12;for(const [label,value] of summary){txt(label,340,y,label==="Total"?13:11);right(value,550,y,label==="Total"?13:11);y-=22;}
 if(y<55){pages.push(commands.join("\n"));commands=[];y=790;}txt("Order invoice; not proof of payment or a statutory tax invoice.",45,y-12,9);pages.push(commands.join("\n"));
 const objects=["<< /Type /Catalog /Pages 2 0 R >>","","<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"],kids=[];
 for(const stream of pages){const id=objects.length+1;kids.push(id+" 0 R");objects.push("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents "+(id+1)+" 0 R >>","<< /Length "+stream.length+" >>\nstream\n"+stream+"\nendstream");}
 objects[1]="<< /Type /Pages /Count "+kids.length+" /Kids ["+kids.join(" ")+"] >>";
 let pdf="%PDF-1.4\n",offsets=[0];objects.forEach((v,i)=>{offsets.push(pdf.length);pdf+=(i+1)+" 0 obj\n"+v+"\nendobj\n";});const start=pdf.length;pdf+="xref\n0 "+offsets.length+"\n0000000000 65535 f \n"+offsets.slice(1).map(n=>String(n).padStart(10,"0")+" 00000 n \n").join("")+"trailer\n<< /Size "+offsets.length+" /Root 1 0 R >>\nstartxref\n"+start+"\n%%EOF\n";return new Blob([pdf],{type:"application/pdf"});
}
export function downloadInvoice(order,brand,config){const url=URL.createObjectURL(invoicePdf(order,brand,config)),a=document.createElement("a");a.href=url;a.download="invoice-"+order.id+".pdf";a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);}
export function printOrderDocument(order,brand,label=false,config){
 const w=window.open("","_blank","width=850,height=900");if(!w)throw Error("Allow popups to print.");w.opener=null;const d=w.document;d.title=(label?"Shipping label":"Invoice")+" #"+order.id;
 const style=d.createElement("style");style.textContent="body{font:"+(label?"11":"14")+"px Arial;color:#111;margin:12mm}h1,h2{text-align:center;margin:8px 0}h1{font-size:"+(label?"18":"24")+"px}h2{font-size:15px}p{margin:7px 0;overflow-wrap:anywhere}table{border-collapse:collapse;width:100%;margin:14px 0;table-layout:fixed}th,td{border:1px solid #aaa;padding:6px;overflow-wrap:anywhere;text-align:left}th:first-child{width:9%}th:nth-child(2){width:35%}td:nth-child(n+3),th:nth-child(n+3){text-align:right}thead{display:table-header-group}tr{break-inside:avoid}.totals{margin-left:auto;width:"+(label?"90":"46")+"%;break-inside:avoid}.totalRow{display:flex;justify-content:space-between;gap:8px;margin:7px 0}.totalRow:last-child{font-weight:bold}.recipient{text-decoration:underline} @page{size:"+(label?"100mm 150mm":"A4")+";margin:5mm} @media print{body{margin:0}}";d.head.append(style);
 const add=(tag,text,parent=d.body,cls)=>{const el=d.createElement(tag);el.textContent=text;if(cls)el.className=cls;parent.append(el);return el;};
 add("h1",brand.name);add("h2",(label?"SHIPPING BILL":"ORDER INVOICE")+" #"+order.id);add("p",new Date(order.createdAt).toLocaleString());const to=add("p","To: Mr/Miss ");add("span",order.customerName||"",to,"recipient");add("p","Phone: "+(order.phone||""));add("p","From: "+origin(order,config));add("p","Destination: "+destination(order));
 const table=add("table",""),head=add("thead","",table),hr=add("tr","",head);["Sr #","Items","Price","Qty","Amount"].forEach(v=>add("th",v,hr));const body=add("tbody","",table);
 order.items.forEach((i,n)=>{const tr=add("tr","",body);[n+1,i.productName,cash(i.unitPrice),i.quantity,cash(i.unitPrice*i.quantity)].forEach(v=>add("td",v,tr));});
 const summary=add("div","",d.body,"totals");for(const [k,v] of totals(order)){const row=add("div","",summary,"totalRow");add("span",k,row);add("span",v,row);}
 if(label){add("p","Courier: "+(order.courier||"Unassigned"));add("p","Tracking: "+(order.tracking||"Not assigned"));add("p",order.isCod?"COD order: "+cash(order.total):"Online payment — "+(order.paymentVerified?"verified":"unverified"));add("p","Weight: "+(order.weightKg||0)+" kg");add("p","Merchant shipping bill — not an official courier waybill.");}else add("p","Order invoice; not proof of payment or statutory tax invoice.");
 w.focus();w.print();
}
