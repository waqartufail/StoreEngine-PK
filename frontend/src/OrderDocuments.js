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
export function invoicePdf(order,brand){
 const lines=[brand.name,"ORDER INVOICE #"+order.id,"Date: "+new Date(order.createdAt).toLocaleDateString("en-GB"),"Status: "+order.status+" | Payment: "+order.paymentMethod,"Customer: "+order.customerName,"Phone: "+order.phone,"Delivery: "+order.address+", "+order.city,"","ITEMS",...order.items.flatMap(i=>[i.productName,"Qty "+i.quantity+" x "+cash(i.unitPrice)+" = "+cash(i.quantity*i.unitPrice)]),"","Subtotal: "+cash(order.subtotal),"Discount: "+cash((order.couponDiscount||0)+(order.newsletterDiscount||0)),"Shipping: "+cash(order.shipping),"TOTAL: "+cash(order.total),"Recorded refunds: "+cash((order.refunds||[]).reduce((n,r)=>n+r.amount,0)),"","Order invoice; not proof of payment or a statutory tax invoice."].flatMap(s=>wrap(s));
 const pages=[];for(let i=0;i<lines.length;i+=45)pages.push(lines.slice(i,i+45));
 const objects=["<< /Type /Catalog /Pages 2 0 R >>","", "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"];
 const kids=[];
 for(let i=0;i<pages.length;i++){
  const id=objects.length+1; kids.push(id+" 0 R");
  const stream="BT /F1 11 Tf 48 790 Td 16 TL\n"+pages[i].map((s,j)=>(j?"T* ":"")+"("+literal(s)+") Tj").join("\n")+"\nET";
  objects.push("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents "+(id+1)+" 0 R >>","<< /Length "+stream.length+" >>\nstream\n"+stream+"\nendstream");
 }
 objects[1]="<< /Type /Pages /Count "+kids.length+" /Kids ["+kids.join(" ")+"] >>";
 let pdf="%PDF-1.4\n",offsets=[0];objects.forEach((s,i)=>{offsets.push(pdf.length);pdf+=(i+1)+" 0 obj\n"+s+"\nendobj\n";});const start=pdf.length;
 pdf+="xref\n0 "+offsets.length+"\n0000000000 65535 f \n"+offsets.slice(1).map(n=>String(n).padStart(10,"0")+" 00000 n \n").join("")+"trailer\n<< /Size "+offsets.length+" /Root 1 0 R >>\nstartxref\n"+start+"\n%%EOF\n";
 return new Blob([pdf],{type:"application/pdf"});
}
export function downloadInvoice(order,brand){const url=URL.createObjectURL(invoicePdf(order,brand)),a=document.createElement("a");a.href=url;a.download="invoice-"+order.id+".pdf";a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);}
export function printOrderDocument(order,brand,label=false){
 const w=window.open("","_blank","width=850,height=900");
 if(!w)throw Error("Allow popups to print.");
 w.opener=null;const d=w.document;d.title=(label?"Shipping label":"Invoice")+" #"+order.id;
 const style=d.createElement("style");style.textContent="body{font:16px Arial;color:#111;margin:12mm}h1{font-size:24px}p{margin:8px 0;overflow-wrap:anywhere}hr{border:0;border-top:1px solid #aaa} @page{size:"+(label?"100mm 150mm":"A4")+";margin:5mm} @media print{body{margin:0}}";d.head.append(style);
 const add=(tag,text)=>{const el=d.createElement(tag);el.textContent=text;d.body.append(el);};
 add("h1",brand.name);add("h2",(label?"SHIPPING LABEL":"ORDER INVOICE")+" #"+order.id);
 add("p",new Date(order.createdAt).toLocaleString());add("h3","Deliver to");add("p",order.customerName);add("p",order.phone);add("p",order.address);add("p",order.city);d.body.append(d.createElement("hr"));
 if(label){add("p","Courier: "+(order.courier||"Unassigned"));add("p","Tracking: "+(order.tracking||"Not assigned"));add("h2",order.isCod?"COD order: "+cash(order.total):"Online payment — "+(order.paymentVerified?"verified":"unverified"));add("p","Weight: "+(order.weightKg||0)+" kg");add("p","Merchant label — not an official courier waybill.");}
 else{for(const i of order.items)add("p",i.productName+" × "+i.quantity+" — "+cash(i.unitPrice*i.quantity));add("p","Subtotal: "+cash(order.subtotal));add("p","Discount: "+cash((order.couponDiscount||0)+(order.newsletterDiscount||0)));add("p","Shipping: "+cash(order.shipping));add("h2","Total: "+cash(order.total));add("p","Recorded refunds: "+cash((order.refunds||[]).reduce((n,r)=>n+r.amount,0)));add("p","Order invoice; not proof of payment or statutory tax invoice.");}
 w.focus();w.print();
}
