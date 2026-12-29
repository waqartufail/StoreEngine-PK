// Exact-source Hindi marketplace field translations.
const rows=new Map([
 [
  "In Admin → Commerce Channels → Marketplace & Product Feeds, expand Marketplace OAuth authorization. Choose the seller provider.",
  "Admin → Commerce Channels → Marketplace & Product Feeds में Marketplace OAuth authorization विस्तृत करें। विक्रेता प्रदाता चुनें।"
 ],
 [
  "If available, press Authorize and connect, sign in on the provider website and consent only to the required permissions. Stay in the same Admin tab until Buildzy completes the callback.",
  "उपलब्ध होने पर Authorize and connect दबाएँ, प्रदाता की वेबसाइट पर साइन इन करें और केवल आवश्यक अनुमतियों की सहमति दें। Buildzy के कॉलबैक पूरा करने तक उसी Admin टैब में रहें।"
 ],
 [
  "If authorization is disabled or unavailable, ask Executive to configure the approved platform app and enable the provider for your registered market. Do not create substitute credentials in unrelated fields.",
  "प्राधिकरण अक्षम या अनुपलब्ध होने पर Executive से स्वीकृत प्लेटफ़ॉर्म ऐप कॉन्फ़िगर करने और आपके पंजीकृत मार्केट के लिए प्रदाता सक्षम करने को कहें। असंबंधित फ़ील्ड में वैकल्पिक क्रेडेंशियल न बनाएँ।"
 ],
 [
  "For Amazon select the applicable region where shown. If discovered shops appear, select the intended account and press Connect selected account.",
  "Amazon के लिए जहाँ दिखाया जाए वहाँ लागू क्षेत्र चुनें। खोजे गए स्टोर दिखाई दें तो इच्छित खाता चुनें और Connect selected account दबाएँ।"
 ],
 [
  "Refresh to check authorization status and expiry. Disconnect removes local access; follow provider removal instructions and confirm only after personally removing authorization.",
  "प्राधिकरण स्थिति और समाप्ति जाँचने के लिए Refresh करें। Disconnect स्थानीय पहुँच हटाता है; प्रदाता के हटाने संबंधी निर्देशों का पालन करें और स्वयं प्राधिकरण हटाने के बाद ही पुष्टि करें।"
 ],
 [
  "Open Admin → Commerce Channels → Marketplace & Product Feeds. Select a channel available for your business country; request an unsupported channel using Add Channel.",
  "Admin → Commerce Channels → Marketplace & Product Feeds खोलें। अपने व्यवसाय के देश में उपलब्ध चैनल चुनें; असमर्थित चैनल के लिए Add Channel से अनुरोध करें।"
 ],
 [
  "Publish physical products with accurate title, price, stock, image, public HTTPS product link and relevant identifiers. Review shipping and policy requirements.",
  "सही शीर्षक, मूल्य, स्टॉक, चित्र, सार्वजनिक HTTPS उत्पाद लिंक और संबंधित पहचानकर्ताओं के साथ भौतिक उत्पाद प्रकाशित करें। शिपिंग और नीति आवश्यकताएँ देखें।"
 ],
 [
  "Press Download product feed. Review exported and skipped counts. Open the TSV in a spreadsheet, correct skipped products in Buildzy and download again.",
  "Download product feed दबाएँ। एक्सपोर्ट और छोड़े गए उत्पादों की संख्या देखें। TSV को स्प्रेडशीट में खोलें, Buildzy में छोड़े गए उत्पाद ठीक करें और दोबारा डाउनलोड करें।"
 ],
 [
  "Sign in to Merchant Center, open product data sources, add a file-based source, upload the TSV and review product processing. Manual feed upload does not connect an API.",
  "Merchant Center में साइन इन करें, उत्पाद डेटा स्रोत खोलें, फ़ाइल आधारित स्रोत जोड़ें, TSV अपलोड करें और उत्पाद प्रोसेसिंग देखें। मैन्युअल फ़ीड अपलोड से API कनेक्ट नहीं होती।"
 ],
 [
  "Expand Suppliers and automatic replenishment. Choose New supplier, enter name, email and phone, check Active supplier and press Save supplier.",
  "Suppliers and automatic replenishment विस्तृत करें। New supplier चुनें, नाम, ईमेल और फ़ोन दर्ज करें, Active supplier चेक करें और Save supplier दबाएँ।"
 ],
 [
  "Select Product / variant and active Supplier. Enter Supplier SKU, Reorder threshold, Reorder quantity, Unit cost, Currency and Receive warehouse. Enable automatic draft orders only if desired; press Save rule.",
  "Product / variant और सक्रिय Supplier चुनें। Supplier SKU, Reorder threshold, Reorder quantity, Unit cost, Currency और Receive warehouse दर्ज करें। इच्छानुसार ही स्वचालित ड्राफ्ट ऑर्डर सक्षम करें; Save rule दबाएँ।"
 ],
 [
  "Use Create order or automatic draft creation. Download PO, send it to the supplier yourself, then Mark ordered. Cancel only when appropriate.",
  "Create order या स्वचालित ड्राफ्ट निर्माण का उपयोग करें। खरीद आदेश डाउनलोड करें, स्वयं सप्लायर को भेजें, फिर Mark ordered करें। उचित स्थिति में ही रद्द करें।"
 ],
 [
  "When goods physically arrive, enter Receipt reference and Received quantity, then confirm Receive stock. Review remaining quantity and warehouse stock.",
  "माल वास्तव में पहुँचने पर Receipt reference और Received quantity दर्ज करें, फिर Receive stock की पुष्टि करें। शेष मात्रा और वेयरहाउस स्टॉक देखें।"
 ],
 [
  "Ask supplier for its Buildzy Supplier API v1 compatible endpoint and bearer token. Executive must approve the HTTPS origin. There is no universal supplier API key website.",
  "सप्लायर से उसका Buildzy Supplier API v1 संगत एंडपॉइंट और bearer token माँगें। Executive को HTTPS origin स्वीकृत करना होगा। सभी सप्लायर के लिए कोई एक सार्वभौमिक API कुंजी वेबसाइट नहीं है।"
 ],
 [
  "Select Supplier, paste Approved API base URL and Bearer token, then press Save API connection. Never paste secrets into guide notes or screenshots.",
  "Supplier चुनें, Approved API base URL और Bearer token पेस्ट करें, फिर Save API connection दबाएँ। गाइड नोट्स या स्क्रीनशॉट में गोपनीय क्रेडेंशियल कभी पेस्ट न करें।"
 ],
 [
  "For an eligible draft PO choose Submit via API, confirm and monitor its status. Cancel queue only before sending. For API review, verify supplier-side result and enter reference before Confirm accepted or Confirm not ordered.",
  "पात्र ड्राफ्ट खरीद आदेश के लिए Submit via API चुनें, पुष्टि करें और स्थिति पर नज़र रखें। भेजने से पहले ही कतार रद्द करें। API समीक्षा में सप्लायर की ओर का परिणाम सत्यापित करें और Confirm accepted या Confirm not ordered से पहले रेफ़रेंस दर्ज करें।"
 ],
 [
  "Refresh configuration; disconnect removes local API credentials. Receipt confirmation remains a separate physical stock action.",
  "कॉन्फ़िगरेशन रिफ़्रेश करें; डिस्कनेक्ट स्थानीय API क्रेडेंशियल हटाता है। माल प्राप्ति की पुष्टि वास्तविक स्टॉक से जुड़ी अलग कार्रवाई है।"
 ],
 [
  "Open the specific channel from the left menu. Complete its own authorization and lookup guide before enabling any available automation.",
  "बाएँ मेनू से संबंधित चैनल खोलें। कोई उपलब्ध ऑटोमेशन सक्षम करने से पहले उसका प्राधिकरण और लुकअप गाइड पूरा करें।"
 ],
 [
  "Review available order, inventory, price, shipment and financial operation panels for the connected channel; verify mappings before enabling writes.",
  "कनेक्टेड चैनल के उपलब्ध ऑर्डर, इन्वेंट्री, मूल्य, शिपमेंट और वित्तीय संचालन पैनल देखें; राइट ऑपरेशन सक्षम करने से पहले मैपिंग सत्यापित करें।"
 ],
 [
  "If an operation reports unavailable, reconnect required or review, inspect provider permissions, environment and recorded error; never retry an uncertain write blindly.",
  "यदि ऑपरेशन unavailable, reconnect required या review दिखाए तो प्रदाता की अनुमतियाँ, वातावरण और दर्ज त्रुटि जाँचें; अनिश्चित राइट ऑपरेशन बिना सत्यापन दोबारा न चलाएँ।"
 ],
 [
  "Open Merchant Center, sign in with your business Google account, create/select the merchant account and complete business information.",
  "Merchant Center खोलें, अपने व्यावसायिक Google खाते से साइन इन करें, व्यापारी खाता बनाएँ या चुनें और व्यवसाय की जानकारी पूरी करें।"
 ],
 [
  "In Merchant Center business information, add and verify your public Buildzy storefront URL using an offered verification method; claim the website where required.",
  "Merchant Center की व्यवसाय जानकारी में अपने Buildzy स्टोरफ्रंट का सार्वजनिक URL जोड़ें और उपलब्ध विधि से सत्यापित करें; आवश्यक होने पर वेबसाइट पर स्वामित्व का दावा करें।"
 ],
 [
  "Open product data sources and create a dedicated primary API source using the supported API setup. Record the source ID, not the merchant account ID.",
  "उत्पाद डेटा स्रोत खोलें और समर्थित API सेटअप से समर्पित प्राथमिक API स्रोत बनाएँ। स्रोत ID दर्ज करें, व्यापारी खाता ID नहीं।"
 ],
 [
  "Open Google Cloud Console, select or create a project. In APIs & Services → Library, find Merchant API and enable it.",
  "Google Cloud Console खोलें, प्रोजेक्ट चुनें या बनाएँ। APIs & Services → Library में Merchant API खोजें और सक्षम करें।"
 ],
 [
  "Open IAM & Admin → Service Accounts, create an account for this integration. Grant its email the required Merchant Center access via Access and services; follow Google's registration requirements.",
  "IAM & Admin → Service Accounts खोलें और इस इंटीग्रेशन के लिए खाता बनाएँ। Access and services के माध्यम से उसकी ईमेल को आवश्यक Merchant Center पहुँच दें; Google की रजिस्ट्रेशन आवश्यकताओं का पालन करें।"
 ],
 [
  "Open that service account → Keys → Add key → Create new key → JSON, if your organization permits keys. Download and protect the file. Never send it in chat.",
  "यदि आपका संगठन कुंजियों की अनुमति देता है तो उस सर्विस खाते में Keys → Add key → Create new key → JSON खोलें। फ़ाइल डाउनलोड करें और सुरक्षित रखें। इसे कभी चैट में न भेजें।"
 ],
 [
  "Follow Google Merchant API developer registration for the project and account. This is a separate required one-time step; if it requires an API call, use the official quickstart or request qualified assistance.",
  "प्रोजेक्ट और खाते के लिए Google Merchant API डेवलपर रजिस्ट्रेशन पूरा करें। यह अलग अनिवार्य एकबारगी चरण है; API कॉल आवश्यक होने पर आधिकारिक क्विकस्टार्ट का उपयोग करें या योग्य सहायता लें।"
 ],
 [
  "In Admin → Commerce Channels → Google Merchant Center, enter the numeric Merchant account ID from Merchant Center.",
  "Admin → Commerce Channels → Google Merchant Center में Merchant Center से प्राप्त संख्यात्मक Merchant account ID दर्ज करें।"
 ],
 [
  "Enter the dedicated source ID created for API product inputs.",
  "API उत्पाद इनपुट के लिए बनाए गए समर्पित स्रोत की ID दर्ज करें।"
 ],
 [
  "Enter the values matching your source and market; use a supported language/label.",
  "अपने स्रोत और मार्केट से मेल खाते मान दर्ज करें; समर्थित भाषा और लेबल का उपयोग करें।"
 ],
 [
  "Open the downloaded JSON file locally, copy its entire contents into Service account JSON and press Save connection. Credentials saved does not mean live verification.",
  "डाउनलोड की गई JSON फ़ाइल स्थानीय रूप से खोलें, उसकी पूरी सामग्री Service account JSON में कॉपी करें और Save connection दबाएँ। क्रेडेंशियल सहेजे जाने का मतलब लाइव सत्यापन नहीं है।"
 ],
 [
  "Select up to 3 eligible products and press Sync selected products; confirm live submission. Review each response and Merchant Center processing/policies.",
  "अधिकतम 3 पात्र उत्पाद चुनें और Sync selected products दबाएँ; लाइव सबमिशन की पुष्टि करें। प्रत्येक प्रतिक्रिया और Merchant Center की प्रोसेसिंग व नीतियाँ देखें।"
 ],
 [
  "Disconnect if required; existing published products are not deleted. For permission errors review account access, registration, source ID and key validity.",
  "आवश्यकता होने पर Disconnect करें; पहले से प्रकाशित उत्पाद हटाए नहीं जाते। अनुमति त्रुटियों के लिए खाता पहुँच, रजिस्ट्रेशन, स्रोत ID और कुंजी की वैधता जाँचें।"
 ],
 [
  "Open Meta Commerce Manager, select your business portfolio, create/select a product catalog and obtain its catalog ID from catalog settings.",
  "Meta Commerce Manager खोलें, अपना बिज़नेस पोर्टफ़ोलियो चुनें, उत्पाद कैटलॉग बनाएँ या चुनें और कैटलॉग सेटिंग से catalog ID प्राप्त करें।"
 ],
 [
  "Prefer Buildzy Marketplace OAuth when available. For manual setup use an approved Meta app/business login and a token granted catalog_management access to that catalog. Follow official authorization requirements.",
  "उपलब्ध होने पर Buildzy Marketplace OAuth को प्राथमिकता दें। मैन्युअल सेटअप के लिए स्वीकृत Meta ऐप या बिज़नेस लॉगिन और उस कैटलॉग के लिए catalog_management पहुँच वाला टोकन उपयोग करें। आधिकारिक प्राधिकरण आवश्यकताओं का पालन करें।"
 ],
 [
  "Open Commerce Channels → Facebook & Instagram → Marketplace connections. Enter Meta catalog ID and Catalog management access token, then Save channel credentials.",
  "Commerce Channels → Facebook & Instagram → Marketplace connections खोलें। Meta catalog ID और Catalog management access token दर्ज करें, फिर Save channel credentials दबाएँ।"
 ],
 [
  "Select eligible product, enter actual brand, choose condition and confirm Submit product. Review catalog response and Meta policies.",
  "पात्र उत्पाद चुनें, वास्तविक ब्रांड दर्ज करें, कंडीशन चुनें और Submit product की पुष्टि करें। कैटलॉग प्रतिक्रिया और Meta नीतियाँ देखें।"
 ],
 [
  "Enable Meta order attribution and optional website checkout notice; Save checkout settings.",
  "Meta ऑर्डर एट्रिब्यूशन और वैकल्पिक वेबसाइट चेकआउट सूचना सक्षम करें; Save checkout settings दबाएँ।"
 ],
 [
  "Choose Source, Campaign and Landing product or store home. Generate and use the displayed HTTPS link in your authorized Meta campaign; orders are placed on Buildzy.",
  "Source, Campaign और Landing product या स्टोर होम चुनें। प्रदर्शित HTTPS लिंक बनाएँ और अपने अधिकृत Meta अभियान में उपयोग करें; ऑर्डर Buildzy पर किए जाते हैं।"
 ],
 [
  "Sign in to the Amazon Solution Provider Portal. Register as an SP-API developer and create an approved private seller app if you are connecting your own account. Public apps require the applicable approval.",
  "Amazon Solution Provider Portal में साइन इन करें। SP-API डेवलपर के रूप में रजिस्टर करें और अपना खाता जोड़ने पर स्वीकृत निजी विक्रेता ऐप बनाएँ। सार्वजनिक ऐप के लिए लागू स्वीकृति आवश्यक है।"
 ],
 [
  "In the registered app's credentials view, obtain Login with Amazon client ID and secret. Self-authorize the private app to obtain the seller refresh token, or use Buildzy's approved OAuth connection.",
  "पंजीकृत ऐप के क्रेडेंशियल दृश्य से Login with Amazon client ID और secret प्राप्त करें। विक्रेता refresh token प्राप्त करने के लिए निजी ऐप स्वयं अधिकृत करें या Buildzy का स्वीकृत OAuth कनेक्शन उपयोग करें।"
 ],
 [
  "Obtain your seller ID and marketplace ID for the authorized selling region. Do not assume the registered Buildzy country equals the Amazon marketplace.",
  "अधिकृत बिक्री क्षेत्र के लिए seller ID और marketplace ID प्राप्त करें। यह न मानें कि Buildzy में पंजीकृत देश और Amazon मार्केटप्लेस समान हैं।"
 ],
 [
  "Open Commerce Channels → Amazon → External listing lookup. Enter Amazon region, Amazon seller ID, Marketplace ID, LWA client ID, LWA client secret and LWA refresh token. Save encrypted credentials.",
  "Commerce Channels → Amazon → External listing lookup खोलें। Amazon region, Amazon seller ID, Marketplace ID, LWA client ID, LWA client secret और LWA refresh token दर्ज करें। एन्क्रिप्ट किए गए क्रेडेंशियल सहेजें।"
 ],
 [
  "Enter existing Seller SKU and press Read external listing. Review external SKU, location and available quantity. A read does not change stock.",
  "मौजूदा Seller SKU दर्ज करें और Read external listing दबाएँ। बाहरी SKU, स्थान और उपलब्ध मात्रा देखें। पढ़ने की कार्रवाई स्टॉक नहीं बदलती।"
 ],
 [
  "Open TikTok Shop Partner Center, register/select an eligible app under App & Service and complete the applicable approval for your shop and market.",
  "TikTok Shop Partner Center खोलें, App & Service के अंतर्गत पात्र ऐप रजिस्टर या चुनें और अपने स्टोर व मार्केट के लिए लागू स्वीकृति पूरी करें।"
 ],
 [
  "Obtain the app key and app secret from the approved app configuration. Authorize the seller via the approved flow and obtain its seller access token; use official Get Authorized Shops to retrieve shop cipher.",
  "स्वीकृत ऐप कॉन्फ़िगरेशन से app key और app secret प्राप्त करें। स्वीकृत प्रक्रिया से विक्रेता अधिकृत करें और seller access token प्राप्त करें; shop cipher प्राप्त करने के लिए आधिकारिक Get Authorized Shops का उपयोग करें।"
 ],
 [
  "Open TikTok Shop → External listing lookup. Enter Application key, Application secret, Authorized shop cipher and Seller access token where requested. Save encrypted credentials.",
  "TikTok Shop → External listing lookup खोलें। जहाँ माँगे जाएँ वहाँ Application key, Application secret, Authorized shop cipher और Seller access token दर्ज करें। एन्क्रिप्ट किए गए क्रेडेंशियल सहेजें।"
 ],
 [
  "Enter an existing External product ID and press Read external listing. If access is unavailable check authorization, permissions and shop cipher.",
  "मौजूदा External product ID दर्ज करें और Read external listing दबाएँ। पहुँच अनुपलब्ध होने पर प्राधिकरण, अनुमतियाँ और shop cipher जाँचें।"
 ],
 [
  "Register or sign in to eBay Developers Program and open application keys. Create/select the keyset for Sandbox or Production as appropriate.",
  "eBay Developers Program में रजिस्टर या साइन इन करें और application keys खोलें। उपयुक्त Sandbox या Production keyset बनाएँ या चुनें।"
 ],
 [
  "Use the user token authorization flow with required seller scopes. An application token alone is not a seller token. For automatic renewal obtain client ID, client secret and seller OAuth refresh token using the approved authorization-code flow.",
  "आवश्यक विक्रेता स्कोप के साथ user token प्राधिकरण प्रक्रिया का उपयोग करें। केवल ऐप टोकन विक्रेता टोकन नहीं है। स्वचालित नवीनीकरण के लिए स्वीकृत authorization-code प्रक्रिया से client ID, client secret और seller OAuth refresh token प्राप्त करें।"
 ],
 [
  "Open eBay → Marketplace connections. Select Credential environment and Authorization mode. Enter eBay user access token or Application client ID, Application client secret and Seller OAuth refresh token.",
  "eBay → Marketplace connections खोलें। Credential environment और Authorization mode चुनें। eBay user access token या Application client ID, Application client secret और Seller OAuth refresh token दर्ज करें।"
 ],
 [
  "For applicable production EU/UK finance requests, follow eBay's official signing requirements and enter eBay public key JWE and RSA PKCS8 private signing key only in the matching fields.",
  "लागू प्रोडक्शन EU/UK वित्तीय अनुरोधों के लिए eBay की आधिकारिक साइनिंग आवश्यकताओं का पालन करें और eBay public key JWE तथा RSA PKCS8 private signing key केवल संबंधित फ़ील्ड में दर्ज करें।"
 ],
 [
  "Save channel credentials. Select eligible product, actual brand and condition; for production allocate separate eBay stock, then confirm only intended Submit product operation.",
  "चैनल क्रेडेंशियल सहेजें। पात्र उत्पाद, वास्तविक ब्रांड और कंडीशन चुनें; प्रोडक्शन के लिए अलग eBay स्टॉक आवंटित करें, फिर केवल इच्छित Submit product ऑपरेशन की पुष्टि करें।"
 ],
 [
  "Open the official Daraz Open Platform and register/select an approved developer application for your seller account. Follow the platform's account-specific authorization instructions.",
  "आधिकारिक Daraz Open Platform खोलें और अपने विक्रेता खाते के लिए स्वीकृत डेवलपर ऐप रजिस्टर या चुनें। प्लेटफ़ॉर्म के खाता-विशिष्ट प्राधिकरण निर्देशों का पालन करें।"
 ],
 [
  "Obtain the application key and secret from the approved app; obtain the seller access token through the provider's authorization flow. If Buildzy OAuth is enabled, prefer the guided consent flow.",
  "स्वीकृत ऐप से application key और secret प्राप्त करें; प्रदाता की प्राधिकरण प्रक्रिया से seller access token प्राप्त करें। Buildzy OAuth सक्षम होने पर निर्देशित सहमति प्रक्रिया को प्राथमिकता दें।"
 ],
 [
  "Open Daraz → External listing lookup. Enter the fields shown for your account, including application key, secret and seller access token where requested. Save encrypted credentials.",
  "Daraz → External listing lookup खोलें। अपने खाते के लिए प्रदर्शित फ़ील्ड भरें, जिनमें माँगे जाने पर application key, secret और seller access token शामिल हैं। एन्क्रिप्ट किए गए क्रेडेंशियल सहेजें।"
 ],
 [
  "Enter an existing External product ID and select Read external listing. Review SKU and stock result. If access fails, review authorized seller and credential validity.",
  "मौजूदा External product ID दर्ज करें और Read external listing चुनें। SKU और स्टॉक परिणाम देखें। पहुँच विफल होने पर अधिकृत विक्रेता और क्रेडेंशियल की वैधता जाँचें।"
 ],
 [
  "In Channel inventory reconciliation, enter External listing ID / seller SKU and select Inspect external stock.",
  "Channel inventory reconciliation में External listing ID / seller SKU दर्ज करें और Inspect external stock चुनें।"
 ],
 [
  "Select the exact External SKU & warehouse, Buildzy product and variant where applicable. Review stock before saving mapping.",
  "सटीक External SKU & warehouse, Buildzy उत्पाद और जहाँ लागू हो वेरिएंट चुनें। मैपिंग सहेजने से पहले स्टॉक देखें।"
 ],
 [
  "Review the channel's available listing creation, price update, stock, shipment and order controls. Configure only supported actions and confirm writes after validating product mappings and external account.",
  "चैनल के उपलब्ध लिस्टिंग निर्माण, मूल्य अपडेट, स्टॉक, शिपमेंट और ऑर्डर नियंत्रण देखें। केवल समर्थित कार्रवाइयाँ कॉन्फ़िगर करें और उत्पाद मैपिंग व बाहरी खाते का सत्यापन करने के बाद ही राइट ऑपरेशन की पुष्टि करें।"
 ],
 [
  "Confirm the intended Facebook business presence is associated with the authorized Meta business portfolio and catalog. Review its eligibility and catalog visibility in the provider dashboard.",
  "पुष्टि करें कि इच्छित Facebook व्यावसायिक उपस्थिति अधिकृत Meta बिज़नेस पोर्टफ़ोलियो और कैटलॉग से जुड़ी है। प्रदाता डैशबोर्ड में उसकी पात्रता और कैटलॉग दृश्यता देखें।"
 ],
 [
  "Select facebook as the campaign source where available, enter a campaign name and choose the intended landing product or store home. Test the generated link and review Buildzy order attribution when applicable.",
  "उपलब्ध होने पर अभियान स्रोत के रूप में facebook चुनें, अभियान नाम दर्ज करें और इच्छित लैंडिंग उत्पाद या स्टोर होम चुनें। जेनरेट किए गए लिंक का परीक्षण करें और जहाँ लागू हो Buildzy ऑर्डर एट्रिब्यूशन देखें।"
 ],
 [
  "Record only the verified Facebook outcome. A shared Meta token or another channel's successful test does not prove this channel is operational.",
  "केवल सत्यापित Facebook परिणाम दर्ज करें। साझा Meta टोकन या दूसरे चैनल का सफल परीक्षण इस चैनल के चालू होने का प्रमाण नहीं है।"
 ],
 [
  "Confirm the intended Instagram business presence is associated with the authorized Meta business portfolio and catalog. Review its eligibility and catalog visibility in the provider dashboard.",
  "पुष्टि करें कि इच्छित Instagram व्यावसायिक उपस्थिति अधिकृत Meta बिज़नेस पोर्टफ़ोलियो और कैटलॉग से जुड़ी है। प्रदाता डैशबोर्ड में उसकी पात्रता और कैटलॉग दृश्यता देखें।"
 ],
 [
  "Select instagram as the campaign source where available, enter a campaign name and choose the intended landing product or store home. Test the generated link and review Buildzy order attribution when applicable.",
  "उपलब्ध होने पर अभियान स्रोत के रूप में instagram चुनें, अभियान नाम दर्ज करें और इच्छित लैंडिंग उत्पाद या स्टोर होम चुनें। जेनरेट किए गए लिंक का परीक्षण करें और जहाँ लागू हो Buildzy ऑर्डर एट्रिब्यूशन देखें।"
 ],
 [
  "Record only the verified Instagram outcome. A shared Meta token or another channel's successful test does not prove this channel is operational.",
  "केवल सत्यापित Instagram परिणाम दर्ज करें। साझा Meta टोकन या दूसरे चैनल का सफल परीक्षण इस चैनल के चालू होने का प्रमाण नहीं है।"
 ]
]);
export const hindiMarketplaceFieldText=en=>rows.get(en)||null;
