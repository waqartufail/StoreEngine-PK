import {expandedBusinessTemplates,catalogDirections} from "./templatePresets.mjs";
import {templatePhotography,templateTierLabel} from "./templatePhotography.mjs";
// Original, deterministic category artwork. No network, paid imagery or merchant HTML.
// SVGs contain only fixed artwork paths and trusted palette values.
const profiles = {
 grocery:["#163f34","#a7c957","Fresh finds","Everyday essentials","leaf"],
 clothing:["#263c59","#d9ab8a","Find your style","Everyday collections","shirt"],
 phone:["#182d50","#6bd4ee","Stay connected","Phones and accessories","phone"],
 craft:["#643c32","#e9ad76","Made with care","Discover handmade goods","craft"],
 retail:["#263e50","#e8b66b","Discover something new","Shop the collection","bag"],
 couture:["#39253e","#d7b5d1","The style edit","Discover the collection","dress"],
 jewel:["#292027","#dfbb70","Timeless details","Discover jewellery","gem"],
 beauty:["#61394c","#f4c4cd","Your beauty ritual","Explore skincare and beauty","bottle"],
 tech:["#12253e","#63d6e5","Upgrade your everyday","Explore technology","laptop"],
 living:["#473c32","#d8bf9e","Make room for living","Discover home and furniture","chair"],
 bakery:["#653a25","#f3be7d","From the bakehouse","Discover bakery favourites","bread"],
 fitness:["#202c3c","#a9e34b","Move your way","Explore activewear","shoe"],
 books:["#3a414b","#ebca8f","Turn the page","Books and stationery","book"],
 garden:["#294637","#9fcf94","Grow something beautiful","Plants and garden finds","plant"],
 kids:["#62507e","#ffd58b","Little moments","Discover baby and kids collections","toy"],
 pets:["#4c3a2e","#e8b678","For your best friend","Explore pet essentials","paw"],
 coffee:["#493025","#d8a579","Make time for a cup","Explore coffee and tea","cup"],
 outdoor:["#264b42","#e1c28c","Outside awaits","Discover outdoor essentials","mountain"],
 art:["#42304f","#e8a9c8","Art for your space","Explore prints and artwork","frame"],
 auto:["#22384b","#f0a46a","Ready for the road","Explore automotive parts","wheel"],
 digital:["#403866","#b7a4ff","Create something new","Discover digital products","laptop"],
 travel:["#1f5263","#82d9d4","Your next adventure","Explore travel essentials","mountain"],
 sale:["#663529","#ffca76","Discover featured offers","Explore the collection","tag"],
 luxury:["#292a3c","#dcbf83","An elevated edit","Discover premium finds","gem"],
 launch:["#65334e","#f5b6c2","Discover new arrivals","Explore what's new","box"],
 newyear:["#30294e","#f6d47a","A new beginning","New Year collection","spark"],
 lunar:["#7d2d2b","#ffd281","Lunar New Year","Celebrate the season","lantern"],
 diwali:["#673a53","#ffc66b","Festival of lights","Discover the Diwali collection","lamp"],
 eid:["#184c44","#f2d28d","Eid collection","Celebrate together","moon"],
 christmas:["#294b3e","#eac7a0","Holiday collection","Discover festive finds","tree"],
 halloween:["#352b49","#ffae62","Halloween collection","Explore seasonal finds","pumpkin"],
 blackfriday:["#171d2b","#a9e34b","Black Friday","Explore featured offers","tag"],
 valentines:["#703247","#ffbac9","Celebrate love","Discover thoughtful finds","heart"],
 spring:["#365b4e","#f2b9c5","Spring collection","Discover the season","flower"],
 summer:["#19566c","#ffd48a","Summer collection","Explore sunny-day finds","sun"]
};
const ids={
 pantry:"grocery",thread:"clothing",mobile:"phone",craft:"craft",corner:"retail",couture:"couture",jewel:"jewel",beauty:"beauty",tech:"tech",living:"living",bakery:"bakery",fitness:"fitness",books:"books",garden:"garden",kids:"kids",pets:"pets",coffee:"coffee",outdoor:"outdoor",art:"art",auto:"auto",
 "glass-aurora":"luxury","glass-orchid":"beauty","glass-lagoon":"travel","glass-pearl":"jewel","gradient-candy":"clothing","gradient-sunset":"bakery","gradient-electric":"tech","gradient-lilac":"digital","slider-runway":"couture","slider-adventure":"outdoor","slider-studio":"art","slider-lifestyle":"living","popup-flash":"sale","popup-vip":"luxury","popup-launch":"launch","popup-welcome":"retail","festival-new-year":"newyear","festival-lunar":"lunar","festival-diwali":"diwali","festival-eid":"eid","festival-christmas":"christmas","festival-halloween":"halloween","festival-black-friday":"blackfriday","festival-valentine":"valentines","festival-spring":"spring","festival-summer":"summer","studio-editorial":"living","studio-artisan":"craft","studio-atelier":"couture","studio-forest":"garden"
};
const festivals={"new-year":"newyear","lunar-new-year":"lunar",diwali:"diwali",eid:"eid",christmas:"christmas",halloween:"halloween","black-friday":"blackfriday",valentines:"valentines",spring:"spring",summer:"summer"};
const patterns=[
 [/grocery|food|organic|produce/i,"grocery"],[/designer|couture/i,"couture"],[/fashion|clothing|apparel/i,"clothing"],[/phone|mobile/i,"phone"],[/handmade|craft|artisan/i,"craft"],[/jewel/i,"jewel"],[/beauty|skin|cosmetic/i,"beauty"],[/electronic|tech/i,"tech"],[/furniture|home|living|lifestyle/i,"living"],[/bakery|bake/i,"bakery"],[/sport|fitness|athletic/i,"fitness"],[/book|stationery/i,"books"],[/plant|garden|sustainab/i,"garden"],[/baby|kids|toy/i,"kids"],[/pet/i,"pets"],[/coffee|tea/i,"coffee"],[/camp|outdoor/i,"outdoor"],[/art|print/i,"art"],[/auto|vehicle/i,"auto"],[/digital/i,"digital"],[/travel/i,"travel"],[/flash|sale|promotion/i,"sale"],[/luxury|premium/i,"luxury"],[/new arrival/i,"launch"]
];
const shapes={
 leaf:'<path d="M27 76Q12 25 82 17Q88 71 43 79L27 90M30 79L66 39M44 64L38 43"/>',
 shirt:'<path d="M34 18L12 29L20 50L33 44V86H75V44L88 50L96 29L74 18Q54 38 34 18Z"/>',
 phone:'<rect x="28" y="9" width="50" height="86" rx="10"/><path d="M44 17H62M47 86H59M36 30H70V75H36Z"/>',
 craft:'<path d="M20 82Q52 12 84 82M30 82Q53 30 74 82M40 82Q53 47 64 82M15 82H89M19 87H85"/><circle cx="53" cy="21" r="7"/>',
 bag:'<path d="M19 34H85L91 88H13Z M36 37V24Q53 4 70 24V37"/><path d="M37 62H67"/>',
 dress:'<path d="M38 12H68L65 35L85 90H21L41 35Z M41 35H65M38 12Q53 35 68 12"/>',
 gem:'<path d="M15 36L33 17H73L91 36L53 86Z M15 36H91M33 17L42 36L53 86L64 36L73 17M42 36L53 17L64 36"/>',
 bottle:'<rect x="29" y="36" width="48" height="55" rx="10"/><path d="M39 36V20H67V36M53 20V10H78M41 57H65M41 68H65"/>',
 laptop:'<rect x="17" y="15" width="72" height="54" rx="5"/><path d="M10 80L17 69H89L96 80Q96 87 88 87H18Q10 87 10 80Z M42 79H64M31 48L45 36L56 49L73 30"/>',
 chair:'<path d="M26 46V25Q26 15 36 15H70Q80 15 80 25V46M17 44Q28 36 34 50H72Q78 36 89 44V72H17Z M26 72L22 91M80 72L84 91"/>',
 bread:'<path d="M15 65Q10 25 53 20Q96 25 91 65Q89 82 53 82Q17 82 15 65Z M33 33L25 49M53 28L45 45M73 33L65 49"/>',
 shoe:'<path d="M14 65L35 58L48 27L63 43L73 58L94 67V83H12Z M45 42L58 48M41 52L64 60M12 74H94"/>',
 book:'<path d="M53 25Q32 12 12 20V80Q32 72 53 85Q74 72 94 80V20Q74 12 53 25V85M23 35L41 40M23 48L41 53M65 40L83 35M65 53L83 48"/>',
 plant:'<path d="M53 62V26M53 47Q18 46 23 18Q52 16 53 47M53 34Q55 9 83 15Q85 41 53 45M27 62H79L71 91H35Z"/>',
 toy:'<circle cx="35" cy="25" r="13"/><circle cx="71" cy="25" r="13"/><circle cx="53" cy="44" r="30"/><circle cx="53" cy="76" r="21"/><path d="M44 45H45M61 45H62M48 56Q53 61 58 56"/>',
 paw:'<ellipse cx="22" cy="43" rx="10" ry="15"/><ellipse cx="42" cy="26" rx="10" ry="15"/><ellipse cx="64" cy="26" rx="10" ry="15"/><ellipse cx="84" cy="43" rx="10" ry="15"/><path d="M27 77Q26 64 42 51Q53 42 64 51Q80 64 79 77Q76 91 53 83Q30 91 27 77Z"/>',
 cup:'<path d="M23 39H73V62Q73 79 48 79Q23 79 23 62Z M73 43H83Q98 43 92 57Q87 66 73 64M15 88H87M37 26Q28 16 39 8M53 26Q44 16 55 8"/>',
 mountain:'<path d="M9 87L39 31L56 56L73 17L97 87Z M28 51L39 31L48 45M62 42L73 17L83 43"/><circle cx="23" cy="21" r="8"/>',
 frame:'<rect x="14" y="14" width="78" height="78" rx="4"/><path d="M22 76L44 44L59 63L72 51L84 76Z"/><circle cx="70" cy="34" r="8"/>',
 wheel:'<circle cx="53" cy="53" r="40"/><circle cx="53" cy="53" r="29"/><circle cx="53" cy="53" r="8"/><path d="M53 24V45M53 61V82M24 53H45M61 53H82"/>',
 tag:'<path d="M14 15H52L93 56L56 93L14 52Z"/><circle cx="32" cy="32" r="7"/><path d="M48 72L72 48"/>',
 box:'<path d="M13 32L53 13L93 32V75L53 94L13 75Z M13 32L53 52L93 32M53 52V94M33 22L73 42"/>',
 spark:'<path d="M53 10V96M10 53H96M23 23L83 83M83 23L23 83M53 31L59 46L75 53L59 60L53 75L47 60L31 53L47 46Z"/>',
 lantern:'<path d="M53 7V18M36 19H70M27 28Q13 53 27 76H79Q93 53 79 28Z M36 28Q26 53 36 76M70 28Q80 53 70 76M53 28V76M36 85H70M53 85V97"/>',
 lamp:'<path d="M16 65H90Q84 88 53 88Q22 88 16 65Z M53 61Q31 45 53 12Q75 44 53 61Z M53 61Q45 50 53 39Q61 50 53 61Z"/>',
 moon:'<path d="M68 11Q21 11 15 53Q15 94 59 94Q85 92 95 70Q59 83 45 53Q34 25 68 11Z M81 17L85 29L98 29L88 37L92 49L81 41L70 49L74 37L64 29L77 29Z"/>',
 tree:'<path d="M53 8L25 42H39L18 65H34L12 85H94L72 65H88L67 42H81Z M53 85V97"/>',
 pumpkin:'<path d="M53 24Q45 10 65 12M53 27Q17 10 12 54Q8 91 53 91Q98 91 94 54Q89 10 53 27Z M53 27Q31 34 33 62Q33 82 53 91M53 27Q75 34 73 62Q73 82 53 91M35 50L43 60H27Z M71 50L79 60H63Z M38 72Q53 85 68 72"/>',
 heart:'<path d="M53 89L16 52Q3 32 22 18Q40 8 53 29Q66 8 84 18Q103 32 90 52Z"/>',
 flower:'<circle cx="53" cy="53" r="12"/><path d="M53 41Q21 6 53 9Q85 6 53 41M65 53Q100 21 97 53Q100 85 65 53M53 65Q85 100 53 97Q21 100 53 65M41 53Q6 85 9 53Q6 21 41 53"/>',
 sun:'<circle cx="53" cy="53" r="23"/><path d="M53 8V21M53 85V98M8 53H21M85 53H98M21 21L31 31M75 75L85 85M85 21L75 31M31 75L21 85"/>'
};
const expandedIds=Object.fromEntries(expandedBusinessTemplates.map(t=>[t.id,t.artworkKey]));
export const builtInArtworkIds=Object.freeze([...Object.keys(ids),...Object.keys(expandedIds)]);
export function artworkProfile(template){
 const industry=String(template?.industry||"");
 return festivals[template?.experience?.festival] && template?.experience?.style==="festival" ? festivals[template.experience.festival] : ids[template?.id] || expandedIds[template?.id] || (Object.hasOwn(profiles,template?.artworkKey||"")?template.artworkKey:"") || patterns.find(([re])=>re.test(industry))?.[1] || "retail";
}
const uri=svg=>"data:image/svg+xml;base64,"+btoa(svg);
function svgStart(w,h){return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'">';}
function heroArt(key,variant=0){
 const [dark,accent,,,shape]=profiles[key];
 const x=[720,540,850][variant], y=[125,155,110][variant];
 return uri(svgStart(1200,620)+'<defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="'+dark+'"/><stop offset="1" stop-color="'+accent+'"/></linearGradient><radialGradient id="r"><stop stop-color="'+accent+'" stop-opacity=".6"/><stop offset="1" stop-color="'+dark+'" stop-opacity="0"/></radialGradient><pattern id="p" width="80" height="80" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r="1.5" fill="#fff" opacity=".17"/></pattern></defs><rect width="1200" height="620" fill="'+dark+'"/><rect width="1200" height="620" fill="url(#g)" opacity=".38"/><rect width="1200" height="620" fill="url(#p)"/><circle cx="'+(x+160)+'" cy="310" r="350" fill="url(#r)"/><circle cx="'+(x+145)+'" cy="310" r="218" fill="none" stroke="'+accent+'" opacity=".4" stroke-width="2"/><circle cx="'+(x+145)+'" cy="310" r="178" fill="'+dark+'" fill-opacity=".5" stroke="#fff" stroke-opacity=".22"/><g transform="translate('+x+' '+y+') scale(3.1)" fill="none" stroke="'+accent+'" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round">'+shapes[shape]+'</g><g fill="'+accent+'" opacity=".7"><circle cx="94" cy="95" r="5"/><circle cx="167" cy="495" r="8"/><circle cx="1070" cy="100" r="6"/><circle cx="1130" cy="505" r="4"/></g><path d="M0 560Q300 470 600 570T1200 520V620H0Z" fill="'+dark+'" opacity=".4"/></svg>');
}
// Six original compositions. The sector emblem and its color palette remain
// category-specific; no stock images, external URLs, merchant SVG or script.
function directionArt(key,direction,variant=0){
 const [dark,accent,,,shape]=profiles[key],i=catalogDirections.findIndex(x=>x.id===direction);
 if(i<0)return heroArt(key,variant);
 const palettes=[["#15171d","#f4e7cd"],["#13253e","#d5e5fa"],["#f4eee4","#594b3b"],["#142b40","#edf3f7"],["#102d35","#c8eedc"],["#f5f4ee","#37473e"]];
 const [base,ink]=palettes[i],x=[810,725,165,870,770,820][i]+(variant?variant===1?-95:50:0);
 const shapesByDirection=[
 '<path d="M620 0H1200V620H690Z" fill="'+dark+'"/><path d="M650 0H1200V620H650Z" fill="none" stroke="'+accent+'" stroke-width="2"/><rect x="675" y="40" width="470" height="540" rx="4" fill="none" stroke="'+accent+'" opacity=".6"/>',
 '<circle cx="965" cy="130" r="330" fill="'+accent+'" opacity=".25"/><circle cx="780" cy="480" r="310" fill="'+dark+'" opacity=".7"/><rect x="600" y="70" width="545" height="480" rx="42" fill="#fff" fill-opacity=".09" stroke="#fff" stroke-opacity=".4"/>',
 '<path d="M0 0H540V620H0Z" fill="'+dark+'"/><path d="M50 580V40H490V580Z" stroke="'+accent+'" stroke-width="2" fill="none"/><path d="M0 550H1200" stroke="'+accent+'" opacity=".8"/>',
 '<path d="M680 0H1200V620H680Z" fill="'+dark+'"/><g stroke="'+accent+'" stroke-opacity=".3"><path d="M700 100H1200M700 200H1200M700 300H1200M700 400H1200M700 500H1200M800 0V620M900 0V620M1000 0V620M1100 0V620"/></g>',
 '<path d="M500 620L900 0H1200V620Z" fill="'+dark+'"/><path d="M600 620L1000 0H1200L800 620Z" fill="'+accent+'" opacity=".2"/><path d="M700 620L1100 0" stroke="'+accent+'" stroke-width="8" opacity=".6"/>',
 '<circle cx="950" cy="310" r="230" fill="'+dark+'"/><circle cx="950" cy="310" r="265" fill="none" stroke="'+accent+'" stroke-width="2"/><circle cx="1080" cy="80" r="80" fill="'+accent+'" opacity=".38"/>'
 ];
 return uri(svgStart(1200,620)+'<rect width="1200" height="620" fill="'+base+'"/>'+shapesByDirection[i]+'<g transform="translate('+x+' 170) scale(2.7)" fill="none" stroke="'+accent+'" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">'+shapes[shape]+'</g><g fill="'+ink+'" opacity=".55"><rect x="50" y="45" width="60" height="3"/><rect x="50" y="53" width="30" height="3"/><rect x="1090" y="573" width="60" height="3"/></g></svg>');
}
function patternArt(key,header=false){
 const [dark,accent,,,shape]=profiles[key];
 return uri(svgStart(240,160)+'<g fill="none" stroke="'+(header?accent:dark)+'" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity="'+(header?".16":".055")+'"><g transform="translate(12 8) scale(.62)">'+shapes[shape]+'</g><g transform="translate(138 82) scale(.46)">'+shapes[shape]+'</g></g></svg>');
}
// Only these exact, generated passive images bypass the normal HTTPS-only
// studio URL rule. Arbitrary merchant SVG/data URLs remain disallowed.
const approved=new Set(Object.keys(profiles).flatMap(key=>[patternArt(key),patternArt(key,true)]));
export function isTemplatePattern(value){return typeof value==="string"&&approved.has(value);}
export function templateArtwork(template){
 const key=artworkProfile(template),[dark,accent,title,description]=profiles[key];
 const direction=template?.artDirection||expandedBusinessTemplates.find(t=>t.id===template?.id)?.artDirection;
 const hero=direction?directionArt(key,direction):heroArt(key);
 return {key,dark,accent,title,description,hero,slides:template?.experience?.style==="slider"?[direction?directionArt(key,direction,1):heroArt(key,1),direction?directionArt(key,direction,2):heroArt(key,2)]:[],background:patternArt(key),header:patternArt(key,true)};
}
export function applyTemplateArtwork(brand,template,design){
 const art=templateArtwork(template), current=brand.homepage||{},photo=templatePhotography(art.key,template),tier=templateTierLabel(template.collection);
 const studio={...design.studio,
  website:{base:{background:"image",image:art.background,fit:"auto",repeat:"repeat",position:"top"}},
  header:{base:{background:"image",image:art.header,fit:"auto",repeat:"repeat",position:"center",shadow:"soft"}},
  "hero-heading":{base:{font:["couture","jewel","books","art","luxury","living"].includes(art.key)?"serif":"system",weight:"700"}},
  card:{base:{radius:["tech","phone","auto","digital"].includes(art.key)?8:16,shadow:"soft"}},
  footer:{base:{background:"image",image:art.header,fit:"auto",repeat:"repeat",position:"center"}}
 };
 const luxury=["couture","jewel","luxury","art","living"].includes(art.key),tech=["tech","phone","auto","digital"].includes(art.key);
 const direction=catalogDirections.find(d=>d.id===template?.artDirection);
 if(direction){studio.card={base:{radius:direction.radius,shadow:direction.collection==="premium"?"soft":"none"}};studio["hero-heading"]={base:{font:direction.collection==="premium"&&direction.id!=="executive"?"serif":"system",weight:"700"}};}
 const isGold=tier==="Gold",isSilver=tier==="Silver";
 // Apply photography and an actual storefront visual system, not just a thumbnail.
 studio.website={base:{background:"theme"}};studio.header={base:{background:"theme",shadow:isGold?"none":"soft"}};
 studio.footer={base:{background:"theme"}};
 studio["hero-heading"]={base:{font:isGold?"serif":"system",weight:isGold?"600":"700",fontSize:isGold?56:isSilver?46:38},mobile:{fontSize:isGold?34:isSilver?31:29}};
 studio.card={base:{radius:isGold?4:isSilver?10:12,shadow:isGold?"none":"soft"}};
 const next={...design,studio,bannerFit:"cover",cardTemplate:luxury?"editorial":tech?"compact":"classic",cardPhotoRatio:luxury?"3/4":"1/1",cardSurface:luxury?"plain":tech?"outline":"solid",logoSize:luxury?"large":"normal",...(direction?{cardTemplate:direction.card,cardPhotoRatio:direction.ratio,cardSurface:direction.surface,logoSize:direction.collection==="premium"?"large":"normal"}:{})};
 return {...brand,banner:photo.hero,bannerSlides:template.experience?.style==="slider"?photo.slides:[],promoVideo:"",homepage:{...current,templatePhoto:{id:template.id,hero:photo.hero,story:photo.story,position:photo.position,fallback:art.hero,tier},heroKicker:template.industry||"Discover",heroTitle:art.title,heroAccent:"",heroText:art.description,heroButton:"Explore collection",categoryTitle:"Explore the collections",featuredTitle:"Featured selection",catalogTitle:"Shop the collection",collectionsVisible:"on",featuredVisible:"on",layout:JSON.stringify(next)}};
}
