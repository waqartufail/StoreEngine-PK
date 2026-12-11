// Stable names shared by the editor, storefront and server-side layout sanitizers.
const groups=[
 ["Shopping","#a21caf","#fdf4ff",{
  ShoppingBag:"Shopping bag",ShoppingBasket:"Shopping basket",ShoppingCart:"Shopping cart",BaggageClaim:"Baggage claim",Briefcase:"Briefcase",Package:"Package",PackageOpen:"Open package",Store:"Store",BriefcaseBusiness:"Business case",Gift:"Gift",Tag:"Tag",Tags:"Tags",Percent:"Percent",BadgePercent:"Discount badge",Ticket:"Ticket",TicketPercent:"Sale ticket",Receipt:"Receipt",Wallet:"Wallet",CreditCard:"Credit card",Coins:"Coins",Banknote:"Banknote",CircleDollarSign:"Dollar sign",Gem:"Gem",Shirt:"Shirt",Footprints:"Footprints",
 }],
 ["Delivery","#0369a1","#e0f2fe",{
  Truck:"Delivery truck",MapPin:"Map pin",MapPinned:"Pinned map",Map:"Map",Navigation:"Navigation",Compass:"Compass",Clock:"Clock",CalendarDays:"Calendar",CalendarCheck:"Calendar check",Plane:"Air delivery",Ship:"Ship",Bike:"Bicycle",CarFront:"Car",Route:"Route",Box:"Box",Boxes:"Boxes",PackageCheck:"Package check",PackageSearch:"Track package",PackagePlus:"Add package",Globe:"Globe",
 }],
 ["People & support","#047857","#d1fae5",{
  UserRound:"Account",UsersRound:"People",UserPlus:"Add account",CircleUserRound:"Account circle",Contact:"Contact card",MessageCircle:"Chat bubble",MessageSquare:"Message",MessagesSquare:"Conversation",Mail:"Email",MailPlus:"New email",Phone:"Phone",PhoneCall:"Phone call",Headphones:"Headphones",Headset:"Support headset",CircleHelp:"Help",Info:"Information",Bell:"Notification",ShieldCheck:"Shield check",LockKeyhole:"Lock",KeyRound:"Key",
 }],
 ["Favorites & alerts","#be123c","#ffe4e6",{
  Heart:"Heart",HeartHandshake:"Heart handshake",Star:"Star",Bookmark:"Bookmark",BadgeCheck:"Badge check",ThumbsUp:"Thumbs up",Sparkles:"Sparkles",Flame:"Flame",Zap:"Lightning",Crown:"Crown",Award:"Award",Medal:"Medal",Trophy:"Trophy",CircleCheck:"Check circle",CircleAlert:"Alert",Flag:"Flag",BookmarkPlus:"Add bookmark",Lightbulb:"Light bulb",Megaphone:"Megaphone",
 }],
 ["Share & actions","#6d28d9","#f3e8ff",{
  Share2:"Share network",Share:"Share arrow",Send:"Send",Forward:"Forward",ExternalLink:"External link",Link2:"Link chain",Copy:"Copy",Link:"Link",SquareArrowOutUpRight:"Open in new window",Download:"Download",Upload:"Upload",ArrowUpRight:"Up-right arrow",ArrowRight:"Right arrow",ArrowLeft:"Left arrow",ArrowUp:"Up arrow",ArrowDown:"Down arrow",CirclePlus:"Plus circle",Plus:"Plus",Check:"Checkmark",RefreshCw:"Refresh",LogIn:"Sign in",LogOut:"Sign out",Pencil:"Edit",Trash2:"Trash",
 }],
 ["Search & navigation","#1d4ed8","#dbeafe",{
  Search:"Search",SearchCheck:"Verified search",ScanSearch:"Scan search",ZoomIn:"Zoom in",SearchCode:"Code search",Menu:"Menu",AlignJustify:"Text lines",LayoutList:"Layout list",List:"List",PanelLeft:"Side panel",Ellipsis:"More",LayoutGrid:"Grid",PanelsTopLeft:"Panels",SlidersHorizontal:"Settings sliders",Filter:"Filter",ListFilter:"Filter list",ChevronDown:"Chevron down",ChevronRight:"Chevron right",House:"Home",Settings:"Settings",ScanLine:"Scan line",QrCode:"QR code",
 }],
 ["Media & lifestyle","#9a3412","#ffedd5",{
  Image:"Photo",Images:"Photo gallery",Camera:"Camera",Video:"Video",Play:"Play",Film:"Film",Music:"Music",Mic:"Microphone",Palette:"Palette",Paintbrush:"Paintbrush",Leaf:"Leaf",Flower2:"Flower",Sun:"Sun",Moon:"Moon",Cloud:"Cloud",Droplet:"Water drop",Coffee:"Coffee",Utensils:"Utensils",Apple:"Apple",Cake:"Cake",BookOpen:"Open book",Rocket:"Rocket",
 }],
];
export const canvasIconCategories=Object.freeze(groups.map(([category])=>category));
export const canvasIconCatalog=Object.freeze(groups.flatMap(([category,color,tint,shapes])=>
 Object.entries(shapes).map(([id,label])=>Object.freeze({id,label,category,color,tint}))));
const iconsById=new Map(canvasIconCatalog.map(icon=>[icon.id,icon]));
export const canvasLegacyFilledIcons=Object.freeze(["ShoppingBag","Heart","Star","Bookmark"]);
export function canvasIconStyle(value){
 return typeof value==="string"&&value.endsWith("Color")?"color":typeof value==="string"&&value.endsWith("Filled")?"filled":"outline";
}
export function canvasIconBase(value){
 if(typeof value!=="string")return "";
 return value.replace(/(?:Color|Filled)$/,"");
}
export const canvasIconMeta=value=>iconsById.get(canvasIconBase(value));
export function validCanvasIcon(value){
 if(typeof value!=="string"||!iconsById.has(canvasIconBase(value)))return false;
 const base=canvasIconBase(value);
 return value===base||value===base+"Color"||value===base+"Filled"&&canvasLegacyFilledIcons.includes(base);
}
export function cleanCanvasIcon(value,fallback=""){return validCanvasIcon(value)?value:fallback;}
