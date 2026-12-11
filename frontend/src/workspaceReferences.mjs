// Public, manually reviewed design patterns. No merchant URL is fetched by Help.
const sephora={
 id:"sephora",name:"Sephora-inspired beauty storefront",
 hosts:["sephora.com","www.sephora.com"],
 sources:[
  {title:"Sephora storefront",url:"https://www.sephora.com/"},
  {title:"Sephora product listing examples",url:"https://www.sephora.com/shop/exclusive-products"},
 ],
 guidance:[
  ["Header and category navigation","Open Launch Studio → Buildzy Canvas → Launch Studio and choose Home. In the header, use your own logo, put Search beside it, and keep Sign In, Wishlist and Bag easy to find. In Store menu, arrange categories such as Makeup, Skin Care and Fragrance; choose the wide category dropdown layout if you want groups of links."],
  ["Announcement and hero","Add an Announcement bar for one store offer and choose Home as a visible page. Add a Hero banner and use the Section layout tiles to put a campaign image beside a headline and a Shop now button. Use your own artwork and write your own copy."],
  ["Category discovery","Add Shopping tiles beneath the hero. Give each tile an image and link it to a real category or campaign destination."],
  ["Product shelves","Add one Product Shelf for New Arrivals and another for a collection like Best Sellers. For the second shelf, tag the products in Product Addition or Inventory tools and set Products to show → Product tag. Set Maximum products and choose the Desktop/Mobile columns."],
  ["Quick Look and badges","Select a product card. Under Quick Look design, choose On hover on desktop and the Glass style. In Product-card badges, add a label such as Limited Edition and target the matching product tag. Use the shelf’s Promotion controls if you want a consistent ribbon across the entire shelf."],
  ["Preview the shopping journey","Try Search, category navigation and Quick Look on desktop and mobile. Use Save draft if you want to keep editing; use Publish design only when the layout is ready."],
 ],
 roman:[
  ["Header aur categories","Launch Studio → Buildzy Canvas → Launch Studio kholein aur Home select karein. Logo ke paas Search rakhein aur Sign In, Wishlist aur Bag nazar aane dein. Store menu mein Makeup, Skin Care aur Fragrance categories add karein. Grouped links ke liye wide dropdown layout try karein."],
  ["Announcement aur hero","Announcement bar mein apni offer likhein aur Home par enable karein. Hero banner → Section layout se apni image, heading aur Shop now button side by side rakhein."],
  ["Category tiles","Hero ke neeche Shopping tiles add karein. Har tile mein apni image aur actual category ya campaign ka link dein."],
  ["Product shelves","New Arrivals ke liye Product Shelf add karein. Best Sellers ke liye products ko tag dein aur dusre shelf mein Products to show → Product tag select karein. Maximum products aur Desktop/Mobile columns set karein."],
  ["Quick Look aur badges","Product card → Quick Look design mein On hover on desktop aur Glass style select karein. Product-card badges mein Limited Edition ko matching product tag se link karein. Puri shelf ke liye Product Shelf → Promotion mein ribbon set karein."],
  ["Preview aur publish","Desktop aur Mobile par Search, categories aur Quick Look test karein. Baad mein edit karna ho to Save draft; store live update karna ho to Publish design."],
 ],
};
const refs=[sephora];
export const cleanReferenceInput=s=>String(s).replace(/\\([.:/])/g,"$1");
const urlTokens=/\bhttps?:\/\/[^\s<>"')\]]+/gi;
function publicHost(raw){
 try{
  const url=new URL(raw.replace(/[.,;!?]+$/,"")),h=url.hostname.toLowerCase();
  return !url.username&&!url.password&&!url.port&&/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/.test(h)&&!/(?:^|\.)(localhost|internal|local|test|example|home|invalid|onion)$/.test(h)?h:null;
 }catch{return null;}
}
export function helpReference(input){
 const question=cleanReferenceInput(input),urls=question.match(urlTokens)||[];
 const hosts=urls.map(publicHost).filter(Boolean);
 const design=/(?:store|website|storefront|shop|homepage|design|layout|canvas|dukan).{0,90}(?:like|inspired|look|similar|jaisa|jaisi|jesa|waisa|wesa|banan|banana)|(?:like|similar|inspired|copy|recreate|same).{0,90}(?:store|website|shop|design|site|layout|https?:)|(?:sephora).{0,45}(?:style|layout|store|look)/i.test(question);
 const known=refs.find(r=>hosts.some(h=>r.hosts.includes(h)))||(!urls.length&&design?refs.find(r=>r.hosts.some(h=>question.toLowerCase().includes(h.split(".").at(-2)))):null);
 return {question,hasUrl:urls.length>0,design,known,hosts:[...new Set(hosts)].slice(0,2)};
}
export function referenceForProvider(input){
 // The model only gets a public hostname, never path, fragments or parameters.
 return cleanReferenceInput(input).replace(urlTokens,url=>{const h=publicHost(url);return h?"[reference: "+h+"]":"[reference omitted]";});
}
export function localDesignPlan(input,language){
 const ref=helpReference(input),roman=language==="roman";
 if(ref.known)return {
  title:roman?"Sephora jaisi storefront Buildzy mein":ref.known.name,
  intro:roman?"Yeh verified design patterns hain, live site scan nahi. Apna logo, photos aur copy use karein.":"Use these published reference patterns as inspiration, not a live site scan or an exact copy. Keep your own branding, photos and copy.",
  steps:(roman?ref.known.roman:ref.known.guidance).map(([label,step])=>label+": "+step),
  links:ref.known.sources,guideIds:["canvas","header","tagShelf","card"],
 };
 if(!ref.design||!ref.hasUrl)return null;
 return {
  title:roman?"Reference design Canvas mein banayein":"Plan a Buildzy Canvas layout from your reference",
  intro:roman?"Main is link ko open karke inspect nahi kar saka. Screenshot ki details, ya header, hero aur products mein se kis hissa ko match karna hai, batayein.":"I haven’t inspected this URL. Describe the header, hero or product grid you want to recreate, and I can tailor the steps to that part.",
  steps:roman?[
   "Launch Studio → Buildzy Canvas → Launch Studio mein Home select karein.",
   "Toolbox se Header, Hero banner, Shopping tiles aur Product Shelf add karein. Properties se layout aur styling set karein.",
   "Desktop aur Mobile preview check karein aur ready hon to Publish design karein."
  ]:[
   "Open Launch Studio → Buildzy Canvas → Launch Studio, then choose Home.",
   "Start with Header, Hero banner, Shopping tiles and Product Shelf. Use the selected control’s Properties to match your preferred layout and style.",
   "Preview on Desktop and Mobile. Save draft until you are ready to publish."
  ],
  links:[],guideIds:["canvas","header","tagShelf","card"],
 };
}
