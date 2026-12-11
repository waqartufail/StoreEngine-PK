// Exact-source Urdu marketplace field instructions, including separate Meta channels.
const rows=new Map([
 [
  "In Admin → Commerce Channels → Marketplace & Product Feeds, expand Marketplace OAuth authorization. Choose the seller provider.",
  "Admin → Commerce Channels → Marketplace & Product Feeds میں Marketplace OAuth authorization کھولیں۔ فروخت کنندہ کا فراہم کنندہ منتخب کریں۔"
 ],
 [
  "If available, press Authorize and connect, sign in on the provider website and consent only to the required permissions. Stay in the same Admin tab until Buildzy completes the callback.",
  "اگر دستیاب ہو تو Authorize and connect دبائیں، فراہم کنندہ کی ویب سائٹ پر سائن ان کریں اور صرف ضروری اجازتیں دیں۔ Buildzy کی callback مکمل ہونے تک اسی Admin ٹیب میں رہیں۔"
 ],
 [
  "If authorization is disabled or unavailable, ask Executive to configure the approved platform app and enable the provider for your registered market. Do not create substitute credentials in unrelated fields.",
  "اگر اجازت دینے کا اختیار غیر فعال یا غیر دستیاب ہو تو Executive سے منظور شدہ پلیٹ فارم ایپ ترتیب دینے اور رجسٹرڈ مارکیٹ میں فراہم کنندہ فعال کرنے کو کہیں۔ غیر متعلقہ خانوں میں متبادل اسناد نہ بنائیں۔"
 ],
 [
  "For Amazon select the applicable region where shown. If discovered shops appear, select the intended account and press Connect selected account.",
  "Amazon کے لیے جہاں دکھایا جائے متعلقہ خطہ منتخب کریں۔ دریافت شدہ دکانیں ظاہر ہوں تو مطلوبہ اکاؤنٹ منتخب کرکے Connect selected account دبائیں۔"
 ],
 [
  "Refresh to check authorization status and expiry. Disconnect removes local access; follow provider removal instructions and confirm only after personally removing authorization.",
  "اجازت کی حالت اور میعاد جانچنے کے لیے Refresh کریں۔ Disconnect مقامی رسائی ہٹاتا ہے؛ فراہم کنندہ کی ہٹانے کی ہدایات پر عمل کریں اور خود اجازت ہٹانے کے بعد ہی تصدیق کریں۔"
 ],
 [
  "Open Admin → Commerce Channels → Marketplace & Product Feeds. Select a channel available for your business country; request an unsupported channel using Add Channel.",
  "Admin → Commerce Channels → Marketplace & Product Feeds کھولیں۔ اپنے کاروباری ملک میں دستیاب چینل منتخب کریں؛ غیر معاون چینل کی درخواست Add Channel سے دیں۔"
 ],
 [
  "Publish physical products with accurate title, price, stock, image, public HTTPS product link and relevant identifiers. Review shipping and policy requirements.",
  "درست عنوان، قیمت، اسٹاک، تصویر، عوامی HTTPS پروڈکٹ لنک اور متعلقہ شناختی نمبروں کے ساتھ مادی مصنوعات شائع کریں۔ شپنگ اور پالیسی کی ضروریات دیکھیں۔"
 ],
 [
  "Press Download product feed. Review exported and skipped counts. Open the TSV in a spreadsheet, correct skipped products in Buildzy and download again.",
  "Download product feed دبائیں۔ برآمد شدہ اور چھوڑے گئے ریکارڈز کی تعداد دیکھیں۔ TSV اسپریڈشیٹ میں کھولیں، Buildzy میں چھوڑے گئے پروڈکٹ درست کریں اور دوبارہ ڈاؤن لوڈ کریں۔"
 ],
 [
  "Sign in to Merchant Center, open product data sources, add a file-based source, upload the TSV and review product processing. Manual feed upload does not connect an API.",
  "Merchant Center میں سائن ان کریں، پروڈکٹ ڈیٹا سورس کھولیں، فائل پر مبنی سورس شامل کریں، TSV اپ لوڈ کریں اور پروڈکٹ پروسیسنگ دیکھیں۔ دستی فیڈ اپ لوڈ سے API نہیں جڑتی۔"
 ],
 [
  "Expand Suppliers and automatic replenishment. Choose New supplier, enter name, email and phone, check Active supplier and press Save supplier.",
  "Suppliers and automatic replenishment کھولیں۔ New supplier منتخب کریں، نام، ای میل اور فون درج کریں، Active supplier نشان زد کرکے Save supplier دبائیں۔"
 ],
 [
  "Select Product / variant and active Supplier. Enter Supplier SKU, Reorder threshold, Reorder quantity, Unit cost, Currency and Receive warehouse. Enable automatic draft orders only if desired; press Save rule.",
  "Product / variant اور فعال Supplier منتخب کریں۔ Supplier SKU، Reorder threshold، Reorder quantity، Unit cost، Currency اور Receive warehouse درج کریں۔ صرف چاہنے پر خودکار ڈرافٹ آرڈرز فعال کریں؛ Save rule دبائیں۔"
 ],
 [
  "Use Create order or automatic draft creation. Download PO, send it to the supplier yourself, then Mark ordered. Cancel only when appropriate.",
  "Create order یا خودکار ڈرافٹ استعمال کریں۔ PO ڈاؤن لوڈ کرکے خود سپلائر کو بھیجیں، پھر Mark ordered کریں۔ صرف مناسب صورت میں منسوخ کریں۔"
 ],
 [
  "When goods physically arrive, enter Receipt reference and Received quantity, then confirm Receive stock. Review remaining quantity and warehouse stock.",
  "سامان حقیقتاً پہنچنے پر Receipt reference اور Received quantity درج کرکے Receive stock کی تصدیق کریں۔ باقی مقدار اور گودام کا اسٹاک دیکھیں۔"
 ],
 [
  "Ask supplier for its Buildzy Supplier API v1 compatible endpoint and bearer token. Executive must approve the HTTPS origin. There is no universal supplier API key website.",
  "سپلائر سے Buildzy Supplier API v1 کے مطابق endpoint اور bearer token مانگیں۔ Executive کو HTTPS origin منظور کرنا ہوگا۔ سپلائر API کی کوئی مشترکہ کلید والی ویب سائٹ نہیں۔"
 ],
 [
  "Select Supplier, paste Approved API base URL and Bearer token, then press Save API connection. Never paste secrets into guide notes or screenshots.",
  "Supplier منتخب کریں، Approved API base URL اور Bearer token درج کرکے Save API connection دبائیں۔ رہنما نوٹس یا اسکرین شاٹس میں راز کبھی پیسٹ نہ کریں۔"
 ],
 [
  "For an eligible draft PO choose Submit via API, confirm and monitor its status. Cancel queue only before sending. For API review, verify supplier-side result and enter reference before Confirm accepted or Confirm not ordered.",
  "اہل ڈرافٹ PO پر Submit via API منتخب کریں، تصدیق کریں اور حالت دیکھتے رہیں۔ قطار صرف بھیجنے سے پہلے منسوخ کریں۔ API جائزے میں سپلائر کے ہاں نتیجہ جانچیں اور Confirm accepted یا Confirm not ordered سے پہلے ریفرنس درج کریں۔"
 ],
 [
  "Refresh configuration; disconnect removes local API credentials. Receipt confirmation remains a separate physical stock action.",
  "ترتیب ریفریش کریں؛ Disconnect مقامی API اسناد ہٹاتا ہے۔ رسید کی تصدیق حقیقی اسٹاک سے متعلق الگ عمل ہے۔"
 ],
 [
  "Open the specific channel from the left menu. Complete its own authorization and lookup guide before enabling any available automation.",
  "بائیں مینو سے مخصوص چینل کھولیں۔ دستیاب خودکاری فعال کرنے سے پہلے اس کی اپنی اجازت اور تلاش کا رہنما مکمل کریں۔"
 ],
 [
  "Review available order, inventory, price, shipment and financial operation panels for the connected channel; verify mappings before enabling writes.",
  "منسلک چینل کے دستیاب آرڈر، اسٹاک، قیمت، شپمنٹ اور مالی کارروائی پینل دیکھیں؛ تبدیلی فعال کرنے سے پہلے میپنگ جانچیں۔"
 ],
 [
  "If an operation reports unavailable, reconnect required or review, inspect provider permissions, environment and recorded error; never retry an uncertain write blindly.",
  "اگر کارروائی unavailable، reconnect required یا review بتائے تو فراہم کنندہ کی اجازتیں، ماحول اور درج خرابی دیکھیں؛ غیر یقینی تبدیلی کو سوچے بغیر دوبارہ نہ چلائیں۔"
 ],
 [
  "Open Merchant Center, sign in with your business Google account, create/select the merchant account and complete business information.",
  "Merchant Center کھولیں، کاروباری Google اکاؤنٹ سے سائن ان کریں، مرچنٹ اکاؤنٹ بنائیں یا منتخب کریں اور کاروباری معلومات مکمل کریں۔"
 ],
 [
  "In Merchant Center business information, add and verify your public Buildzy storefront URL using an offered verification method; claim the website where required.",
  "Merchant Center کی کاروباری معلومات میں عوامی Buildzy اسٹور URL شامل کریں اور دستیاب طریقے سے تصدیق کریں؛ ضرورت پر ویب سائٹ کا دعویٰ بھی کریں۔"
 ],
 [
  "Open product data sources and create a dedicated primary API source using the supported API setup. Record the source ID, not the merchant account ID.",
  "پروڈکٹ ڈیٹا سورس کھولیں اور معاون API ترتیب سے مخصوص بنیادی API سورس بنائیں۔ سورس ID درج کریں، مرچنٹ اکاؤنٹ ID نہیں۔"
 ],
 [
  "Open Google Cloud Console, select or create a project. In APIs & Services → Library, find Merchant API and enable it.",
  "Google Cloud Console کھولیں اور پروجیکٹ منتخب کریں یا بنائیں۔ APIs & Services → Library میں Merchant API تلاش کرکے فعال کریں۔"
 ],
 [
  "Open IAM & Admin → Service Accounts, create an account for this integration. Grant its email the required Merchant Center access via Access and services; follow Google's registration requirements.",
  "IAM & Admin → Service Accounts کھولیں اور اس انضمام کے لیے اکاؤنٹ بنائیں۔ اس کی ای میل کو Access and services کے ذریعے ضروری Merchant Center رسائی دیں؛ Google کی رجسٹریشن شرائط پر عمل کریں۔"
 ],
 [
  "Open that service account → Keys → Add key → Create new key → JSON, if your organization permits keys. Download and protect the file. Never send it in chat.",
  "اگر ادارہ کلیدوں کی اجازت دیتا ہے تو اس سروس اکاؤنٹ میں Keys → Add key → Create new key → JSON کھولیں۔ فائل ڈاؤن لوڈ کرکے محفوظ رکھیں۔ اسے چیٹ میں کبھی نہ بھیجیں۔"
 ],
 [
  "Follow Google Merchant API developer registration for the project and account. This is a separate required one-time step; if it requires an API call, use the official quickstart or request qualified assistance.",
  "پروجیکٹ اور اکاؤنٹ کے لیے Google Merchant API developer registration پر عمل کریں۔ یہ الگ، ایک بار کا لازمی مرحلہ ہے؛ API کال درکار ہو تو سرکاری quickstart استعمال کریں یا ماہر سے مدد لیں۔"
 ],
 [
  "In Admin → Commerce Channels → Google Merchant Center, enter the numeric Merchant account ID from Merchant Center.",
  "Admin → Commerce Channels → Google Merchant Center میں Merchant Center سے حاصل شدہ عددی Merchant account ID درج کریں۔"
 ],
 [
  "Enter the dedicated source ID created for API product inputs.",
  "API پروڈکٹ ان پٹس کے لیے بنائی گئی مخصوص سورس ID درج کریں۔"
 ],
 [
  "Enter the values matching your source and market; use a supported language/label.",
  "اپنے سورس اور مارکیٹ کے مطابق قدریں درج کریں؛ معاون زبان اور لیبل استعمال کریں۔"
 ],
 [
  "Open the downloaded JSON file locally, copy its entire contents into Service account JSON and press Save connection. Credentials saved does not mean live verification.",
  "ڈاؤن لوڈ شدہ JSON فائل اپنے آلے پر کھولیں، مکمل مواد Service account JSON میں نقل کرکے Save connection دبائیں۔ اسناد محفوظ ہونا لائیو تصدیق نہیں۔"
 ],
 [
  "Select up to 3 eligible products and press Sync selected products; confirm live submission. Review each response and Merchant Center processing/policies.",
  "زیادہ سے زیادہ 3 اہل مصنوعات منتخب کرکے Sync selected products دبائیں؛ لائیو سبمشن کی تصدیق کریں۔ ہر جواب اور Merchant Center پروسیسنگ و پالیسیوں کا جائزہ لیں۔"
 ],
 [
  "Disconnect if required; existing published products are not deleted. For permission errors review account access, registration, source ID and key validity.",
  "ضرورت پر Disconnect کریں؛ پہلے سے شائع شدہ مصنوعات حذف نہیں ہوتیں۔ اجازت کی خرابی پر اکاؤنٹ رسائی، رجسٹریشن، سورس ID اور کلید کی درستگی جانچیں۔"
 ],
 [
  "Open Meta Commerce Manager, select your business portfolio, create/select a product catalog and obtain its catalog ID from catalog settings.",
  "Meta Commerce Manager کھولیں، کاروباری پورٹ فولیو منتخب کریں، پروڈکٹ کیٹلاگ بنائیں یا چنیں اور کیٹلاگ ترتیبات سے catalog ID حاصل کریں۔"
 ],
 [
  "Prefer Buildzy Marketplace OAuth when available. For manual setup use an approved Meta app/business login and a token granted catalog_management access to that catalog. Follow official authorization requirements.",
  "دستیاب ہونے پر Buildzy Marketplace OAuth ترجیح دیں۔ دستی ترتیب کے لیے منظور شدہ Meta ایپ یا کاروباری لاگ ان اور اس کیٹلاگ پر catalog_management اجازت والا ٹوکن استعمال کریں۔ سرکاری اجازت کی شرائط پر عمل کریں۔"
 ],
 [
  "Open Commerce Channels → Facebook & Instagram → Marketplace connections. Enter Meta catalog ID and Catalog management access token, then Save channel credentials.",
  "Commerce Channels → Facebook & Instagram → Marketplace connections کھولیں۔ Meta catalog ID اور Catalog management access token درج کرکے Save channel credentials دبائیں۔"
 ],
 [
  "Select eligible product, enter actual brand, choose condition and confirm Submit product. Review catalog response and Meta policies.",
  "اہل پروڈکٹ منتخب کریں، اصل برانڈ درج کریں، حالت منتخب کرکے Submit product کی تصدیق کریں۔ کیٹلاگ کا جواب اور Meta پالیسیاں دیکھیں۔"
 ],
 [
  "Enable Meta order attribution and optional website checkout notice; Save checkout settings.",
  "Meta آرڈر انتساب اور اختیاری ویب سائٹ چیک آؤٹ نوٹس فعال کرکے Save checkout settings دبائیں۔"
 ],
 [
  "Choose Source, Campaign and Landing product or store home. Generate and use the displayed HTTPS link in your authorized Meta campaign; orders are placed on Buildzy.",
  "Source، Campaign اور Landing product یا اسٹور ہوم منتخب کریں۔ دکھایا گیا HTTPS لنک بنا کر مجاز Meta مہم میں استعمال کریں؛ آرڈرز Buildzy پر ہوں گے۔"
 ],
 [
  "Sign in to the Amazon Solution Provider Portal. Register as an SP-API developer and create an approved private seller app if you are connecting your own account. Public apps require the applicable approval.",
  "Amazon Solution Provider Portal میں سائن ان کریں۔ SP-API ڈویلپر رجسٹر کریں اور اپنا اکاؤنٹ جوڑنے پر منظور شدہ نجی سیلر ایپ بنائیں۔ عوامی ایپس کے لیے متعلقہ منظوری لازم ہے۔"
 ],
 [
  "In the registered app's credentials view, obtain Login with Amazon client ID and secret. Self-authorize the private app to obtain the seller refresh token, or use Buildzy's approved OAuth connection.",
  "رجسٹرڈ ایپ کی اسناد میں Login with Amazon client ID اور secret حاصل کریں۔ نجی ایپ کو خود اجازت دے کر seller refresh token حاصل کریں، یا Buildzy کا منظور شدہ OAuth کنکشن استعمال کریں۔"
 ],
 [
  "Obtain your seller ID and marketplace ID for the authorized selling region. Do not assume the registered Buildzy country equals the Amazon marketplace.",
  "مجاز فروخت کے خطے کا seller ID اور marketplace ID حاصل کریں۔ یہ فرض نہ کریں کہ Buildzy کا رجسٹرڈ ملک Amazon مارکیٹ کے برابر ہے۔"
 ],
 [
  "Open Commerce Channels → Amazon → External listing lookup. Enter Amazon region, Amazon seller ID, Marketplace ID, LWA client ID, LWA client secret and LWA refresh token. Save encrypted credentials.",
  "Commerce Channels → Amazon → External listing lookup کھولیں۔ Amazon region، Amazon seller ID، Marketplace ID، LWA client ID، LWA client secret اور LWA refresh token درج کریں۔ خفیہ کردہ اسناد محفوظ کریں۔"
 ],
 [
  "Enter existing Seller SKU and press Read external listing. Review external SKU, location and available quantity. A read does not change stock.",
  "موجودہ Seller SKU درج کرکے Read external listing دبائیں۔ بیرونی SKU، مقام اور دستیاب مقدار دیکھیں۔ پڑھنے سے اسٹاک تبدیل نہیں ہوتا۔"
 ],
 [
  "Open TikTok Shop Partner Center, register/select an eligible app under App & Service and complete the applicable approval for your shop and market.",
  "TikTok Shop Partner Center کھولیں، App & Service میں اہل ایپ رجسٹر یا منتخب کریں اور اپنی دکان و مارکیٹ کی متعلقہ منظوری مکمل کریں۔"
 ],
 [
  "Obtain the app key and app secret from the approved app configuration. Authorize the seller via the approved flow and obtain its seller access token; use official Get Authorized Shops to retrieve shop cipher.",
  "منظور شدہ ایپ کی ترتیب سے app key اور app secret حاصل کریں۔ منظور شدہ طریقے سے فروخت کنندہ کی اجازت اور seller access token حاصل کریں؛ shop cipher کے لیے سرکاری Get Authorized Shops استعمال کریں۔"
 ],
 [
  "Open TikTok Shop → External listing lookup. Enter Application key, Application secret, Authorized shop cipher and Seller access token where requested. Save encrypted credentials.",
  "TikTok Shop → External listing lookup کھولیں۔ جہاں مانگے جائیں Application key، Application secret، Authorized shop cipher اور Seller access token درج کریں۔ خفیہ کردہ اسناد محفوظ کریں۔"
 ],
 [
  "Enter an existing External product ID and press Read external listing. If access is unavailable check authorization, permissions and shop cipher.",
  "موجودہ External product ID درج کرکے Read external listing دبائیں۔ رسائی نہ ہو تو اجازت، پرمیشنز اور shop cipher جانچیں۔"
 ],
 [
  "Register or sign in to eBay Developers Program and open application keys. Create/select the keyset for Sandbox or Production as appropriate.",
  "eBay Developers Program میں رجسٹر یا سائن ان کریں اور application keys کھولیں۔ ضرورت کے مطابق Sandbox یا Production کا keyset بنائیں یا منتخب کریں۔"
 ],
 [
  "Use the user token authorization flow with required seller scopes. An application token alone is not a seller token. For automatic renewal obtain client ID, client secret and seller OAuth refresh token using the approved authorization-code flow.",
  "مطلوبہ سیلر اجازتوں کے ساتھ user token authorization استعمال کریں۔ صرف ایپ ٹوکن سیلر ٹوکن نہیں۔ خودکار تجدید کے لیے منظور شدہ authorization-code طریقے سے client ID، client secret اور seller OAuth refresh token حاصل کریں۔"
 ],
 [
  "Open eBay → Marketplace connections. Select Credential environment and Authorization mode. Enter eBay user access token or Application client ID, Application client secret and Seller OAuth refresh token.",
  "eBay → Marketplace connections کھولیں۔ Credential environment اور Authorization mode منتخب کریں۔ eBay user access token یا Application client ID، Application client secret اور Seller OAuth refresh token درج کریں۔"
 ],
 [
  "For applicable production EU/UK finance requests, follow eBay's official signing requirements and enter eBay public key JWE and RSA PKCS8 private signing key only in the matching fields.",
  "متعلقہ پروڈکشن EU/UK مالی درخواستوں کے لیے eBay کی سرکاری دستخطی شرائط پر عمل کریں اور eBay public key JWE اور RSA PKCS8 private signing key صرف متعلقہ خانوں میں درج کریں۔"
 ],
 [
  "Save channel credentials. Select eligible product, actual brand and condition; for production allocate separate eBay stock, then confirm only intended Submit product operation.",
  "چینل اسناد محفوظ کریں۔ اہل پروڈکٹ، اصل برانڈ اور حالت منتخب کریں؛ پروڈکشن میں الگ eBay اسٹاک مختص کریں، پھر صرف مطلوبہ Submit product کارروائی کی تصدیق کریں۔"
 ],
 [
  "Open the official Daraz Open Platform and register/select an approved developer application for your seller account. Follow the platform's account-specific authorization instructions.",
  "سرکاری Daraz Open Platform کھولیں اور اپنے سیلر اکاؤنٹ کے لیے منظور شدہ ڈویلپر ایپ رجسٹر یا منتخب کریں۔ پلیٹ فارم کی اکاؤنٹ مخصوص اجازت کی ہدایات پر عمل کریں۔"
 ],
 [
  "Obtain the application key and secret from the approved app; obtain the seller access token through the provider's authorization flow. If Buildzy OAuth is enabled, prefer the guided consent flow.",
  "منظور شدہ ایپ سے application key اور secret حاصل کریں؛ فراہم کنندہ کے اجازت طریقے سے seller access token حاصل کریں۔ Buildzy OAuth فعال ہو تو رہنمائی والا رضامندی طریقہ ترجیح دیں۔"
 ],
 [
  "Open Daraz → External listing lookup. Enter the fields shown for your account, including application key, secret and seller access token where requested. Save encrypted credentials.",
  "Daraz → External listing lookup کھولیں۔ اکاؤنٹ کے دکھائے گئے خانے بھریں، جہاں مانگے جائیں application key، secret اور seller access token سمیت۔ خفیہ کردہ اسناد محفوظ کریں۔"
 ],
 [
  "Enter an existing External product ID and select Read external listing. Review SKU and stock result. If access fails, review authorized seller and credential validity.",
  "موجودہ External product ID درج کرکے Read external listing منتخب کریں۔ SKU اور اسٹاک کا نتیجہ دیکھیں۔ رسائی ناکام ہو تو مجاز سیلر اور اسناد کی درستگی جانچیں۔"
 ],
 [
  "In Channel inventory reconciliation, enter External listing ID / seller SKU and select Inspect external stock.",
  "Channel inventory reconciliation میں External listing ID / seller SKU درج کرکے Inspect external stock منتخب کریں۔"
 ],
 [
  "Select the exact External SKU & warehouse, Buildzy product and variant where applicable. Review stock before saving mapping.",
  "درست External SKU & warehouse، Buildzy پروڈکٹ اور جہاں متعلقہ ہو ویریئنٹ منتخب کریں۔ میپنگ محفوظ کرنے سے پہلے اسٹاک دیکھیں۔"
 ],
 [
  "Review the channel's available listing creation, price update, stock, shipment and order controls. Configure only supported actions and confirm writes after validating product mappings and external account.",
  "چینل کے دستیاب لسٹنگ بنانے، قیمت اپ ڈیٹ، اسٹاک، شپمنٹ اور آرڈر کنٹرولز دیکھیں۔ صرف معاون کارروائیاں ترتیب دیں اور پروڈکٹ میپنگ و بیرونی اکاؤنٹ کی تصدیق کے بعد تبدیلی کی منظوری دیں۔"
 ],
 [
  "Confirm the intended Facebook business presence is associated with the authorized Meta business portfolio and catalog. Review its eligibility and catalog visibility in the provider dashboard.",
  "تصدیق کریں کہ مطلوبہ Facebook کاروباری موجودگی مجاز Meta کاروباری پورٹ فولیو اور کیٹلاگ سے منسلک ہے۔ فراہم کنندہ کے ڈیش بورڈ میں اہلیت اور کیٹلاگ کی نمائش دیکھیں۔"
 ],
 [
  "Select facebook as the campaign source where available, enter a campaign name and choose the intended landing product or store home. Test the generated link and review Buildzy order attribution when applicable.",
  "جہاں دستیاب ہو facebook کو مہم کے ذریعہ کے طور پر منتخب کریں، مہم کا نام درج کریں اور مطلوبہ لینڈنگ پروڈکٹ یا اسٹور ہوم چنیں۔ تیار لنک آزمائیں اور جہاں متعلقہ ہو Buildzy آرڈر انتساب دیکھیں۔"
 ],
 [
  "Record only the verified Facebook outcome. A shared Meta token or another channel's successful test does not prove this channel is operational.",
  "صرف تصدیق شدہ Facebook نتیجہ درج کریں۔ مشترکہ Meta ٹوکن یا دوسرے چینل کا کامیاب ٹیسٹ اس چینل کے فعال ہونے کا ثبوت نہیں۔"
 ],
 [
  "Confirm the intended Instagram business presence is associated with the authorized Meta business portfolio and catalog. Review its eligibility and catalog visibility in the provider dashboard.",
  "تصدیق کریں کہ مطلوبہ Instagram کاروباری موجودگی مجاز Meta کاروباری پورٹ فولیو اور کیٹلاگ سے منسلک ہے۔ فراہم کنندہ کے ڈیش بورڈ میں اہلیت اور کیٹلاگ کی نمائش دیکھیں۔"
 ],
 [
  "Select instagram as the campaign source where available, enter a campaign name and choose the intended landing product or store home. Test the generated link and review Buildzy order attribution when applicable.",
  "جہاں دستیاب ہو instagram کو مہم کے ذریعہ کے طور پر منتخب کریں، مہم کا نام درج کریں اور مطلوبہ لینڈنگ پروڈکٹ یا اسٹور ہوم چنیں۔ تیار لنک آزمائیں اور جہاں متعلقہ ہو Buildzy آرڈر انتساب دیکھیں۔"
 ],
 [
  "Record only the verified Instagram outcome. A shared Meta token or another channel's successful test does not prove this channel is operational.",
  "صرف تصدیق شدہ Instagram نتیجہ درج کریں۔ مشترکہ Meta ٹوکن یا دوسرے چینل کا کامیاب ٹیسٹ اس چینل کے فعال ہونے کا ثبوت نہیں۔"
 ]
]);
export const urduMarketplaceFieldText=en=>rows.get(en)||null;
