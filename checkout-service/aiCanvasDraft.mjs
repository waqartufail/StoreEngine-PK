import {cleanBuildzyCanvas,cleanCanvasBlock} from "./buildzyCanvas.mjs";

const palettes={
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
export const aiCanvasSchema="Return only JSON: {title:string (100 chars), palette: warm|modern|natural|bold|minimal, sections:[{type:hero|text|section|shelf|tiles|footer, label:string (85 chars), text?:string (250 chars), cta?:string (40 chars, hero only, opens catalog), layout?:left|right|cover|text (hero only), source?:new|offers|all|tag (shelf only), tag?:string (40 chars when source tag), limit?:integer 1 to 12 (shelf), desktop?:integer 2 to 6, mobile?:integer 1 to 3 (shelf/tiles), view?:grid|rail (shelf only), quickView?:boolean (shelf only), tiles?:array of 2–6 category labels (50 chars each, tiles section only)}]}. Choose 3 to 8 sections; first must be hero, and include at least one shelf or tiles section. Pick section order and visuals to match the prompt. Only real merchant catalog data will populate shelves; do not invent product records, sales, prices, or shipping claims. Text must be plain; no URLs or markup. Never copy brand text or assets from a reference. For unrelated, unsafe or unsupported requests return {sections:[]}.";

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
      Object.assign(item,{cta:cta||"Shop now",layout:list(row.layout,["left","right","cover","text"])||"cover"});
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
  let top=0;
  const blocks=recipe.sections.map((item,i)=>{
    const hero=item.type==="hero",footer=item.type==="footer",position={left:0,width:100,top};
    const block=cleanCanvasBlock({...position,id:newID(),type:item.type,label:item.label,text:item.text,
      appearance:hero||footer?appearance(ink,white):appearance(i%2?tint:page,ink),
      height:hero?370:footer?90:80,
      ...(hero?{image:brand.banner,alt:item.label,composition:brand.banner?item.layout:"text",align:item.layout==="cover"?"center":"left",action:item.cta,href:"#catalog"}:{}),
      ...(item.type==="shelf"?{shelf:{source:item.source,tag:item.tag,view:item.view,limit:item.limit,desktop:item.desktop,mobile:item.mobile,quickView:item.quickView}}:{}),
      ...(item.type==="tiles"?{tiles:{desktop:item.desktop,mobile:item.mobile,items:item.tiles.map((label,index)=>({
        id:"tile-"+(index+1),label,category:label,action:"Shop",appearance:appearance(index%2?tint:page,ink)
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

export function reviewedBeautyDraft(site){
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
