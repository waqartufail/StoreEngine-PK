// Local campaign templates: no external API, secret, customer data or sending.
export const emailCampaignTypes=Object.freeze([
 {id:"general",label:"General announcement"},
 {id:"products",label:"Product spotlight"},
 {id:"sale",label:"Sale / special offer"},
 {id:"welcome",label:"Welcome subscribers"},
 {id:"seasonal",label:"Seasonal campaign"},
 {id:"return",label:"Reconnect with customers"}
]);
const clean=(v,max)=>String(v??"").replace(/<[^>]*>/g," ").replace(/[\u0000-\u001f\u007f]/g," ").replace(/\s+/g," ").trim().slice(0,max);
const templates={
 general:[["News from","See what is happening at","Visit our store to browse the collection and see current availability."],["Explore","We would love to share an update from","Take a look around and find something that suits you."]],
 products:[["Product spotlight at","Discover products from","Browse product details, options, prices and availability in our store."],["Explore the collection at","Take a closer look at the collection from","Visit our store to find your next favorite."]],
 sale:[["Shopping update from","Here is a shopping update from","Check our store for current prices, availability and any applicable offer terms."],["See current offers at","Explore current shopping options from","Review prices and any offer terms before ordering."]],
 welcome:[["Welcome to","Thank you for joining the community at","Explore our store whenever you are ready."],["Thanks for joining","We are glad to welcome you to","Browse our collection and discover what we have to offer."]],
 seasonal:[["Seasonal inspiration from","Explore seasonal inspiration from","Browse our collection for ideas and current availability."],["Discover seasonal picks at","Find inspiration for the season at","Visit our store and explore the available options."]],
 return:[["Explore what is available at","We would love to welcome you back to","Take a look at our current collection whenever you have a moment."],["Come browse","Here is a friendly invitation from","Explore our store and see what interests you."]]
};
export function emailDraft({storeName,type="general",details="",index=0}={}){
 const store=clean(storeName,70)||"our store";
 const variants=Object.hasOwn(templates,type)?templates[type]:templates.general;
 const choice=variants[Number.isSafeInteger(index)&&index>=0?index%variants.length:0];
 const context=clean(details,300);
 return {subject:(choice[0]+" "+store).slice(0,120),message:["Hello,",choice[1]+" "+store+".",context,choice[2],"Thank you,","The "+store+" team"].filter(Boolean).join("\n\n").slice(0,1500)};
}
