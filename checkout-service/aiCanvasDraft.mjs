import {canvasUrl,cleanBuildzyCanvas,cleanCanvasBlock} from "./buildzyCanvas.mjs";

export const AI_CANVAS_PROMPT_LIMIT=3000;
const identity=x=>x.trim().toLowerCase().replace(/\s+/g," ");
const palettes={
  editorial:["#ffffff","#191919","#f3eee3","#ffffff"],
  warm:["#fff6f0","#521b31","#fde0d8","#ffffff"],
  modern:["#f6f5fa","#24233b","#e8e5f6","#ffffff"],
  natural:["#f7f7eb","#263e34","#e0e9d5","#ffffff"],
  bold:["#fff5ed","#5b2416","#ffdfca","#ffffff"],
  minimal:["#fafafa","#242424","#ededed","#ffffff"],
};
const types=["hero","text","section","shelf","tiles","footer"];
const sources=["new","offers","all","tag"];
const text=(v,n)=>typeof v==="string"&&v.trim().length<=n&&!/[<>]/.test(v)&&!/(?:https?:|javascript:|data:|www\.)/i.test(v)?v.trim():"";
const list=(v,a)=>a.includes(v)?v:undefined;
export const aiCanvasSchema="Return only JSON: {title:string (100 chars), palette: editorial|warm|modern|natural|bold|minimal, sections:[{type:hero|text|section|shelf|tiles|footer, label:string (85 chars), text?:string (250 chars), cta?:string (40 chars, hero only, opens catalog), layout?:left|right|cover|text (hero only), slider?:boolean (hero only), portrait?:boolean (tiles only), source?:new|offers|all|tag (shelf only), tag?:string (40 chars when source tag), limit?:integer 1 to 12 (shelf), desktop?:integer 2 to 6, mobile?:integer 1 to 3 (shelf/tiles), view?:grid|rail (shelf only), quickView?:boolean (shelf only), tiles?:array of 2–6 category labels (50 chars each, tiles section only)}]}. Choose 3 to 8 sections; first must be hero, and include at least one shelf or tiles section. Match the brief’s section order, category names, responsive column counts, and spacing before using defaults. Editorial means true white, black text and cream accents. Use portrait tiles when requested. Do not add a Footer section when the brief refers to the store-wide footer, which is configured separately. Only real merchant catalog data will populate shelves; do not invent product records, sales, prices, or shipping claims. Text must be plain; no URLs or markup. Never copy brand text or assets from a reference. For unrelated, unsafe or unsupported requests return {sections:[]}.";

export function validateAICanvasDraft(model){
  if(!model||!Object.hasOwn(palettes,model.palette)||!Array.isArray(model.sections)||model.sections.length<3||model.sections.length>8)return null;
  const title=text(model.title,100);
  if(!title)return null;
  const sections=[];
  for(const row of model.sections){
    const kind=list(row?.type,types),label=text(row?.label,85),body=text(row?.text,250);
    if(!kind||!label||(row.text&&!body))return null;
    const item={type:kind,label,text:body};
    if(kind==="hero"){
      const cta=text(row.cta,40);if(row.cta&&!cta)return null;
      Object.assign(item,{cta:cta||"Shop now",layout:list(row.layout,["left","right","cover","text"])||"cover",...(row.slider===true?{slider:true}:{})});
    }
    if(kind==="tiles"||kind==="shelf"){
      item.desktop=Number.isInteger(row.desktop)&&row.desktop>=2&&row.desktop<=6?row.desktop:4;
      item.mobile=Number.isInteger(row.mobile)&&row.mobile>=1&&row.mobile<=3?row.mobile:2;
    }
    if(kind==="shelf"){
      item.source=list(row.source,sources)||"new";
      item.limit=Number.isInteger(row.limit)&&row.limit>=1&&row.limit<=12?row.limit:8;
      item.view=list(row.view,["grid","rail"])||"grid";
      item.quickView=row.quickView===true;
      if(item.source==="tag"){item.tag=text(row.tag,40);if(!item.tag)return null;}
    }
    if(kind==="tiles"){
      if(!Array.isArray(row.tiles)||row.tiles.length<2||row.tiles.length>6)return null;
      item.tiles=row.tiles.map(x=>text(x,50));
      if(row.portrait===true)item.portrait=true;
      if(item.tiles.some(t=>!t)||new Set(item.tiles.map(t=>t.toLowerCase())).size!==item.tiles.length)return null;
    }
    sections.push(item);
  }
  if(sections[0].type!=="hero"||sections.filter(x=>x.type==="hero").length!==1||!sections.some(x=>x.type==="shelf"||x.type==="tiles")||sections.filter(x=>x.type==="footer").length>1||sections.some((x,i)=>x.type==="footer"&&i!==sections.length-1))return null;
  return {title,palette:model.palette,sections};
}

