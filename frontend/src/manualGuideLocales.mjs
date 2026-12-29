export const additionalLanguages={ar:"العربية",hi:"हिन्दी",fr:"Français",es:"Español",zh:"中文"};
export const additionalWords={
ar:{language:"اللغة",open:"فتح",guide:"دليل الاستخدام",setup:"قائمة الإعداد",verified:"لا تثبت قائمة الإعداد الاتصال الفعلي",save:"جارٍ الحفظ…",intro:"أكمل الخطوات بالترتيب وضع علامة بعد إتمام كل خطوة.",unavailable:"التعليمات التفصيلية غير متاحة بعد.",error:"تعذر حفظ التقدم. أعد المحاولة.",print:"طباعة / حفظ PDF",translating:"جارٍ ترجمة الدليل…",fallback:"الترجمة غير متاحة على هذا المتصفح؛ تُعرض التعليمات الإنجليزية."},
hi:{language:"भाषा",open:"खोलें",guide:"उपयोगकर्ता मार्गदर्शिका",setup:"सेटअप चेकलिस्ट",verified:"यह चेकलिस्ट वास्तविक कनेक्टिविटी की पुष्टि नहीं करती",save:"सहेजा जा रहा है…",intro:"चरणों को क्रम से पूरा करें और पूरा होने पर निशान लगाएँ।",unavailable:"विस्तृत निर्देश अभी उपलब्ध नहीं हैं।",error:"प्रगति सहेजी नहीं जा सकी। फिर प्रयास करें।",print:"प्रिंट / PDF सहेजें",translating:"मार्गदर्शिका का अनुवाद हो रहा है…",fallback:"इस ब्राउज़र में अनुवाद उपलब्ध नहीं है; अंग्रेज़ी निर्देश दिखाए जा रहे हैं।"},
fr:{language:"Langue",open:"Ouvrir",guide:"Guide utilisateur",setup:"Liste de configuration",verified:"Cette liste ne vérifie pas la connexion réelle",save:"Enregistrement…",intro:"Suivez les étapes dans l’ordre et cochez chaque étape terminée.",unavailable:"Les instructions détaillées ne sont pas encore disponibles.",error:"Impossible d’enregistrer la progression. Réessayez.",print:"Imprimer / enregistrer en PDF",translating:"Traduction du guide…",fallback:"Traduction indisponible dans ce navigateur ; instructions en anglais."},
es:{language:"Idioma",open:"Abrir",guide:"Guía de usuario",setup:"Lista de configuración",verified:"Esta lista no verifica la conexión real",save:"Guardando…",intro:"Sigue los pasos en orden y marca cada paso completado.",unavailable:"Las instrucciones detalladas aún no están disponibles.",error:"No se pudo guardar el progreso. Inténtalo de nuevo.",print:"Imprimir / guardar PDF",translating:"Traduciendo la guía…",fallback:"Traducción no disponible en este navegador; se muestran las instrucciones en inglés."},
zh:{language:"语言",open:"打开",guide:"用户指南",setup:"设置清单",verified:"此清单不能验证实际连接",save:"正在保存…",intro:"请按顺序完成步骤，完成后勾选。",unavailable:"详细说明暂不可用。",error:"无法保存进度，请重试。",print:"打印 / 保存 PDF",translating:"正在翻译指南…",fallback:"此浏览器无法翻译，现显示英文说明。"}
};
export const paymentTranslations={
safepay:{
ur:["Safepay مرچنٹ اکاؤنٹ بنائیں اور رجسٹریشن مکمل کریں۔","سرکاری مرچنٹ ڈیش بورڈ سے سینڈ باکس API اور خفیہ کلید حاصل کریں۔","بلڈزی میں Safepay اڈاپٹر، سینڈ باکس اور دستیاب چیک آؤٹ موڈ منتخب کرکے اسناد محفوظ کریں۔","کنکشن ٹیسٹ کریں۔ صرف شناخت کی تصدیق ادائیگی وصول ہونے کا ثبوت نہیں۔","سینڈ باکس آرڈر دیں، ہوسٹڈ چیک آؤٹ مکمل کریں، ادائیگی اور حساب کی تصدیق کریں۔","لائیو استعمال صرف تب کریں جب ایگزیکٹو معاون اڈاپٹر فعال کرے اور پروڈکشن ٹیسٹ کامیاب ہوں۔"],
roman:["Safepay merchant account banayein aur onboarding complete karein.","Official merchant dashboard se sandbox API aur secret keys lein.","Buildzy mein Safepay adapter, Sandbox aur supported checkout mode select karke credentials save karein.","Test connection karein. Authentication se payment capture verify nahi hota.","Sandbox order place karein, hosted checkout complete karein aur payment reconciliation verify karein.","Live processing sirf Executive-enabled supported adapter aur successful production tests ke baad use karein."],
ar:["سجل حساب تاجر Safepay وأكمل إجراءات التسجيل.","احصل على مفاتيح API والمفتاح السري لبيئة الاختبار من لوحة التاجر الرسمية.","اختر محول Safepay وبيئة الاختبار وطريقة الدفع المدعومة في Buildzy واحفظ بيانات الاعتماد.","اختبر الاتصال؛ المصادقة وحدها لا تثبت تحصيل الدفع.","أنشئ طلب اختبار وأكمل الدفع المستضاف وتحقق من الدفع والتسوية.","استخدم المعالجة الفعلية فقط بعد تفعيل محول مدعوم ونجاح اختبارات الإنتاج."],
hi:["Safepay व्यापारी खाता बनाएँ और पंजीकरण पूरा करें।","आधिकारिक व्यापारी डैशबोर्ड से सैंडबॉक्स API और गुप्त कुंजियाँ लें।","Buildzy में Safepay एडाप्टर, सैंडबॉक्स और समर्थित चेकआउट मोड चुनकर क्रेडेंशियल सहेजें।","कनेक्शन जाँचें। प्रमाणीकरण से भुगतान प्राप्ति सिद्ध नहीं होती।","सैंडबॉक्स ऑर्डर दें, होस्टेड चेकआउट पूरा करें और भुगतान व मिलान जाँचें।","लाइव प्रोसेसिंग केवल समर्थित एडाप्टर सक्रिय होने और उत्पादन परीक्षण सफल होने पर करें।"],
fr:["Créez un compte marchand Safepay et terminez son activation.","Obtenez les clés API et secrète de test dans le tableau de bord marchand officiel.","Dans Buildzy, choisissez Safepay, le mode test et un mode de paiement compatible, puis enregistrez les identifiants.","Testez la connexion. L’authentification seule ne confirme pas l’encaissement.","Passez une commande test, terminez le paiement hébergé, puis vérifiez le paiement et le rapprochement.","N’utilisez le mode réel qu’après activation d’un adaptateur compatible et réussite des tests de production."],
es:["Registra una cuenta de comercio Safepay y completa el alta.","Obtén las claves API y secreta de pruebas en el panel oficial del comercio.","En Buildzy selecciona Safepay, el entorno de pruebas y un modo de pago compatible; guarda las credenciales.","Prueba la conexión. La autenticación por sí sola no verifica el cobro.","Realiza un pedido de prueba, completa el pago alojado y verifica el pago y la conciliación.","Usa el modo real solo si se activa un adaptador compatible y se superan las pruebas de producción."],
zh:["注册 Safepay 商户账户并完成入驻。","从官方商户后台获取沙盒 API 密钥和秘密密钥。","在 Buildzy 中选择 Safepay 适配器、沙盒环境及支持的结账方式，并保存凭据。","运行连接测试；身份验证成功并不代表已收款。","创建沙盒订单，完成托管结账，验证付款和对账。","仅在管理员启用受支持的正式适配器且生产测试通过后使用正式支付。"]
}
};
// Browser-native translation processes only public guide text, never merchant data.
export async function translatePublicSteps(steps,lang){
 if(!Array.isArray(steps)||steps.some(s=>typeof s!=="string"||!s.trim()))throw Error("Invalid public guide text");
 if(lang==="en")return [...steps];
 if(!["ur","ar","hi","fr","es","zh"].includes(lang))throw Error("Language requires authored translations");
 if(!steps.length)return [];
 const T=globalThis.Translator;if(!T?.create)throw Error("Translator unavailable");
 const opts={sourceLanguage:"en",targetLanguage:lang};
 if(T.availability&&await T.availability(opts)==="unavailable")throw Error("Language unavailable");
 const translator=await T.create(opts);
 try{
  // Bound concurrency for long product and marketplace guides; retain slot order.
  const result=[];
  for(let i=0;i<steps.length;i+=4)result.push(...await Promise.all(steps.slice(i,i+4).map(s=>translator.translate(s))));
  if(result.length!==steps.length||result.some(s=>typeof s!=="string"||!s.trim()))throw Error("Incomplete guide translation");
  return result;
 }finally{translator.destroy?.()}
}
