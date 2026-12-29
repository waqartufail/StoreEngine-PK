// Exact-source translations for the base guide instructions and mandatory criteria.
const langs=['ur','ar','hi','fr','es','zh'];
const rows=new Map([
 [
  "Review store status, orders, products and pending setup tasks.",
  [
   "اسٹور کی حالت، آرڈرز، مصنوعات اور باقی سیٹ اپ کا جائزہ لیں۔",
   "راجع حالة المتجر والطلبات والمنتجات ومهام الإعداد المعلقة.",
   "स्टोर की स्थिति, ऑर्डर, उत्पाद और लंबित सेटअप कार्य देखें।",
   "Examinez l’état de la boutique, les commandes, les produits et les tâches de configuration restantes.",
   "Revisa el estado de la tienda, los pedidos, los productos y las tareas de configuración pendientes.",
   "检查店铺状态、订单、商品及待完成的设置任务。"
  ]
 ],
 [
  "Identify store status, order/product totals and outstanding setup.",
  [
   "اسٹور کی حالت، آرڈرز اور مصنوعات کی مجموعی تعداد اور باقی سیٹ اپ کی شناخت کریں۔",
   "حدد حالة المتجر وإجماليات الطلبات والمنتجات والإعداد المتبقي.",
   "स्टोर की स्थिति, ऑर्डर/उत्पाद की कुल संख्या और शेष सेटअप पहचानें।",
   "Identifiez l’état de la boutique, les totaux de commandes et de produits et la configuration restante.",
   "Identifica el estado de la tienda, los totales de pedidos y productos y la configuración pendiente.",
   "识别店铺状态、订单及商品总数和待完成设置。"
  ]
 ],
 [
  "Filter by order number, product, date or status and open an order.",
  [
   "آرڈر نمبر، پروڈکٹ، تاریخ یا اسٹیٹس سے فلٹر کرکے آرڈر کھولیں۔",
   "صفّ حسب رقم الطلب أو المنتج أو التاريخ أو الحالة وافتح طلبًا.",
   "ऑर्डर नंबर, उत्पाद, तारीख या स्थिति से फ़िल्टर करके ऑर्डर खोलें।",
   "Filtrez par numéro de commande, produit, date ou statut, puis ouvrez une commande.",
   "Filtra por número de pedido, producto, fecha o estado y abre un pedido.",
   "按订单号、商品、日期或状态筛选并打开订单。"
  ]
 ],
 [
  "Review payment and shipping details before updating status. Save and verify the result.",
  [
   "اسٹیٹس بدلنے سے پہلے ادائیگی اور شپنگ کی تفصیلات دیکھیں۔ محفوظ کریں اور نتیجہ چیک کریں۔",
   "راجع تفاصيل الدفع والشحن قبل تحديث الحالة. احفظ وتحقق من النتيجة.",
   "स्थिति बदलने से पहले भुगतान और शिपिंग विवरण देखें। सहेजें और परिणाम जाँचें।",
   "Examinez les détails du paiement et de la livraison avant de modifier le statut. Enregistrez et vérifiez le résultat.",
   "Revisa los detalles de pago y envío antes de cambiar el estado. Guarda y verifica el resultado.",
   "更新状态前检查付款及配送详情。保存并验证结果。"
  ]
 ],
 [
  "Locate a test or authorized order using supported filters.",
  [
   "معاون فلٹرز سے آزمائشی یا مجاز آرڈر تلاش کریں۔",
   "اعثر على طلب اختباري أو مصرح به باستخدام المرشحات المدعومة.",
   "समर्थित फ़िल्टर से परीक्षण या अधिकृत ऑर्डर खोजें।",
   "Localisez une commande de test ou autorisée à l’aide des filtres disponibles.",
   "Localiza un pedido de prueba o autorizado mediante los filtros disponibles.",
   "使用受支持的筛选条件查找测试或获授权订单。"
  ]
 ],
 [
  "Review shipping and payment state before any authorized status change.",
  [
   "مجاز اسٹیٹس تبدیلی سے پہلے شپنگ اور ادائیگی کی حالت دیکھیں۔",
   "راجع حالة الشحن والدفع قبل أي تغيير مصرح به للحالة.",
   "अधिकृत स्थिति परिवर्तन से पहले शिपिंग और भुगतान स्थिति देखें।",
   "Examinez l’état de la livraison et du paiement avant tout changement de statut autorisé.",
   "Revisa el estado de envío y pago antes de cualquier cambio autorizado.",
   "在获授权的状态变更前检查配送和付款状态。"
  ]
 ],
 [
  "Choose a payment method available for your registered business country.",
  [
   "رجسٹرڈ کاروباری ملک میں دستیاب ادائیگی کا طریقہ منتخب کریں۔",
   "اختر وسيلة دفع متاحة في بلد تسجيل نشاطك التجاري.",
   "पंजीकृत व्यवसाय देश में उपलब्ध भुगतान विधि चुनें।",
   "Choisissez un moyen de paiement disponible dans le pays d’enregistrement de votre entreprise.",
   "Elige un método de pago disponible en el país de registro del negocio.",
   "选择企业注册国家可用的支付方式。"
  ]
 ],
 [
  "For an online gateway, register a merchant account with that provider and complete its verification.",
  [
   "آن لائن گیٹ وے کے لیے فراہم کنندہ کے پاس مرچنٹ اکاؤنٹ رجسٹر اور تصدیق مکمل کریں۔",
   "لبوابة دفع إلكترونية سجّل حساب تاجر لدى المزود وأكمل التحقق منه.",
   "ऑनलाइन गेटवे के लिए प्रदाता के पास व्यापारी खाता पंजीकृत करें और सत्यापन पूरा करें।",
   "Pour une passerelle en ligne, ouvrez un compte marchand chez le prestataire et terminez sa vérification.",
   "Para una pasarela en línea, registra una cuenta comercial con el proveedor y completa su verificación.",
   "对于在线支付网关，在服务商处注册商户账户并完成验证。"
  ]
 ],
 [
  "Use the provider's official dashboard to obtain the supported sandbox credentials. Enter them only in Buildzy payment configuration.",
  [
   "معاون سینڈ باکس اسناد فراہم کنندہ کے سرکاری ڈیش بورڈ سے حاصل کریں۔ انہیں صرف Buildzy کی ادائیگی ترتیب میں درج کریں۔",
   "احصل على بيانات اعتماد الاختبار المدعومة من لوحة المزود الرسمية. أدخلها فقط في إعدادات الدفع في Buildzy.",
   "समर्थित सैंडबॉक्स क्रेडेंशियल प्रदाता के आधिकारिक डैशबोर्ड से लें। इन्हें केवल Buildzy भुगतान सेटिंग में दर्ज करें।",
   "Obtenez les identifiants sandbox pris en charge depuis le tableau de bord officiel du prestataire. Saisissez-les uniquement dans la configuration des paiements Buildzy.",
   "Obtén las credenciales sandbox compatibles desde el panel oficial del proveedor. Introdúcelas únicamente en la configuración de pagos de Buildzy.",
   "从服务商官方控制台获取受支持的沙盒凭据。仅在 Buildzy 支付配置中输入。"
  ]
 ],
 [
  "If the provider supports webhooks, copy the callback URL shown by Buildzy into the provider dashboard.",
  [
   "فراہم کنندہ ویب ہکس کی معاونت کرتا ہو تو Buildzy کا دکھایا ہوا callback URL اس کے ڈیش بورڈ میں نقل کریں۔",
   "إذا كان المزود يدعم webhooks فانسخ عنوان callback URL الذي يعرضه Buildzy إلى لوحة المزود.",
   "यदि प्रदाता webhooks समर्थित करता है तो Buildzy का दिखाया callback URL प्रदाता डैशबोर्ड में कॉपी करें।",
   "Si le prestataire prend en charge les webhooks, copiez l’URL de callback affichée par Buildzy dans son tableau de bord.",
   "Si el proveedor admite webhooks, copia la URL de callback mostrada por Buildzy en su panel.",
   "若服务商支持 webhook，将 Buildzy 显示的回调 URL 复制到服务商控制台。"
  ]
 ],
 [
  "Run the supported sandbox connection test and place a test order. Verify payment and reconciliation before switching to live credentials.",
  [
   "معاون سینڈ باکس کنکشن ٹیسٹ چلائیں اور آزمائشی آرڈر دیں۔ لائیو اسناد پر جانے سے پہلے ادائیگی اور حساب کی تصدیق کریں۔",
   "شغّل اختبار اتصال sandbox المدعوم وأنشئ طلب اختبار. تحقق من الدفع والتسوية قبل الانتقال إلى بيانات الإنتاج.",
   "समर्थित सैंडबॉक्स कनेक्शन परीक्षण चलाएँ और परीक्षण ऑर्डर दें। लाइव क्रेडेंशियल पर जाने से पहले भुगतान और मिलान सत्यापित करें।",
   "Lancez le test de connexion sandbox pris en charge et passez une commande de test. Vérifiez le paiement et le rapprochement avant de passer aux identifiants réels.",
   "Ejecuta la prueba de conexión sandbox compatible y realiza un pedido de prueba. Verifica pago y conciliación antes de pasar a credenciales reales.",
   "运行受支持的沙盒连接测试并下测试订单。切换正式凭据前验证付款及对账。"
  ]
 ],
 [
  "Identify available payment method for business country.",
  [
   "کاروباری ملک کے دستیاب ادائیگی طریقے کی شناخت کریں۔",
   "حدد وسيلة الدفع المتاحة في بلد النشاط التجاري.",
   "व्यवसाय देश में उपलब्ध भुगतान विधि पहचानें।",
   "Identifiez le moyen de paiement disponible dans le pays de l’entreprise.",
   "Identifica el método de pago disponible en el país del negocio.",
   "识别企业所在国家可用的支付方式。"
  ]
 ],
 [
  "Review merchant onboarding for an online gateway.",
  [
   "آن لائن گیٹ وے کے مرچنٹ اندراج کا جائزہ لیں۔",
   "راجع إجراءات تسجيل التاجر لبوابة إلكترونية.",
   "ऑनलाइन गेटवे के व्यापारी ऑनबोर्डिंग की समीक्षा करें।",
   "Examinez l’inscription du marchand auprès d’une passerelle en ligne.",
   "Revisa el alta del comercio en una pasarela en línea.",
   "检查在线网关的商户入驻流程。"
  ]
 ],
 [
  "Review secure credentials and sandbox environment.",
  [
   "محفوظ اسناد اور سینڈ باکس ماحول کا جائزہ لیں۔",
   "راجع بيانات الاعتماد الآمنة وبيئة sandbox.",
   "सुरक्षित क्रेडेंशियल और सैंडबॉक्स वातावरण देखें।",
   "Examinez les identifiants sécurisés et l’environnement sandbox.",
   "Revisa las credenciales seguras y el entorno sandbox.",
   "检查安全凭据及沙盒环境。"
  ]
 ],
 [
  "Review supported webhook configuration.",
  [
   "معاون ویب ہک ترتیب دیکھیں۔",
   "راجع إعداد webhook المدعوم.",
   "समर्थित webhook कॉन्फ़िगरेशन देखें।",
   "Examinez la configuration webhook prise en charge.",
   "Revisa la configuración webhook compatible.",
   "检查受支持的 webhook 配置。"
  ]
 ],
 [
  "Review sandbox test and reconciliation; external proof separate.",
  [
   "سینڈ باکس ٹیسٹ اور حساب ملانے کا جائزہ لیں؛ بیرونی ثبوت الگ ہے۔",
   "راجع اختبار sandbox والتسوية؛ الدليل الخارجي منفصل.",
   "सैंडबॉक्स परीक्षण और मिलान देखें; बाहरी प्रमाण अलग है।",
   "Examinez le test sandbox et le rapprochement ; la preuve externe est distincte.",
   "Revisa la prueba sandbox y la conciliación; la prueba externa es independiente.",
   "检查沙盒测试及对账；外部证据单独核验。"
  ]
 ],
 [
  "Select an available courier and enter its required account and pickup details.",
  [
   "دستیاب کورئیر منتخب کریں اور مطلوبہ اکاؤنٹ اور پک اپ کی تفصیلات درج کریں۔",
   "اختر شركة شحن متاحة وأدخل تفاصيل الحساب والاستلام المطلوبة.",
   "उपलब्ध कूरियर चुनें और आवश्यक खाता तथा पिकअप विवरण दर्ज करें।",
   "Choisissez un transporteur disponible et saisissez les détails requis du compte et de l’enlèvement.",
   "Selecciona un transportista disponible e introduce los datos requeridos de cuenta y recogida.",
   "选择可用快递商并输入所需账户及取件信息。"
  ]
 ],
 [
  "Set delivery charges and weight rules. Save and test checkout for the intended city.",
  [
   "ڈیلیوری چارجز اور وزن کے قواعد مقرر کریں۔ محفوظ کرکے مطلوبہ شہر کا چیک آؤٹ آزمائیں۔",
   "حدد رسوم التوصيل وقواعد الوزن. احفظ واختبر الدفع للمدينة المقصودة.",
   "डिलीवरी शुल्क और वजन नियम सेट करें। सहेजें और लक्षित शहर का चेकआउट जाँचें।",
   "Définissez les frais de livraison et les règles de poids. Enregistrez et testez le paiement pour la ville visée.",
   "Define los gastos de entrega y las reglas de peso. Guarda y prueba el checkout de la ciudad prevista.",
   "设置配送费用和重量规则。保存并测试目标城市的结账。"
  ]
 ],
 [
  "Review selected courier, account and pickup details; actual connection separate.",
  [
   "منتخب کورئیر، اکاؤنٹ اور پک اپ تفصیلات دیکھیں؛ اصل کنکشن الگ ہے۔",
   "راجع شركة الشحن المختارة والحساب وتفاصيل الاستلام؛ الاتصال الفعلي منفصل.",
   "चुने गए कूरियर, खाता और पिकअप विवरण देखें; वास्तविक कनेक्शन अलग है।",
   "Examinez le transporteur sélectionné, le compte et les détails d’enlèvement ; la connexion réelle est distincte.",
   "Revisa el transportista elegido, la cuenta y la recogida; la conexión real es independiente.",
   "检查所选快递商、账户及取件信息；实际连接单独验证。"
  ]
 ],
 [
  "Review charges, weight rules and city-specific checkout.",
  [
   "چارجز، وزن قواعد اور شہر مخصوص چیک آؤٹ دیکھیں۔",
   "راجع الرسوم وقواعد الوزن والدفع الخاص بالمدينة.",
   "शुल्क, वजन नियम और शहर-विशिष्ट चेकआउट देखें।",
   "Examinez les frais, les règles de poids et le paiement propre à la ville.",
   "Revisa los gastos, las reglas de peso y el checkout específico de la ciudad.",
   "检查费用、重量规则及指定城市的结账。"
  ]
 ],
 [
  "Choose a section, change its layout and style, preview desktop and mobile, then save.",
  [
   "سیکشن منتخب کریں، لے آؤٹ اور انداز بدلیں، ڈیسک ٹاپ اور موبائل پیش منظر دیکھ کر محفوظ کریں۔",
   "اختر قسمًا وعدّل تخطيطه وأسلوبه، وعاين سطح المكتب والجوال ثم احفظ.",
   "सेक्शन चुनें, लेआउट और शैली बदलें, डेस्कटॉप व मोबाइल पूर्वावलोकन करें, फिर सहेजें।",
   "Choisissez une section, modifiez sa disposition et son style, prévisualisez sur ordinateur et mobile, puis enregistrez.",
   "Elige una sección, cambia su diseño y estilo, previsualiza escritorio y móvil y guarda.",
   "选择区块，更改布局及样式，预览桌面端和移动端后保存。"
  ]
 ],
 [
  "Review a section layout and style, preview both breakpoints and save an approved draft.",
  [
   "سیکشن کے لے آؤٹ اور انداز کا جائزہ لیں، دونوں اسکرین سائز کا پیش منظر دیکھیں اور منظور شدہ ڈرافٹ محفوظ کریں۔",
   "راجع تخطيط القسم وأسلوبه وعاين نقطتي العرض واحفظ مسودة معتمدة.",
   "सेक्शन लेआउट और शैली देखें, दोनों ब्रेकपॉइंट का पूर्वावलोकन करें और स्वीकृत ड्राफ्ट सहेजें।",
   "Examinez la disposition et le style d’une section, prévisualisez les deux tailles d’écran et enregistrez un brouillon approuvé.",
   "Revisa diseño y estilo de una sección, previsualiza ambos tamaños de pantalla y guarda un borrador aprobado.",
   "检查区块布局及样式，预览两个响应式断点并保存获准草稿。"
  ]
 ],
 [
  "Create or select your GA4 property. Copy the measurement ID from its web data stream into Buildzy analytics settings, save, and verify a visit in Realtime.",
  [
   "اپنی GA4 پراپرٹی بنائیں یا منتخب کریں۔ ویب ڈیٹا اسٹریم کا measurement ID Buildzy تجزیاتی ترتیب میں نقل کریں، محفوظ کریں اور Realtime میں وزٹ چیک کریں۔",
   "أنشئ خاصية GA4 أو اخترها. انسخ measurement ID من تدفق بيانات الويب إلى إعدادات التحليلات في Buildzy واحفظ وتحقق من زيارة في Realtime.",
   "अपनी GA4 प्रॉपर्टी बनाएँ या चुनें। वेब डेटा स्ट्रीम से measurement ID Buildzy एनालिटिक्स सेटिंग में कॉपी करें, सहेजें और Realtime में विज़िट सत्यापित करें।",
   "Créez ou sélectionnez votre propriété GA4. Copiez le measurement ID du flux Web dans les paramètres d’analyse Buildzy, enregistrez et vérifiez une visite dans Realtime.",
   "Crea o selecciona tu propiedad GA4. Copia el measurement ID del flujo web en la configuración de analítica de Buildzy, guarda y verifica una visita en Realtime.",
   "创建或选择 GA4 媒体资源。将网页数据流的 measurement ID 复制到 Buildzy 分析设置，保存并在 Realtime 验证访问。"
  ]
 ],
 [
  "Review GA4 property, web stream measurement ID, saved settings and realtime test; external proof remains separate.",
  [
   "GA4 پراپرٹی، ویب اسٹریم measurement ID، محفوظ ترتیب اور ریئل ٹائم ٹیسٹ دیکھیں؛ بیرونی ثبوت الگ ہے۔",
   "راجع خاصية GA4 ومعرف قياس تدفق الويب والإعدادات المحفوظة واختبار الوقت الفعلي؛ الدليل الخارجي منفصل.",
   "GA4 प्रॉपर्टी, वेब स्ट्रीम measurement ID, सहेजी सेटिंग और रियलटाइम परीक्षण देखें; बाहरी प्रमाण अलग है।",
   "Examinez la propriété GA4, le measurement ID du flux Web, les paramètres enregistrés et le test en temps réel ; la preuve externe reste distincte.",
   "Revisa la propiedad GA4, el measurement ID del flujo web, los ajustes guardados y la prueba en tiempo real; la prueba externa sigue siendo independiente.",
   "检查 GA4 媒体资源、网页数据流 measurement ID、已保存设置和实时测试；外部证据独立核验。"
  ]
 ],
 [
  "Add your store URL in Google Search Console, complete ownership verification and submit the store sitemap.",
  [
   "Google Search Console میں اسٹور URL شامل کریں، ملکیت کی تصدیق مکمل کریں اور اسٹور سائٹ میپ جمع کریں۔",
   "أضف عنوان متجرك في Google Search Console وأكمل إثبات الملكية وأرسل خريطة الموقع.",
   "Google Search Console में स्टोर URL जोड़ें, स्वामित्व सत्यापन पूरा करें और स्टोर साइटमैप सबमिट करें।",
   "Ajoutez l’URL de votre boutique dans Google Search Console, vérifiez la propriété et soumettez le sitemap.",
   "Añade la URL de tu tienda en Google Search Console, completa la verificación de propiedad y envía el sitemap.",
   "在 Google Search Console 添加店铺网址，完成所有权验证并提交站点地图。"
  ]
 ],
 [
  "Review site ownership, sitemap submission and provider verification; no unverified success claim.",
  [
   "سائٹ کی ملکیت، سائٹ میپ جمع کرنے اور فراہم کنندہ کی تصدیق کا جائزہ لیں؛ غیر مصدقہ کامیابی کا دعویٰ نہ کریں۔",
   "راجع ملكية الموقع وإرسال خريطته والتحقق لدى المزود؛ لا تدّع نجاحًا غير متحقق منه.",
   "साइट स्वामित्व, साइटमैप सबमिशन और प्रदाता सत्यापन देखें; असत्यापित सफलता का दावा न करें।",
   "Examinez la propriété du site, la soumission du sitemap et la vérification du prestataire ; ne revendiquez pas un succès non vérifié.",
   "Revisa la propiedad del sitio, el envío del sitemap y la verificación del proveedor; no afirmes un éxito sin verificar.",
   "检查站点所有权、站点地图提交及服务商验证；不要声称未经验证的成功。"
  ]
 ],
 [
  "Review available AI features and enable only the merchant-approved features. Provider access must be enabled by Executive; test drafts or FAQ answers before use.",
  [
   "دستیاب AI فیچرز دیکھیں اور صرف مرچنٹ کی منظور شدہ خصوصیات فعال کریں۔ Executive کو فراہم کنندہ کی رسائی فعال کرنی ہوگی؛ استعمال سے پہلے ڈرافٹس یا FAQ جوابات آزمائیں۔",
   "راجع ميزات AI المتاحة وفعّل ما وافق عليه التاجر فقط. يجب أن يفعّل Executive الوصول إلى المزود؛ اختبر المسودات أو إجابات FAQ قبل الاستخدام.",
   "उपलब्ध AI फ़ीचर देखें और केवल व्यापारी-स्वीकृत फ़ीचर सक्षम करें। Executive को प्रदाता पहुँच सक्षम करनी होगी; उपयोग से पहले ड्राफ्ट या FAQ उत्तर जाँचें।",
   "Examinez les fonctions AI disponibles et activez uniquement celles approuvées par le marchand. Executive doit autoriser l’accès au prestataire ; testez les brouillons ou les réponses FAQ avant usage.",
   "Revisa las funciones AI disponibles y activa solo las aprobadas por el comercio. Executive debe habilitar el acceso al proveedor; prueba borradores o respuestas FAQ antes de usarlas.",
   "检查可用 AI 功能，仅启用商户批准的功能。Executive 必须启用服务商访问权限；使用前测试草稿或 FAQ 回答。"
  ]
 ],
 [
  "Review merchant-approved AI features, Executive access and safe draft/FAQ test.",
  [
   "مرچنٹ کی منظور شدہ AI خصوصیات، Executive رسائی اور محفوظ ڈرافٹ/FAQ ٹیسٹ کا جائزہ لیں۔",
   "راجع ميزات AI المعتمدة من التاجر ووصول Executive واختبارًا آمنًا للمسودة أو FAQ.",
   "व्यापारी-स्वीकृत AI फ़ीचर, Executive पहुँच और सुरक्षित ड्राफ्ट/FAQ परीक्षण देखें।",
   "Examinez les fonctions AI approuvées par le marchand, l’accès Executive et un test sûr de brouillon/FAQ.",
   "Revisa las funciones AI aprobadas, el acceso Executive y una prueba segura de borrador/FAQ.",
   "检查商户批准的 AI 功能、Executive 访问权限及安全的草稿/FAQ 测试。"
  ]
 ]
]);
export function baseGuideLocale(en,lang){const i=langs.indexOf(lang);return i<0?null:rows.get(en)?.[i]||null;}