// Compiler can write Home presentation only. No model-provided IDs, paths,
// HTML, assets or executable actions are accepted.
export function compileAICanvasDraft(canvas,brand,proposal,newID){
  const recipe=validateAICanvasDraft(proposal);
  if(!recipe)throw Error("This design is incomplete. Try a more specific description.");
  const other=Object.entries(canvas.pages).reduce((n,[key,p])=>n+(key==="home"?0:p.blocks.length),0);
  if(other+recipe.sections.length>48)throw Error("There is not enough room for this design. Remove unused blocks from other pages.");
  const [page,ink,tint,white]=palettes[recipe.palette],appearance=(start,text)=>({mode:"solid",start,text});
  const artwork=Array.isArray(brand.homepage?.advancedStore?.categories?.items)?brand.homepage.advancedStore.categories.items:[];
  const categoryImage=name=>canvasUrl(artwork.find(x=>typeof x?.category==="string"&&identity(x.category)===identity(name))?.image);
  const banners=[...new Set([brand.banner,...(Array.isArray(brand.bannerSlides)?brand.bannerSlides:[])].map(canvasUrl).filter(Boolean))].slice(0,10);
  let top=0;
  const blocks=recipe.sections.map((item,i)=>{
    const hero=item.type==="hero",footer=item.type==="footer",position={left:0,width:100,top};
    const block=cleanCanvasBlock({...position,id:newID(),type:item.type,label:item.label,text:item.text,
      appearance:hero||footer?appearance(ink,white):appearance(recipe.palette==="editorial"?page:i%2?tint:page,ink),
      height:hero?370:footer?90:80,
      ...(hero?{image:banners[0],alt:item.label,composition:banners.length?item.layout:"text",...(item.slider?{layout:"slider",images:banners.map(url=>({url,alt:item.label}))}:{}),align:item.layout==="cover"?"center":"left",action:item.cta,href:"#catalog"}:{}),
      ...(item.type==="shelf"?{shelf:{source:item.source,tag:item.tag,view:item.view,limit:item.limit,desktop:item.desktop,mobile:item.mobile,quickView:item.quickView}}:{}),
      ...(item.type==="tiles"?{tiles:{desktop:item.desktop,mobile:item.mobile,...(item.portrait?{style:"portrait"}:{}),items:item.tiles.map((label,index)=>({
        id:"tile-"+(index+1),label,category:label,action:"Shop",image:categoryImage(label),alt:label,appearance:appearance(index%2?tint:page,ink)
      }))}}:{})
    });
    top+=block.height+16;
    return block;
  });
  // Do not switch global theme, header, checkout, card settings or other pages.
  return {...canvas,templateId:undefined,pages:{...canvas.pages,home:cleanBuildzyCanvas({
    version:1,pages:{home:{layout:"flow",appearance:appearance(page,ink),blocks}}
  }).pages.home}};
}

export function aiCanvasSteps(recipe,roman){
  const steps=recipe.sections.map(row=>{
    if(row.type==="hero")return roman?`Toolbox → Hero banner: heading “${row.label}” rakhein, Section layout choose karein aur Image mein apni photo upload karein.`:`Toolbox → Hero banner: enter “${row.label}”, choose Section layout, and upload your own Image.`;
    if(row.type==="shelf")return roman?`Toolbox → Product shelf: “${row.label}”. Products to show mein source choose karein${row.tag?` aur tag “${row.tag}” select karein`:""}, phir desktop/mobile columns set karein.`:`Toolbox → Product shelf: use “${row.label}”. Set Products to show to ${({new:"New arrivals",offers:"On sale",all:"All products",tag:"Product tag"})[row.source]}${row.tag?` (“${row.tag}”)`:""}; choose ${row.desktop} desktop and ${row.mobile} mobile columns.`;
    if(row.type==="tiles")return roman?`Toolbox → Shopping tiles: ${row.tiles.join(", ")} add karein; tiles ko apni real product categories se link karein.`:`Toolbox → Shopping tiles: add ${row.tiles.join(", ")} and choose the real product category for each tile.`;
    return roman?`Toolbox → ${labels[row.type]}: “${row.label}” add karein aur Properties mein text aur colors edit karein.`:`Toolbox → ${labels[row.type]}: add “${row.label}” and edit text and colors in Properties.`;
  });
  return [roman?"Launch Studio → Buildzy Canvas → Home kholein.":"Open Launch Studio → Buildzy Canvas → Home.",...steps,roman?"Desktop aur Mobile preview check karein. Save draft karein; jab ready ho, Publish design karein.":"Check Desktop and Mobile preview, then Save draft. Use Publish design only when ready."];
}
export const labels={hero:"Hero banner",text:"Text",section:"Section",shelf:"Product shelf",tiles:"Shopping tiles",footer:"Footer"};

