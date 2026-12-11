// Offline exact-source marketplace mandatory criteria and headings.
const langs=['ur','ar','hi','fr','es','zh'];
const rows=new Map([
 [
  "Review eligible catalog, feed export and skipped products; manual upload is not API connection.",
  [
   "اہل کیٹلاگ، فیڈ برآمد اور چھوڑ دی گئی مصنوعات دیکھیں؛ دستی اپ لوڈ API کنکشن نہیں۔",
   "راجع الكتالوج المؤهل وتصدير الخلاصة والمنتجات المستبعدة؛ الرفع اليدوي ليس اتصال API.",
   "पात्र कैटलॉग, फ़ीड निर्यात और छोड़े गए उत्पाद देखें; मैन्युअल अपलोड API कनेक्शन नहीं है।",
   "Examinez le catalogue admissible, l’export du flux et les produits ignorés ; un import manuel n’est pas une connexion API.",
   "Revisa el catálogo apto, la exportación del feed y los productos omitidos; la carga manual no es una conexión API.",
   "检查符合条件的目录、Feed 导出及跳过的商品；手动上传不等于 API 连接。"
  ]
 ],
 [
  "Review approved OAuth, account selection and disconnection without forcing authorization.",
  [
   "منظور شدہ OAuth، اکاؤنٹ انتخاب اور کنکشن ختم کرنے کا جائزہ لیں؛ اجازت دینے پر مجبور نہ کریں۔",
   "راجع OAuth المعتمد واختيار الحساب وفصل الاتصال دون فرض التفويض.",
   "स्वीकृत OAuth, खाता चयन और डिस्कनेक्शन देखें; प्राधिकरण के लिए बाध्य न करें।",
   "Examinez OAuth approuvé, la sélection du compte et la déconnexion sans imposer l’autorisation.",
   "Revisa OAuth aprobado, la selección de cuenta y la desconexión sin forzar la autorización.",
   "检查获准的 OAuth、账户选择及断开连接流程，不强制授权。"
  ]
 ],
 [
  "Review suppliers, replenishment, purchase orders and physical receipt; do not order goods solely for certification.",
  [
   "سپلائرز، اسٹاک کی تجدید، خریداری آرڈرز اور سامان کی حقیقی وصولی دیکھیں؛ صرف سرٹیفکیٹ کے لیے سامان نہ منگوائیں۔",
   "راجع الموردين وتجديد المخزون وأوامر الشراء والاستلام الفعلي؛ لا تطلب بضائع لمجرد الشهادة.",
   "आपूर्तिकर्ता, स्टॉक पुनःपूर्ति, खरीद आदेश और वास्तविक प्राप्ति देखें; केवल प्रमाणपत्र के लिए सामान न मँगाएँ।",
   "Examinez les fournisseurs, le réapprovisionnement, les bons de commande et la réception physique ; ne commandez pas de marchandises uniquement pour la certification.",
   "Revisa proveedores, reposición, órdenes de compra y recepción física; no pidas mercancía solo para certificarte.",
   "检查供应商、补货、采购订单及实际收货；不要仅为认证而采购商品。"
  ]
 ],
 [
  "Review approved supplier API, draft submission and recovery; no forced external writes.",
  [
   "منظور شدہ سپلائر API، ڈرافٹ جمع کرانے اور ریکوری کا جائزہ لیں؛ بیرونی تبدیلی پر مجبور نہ کریں۔",
   "راجع API المورد المعتمدة وإرسال المسودة والاسترداد؛ لا تفرض عمليات كتابة خارجية.",
   "स्वीकृत सप्लायर API, ड्राफ्ट सबमिशन और रिकवरी देखें; बाहरी राइट अनिवार्य नहीं हैं।",
   "Examinez l’API fournisseur approuvée, la soumission d’un brouillon et la récupération ; aucune écriture externe imposée.",
   "Revisa la API aprobada del proveedor, el envío del borrador y la recuperación; no se exigen escrituras externas.",
   "检查获准的供应商 API、草稿提交及恢复流程；不强制外部写入。"
  ]
 ],
 [
  "Review channel prerequisites, supported operations and errors; actual connection separate.",
  [
   "چینل کی ضروریات، معاون کارروائیاں اور خرابیوں کا جائزہ لیں؛ اصل کنکشن الگ ہے۔",
   "راجع متطلبات القناة والعمليات المدعومة والأخطاء؛ الاتصال الفعلي منفصل.",
   "चैनल पूर्वापेक्षाएँ, समर्थित संचालन और त्रुटियाँ देखें; वास्तविक कनेक्शन अलग है।",
   "Examinez les prérequis du canal, les opérations prises en charge et les erreurs ; la connexion réelle est distincte.",
   "Revisa requisitos del canal, operaciones compatibles y errores; la conexión real es independiente.",
   "检查渠道前置要求、受支持的操作和错误；实际连接单独验证。"
  ]
 ],
 [
  "Review Merchant Center business account and website verification.",
  [
   "Merchant Center کاروباری اکاؤنٹ اور ویب سائٹ کی تصدیق دیکھیں۔",
   "راجع حساب الأعمال في Merchant Center والتحقق من الموقع.",
   "Merchant Center व्यवसाय खाते और वेबसाइट सत्यापन की समीक्षा करें।",
   "Examinez le compte professionnel Merchant Center et la vérification du site.",
   "Revisa la cuenta comercial de Merchant Center y la verificación del sitio web.",
   "检查 Merchant Center 商家账户及网站验证。"
  ]
 ],
 [
  "Review approved Cloud/service-account credentials and access.",
  [
   "منظور شدہ Cloud/service-account اسناد اور رسائی کا جائزہ لیں۔",
   "راجع بيانات اعتماد Cloud وحساب الخدمة المعتمدة والوصول.",
   "स्वीकृत Cloud/सेवा-खाता क्रेडेंशियल और पहुँच देखें।",
   "Examinez les identifiants Cloud et de compte de service approuvés ainsi que les accès.",
   "Revisa las credenciales aprobadas de Cloud/cuenta de servicio y el acceso.",
   "检查获准的 Cloud/服务账户凭据及访问权限。"
  ]
 ],
 [
  "Review Buildzy direct API settings and test result.",
  [
   "Buildzy کی براہ راست API ترتیب اور ٹیسٹ نتیجہ دیکھیں۔",
   "راجع إعدادات API المباشرة في Buildzy ونتيجة الاختبار.",
   "Buildzy की प्रत्यक्ष API सेटिंग और परीक्षण परिणाम देखें।",
   "Examinez les paramètres de l’API directe Buildzy et le résultat du test.",
   "Revisa la configuración de API directa de Buildzy y el resultado de la prueba.",
   "检查 Buildzy 直接 API 设置及测试结果。"
  ]
 ],
 [
  "Review shared Meta portfolio, catalog, authorization and product submission scope.",
  [
   "مشترکہ Meta پورٹ فولیو، کیٹلاگ، اجازت اور پروڈکٹ جمع کرانے کی حدود دیکھیں۔",
   "راجع محفظة Meta المشتركة والكتالوج والتفويض ونطاق إرسال المنتجات.",
   "साझा Meta पोर्टफोलियो, कैटलॉग, प्राधिकरण और उत्पाद सबमिशन का दायरा देखें।",
   "Examinez le portefeuille Meta partagé, le catalogue, l’autorisation et le périmètre de soumission des produits.",
   "Revisa la cartera Meta compartida, el catálogo, la autorización y el alcance de envío de productos.",
   "检查共享 Meta 业务资产组合、目录、授权及商品提交范围。"
  ]
 ],
 [
  "Review website checkout attribution and campaign links.",
  [
   "ویب سائٹ چیک آؤٹ کے انتساب اور مہم کے لنکس دیکھیں۔",
   "راجع إسناد الطلبات عبر الموقع وروابط الحملات.",
   "वेबसाइट चेकआउट एट्रिब्यूशन और अभियान लिंक देखें।",
   "Examinez l’attribution du paiement sur le site et les liens de campagne.",
   "Revisa la atribución del checkout web y los enlaces de campaña.",
   "检查网站结账归因及营销活动链接。"
  ]
 ],
 [
  "Review Facebook association, source links and separate evidence.",
  [
   "Facebook کی وابستگی، سورس لنکس اور الگ ثبوت کا جائزہ لیں۔",
   "راجع ارتباط Facebook وروابط المصدر والأدلة المنفصلة.",
   "Facebook संबद्धता, स्रोत लिंक और अलग प्रमाण देखें।",
   "Examinez l’association Facebook, les liens sources et les preuves distinctes.",
   "Revisa la vinculación de Facebook, los enlaces de origen y la evidencia independiente.",
   "检查 Facebook 关联、来源链接及独立证据。"
  ]
 ],
 [
  "Review Instagram association, source links and separate evidence.",
  [
   "Instagram کی وابستگی، سورس لنکس اور الگ ثبوت کا جائزہ لیں۔",
   "راجع ارتباط Instagram وروابط المصدر والأدلة المنفصلة.",
   "Instagram संबद्धता, स्रोत लिंक और अलग प्रमाण देखें।",
   "Examinez l’association Instagram, les liens sources et les preuves distinctes.",
   "Revisa la vinculación de Instagram, los enlaces de origen y la evidencia independiente.",
   "检查 Instagram 关联、来源链接及独立证据。"
  ]
 ],
 [
  "Review seller credentials and permitted account operations.",
  [
   "فروخت کنندہ کی اسناد اور مجاز اکاؤنٹ کارروائیاں دیکھیں۔",
   "راجع بيانات اعتماد البائع وعمليات الحساب المسموح بها.",
   "विक्रेता क्रेडेंशियल और अनुमत खाता संचालन देखें।",
   "Examinez les identifiants du vendeur et les opérations autorisées sur son compte.",
   "Revisa las credenciales del vendedor y las operaciones permitidas en la cuenta.",
   "检查卖家凭据及允许的账户操作。"
  ]
 ],
 [
  "Review SKU mapping and inventory reconciliation without unauthorized writes.",
  [
   "غیر مجاز تبدیلیوں کے بغیر SKU میپنگ اور اسٹاک کا حساب ملانے کا جائزہ لیں۔",
   "راجع تعيين SKU وتسوية المخزون دون عمليات كتابة غير مصرح بها.",
   "अनधिकृत राइट के बिना SKU मैपिंग और स्टॉक मिलान देखें।",
   "Examinez les correspondances SKU et le rapprochement des stocks sans écriture non autorisée.",
   "Revisa la asignación de SKU y la conciliación de inventario sin escrituras no autorizadas.",
   "检查 SKU 映射及库存对账，不执行未经授权的写入。"
  ]
 ],
 [
  "Review seller authorization and permitted account operations.",
  [
   "فروخت کنندہ کی اجازت اور مجاز اکاؤنٹ کارروائیاں دیکھیں۔",
   "راجع تفويض البائع وعمليات الحساب المسموح بها.",
   "विक्रेता प्राधिकरण और अनुमत खाता संचालन देखें।",
   "Examinez l’autorisation du vendeur et les opérations permises sur son compte.",
   "Revisa la autorización del vendedor y las operaciones permitidas en la cuenta.",
   "检查卖家授权及允许的账户操作。"
  ]
 ],
 [
  "Review eBay seller app, environment, finance signing when applicable and submission scope.",
  [
   "eBay فروخت کنندہ ایپ، ماحول، متعلقہ مالی دستخط اور جمع کرانے کی حدود دیکھیں۔",
   "راجع تطبيق بائع eBay والبيئة والتوقيع المالي عند انطباقه ونطاق الإرسال.",
   "eBay विक्रेता ऐप, वातावरण, लागू वित्तीय हस्ताक्षर और सबमिशन का दायरा देखें।",
   "Examinez l’application vendeur eBay, l’environnement, la signature financière si applicable et le périmètre de soumission.",
   "Revisa la aplicación de vendedor eBay, el entorno, la firma financiera cuando proceda y el alcance de envío.",
   "检查 eBay 卖家应用、环境、适用的财务签名及提交范围。"
  ]
 ],
 [
  "Review seller authorization, approved credentials and listing lookup.",
  [
   "فروخت کنندہ کی اجازت، منظور شدہ اسناد اور لسٹنگ تلاش دیکھیں۔",
   "راجع تفويض البائع وبيانات الاعتماد المعتمدة والبحث عن القائمة.",
   "विक्रेता प्राधिकरण, स्वीकृत क्रेडेंशियल और लिस्टिंग लुकअप देखें।",
   "Examinez l’autorisation du vendeur, les identifiants approuvés et la recherche d’annonces.",
   "Revisa la autorización del vendedor, las credenciales aprobadas y la consulta de anuncios.",
   "检查卖家授权、获准凭据及商品刊登查询。"
  ]
 ],
 [
  "Marketplace OAuth authorization",
  [
   "مارکیٹ پلیس OAuth اجازت",
   "تفويض OAuth للسوق",
   "मार्केटप्लेस OAuth प्राधिकरण",
   "Autorisation OAuth de la marketplace",
   "Autorización OAuth del marketplace",
   "市场平台 OAuth 授权"
  ]
 ],
 [
  "Product feed and channel selection",
  [
   "پروڈکٹ فیڈ اور چینل کا انتخاب",
   "خلاصة المنتجات واختيار القناة",
   "उत्पाद फ़ीड और चैनल चयन",
   "Flux produits et choix du canal",
   "Feed de productos y selección de canal",
   "商品 Feed 与渠道选择"
  ]
 ],
 [
  "Suppliers and automatic replenishment",
  [
   "سپلائرز اور خودکار اسٹاک تجدید",
   "الموردون وتجديد المخزون التلقائي",
   "आपूर्तिकर्ता और स्वचालित पुनःपूर्ति",
   "Fournisseurs et réapprovisionnement automatique",
   "Proveedores y reposición automática",
   "供应商与自动补货"
  ]
 ],
 [
  "Direct supplier API integration",
  [
   "سپلائر API کا براہ راست انضمام",
   "تكامل API المورد المباشر",
   "प्रत्यक्ष सप्लायर API एकीकरण",
   "Intégration API directe du fournisseur",
   "Integración directa de API del proveedor",
   "供应商 API 直连"
  ]
 ],
 [
  "Channel operations",
  [
   "چینل کارروائیاں",
   "عمليات القناة",
   "चैनल संचालन",
   "Opérations du canal",
   "Operaciones del canal",
   "渠道操作"
  ]
 ],
 [
  "Create and verify Merchant Center account",
  [
   "Merchant Center اکاؤنٹ بنائیں اور تصدیق کریں",
   "إنشاء حساب Merchant Center والتحقق منه",
   "Merchant Center खाता बनाएँ और सत्यापित करें",
   "Créer et vérifier le compte Merchant Center",
   "Crear y verificar la cuenta de Merchant Center",
   "创建并验证 Merchant Center 账户"
  ]
 ],
 [
  "Google Cloud and service account credentials",
  [
   "Google Cloud اور سروس اکاؤنٹ کی اسناد",
   "بيانات اعتماد Google Cloud وحساب الخدمة",
   "Google Cloud और सेवा खाते के क्रेडेंशियल",
   "Identifiants Google Cloud et compte de service",
   "Credenciales de Google Cloud y cuenta de servicio",
   "Google Cloud 和服务账户凭据"
  ]
 ],
 [
  "Buildzy Google Merchant Center direct API",
  [
   "Buildzy Google Merchant Center براہ راست API",
   "API المباشرة لـ Google Merchant Center في Buildzy",
   "Buildzy Google Merchant Center प्रत्यक्ष API",
   "API directe Google Merchant Center de Buildzy",
   "API directa de Google Merchant Center en Buildzy",
   "Buildzy Google Merchant Center 直接 API"
  ]
 ],
 [
  "Meta catalog and credentials",
  [
   "Meta کیٹلاگ اور اسناد",
   "كتالوج Meta وبيانات الاعتماد",
   "Meta कैटलॉग और क्रेडेंशियल",
   "Catalogue Meta et identifiants",
   "Catálogo Meta y credenciales",
   "Meta 目录及凭据"
  ]
 ],
 [
  "Meta website checkout",
  [
   "Meta ویب سائٹ چیک آؤٹ",
   "الدفع عبر الموقع في Meta",
   "Meta वेबसाइट चेकआउट",
   "Paiement sur site Meta",
   "Checkout web de Meta",
   "Meta 网站结账"
  ]
 ],
 [
  "Amazon seller credentials",
  [
   "Amazon فروخت کنندہ اسناد",
   "بيانات اعتماد بائع Amazon",
   "Amazon विक्रेता क्रेडेंशियल",
   "Identifiants vendeur Amazon",
   "Credenciales de vendedor Amazon",
   "Amazon 卖家凭据"
  ]
 ],
 [
  "TikTok Shop authorization",
  [
   "TikTok Shop کی اجازت",
   "تفويض TikTok Shop",
   "TikTok Shop प्राधिकरण",
   "Autorisation TikTok Shop",
   "Autorización de TikTok Shop",
   "TikTok Shop 授权"
  ]
 ],
 [
  "eBay seller app and credentials",
  [
   "eBay فروخت کنندہ ایپ اور اسناد",
   "تطبيق بائع eBay وبيانات الاعتماد",
   "eBay विक्रेता ऐप और क्रेडेंशियल",
   "Application vendeur eBay et identifiants",
   "Aplicación de vendedor eBay y credenciales",
   "eBay 卖家应用及凭据"
  ]
 ],
 [
  "Daraz seller authorization",
  [
   "Daraz فروخت کنندہ اجازت",
   "تفويض بائع Daraz",
   "Daraz विक्रेता प्राधिकरण",
   "Autorisation vendeur Daraz",
   "Autorización de vendedor Daraz",
   "Daraz 卖家授权"
  ]
 ],
 [
  "Inventory reconciliation and supported operations",
  [
   "اسٹاک کا حساب ملانا اور معاون کارروائیاں",
   "تسوية المخزون والعمليات المدعومة",
   "इन्वेंट्री मिलान और समर्थित संचालन",
   "Rapprochement des stocks et opérations prises en charge",
   "Conciliación de inventario y operaciones compatibles",
   "库存对账及受支持的操作"
  ]
 ],
 [
  "Facebook channel-specific verification",
  [
   "Facebook چینل کی الگ تصدیق",
   "التحقق الخاص بقناة Facebook",
   "Facebook चैनल-विशिष्ट सत्यापन",
   "Vérification propre au canal Facebook",
   "Verificación específica del canal Facebook",
   "Facebook 渠道独立验证"
  ]
 ],
 [
  "Instagram channel-specific verification",
  [
   "Instagram چینل کی الگ تصدیق",
   "التحقق الخاص بقناة Instagram",
   "Instagram चैनल-विशिष्ट सत्यापन",
   "Vérification propre au canal Instagram",
   "Verificación específica del canal Instagram",
   "Instagram 渠道独立验证"
  ]
 ]
]);
export function marketplaceGuideLocale(en,lang){const i=langs.indexOf(lang);return i<0?null:rows.get(en)?.[i]||null;}
