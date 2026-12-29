const clean=v=>String(v??"").replace(/<[^>]*>/g," ").replace(/[\u0000-\u001f]/g," ").replace(/\s+/g," ").trim();
function shorten(v,max){if(v.length<=max)return v;const piece=v.slice(0,max-1);const cut=piece.lastIndexOf(" ");return (cut>max*0.65?piece.slice(0,cut):piece).replace(/[,.!?;: ]+$/,"")+"…";}
const join=(a,b)=>[a,b].filter(Boolean).join(" ");
function sentence(v){const s=clean(v);return s?/[.!?…]$/.test(s)?s:s+".":"";}
export function descriptionSuggestions({mode,record={},products=[],storeName=""}={}){
 const name=shorten(clean(record.name)||clean(storeName)||"our store",75);
 const product=mode==="productSeo";
 const cats=[...new Set((product?[record]:products.filter(p=>p.published!==false&&(!p.publishAt||Date.parse(p.publishAt)<=Date.now()))).flatMap(p=>clean(p.category).split(",").map(x=>x.trim()).filter(x=>x&&x.toLowerCase()!=="general")))].slice(0,3).join(", ");
 const category=shorten(cats,55);
 const detail=product?shorten(clean(record.description||record.details),95):"";
 const store=shorten(clean(storeName),45);
 const item=product?name:category||"our product collection";
 const spec=detail?sentence(detail):"";
 const at=store?" at "+store:"";
 const candidates=product?[
  join("Explore "+name+at+".",join(spec,"View product details and shop online.")),
  join("Shop "+name+at+".",join(spec,"Check current price and availability.")),
  join("Discover "+name+".",join(spec,"Explore product information"+at+".")),
  join(name+" — "+(category||"product information")+".",join(spec,"View details and order online.")),
  join("Find "+name+at+".",join(spec,"Browse specifications and available options.")),
  join("Looking for "+name+"?",join(spec,"See product details"+at+".")),
  join("Browse "+name+at+".",join(spec,"Check product information before ordering.")),
  join("View "+name+".",join(spec,"Explore current pricing and options"+at+".")),
  join("Explore "+name+" online.",join(spec,store?"Available to browse at "+store+".":"View details and availability.")),
  join(name+at+".",join(spec,"Discover product details, price and availability."))
 ]:[
  "Shop "+item+" online at "+name+". Explore our product collection, compare prices and check current availability.",
  "Discover "+item+" at "+name+". Browse our online catalog, explore product details and find what suits your needs.",
  "Explore "+name+" for "+item+". View our latest product listings, prices and available options before placing your order.",
  "Browse "+item+" at "+name+". Find product information, check prices and explore our online store.",
  "Welcome to "+name+". Discover "+item+", browse product details and explore available items in our online catalog.",
  "Find "+item+" online at "+name+". Explore the collection, view product descriptions and compare available options.",
  "Visit "+name+" to browse "+item+". Discover our catalog and check product details, pricing and availability.",
  "Looking for "+item+"? Explore "+name+" online, browse the collection and find products that match your needs.",
  "Explore the online catalog at "+name+". Browse "+item+", view current prices and discover available products.",
  name+" — browse "+item+" online. Explore product information, compare options and check availability before ordering."
 ];
 return [...new Set(candidates.map(v=>shorten(clean(v),160)))].sort((a,b)=>Math.abs(153-a.length)-Math.abs(153-b.length));
}
