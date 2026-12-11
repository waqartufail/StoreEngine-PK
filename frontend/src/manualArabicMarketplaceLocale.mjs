// Exact-source Arabic marketplace field translations.
const rows=new Map([
 [
  "In Admin → Commerce Channels → Marketplace & Product Feeds, expand Marketplace OAuth authorization. Choose the seller provider.",
  "في Admin → Commerce Channels → Marketplace & Product Feeds، وسّع Marketplace OAuth authorization. اختر مزود حساب البائع."
 ],
 [
  "If available, press Authorize and connect, sign in on the provider website and consent only to the required permissions. Stay in the same Admin tab until Buildzy completes the callback.",
  "إن كان متاحًا، اضغط Authorize and connect وسجّل الدخول إلى موقع المزود ووافق على الصلاحيات الضرورية فقط. ابقَ في تبويب Admin نفسه حتى يكمل Buildzy معالجة رد الاتصال."
 ],
 [
  "If authorization is disabled or unavailable, ask Executive to configure the approved platform app and enable the provider for your registered market. Do not create substitute credentials in unrelated fields.",
  "إذا كان التفويض معطّلًا أو غير متاح، اطلب من Executive إعداد تطبيق المنصة المعتمد وتفعيل المزود لسوقك المسجل. لا تنشئ بيانات اعتماد بديلة في حقول غير ذات صلة."
 ],
 [
  "For Amazon select the applicable region where shown. If discovered shops appear, select the intended account and press Connect selected account.",
  "بالنسبة إلى Amazon، اختر المنطقة المناسبة حيث تظهر. إذا ظهرت المتاجر المكتشفة، اختر الحساب المقصود واضغط Connect selected account."
 ],
 [
  "Refresh to check authorization status and expiry. Disconnect removes local access; follow provider removal instructions and confirm only after personally removing authorization.",
  "استخدم Refresh للتحقق من حالة التفويض وانتهائه. يزيل Disconnect الوصول المحلي؛ اتبع تعليمات الإزالة لدى المزود وأكّد فقط بعد إزالة التفويض بنفسك."
 ],
 [
  "Open Admin → Commerce Channels → Marketplace & Product Feeds. Select a channel available for your business country; request an unsupported channel using Add Channel.",
  "افتح Admin → Commerce Channels → Marketplace & Product Feeds. اختر قناة متاحة في بلد نشاطك التجاري؛ اطلب قناة غير مدعومة باستخدام Add Channel."
 ],
 [
  "Publish physical products with accurate title, price, stock, image, public HTTPS product link and relevant identifiers. Review shipping and policy requirements.",
  "انشر منتجات مادية بعنوان وسعر ومخزون وصورة ورابط HTTPS عام للمنتج ومعرّفات ذات صلة ودقيقة. راجع متطلبات الشحن والسياسات."
 ],
 [
  "Press Download product feed. Review exported and skipped counts. Open the TSV in a spreadsheet, correct skipped products in Buildzy and download again.",
  "اضغط Download product feed. راجع أعداد العناصر المصدّرة والمتجاوزة. افتح ملف TSV في جدول بيانات وصحح المنتجات المتجاوزة في Buildzy ثم نزّل الملف مجددًا."
 ],
 [
  "Sign in to Merchant Center, open product data sources, add a file-based source, upload the TSV and review product processing. Manual feed upload does not connect an API.",
  "سجّل الدخول إلى Merchant Center وافتح مصادر بيانات المنتجات وأضف مصدرًا قائمًا على ملف وارفع TSV وراجع معالجة المنتجات. لا يؤدي رفع الخلاصة يدويًا إلى ربط API."
 ],
 [
  "Expand Suppliers and automatic replenishment. Choose New supplier, enter name, email and phone, check Active supplier and press Save supplier.",
  "وسّع Suppliers and automatic replenishment. اختر New supplier وأدخل الاسم والبريد الإلكتروني والهاتف وحدد Active supplier واضغط Save supplier."
 ],
 [
  "Select Product / variant and active Supplier. Enter Supplier SKU, Reorder threshold, Reorder quantity, Unit cost, Currency and Receive warehouse. Enable automatic draft orders only if desired; press Save rule.",
  "اختر Product / variant وموردًا نشطًا Supplier. أدخل Supplier SKU وReorder threshold وReorder quantity وUnit cost وCurrency وReceive warehouse. فعّل إنشاء مسودات الطلبات تلقائيًا عند الرغبة فقط؛ اضغط Save rule."
 ],
 [
  "Use Create order or automatic draft creation. Download PO, send it to the supplier yourself, then Mark ordered. Cancel only when appropriate.",
  "استخدم Create order أو إنشاء المسودة تلقائيًا. نزّل أمر الشراء وأرسله بنفسك إلى المورد، ثم اختر Mark ordered. ألغِ الطلب عند الاقتضاء فقط."
 ],
 [
  "When goods physically arrive, enter Receipt reference and Received quantity, then confirm Receive stock. Review remaining quantity and warehouse stock.",
  "عند وصول البضائع فعليًا، أدخل Receipt reference وReceived quantity ثم أكّد Receive stock. راجع الكمية المتبقية ومخزون المستودع."
 ],
 [
  "Ask supplier for its Buildzy Supplier API v1 compatible endpoint and bearer token. Executive must approve the HTTPS origin. There is no universal supplier API key website.",
  "اطلب من المورد نقطة وصول متوافقة مع Buildzy Supplier API v1 ورمز bearer token. يجب أن يعتمد Executive أصل HTTPS. لا يوجد موقع موحد لمفاتيح API لجميع الموردين."
 ],
 [
  "Select Supplier, paste Approved API base URL and Bearer token, then press Save API connection. Never paste secrets into guide notes or screenshots.",
  "اختر Supplier وألصق Approved API base URL وBearer token، ثم اضغط Save API connection. لا تلصق الأسرار في ملاحظات الدليل أو لقطات الشاشة."
 ],
 [
  "For an eligible draft PO choose Submit via API, confirm and monitor its status. Cancel queue only before sending. For API review, verify supplier-side result and enter reference before Confirm accepted or Confirm not ordered.",
  "لمسودة أمر شراء مؤهلة، اختر Submit via API وأكّد وراقب حالتها. ألغِ قائمة الانتظار قبل الإرسال فقط. عند مراجعة API تحقق من نتيجة المورد وأدخل المرجع قبل Confirm accepted أو Confirm not ordered."
 ],
 [
  "Refresh configuration; disconnect removes local API credentials. Receipt confirmation remains a separate physical stock action.",
  "حدّث الإعدادات؛ يزيل قطع الاتصال بيانات اعتماد API المحلية. يظل تأكيد الاستلام إجراءً منفصلًا يتعلق بالمخزون الفعلي."
 ],
 [
  "Open the specific channel from the left menu. Complete its own authorization and lookup guide before enabling any available automation.",
  "افتح القناة المحددة من القائمة اليسرى. أكمل دليل التفويض والاستعلام الخاص بها قبل تفعيل أي أتمتة متاحة."
 ],
 [
  "Review available order, inventory, price, shipment and financial operation panels for the connected channel; verify mappings before enabling writes.",
  "راجع لوحات عمليات الطلبات والمخزون والأسعار والشحن والعمليات المالية المتاحة للقناة المتصلة؛ تحقق من التعيينات قبل تفعيل عمليات الكتابة."
 ],
 [
  "If an operation reports unavailable, reconnect required or review, inspect provider permissions, environment and recorded error; never retry an uncertain write blindly.",
  "إذا أبلغت عملية عن unavailable أو reconnect required أو review، افحص صلاحيات المزود والبيئة والخطأ المسجل؛ لا تكرر عملية كتابة غير مؤكدة دون تحقق."
 ],
 [
  "Open Merchant Center, sign in with your business Google account, create/select the merchant account and complete business information.",
  "افتح Merchant Center وسجّل الدخول بحساب Google الخاص بنشاطك التجاري وأنشئ حساب التاجر أو اختره وأكمل معلومات النشاط."
 ],
 [
  "In Merchant Center business information, add and verify your public Buildzy storefront URL using an offered verification method; claim the website where required.",
  "في معلومات النشاط في Merchant Center، أضف عنوان URL العام لواجهة متجر Buildzy وتحقق منه بإحدى الطرق المتاحة؛ طالب بملكية الموقع عند الحاجة."
 ],
 [
  "Open product data sources and create a dedicated primary API source using the supported API setup. Record the source ID, not the merchant account ID.",
  "افتح مصادر بيانات المنتجات وأنشئ مصدر API أساسيًا مخصصًا باستخدام إعداد API المدعوم. سجّل معرّف المصدر، لا معرّف حساب التاجر."
 ],
 [
  "Open Google Cloud Console, select or create a project. In APIs & Services → Library, find Merchant API and enable it.",
  "افتح Google Cloud Console واختر مشروعًا أو أنشئه. في APIs & Services → Library، ابحث عن Merchant API وفعّلها."
 ],
 [
  "Open IAM & Admin → Service Accounts, create an account for this integration. Grant its email the required Merchant Center access via Access and services; follow Google's registration requirements.",
  "افتح IAM & Admin → Service Accounts وأنشئ حسابًا لهذا التكامل. امنح بريده الإلكتروني صلاحية Merchant Center اللازمة عبر Access and services واتبع متطلبات التسجيل لدى Google."
 ],
 [
  "Open that service account → Keys → Add key → Create new key → JSON, if your organization permits keys. Download and protect the file. Never send it in chat.",
  "افتح حساب الخدمة هذا ثم Keys → Add key → Create new key → JSON إن كانت مؤسستك تسمح بالمفاتيح. نزّل الملف واحمه. لا ترسله في المحادثات مطلقًا."
 ],
 [
  "Follow Google Merchant API developer registration for the project and account. This is a separate required one-time step; if it requires an API call, use the official quickstart or request qualified assistance.",
  "اتبع إجراءات تسجيل مطور Google Merchant API للمشروع والحساب. هذه خطوة إلزامية منفصلة تُنفذ مرة واحدة؛ إذا تطلبت استدعاء API فاستخدم دليل البدء الرسمي أو اطلب مساعدة مختصة."
 ],
 [
  "In Admin → Commerce Channels → Google Merchant Center, enter the numeric Merchant account ID from Merchant Center.",
  "في Admin → Commerce Channels → Google Merchant Center، أدخل Merchant account ID الرقمي من Merchant Center."
 ],
 [
  "Enter the dedicated source ID created for API product inputs.",
  "أدخل معرّف المصدر المخصص الذي أنشأته لإدخالات المنتجات عبر API."
 ],
 [
  "Enter the values matching your source and market; use a supported language/label.",
  "أدخل القيم المطابقة لمصدرك وسوقك؛ استخدم لغة وتسمية مدعومتين."
 ],
 [
  "Open the downloaded JSON file locally, copy its entire contents into Service account JSON and press Save connection. Credentials saved does not mean live verification.",
  "افتح ملف JSON المنزّل محليًا وانسخ محتواه بالكامل إلى Service account JSON واضغط Save connection. حفظ بيانات الاعتماد لا يعني التحقق من الاتصال الفعلي."
 ],
 [
  "Select up to 3 eligible products and press Sync selected products; confirm live submission. Review each response and Merchant Center processing/policies.",
  "اختر حتى ثلاثة منتجات مؤهلة واضغط Sync selected products وأكّد الإرسال الفعلي. راجع كل استجابة ومعالجة Merchant Center وسياساته."
 ],
 [
  "Disconnect if required; existing published products are not deleted. For permission errors review account access, registration, source ID and key validity.",
  "استخدم Disconnect عند الحاجة؛ لا تُحذف المنتجات المنشورة سابقًا. عند أخطاء الصلاحيات راجع وصول الحساب والتسجيل ومعرّف المصدر وصلاحية المفتاح."
 ],
 [
  "Open Meta Commerce Manager, select your business portfolio, create/select a product catalog and obtain its catalog ID from catalog settings.",
  "افتح Meta Commerce Manager واختر محفظة أعمالك وأنشئ كتالوج منتجات أو اختره واحصل على catalog ID من إعداداته."
 ],
 [
  "Prefer Buildzy Marketplace OAuth when available. For manual setup use an approved Meta app/business login and a token granted catalog_management access to that catalog. Follow official authorization requirements.",
  "فضّل Buildzy Marketplace OAuth عند توافره. للإعداد اليدوي استخدم تطبيق Meta أو تسجيل دخول للأعمال معتمدًا ورمزًا مُنح صلاحية catalog_management لذلك الكتالوج. اتبع متطلبات التفويض الرسمية."
 ],
 [
  "Open Commerce Channels → Facebook & Instagram → Marketplace connections. Enter Meta catalog ID and Catalog management access token, then Save channel credentials.",
  "افتح Commerce Channels → Facebook & Instagram → Marketplace connections. أدخل Meta catalog ID وCatalog management access token، ثم اضغط Save channel credentials."
 ],
 [
  "Select eligible product, enter actual brand, choose condition and confirm Submit product. Review catalog response and Meta policies.",
  "اختر منتجًا مؤهلًا وأدخل العلامة التجارية الفعلية واختر الحالة وأكّد Submit product. راجع استجابة الكتالوج وسياسات Meta."
 ],
 [
  "Enable Meta order attribution and optional website checkout notice; Save checkout settings.",
  "فعّل إسناد الطلبات إلى Meta وإشعار إتمام الشراء عبر الموقع الاختياري؛ اضغط Save checkout settings."
 ],
 [
  "Choose Source, Campaign and Landing product or store home. Generate and use the displayed HTTPS link in your authorized Meta campaign; orders are placed on Buildzy.",
  "اختر Source وCampaign وLanding product أو الصفحة الرئيسية للمتجر. أنشئ رابط HTTPS المعروض واستخدمه في حملة Meta المصرح بها؛ تُقدّم الطلبات على Buildzy."
 ],
 [
  "Sign in to the Amazon Solution Provider Portal. Register as an SP-API developer and create an approved private seller app if you are connecting your own account. Public apps require the applicable approval.",
  "سجّل الدخول إلى Amazon Solution Provider Portal. سجّل كمطور SP-API وأنشئ تطبيق بائع خاصًا معتمدًا إذا كنت تربط حسابك الخاص. تتطلب التطبيقات العامة الموافقة المنطبقة."
 ],
 [
  "In the registered app's credentials view, obtain Login with Amazon client ID and secret. Self-authorize the private app to obtain the seller refresh token, or use Buildzy's approved OAuth connection.",
  "في صفحة بيانات اعتماد التطبيق المسجل، احصل على Login with Amazon client ID وsecret. فوّض التطبيق الخاص بنفسك للحصول على seller refresh token أو استخدم اتصال OAuth المعتمد في Buildzy."
 ],
 [
  "Obtain your seller ID and marketplace ID for the authorized selling region. Do not assume the registered Buildzy country equals the Amazon marketplace.",
  "احصل على seller ID وmarketplace ID لمنطقة البيع المصرح بها. لا تفترض أن بلد Buildzy المسجل يطابق سوق Amazon."
 ],
 [
  "Open Commerce Channels → Amazon → External listing lookup. Enter Amazon region, Amazon seller ID, Marketplace ID, LWA client ID, LWA client secret and LWA refresh token. Save encrypted credentials.",
  "افتح Commerce Channels → Amazon → External listing lookup. أدخل Amazon region وAmazon seller ID وMarketplace ID وLWA client ID وLWA client secret وLWA refresh token. احفظ بيانات الاعتماد المشفرة."
 ],
 [
  "Enter existing Seller SKU and press Read external listing. Review external SKU, location and available quantity. A read does not change stock.",
  "أدخل Seller SKU موجودًا واضغط Read external listing. راجع SKU الخارجي والموقع والكمية المتاحة. القراءة لا تغيّر المخزون."
 ],
 [
  "Open TikTok Shop Partner Center, register/select an eligible app under App & Service and complete the applicable approval for your shop and market.",
  "افتح TikTok Shop Partner Center وسجّل تطبيقًا مؤهلًا أو اختره ضمن App & Service وأكمل الموافقات المنطبقة على متجرك وسوقك."
 ],
 [
  "Obtain the app key and app secret from the approved app configuration. Authorize the seller via the approved flow and obtain its seller access token; use official Get Authorized Shops to retrieve shop cipher.",
  "احصل على app key وapp secret من إعدادات التطبيق المعتمد. فوّض البائع عبر المسار المعتمد واحصل على seller access token؛ استخدم Get Authorized Shops الرسمي لاسترداد shop cipher."
 ],
 [
  "Open TikTok Shop → External listing lookup. Enter Application key, Application secret, Authorized shop cipher and Seller access token where requested. Save encrypted credentials.",
  "افتح TikTok Shop → External listing lookup. أدخل Application key وApplication secret وAuthorized shop cipher وSeller access token حيث تُطلب. احفظ بيانات الاعتماد المشفرة."
 ],
 [
  "Enter an existing External product ID and press Read external listing. If access is unavailable check authorization, permissions and shop cipher.",
  "أدخل External product ID موجودًا واضغط Read external listing. إذا تعذر الوصول فتحقق من التفويض والصلاحيات وshop cipher."
 ],
 [
  "Register or sign in to eBay Developers Program and open application keys. Create/select the keyset for Sandbox or Production as appropriate.",
  "سجّل أو سجّل الدخول إلى eBay Developers Program وافتح application keys. أنشئ مجموعة مفاتيح Sandbox أو Production أو اخترها حسب الحاجة."
 ],
 [
  "Use the user token authorization flow with required seller scopes. An application token alone is not a seller token. For automatic renewal obtain client ID, client secret and seller OAuth refresh token using the approved authorization-code flow.",
  "استخدم مسار تفويض رمز المستخدم مع نطاقات صلاحيات البائع المطلوبة. رمز التطبيق وحده ليس رمز بائع. للتجديد التلقائي احصل على client ID وclient secret وseller OAuth refresh token عبر مسار authorization-code المعتمد."
 ],
 [
  "Open eBay → Marketplace connections. Select Credential environment and Authorization mode. Enter eBay user access token or Application client ID, Application client secret and Seller OAuth refresh token.",
  "افتح eBay → Marketplace connections. اختر Credential environment وAuthorization mode. أدخل eBay user access token أو Application client ID وApplication client secret وSeller OAuth refresh token."
 ],
 [
  "For applicable production EU/UK finance requests, follow eBay's official signing requirements and enter eBay public key JWE and RSA PKCS8 private signing key only in the matching fields.",
  "لطلبات العمليات المالية الفعلية المنطبقة في الاتحاد الأوروبي أو المملكة المتحدة، اتبع متطلبات التوقيع الرسمية لدى eBay وأدخل eBay public key JWE وRSA PKCS8 private signing key في الحقول المطابقة فقط."
 ],
 [
  "Save channel credentials. Select eligible product, actual brand and condition; for production allocate separate eBay stock, then confirm only intended Submit product operation.",
  "احفظ بيانات اعتماد القناة. اختر منتجًا مؤهلًا والعلامة التجارية الفعلية والحالة؛ في بيئة الإنتاج خصص مخزون eBay منفصلًا ثم أكّد عملية Submit product المقصودة فقط."
 ],
 [
  "Open the official Daraz Open Platform and register/select an approved developer application for your seller account. Follow the platform's account-specific authorization instructions.",
  "افتح Daraz Open Platform الرسمي وسجّل تطبيق مطور معتمدًا لحساب البائع أو اختره. اتبع تعليمات التفويض الخاصة بحسابك على المنصة."
 ],
 [
  "Obtain the application key and secret from the approved app; obtain the seller access token through the provider's authorization flow. If Buildzy OAuth is enabled, prefer the guided consent flow.",
  "احصل على application key وsecret من التطبيق المعتمد واحصل على seller access token عبر مسار التفويض لدى المزود. إذا كان Buildzy OAuth مفعّلًا ففضّل مسار الموافقة الموجّه."
 ],
 [
  "Open Daraz → External listing lookup. Enter the fields shown for your account, including application key, secret and seller access token where requested. Save encrypted credentials.",
  "افتح Daraz → External listing lookup. املأ الحقول المعروضة لحسابك، بما فيها application key وsecret وseller access token حيث تُطلب. احفظ بيانات الاعتماد المشفرة."
 ],
 [
  "Enter an existing External product ID and select Read external listing. Review SKU and stock result. If access fails, review authorized seller and credential validity.",
  "أدخل External product ID موجودًا واختر Read external listing. راجع SKU ونتيجة المخزون. إذا فشل الوصول فراجع البائع المفوّض وصلاحية بيانات الاعتماد."
 ],
 [
  "In Channel inventory reconciliation, enter External listing ID / seller SKU and select Inspect external stock.",
  "في Channel inventory reconciliation، أدخل External listing ID / seller SKU واختر Inspect external stock."
 ],
 [
  "Select the exact External SKU & warehouse, Buildzy product and variant where applicable. Review stock before saving mapping.",
  "اختر External SKU & warehouse المطابقين بدقة ومنتج Buildzy والمتغير عند الاقتضاء. راجع المخزون قبل حفظ التعيين."
 ],
 [
  "Review the channel's available listing creation, price update, stock, shipment and order controls. Configure only supported actions and confirm writes after validating product mappings and external account.",
  "راجع عناصر التحكم المتاحة لإنشاء قوائم القناة وتحديث الأسعار والمخزون والشحن والطلبات. اضبط الإجراءات المدعومة فقط وأكّد عمليات الكتابة بعد التحقق من تعيينات المنتجات والحساب الخارجي."
 ],
 [
  "Confirm the intended Facebook business presence is associated with the authorized Meta business portfolio and catalog. Review its eligibility and catalog visibility in the provider dashboard.",
  "تأكد من ارتباط الحضور التجاري المقصود على Facebook بمحفظة أعمال Meta والكتالوج المصرح بهما. راجع أهليته وظهور الكتالوج في لوحة المزود."
 ],
 [
  "Select facebook as the campaign source where available, enter a campaign name and choose the intended landing product or store home. Test the generated link and review Buildzy order attribution when applicable.",
  "اختر facebook كمصدر للحملة حيث يتوافر وأدخل اسم الحملة واختر المنتج المقصود للصفحة المقصودة أو الصفحة الرئيسية للمتجر. اختبر الرابط الناتج وراجع إسناد الطلبات في Buildzy عند الاقتضاء."
 ],
 [
  "Record only the verified Facebook outcome. A shared Meta token or another channel's successful test does not prove this channel is operational.",
  "سجّل نتيجة Facebook المتحقق منها فقط. رمز Meta المشترك أو نجاح اختبار قناة أخرى لا يثبت أن هذه القناة تعمل."
 ],
 [
  "Confirm the intended Instagram business presence is associated with the authorized Meta business portfolio and catalog. Review its eligibility and catalog visibility in the provider dashboard.",
  "تأكد من ارتباط الحضور التجاري المقصود على Instagram بمحفظة أعمال Meta والكتالوج المصرح بهما. راجع أهليته وظهور الكتالوج في لوحة المزود."
 ],
 [
  "Select instagram as the campaign source where available, enter a campaign name and choose the intended landing product or store home. Test the generated link and review Buildzy order attribution when applicable.",
  "اختر instagram كمصدر للحملة حيث يتوافر وأدخل اسم الحملة واختر المنتج المقصود للصفحة المقصودة أو الصفحة الرئيسية للمتجر. اختبر الرابط الناتج وراجع إسناد الطلبات في Buildzy عند الاقتضاء."
 ],
 [
  "Record only the verified Instagram outcome. A shared Meta token or another channel's successful test does not prove this channel is operational.",
  "سجّل نتيجة Instagram المتحقق منها فقط. رمز Meta المشترك أو نجاح اختبار قناة أخرى لا يثبت أن هذه القناة تعمل."
 ]
]);
export const arabicMarketplaceFieldText=en=>rows.get(en)||null;
