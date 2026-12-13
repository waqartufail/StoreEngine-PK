import {helpReference} from "./workspaceReferences.mjs";
import {extraGuides} from "./manualGuideContent.mjs";
import {pagePermissions} from "./adminModules.js";
import {channelTab} from "./commerceNavigation.mjs";
import {connectionGuides,findConnectionGuide,findConnectionGuides} from "./workspaceConnections.mjs";

const guide=(id,screen,title,terms,en,roman)=>({id,screen,title,terms,en,roman});
const tasks=[
 guide("comparePlans","plans","Explore and compare subscription plans","compare plans, plans pricing, plan packages, subscription offers, promotional price, launch momentum scale apex",[
  "Open Overview → Plans. Hover over a package card on desktop or tap it on mobile to see the package summary.",
  "Select View full details for a configured package. Review its included and excluded features and compare available plans.",
  "Check the current price and any promotional offer. Select Continue to payment only when ready to purchase; an active plan cannot be purchased again before expiry."
 ],["Overview → Plans kholein. Desktop par card hover karein ya mobile par tap karke summary dekhein.","Configured package par View full details select karein. Included aur Not included features aur plan comparison dekhein.","Current price aur promotional offer check karein. Payment ke liye tayyar hon to Continue to payment dabayein. Active plan expiry se pehle dobara purchase nahi ho sakta."]),
 guide("dashboard","dashboard","Read your dashboard","dashboard, overview, store status, first steps",[
  "Open Overview → Dashboard.",
  "Review store status, order and product totals, and outstanding setup steps.",
  "Open Launch Studio if you want help setting up the storefront."
 ],["Overview → Dashboard kholein.","Store status, orders, products aur pending setup dekhein.","Storefront setup ke liye Launch Studio kholein."]),
 guide("details","details","Edit product details and images","product details, edit details, details page, pdp, product description",[
  "Open Products → Product Details and select the product.",
  "Update the full description, gallery or other product details you need.",
  "Save and open the corresponding product on the storefront to verify the changes."
 ],["Products → Product Details khol kar product select karein.","Description, gallery ya dusri details update karein.","Save karke storefront par product page verify karein."]),
 guide("warehouses","warehouses","Manage warehouses and transfers","warehouse, warehouses, inventory transfer, stock transfer",[
  "Open Products → Warehouses and select or add a warehouse.",
  "Allocate stock to that location. For an existing transfer, check the source and destination before submitting.",
  "Verify the stock counts for both locations after the transfer."
 ],["Products → Warehouses mein warehouse select ya add karein.","Stock allocate karein. Transfer se pehle source aur destination check karein.","Transfer ke baad dono locations ka stock verify karein."]),
 guide("commerce","commerceChannels","Connect a marketplace","marketplace, selling channels, amazon, daraz, tiktok, ebay, meta, oauth, product feeds",[
  "Open Commerce Channels and choose the marketplace. Review your country's availability and the channel's seller requirements.",
  "Authorize the correct seller account through the screen. Use the provider's sign-in page and never share credentials in Help.",
  "Verify the connection and check a test catalog or product mapping before relying on synchronization."
 ],["Commerce Channels mein channel choose karein aur country availability check karein.","Screen se sahi seller account authorize karein. Credentials chat mein na bhejein.","Connection aur product mapping test kar ke sync verify karein."]),
 {...guide("googleMerchantFeed","commerceChannels","Google Merchant Center: upload your product feed","google merchant, google merchent, merchant center, gmc, google shopping, google merchant feed",[
  "In Google Merchant Center, open Settings → Business info. Verify your public store website and claim it if Google asks.",
  "In Buildzy Admin, open Commerce Channels → Marketplace & Product Feeds. Under Commerce channel product feed, click Download product feed to get the TSV file.",
  "In Merchant Center, go to Settings → Data sources → Add product source → Add products from a file. Choose the option to upload from your computer, select the downloaded TSV, and finish setup.",
  "Check the import results and fix any flagged products in Buildzy before exporting again. A successful import is not Google Shopping approval.",
  "A file upload is manual, not a live connection. For automatic updates, ask: ‘How do I connect Google Merchant Center by API?’"
 ],[
  "Google Merchant Center mein Settings → Business info kholein. Apne public store ka URL verify karein aur agar Google kahe to claim karein.",
  "Buildzy Admin mein Commerce Channels → Marketplace & Product Feeds kholein. Commerce channel product feed ke neeche Download product feed dabayein. TSV file download hogi.",
  "Google Merchant Center mein Settings → Data sources → Add product source → Add products from a file kholein. Computer se upload ka option chun kar TSV file dein aur setup complete karein.",
  "Import ka result dekhein. Kisi product par issue ho to Buildzy mein sahi kar ke file dobara export karein. Import ka matlab Google Shopping approval nahi.",
  "File upload manual hai, live sync nahi. Automatic updates ke liye poochein: ‘Google Merchant Center API se kaise connect karun?’"
 ]),links:[{title:"Open Google Merchant Center",url:"https://merchants.google.com/"},{title:"Google’s product upload guide",url:"https://support.google.com/merchants/answer/11586438?hl=en"}]},
 {...guide("googleMerchantApi",channelTab("google"),"Google Merchant Center: connect for automatic updates","google merchant api, google merchant auto sync, google catalog updates, primary api data source",[
  "Verify your store website in Merchant Center. In Google Cloud, enable Merchant API, register the developer project with Merchant Center, and give your service account access to that merchant account.",
  "Set up a dedicated primary API data source. Keep its ID separate from your Merchant account ID, and use the source’s matching Content language and Feed label.",
  "In Buildzy Admin, open Commerce Channels → Google Merchant Center. Enter those fields, paste your Service account JSON only into its secure settings field, and press Save connection. Never paste the JSON into Help.",
  "Select one eligible product and press Sync selected products. Confirm only if ready to submit it to Google. Check the result and product processing in Merchant Center; saving credentials alone does not verify live access.",
  "After the test succeeds, open Automatic Google catalog updates, turn on Enable scheduled updates, select the products, and choose Save preferences."
 ],[
  "Merchant Center mein store website verify karein. Google Cloud mein Merchant API enable karein, developer project Merchant Center ke sath register karein, aur service account ko merchant account ka access dein.",
  "Dedicated primary API data source banayein. Source ID aur Merchant account ID alag hain. Source ke mutabiq Content language aur Feed label note karein.",
  "Buildzy Admin mein Commerce Channels → Google Merchant Center kholein. Fields fill karein, Service account JSON sirf usi secure settings field mein paste karein, phir Save connection dabayein. JSON Help chat mein na bhejein.",
  "Pehle ek eligible product select karke Sync selected products dabayein. Google ko bhejne ke liye tayyar hon to confirm karein. Result aur product processing Merchant Center mein check karein. Sirf Save connection se live access verify nahi hota.",
  "Test pass ho to Automatic Google catalog updates mein Enable scheduled updates on karein, products select karein aur Save preferences dabayein."
 ]),links:[{title:"Google’s Merchant API setup",url:"https://developers.google.com/merchant/api/guides/quickstart/overview"}]},
 guide("analytics","analyticsSeo","Connect Google Analytics","ga4, google analytics, measurement id, analytics integration",[
  "Open SEO → Analytics Integration.",
  "In Google Analytics, copy the Measurement ID from your web data stream. Enter it in Buildzy and save.",
  "Check your store’s analytics consent and verify a test visit in GA4 Realtime."
 ],["SEO → Analytics Integration kholein.","GA4 web data stream se Measurement ID copy karke Buildzy mein save karein.","Analytics consent aur GA4 Realtime mein test visit check karein."]),
 guide("searchConsole","searchConsole","Connect Google Search Console","search console, search indexing, submit sitemap",[
  "Open SEO → Google Search Console and review the connection option.",
  "Connect the Google account that can access your verified property.",
  "Select your store's property and submit the sitemap from Google Search Console. New indexing data may take time to appear."
 ],["SEO → Google Search Console kholein.","Verified property wala Google account connect karein.","Store property select karein aur Search Console mein sitemap submit karein."]),
 guide("firstProduct","products","Add a product","add product, new product, product addition, product banana, product dalna, product kaise add",[
  "Open Products → Product Addition and enter the product name, category, selling price and stock.",
  "Add a photo and any variants you sell. Enter stock for each variant if your product has variants.",
  "Save the product. If it should appear on the storefront, check that it is published and open the product page."
 ],[
  "Products → Product Addition kholein. Naam, category, selling price aur stock likhein.",
  "Photo aur zaroorat ke mutabiq variants add karein. Har variant ka stock alag enter karein.",
  "Save karein. Store par dikhana ho to publish status aur product page check karein."
 ]),
 guide("csv","products","Upload products from a CSV","csv, bulk upload, bulk import, upload products, variant comma, ruby red, unexpected token, file choose",[
  "Open Products → Product Addition → Inventory tools. Download the CSV template to see the supported columns.",
  'Put comma-separated variant names in a single Variants cell, for example "Ruby Red, Nude Pink, Coral". A spreadsheet app will quote the cell when exporting to CSV.',
  "Choose product CSV, then press Upload CSV. Check the import result and verify stock and published status on a sample product."
 ],[
  "Products → Product Addition → Inventory tools kholein aur CSV template download karein.",
  "Variants aik hi cell mein comma se alag likhein, jaise Ruby Red, Nude Pink, Coral. Spreadsheet ko CSV mein export karein.",
  "Choose product CSV ke baad Upload CSV dabayein. Import result, stock aur publish status check karein."
 ]),
 guide("canvas","canvas","Build and publish a page in Canvas","canvas, drag drop, blank page, panel, toolbox, properties, controls on this page, launch studio, publish design, page banana",[
  "Open Launch Studio → Buildzy Canvas → Launch Studio and choose a page from the Page selector.",
  "Drag a Panel or another control from Toolbox to the canvas. Select a control on the canvas or from Controls on this page to edit its Properties.",
  "Check Desktop and Mobile. Use Save draft to keep editing later; use Publish design only when you want the changes on your storefront."
 ],[
  "Launch Studio → Buildzy Canvas → Launch Studio kholein aur Page selector se page choose karein.",
  "Toolbox se Panel ya control drag karein. Canvas ya Controls on this page se control select karke Properties change karein.",
  "Desktop aur Mobile preview dekhein. Kaam baad mein continue karna ho to Save draft, store par live karna ho to Publish design."
 ]),
 guide("card","canvas","Style product cards and save a template","card template, product card, badges, ribbon, quick look, back flip, item card, limited edition, hover",[
  "In Buildzy Canvas, select the Products or Product Shelf control and open its card settings.",
  "Configure the shape, front and back, hover effect, badges or Quick Look. For a badge tied to a tag, make sure the product has that exact tag.",
  "To reuse the design, choose Save card template, give it a name, then use Toolbox → Card templates to apply it as the store default. Preview before publishing."
 ],[
  "Buildzy Canvas mein Products ya Product Shelf select karke card settings kholein.",
  "Shape, front/back, hover effect, badges aur Quick Look set karein. Tag wala badge sirf us tag ki products par dikhega.",
  "Save card template se naam de kar save karein. Toolbox → Card templates se store default apply karein aur publish se pehle preview dekhein."
 ]),
 guide("tagShelf","canvas","Show tagged products in a shelf","tagged shelf, product shelf, most selling, best sellers, in demand, tags, max products",[
  "Add the same tag to the products in Product Addition or Inventory tools.",
  "In Buildzy Canvas, add Product Shelf and give it a heading. Under Products to show choose Product tag and select the tag.",
  "Set Maximum products and preview the shelf. A named tag does not automatically rank your products by sales."
 ],[
  "Product Addition ya Inventory tools se products ko ek hi tag dein.",
  "Buildzy Canvas mein Product Shelf add karein aur heading likhein. Products to show mein Product tag select karein.",
  "Maximum products set karein aur preview dekhein. Sirf tag ka naam Most Selling rakhne se sales ranking automatic nahi hoti."
 ]),
 guide("warnings","designer","Clear custom section accessibility warnings","alt text, alternative text, no heading, accessibility warnings, warning, untitled section",[
  "Open Store Designer → Design Studio → Universal Design Editor. Select the section, shown as Untitled section if it has no heading.",
  "Fill Section heading. Under Content blocks, enter a short Alternative text description for each meaningful image. Fix any invalid media URL separately.",
  "Check Design validation & accessibility again, preview the result, then use Save design when ready. Layout size is a separate limit."
 ],[
  "Store Designer → Design Studio → Universal Design Editor mein affected section select karein. Heading blank ho to Untitled section dikhega.",
  "Section heading likhein. Content blocks mein har meaningful photo ke liye Alternative text mein chhoti description dein.",
  "Design validation & accessibility dobara check karein. Preview theek ho to Save design karein. Layout size alag limit hai."
 ]),
 guide("preview","designer","Troubleshoot a blank Design Studio preview","blank preview, preview not showing, preview rendering failed, invalid url, preview aa nahi raha",[
  "Refresh Design Studio, then choose Open preview and try Desktop or Mobile again.",
  "If a custom photo or video link is flagged under Design validation, correct that media URL and check preview again. A warning about a missing heading or image text does not normally block preview.",
  "If it still fails, copy the exact error and screen name into a Buildzy Support ticket. You do not need to republish just to retry preview."
 ],["Design Studio refresh karke Open preview kholein aur Desktop ya Mobile try karein.","Design validation mein media URL flagged ho to link sahi karein. Heading ya alt-text warning normally preview block nahi karti.","Phir bhi issue aaye to Buildzy Support mein screen aur exact error dein. Preview retry ke liye publish zaroori nahi."]),
 guide("header","canvas","Arrange header controls and the announcement bar","announcement, search box, searchbar, placeholder, header button, button dropdown, header search",[
  "In Buildzy Canvas, select the Header, Search bar or Announcement bar to see its Properties.",
  "For a search box, edit Search placeholder and turn off the extra right-side search icon if you only want the textbox. For a button, choose a style and configure any dropdown items.",
  "Select the pages where the Announcement bar should appear. Preview desktop and mobile before publishing."
 ],["Buildzy Canvas mein Header, Search bar ya Announcement bar select karke Properties kholein.","Search placeholder edit karein aur extra right-side search icon chahiye na ho to off karein. Button style aur dropdown items bhi set kar sakte hain.","Announcement ke pages choose karein aur publish se pehle Desktop aur Mobile preview dekhein."]),
 guide("checkoutSetup","journey","Design your checkout","checkout, one page checkout, sequential, shipping page, payment page, thank you page, cart design",[
  "Open Store Designer → Checkout Designer. Pick Guest User or Signed in User.",
  "Choose One-page or Sequential under checkout flow, then select each checkout page to edit its presentation.",
  "Preview the order journey on desktop and mobile. Keep the real order total and payment verification intact. Save when ready."
 ],[
  "Store Designer → Checkout Designer mein Guest User ya Signed in User choose karein.",
  "Checkout ke liye One-page ya Sequential select karein. Har checkout page ka design alag edit karein.",
  "Desktop aur Mobile preview check karke save karein. Payment verification aur order total checkout hi handle karta hai."
 ]),
 guide("payments","payments","Set up a payment method","payment, payments, gateway, safepay, jazzcash, easypaisa, payment setup, cod, cash on delivery",[
  "Open Payments → Payment Gateways and choose a method available for your business country.",
  "For a gateway, complete the provider setup and enter credentials only in its secure configuration fields, never in chat.",
  "Use the provider's sandbox, if available, to verify checkout and payment status before enabling live collection."
 ],[
  "Payments → Payment Gateways mein apne business country ka available method select karein.",
  "Gateway ki merchant setup complete karein. Credentials sirf secure settings mein dalein, chat mein nahi.",
  "Agar sandbox available ho to checkout aur payment verification test karein, phir live collection enable karein."
 ]),
 guide("shipping","shipping","Configure courier delivery","courier, delivery charges, shipping, shipping rates, free shipping, courier config",[
  "Open Shipping & Tax → Courier Configuration and select an available courier.",
  "Configure account and pickup information in the proper fields, then review delivery charges and weight rules.",
  "Save and check shipping in a test checkout for the intended city or country."
 ],[
  "Shipping & Tax → Courier Configuration mein available courier choose karein.",
  "Account aur pickup ki settings fill karein. Delivery charges aur weight rules check karein.",
  "Save karke intended city ya country ke test checkout mein shipping check karein."
 ]),
 guide("orders","orders","Find or update an order","order status, find order, update order, orders, order kaha, status change",[
  "Open Order Management → Orders Status. Use the available filters to find the order.",
  "Open the order and review its payment and shipping details before making a change.",
  "Choose the correct status and save. Verify the updated status on the same order."
 ],[
  "Order Management → Orders Status kholein aur filters se order dhoondein.",
  "Order khol kar payment aur shipping details verify karein.",
  "Sahi status select karke save karein. Usi order par new status confirm karein."
 ]),
 guide("support","platformSupport","Contact Buildzy Support","buildzy support, human support, helpdesk, support ticket, report bug, agent",[
  "Open Store Settings → Buildzy Support.",
  "Create a ticket with the screen name, what you tried and the exact error. Omit passwords, credentials and private customer data.",
  "Return to Buildzy Support to see replies and the ticket status."
 ],[
  "Store Settings → Buildzy Support kholein.",
  "Ticket mein screen ka naam, jo steps try kiye aur exact error likhein. Passwords ya private data na bhejein.",
  "Replies aur ticket status ke liye Buildzy Support dobara kholein."
 ]),
 guide("aiCenter","aiCenter","Enable optional AI features","ai center, ai provider, enable ai, assistant disabled, workers ai",[
  "Open Developer Tools → AI Center and review the provider and tenant status.",
  "The Executive must enable the platform provider before you can enable merchant AI features.",
  "For the Help bubble, use built-in guides without a provider or opt in to AI topic matching when available."
 ],[
  "Developer Tools → AI Center mein provider aur store status dekhein.",
  "Merchant AI features enable karne se pehle Executive ko platform provider enable karna hoga.",
  "Help bubble ke built-in guides provider ke baghair chalenge. AI matching available ho to aap alag se consent de sakte hain."
 ]),
];
const titleFor=s=>s.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,c=>c.toUpperCase());
const extra=(key,steps)=>guide("manual:"+key,key,titleFor(key),"",steps);
const executiveExtra={
 "AI Provider":["Open AI provider and review whether the service is enabled, whether the binding is configured and which model is selected.","Use the synthetic connection test before enabling merchant use. Do not paste credentials into Help."],
 "Payment gateway":["Open Payment gateways and review the country and supported payment adapters.","Enable only ready configurations. Run sandbox verification before accepting live payments."],
 "My profile":["Open your profile from the workspace header.","Review the account details and use the available controls. Never share your password or verification code in Help."],
};
const staffExtra={
 catalog:["Open Catalog to find and review products. Product creation and editing appear only when granted to your role."],
 inventory:["Open Inventory. Review stock and warehouse allocations; use update or transfer actions only if available to your role."],
 orders:["Open Orders and review the order. Update status or tracking only when your role provides that action."],
 customers:["Open Customers to review the records your role can access. Handle private data only in the workspace."],
 reports:["Open Reports and review the totals for your workspace."],
 finance:["Open Financial summary and review the available figures; ask the store Admin if other data is needed."],
 marketing:["Open Marketing and review the information available to your role."],
 support:extraGuides.support,pos:extraGuides.pos,
 security:["Open Security to review your available sign-in protections. Keep verification codes and recovery information private."],
};
export function workspaceGuides(role="admin", allowed){
 if(role==="staff")return (allowed||[]).filter(k=>Object.hasOwn(staffExtra,k)).map(k=>extra(k,staffExtra[k]));
 if(role==="owner")return [...connectionGuides.filter(d=>d.role==="owner"),...Object.entries({...extraGuides,...executiveExtra}).filter(([k])=>(k.includes(" ")||k==="Approvals")&&!["Payment methods","Themes & Appearance"].includes(k)).map(([k,v])=>extra(k,v))];
 const covered=new Set(tasks.map(x=>x.screen));
 return [...tasks,...connectionGuides.filter(d=>d.role==="admin"),...Object.entries(extraGuides).filter(([k])=>Object.hasOwn(pagePermissions,k)&&!covered.has(k)).map(([k,v])=>extra(k,v))];
}
const words=s=>s.toLowerCase().normalize("NFKC").match(/[\p{L}\p{N}]+/gu)||[];
const normalize=s=>words(s).join(" ");
const stop=new Set("how saya do i to a the can my is it in on for what me please kar karo kr karna ka k ki he hai ke se mujhe batao btao kese kaise hoga par pe show tell want".split(" "));
export function verifiedWorkspaceGuide(question,docs,previous=""){
 const text=normalize(question),earlier=normalize(previous||"");
 if(/\b(?:error|failed|rejected|disapproved|suspended|not working|nahi chal|nahi aa|401|403|404|429)\b/.test(text))return null;
 const google=/\b(?:google merch[ae]nt(?: center)?|merchant center|gmc)\b/;
 const file=/\b(?:file|feed|tsv|upload|manual|download)\b/.test(text);
 const api=/\b(?:api|auto|automatic|automatically|automated|automate|scheduled|sync|service account|live connect(?:ion)?)\b/.test(text);
 const setup=/\b(?:connect|setup|set up|integration|integrate|add products|link|steps|btao|batao|kaise|kese|kaisay)\b/.test(text);
 const other=findConnectionGuide(question,docs,previous);
 const googleFollow=google.test(earlier)&&!other&&(api||file)&&words(text).length<=7;
 if(!google.test(text)&&!googleFollow)return other;
 if(!api&&!file&&!setup)return null;
 // File language takes precedence only for requests that explicitly ask for the manual path.
 const manual=/\b(?:manual(?:ly)?|without api|api ke baghair|api k baghair|tsv|from a file|file se)\b/.test(text);
 return docs.find(d=>d.id===(api&&!manual?"googleMerchantApi":"googleMerchantFeed"))||null;
}
export function connectionKnowledge(question,previous,screen,docs){
 const explicit=findConnectionGuides(question,docs);
 const context=findConnectionGuides(previous,docs);
 const current=docs.filter(d=>d.integration&&d.screen===screen);
 const google=verifiedWorkspaceGuide(question,docs,previous);
 // Only send the related integration records, not the full connector catalog.
 return [...new Set([google,...explicit,...context,...current].filter(Boolean))].slice(0,5);
}
export function matchWorkspaceGuide(question,screen,docs,labels={}){
 if(helpReference(question).design&&helpReference(question).hasUrl)return null;
 const value=normalize(question),tokens=[...new Set(words(question).filter(w=>w.length>1&&!stop.has(w)))];
 if(/^(help|steps|guide|current screen|is screen ki help|is screen par kya karun)$/.test(value))return docs.find(d=>d.screen===screen)||null;
 if(!tokens.length)return null;
 const ranked=docs.map(doc=>{
  const phrases=[doc.title,labels[doc.screen]||"",...doc.terms.split(",").filter(Boolean)].map(normalize).filter(Boolean);
  const hay=new Set(phrases.flatMap(words));
  const overlap=tokens.filter(w=>hay.has(w)).length;
  const phrase=Math.max(0,...phrases.filter(p=>p.length>2&&(" "+value+" ").includes(" "+p+" ")).map(p=>words(p).length));
  return {doc,relevance:phrase*4+overlap+(overlap&&doc.screen===screen?0.25:0)};
 }).sort((a,b)=>b.relevance-a.relevance);
 if(!ranked[0]||ranked[0].relevance<3||ranked[0].relevance===ranked[1]?.relevance)return null;
 return ranked[0].doc;
}
export function isPrivateHelpQuestion(question){
 return /(?:[\w.+-]+@[\w.-]+\.[a-z]{2,}|\d[\d ()+-]{7,}\d|\b(?:sk-(?:proj-)?[a-z0-9_-]{12,}|bearer\s+[a-z0-9._-]{8,}|(?:password|secret|token|api[ _-]?key|otp|pin)\s*[:=]\s*\S+)|https?:\/\/[^\s]+[?&][^\s]+|\b(?:order|ticket|customer|tracking)\s*(?:id|no|number|#)\s*[:#]?\s*\d+)/i.test(question);
}
