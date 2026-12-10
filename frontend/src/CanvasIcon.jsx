import React from "react";
import {Sparkles,CalendarDays,UserRound,MapPin,MessageCircle,ShoppingBag,ShoppingBasket,ShoppingCart,BaggageClaim,Briefcase,Package,Truck,PackageOpen,Store,BriefcaseBusiness,Gift,Heart,HeartHandshake,Star,Bookmark,BadgeCheck,ThumbsUp,Share2,Share,Send,Forward,ExternalLink,Link2,Copy,Link,SquareArrowOutUpRight,Search,SearchCheck,ScanSearch,ZoomIn,SearchCode,Menu,AlignJustify,LayoutList,List,PanelLeft,Ellipsis} from "lucide-react";
import {canvasIcons} from "../../checkout-service/buildzyCanvas.mjs";
const glyphs={Sparkles,CalendarDays,UserRound,MapPin,MessageCircle,ShoppingBag,ShoppingBasket,ShoppingCart,BaggageClaim,Briefcase,Package,Truck,PackageOpen,Store,BriefcaseBusiness,Gift,Heart,HeartHandshake,Star,Bookmark,BadgeCheck,ThumbsUp,Share2,Share,Send,Forward,ExternalLink,Link2,Copy,Link,SquareArrowOutUpRight,Search,SearchCheck,ScanSearch,ZoomIn,SearchCode,Menu,AlignJustify,LayoutList,List,PanelLeft,Ellipsis};
export function CanvasIcon({kind="bag",header={},name,image}){
 const choice=name||header.icons?.[kind]||canvasIcons[kind]?.[0]||"Share2",custom=image||(!name&&header.custom?.[kind]);
 const filled=choice.endsWith("Filled"),Glyph=glyphs[choice.replace(/Filled$/,"")]||ShoppingBag;
 return custom?<img className="bzCanvasIconImage" src={custom} alt="" aria-hidden="true"/>:<Glyph size={21} aria-hidden="true" fill={filled?"currentColor":"none"}/>;
}
