import {CanvasLookbook,CanvasLookbookEditor} from "./CanvasLookbook";
import {CanvasProductsList,CanvasProductsOptions} from "./CanvasProductsList";
import {CanvasFinderEditor} from "./CanvasProductFinder";
import {productTagChoices} from "../../checkout-service/productTags.mjs";
import {useCanvasAutoSize} from "./useCanvasAutoSize";
import {customerAuthAppearance} from "../../checkout-service/customerAuthDesign.mjs";
import {CanvasAccountControls,CanvasAccountPreview} from "./CanvasAccountDesigner";
import React,{useEffect,useRef,useState} from "react";
import {ArrowLeft,ArrowDown,ArrowUp,Plus,GripVertical,Undo2,Redo2,Monitor,Smartphone,Trash2,Layers,Image as ImageIcon,Type,MousePointer,Images,Package,PanelBottom,PanelTop,Sparkles,ChevronDown,LayoutGrid,Compass,List as ListIcon,Maximize2,Minimize2,PanelLeft,PanelRight,SlidersHorizontal,Box,Paintbrush,Link2,Search,Tag,Share2} from "lucide-react";
import {canvasFooterCopyLimits,canvasPromo,canvasAnnouncementPages,canvasAnnouncementFor,canvasSearchSlots,canvasHeaderSearchIcon,canvasHeaderActionLimit,canvasStoreActions,canvasLink,canvasCompositions,canvasRichLimit,canvasCartRows,cleanCanvasCart,canvasCardSlot,canvasCardForSlot,canvasCardForEditor,canvasRuleKey,canvasRuleLimit,promoMaxBytes,promoVideoMaxBytes,promoFileTypes,canvasBlocks,canvasPanelModes,canvasButtonStyles,canvasChildren,canvasCanPlace,reparentCanvasControl,removeCanvasControl,canvasPages,canvasIcons,canvasSocial,cleanBuildzyCanvas,cleanCanvasBlock,cleanCanvasCard,canvasCardBadgeStyles,cleanCanvasCardBadge,cleanCanvasCardTemplates,canvasCardTemplateLimit,canvasProductsSettings,cleanCanvasHeader,canvasUrl,recommendCanvasLogo} from "../../checkout-service/buildzyCanvas.mjs";
import {api,Message,money,engineFavicon} from "./ui";
import {readDesign} from "./storeDesign";
import {readJourney} from "./checkoutJourney";
import {optimizeDesignImage} from "./designImage";
import {CanvasBlock,CanvasPanelChildren,CanvasIcon,CanvasProductCard,CanvasSocialIcon,canvasBackground,canvasBlockBox,canvasGridStyle,canvasAddText,useCanvasMobileGrid} from "./CanvasSurface";
import "./visualCanvasStudio.css";
import "./canvasCardSelection.css";
import StorefrontFooter,{hasStorefrontFooter,JourneyStoreFooter} from "./StorefrontFooter";
import {StudioRoot} from "./StudioSurface";
import CanvasIconPicker from "./CanvasIconPicker";
import CanvasCopyEditor,{CanvasCopy,CanvasCopyScope,CanvasTextButton,applyCanvasCopy,canvasBlockCopyFields,copyField} from "./CanvasInlineCopy";
import CanvasAppearanceControls,{CanvasColor as Color,EffectControl} from "./CanvasAppearanceControls";
import {headerTokens} from "../../checkout-service/canvasAppearance.mjs";
import {CanvasCartPreview} from "./CanvasCart";
import {cleanAdvancedStore} from "../../checkout-service/advancedStore.mjs";
import {readStoreMenu,menuValidationError} from "./menuConfig";
import StoreMenuEditor from "./StoreMenuEditor";
import StoreMenu from "./StoreMenu";
import {sortProducts,storeCategories} from "./categories";
import VariantSelector from "./VariantSelector";
import CanvasHeaderMenuEditor from "./CanvasHeaderMenuEditor";
import CanvasHeaderRow,{CanvasHeaderAction,HeaderActionLabel} from "./CanvasHeaderRow";
import {CanvasRetailLayout,CanvasShelfCard,CanvasShoppingTiles,canvasShelfProducts} from "./CanvasRetail";
import {CanvasQuickLookEditor,canvasQuickLookFor} from "./CanvasQuickLook";
import {CanvasShelfEditor,CanvasTileEditor} from "./CanvasRetailEditor";
import CanvasRoutine from "./CanvasRoutine";
import CanvasRoutineEditor from "./CanvasRoutineEditor";
import CanvasProductImport from "./CanvasProductImport";
import CanvasWelcomePopup from "./CanvasWelcomePopup";
import CanvasWelcomeEditor from "./CanvasWelcomeEditor";
import {cleanWelcomePopup,canvasWelcomePages} from "../../checkout-service/canvasWelcome.mjs";
import {AnnouncementBar,StoreModal} from "./AdvancedStore";
import RichTextEditor from "./RichTextEditor";
import {MerchantBusinessTemplates} from "./BusinessTemplates";
import {compileAICanvasDraft} from "../../checkout-service/aiCanvasDraft.mjs";
import {canvasFromTemplate} from "./canvasBusinessTemplate";

const blank=()=>({version:1,pages:{}});
const emptyPage={blocks:[],color:"",image:"",layout:"flow"};
const icons={panel:Layers,hero:PanelTop,text:Type,image:ImageIcon,button:MousePointer,gallery:Images,products:Package,shelf:ListIcon,tiles:LayoutGrid,lookbook:Images,routine:ListIcon,finder:Compass,section:Layers,footer:PanelBottom};
const toolOrder=["panel","text","image","button","section","hero","gallery","footer","products","shelf","tiles","lookbook","routine","finder"];
const toolEntries=Object.entries(canvasBlocks).sort(([a],[b])=>toolOrder.indexOf(a)-toolOrder.indexOf(b));
const toolboxGroup=id=>["hero","image","gallery","lookbook"].includes(id)?"Media":["products","shelf","tiles","routine","finder"].includes(id)?"Shopping":"Layout";
const cardInspectorSections=[["card-scope","Layout",LayoutGrid],["card-front","Front",ImageIcon],["card-badges","Badges",Tag],
 ["card-actions","Actions",MousePointer],["card-back","Back",Layers],["card-sharing","Share",Share2]];
