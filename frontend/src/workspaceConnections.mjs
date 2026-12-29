// Verified Help routes. Use real UI labels and distinguish saving from live verification.
import {commerceChannels,channelTab} from "./commerceNavigation.mjs";
import {marketplaceManual} from "./marketplaceManualFull.mjs";
import {paymentCertificationGuides} from "./paymentCertificationGuides.mjs";
import {gatewayCatalog} from "../../checkout-service/paymentCatalog.mjs";
import {regionalCourierCatalog} from "../../checkout-service/globalMarkets.mjs";

const row=(id,screen,title,terms,pairs,role="admin")=>({
 id:"connect:"+id,screen,title,terms,en:pairs.map(p=>p[0]),roman:pairs.map(p=>p[1]),role,integration:true,
});
const pairs=fields=>fields.map(({en,roman})=>[en,roman]);
const manualLink=(screen,provider)=>({title:"Open full Buildzy Manual Guide",url:"?"+new URLSearchParams({manual:screen,provider,role:"admin"})});
const marketplaceAliases={meta:"meta, facebook, instagram, meta catalog, facebook catalog",amazon:"amazon, amazon seller central, amazon sp api",tiktok:"tiktok shop, tiktok, tik tok shop",ebay:"ebay, e bay",daraz:"daraz, daraz seller"};
const commerce=commerceChannels.filter(c=>c.id!=="google").map(c=>{
 const fields=marketplaceManual[c.id].flatMap(s=>s.fields);
 return {...row(c.id,channelTab(c.id),"Connect "+c.name,marketplaceAliases[c.id],[
  ...pairs(fields.slice(0,c.id==="meta"?4:fields.length)),
  ["If you prefer provider sign-in, ask for Marketplace OAuth. Availability depends on your registered market and Executive setup.","Agar provider sign-in se connect karna ho to Marketplace OAuth poochein. Availability registered market aur Executive setup par depend karti hai."],
 ]),links:[manualLink("commerceChannels",c.id)]};
});
const oauth=row("oauth","commerceChannels","Authorize a marketplace seller account","marketplace oauth, seller oauth, authorize seller account, marketplace authorization, marketplace browser connection, authorize and connect",pairs(marketplaceManual.shared.find(s=>s.title==="Marketplace OAuth authorization").fields));
const gateways=gatewayCatalog.map(g=>{
 const safe=g.id==="safepay",notes=paymentCertificationGuides[g.id];
 return {...row("pay-"+g.id,"payments","Set up "+g.name,g.name+", "+g.id+" gateway",[
  ["Open Payments → Payment Gateways → + Add new API provider. If the gateway already exists, select Configure instead. Choose "+g.name+" only if available for your business country.","Payments → Payment Gateways → + Add new API provider kholein. Gateway pehle se hai to Configure dabayein. "+g.name+" sirf registered country mein available ho to select karein."],
  safe?["Use Sandbox and Provider hosted page / redirect first. Enter the merchant sandbox keys only in the dedicated fields and press Save provider.","Pehle Sandbox aur Provider hosted page / redirect select karein. Sandbox merchant keys sirf settings ke fields mein enter karke Save provider dabayein."]:
   ["Use the provider's approved account details and correct Environment. "+(notes?.find(s=>s.id==="credentials")?.fields[0].en||"Use only approved HTTPS endpoints and account credentials.")+" Enter secrets in the secure fields only, never in Help.","Provider ka approved account aur sahi Environment use karein. Credentials aur endpoints official merchant spec se match karein. Secrets sirf secure settings mein dalein, chat mein nahi."],
  safe?["Open the saved provider and press Test saved connection. Then complete a DEV sandbox order, check View Sandbox transactions, and confirm payment capture separately. This is not live checkout.","Saved gateway khol kar Test saved connection dabayein. Phir DEV par sandbox order karein, View Sandbox transactions dekhein aur payment capture alag verify karein. Ye live checkout nahi hai."]:
   ["Press Save provider. "+(g.recoverySupported?"Supported recovery reads are separate from checkout. ":"")+"This adapter does not enable automatic checkout. Use an approved manual payment option if you need to collect payments now.","Save provider dabayein. Ye adapter automatic checkout enable nahi karta. Abhi payment collect karni ho to approved manual payment option use karein."],
 ]),...(g.id!=="custom"?{links:[manualLink("payments",g.id)]}:{})};
});
const tracking={
 dhl:["DHL tracking configuration","DHL API key","Enable DHL automatic tracking","Save DHL tracking"],
 fedex:["FedEx tracking","OAuth client ID and OAuth client secret","Enable tracking","Save tracking"],
 ups:["UPS tracking","OAuth client ID and OAuth client secret","Enable tracking","Save tracking"],
 aramex:["Aramex tracking","the Aramex account credentials shown on that form","Enable tracking","Save tracking"],
};
const carriers=regionalCourierCatalog.map(c=>{
 const part=tracking[c.id];
 return row("courier-"+c.id,"shipping","Set up "+c.name,c.name+(c.id==="dhl"?", dhl":c.id==="mp"?", m and p, m p, mnp":c.id==="leopards"?", leopard courier, leopards courier":"")+', '+c.id+' courier',[
 ["Open Shipping & Tax → Courier Configuration → Courier providers. Check that "+c.name+" is available for your registered market.","Shipping & Tax → Courier Configuration → Courier providers kholein. Apne registered market mein "+c.name+" available hona chahiye."],
 ...(c.id==="postex"?[
  ["Add PostEx if needed, set your pickup code, and save courier settings. Enter the merchant token in the PostEx API token field and press Save PostEx token.","PostEx add karein, apna pickup code set karein aur courier settings save karein. PostEx API token ke field mein merchant token daal kar Save PostEx token dabayein."],
  ["Book one eligible domestic order first and verify its tracking. Only then enable the PostEx automatic booking and tracking options if wanted.","Pehle ek eligible domestic order ki booking aur tracking check karein. Phir zaroorat ho to PostEx automatic booking aur tracking on karein."],
 ]:part?[
  ["Under "+part[0]+", choose the intended Environment and enter "+part[1]+". Turn on "+part[2]+" and choose "+part[3]+".",""+part[0]+" mein sahi Environment aur "+part[1]+" enter karein. "+part[2]+" on karke "+part[3]+" dabayein."],
  ["Check a real tracking number for an existing shipment. This adapter can read tracking; it cannot book a shipment.","Existing shipment ka tracking number check karein. Ye adapter sirf tracking read karta hai, parcel book nahi karta."],
 ]:[
  ["Add and enable "+c.name+" in Courier providers if available. Save your rates and use the courier's own seller portal for bookings.","Courier providers mein "+c.name+" available ho to add aur enable karein. Rates save karein aur booking courier ke apne seller portal se karein."],
  ["Record the consignment number on the Buildzy order and check the customer tracking link. Saving the courier does not establish an API connection.","Buildzy order par consignment number enter karke customer tracking link dekhein. Courier save karne se API connection nahi banta."],
 ])]);
});
const scoped=[
 row("analytics","analyticsSeo","Connect Google Analytics 4","google analytics 4, google analytics, ga4, ga 4, measurement id",[
 ["In Google Analytics, open your web data stream and copy its G-prefixed Measurement ID.","Google Analytics ke web data stream se G- wala Measurement ID copy karein."],
 ["In Buildzy, open SEO → Analytics Integration. Paste it into Measurement ID and press Save GA4 measurement ID.","Buildzy mein SEO → Analytics Integration kholein. Measurement ID paste karke Save GA4 measurement ID dabayein."],
 ["Open your public store in a fresh browser, accept analytics cookies, and check GA4 Realtime for the visit.","Fresh browser mein public store kholein, analytics cookies accept karein aur GA4 Realtime mein visit check karein."],
 ]),
 row("search-console","searchConsole","Connect Google Search Console","google search console, search console, gsc",[
 ["Verify your store property in Search Console before connecting it.","Connect karne se pehle Search Console mein store property verify karein."],
 ["Open SEO → Search Console → Connect Google account. Choose a Google account that can access the verified property.","SEO → Search Console → Connect Google account kholein. Verified property wala Google account select karein."],
 ["Press Test live Google API, select your Verified property, then press Fetch search performance. No report rows does not mean authorization failed.","Test live Google API dabayein, Verified property select karein aur Fetch search performance dabayein. Data empty ho to iska matlab authorization fail nahi."],
 ["If the connection option is not configured, ask Executive to set up this environment’s Google OAuth integration.","Agar connection option configured nahi, Executive se is environment ka Google OAuth setup check karwayein."],
 ]),
 row("tag-manager","tagManager","Connect Google Tag Manager","google tag manager, tag manager, gtm",[
 ["In Google Tag Manager, create or choose a Web container and copy its GTM-prefixed ID.","Google Tag Manager mein Web container choose/create karke GTM- ID copy karein."],
 ["Open SEO → Google Tag Manager, enter Web container ID, enable GTM-managed analytics if intended, and choose Save Tag Manager.","SEO → Google Tag Manager mein Web container ID enter karein. Zaroorat ho to Enable GTM-managed analytics on karein aur Save Tag Manager dabayein."],
 ["In Google Tag Manager, preview your tags, respect consent, and check for duplicate analytics events before publishing.","Google Tag Manager mein tags preview karein. Consent aur duplicate analytics events check kar ke hi publish karein."],
 ]),
 row("pagespeed","performanceSeo","Use Google PageSpeed in Buildzy","google pagespeed, pagespeed insights, pagespeed api, pagespeed, core web vitals",[
 ["Get a key from a Google Cloud project with PageSpeed Insights API enabled. Keep the key private.","Google Cloud project mein PageSpeed Insights API enable karke key lein. Key private rakhein."],
 ["Open SEO → Performance → Core Web Vitals & Performance. Enter the key in PageSpeed API key and choose Mobile or Desktop.","SEO → Performance → Core Web Vitals & Performance kholein. PageSpeed API key ke field mein key enter karein aur Mobile ya Desktop choose karein."],
 ["Run the analysis on the public store URL and review the metrics. This screen keeps the key only while it is open.","Public store URL ka analysis run karke metrics dekhein. Key sirf screen khuli rehne tak rehti hai."],
 ]),
 row("domain","domainConfig","Connect your custom domain","custom domain, custom hostname, connect domain, domain connection, cname record, dns setup, dns records",[
 ["Open Custom Domain → Domain Configuration. If the add-on is locked, complete the shown unlock process first; you can keep using your Buildzy store link while waiting.","Custom Domain → Domain Configuration kholein. Add-on locked ho to screen wala unlock process complete karein. Tab tak Buildzy link use kar sakte hain."],
 ["Enter a subdomain you own, such as www or shop. Choose Continue · generate DNS records.","Apna subdomain enter karein, jaise www ya shop. Continue · generate DNS records dabayein."],
 ["In your domain provider, copy the exact DNS names and targets shown by Buildzy. Check DNS and SSL readiness before changing traffic. If validation is pending, keep the existing store link.","Domain provider par Buildzy ke diye hue DNS names aur targets bilkul same add karein. Traffic change karne se pehle DNS aur SSL verify karein. Pending ho to old store link use karein."],
 ]),
 row("email","marketingAutomation","Connect Resend for store email","resend, email provider, email sender, email delivery, connect email",[
 ["Verify a sending domain or sender in your Resend account and get an approved sending token.","Resend account mein sender ya sending domain verify karein aur approved sending token lein."],
 ["Open Marketing → Marketing Automation → Store email & SMS providers. Next to Email — Resend press Configure.","Marketing → Marketing Automation → Store email & SMS providers kholein. Email — Resend ke samne Configure dabayein."],
 ["Enter Sender email and Provider token in settings, turn on Enable merchant provider and press Save provider. Send a consented test email and confirm delivery in Resend.","Sender email aur Provider token sirf settings mein enter karein. Enable merchant provider on karke Save provider dabayein. Consent wale test email ki delivery Resend mein verify karein."],
 ]),
 row("sms","marketingAutomation","Connect Vonage for store SMS","vonage, sms provider, sms gateway, sms sender, text message provider, connect sms",[
 ["In your approved Vonage account check the permitted sender ID and destination rules.","Approved Vonage account mein sender ID aur destination rules confirm karein."],
 ["Open Marketing → Marketing Automation → Store email & SMS providers. Next to SMS — Vonage press Configure.","Marketing → Marketing Automation → Store email & SMS providers mein SMS — Vonage ke samne Configure dabayein."],
 ["Enter Sender id and Provider token in settings, turn on Enable merchant provider and press Save provider. Send one consented test SMS and check delivery.","Sender id aur Provider token settings mein daal kar Enable merchant provider on karein aur Save provider dabayein. Consent wala ek test SMS bhej kar delivery check karein."],
 ]),
 row("ads","acquisitionReports","Connect Google Ads or Meta Ads for spend reporting","google ads, meta ads, facebook ads, advertising spend, ads account, ad spend",[
 ["Open Analytics & Reporting → Customer Acquisition → Marketing spend records → Automatic advertising spend synchronization.","Analytics & Reporting → Customer Acquisition → Marketing spend records → Automatic advertising spend synchronization kholein."],
 ["Choose Google Ads or Meta Ads, enter its Account ID and the reporting-only credentials shown for that provider, then press Save account.","Google Ads ya Meta Ads choose karein, Account ID aur uske reporting-only credentials secure fields mein enter karke Save account dabayein."],
 ["Choose a completed Synchronization date and press Sync Now. Compare the imported spend to your provider statement before enabling automatic daily retrieval. This does not create ads.","Complete Synchronization date choose karke Sync Now dabayein. Automatic retrieval on karne se pehle spend provider statement se match karein. Ye ads create nahi karta."],
 ]),
 row("bank","commerceChannels","Connect a bank API for payout matching","bank api, bank integration, automatic bank, bank account connection, payout matching, bank reconciliation",[
 ["Open Commerce Channels → Marketplace & Product Feeds. In Channel orders & performance, choose Analytics & profitability and expand Automatic bank integration & payout matching.","Commerce Channels → Marketplace & Product Feeds mein Channel orders & performance → Analytics & profitability → Automatic bank integration & payout matching kholein."],
 ["Confirm your bank or aggregator uses an approved API origin. Enter Account label, Bank API account ID, Currency, Approved API base URL and a read-only token. Choose Connect bank account.","Bank/aggregator ka API origin approved hona chahiye. Account label, Bank API account ID, Currency, Approved API base URL aur read-only token enter karke Connect bank account dabayein."],
 ["Match a booked credit against a known payout reference. If no approved origins are configured, ask Executive. This connection cannot make payments or transfers.","Posted bank credit ko known payout reference se match karein. Approved origin na ho to Executive se poochein. Is se payments ya transfers nahi hote."],
 ]),
 row("supplier","commerceChannels","Connect a supplier API","supplier api, supplier connection, connect supplier, vendor api, direct supplier integration",[
 ["Open Commerce Channels → Marketplace & Product Feeds. Create or select the supplier in Supplier procurement first.","Commerce Channels → Marketplace & Product Feeds kholein. Pehle Supplier procurement mein supplier create/select karein."],
 ["In the supplier API section, choose the supplier and fill Approved API base URL and Bearer token, then press Save API connection.","Supplier API section mein supplier choose karein. Approved API base URL aur Bearer token secure fields mein daal kar Save API connection dabayein."],
 ["Review the supplier mapping and test only an intended purchase order. Submit via API places a supplier order; verify acceptance before retrying.","Supplier mapping verify karein. Sirf intended order test karein: Submit via API supplier ko order bhejta hai. Retry se pehle acceptance check karein."],
 ]),
 row("billing","profitLoss","Connect gateway or courier billing feeds","billing integration, courier billing, gateway billing, automatic billing feed, fee sync",[
 ["Open Analytics & Reporting → Profit & Loss → Automatic gateway and courier billing feeds.","Analytics & Reporting → Profit & Loss → Automatic gateway and courier billing feeds kholein."],
 ["Choose Payment gateway or Courier and configure your approved billing source in the displayed fields. Press Save billing connection.","Payment gateway ya Courier select karein, approved billing source ke fields fill karke Save billing connection dabayein."],
 ["Press Queue sync and compare a verified fee against the actual provider statement. Do not import the same charge twice or count a settlement as revenue.","Queue sync dabayein aur fee actual provider statement se match karein. Same charge double import ya settlement ko revenue count na karein."],
 ]),
 row("api","publicApi","Connect your app to the Buildzy public API","buildzy api, public api, rest api, api access key, connect external app",[
 ["Open Developer Tools → Public API Management. Review API access policy; if authorized, enable public API and Save policy.","Developer Tools → Public API Management mein API access policy dekhein. Authorized hon to Enable public API on karke Save policy dabayein."],
 ["Open Create access key and pick only the needed scopes and expiry, then choose Generate API key. Store it on your server; never share the value in Help or public code.","Create access key mein minimum scopes aur expiry set karke Generate API key dabayein. Key server par secure rakhein, chat ya public code mein na dalein."],
 ["Use Verify API documentation and test a read-only request. Check Recent requests for the result before adding any writes.","Verify API documentation se read-only request test karein. Writes se pehle Recent requests mein result check karein."],
 ]),
 row("webhooks","webhooks","Connect a webhook endpoint","webhooks, webhook, webhook endpoint, webhook subscription",[
 ["Open Developer Tools → Webhook Management. Add your HTTPS endpoint and choose only the Event topics your app needs.","Developer Tools → Webhook Management kholein. HTTPS endpoint aur sirf required Event topics select karein."],
 ["Save the subscription, protect its signing secret in your server configuration and validate signatures before accepting events.","Subscription save karein. Signing secret server par secure rakhein aur events accept karne se pehle signatures verify karein."],
 ["Select the subscription and choose Send test. Check Delivery history; a successful test does not mean all production event types were tested.","Subscription par Send test dabayein aur Delivery history dekhein. Ek test ka pass hona sab production events ki verification nahi."],
 ]),
 row("developer","developerCenter","Authorize a developer application","developer oauth, developer application, developer app, pkce, app callback, developer center",[
 ["Open Developer Tools → Developer Center. Enter Name and the Registered HTTPS callback URL. Choose the minimum permitted scopes and Save application.","Developer Tools → Developer Center mein Name aur Registered HTTPS callback URL enter karein. Minimum scopes choose karke Save application dabayein."],
 ["Click Authorize for the saved app, use its PKCE S256 challenge, review scopes and choose Approve authorization only if correct.","Saved app par Authorize dabayein, PKCE S256 challenge use karein aur scopes theek hon to Approve authorization karein."],
 ["Test with the Synthetic API sandbox before real data. Use Application activity to check authorization and revoke access when no longer needed.","Real data se pehle Synthetic API sandbox test karein. Application activity check karein aur access zaroorat na ho to revoke karein."],
 ]),
 row("apps","appMarketplace","Connect an app from the App Marketplace","app marketplace, install app, marketplace app, install integration",[
 ["Open Developer Tools → App Marketplace. Select a listed app and check the publisher, requested access and fees.","Developer Tools → App Marketplace kholein. App, publisher, permissions aur fees check karein."],
 ["Continue only with an approved app and permissions you need. Follow the access steps shown for that app; do not paste keys into Help.","Sirf approved app aur required permissions ke sath continue karein. App ki screen par authorization follow karein, keys Help mein na paste karein."],
 ["Test the intended feature before using real data. Revoke access to apps you no longer use.","Real data use karne se pehle intended feature test karein. Jo app use nahi karte uska access revoke kar dein."],
 ]),
 row("manual-payments","payments","Set up manual checkout payments","manual payment, bank transfer, cash on delivery, cod, offline payment",[
 ["Open Payments → Payment Gateways. Configure the manual payment method in the store payment settings.","Payments → Payment Gateways kholein aur store payment settings mein manual payment method set karein."],
 ["For bank transfer or wallets, provide accurate customer payment instructions. For Cash on Delivery, confirm you can collect for the intended shipping market.","Transfer ya wallet ke liye customer ko theek payment instructions dein. Cash on Delivery ke liye intended market mein collection confirm karein."],
 ["Place a test order and verify the receipt or collection before marking it paid. Manual payment does not connect or verify a bank API.","Test order karein aur paid mark karne se pehle receipt ya collection verify karein. Manual payment bank API connect nahi karti."],
 ]),
 row("customer-google","customerAuth","Enable Google sign-in for storefront customers","google sign in, google login, gmail login, customer google sign in, storefront google sign in, continue with google",[
 ["In Buildzy Admin, open Store Designer → Sign In / Sign Up Designer and enable customer accounts.","Buildzy Admin mein Store Designer → Sign In / Sign Up Designer kholein aur customer accounts enable karein."],
 ["Turn on Allow customers to sign in / sign up with Google and save. If the platform configuration warning appears, ask Executive to enable the Google OAuth client and Firebase Google provider.","Allow customers to sign in / sign up with Google on karke save karein. Platform warning aaye to Executive se Google OAuth client aur Firebase Google provider setup karwayein."],
 ["Open the storefront as a guest and test Continue with Google with a permitted test account. Do not share passwords or sign-in codes in Help.","Storefront guest mode mein kholein aur allowed test account se Continue with Google check karein. Password ya code Help mein share na karein."],
 ]),
 row("newsletter-google","newsletter","Enable Google sign-in for newsletter signup","google newsletter, newsletter google, newsletter sign in, google signup newsletter",[
 ["Open Marketing → Newsletter & Offers and turn on Enable Google sign-in for newsletter signup. Only use Require Google sign-in to claim the offer if you intend it as a requirement.","Marketing → Newsletter & Offers mein Enable Google sign-in for newsletter signup on karein. Require Google sign-in to claim the offer sirf required rakhna ho to select karein."],
 ["Save and test the newsletter form as a guest. Google sign-in appears only when Executive has configured the shared Google client.","Save karke newsletter form guest ke taur par test karein. Google sign-in tab dikhega jab Executive shared Google client configure karega."],
 ]),
 row("github","publish","Publish a local storefront through GitHub Pages","github pages, github sync, github publishing, connect github",[
 ["Open Store Settings and check publishing options. GitHub Pages publishing appears for supported local or export setups; hosted Buildzy stores can keep their Buildzy URL.","Store Settings mein publishing options check karein. GitHub Pages publishing supported local/export setup mein hoti hai; hosted store ka Buildzy URL use kar sakte hain."],
 ["For the supported local publishing workflow, use your own approved repository and put the GitHub publishing token only in the dedicated field.","Supported local publishing workflow mein apni approved repository use karein aur GitHub publishing token sirf dedicated field mein dein."],
 ["Verify the published page and its connection to the approved API origin. Never commit provider credentials, private exports or tokens to a repository.","Published page aur approved API origin check karein. Credentials, private export ya token repository mein commit na karein."],
 ]),
 row("choose","commerceChannels","Find the right Buildzy connection","integration options, connectivity options, list integrations, available connections, connect a service, marketplace connection, external service",[
 ["For a selling channel, open Commerce Channels → Marketplace & Product Feeds, choose your provider, or request an unsupported one using Add Channel.","Selling channel ke liye Commerce Channels → Marketplace & Product Feeds mein provider select karein. Available na ho to Add Channel se request dein."],
 ["Payments opens gateway setup; Shipping & Tax opens Courier Configuration. SEO contains Analytics Integration, Google Tag Manager and Search Console.","Payment gateway ke liye Payments, courier ke liye Shipping & Tax, aur Analytics, Tag Manager ya Search Console ke liye SEO kholein."],
 ["Tell Help the provider name for exact fields and checks. A saved configuration, manual option or planned adapter is not a verified live connection.","Exact fields aur check ke liye Help ko provider ka naam batayein. Saved config, manual option ya pending adapter live connection nahi hota."],
 ]),
 row("ai-owner","AI Provider","Configure Buildzy AI provider connectivity","ai provider, cloudflare qwen, workers ai, openai, gemini, groq, openrouter, test help ai",[
 ["Open Executive → AI provider. Find the correct section: Buildzy Design provider pool, Buildzy Help Assistant or Merchant AI Center. They have separate settings.","Executive → AI provider kholein. Buildzy Design provider pool, Buildzy Help Assistant aur Merchant AI Center alag sections hain; sahi section choose karein."],
 ["Set the provider secret in the intended environment’s API Worker, if required. Cloudflare Qwen uses the Workers AI binding, not an external API key. Do not paste keys into chat.","Jis environment mein use karna hai uske API Worker mein required secret add karein. Cloudflare Qwen Workers AI binding use karta hai, external API key nahi. Key chat mein na dein."],
 ["Press Refresh status, then the corresponding Test button. A passing synthetic test verifies the provider response, not merchant draft quality. Costs and provider quotas are separate.","Refresh status ke baad sahi Test button dabayein. Synthetic test provider response verify karta hai, merchant draft quality nahi. Provider quota aur cost alag hain."],
 ],"owner"),
 row("google-signin","Google settings","Configure platform Google sign-in","google sign in, google login, gmail login, google oauth client, google web client id",[
 ["Use the approved web OAuth client for the intended Google project. Add only the correct portal origins on the provider side.","Sahi Google project ka approved web OAuth client use karein. Provider par sirf authorized portal origins add karein."],
 ["Open Executive → Google settings. Enter Google web client ID and press Save Google settings.","Executive → Google settings mein Google web client ID enter karke Save Google settings dabayein."],
 ["Test Continue with Google using a permitted account in a fresh browser. Platform sign-in is separate from Merchant Center, Analytics and Search Console.","Fresh browser mein authorized account se Continue with Google test karein. Platform sign-in, Merchant Center, Analytics aur Search Console se alag hai."],
 ],"owner"),
];
export const connectionGuides=Object.freeze([...scoped,...commerce,oauth,...gateways,...carriers]);
const text=s=>String(s||"").toLowerCase().normalize("NFKC").match(/[\p{L}\p{N}]+/gu)?.join(" ")||"";
const includes=(value,phrase)=>(" "+value+" ").includes(" "+phrase+" ");
export function findConnectionGuides(question,docs){
 const value=text(question);
 const candidates=docs.filter(d=>d.integration).map(d=>{
  const score=Math.max(0,...d.terms.split(",").map(text).filter(p=>p&&includes(value,p)).map(p=>p.length+p.split(" ").length*12));
  return {doc:d,score};
 }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score);
 return candidates.map(x=>x.doc);
}
export function findConnectionGuide(question,docs,previous=""){
 const value=text(question);
 if(!value||/\b(?:error|failed|rejected|disapproved|suspended|not working|nahi chal|nahi aa|401|403|404|429)\b/.test(value))return null;
 const match=findConnectionGuides(question,docs);
 // Do not confuse multiple named integrations with a single setup question.
 if(match.length>1&&/\b(?:and|aur|versus|vs|dono)\b/.test(value))return null;
 if(match.length)return match[0];
 if(/^(?:where|where is it|kahan|kaha|kahan se|kaise|kese|next step|agla step|open settings)$/.test(value))return findConnectionGuides(previous,docs)[0]||null;
 return null;
}
