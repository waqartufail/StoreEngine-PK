// Curated Pexels photo references. The gallery uses these as design imagery,
// never as a merchant's actual inventory or factual product photographs.
// Source pages are recorded in docs/template-photography.md.
const photos={
 grocery:[[5425894,36165921,4946763],["Fresh produce","Market selection","Seasonal picks"]],
 clothing:[[8311879,36593273,4857762],["Everyday edit","Signature collection","New arrivals"]],
 couture:[[4857762,36593272,5424922],["Studio collection","Atelier edit","Signature pieces"]],
 phone:[[18991663,5827833,29502371],["Mobile essentials","Desk accessories","New technology"]],
 craft:[[29286723,29282184,6611426],["Studio ceramics","Handcrafted edit","Tableware"]],
 retail:[[1050244,33629667,7986138],["Everyday finds","Gift edit","New collection"]],
 jewel:[[29502924,1050244,33629667],["Jewellery edit","Gift collection","Signature pieces"]],
 beauty:[[17150052,8166824,28752006],["Daily ritual","Skin essentials","Beauty edit"]],
 tech:[[37365432,13792279,18991663],["Workspace edit","Audio essentials","Tech accessories"]],
 living:[[11558114,19239903,10486238],["Living collection","Interior edit","Home essentials"]],
 bakery:[[32946129,28869026,3681641],["Bakehouse favourites","Pastry collection","Breakfast edit"]],
 fitness:[[8858124,6746706,7880188],["Training edit","Footwear collection","Outdoor essentials"]],
 books:[[3747295,12366328,3681641],["Reading collection","Paper & ink","Desk essentials"]],
 garden:[[3714339,31259055,1173650],["Indoor garden","Plant collection","Green essentials"]],
 kids:[[7055873,7491721,6951563],["Nursery edit","Playtime collection","Little essentials"]],
 pets:[[17790750,4445461,20233073],["Playtime edit","Pet essentials","Everyday collection"]],
 coffee:[[11160137,36673077,4581051],["Coffee collection","Roast edit","Daily ritual"]],
 outdoor:[[34518406,9353952,7880188],["Trail collection","Camp essentials","Adventure edit"]],
 art:[[18684949,13909131,8521987],["Gallery collection","Art edit","Framed collection"]],
 auto:[[27611533,34357281,41081802],["Wheel collection","Garage essentials","Road edit"]],
 digital:[[37365432,18991663,3747295],["Creative collection","Digital essentials","Studio edit"]],
 travel:[[8276910,9186152,27550663],["Travel collection","Packing essentials","Adventure edit"]],
 sale:[[7986138,1050244,33629667],["Featured offers","Gift collection","Shop the edit"]],
 luxury:[[29502924,17150052,11558114],["Signature collection","Luxury edit","Curated living"]],
 launch:[[33629667,7986138,1050244],["New collection","Featured edit","Gift selection"]],
};
const seasonal=new Set(["newyear","lunar","diwali","eid","christmas","halloween","blackfriday","valentines","spring","summer"]);
const positions=["center","center 40%","center 60%","left center","right center","center 45%"];
export const templateTierLabel=collection=>collection==="premium"?"Gold":collection==="professional"?"Silver":"Basic";
export const templateTiers=[["essential","Basic"],["professional","Silver"],["premium","Gold"]];
export function photoUrl(id,width=1280){return "https://images.pexels.com/photos/"+id+"/pexels-photo-"+id+".jpeg?auto=compress&cs=tinysrgb&w="+width;}
export function templatePhotography(key,template={}){
 const resolved=Object.hasOwn(photos,key)?key:seasonal.has(key)?(key==="spring"?"garden":key==="summer"?"travel":"retail"):"retail";
 const [ids,labels]=photos[resolved],directions=["signature","executive","atelier","commerce","motion","essential"];
 const d=directions.indexOf(template.artDirection),variant=d<0?Array.from(String(template.id||key)).reduce((n,c)=>n+c.charCodeAt(0),0)%3:d%3;
 const ordered=[ids[variant],ids[(variant+1)%3],ids[(variant+2)%3]];
 return {hero:photoUrl(ordered[0],1600),story:photoUrl(ordered[1],1000),slides:ordered.slice(1).map(x=>photoUrl(x,1600)),cards:ids.map((id,i)=>({image:photoUrl(id,520),label:labels[i],source:"https://www.pexels.com/photo/"+id+"/"})),position:positions[d<0?variant:d],ids:ordered};
}
