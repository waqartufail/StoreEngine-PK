import React from "react";
import {
 ShoppingBag,ShoppingBasket,ShoppingCart,BaggageClaim,Briefcase,Package,PackageOpen,Store,BriefcaseBusiness,Gift,Tag,Tags,
 Percent,BadgePercent,Ticket,TicketPercent,Receipt,Wallet,CreditCard,Coins,Banknote,CircleDollarSign,Gem,Shirt,
 Footprints,Truck,MapPin,MapPinned,Map,Navigation,Compass,Clock,CalendarDays,CalendarCheck,Plane,Ship,
 Bike,CarFront,Route,Box,Boxes,PackageCheck,PackageSearch,PackagePlus,Globe,UserRound,UsersRound,UserPlus,
 CircleUserRound,Contact,MessageCircle,MessageSquare,MessagesSquare,Mail,MailPlus,Phone,PhoneCall,Headphones,Headset,CircleHelp,
 Info,Bell,ShieldCheck,LockKeyhole,KeyRound,Heart,HeartHandshake,Star,Bookmark,BadgeCheck,ThumbsUp,Sparkles,
 Flame,Zap,Crown,Award,Medal,Trophy,CircleCheck,CircleAlert,Flag,BookmarkPlus,Lightbulb,Megaphone,
 Share2,Share,Send,Forward,ExternalLink,Link2,Copy,Link,SquareArrowOutUpRight,Download,Upload,ArrowUpRight,
 ArrowRight,ArrowLeft,ArrowUp,ArrowDown,CirclePlus,Plus,Check,RefreshCw,LogIn,LogOut,Pencil,Trash2,
 Search,SearchCheck,ScanSearch,ZoomIn,SearchCode,Menu,AlignJustify,LayoutList,List,PanelLeft,Ellipsis,LayoutGrid,
 PanelsTopLeft,SlidersHorizontal,Filter,ListFilter,ChevronDown,ChevronRight,House,Settings,ScanLine,QrCode,Image,Images,
 Camera,Video,Play,Film,Music,Mic,Palette,Paintbrush,Leaf,Flower2,Sun,Moon,
 Cloud,Droplet,Coffee,Utensils,Apple,Cake,BookOpen,Rocket
} from "lucide-react";
import {canvasIcons} from "../../checkout-service/buildzyCanvas.mjs";
import {canvasIconMeta,canvasIconStyle} from "../../checkout-service/canvasIconCatalog.mjs";

const glyphs={
 ShoppingBag,ShoppingBasket,ShoppingCart,BaggageClaim,Briefcase,Package,PackageOpen,Store,BriefcaseBusiness,Gift,Tag,Tags,
 Percent,BadgePercent,Ticket,TicketPercent,Receipt,Wallet,CreditCard,Coins,Banknote,CircleDollarSign,Gem,Shirt,
 Footprints,Truck,MapPin,MapPinned,Map,Navigation,Compass,Clock,CalendarDays,CalendarCheck,Plane,Ship,
 Bike,CarFront,Route,Box,Boxes,PackageCheck,PackageSearch,PackagePlus,Globe,UserRound,UsersRound,UserPlus,
 CircleUserRound,Contact,MessageCircle,MessageSquare,MessagesSquare,Mail,MailPlus,Phone,PhoneCall,Headphones,Headset,CircleHelp,
 Info,Bell,ShieldCheck,LockKeyhole,KeyRound,Heart,HeartHandshake,Star,Bookmark,BadgeCheck,ThumbsUp,Sparkles,
 Flame,Zap,Crown,Award,Medal,Trophy,CircleCheck,CircleAlert,Flag,BookmarkPlus,Lightbulb,Megaphone,
 Share2,Share,Send,Forward,ExternalLink,Link2,Copy,Link,SquareArrowOutUpRight,Download,Upload,ArrowUpRight,
 ArrowRight,ArrowLeft,ArrowUp,ArrowDown,CirclePlus,Plus,Check,RefreshCw,LogIn,LogOut,Pencil,Trash2,
 Search,SearchCheck,ScanSearch,ZoomIn,SearchCode,Menu,AlignJustify,LayoutList,List,PanelLeft,Ellipsis,LayoutGrid,
 PanelsTopLeft,SlidersHorizontal,Filter,ListFilter,ChevronDown,ChevronRight,House,Settings,ScanLine,QrCode,Image,Images,
 Camera,Video,Play,Film,Music,Mic,Palette,Paintbrush,Leaf,Flower2,Sun,Moon,
 Cloud,Droplet,Coffee,Utensils,Apple,Cake,BookOpen,Rocket
};
export function CanvasIcon({kind="bag",header={},name,image}){
 const choice=name||header.icons?.[kind]||canvasIcons[kind]?.[0]||"Share2",custom=image||(!name&&header.custom?.[kind]);
 const meta=canvasIconMeta(choice),mode=canvasIconStyle(choice),Glyph=(meta&&glyphs[meta.id])||ShoppingBag;
 const style=mode==="color"&&meta?{color:meta.color,backgroundColor:meta.tint,padding:2,borderRadius:5,boxSizing:"border-box"}:undefined;
 return custom?<img className="bzCanvasIconImage" src={custom} alt="" aria-hidden="true"/>:
  <Glyph size={21} aria-hidden="true" data-icon-style={mode} fill={mode==="filled"?"currentColor":"none"} style={style}/>;
}