export function reviewedReferenceDraft(site){
  if(site==="junaidjamshed")return validateAICanvasDraft({title:"Editorial fashion homepage",palette:"editorial",sections:[
    {type:"hero",label:"The Seasonal Edit",text:"Discover new collections, timeless essentials and occasion wear.",cta:"Shop now",layout:"cover",slider:true},
    {type:"tiles",label:"Shop by Category",tiles:["Ready to Wear","Unstitched","Formals","Men","Fragrances","Kids"],portrait:true,desktop:6,mobile:2},
    {type:"section",label:"Seasonal Collections",text:"Explore everyday pieces, festive edits and coordinated looks."},
    {type:"shelf",label:"Trending",source:"tag",tag:"Trending",desktop:4,mobile:2,quickView:true},
    {type:"shelf",label:"New Arrivals",source:"new",desktop:4,mobile:2,quickView:true},
    {type:"shelf",label:"Best Sellers",source:"tag",tag:"Best Sellers",desktop:4,mobile:2,quickView:true},
    {type:"shelf",label:"Sale",source:"offers",desktop:4,mobile:2,quickView:true},
  ]});
  if(!["ulta","sephora"].includes(site))return null;
  return validateAICanvasDraft({title:site==="ulta"?"Ulta-inspired beauty homepage":"Sephora-inspired beauty homepage",
    palette:site==="ulta"?"bold":"modern",
    sections:[
      {type:"hero",label:"Discover your next beauty favourite",text:"Explore makeup, skincare, fragrance and more.",cta:"Shop beauty",layout:"cover"},
      {type:"tiles",label:"Shop by category",tiles:["Makeup","Skincare","Hair","Fragrance"]},
      {type:"shelf",label:"New Arrivals",source:"new",desktop:4,mobile:2,view:"grid",quickView:true},
      {type:"shelf",label:"Beauty Deals",source:"offers",desktop:4,mobile:2,view:"rail",quickView:true},
    ]
  });
}


// Preserve explicitly named categories and device columns in structured briefs.
// Unrecognized prose is still interpreted by the model rather than guessed.
export function applyAICanvasBrief(proposal,question){
 const recipe=validateAICanvasDraft(proposal);
 if(!recipe||typeof question!=="string")return recipe;
 const find=key=>question.match(new RegExp("^"+key+": *([^\\r\\n]+)","im"))?.[1]||"";
 const sizing=phrase=>{
   const nums={one:1,two:2,three:3,four:4,five:5,six:6};
   const count=device=>{
     const hit=phrase.match(new RegExp("\\b([1-6]|one|two|three|four|five|six) *(?:(?:[a-z]+ )?(?:columns|cards|tiles)(?: per row)? )?(?:on )?"+device+"\\b","i"))?.[1];
     return hit?(nums[hit.toLowerCase()]||Number(hit)):undefined;
   };
   const desktop=count("desktop"),mobile=count("mobile");
   return {...(desktop>=2?{desktop}:{}),...(mobile>=1&&mobile<=3?{mobile}:{})};
 };
 const categories=find("CATEGORIES"),products=find("PRODUCTS"),style=find("DESIGN"),hero=find("HERO");
 const requestTiles=categories.match(/\btiles? for ([^.!?;]+)/i)?.[1].replace(/,?\s+and\s+/gi,", ").split(",").map(x=>text(x,50));
 const tiles=requestTiles?.length>=2&&requestTiles.length<=6&&requestTiles.every(Boolean)&&new Set(requestTiles.map(identity)).size===requestTiles.length?requestTiles:null;
 const portrait=/\bportrait\b/i.test(categories);
 const named=products.match(/^(.+?) sections?\./i)?.[1].replace(/,?\s+and\s+/gi,", ").split(",").map(x=>text(x,60));
 const sourcesByName={"trending":["tag","Trending"],"new arrivals":["new"],"best sellers":["tag","Best Sellers"],"sale":["offers"]};
 let sections=recipe.sections.slice();
 if(tiles){
   const existing=sections.findIndex(x=>x.type==="tiles");
   const section={type:"tiles",label:existing>=0?sections[existing].label:"Shop by Category",tiles,desktop:tiles.length,mobile:2,...sizing(categories),portrait};
   if(existing!==-1)sections[existing]=section;else if(sections.length<8)sections.splice(1,0,section);
 }
 const columns=sizing(products);
 if(named?.length>=2&&named.length<=4&&named.every(x=>x&&Object.hasOwn(sourcesByName,identity(x)))){
   const previous=sections.filter(x=>x.type==="shelf");
   const requested=named.map(label=>{
     const selected=previous.find(x=>identity(x.label)===identity(label));
     const [source,tag]=sourcesByName[identity(label)];
     return {...selected,type:"shelf",label,source,tag,quickView:selected?.quickView??/quick (?:add|look)/i.test(products),...columns};
   });
   const retained=sections.filter(x=>x.type!=="shelf");
   for(let i=retained.length-1;i>=1&&retained.length+requested.length>8;i--)if(["text","section"].includes(retained[i].type))retained.splice(i,1);
   if(retained.length+requested.length<=8){
     const foot=retained.at(-1)?.type==="footer"?retained.pop():null;
     sections=[...retained,...requested,...(foot?[foot]:[])];
   }
 }
 sections=sections.map(x=>x.type==="shelf"?{...x,...columns}:x.type==="hero"&&/\bslider\b/i.test(hero)?{...x,slider:true}:x);
 const palette=/\bwhite background\b/i.test(style)&&/\bblack (?:typography|text)\b/i.test(style)?"editorial":recipe.palette;
 return validateAICanvasDraft({...recipe,palette,sections})||recipe;
}