const options={none:"None",fade:"Fade",slide:"Slide",flip:"Horizontal flip",zoom:"Zoom",hover:"Hover",click:"Click",left:"Left",center:"Center",right:"Right"};
function Select({label,value,choices,edit}){
 const rows=Array.isArray(choices)?choices.map(v=>[v,options[v]||v]):Object.entries(choices);
 return <label>{label}<select aria-label={label} value={value??""} onChange={e=>edit(e.target.value)}>{rows.map(([key,text])=><option key={key} value={key}>{text}</option>)}</select></label>;
}
function Input({label,value,edit,type="text",...props}){return <label>{label}<input aria-label={label} type={type} value={value??""} onChange={e=>edit(type==="number"?Number(e.target.value):e.target.value)} {...props}/></label>;}
function Check({label,value,edit}){return <label className="check"><input type="checkbox" checked={!!value} onChange={e=>edit(e.target.checked)}/>{label}</label>;}
function LayoutPicker({type,value,edit}){
 const choices=Object.entries(canvasCompositions).filter(([key])=>key!=="classic"||type!=="hero");
 return <fieldset className="bzVisualLayouts"><legend>Section layout</legend><div>
  {choices.map(([k,label])=><button key={k} type="button" aria-pressed={value===k} onClick={()=>edit(k)}>
    <span className="bzVisualLayoutGlyph" data-preset={k} aria-hidden="true"><i/><b/></span><span>{label}</span>
  </button>)}
 </div></fieldset>;
}
function Source({label,value,edit,upload,accept="image/png,image/jpeg,image/webp",uploadLabel="Upload file",validator=canvasUrl,inputType="url",hint="Use a valid HTTPS URL."}){
 const [text,T]=useState(value||""),[error,E]=useState(false);
 useEffect(()=>{T(value||"");E(false);},[value]);
 return <div className="bzVisualSource"><label>{label}<input aria-label={label} type={inputType} value={text} placeholder="https://" onChange={e=>T(e.target.value)} onBlur={()=>{const url=validator(text.trim());E(!!text&&!url);if(!text||url)edit(url);}}/></label>{error&&<small role="alert">{hint}</small>}{upload&&<label className="bzVisualUpload">{uploadLabel}<input aria-label={uploadLabel==="Upload file"?"Upload "+label:uploadLabel} type="file" accept={accept} onChange={e=>{const f=e.target.files?.[0];if(f)upload(f,edit);e.target.value="";}}/></label>}</div>;
}
function BrandLogo({h,brand,device}){
 const src=h.logo||brand.logo||engineFavicon;
 return <span className="bzVisualBrandLogo">{!(h.useCustom&&h.textOnly)&&<img src={src} style={{width:h.useCustom?(device==="mobile"?h.mobileWidth:h.desktopWidth):48,maxHeight:54,objectFit:"contain"}} alt={h.showName?"":brand.name}/>} {(h.showName||h.textOnly)&&<b>{brand.name}</b>}</span>;
}
function PreviewHeaderAction({action:a,interactive,selected,pick,onMove,editActionText}){
 const start=useRef(null);
 if(interactive)return <CanvasHeaderAction action={a} preview hrefFor={item=>item.target==="catalog"||item.target!=="link"&&item.value?"#catalog":item.href}/>;
 return <button type="button" className="bzCanvasHeaderAction bzVisualActionDrag" data-header-action={a.id} data-style={a.style}
  aria-pressed={selected===a.id} aria-label={"Move "+(a.label||"header button")}
  onPointerDown={e=>{if(e.button!==0)return;start.current=[e.clientX,e.clientY];e.currentTarget.setPointerCapture(e.pointerId);}}
  onPointerUp={e=>{const from=start.current;start.current=null;if(from&&Math.hypot(from[0]-e.clientX,from[1]-e.clientY)>7)onMove?.(a.id,e.clientX,e.clientY);else pick(a.id);}}
  onPointerCancel={()=>{start.current=null;}}
  onDoubleClick={e=>{if(!e.target.closest("[data-bz-inline-copy]")&&editActionText?.(a)?.("label",e.currentTarget)){e.stopPropagation();e.preventDefault();}}}
  onClick={e=>{if(e.detail===0)pick(a.id);}}>
  <CanvasCopyScope edit={editActionText?.(a)}><HeaderActionLabel action={a}/></CanvasCopyScope>{a.behavior==="dropdown"&&<ChevronDown size={14} aria-hidden="true"/>}
 </button>;
}
function HeaderPreview({h,brand,device,pick=()=>{},selected="",menu,pages={},interactive=false,searchSlot,placeSearch,searchRef,searchIcon=false,placeholder="Search products...",headerActions=[],onMoveAction,categoryArt=[],editActionText,editSearchText,editMenuText}){
 const nav=menu?.enabled?<CanvasCopyScope edit={editMenuText}><StoreMenu menu={menu} canvasHeader={h} slug={brand.slug} categoryUrl={()=>"#catalog"} pages={pages} mega={menu.mega} categoryArt={categoryArt} t={s=>s} preview/></CanvasCopyScope>:null;
 const separate=menu?.row==="two-row"||menu?.placement==="left";
 const {fill,ink}=headerTokens(h),phone=device==="mobile";
 const start=useRef(null);
 function dragHandlers(select,move){
   return {onPointerDown:e=>{if(!move||e.button!==0)return;start.current=[e.clientX,e.clientY];e.currentTarget.setPointerCapture(e.pointerId);},
     onPointerUp:e=>{const from=start.current;start.current=null;if(from&&Math.hypot(from[0]-e.clientX,from[1]-e.clientY)>7)move?.(e.clientX,e.clientY);else pick(select);},
     onPointerCancel:()=>{start.current=null;},onClick:e=>{if(!move||e.detail===0)pick(select);}};
 }
 const showSearch=searchSlot!=="hidden"&&(!!searchSlot||!!placeSearch);
 const search=showSearch&&(interactive?<div className="bzVisualSearchPreview"><CanvasIcon kind="search" header={h}/> <span>{placeholder}</span></div>:
   <button type="button" className="bzVisualSearchDrag" aria-label="Move search bar" aria-pressed={selected==="search"} {...dragHandlers("search",placeSearch)}>
     <GripVertical size={14}/><CanvasIcon kind="search" header={h}/> <span><CanvasCopyScope edit={editSearchText}><CanvasCopy field="searchPlaceholder">{placeholder}</CanvasCopy></CanvasCopyScope></span>
   </button>);
 return <div className="bzVisualHeaderGroup" data-device={device}><div className="bzVisualHeader" ref={searchRef} data-search-slot={searchSlot} data-has-search-editor={!!placeSearch} data-align={phone?h.mobile:h.desktop} data-canvas-hover={h.hover} style={{background:h.useCustom?fill:"var(--glass-fill,var(--surface))",color:h.useCustom?ink:"var(--ink)"}}>
   <button className="bzVisualLogoButton bzCanvasEffectTarget" type="button" aria-label="Edit store logo" aria-pressed={selected==="logo"} onClick={()=>pick("logo")}><BrandLogo h={h} brand={brand} device={device}/></button>
   {(search||headerActions.some(a=>a.zone!=="announcement"))&&<div className="bzCanvasHeaderSearch"><CanvasHeaderRow search={search} actions={headerActions} renderAction={a=>
     <PreviewHeaderAction key={a.id} action={a} {...{interactive,selected,pick}} onMove={onMoveAction} editActionText={editActionText}/>}/></div>}
   {!separate&&nav}{!interactive&&<button type="button" aria-label="Edit store menu" aria-pressed={selected==="menu"} onClick={()=>pick("menu")}><CanvasIcon kind="menu" header={h}/></button>}
   <div className="bzVisualHeaderIcons">{[...(!phone?["wishlist"]:[]),...(searchIcon?["search"]:[]),"bag"].map(k=><button key={k} type="button" aria-label={k==="search"?"Edit right-side search":"Edit "+k+" icon"} aria-pressed={selected===(k==="search"?"search":"icon-"+k)} onClick={()=>pick(k==="search"?"search":"icon-"+k)}><CanvasIcon kind={k} header={h}/>{k==="bag"&&<small>2</small>}</button>)}</div>
 </div>{separate&&nav}</div>;
}
const cardScopes={product:"Specific product",default:"Default (all cards)",row:"Specific row",column:"Specific column",odd:"Odd rows (1, 3, 5…)",even:"Even rows (2, 4, 6…)"};
const cardScopeLabel=(scope,index)=>scope==="product"?"Product #"+index:scope==="row"?"Row "+index:scope==="column"?"Column "+index:cardScopes[scope];
const samples=[{id:"sample",name:"Karak Chai Blend",salePrice:850,imageUrl:""}];
function PreviewProductCard({config,product,test=false,showBack=false,shelf,onQuick,hideQuick=false}){
 const [selected,setSelected]=useState("");
 return <CanvasProductCard config={config} product={product} price={money(product.salePrice)} preview test={test} showBack={showBack}
   quick={hideQuick?null:canvasQuickLookFor(config,shelf?.quickLook,shelf?.quickView)} onQuick={onQuick}
   variantControl={<VariantSelector product={product} value={selected} onChange={setSelected} compact/>}
   add={<button type="button" className="cta" disabled={!!product.variants?.length&&!selected}>{canvasAddText(config)}</button>}/>;
}
const savedKey=x=>JSON.stringify(x||blank());
const trimPages=(canvas)=>cleanBuildzyCanvas(canvas)||blank();
export default function BuildzyVisualCanvas({brand,savedLayout,busy,save,canvasExit,canvasMessage,onHelpPage,proposal,clearProposal}){
 const original=readDesign(savedLayout);
 const baseline={canvas:original.canvas||blank(),journey:original.journey};
 const [state,S]=useState(()=>({past:[],next:[],now:baseline}));
 const {canvas,journey}=state.now;
 const [page,Q]=useState("home"),[select,F]=useState("page"),[tab,T]=useState("Content"),[device,D]=useState("desktop"),[preview,V]=useState(false),[tray,Y]=useState(true);
 const [focusCanvas,setFocusCanvas]=useState(false),[hiddenPanels,setHiddenPanels]=useState({toolbox:false,properties:false});
 const [toolQuery,setToolQuery]=useState(""),[toolGroup,setToolGroup]=useState("All");
 const toolsShown=toolEntries.filter(([id,label])=>(!["products","shelf","tiles","lookbook","routine","finder"].includes(id)||page==="home")&&
   (toolGroup==="All"||toolboxGroup(id)===toolGroup)&&
   (id+" "+label+" "+toolboxGroup(id)).toLowerCase().includes(toolQuery.trim().toLowerCase()));
 const showToolbox=!focusCanvas&&!hiddenPanels.toolbox,showProperties=!focusCanvas&&!hiddenPanels.properties;
 useEffect(()=>{onHelpPage?.(page);},[onHelpPage,page]);
 const [status,B]=useState(""),[imageBusy,I]=useState(false),[draftBusy,U]=useState(false),[recovery,R]=useState(null),[loaded,L]=useState(null),[slot,K]=useState(null),[search,X]=useState(""),[category,G]=useState("Store"),[catalog,C]=useState([]),[catalogReady,setCatalogReady]=useState(false);
 const [quickPreview,setQuickPreview]=useState(null),[welcomePreview,setWelcomePreview]=useState(false),[copyEdit,setCopyEdit]=useState(null);
 const welcome=canvas.welcome||cleanWelcomePopup();
 const [accountMode,setAccountMode]=useState("signin");
 const [ratio,A]=useState(null),[dock,setDock]=useState(null),[templates,setTemplates]=useState(false);
 const templatesDialog=useRef(null),templatesButton=useRef(null);
 const studio=useRef(null),toolbar=useRef(null),controlsBar=useRef(null),toolPanel=useRef(null),propertiesPanel=useRef(null);
 const editor=useRef(null),exit=useRef(null),dialog=useRef(null),drag=useRef(null),op=useRef(false),resize=useRef(null),movePointer=useRef(null),headerRow=useRef(null),announcementRow=useRef(null);
 const [cardScope,setCardScope]=useState("default"),[cardRow,setCardRow]=useState(1),[cardColumn,setCardColumn]=useState(1);
 const [cardProduct,setCardProduct]=useState(null);
 const [cardOrigin,setCardOrigin]=useState(null);
 const cardOriginBlock=cardOrigin?.page===page?canvas.pages[page]?.blocks.find(b=>b.id===cardOrigin.blockId):null;
 const [cardTemplateName,setCardTemplateName]=useState("");
 const cardTemplates=canvas.cardTemplates||[];
 const responsiveGrid=useCanvasMobileGrid();
 const legacyAccountAuth=brand.homepage?.customerAuth;
 const activePage=canvas.pages[page]||emptyPage,block=activePage.blocks.find(b=>b.id===select);
 useCanvasAutoSize(editor,device==="desktop"&&activePage.layout==="free");
 const header=cleanCanvasHeader(canvas.header),baseCard=cleanCanvasCard(canvas.card);
 const targetProduct=catalog.find(p=>p.id===cardProduct);
 const cardTarget=cardScope==="product"?cardProduct:cardScope==="column"?cardColumn:cardRow,ruleKey=canvasRuleKey(cardScope,cardTarget);
 const card=canvasCardForEditor(baseCard,cardScope,cardTarget),rule=baseCard.rules?.[ruleKey];
 // Keep trailing spaces in the active input while typing; the preview and
 // published design still use the normalized card label.
 const editedAddLabel=(cardScope==="default"?canvas.card?.addLabel:canvas.card?.rules?.[ruleKey]?.addLabel)??card.addLabel;
 const previewColumns=device==="mobile"||responsiveGrid?baseCard.mobileColumns:baseCard.desktopColumns;
 const shelfColumns=b=>device==="mobile"||responsiveGrid?b.shelf.mobile:b.shelf.desktop;
 const originColumns=cardOriginBlock?.type==="shelf"?shelfColumns(cardOriginBlock):previewColumns;
 const originSlot=Number.isInteger(cardOrigin?.index)?canvasCardSlot(cardOrigin.index,originColumns):null;
 const advanced=cleanAdvancedStore(brand.homepage?.advancedStore);
 const welcomePages={...canvasWelcomePages,
   ...Object.fromEntries(Object.entries(original.pages).filter(([,p])=>p.published).map(([id,p])=>["page:"+id,p.title||id])),
   ...Object.fromEntries((advanced.footer.enabled?advanced.footer.links:[]).filter(p=>p.kind==="policy"&&p.published).map(p=>["policy:"+p.id,p.label||p.title]))};
 const legacyAnnouncement=advanced.announcement;
 const announcementPages={...canvasAnnouncementPages,
   ...Object.fromEntries(Object.entries(original.pages).filter(([,p])=>p.published).map(([id,p])=>["page:"+id,p.title||id])),
   ...Object.fromEntries(advanced.footer.links.filter(p=>p.kind==="policy"&&p.published).map(p=>["policy:"+p.id,p.label||p.title]))};
 const announcement=canvas.announcement||{...legacyAnnouncement,pages:Object.keys(announcementPages).filter(k=>!!canvasAnnouncementFor(null,k,legacyAnnouncement))};
 const patchAnnouncement=(key,value)=>updateCanvas(c=>({...c,announcement:{...(c.announcement||announcement),[key]:value}}));
 const headerActions=canvas.headerActions||[];
 const activeHeaderAction=headerActions.find(a=>a.id===select);
 const placeholder=canvas.searchPlaceholder??"Search products...";
 const legacyHeaderSearch=advanced.header.search==="existing"&&(original.searchPosition==="header"||(page==="product"&&original.searchPosition==="banner"));
 const searchSlot=canvas.search||(legacyHeaderSearch?"center":undefined);
 const searchIcon=canvasHeaderSearchIcon(canvas,advanced.header.search);
 const inArea=(element,x,y)=>{const r=element?.getBoundingClientRect();return !!r&&x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom;};
 function withAnnouncement(c){
   const current=c.announcement||announcement;
   return {...current,enabled:true,pages:[...new Set([...current.pages,page])]};
 }
 function addHeaderAction(zone,fromBlock){
   if(locked||headerActions.length>=canvasHeaderActionLimit){B("The header and announcement can hold up to "+canvasHeaderActionLimit+" buttons together.");return;}
   const id="action-"+crypto.randomUUID().slice(0,12),top=zone==="announcement";
   const action={id,label:(fromBlock?.action||fromBlock?.label||"New button").slice(0,48),subtitle:"",icon:fromBlock?.button?.icon||"",href:fromBlock?.href||"",side:"after",style:fromBlock&&fromBlock.button?.style!=="plain"?"button":"plain",
     ...(fromBlock?.button?.style==="dropdown"?{behavior:"dropdown",menu:fromBlock.button.menu}:{}),...(top?{zone:"announcement"}:{})};
   updateCanvas(c=>({...c,...(top?{announcement:withAnnouncement(c)}:{search:c.search||"center"}),
    ...(fromBlock?{pages:{...c.pages,[page]:{...c.pages[page],blocks:c.pages[page].blocks.filter(b=>b.id!==fromBlock.id)}}}:{}),
    headerActions:[...(c.headerActions||[]),action]}));pick(id);
 }
 function patchHeaderAction(id,patch){updateCanvas(c=>({...c,headerActions:(c.headerActions||[]).map(a=>a.id===id?{...a,...patch}:a)}));}
 function moveHeaderAction(id,targetId,before,zone){
   if(locked||id===targetId)return;
   updateCanvas(c=>{
     const actions=c.headerActions||[],action=actions.find(a=>a.id===id),target=actions.find(a=>a.id===targetId);
     if(!action)return c;
     const top=(target?.zone||zone)==="announcement";
     const side=top?action.side:target?.side||(before?"before":"after");
     const others=actions.filter(a=>a.id!==id);
     const next=[...others.filter(a=>a.zone!=="announcement"&&a.side==="before"),...others.filter(a=>a.zone!=="announcement"&&a.side==="after"),...others.filter(a=>a.zone==="announcement")];
     const searchEdge=next.findIndex(a=>a.zone==="announcement"||a.side==="after");
     const at=target?next.indexOf(target)+(before?0:1):targetId==="search"&&searchEdge>=0?searchEdge:next.length;
     next.splice(at,0,{...action,side,zone:top?"announcement":undefined});
     return {...c,...(top?{announcement:withAnnouncement(c)}:{}),headerActions:next};
   });
 }
 function dropHeaderAction(id,x,y){
   const top=inArea(announcementRow.current,x,y),row=top?announcementRow.current:headerRow.current;
   if(!top&&!inArea(row,x,y))return;
   const items=[...(row?.querySelectorAll("[data-header-action],[data-header-search-field]")||[])].filter(el=>el.dataset.headerAction!==id).map(el=>({id:el.dataset.headerAction||"search",r:el.getBoundingClientRect()}));
   const distance=r=>Math.hypot(Math.max(r.left-x,0,x-r.right),Math.max(r.top-y,0,y-r.bottom));
   items.sort((a,b)=>distance(a.r)-distance(b.r));
   const item=items[0];
   if(item){const {id:target,r}=item;moveHeaderAction(id,target,y<r.top||(y<=r.bottom&&x<r.left+r.width/2),top?"announcement":"header");}
   else moveHeaderAction(id,top?"zone":"search",false,top?"announcement":"header");
   pick(id);
 }
 function announcementButtonFromDrag(){
   const d=drag.current;if(!d)return null;
   if(d.type==="button")return {kind:"new"};
   const source=activePage.blocks.find(b=>b.id===d.id&&b.type==="button");
   return source?{kind:"existing",source}:null;
 }
 function placeSearch(clientX){
   const rect=headerRow.current?.getBoundingClientRect();if(!rect?.width||locked)return;
   const x=(clientX-rect.left)/rect.width;
   updateCanvas(c=>({...c,search:x<1/3?"left":x>2/3?"right":"center"}));pick("search");
 }
 const reloadCanvasProducts=async()=>{const x=await api("/stores/"+brand.slug);C(Array.isArray(x.products)?x.products:[]);};
 const startingMenu={...readStoreMenu(brand.homepage?.menu),row:advanced.header.layout,mega:advanced.header.mega};
 const menu=canvas.menu||startingMenu;
 const changed=savedKey(state.now)!==savedKey(baseline),pending=changed&&savedKey(state.now)!==savedKey(loaded);
 const locked=busy||draftBusy||imageBusy;
 const lastProposal=useRef(null);
 useEffect(()=>{
   if(!proposal){lastProposal.current=null;return;}
   if(locked||lastProposal.current===proposal||proposal.header&&!catalogReady)return;
   lastProposal.current=proposal;
   clearProposal?.();
   if((canvas.pages.home?.blocks.length||proposal.header)&&!window.confirm(proposal.header?"Apply this Home and header design to the working draft? This replaces draft navigation and announcement settings. Saved drafts, checkout and the live store stay unchanged. You can undo this.":"Replace the Home layout in this working draft? Other pages, saved drafts and the live store stay unchanged. You can undo this."))return;
   try{
     const next=compileAICanvasDraft(canvas,brand,proposal,()=>"control-"+crypto.randomUUID().replaceAll("-",""),proposal.header?catalog:undefined);
     if(JSON.stringify({...original,canvas:next,journey}).length>48000)throw Error("This design would exceed the store layout limit. Shorten or remove other sections before trying again.");
     updateCanvas(()=>next);pagePick("home");V(false);setDock(null);
     B("Editable Home draft loaded. "+(proposal.header?"Header and navigation updated in this draft. ":"")+"Review images, products and category links. Save draft to keep it or use Undo. Nothing was published.");
   }catch(e){B(e.message);}
 },[proposal,locked,clearProposal,catalogReady,catalog]);

 useEffect(()=>{exit.current?.focus();window.scrollTo(0,0);},[]);
 useEffect(()=>{
   const top=toolbar.current,bar=controlsBar.current,root=studio.current;
   if(!top||!root)return;
   const measure=()=>{
     root.style.setProperty("--bz-canvas-toolbar-height",Math.ceil(top.getBoundingClientRect().height)+"px");
     root.style.setProperty("--bz-visual-controls-height",Math.ceil(bar?.getBoundingClientRect().height||0)+"px");
   };
   measure();
   const observer=new ResizeObserver(measure);observer.observe(top);
   if(bar)observer.observe(bar);
   return()=>observer.disconnect();
 },[preview]);
 function togglePanel(which){
   if(focusCanvas){setFocusCanvas(false);setHiddenPanels({toolbox:which!=="toolbox",properties:which!=="properties"});return;}
   setHiddenPanels(old=>({...old,[which]:!old[which]}));
 }
 function openToolsForInsert(){
   Y(true);
   if(window.matchMedia("(max-width:900px)").matches){
     if(dock?.which!=="toolbox")toggleDock("toolbox");
   }else if(focusCanvas){
     setFocusCanvas(false);setHiddenPanels({toolbox:false,properties:true});
   }else setHiddenPanels(old=>old.toolbox?{...old,toolbox:false}:old);
 }
 function jumpToProperty(id){
   const pane=propertiesPanel.current,target=pane?.querySelector('[data-inspector-section="'+id+'"]');
   if(!target)return;
   if(pane.scrollHeight>pane.clientHeight+2&&getComputedStyle(pane).overflowY==="auto"){
     const pinned=pane.querySelector(".bzInspectorTop")?.offsetHeight||0;
     pane.scrollTop+=target.getBoundingClientRect().top-pane.getBoundingClientRect().top-pinned-12;
   }else target.scrollIntoView({block:"start"});
   target.focus({preventScroll:true});
 }
 function toggleDock(which){
   if(dock?.which===which){setDock(null);return;}
   const panel=which==="toolbox"?toolPanel.current:propertiesPanel.current;
   setDock({which,height:panel?.offsetHeight||0});
   requestAnimationFrame(()=>panel?.focus({preventScroll:true}));
 }
 useEffect(()=>{
   const src=header.logo||brand.logo;
   if(!src){A(null);return;}
   let active=true;const img=new Image();
   img.onload=()=>{if(active)A([img.naturalWidth,img.naturalHeight]);};
   img.onerror=()=>{if(active)A(null);};
   img.src=src;
   return()=>{active=false;};
 },[header.logo,brand.logo]);
 useEffect(()=>{
   let active=true;
   api("/admin/design-recovery").then(x=>{if(active)R(x);}).catch(e=>{if(active)B(e.message);});
   api("/stores/"+brand.slug).then(x=>{if(active)C(Array.isArray(x.products)?x.products:[]);}).catch(()=>{}).finally(()=>{if(active)setCatalogReady(true);});
   return()=>{active=false;};
 },[brand.slug,savedLayout]);
 useEffect(()=>{
   if(!pending)return;
   const guard=e=>{e.preventDefault();e.returnValue="";};
   window.addEventListener("beforeunload",guard);return()=>window.removeEventListener("beforeunload",guard);
 },[pending]);
 useEffect(()=>{
   const key=e=>{
     if(templatesDialog.current?.open||copyEdit)return;
     if(e.key==="Escape"&&preview){V(false);return;}
     if(e.key==="Escape"&&dock){studio.current?.querySelector('[aria-controls="bz-visual-'+dock.which+'"]')?.focus({preventScroll:true});setDock(null);return;}
     if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="z"&&!e.target?.matches("textarea,input,select,[contenteditable]")){e.preventDefault();undo(e.shiftKey);}
   };
   window.addEventListener("keydown",key);return()=>window.removeEventListener("keydown",key);
 },[preview,dock,copyEdit]);
 function apply(fn){S(old=>{const now=fn(old.now);return savedKey(now)===savedKey(old.now)?old:{now,past:[...old.past.slice(-29),old.now],next:[]};});}
 function undo(redo=false){S(old=>redo?(old.next.length?{now:old.next[0],next:old.next.slice(1),past:[...old.past,old.now]}:old):(old.past.length?{now:old.past.at(-1),next:[old.now,...old.next],past:old.past.slice(0,-1)}:old));}
 function updateCanvas(fn){apply(old=>({...old,canvas:fn(old.canvas)}));}
 function pageAt(id,fn){updateCanvas(c=>({...c,pages:{...c.pages,[id]:fn(c.pages[id]||emptyPage)}}));}
 const patchPage=(key,value)=>pageAt(page,o=>({...o,[key]:value}));
 function patchBlock(key,value,id=select,idPage=page){pageAt(idPage,o=>({...o,blocks:o.blocks.map(b=>b.id===id?{...b,[key]:value,...(key==="width"?{left:Math.min(b.left,100-value)}:{})}:b)}));}
 const patchHeader=(key,value)=>updateCanvas(c=>({...c,header:{...cleanCanvasHeader(c.header),useCustom:true,[key]:value,...(key==="logo"&&value?{textOnly:false}:{})}}));
 function saveCardTemplate(){
   const name=cardTemplateName.trim();
   if(locked||!name||cardTemplates.length>=canvasCardTemplateLimit)return;
   if(cardTemplates.some(x=>x.name.toLowerCase()===name.toLowerCase())){B("A product card template already uses that name.");return;}
   const id="card-"+crypto.randomUUID().slice(0,12);
   updateCanvas(c=>({...c,cardTemplates:cleanCanvasCardTemplates([...(c.cardTemplates||[]),{id,name,card:baseCard}])}));
   setCardTemplateName("");B("Card template saved in this design. Save draft to keep it, or publish.");
 }
 function applyCardTemplate(template){
   if(locked)return;
   updateCanvas(c=>({...c,cardTemplateId:template.id,card:template.card}));
   setCardScope("default");
   selectFromControlsBar("card");
   B(template.name+" now applies to all product cards in this design. Publish to update the storefront.");
 }
 function removeCardTemplate(id){
   updateCanvas(c=>({...c,cardTemplateId:c.cardTemplateId===id?undefined:c.cardTemplateId,cardTemplates:(c.cardTemplates||[]).filter(x=>x.id!==id)}));
 }
 function patchCard(key,value){
   if(cardScope==="product"&&!targetProduct){B("Choose an available product first.");return;}
   if(cardScope==="default"||key==="desktopColumns"||key==="mobileColumns"){
     updateCanvas(c=>({...c,cardTemplateId:undefined,card:{...cleanCanvasCard(c.card),[key]:value}}));return;
   }
   if(!rule&&Object.keys(baseCard.rules||{}).length>=canvasRuleLimit){B("Remove a card style rule before adding another.");return;}
   updateCanvas(c=>{
     const current=cleanCanvasCard(c.card),rules=current.rules||{};
     return {...c,cardTemplateId:undefined,card:{...current,rules:{...rules,[ruleKey]:{...rules[ruleKey],[key]:value}}}};
   });
 }
 function removeCardRule(){
   updateCanvas(c=>{const current=cleanCanvasCard(c.card),rules={...current.rules};delete rules[ruleKey];return {...c,cardTemplateId:undefined,card:{...current,rules}};});
 }
 function matchesCardTarget(index,columns,productId){
   if(cardScope==="product")return productId===cardProduct;
   const {row,column}=canvasCardSlot(index,columns);
   return (cardScope==="row"&&row===cardRow)||(cardScope==="column"&&column===cardColumn)||(cardScope==="odd"&&row%2===1)||(cardScope==="even"&&row%2===0);
 }
 function pick(id){
   K(null);F(id);T("Content");X("");G("Store");setCardOrigin(null);
   if(id!==select&&propertiesPanel.current)propertiesPanel.current.scrollTop=0;
 }
 function pagePick(key){Q(key);pick("page");K(null);}
 function copyLauncher(title,selectedId,fields,save){
   if(preview||locked||!fields.length)return null;
   return (field,source)=>{
     if(field&&!fields.some(item=>item.key===field))return false;
     if(selectedId)pick(selectedId);
     setCopyEdit({title,field,source,fields,save});
     return true;
   };
 }
 function editBlockText(b){
   const fields=canvasBlockCopyFields(b);
   return copyLauncher(canvasBlocks[b.type],b.id,fields,changes=>pageAt(page,current=>({...current,
     blocks:current.blocks.map(x=>x.id===b.id?applyCanvasCopy(x,fields,changes):x)})));
 }
 function editHeaderActionText(a){
   const fields=[copyField("label","Button label",a.label,48),copyField("subtitle","Button subtitle",a.subtitle,60),
     ...(a.menu?.items||[]).map((item,i)=>copyField("menu.items."+item.id+".label","Dropdown label "+(i+1),item.label,48))];
   return copyLauncher("Header button",a.id,fields,changes=>updateCanvas(c=>({...c,
     headerActions:(c.headerActions||[]).map(x=>x.id===a.id?applyCanvasCopy(x,fields,changes):x)})));
 }
 const searchText=copyLauncher("Search bar","search",[copyField("searchPlaceholder","Search placeholder",placeholder,80)],
   changes=>updateCanvas(c=>({...c,...changes})));
 const announcementFields=announcement.messages.map((m,i)=>copyField("messages."+i+".text","Announcement message "+(i+1),m.text,240));
 const announcementText=copyLauncher("Announcement Bar","announcement",announcementFields,
   changes=>updateCanvas(c=>({...c,announcement:applyCanvasCopy(c.announcement||announcement,announcementFields,changes)})));
 const menuCopyFields=(menu?.items||[]).flatMap((item,i)=>[
   copyField("items."+i+".label","Menu link "+(i+1),item.label,60),
   ...(item.children||[]).map((child,j)=>copyField("items."+i+".children."+j+".label","Submenu "+(i+1)+"."+ (j+1),child.label,60)),
 ]);
 const menuText=copyLauncher("Store menu","menu",menuCopyFields,
   changes=>updateCanvas(c=>({...c,menu:applyCanvasCopy(c.menu||startingMenu,menuCopyFields,changes)})));
 const welcomeFields=[copyField("title","Welcome heading",welcome.title,120),copyField("message","Welcome message",welcome.message,500,{multiline:true}),
   copyField("action","Welcome button",welcome.action,48),copyField("closeLabel","Dismiss button",welcome.closeLabel,36)];
 const welcomeText=copyLauncher("Welcome Popup","welcome",welcomeFields,
   changes=>updateCanvas(c=>({...c,welcome:applyCanvasCopy(c.welcome||welcome,welcomeFields,changes)})));
 const accountCopy=customerAuthAppearance(legacyAccountAuth,canvas.accountAppearance,accountMode);
 const accountFields=[copyField("title","Heading",accountCopy.title,100),copyField("subtitle","Description",accountCopy.subtitle,240),
   copyField("button","Main button label",accountCopy.button,60),copyField("switchText","Switch form label",accountCopy.switchText,90)];
 const accountText=copyLauncher(accountMode==="signin"?"Sign In":"Sign Up","account-design",accountFields,
   changes=>updateCanvas(c=>({...c,accountAppearance:{...c.accountAppearance,
     [accountMode]:applyCanvasCopy(c.accountAppearance?.[accountMode]||accountCopy,accountFields,changes)}})));

 function add(type,index=slot?.index??activePage.blocks.length,left=0,top,parent=slot?.parent??(block?.type==="panel"?block.id:"")){
   if(locked||!Object.hasOwn(canvasBlocks,type)||["products","shelf","tiles","lookbook","routine","finder"].includes(type)&&page!=="home")return;
   if(activePage.blocks.length>=18||Object.values(canvas.pages).reduce((n,p)=>n+p.blocks.length,0)>=48){B("Canvas block limit reached.");return;}
   if(type==="products"&&activePage.blocks.some(b=>b.type==="products")){B("This page already has a Products block.");return;}
   if(!canvasCanPlace(activePage.blocks,"",parent)){B("Choose the page or a shallower panel.");return;}
   const id="control-"+crypto.randomUUID().replaceAll("-",""),width=left>0?Math.min(70,100-left):100;
   const y=top??Math.max(0,...canvasChildren(activePage.blocks,parent).map(x=>x.top+x.height+16));
   const b=cleanCanvasBlock({id,type,parent,top:y,label:({panel:"Panel",hero:"Welcome to "+brand.name,products:"Shop our products",shelf:"New arrivals",lookbook:"Shop the look",routine:"Build your routine",finder:"Find the right product",text:"Your story",footer:brand.name,button:"Button"})[type]||"",action:type==="hero"?"Shop now":type==="button"?"Learn more":"",href:type==="hero"?"#catalog":"",...(type==="button"?{button:{style:"filled"}}:type==="shelf"?{shelf:{view:"grid"}}:{}),left,width});
   pageAt(page,p=>({...p,blocks:[...p.blocks.slice(0,index),b,...p.blocks.slice(index)]}));K(null);pick(id);B("");if(dock?.which==="toolbox")setDock(null);
 }
 function openTemplates(){
   setDock(null);setTemplates(true);templatesDialog.current?.showModal();
 }
 function selectTemplate(item){
   if(locked)return;
   if(canvas.pages.home?.blocks.length&&!window.confirm("Replace the Home layout in this draft? Other pages and checkout stay unchanged. You can undo this."))return;
   try{
     const next=canvasFromTemplate(canvas,brand,item,()=>"control-"+crypto.randomUUID().replaceAll("-",""));
     updateCanvas(()=>next);pagePick("home");V(false);templatesDialog.current?.close();
     B(item.name+" added to your Home draft. Edit the blocks, then publish when ready.");
   }catch(e){templatesDialog.current?.close();B(e.message);}
 }
 function startFromStore(){
   const home=brand.homepage||{},id=()=>"control-"+crypto.randomUUID().replaceAll("-","");
   const make=(type,values)=>cleanCanvasBlock({id:id(),type,...values});
   pageAt("home",()=>({...emptyPage,blocks:[
     make("hero",{label:home.heroTitle||brand.name,text:home.heroDescription||"",image:brand.banner||home.templatePhoto?.hero,
       action:"Shop now",href:"#catalog",top:0}),
     make("products",{label:"Shop products",top:376}),
   ]}));
   B("A starting layout was added to your draft. Your live store is unchanged.");
 }
 const isFree=parent=>device==="desktop"&&(parent?activePage.blocks.find(b=>b.id===parent)?.panel?.mode==="free":activePage.layout==="free");
 function move(id,index,parent,position){
   if(!canvasCanPlace(activePage.blocks,id,parent)){B("A control cannot be placed inside itself, its children or a panel beyond the nesting limit.");return false;}
   pageAt(page,p=>({...p,blocks:reparentCanvasControl(p.blocks,id,parent,index,position)}));K(null);B("");return true;
 }
 function dropPoint(e,container,parent){
   const r=container?.getBoundingClientRect();
   const x=r?.width?Math.max(0,Math.min(75,Math.round((e.clientX-r.left)/r.width*100))):0;
   return {left:r&&(isFree(parent)||e.clientX-r.left>r.width*.18)&&device==="desktop"?x:0,
     top:isFree(parent)?Math.max(0,Math.min(10000,Math.round(e.clientY-(r?.top||0)-8))):0};
 }
 function drop(e,index,parent=""){
   e.preventDefault();e.stopPropagation();
   const d=drag.current;drag.current=null;K(null);
   if(!d||locked||preview)return;
   const container=e.target.closest("[data-canvas-container]")||editor.current;
   const pos=dropPoint(e,container,parent);
   if(d.type)add(d.type,index,pos.left,isFree(parent)?pos.top:undefined,parent);
   else if(move(d.id,index,parent,pos))pick(d.id);
 }
 function pointerStart(e,b){
   if(locked||!isFree(b.parent)||e.button!==0)return;
   e.preventDefault();e.stopPropagation();
   const container=e.currentTarget.closest("[data-canvas-container]")||editor.current;
   movePointer.current={id:b.id,page,parent:b.parent||"",x:e.clientX,y:e.clientY,left:b.left,top:b.top,visualTop:e.currentTarget.parentElement.offsetTop,width:b.width,w:container?.clientWidth||1};
   e.currentTarget.setPointerCapture(e.pointerId);
 }
 function pointerPosition(e,d){
   return {left:Math.max(0,Math.min(100-d.width,Math.round(d.left+(e.clientX-d.x)/d.w*100))),
     top:Math.max(0,Math.min(10000,Math.round(d.visualTop+e.clientY-d.y)))};
 }
 function pointerMove(e){const d=movePointer.current;if(!d)return;
   const {left,top}=pointerPosition(e,d),style=e.currentTarget.parentElement.style;
   style.setProperty("--bz-canvas-left",left+"%");style.setProperty("--bz-canvas-drag-top",top+"px");
 }
 function pointerDone(e,cancel){const d=movePointer.current;movePointer.current=null;if(!d)return;
   const style=e.currentTarget.parentElement.style;
   style.removeProperty("--bz-canvas-drag-top");
   if(!cancel&&d.page===page&&inArea(announcementRow.current,e.clientX,e.clientY)){
     const b=activePage.blocks.find(b=>b.id===d.id&&b.type==="button");
     if(b&&headerActions.length<canvasHeaderActionLimit){addHeaderAction("announcement",b);return;}
   }
   if(!cancel&&d.page===page){
     const dragged=e.currentTarget.closest("[data-control-id]");
     const result=document.elementsFromPoint(e.clientX,e.clientY).filter(el=>!dragged?.contains(el)).map(el=>el.closest("[data-canvas-container]")).find(el=>el&&editor.current?.contains(el));
     const parent=result?.dataset.canvasContainer||"";
     if(result&&parent!==d.parent&&move(d.id,activePage.blocks.length,parent,dropPoint(e,result,parent))){pick(d.id);return;}
   }
   const position=cancel?{left:d.left,top:d.top}:pointerPosition(e,d);
   if(Math.abs(e.clientY-d.y)<1)position.top=d.top;
   style.setProperty("--bz-canvas-left",position.left+"%");style.setProperty("--bz-canvas-top",position.top+"px");
   if(!cancel&&(position.left!==d.left||position.top!==d.top))pageAt(d.page,p=>({...p,blocks:p.blocks.map(b=>b.id===d.id?{...b,...position}:b)}));
 }
 function sizeStart(e,b){
   if(locked)return;
   e.preventDefault();e.stopPropagation();
   const target=e.currentTarget,w=target.closest("[data-canvas-container]")?.clientWidth||1;
   resize.current={id:b.id,page,x:e.clientX,y:e.clientY,w,start:b.width,height:b.height,left:b.left};
   target.setPointerCapture(e.pointerId);
 }
 function sizeMove(e){
   const d=resize.current;if(!d)return;
   const val=Math.max(20,Math.min(100-d.left,Math.round(d.start+(e.clientX-d.x)/d.w*100)));
   e.currentTarget.parentElement.style.setProperty("--bz-canvas-width",val+"%");
 }
 function sizeCancel(e){
   const d=resize.current;resize.current=null;if(!d)return;
   e.currentTarget.parentElement.style.setProperty("--bz-canvas-width",d.start+"%");
 }
 function sizeEnd(e){
   const d=resize.current;resize.current=null;if(!d)return;
   const width=Math.max(20,Math.min(100-d.left,Math.round(d.start+(e.clientX-d.x)/d.w*100)));
   const height=Math.max(24,Math.min(760,Math.round(d.height+e.clientY-d.y)));
   pageAt(d.page,p=>({...p,blocks:p.blocks.map(b=>b.id===d.id?{...b,width,height}:b)}));
 }
 async function upload(file,done,isLogo=false){
   if(op.current)return;
   op.current=true;I(true);B("");
   let url="";
   try{
     if(isLogo){
       url=URL.createObjectURL(file);
       const img=new Image();img.src=url;await img.decode();A([img.naturalWidth,img.naturalHeight]);
     }
     const image=await optimizeDesignImage(file);
     const result=await api("/admin/media","POST",{image,name:file.name});
     const saved=canvasUrl(result.url);if(!saved)throw Error("Upload did not return a usable HTTPS image.");
     done(saved);
   }catch(e){B(e.message||"Upload failed.");}
   finally{if(url)URL.revokeObjectURL(url);I(false);op.current=false;}
 }
 async function uploadPromo(file,done,kind){
   if(op.current)return;
   const extension=file.name.split(".").at(-1)?.toLowerCase();
   const mime=Object.hasOwn(promoFileTypes,extension)?promoFileTypes[extension]:"";
   if(!mime||(kind==="gif")!==(mime===promoFileTypes.gif)||file.size>(kind==="gif"?promoMaxBytes:promoVideoMaxBytes)||!file.size){
     B(kind==="gif"?"Choose a GIF up to 1 MiB.":"Choose an MP4 or WebM up to 15 MB.");return;
   }
   op.current=true;I(true);B("");
   try{
     let result;
     if(file.size>promoMaxBytes){
       result=await api("/admin/media?name="+encodeURIComponent(file.name.slice(0,120)),"POST",file.slice(0,file.size,mime));
     }else{
       const raw=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error("Could not read the promo file."));reader.readAsDataURL(file);});
       result=await api("/admin/media","POST",{promo:"data:"+mime+";base64,"+String(raw).split(",")[1],name:file.name});
     }
     const url=canvasUrl(result.url);if(!url)throw Error("Upload did not return a usable HTTPS URL.");
     done(url);B("Promo uploaded. Preview it before publishing.");
   }catch(e){B(e.message||"Promo upload failed.");}
   finally{I(false);op.current=false;}
 }
 function payload(){
   if(canvas.menu){const issue=menuValidationError(menu);if(issue)throw Error("Store menu: "+issue);}
   const next={...original,canvas:trimPages(canvas),journey};
   if(JSON.stringify(next).length>48000)throw Error("Design exceeds the store limit. Shorten text or reduce the number of blocks.");
   return next;
 }
 async function draft(thenExit=false){
   if(op.current||!recovery)return;
   op.current=true;U(true);B("");
   try{
     const layout=payload();
     const result=await api("/admin/design-recovery","PUT",{revision:recovery.revision,library:recovery.library||[],draft:{layout}});
     R(result);L(result.draft?.layout?{canvas:result.draft.layout.canvas||blank(),journey:result.draft.layout.journey}:state.now);
     if(thenExit){dialog.current.close();canvasExit();}
     else B("Draft saved. Your live store is unchanged.");
   }catch(e){B(e.message||"Could not save draft.");if(e.status===409){try{R(await api("/admin/design-recovery"));}catch{}}}
   finally{U(false);op.current=false;}
 }
 async function publish(){
   if(locked||op.current)return;
   try{
     const layout=payload();
     if(!window.confirm("Publish this Canvas design to the live storefront?"))return;
     B("");await save(layout);
   }catch(e){B(e.message);}
 }
 const savedDraftLayout=recovery?.draft?.layout;
 const resumeDraft=savedDraftLayout?.canvas?{canvas:savedDraftLayout.canvas,journey:savedDraftLayout.journey||original.journey}:null;
 const resumeDisabledReason=locked?"Wait for the current action to finish.":pending?"Save your current edits before resuming a draft.":
   !resumeDraft?"No saved Canvas draft is available.":savedKey(resumeDraft)===savedKey(state.now)?"This draft is already open.":"";
 function resume(){
   if(resumeDisabledReason||!resumeDraft)return;
   apply(()=>resumeDraft);L(resumeDraft);V(false);setDock(null);pick("page");B("Saved draft loaded.");
 }
 const entireCanvasCatalog=catalog.length?sortProducts(catalog,"new"):samples;
 const canvasProducts=entireCanvasCatalog.slice(0,24);
 const editingPattern=!preview&&select==="card"&&cardScope!=="default";
 const stagedCount=editingPattern?Math.min(24,previewColumns*Math.max(3,cardScope==="row"?cardRow:1)):canvasProducts.length;
 const stagedProducts=stagedCount>canvasProducts.length?[
   ...canvasProducts,...Array.from({length:stagedCount-canvasProducts.length},(_,i)=>({...samples[0],id:"pattern-example-"+i,name:"Sample product "+(i+1)}))
 ]:canvasProducts;
 const cardSample=canvasProducts.find(p=>p.variants?.length)||{...canvasProducts[0],variantOptionName:"Size",variants:[{id:"small",label:"Small",stock:5},{id:"large",label:"Large",stock:8}]};
 const selectedIcon=select.startsWith("icon-")?select.slice(5):"bag";
 const selectedImage=header.custom?.[selectedIcon]||"";
 const choiceIcon=v=>updateCanvas(c=>{const h=cleanCanvasHeader(c.header),custom={...h.custom};delete custom[selectedIcon];return {...c,header:{...h,useCustom:true,icons:{...h.icons,[selectedIcon]:v},custom}};});
 const retailCategories=storeCategories(catalog);
 const siblings=block?canvasChildren(activePage.blocks,block.parent||""):[];
 const controlIndex=block?siblings.findIndex(x=>x.id===block.id):-1;
 function moveSibling(step){
   const sibling=siblings[controlIndex+step];if(!sibling)return;
   const i=activePage.blocks.indexOf(sibling)+(step>0?1:0);
   move(block.id,i,block.parent||"");
 }
 function selectFromControlsBar(id){
   pick(id);
   if(!window.matchMedia("(max-width:900px)").matches)return;
   const panel=propertiesPanel.current;
   setDock(current=>current?.which==="properties"?current:{which:"properties",height:panel?.offsetHeight||0});
   requestAnimationFrame(()=>panel?.focus({preventScroll:true}));
 }
 function revealCardProperties(){
   if(window.matchMedia("(max-width:900px)").matches)return;
   if(focusCanvas){
     setFocusCanvas(false);
     setHiddenPanels({toolbox:true,properties:false});
   }else setHiddenPanels(old=>old.properties?{...old,properties:false}:old);
   requestAnimationFrame(()=>propertiesPanel.current?.focus({preventScroll:true}));
 }
 function selectProductCard(b,product,index){
   if(select!=="card")setCardScope("default");
   setCardProduct(Number.isSafeInteger(product?.id) && catalog.some(p=>p.id===product.id) ? product.id : null);
   const {row,column}=canvasCardSlot(index??0,b.type==="shelf"?shelfColumns(b):previewColumns);
   setCardRow(row);setCardColumn(column);
   selectFromControlsBar("card");
   setCardOrigin({page,blockId:b.id,product,index});
   revealCardProperties();
 }
 function renderProductCard(b,product,index,columns){
   const view=<PreviewProductCard config={canvasCardForSlot(baseCard,index,columns,product.id)} product={product} test={preview}
     shelf={b.type==="shelf"?b.shelf:undefined} onQuick={preview?()=>setQuickPreview(product):undefined}/>;
   if(preview)return view;
   const selected=select==="card"&&cardOriginBlock?.id===b.id&&cardOrigin?.product?.id===product.id;
   return <div className="bzVisualGridCard bzVisualEditableCard" data-card-selected={selected} data-style-target={editingPattern&&matchesCardTarget(index,columns,product.id)}>
     {view}
     <button type="button" className="bzVisualEditCardTrigger" aria-pressed={selected}
       aria-label={"Edit product card style: "+product.name+" in "+(b.label||canvasBlocks[b.type])}
       onClick={e=>{e.stopPropagation();selectProductCard(b,product,index);}}>
       <span><Paintbrush aria-hidden="true" size={14}/><span>Edit card</span></span>
     </button>
   </div>;
 }
 function controlTree(parent=""){
   const children=canvasChildren(activePage.blocks,parent);
   return children.length?<ul className="bzVisualControlTree" role="list">{children.map(b=>{
     const label=canvasBlocks[b.type]+" · "+(b.label||b.action||"Untitled");
     return <li key={b.id} role="listitem">
       <button type="button" aria-label={label} title={label} aria-pressed={select===b.id} draggable={!locked}
         onDragStart={e=>{drag.current={id:b.id};e.dataTransfer.setData("text/plain",b.id);}} onDragEnd={()=>{drag.current=null;}}
         onClick={()=>selectFromControlsBar(b.id)}><span>{label}</span></button>
       {b.type==="panel"&&controlTree(b.id)}
     </li>;
   })}</ul>:null;
 }
 function renderControls(parent=""){
   return canvasChildren(activePage.blocks,parent).map(b=>{
     const inlineEdit=editBlockText(b),i=activePage.blocks.indexOf(b),sideBySide=parent&&device==="desktop"&&activePage.blocks.find(x=>x.id===parent)?.panel?.mode==="row";
     return <React.Fragment key={b.id}>
       {!preview&&!sideBySide&&<button type="button" className="bzVisualInsert" aria-label={"Add block before "+(b.label||canvasBlocks[b.type])}
        onDragOver={e=>{if(drag.current){e.preventDefault();e.stopPropagation();}}} onDrop={e=>drop(e,i,parent)}
        onClick={e=>{e.stopPropagation();K({index:i,parent});openToolsForInsert();}}>{slot?.index===i&&slot?.parent===parent?"+ Choose a control":"+"}</button>}
       <div className="bzVisualBlock" data-canvas-slot data-control-id={b.id} data-selected={!preview&&select===b.id} style={canvasBlockBox(b)}
        onDragOver={e=>{if(sideBySide&&!preview&&drag.current){e.preventDefault();e.stopPropagation();}}}
        onDrop={e=>{if(sideBySide&&!preview){const r=e.currentTarget.getBoundingClientRect();drop(e,i+(e.clientX>r.left+r.width/2?1:0),parent);}}} onClick={e=>{if(!preview){e.stopPropagation();if(select!==b.id){K(null);pick(b.id);}}}}>
         {!preview&&select===b.id&&<button type="button" draggable={!locked&&!isFree(parent)} className="bzVisualHandle" aria-label={"Move "+(b.label||canvasBlocks[b.type])}
          onPointerDown={e=>pointerStart(e,b)} onPointerMove={pointerMove} onPointerUp={e=>pointerDone(e,false)} onPointerCancel={e=>pointerDone(e,true)}
          onDragStart={e=>{drag.current={id:b.id};e.dataTransfer.setData("text/plain",b.id);}} onDragEnd={()=>{drag.current=null;}}><GripVertical size={14}/>{canvasBlocks[b.type]}</button>}
             {inlineEdit&&select===b.id&&<CanvasTextButton edit={inlineEdit} className="bzCanvasInlineBlockText"/>}
             <div onClickCapture={noEdit}><CanvasBlock block={b} editCopy={inlineEdit} preview test={preview||select===b.id} finderResolve={a=>a.target==="link"?{href:a.href}:a.target==="product"&&a.productId?{href:"#catalog",title:catalog.find(p=>p.id===a.productId)?.name}:a.target==="shelf"&&a.shelfId?{href:"#catalog",title:activePage.blocks.find(x=>x.id===a.shelfId)?.label}:null}>{b.type==="panel"&&<CanvasPanelChildren block={b} studio
                 onDragOver={e=>{if(!preview&&drag.current){e.preventDefault();e.stopPropagation();}}} onDrop={e=>{if(!preview)drop(e,activePage.blocks.length,b.id);}}>
                 {renderControls(b.id)}
                 {!preview&&<button type="button" className="bzVisualPanelDrop" aria-label={"Add a control inside "+(b.label||"Panel")} onClick={e=>{e.stopPropagation();pick(b.id);K({index:activePage.blocks.length,parent:b.id});openToolsForInsert();}}>+ Add inside panel</button>}
               </CanvasPanelChildren>}{b.type==="products"&&(()=>{
                 const config=canvasProductsSettings(b,original),shown=config.lazy&&!editingPattern?entireCanvasCatalog:stagedProducts;
                 return <CanvasProductsList key={b.id} config={editingPattern?{...config,lazy:false}:config} items={shown} resetKey={page+":"+device+":"+editingPattern}
                   auto={preview} className="bzCanvasCardGrid" style={canvasGridStyle(baseCard)}
                   renderProduct={(p,index)=><React.Fragment key={p.id}>{renderProductCard(b,p,index,previewColumns)}</React.Fragment>}/>;
               })()}
               {b.type==="shelf"&&<CanvasRetailLayout label={b.label||"Product shelf"} config={b.shelf} emptyText="No published products match this shelf yet.">
                 {canvasShelfProducts(catalog,b.shelf).map((p,index)=><CanvasShelfCard key={p.id} product={p} config={b.shelf.promo} formatAmount={money}>
                  {renderProductCard(b,p,index,shelfColumns(b))}
                </CanvasShelfCard>)}
               </CanvasRetailLayout>}
               {b.type==="lookbook"&&<CanvasLookbook config={b.lookbook} catalog={catalog} formatAmount={money} preview/>}
               {b.type==="tiles"&&<CanvasShoppingTiles config={b.tiles} label={b.label||"Shopping tiles"} preview hrefFor={()=>"#catalog"} icon={name=><CanvasIcon name={name}/>}/>}
               {b.type==="routine"&&<CanvasRoutine config={b.routine} preview targets={{catalog:"#catalog",product:id=>catalog.some(p=>p.id===id)?"#catalog":"",category:c=>retailCategories.includes(c)?"#catalog":""}}/>}
             </CanvasBlock></div>
         {!preview&&select===b.id&&<button type="button" className="bzVisualResize" aria-label="Resize control" onPointerDown={e=>sizeStart(e,b)} onPointerMove={sizeMove} onPointerUp={sizeEnd} onPointerCancel={sizeCancel}>↘</button>}
       </div>
     </React.Fragment>;
   });
 }
 const noEdit=e=>{if(!preview&&!e.target.closest(".bzCanvasHeroBlock button,.bzCanvasHeroBlock video,.bzCanvasRetailArrows button,.bzVisualEditCardTrigger"))e.preventDefault();};
 const flow=readJourney(journey).guest;
 function setFlow(key,value){apply(d=>{const j=readJourney(d.journey);return {...d,journey:{...j,guest:{...j.guest,[key]:value},signed:{...j.signed,[key]:value}}};});}
 const designPage=page==="home"?null:page;
 const cart=cleanCanvasCart(canvas.cart);
 const patchCart=(key,value)=>updateCanvas(c=>({...c,cart:{...cleanCanvasCart(c.cart),[key]:value}}));
 const cartFields=[copyField("title","Cart heading",cart.title||"Your bag",60),copyField("summaryTitle","Summary heading",cart.summaryTitle||"Order summary",60)];
 const cartText=copyLauncher("Cart","cart",cartFields,changes=>updateCanvas(c=>({...c,cart:applyCanvasCopy(cleanCanvasCart(c.cart),cartFields,changes)})));
 function moveCartRow(index,delta){const rows=cart.rows.slice(),next=index+delta;if(next<0||next>=rows.length)return;[rows[index],rows[next]]=[rows[next],rows[index]];patchCart("rows",rows);}
 const storefrontPage=page==="home"||page==="product";
 const fullCart=cart.layout==="page"||cart.layout==="default"&&(flow.entry!=="drawer"||flow.mode!=="one");
 const footerCopyFields=(advanced.footer.enabled?
  [["heading","Footer heading",advanced.footer.heading||brand.name],["description","Footer description",advanced.footer.description],
    ...(advanced.footer.newsletter?[["newsletterTitle","Newsletter heading",advanced.footer.newsletterTitle]]:[]),
    ["copyright","Copyright",advanced.footer.copyright]]:
  brand.homepage?.footerMessageVisible!=="off"?[["message","Footer message",brand.homepage?.footerText]]:[])
  .map(([key,label,value])=>copyField(key,label,canvas.footerCopy?.[key]??value,canvasFooterCopyLimits[key],{multiline:key==="message"||key==="description"}));
 const footerText=copyLauncher("Store footer","store-footer",footerCopyFields,changes=>updateCanvas(c=>({...c,footerCopy:{...c.footerCopy,...changes}})));
 const showFooter=storefrontPage?(hasStorefrontFooter(brand,advanced.footer,retailCategories)||!!(brand.homepage?.footerMessageVisible!=="off"&&canvas.footerCopy?.message)):
   page==="receipt"?readJourney(journey).confirmation.footer:flow.footer&&(page!=="bag"||fullCart);
 const nativePreview=page==="bag"?<CanvasCopyScope edit={cartText}><CanvasCartPreview key={device} config={cart} flow={flow} money={money} product={canvasProducts[0]} editCopy={cartText} onEdit={preview?undefined:()=>pick("cart")}/></CanvasCopyScope>:designPage&&<section className="bzVisualNative" aria-label="Required store content">
   <small>BUILT-IN · ALWAYS AVAILABLE</small><h2>{canvasPages[page]}</h2>
   {page==="product"?<><p>{canvasProducts[0].name} · {money(canvasProducts[0].salePrice)}</p><button type="button" disabled>Add to bag</button></>:page==="receipt"?<p>Order confirmation · order number · total</p>:<><p>{page==="shipping"||page==="customer"?"Recipient and delivery details":page==="payment"?"Available payment methods":page==="discounts"?"Eligible coupons and gift cards":"Items, quantity and order summary"}</p><strong>Order total · PKR 850</strong></>}
 </section>;
 return <main ref={studio} className="bzCanvasWorkspace bzVisualStudio" aria-label="Buildzy Canvas">
   <header className="bzCanvasToolbar" ref={toolbar}>
     <h1 className="bzVisualToolbarTitle">Buildzy Canvas</h1>
     <div className="bzVisualToolbarRow bzVisualToolbarEditor" role="group" aria-label="Studio tools">
       <button type="button" className="secondary bzVisualExitTool" ref={exit} disabled={locked} onClick={()=>pending?dialog.current.showModal():canvasExit()}><ArrowLeft size={17}/> Exit Studio</button>
       <div className="bzVisualDevices" role="group" aria-label="Preview device">
         <button type="button" aria-pressed={device==="desktop"} onClick={()=>D("desktop")}><Monitor size={17}/> Desktop</button>
         <button type="button" aria-pressed={device==="mobile"} onClick={()=>D("mobile")}><Smartphone size={17}/> Mobile</button>
       </div>
       <button type="button" title="Undo" aria-label="Undo" className="secondary bzVisualUndoTool" disabled={!state.past.length||locked} onClick={()=>undo()}><Undo2 size={17}/></button>
       <button type="button" title="Redo" aria-label="Redo" className="secondary bzVisualRedoTool" disabled={!state.next.length||locked} onClick={()=>undo(true)}><Redo2 size={17}/></button>
       <button ref={templatesButton} type="button" className="secondary bzVisualTemplatesTool" disabled={locked} onClick={openTemplates}><Layers size={17}/> Business Templates</button>
       <span className="bzCanvasStatus" role="status">{pending?"Unsaved edits":changed?"Draft saved":"Published layout"}</span>
     </div>
     <div className="bzVisualToolbarRow bzVisualToolbarPage" role="group" aria-label="Page and draft tools">
       <Select label="Page" value={page} choices={canvasPages} edit={pagePick}/>
       <button type="button" className="secondary bzVisualFocus" aria-pressed={focusCanvas} disabled={preview} onClick={()=>{setDock(null);setFocusCanvas(!focusCanvas);}}>{focusCanvas?<Minimize2 size={16}/>:<Maximize2 size={16}/>} {focusCanvas?"Back to workspace":"Focus on Canvas"}</button>
       <button type="button" className="secondary bzVisualPreviewTool" aria-pressed={preview} onClick={()=>{setDock(null);setQuickPreview(null);V(!preview);}}>{preview?"Back to editing":"Preview"}</button>
       <button type="button" className="secondary bzVisualSaveTool" disabled={!recovery||locked||!pending} onClick={()=>draft()}>Save draft</button>
       <button type="button" className="secondary bzVisualResumeTool" disabled={!!resumeDisabledReason} title={resumeDisabledReason||"Open your saved Canvas draft"} onClick={resume}>Resume draft</button>
       <button type="button" className="cta bzVisualPublishTool" disabled={!changed||locked} onClick={publish}>Publish design</button>
     </div>
   </header>
   {(status||canvasMessage||imageBusy)&&<div className="bzVisualStatus"><Message text={imageBusy?"Uploading file…":status||canvasMessage}/></div>}
   {copyEdit&&<CanvasCopyEditor request={copyEdit} onClose={()=>setCopyEdit(null)}/>}
   <dialog ref={templatesDialog} aria-labelledby="bz-visual-template-title" className="bzVisualTemplateDialog"
      onClose={()=>{setTemplates(false);templatesButton.current?.focus({preventScroll:true});}}>
     <div className="bzVisualTemplateHeading"><h2 id="bz-visual-template-title">Business Templates</h2>
       <button type="button" className="secondary" autoFocus onClick={()=>templatesDialog.current?.close()}>Close templates</button></div>
     {templates&&<MerchantBusinessTemplates settings={{brand}} selectedTemplate={canvas.templateId} onUseInCanvas={selectTemplate}/>}
   </dialog>
   <dialog className="bzCanvasExitDialog" ref={dialog} aria-labelledby="bz-visual-exit" onCancel={e=>{if(locked)e.preventDefault();}}>
     <h2 id="bz-visual-exit">Exit with unsaved edits?</h2><p>Your live store will not change.</p>{status&&draftBusy===false&&<Message text={status}/>}
     <div className="actions"><button type="button" className="secondary" disabled={locked} onClick={()=>dialog.current.close()}>Stay in Studio</button><button type="button" className="secondary" disabled={locked} onClick={()=>{dialog.current.close();canvasExit();}}>Discard edits</button><button type="button" className="cta" disabled={!recovery||locked} onClick={()=>draft(true)}>Save draft and exit</button></div>
   </dialog>
   {!preview&&<div className="bzVisualMobileDock" role="group" aria-label="Editing panels">
     <button type="button" aria-controls="bz-visual-toolbox" aria-expanded={dock?.which==="toolbox"} onClick={()=>toggleDock("toolbox")}>{dock?.which==="toolbox"?"Close Toolbox":"Toolbox"}</button>
     <button type="button" aria-controls="bz-visual-properties" aria-expanded={dock?.which==="properties"} onClick={()=>toggleDock("properties")}>{dock?.which==="properties"?"Close Properties":"Properties"}</button>
   </div>}
   {!preview&&<nav className="bzVisualControlsBar" ref={controlsBar} aria-label="Controls on this page">
     <strong>Controls on this page</strong>
     <div className="bzVisualControlsRail">
       {activePage.blocks.length?controlTree():!storefrontPage&&<small>No controls yet</small>}
       {storefrontPage&&<button type="button" aria-pressed={select==="store-footer"} onClick={()=>pick("store-footer")}>Store footer</button>}
     </div>
     <div className="bzVisualPanelSwitches" role="group" aria-label="Workspace panels">
       <button type="button" aria-controls="bz-visual-toolbox" aria-pressed={showToolbox} onClick={()=>togglePanel("toolbox")}><PanelLeft size={15}/> Toolbox</button>
       <button type="button" aria-controls="bz-visual-properties" aria-pressed={showProperties} onClick={()=>togglePanel("properties")}><PanelRight size={15}/> Properties</button>
     </div>
   </nav>}
   <div className={"bzVisualGrid"+(preview?" is-preview":"")} data-focus={focusCanvas} data-tools={showToolbox} data-properties={showProperties}>
     {!preview&&dock?.which==="toolbox"&&<div className="bzVisualDockSpace bzVisualToolSpace" aria-hidden="true" style={{height:dock.height}}/>}
     {!preview&&<aside id="bz-visual-toolbox" ref={toolPanel} tabIndex={-1} className="bzVisualPanel bzVisualToolbox" data-docked={dock?.which==="toolbox"} aria-label="Toolbox">
       <div className="bzVisualPaneIntro"><span><Box size={16} aria-hidden="true"/> BUILD YOUR PAGE</span><h2>Toolbox</h2><small>Drag a control onto the page, or tap it to add.</small></div>
       <button type="button" className="cta bzVisualAddTray" aria-expanded={tray} onClick={()=>{Y(!tray);K(null);}}><Plus size={16}/> Add block</button>
       {tray&&<><label className="bzVisualToolSearch"><Search size={15} aria-hidden="true"/><input type="search" aria-label="Search controls" placeholder="Find a control…" value={toolQuery} onChange={e=>setToolQuery(e.target.value)}/></label>
       <div className="bzVisualToolFilters" role="group" aria-label="Control categories">{["All","Layout","Media","Shopping"].map(name=><button type="button" key={name} aria-pressed={toolGroup===name} onClick={()=>setToolGroup(name)}>{name}</button>)}</div>
       <div className="bzVisualTools">{toolsShown.map(([id,label])=>{const Icon=icons[id];return <button type="button" draggable={!locked} key={id} data-canvas-block-type={id} data-tool-group={toolboxGroup(id)} onDragStart={e=>{drag.current={type:id};e.dataTransfer.setData("text/plain",id);}} onDragEnd={()=>{drag.current=null;}} onClick={()=>add(id)}><span className="bzVisualToolTile" aria-hidden="true"><Icon size={18}/></span>{label}</button>;})}</div>
       {!toolsShown.length&&<small role="status">No matching controls. Try a different search or category.</small>}</>}
       <h3>This page</h3>
       <button type="button" aria-pressed={activePage.layout==="free"} disabled={locked} onClick={()=>{patchPage("layout",activePage.layout==="free"?"flow":"free");D("desktop");}}>Free placement</button>
       <button type="button" aria-pressed={select==="welcome"} onClick={()=>pick("welcome")}>Welcome Popup</button>
       <button type="button" aria-pressed={select==="announcement"} onClick={()=>pick("announcement")}>Announcement Bar</button>
       <button type="button" aria-pressed={select==="search"} onClick={()=>pick("search")}>Search bar</button>
       <button type="button" aria-pressed={select==="header-actions"||!!activeHeaderAction} onClick={()=>pick("header-actions")}>Header buttons</button>
       <button type="button" aria-pressed={select==="account-design"} onClick={()=>pick("account-design")}>Sign In / Sign Up</button>
       <button type="button" aria-pressed={select==="page"} onClick={()=>pick("page")}>Page background</button>
       <button type="button" aria-pressed={select==="logo"} onClick={()=>pick("logo")}>Header & logo</button>
       {storefrontPage&&<button type="button" aria-pressed={select==="store-footer"} onClick={()=>pick("store-footer")}>Store footer</button>}
       <button type="button" aria-pressed={select==="menu"} onClick={()=>pick("menu")}>Store menu</button>
       <button type="button" aria-pressed={select==="card"} onClick={()=>pick("card")}>Product card</button>
       <h3>Card templates</h3>
       {!cardTemplates.length&&<small>Design a Product card, then save it here as a reusable template.</small>}
       {cardTemplates.map(template=><button type="button" key={template.id} disabled={locked} onClick={()=>applyCardTemplate(template)} aria-label={"Apply "+template.name+" to all product cards"} aria-pressed={canvas.cardTemplateId===template.id}>{template.name}{canvas.cardTemplateId===template.id?" · Store default":""}</button>)}
     </aside>}
     <section className="bzVisualStage" data-device={device} aria-label="Page canvas">
       {!preview&&<div className="bzVisualFrameBar" aria-hidden="true"><span className="bzVisualFrameLights"><i/><i/><i/></span><strong>{canvasPages[page]}</strong><span>{device==="mobile"?"Mobile":"Desktop"} · Editing</span></div>}
       {select==="account-design"?<CanvasCopyScope edit={accountText}><CanvasAccountPreview legacy={legacyAccountAuth} overrides={canvas.accountAppearance} editCopy={accountText}
         brand={header.useCustom&&header.logo?{...brand,logo:header.logo}:brand} mode={accountMode} setMode={setAccountMode} device={device}/></CanvasCopyScope>:<>
       {(!preview||canvasAnnouncementFor(canvas,page,legacyAnnouncement))&&<div className="bzVisualAnnouncement" ref={announcementRow} data-editor={!preview}
         onClick={e=>{if(!preview&&!e.target.closest("[data-header-action]")){e.preventDefault();pick("announcement");}}}
         onDragOver={e=>{if(!preview&&!locked&&announcementButtonFromDrag())e.preventDefault();}}
         onDrop={e=>{if(preview||locked)return;const d=announcementButtonFromDrag();if(!d)return;e.preventDefault();e.stopPropagation();drag.current=null;addHeaderAction("announcement",d.source);}}>
          {(()=>{
            const current=canvasAnnouncementFor(canvas,page,legacyAnnouncement),actions=headerActions.filter(a=>a.zone==="announcement");
            const hasContent=current&&(current.messages?.length||actions.length);
            if(preview&&!hasContent)return null;
            return <CanvasCopyScope edit={announcementText}><AnnouncementBar preview config={current||{...announcement,enabled:true,messages:[]}} actions={
              actions.length?actions.map(a=><PreviewHeaderAction key={a.id} action={a} interactive={preview} selected={select} pick={pick} onMove={dropHeaderAction} editActionText={preview?undefined:editHeaderActionText}/>):
              !hasContent&&!preview?<button type="button" className="bzVisualAnnouncementDrop" onClick={()=>pick("announcement")}>Announcement Bar · Drop a button here</button>:null}/></CanvasCopyScope>;
          })()}
       </div>}
       <HeaderPreview editActionText={preview?undefined:editHeaderActionText} editSearchText={searchText} editMenuText={menuText} searchRef={headerRow} searchSlot={searchSlot} placeholder={placeholder} searchIcon={searchIcon} headerActions={headerActions} onMoveAction={dropHeaderAction} categoryArt={advanced.categories.items} placeSearch={preview?undefined:placeSearch} h={header} brand={brand} device={device} menu={menu} pages={original.pages} interactive={preview} selected={preview?"":select} pick={id=>{if(!preview)pick(id);}}/>
       <div ref={editor} className="bzVisualPage" data-canvas-container="" data-layout={activePage.layout} style={canvasBackground(activePage.color,activePage.image,activePage.appearance)} onPointerDown={e=>{if(e.target===e.currentTarget&&!preview)pick("page");}} onDragOver={e=>{if(!preview&&!e.target.closest(".bzCanvasHeroBlock button,.bzCanvasHeroBlock video,.bzCanvasRetailArrows button"))e.preventDefault();}} onDrop={e=>drop(e,activePage.blocks.length)}>
         {!preview&&!activePage.blocks.length&&<button type="button" className="bzVisualEmpty" onClick={()=>{pick("page");K({index:0,parent:""});openToolsForInsert();}}><Plus/> Start with a blank page<br/><small>Drag a control here or choose one from the Toolbox.</small></button>}
         {renderControls()}
         {!preview&&activePage.blocks.length>0&&<button type="button" className="bzVisualInsert" onDragOver={e=>e.preventDefault()} onDrop={e=>drop(e,activePage.blocks.length)} onClick={()=>{if(select.startsWith("icon-"))pick("page");K({index:activePage.blocks.length,parent:""});openToolsForInsert();}}>＋ Add a block here</button>}
         {select==="card"&&!preview&&<div className="bzVisualCards"><div><p>Front · {cardScopeLabel(cardScope,cardTarget)}</p><PreviewProductCard config={card} product={cardScope==="product"?targetProduct||cardSample:cardOriginBlock&&cardOrigin?.product||cardSample}/></div><div><p>Back · On hover</p><PreviewProductCard config={card} product={cardScope==="product"?targetProduct||cardSample:cardOriginBlock&&cardOrigin?.product||cardSample} showBack/></div></div>}
       </div>
       {nativePreview}
       {(showFooter||storefrontPage&&!preview)&&<div className="bzVisualStoreFooter" data-selected={!preview&&select==="store-footer"} aria-label="Store footer preview">
         {storefrontPage&&footerText&&<CanvasTextButton edit={footerText} label="Edit store footer text"/>}
         {storefrontPage&&!preview&&<button type="button" className="bzVisualStoreFooterLabel" aria-pressed={select==="store-footer"} onClick={()=>pick("store-footer")}>Select store footer</button>}
         {showFooter?<StudioRoot design={original} page={page} typography={advanced.typography}>{storefrontPage?
           <CanvasCopyScope edit={footerText}><StorefrontFooter brand={brand} design={{...original,canvas}} advanced={advanced.footer} choices={retailCategories} preview/></CanvasCopyScope>:
           <JourneyStoreFooter brand={brand}/>}</StudioRoot>:<small>The store footer is hidden in your current store settings.</small>}
       </div>}
       </>}
       {welcomePreview&&<CanvasCopyScope edit={welcomeText}><CanvasWelcomePopup config={welcome} preview device={device} editCopy={welcomeText} onClose={()=>setWelcomePreview(false)}/></CanvasCopyScope>}
       {preview&&quickPreview&&<StoreModal title={quickPreview.name} onClose={()=>setQuickPreview(null)}>
         <PreviewProductCard config={baseCard} product={quickPreview} test hideQuick/><p>{quickPreview.description}</p>
         <small>Preview only. No product is added to a real cart.</small>
       </StoreModal>}
       {!preview&&(select==="logo"||select.startsWith("icon-"))&&<section className="bzVisualLogoPreviews"><h2>Logo previews</h2><p>Desktop</p><HeaderPreview h={header} brand={brand} device="desktop" pick={pick}/><p>Mobile</p><HeaderPreview h={header} brand={brand} device="mobile" pick={pick}/></section>}
     </section>
     {!preview&&dock?.which==="properties"&&<div className="bzVisualDockSpace bzVisualProperties" aria-hidden="true" style={{height:dock.height}}/>}
     {!preview&&<aside id="bz-visual-properties" ref={propertiesPanel} tabIndex={-1} className="bzVisualPanel bzVisualProperties" data-docked={dock?.which==="properties"} aria-label="Properties">
       <div className="bzInspectorTop"><div className="bzVisualPaneIntro"><span><SlidersHorizontal size={16} aria-hidden="true"/> PROPERTIES</span>
       <h2>{block?canvasBlocks[block.type]:select.startsWith("icon-")?"Change "+selectedIcon+" icon":select==="page"?"Page background":select==="card"?"Product card":select==="menu"?"Store menu":select==="store-footer"?"Store footer":select==="cart"?"Cart layout & summary":select==="search"?"Search bar":select==="header-actions"||activeHeaderAction?"Header buttons":select==="announcement"?"Announcement Bar":select==="account-design"?"Sign In / Sign Up":select==="welcome"?"Welcome Popup":"Logo & placement"}</h2>
       {block&&block.label&&<small title={block.label}>{block.label}</small>}
       {!block&&select==="page"&&<small>Select anything on the canvas to edit its properties.</small>}
       </div>
       {block&&<div className="bzVisualTabs bzInspectorModes" role="group" aria-label="Property categories">{[["Content",Type],["Style",Paintbrush],["Interaction",Link2]].map(([x,Icon])=><button type="button" key={x} aria-pressed={tab===x} onClick={()=>{T(x);if(propertiesPanel.current)propertiesPanel.current.scrollTop=0;}}><Icon size={15}/>{x}</button>)}</div>}
       {select==="card"&&<div className="bzInspectorJumps" role="group" aria-label="Product card property sections">{cardInspectorSections.map(([key,label,Icon])=><button type="button" key={key} onClick={()=>jumpToProperty(key)}><Icon size={15}/>{label}</button>)}</div>}
       </div>

       {select==="store-footer"&&<><CanvasAppearanceControls label="Store footer colors" value={canvas.footerAppearance} legacy={{background:advanced.footer.background,color:advanced.footer.color}} edit={value=>updateCanvas(c=>({...c,footerAppearance:value}))}/>
         <p className="bzVisualStoreFooterHelp">Edit footer wording from the canvas. Manage links, contact details and newsletter settings under Exit Studio → Store Designer → Footer Designer.</p>
         {canvas.footerCopy&&<button type="button" className="secondary" onClick={()=>updateCanvas(c=>{const {footerCopy,...rest}=c;return rest;})}>Use Footer Designer text</button>}</>}
       {block&&<div className="bzVisualControlPlacement">
         <Select label="Place control inside" value={block.parent||""}
           choices={{"":"Page (top level)",...Object.fromEntries(activePage.blocks.filter(p=>p.type==="panel"&&canvasCanPlace(activePage.blocks,block.id,p.id)).map((p,i)=>[p.id,p.label||"Panel "+(i+1)]))}}
           edit={parent=>move(block.id,activePage.blocks.length,parent,{left:0,top:Math.max(0,...canvasChildren(activePage.blocks,parent).map(x=>x.top+x.height+16))})}/>
       </div>}
       {block&&<>
         {tab==="Content"&&<>
           {block.type==="panel"&&<>
             <p>Panels are containers. Drag controls into this panel, or select this panel and click a control in Toolbox.</p>
             <Select label="Panel layout" value={block.panel.mode} choices={canvasPanelModes} edit={v=>patchBlock("panel",{...block.panel,mode:v})}/>
             {block.panel.mode==="row"&&<Input label="Panel columns" type="number" min={1} max={4} value={block.panel.columns} edit={v=>patchBlock("panel",{...block.panel,columns:Math.min(4,Math.max(1,v))})}/>}
             <Input label="Space between controls (px)" type="number" min={0} max={64} value={block.panel.gap} edit={v=>patchBlock("panel",{...block.panel,gap:Math.min(64,Math.max(0,v))})}/>
             <Input label="Panel padding (px)" type="number" min={0} max={64} value={block.panel.padding} edit={v=>patchBlock("panel",{...block.panel,padding:Math.min(64,Math.max(0,v))})}/>
           </>}
           {block.type==="button"&&(()=>{
             const cfg=block.button||{style:"filled",icon:""},edit=values=>patchBlock("button",{...cfg,...values});
             return <>
               <fieldset className="bzCanvasAppearanceControls"><legend>Button style</legend><div className="bzVisualButtonPatterns">
                 {Object.entries(canvasButtonStyles).map(([id,name])=><button key={id} type="button" aria-pressed={cfg.style===id} className="bzCanvasControlButton" data-variant={id==="dropdown"?"outline":id} onClick={()=>edit({style:id})}>{name}{id==="dropdown"&&<ChevronDown size={14}/>}</button>)}
               </div></fieldset>
               <Input label="Button text" value={block.action} maxLength={60} edit={v=>patchBlock("action",v)}/>
               <CanvasIconPicker label="Button icon" value={cfg.icon} edit={v=>edit({icon:v})}/>
               {cfg.style==="dropdown"?<CanvasHeaderMenuEditor menu={cfg.menu} onChange={menu=>edit({menu})} customOnly {...{Input,Select,Source,locked}}/>:
                 <Input label="Button link" value={block.href} edit={v=>patchBlock("href",v)} placeholder="#catalog or https://"/>}
             </>;
           })()}
           {!["panel","button","finder"].includes(block.type)&&<LayoutPicker type={block.type} value={block.composition||(block.type==="hero"?"cover":"classic")} edit={v=>patchBlock("composition",v==="classic"?undefined:v)}/>}
           {block.type==="routine"&&<CanvasRoutineEditor config={block.routine} patch={v=>patchBlock("routine",v)} {...{Input,Select,Source,upload}} categories={retailCategories} catalog={catalog}/>}
           {block.type==="shelf"&&<CanvasShelfEditor {...{block,Input,Select,Check}} patch={patchBlock} catalog={catalog} categories={retailCategories}/>}
           {block.type==="lookbook"&&<CanvasLookbookEditor {...{block,Input,Select,Source,upload}} catalog={catalog} patch={patchBlock}/>}
           {block.type==="tiles"&&<CanvasTileEditor {...{block,Input,Select,Source,upload}} categories={retailCategories} patch={patchBlock}
             applyPreset={(tiles,label)=>pageAt(page,p=>({...p,blocks:p.blocks.map(b=>b.id===block.id?{...b,tiles,label}:b)}))}/>}
           {block.type==="finder"&&<CanvasFinderEditor config={block.finder} {...{Input,Select,Source,catalog}} shelves={activePage.blocks.filter(x=>x.type==="shelf")}
             onChange={v=>patchBlock("finder",v)}/>}
           {block.type==="products"&&<><CanvasProductsOptions config={canvasProductsSettings(block,original)} onChange={v=>patchBlock("productsPaging",v)} disabled={locked}/><CanvasProductImport disabled={locked} onImported={reloadCanvasProducts}/></>}
           {["products","shelf"].includes(block.type)&&<button type="button" onClick={()=>selectProductCard(block)}>Edit product card style</button>}
           <Input label="Title" value={block.label} edit={v=>patchBlock("label",v)} maxLength={100}/>
           {block.type!=="button"&&<RichTextEditor key={block.id} label="Section text" value={block.text} onChange={v=>patchBlock("text",v)} maxLength={canvasRichLimit} legacy={<p style={{whiteSpace:"pre-wrap"}}>{block.text}</p>}/>}
           {(block.composition!=="text"&&(block.type==="hero"||block.type==="image"||!!block.composition))&&<>
             <Source key={block.id} label={block.type==="hero"?"Cover photo":"Section image"} value={block.image} edit={v=>patchBlock("image",v)} upload={upload}/>
             <Input label="Image description" value={block.alt} edit={v=>patchBlock("alt",v)} maxLength={150}/>
           </>}
           {["hero","section","footer"].includes(block.type)&&<><Input label="Button text" value={block.action} edit={v=>patchBlock("action",v)} maxLength={60}/><Input label="Button link" value={block.href} edit={v=>patchBlock("href",v)} placeholder="#catalog or https://"/></>}
           {["hero","gallery"].includes(block.type)&&<><Select label="Layout" value={block.layout} choices={block.type==="hero"?{single:"Single image",slider:"Slider"}:{grid:"Grid",mosaic:"Collage",slider:"Slider"}} edit={v=>patchBlock("layout",v)}/>
             {(block.type==="gallery"||block.layout==="slider")&&<>
             {block.images.map((img,i)=><div className="bzVisualMediaRow" key={i}><img src={img.url} alt=""/><Input label={"Image "+(i+1)+" description"} value={img.alt} edit={v=>patchBlock("images",block.images.map((x,n)=>i===n?{...x,alt:v}:x))}/><button type="button" aria-label={"Remove image "+(i+1)} onClick={()=>patchBlock("images",block.images.filter((_,n)=>n!==i))}>×</button></div>)}
             {block.images.length<10&&<Source key={block.images.length} label="Add image or slide" value="" edit={url=>{if(url)patchBlock("images",[...block.images,{url,alt:""}]);}} upload={upload}/>}</>}
           </>}
         </>}
         {tab==="Style"&&<><CanvasAppearanceControls value={block.appearance} legacy={{background:block.background,color:block.color}} edit={v=>patchBlock("appearance",v)}/>
           {<Source label="Background image" value={!block.composition&&!["hero","image"].includes(block.type)?block.backgroundImage||block.image:block.backgroundImage} edit={v=>patchBlock(!block.backgroundImage&&!block.composition&&!["hero","image"].includes(block.type)?"image":"backgroundImage",v)} upload={upload}/>}
           <Select label="Text alignment" value={block.align} choices={["left","center","right"]} edit={v=>patchBlock("align",v)}/>
           <Input label="Width (%)" type="number" min={20} max={100} value={block.width} edit={v=>patchBlock("width",Math.min(100,Math.max(20,v)))}/>
           <Input label="Left position (%)" type="number" min={0} max={100-block.width} value={block.left} edit={v=>patchBlock("left",Math.min(100-block.width,Math.max(0,v)))}/>
           <Input label="Top position (px)" type="number" min={0} max={10000} value={block.top} edit={v=>patchBlock("top",Math.min(10000,Math.max(0,v)))}/>
           <Input label="Minimum height (px)" type="number" min={24} max={760} value={block.height} edit={v=>patchBlock("height",Math.min(760,Math.max(24,v)))}/>
           {(block.type==="hero"||block.type==="image"||!!block.composition)&&<Select label="Image fit" value={block.fit} choices={["cover","contain"]} edit={v=>patchBlock("fit",v)}/>}
         </>}
         {tab==="Interaction"&&<>
           <EffectControl value={block.hover} edit={v=>patchBlock("hover",v)}/>
           {block.type==="hero"&&<><Select label="Trigger" value={block.trigger} choices={["hover","click"]} edit={v=>patchBlock("trigger",v)}/><Select label="Reveal" value={block.mediaKind} choices={{video:"Video",gif:"GIF"}} edit={v=>patchBlock("mediaKind",v)}/><Source key={block.mediaKind} label="Promo media HTTPS URL" value={block.media} edit={v=>patchBlock("media",v)} validator={v=>canvasPromo(v,block.mediaKind)?canvasUrl(v):""} upload={(file,done)=>uploadPromo(file,done,block.mediaKind)} uploadLabel={block.mediaKind==="gif"?"Upload GIF":"Upload video"} accept={block.mediaKind==="gif"?"image/gif,.gif":"video/mp4,video/webm,.mp4,.webm"}/><p>Upload a public {block.mediaKind==="gif"?"GIF up to 1 MiB":"MP4 or WebM video up to 15 MB"}, or paste a direct MP4, WebM or GIF link. YouTube and Vimeo links must allow embedding. On mobile, tap the banner to reveal the promo.</p></>}
           {block.type==="gallery"&&<Select label="On click" value={block.click} choices={{lightbox:"Open full screen",none:"Do nothing"}} edit={v=>patchBlock("click",v)}/>}
         </>}
         <div className="bzVisualTabs"><button type="button" aria-label="Move up" disabled={locked||controlIndex<1} onClick={()=>moveSibling(-1)}><ArrowUp size={16}/></button><button type="button" aria-label="Move down" disabled={locked||controlIndex>=siblings.length-1} onClick={()=>moveSibling(1)}><ArrowDown size={16}/></button><button type="button" aria-label="Delete control" title={block.type==="panel"?"Remove panel and keep its controls":undefined} disabled={locked} onClick={()=>{pageAt(page,p=>({...p,blocks:removeCanvasControl(p.blocks,block.id)}));K(null);pick("page");}}><Trash2 size={16}/></button></div>
       </>}
       {!block&&select==="page"&&<>
         <p>In Free placement, drag a selected block by its label. Resize full-width blocks before moving them sideways. Controls grow to fit their content and make room for controls below. Mobile storefronts stack the blocks.</p>
         <Select label="Canvas layout" value={activePage.layout} choices={{flow:"Responsive rows",free:"Free placement"}} edit={v=>patchPage("layout",v)}/>
         <CanvasAppearanceControls label="Page colors" value={activePage.appearance} legacy={{background:activePage.color}} edit={v=>patchPage("appearance",v)} backgroundLabel="Page background color"/>
         <Source key={page} label="Page background image" value={activePage.image} edit={v=>patchPage("image",v)} upload={upload}/>
         {page==="home"&&!canvas.pages.home&&<><button type="button" className="secondary" onClick={()=>pageAt("home",()=>({...emptyPage}))}>Use a blank home page</button><button type="button" className="secondary" onClick={startFromStore}>Start from store branding</button></>}
         {page==="home"&&canvas.pages.home&&<button type="button" className="secondary" onClick={()=>{if(window.confirm("Restore the existing storefront layout in this draft?"))updateCanvas(c=>{const {templateId,...rest}=c,pages={...c.pages};delete pages.home;return {...rest,pages};});}}>Use existing home layout</button>}
         {page==="bag"&&<button type="button" onClick={()=>pick("cart")}>Cart layout & summary</button>}
         {!["home","bag","product","receipt"].includes(page)&&<><Select label="Checkout mode" value={flow.mode} choices={{one:"One page",sequential:"Sequential",custom:"Custom steps"}} edit={v=>setFlow("mode",v)}/><Check label="Separate review step" value={flow.review} edit={v=>setFlow("review",v)}/><Select label="Order summary" value={flow.summaryPosition} choices={["left","right","bottom"]} edit={v=>setFlow("summaryPosition",v)}/><Input label="Place order label" value={flow.placeLabel} edit={v=>setFlow("placeLabel",v)}/></>}
         {page==="receipt"&&<Input label="Thank-you heading" value={journey.confirmation.heading} edit={v=>apply(d=>({...d,journey:{...d.journey,confirmation:{...d.journey.confirmation,heading:v}}}))}/>}
       </>}
       {!block&&select==="search"&&<>
         <p>Drag the search bar along the header row, or choose a position here.</p>
         <Select label="Search bar position" value={canvas.search||""} choices={{"":"Keep existing search settings",...canvasSearchSlots,hidden:"Hide search box"}} edit={v=>updateCanvas(c=>({...c,search:v||undefined}))}/>
         <Input label="Search placeholder" value={placeholder} maxLength={80} edit={v=>updateCanvas(c=>({...c,searchPlaceholder:v}))}/>
         <Check label="Show separate search icon on the right" value={searchIcon} edit={v=>updateCanvas(c=>({...c,searchIcon:v}))}/>
         <button type="button" onClick={()=>pick("header-actions")}>Edit buttons beside search</button>
         <button type="button" onClick={()=>pick("icon-search")}>Change search icon</button>
       </>}
       {!block&&(select==="header-actions"||activeHeaderAction)&&<>
         <p>Drag a button to either side of the search box or next to another button. Buttons stay in the header and wrap on smaller screens.</p>
         <button type="button" disabled={locked||headerActions.length>=canvasHeaderActionLimit} onClick={()=>addHeaderAction("header")}>Add header button</button>
         {headerActions.length>0&&<Select label="Edit header button" value={activeHeaderAction?.id||""} choices={{"":"Choose a button",...Object.fromEntries(headerActions.map(a=>[a.id,a.label||"Untitled button"]))}} edit={v=>pick(v||"header-actions")}/>}
         {activeHeaderAction&&(()=>{
           const a=activeHeaderAction,peers=headerActions.filter(x=>a.zone==="announcement"?x.zone==="announcement":x.zone!=="announcement"&&x.side===a.side),index=peers.findIndex(x=>x.id===a.id);
           return <React.Fragment key={a.id}>
             {!preview&&!locked&&<CanvasTextButton edit={editHeaderActionText(a)} label="Edit header button text on canvas"/>}
             <Input label="Button label" value={a.label} maxLength={48} edit={v=>patchHeaderAction(a.id,{label:v})}/>
             <Input label="Button subtitle" value={a.subtitle} maxLength={60} edit={v=>patchHeaderAction(a.id,{subtitle:v})}/>
             <Select label="Button behavior" value={a.behavior||"link"} choices={{link:"Open a link",dropdown:"Open a dropdown menu",store:"Run a store action"}} edit={v=>patchHeaderAction(a.id,{behavior:v,...(v==="store"?{storeAction:a.storeAction||"signin"}:{})})}/>
             {a.behavior==="dropdown"?<CanvasHeaderMenuEditor menu={a.menu} onChange={menu=>patchHeaderAction(a.id,{menu})}
               {...{Input,Select,Source,locked}} categories={storeCategories(catalog).filter(Boolean)}
               pages={Object.entries(original.pages).filter(([,p])=>p.published).map(([id,p])=>[id,p.title||id])}
               policies={advanced.footer.enabled?advanced.footer.links.filter(p=>p.kind==="policy"&&p.published).map(p=>[p.id,p.label||p.title]):[]}/>:
               a.behavior==="store"?<Select label="Store action" value={a.storeAction} choices={canvasStoreActions} edit={v=>patchHeaderAction(a.id,{storeAction:v})}/>:
               <><Source label="Button destination (HTTPS or #section)" value={a.href} validator={canvasLink} inputType="text" hint="Use HTTPS or a section link like #catalog." edit={v=>patchHeaderAction(a.id,{href:v})}/>
               {!a.href&&<small>Add a destination to show this button on your live store.</small>}</>}
             <CanvasIconPicker label="Button icon" value={a.icon} edit={v=>patchHeaderAction(a.id,{icon:v})}/>
             <Select label="Button style" value={a.style} choices={{plain:"Plain link",button:"Outlined button"}} edit={v=>patchHeaderAction(a.id,{style:v})}/>
             <Select label="Button placement" value={a.zone||"header"} choices={{header:"Beside search in header",announcement:"Inside Announcement Bar"}} edit={v=>moveHeaderAction(a.id,v==="header"?"search":"zone",false,v)}/>
             {a.zone!=="announcement"&&<Select label="Position beside search" value={a.side} choices={{before:"Before search",after:"After search"}} edit={v=>moveHeaderAction(a.id,"search",v==="before","header")}/>}
             <div className="bzVisualTabs"><button type="button" disabled={index<1||locked} aria-label="Move header button earlier" onClick={()=>moveHeaderAction(a.id,peers[index-1].id,true)}><ArrowUp size={16}/></button><button type="button" disabled={index>=peers.length-1||locked} aria-label="Move header button later" onClick={()=>moveHeaderAction(a.id,peers[index+1].id,false)}><ArrowDown size={16}/></button><button type="button" disabled={locked} onClick={()=>{updateCanvas(c=>({...c,headerActions:(c.headerActions||[]).filter(x=>x.id!==a.id)}));pick("header-actions");}}>Remove button</button></div>
           </React.Fragment>;
         })()}
       </>}
       {!block&&select==="welcome"&&<CanvasWelcomeEditor config={welcome} pages={welcomePages} {...{Input,Select,Check,Source,upload}} preview={()=>setWelcomePreview(true)}
         edit={(key,value)=>updateCanvas(c=>({...c,welcome:{...(c.welcome||welcome),[key]:value}}))}/>}
       {!block&&select==="announcement"&&<>
         {announcementText&&<CanvasTextButton edit={announcementText} label="Edit announcement text on canvas"/>}
         <Check label="Show Announcement Bar" value={announcement.enabled} edit={v=>patchAnnouncement("enabled",v)}/>
         <fieldset className="bzCanvasAppearanceControls"><legend>Show on these pages</legend>
           <div className="bzVisualAnnouncementActions"><button type="button" onClick={()=>patchAnnouncement("pages",Object.keys(announcementPages))}>Select all</button><button type="button" onClick={()=>patchAnnouncement("pages",[])}>Clear all</button></div>
           {Object.entries(announcementPages).map(([key,label])=><Check key={key} label={label} value={announcement.pages.includes(key)} edit={v=>patchAnnouncement("pages",v?[...announcement.pages,key]:announcement.pages.filter(k=>k!==key))}/>)}
           <small>Shipping, payment and other steps apply when the checkout uses separate pages.</small>
         </fieldset>
         <Select label="Announcement arrangement" value={announcement.layout||"split"} choices={{split:"Message left, buttons right",reverse:"Buttons left, message right",stack:"Message above buttons"}} edit={v=>patchAnnouncement("layout",v)}/>
         <button type="button" disabled={locked||headerActions.length>=canvasHeaderActionLimit} onClick={()=>addHeaderAction("announcement")}>Add button to announcement</button>
         <small>Drag header buttons or a Button control into the announcement. Its buttons stay still when the message scrolls.</small>
         <Select label="Announcement motion" value={announcement.motion} choices={{static:"Static",scroll:"Scrolling"}} edit={v=>patchAnnouncement("motion",v)}/>
         <CanvasAppearanceControls label="Announcement colors" value={announcement.appearance} legacy={{background:announcement.background,color:announcement.color}} edit={v=>patchAnnouncement("appearance",v)}/>
         {announcement.messages.map((m,i)=><fieldset key={i} className="bzCanvasAppearanceControls"><legend>Message {i+1}</legend>
           <Input label={"Announcement message "+(i+1)} value={m.text} maxLength={240} edit={v=>patchAnnouncement("messages",announcement.messages.map((x,j)=>j===i?{...x,text:v}:x))}/>
           <Source label={"Announcement link "+(i+1)} value={m.url} edit={v=>patchAnnouncement("messages",announcement.messages.map((x,j)=>j===i?{...x,url:v}:x))}/>
           <button type="button" aria-label={"Remove announcement "+(i+1)} onClick={()=>patchAnnouncement("messages",announcement.messages.filter((_,j)=>j!==i))}>Remove message</button>
         </fieldset>)}
         <button type="button" disabled={announcement.messages.length>=8} onClick={()=>patchAnnouncement("messages",[...announcement.messages,{text:"",url:""}])}>Add announcement</button>
         {canvas.announcement&&<button type="button" className="secondary" onClick={()=>updateCanvas(c=>({...c,announcement:undefined}))}>Restore existing announcement</button>}
       </>}
       {!block&&select==="cart"&&<>
         <button type="button" className="secondary" onClick={()=>pick("page")}>Back to page settings</button>
         <Select label="Cart display" value={cart.layout} choices={{default:"Follow checkout settings","right-drawer":"Right-side drawer","left-drawer":"Left-side drawer",page:"Full page"}} edit={v=>patchCart("layout",v)}/>
         {["page","default"].includes(cart.layout)&&<><Select label="Summary position on full page" value={cart.summary} choices={{right:"Right of items",left:"Left of items",bottom:"Below items"}} edit={v=>patchCart("summary",v)}/><Check label="Keep summary visible on scroll" value={cart.sticky} edit={v=>patchCart("sticky",v)}/></>}
         <Input label="Cart heading" value={cart.title} maxLength={60} placeholder="Your bag" edit={v=>patchCart("title",v)}/>
         <Input label="Summary heading" value={cart.summaryTitle} maxLength={60} placeholder="Order summary" edit={v=>patchCart("summaryTitle",v)}/>
         <Check label="Show item amount" value={cart.showAmount} edit={v=>patchCart("showAmount",v)}/>
         <Check label="Show unit price" value={cart.showUnitPrice} edit={v=>patchCart("showUnitPrice",v)}/>
         <fieldset className="bzCanvasAppearanceControls"><legend>Summary rows</legend>
          {Object.entries(canvasCartRows).map(([k,label])=><Check key={k} label={"Show "+label.toLowerCase()+" in summary"} value={cart.rows.includes(k)} edit={v=>patchCart("rows",v?[...cart.rows,k]:cart.rows.filter(x=>x!==k))}/>)}
          <ol className="bzVisualCartOrder">{cart.rows.map((k,i)=><li key={k}><span>{canvasCartRows[k]}</span><button type="button" aria-label={"Move "+canvasCartRows[k]+" up"} disabled={i===0} onClick={()=>moveCartRow(i,-1)}>↑</button><button type="button" aria-label={"Move "+canvasCartRows[k]+" down"} disabled={i===cart.rows.length-1} onClick={()=>moveCartRow(i,1)}>↓</button></li>)}<li>Total (always shown)</li></ol>
          <small>Quantity controls stay on the items. These settings only change the display, not the order calculation.</small>
         </fieldset>
         <CanvasAppearanceControls label="Summary colors" value={cart.appearance} edit={v=>patchCart("appearance",v)}/>
         <EffectControl value={cart.hover} edit={v=>patchCart("hover",v)}/>
         {canvas.cart&&<button type="button" className="secondary" onClick={()=>updateCanvas(c=>{const {cart,...rest}=c;return rest;})}>Restore original cart</button>}
       </>}
       {!block&&select==="menu"&&<>
         <Select label="Category dropdown layout" value={menu.mega?"wide":"list"} choices={{list:"Simple list",wide:"Wide menu with category images"}}
           edit={v=>updateCanvas(c=>({...c,menu:{...(c.menu||startingMenu),mega:v==="wide"}}))}/>
         {menu.mega&&<small>Group links under a dropdown. Category images come from the Category Showcase settings.</small>}
         <StoreMenuEditor draftMenu={menu} onDraftChange={fn=>updateCanvas(c=>({...c,menu:fn(c.menu||startingMenu)}))} products={catalog} pages={original.pages}/>
         <button type="button" onClick={()=>pick("icon-menu")}>Change menu icon</button>
         {canvas.menu&&<button type="button" onClick={()=>updateCanvas(c=>{const {menu,...rest}=c;return rest;})}>Use existing store menu</button>}
       </>}
       {!block&&select==="account-design"&&<CanvasAccountControls mode={accountMode} setMode={setAccountMode}
         config={canvas.accountAppearance?.[accountMode]||customerAuthAppearance(legacyAccountAuth,canvas.accountAppearance,accountMode)}
         onChange={appearance=>updateCanvas(c=>({...c,accountAppearance:{...c.accountAppearance,[accountMode]:appearance}}))}
         reset={canvas.accountAppearance?.[accountMode]?()=>updateCanvas(c=>{
           const rest={...c.accountAppearance};delete rest[accountMode];
           return {...c,accountAppearance:Object.keys(rest).length?rest:undefined};
         }):undefined} {...{Input,Select,Check,Source,Color,upload}}/>}
       {!block&&select==="card"&&<>
         <div className="bzVisualCardOrigin">
           {cardOriginBlock&&<><strong>{cardOriginBlock.label||canvasBlocks[cardOriginBlock.type]}</strong>
             {cardOrigin.product&&<span>{cardOrigin.product.name} · Row {originSlot.row}, column {originSlot.column}</span>}
           </>}
           <small>These styles are shared across the store. The default applies to all product cards; row or column rules apply to that position in every product grid, not just this product or section.</small>
           {cardOriginBlock?.type==="shelf"&&<button type="button" onClick={()=>{selectFromControlsBar(cardOriginBlock.id);revealCardProperties();}}>Edit this shelf’s layout</button>}
         </div>
         <fieldset className="bzCanvasAppearanceControls">
           <legend>Reusable product card templates</legend>
           <p>Save the default card design under your own name. Apply it from the Toolbox to use that design across the store. Applying a template replaces the current card layout and row/column overrides; you can Undo.</p>
           <Input label="Card template name" value={cardTemplateName} maxLength={48} edit={setCardTemplateName}/>
           <button type="button" disabled={locked||!cardTemplateName.trim()||cardScope!=="default"||cardTemplates.length>=canvasCardTemplateLimit} onClick={saveCardTemplate}>Save card template</button>
           {cardScope!=="default"&&<small>Switch Style applies to → Default (all cards) to save a template.</small>}
           {cardTemplates.length>=canvasCardTemplateLimit&&<small>Remove a template before saving another.</small>}
           {cardTemplates.map(template=><div className="bzVisualTabs" key={template.id}>
             <button type="button" disabled={locked} onClick={()=>applyCardTemplate(template)} aria-label={"Use "+template.name+" as store default"}>{template.name}{canvas.cardTemplateId===template.id?" · Active":""}</button>
             <button type="button" disabled={locked} aria-label={"Delete card template "+template.name} onClick={()=>removeCardTemplate(template.id)}><Trash2 size={16} aria-hidden="true"/></button>
           </div>)}
         </fieldset>
         <div className="bzVisualCardTargets" tabIndex={-1} data-inspector-section="card-scope">
           <Select label="Style applies to" value={cardScope} choices={cardScopes} edit={scope=>{
             if(scope==="product")setCardProduct(targetProduct?.id??cardOrigin?.product?.id??catalog[0]?.id??null);
             if(originSlot&&scope==="row")setCardRow(originSlot.row);
             if(originSlot&&scope==="column")setCardColumn(originSlot.column);
             setCardScope(scope);
           }}/>
           {cardScope==="product"&&<label>Product
             <select aria-label="Style product" value={cardProduct??""} onChange={e=>setCardProduct(Number(e.target.value))}>
               {!targetProduct&&<option value={cardProduct??""} disabled>{catalog.length?"Choose a product":"No products available"}</option>}
               {catalog.map(p=><option key={p.id} value={p.id}>{p.name} · #{p.id}</option>)}
             </select>
           </label>}
           {cardScope==="row"&&<Input label="Row number" type="number" min={1} max={999} value={cardRow} edit={n=>setCardRow(Math.min(999,Math.max(1,Math.trunc(n)||1)))}/>}
           {cardScope==="column"&&<Select label="Column number" value={cardColumn} choices={["1","2","3","4","5","6"]} edit={v=>setCardColumn(Number(v))}/>}
           {cardScope!=="default"&&<p>{rule?"Custom style applied.":"Uses the inherited style until you change a setting."} {cardScope==="column"&&cardColumn>originColumns?"This column is not present at the current preview width.":""}</p>}
           {rule&&<button type="button" onClick={removeCardRule}>Remove this style override</button>}
           {!!Object.keys(baseCard.rules||{}).length&&<Select label="Jump to a saved style" value={rule?ruleKey:""} choices={Object.fromEntries([["","Choose a style"],...Object.keys(baseCard.rules).map(k=>{const [scope,n]=k.split(":");return [k,cardScopeLabel(scope,n)];})])} edit={v=>{if(!v)return;const [scope,n]=v.split(":");setCardScope(scope);if(scope==="product")setCardProduct(Number(n));if(scope==="row")setCardRow(Number(n));if(scope==="column")setCardColumn(Number(n));}}/>}
           <small>Product settings take priority over rows, columns, alternating rows and defaults. They stay with the product when the grid changes.</small>
           {editingPattern&&stagedProducts.length>canvasProducts.length&&<small>Sample cards are shown here only to help you design the grid.</small>}
         </div>

         {cardOriginBlock?.type!=="shelf"&&<><Select label="Cards per row · Desktop" value={baseCard.desktopColumns} choices={["1","2","3","4","5","6"]} edit={v=>patchCard("desktopColumns",Number(v))}/>
         <Select label="Cards per row · Mobile" value={baseCard.mobileColumns} choices={["1","2","3"]} edit={v=>patchCard("mobileColumns",Number(v))}/></>}

         <Select label="Shape" value={card.shape} choices={["circle","rounded","square"]} edit={v=>patchCard("shape",v)}/>
         <EffectControl label="Hover effect" value={card.hover} edit={v=>patchCard("hover",v)}/>
         <h3 tabIndex={-1} data-inspector-section="card-front">Front of card</h3>
         <Select label="Image crop focus" value={card.imagePosition} choices={{top:"Top",center:"Center",bottom:"Bottom"}} edit={v=>patchCard("imagePosition",v)}/>
         <CanvasAppearanceControls label="Front colors" value={card.appearance} legacy={{background:card.background,color:card.color}} backgroundLabel="Front background color" textLabel="Front text color" edit={v=>patchCard("appearance",v)}/>
         <Select label="Text backdrop" value={card.frontContrast} choices={{soft:"Light tinted panel",dark:"Dark panel",none:"No panel"}} edit={v=>patchCard("frontContrast",v)}/>
         <Check label="Show product name on front" value={card.frontTitle} edit={v=>patchCard("frontTitle",v)}/>
         {card.frontTitle&&<Color label="Front name color" value={card.frontNameColor} edit={v=>patchCard("frontNameColor",v)}/>}
         {["above","below","overlay"].includes(card.price)&&<Color label="Front price color" value={card.frontPriceColor} edit={v=>patchCard("frontPriceColor",v)}/>}
         <fieldset className="bzVisualCardBadges" tabIndex={-1} data-inspector-section="card-badges">
           <legend>Product-card badges</legend>
           <p>Add up to two badges. For “Limited Edition”, add that tag to the products you choose in Product Addition or Inventory Tools.</p>
           <datalist id="bz-canvas-card-badge-tags">{productTagChoices(catalog).map(tag=><option key={tag} value={tag}/>)}</datalist>
           {["badgeOne","badgeTwo"].map((key,index)=>{
             const badge=card[key]||cleanCanvasCardBadge(index===0?{label:"Limited Edition",tag:"Limited Edition"}:{label:"",background:"#195845"});
             const raw=cardScope==="default"?canvas.card?.[key]:canvas.card?.rules?.[ruleKey]?.[key];
             const editing={...badge,...raw};
             const n=index+1, change=(field,value)=>patchCard(key,{...editing,[field]:value});
             return <fieldset key={key} className="bzVisualCardBadge"><legend>Badge {n}</legend>
               <Check label={"Show badge "+n} value={badge.enabled} edit={v=>change("enabled",v)}/>
               {badge.enabled&&<>
                 <Input label={"Badge "+n+" label"} value={editing.label} edit={v=>change("label",v)} maxLength={36} placeholder="Limited Edition"/>
                 <Select label={"Badge "+n+" shows on"} value={badge.audience} choices={{tag:"Products with a tag",all:"All products"}} edit={v=>change("audience",v)}/>
                 {badge.audience==="tag"&&<Input label={"Badge "+n+" tag"} value={editing.tag} edit={v=>change("tag",v)} list="bz-canvas-card-badge-tags" maxLength={48} placeholder="Limited Edition"/>}
                 <Select label={"Badge "+n+" shape"} value={badge.shape} choices={canvasCardBadgeStyles} edit={v=>change("shape",v)}/>
                 <Color label={"Badge "+n+" color"} value={badge.background} edit={v=>change("background",v)}/>
                 <Color label={"Badge "+n+" text color"} value={badge.color} edit={v=>change("color",v)}/>
               </>}
             </fieldset>;
           })}
         </fieldset>
         <Select label="Price placement" value={card.price} choices={{above:"Above product name",below:"Below product name",overlay:"Price badge on image",back:"Back of card",hidden:"Hide price"}} edit={v=>patchCard("price",v)}/>
         <h3 tabIndex={-1} data-inspector-section="card-actions">Card actions</h3>
         <Select label="Card action" value={card.action==="plus"?"add":card.action} choices={{both:"Add to bag and View details",add:"Add to bag",details:"View details"}} edit={v=>patchCard("action",v)}/>
         {card.action!=="details"&&<><Select label="Add button format" value={card.addFormat} choices={{plus:"Plus sign (+)",text:"Button text"}} edit={v=>patchCard("addFormat",v)}/>
           {card.addFormat==="text"&&<><Input label="Add button text" value={editedAddLabel} placeholder="Add to bag" edit={v=>patchCard("addLabel",v)} maxLength={32}/><small>Type the label shoppers will see, or leave it blank for “Add to bag”.</small></>}</>}
         <Select label="Show card action on" value={card.actionSide} choices={{front:"Front",back:"Back",both:"Both sides",hidden:"Hide"}} edit={v=>patchCard("actionSide",v)}/>
         <CanvasQuickLookEditor value={card.quickLook} edit={v=>patchCard("quickLook",v)} {...{Input,Select}}/>
         <h3 tabIndex={-1} data-inspector-section="card-back">Back of card</h3>
         {card.hover==="none"&&<p>Choose a hover effect to enable the back.</p>}
         <Select label="Back layout" value={card.backLayout} choices={{cover:"Full image with overlay",stack:"Image above details",split:"Image beside details"}} edit={v=>patchCard("backLayout",v)}/>
         <CanvasAppearanceControls label="Back colors" modeLabel="Back background style" value={card.backAppearance} legacy={{background:card.backBackground,color:card.backColor}} backgroundLabel="Back background color" textLabel="Back text color" edit={v=>patchCard("backAppearance",v)}/>
         <p>Variants appear on the back when the product has options.</p>
         <Select label="Back image" value={card.backImageMode} choices={{none:"No image",alternate:"Next product gallery image",custom:"Custom image"}} edit={v=>patchCard("backImageMode",v)}/>
         {card.backImageMode==="custom"&&<Source label="Card back image" value={card.backImage} edit={v=>patchCard("backImage",v)} upload={upload}/>}
         <Check label="Show product name on back" value={card.backTitle} edit={v=>patchCard("backTitle",v)}/>
         <Check label="Show product description on back" value={card.backDescription} edit={v=>patchCard("backDescription",v)}/>
         <h3 tabIndex={-1} data-inspector-section="card-sharing">Sharing</h3>
         <Select label="Share button placement" value={card.sharePlacement} choices={{inside:"Inside both faces",front:"Inside front only",back:"Inside back only",hidden:"Hide"}} edit={v=>patchCard("sharePlacement",v)}/>
         <p>Choose share destinations. If none are selected, visitors can still copy the product link. Instagram copies the product link for pasting.</p>
         <div className="bzVisualGlyphs">{Object.entries(canvasSocial).map(([k,label])=><button type="button" key={k} title={label} aria-label={label} aria-pressed={card.share.includes(k)} onClick={()=>patchCard("share",card.share.includes(k)?card.share.filter(x=>x!==k):[...card.share,k])}><CanvasSocialIcon name={k}/></button>)}</div>
         <CanvasIconPicker label="Share icon" value={card.shareIcon} allowNone={false} suggested={canvasIcons.share} edit={v=>patchCard("shareIcon",v)}/><Source label="Custom share icon" value={card.shareImage} edit={v=>patchCard("shareImage",v)} upload={upload}/>
       </>}
       {select.startsWith("icon-")&&<section role="complementary" aria-label="Icon library" className="bzVisualIconInspector">
         <button type="button" className="secondary" onClick={()=>{pick("page");setDock(null);setHiddenPanels(old=>({...old,toolbox:false}));}}>Back to toolbox</button>
         <div className="bzVisualTabs" role="group" aria-label="Icon library options">{["Store","Social","Share"].map(x=><button type="button" key={x} aria-pressed={category===x} onClick={()=>{G(x);X("");}}>{x}</button>)}</div>
         {category==="Store"?<>
           <CanvasIconPicker key={selectedIcon} label={"Choose "+selectedIcon+" icon"} value={selectedImage?"":header.icons[selectedIcon]} edit={choiceIcon} allowNone={false} suggested={canvasIcons[selectedIcon]} inline/>
           <Source label="Custom icon" value={selectedImage} edit={url=>patchHeader("custom",{...header.custom,[selectedIcon]:url})} upload={upload}/>
         </>:<>
           <Input label="Search social icons" type="search" value={search} edit={X}/>
           <div className="bzVisualGlyphs">{Object.entries(canvasSocial).filter(([id,label])=>(category!=="Social"||id!=="copy")&&label.toLowerCase().includes(search.toLowerCase())).map(([id,label])=><button type="button" key={id} title={label} aria-label={label} aria-pressed={card.share.includes(id)} onClick={()=>patchCard("share",card.share.includes(id)?card.share.filter(x=>x!==id):[...card.share,id])}><CanvasSocialIcon name={id}/></button>)}</div>
           <p>Enabled icons appear in the product Share menu.</p>
         </>}
       </section>}
       {!block&&(select==="logo"||select.startsWith("icon-"))&&<>
         {select==="logo"&&<fieldset className="bzCanvasAppearanceControls"><legend>Header icons</legend><div className="bzVisualHeaderIconShortcuts">
           {[["menu","Menu"],["search","Search"],["wishlist","Wishlist"],["bag","Bag"]].map(([kind,label])=><button type="button" key={kind} aria-label={"Choose header "+label.toLowerCase()+" icon"} onClick={()=>pick("icon-"+kind)}><CanvasIcon kind={kind} header={header}/>{label}</button>)}
         </div></fieldset>}
         <Source label="Store logo" value={header.logo} edit={v=>patchHeader("logo",v)} upload={(f,done)=>upload(f,done,true)}/>
         <div className="bzVisualRecommendation"><Sparkles size={18}/><h3>Recommended for your header</h3><p>Desktop · Left<br/>Mobile · Center</p><small>{ratio&&ratio[0]/ratio[1]>=1.65?"Wide logo fits beside the menu.":"Keep the logo compact to leave room for menu and bag."}</small>
         <button type="button" className="cta" onClick={()=>updateCanvas(c=>({...c,header:{...recommendCanvasLogo(...(ratio||[1,1]),c.header),useCustom:true}}))}>Apply recommendation</button></div>
         <details><summary>Adjust manually</summary><Select label="Desktop placement" value={header.desktop} choices={["left","center","right"]} edit={v=>patchHeader("desktop",v)}/><Select label="Mobile placement" value={header.mobile} choices={["left","center","right"]} edit={v=>patchHeader("mobile",v)}/>
           <Input label="Desktop logo width" type="number" min={24} max={240} value={header.desktopWidth} edit={v=>patchHeader("desktopWidth",v)}/><Input label="Mobile logo width" type="number" min={24} max={160} value={header.mobileWidth} edit={v=>patchHeader("mobileWidth",v)}/>
           <Check label="Use store name without an image" value={!!header.textOnly} edit={v=>patchHeader("textOnly",v)}/><Check label="Show store name beside logo" value={header.showName} edit={v=>patchHeader("showName",v)}/><Check label="Sticky header" value={header.sticky} edit={v=>patchHeader("sticky",v)}/><CanvasAppearanceControls label="Header colors" value={header.appearance} legacy={header.useCustom?{background:header.background,color:header.color}:undefined} backgroundLabel="Header background" textLabel="Icon and text color" edit={v=>patchHeader("appearance",v)}/><EffectControl value={header.hover} edit={v=>patchHeader("hover",v)}/></details>
       </>}
     </aside>}
   </div>
 </main>;
}
