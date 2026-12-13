import {planGuideLocale} from "./manualPlanLocale.mjs";
import {chineseScreenText} from "./manualChineseScreenLocale.mjs";
import {chineseMarketplaceFieldText} from "./manualChineseMarketplaceLocale.mjs";
import {spanishScreenText} from "./manualSpanishScreenLocale.mjs";
import {spanishMarketplaceFieldText} from "./manualSpanishMarketplaceLocale.mjs";
import {frenchScreenText} from "./manualFrenchScreenLocale.mjs";
import {frenchMarketplaceFieldText} from "./manualFrenchMarketplaceLocale.mjs";
import {hindiScreenText} from "./manualHindiScreenLocale.mjs";
import {hindiMarketplaceFieldText} from "./manualHindiMarketplaceLocale.mjs";
import {arabicScreenText} from "./manualArabicScreenLocale.mjs";
import {arabicMarketplaceFieldText} from "./manualArabicMarketplaceLocale.mjs";
import {urduScreenText} from "./manualUrduScreenLocale.mjs";
import {urduMarketplaceFieldText} from "./manualUrduMarketplaceLocale.mjs";
import {marketplaceGuideLocale} from "./manualMarketplaceLocale.mjs";
import {baseGuideLocale} from "./manualBaseGuideLocale.mjs";
import {productModuleLocale} from "./manualProductModuleLocale.mjs";
import {productFieldLocale} from "./manualProductFieldLocale.mjs";
import {productRuleLocale} from "./manualProductRuleLocale.mjs";
import {romanGuideText} from "./manualRomanGuideLocale.mjs";
import {romanMandatoryText} from "./manualRomanMandatoryLocale.mjs";
import {paymentAuthoredText} from "./manualPaymentLocale.mjs";
// CERT-09-G: locale changes affect presentation only, never checklist identity.
export const manualLanguages=Object.freeze({en:"English",ur:"اردو",roman:"Roman Urdu",ar:"العربية",hi:"हिन्दी",fr:"Français",es:"Español",zh:"中文"});
export const normalizeManualLanguage=value=>Object.hasOwn(manualLanguages,value)?value:"en";
export const manualLanguageTag=lang=>lang==="roman"?"ur-Latn":normalizeManualLanguage(lang);
export const manualDirection=lang=>["ur","ar"].includes(lang)?"rtl":"ltr";
const nonempty=value=>typeof value==="string"&&value.trim().length>0;
export function buildGuideLocalePlan({steps,details=[],mapping=null,lang="en"}){
 lang=normalizeManualLanguage(lang);
 const slots=[];
 const add=(id,en,authored)=>{
  if(!nonempty(en))return;
  const offline=planGuideLocale(en,lang)||(lang==='zh'?(chineseScreenText(en)||chineseMarketplaceFieldText(en)):null)||(lang==='es'?(spanishScreenText(en)||spanishMarketplaceFieldText(en)):null)||(lang==='fr'?(frenchScreenText(en)||frenchMarketplaceFieldText(en)):null)||(lang==='hi'?(hindiScreenText(en)||hindiMarketplaceFieldText(en)):null)||(lang==='ar'?(arabicScreenText(en)||arabicMarketplaceFieldText(en)):null)||(lang==='ur'?(urduScreenText(en)||urduMarketplaceFieldText(en)):null)||marketplaceGuideLocale(en,lang)||baseGuideLocale(en,lang)||productModuleLocale(en,lang)||productFieldLocale(en,lang)||paymentAuthoredText(en,lang)||productRuleLocale(en,lang)||(lang==="roman"?(romanMandatoryText(en)||romanGuideText(en)):null)||(id.startsWith("step:")?authoredHeading(en,lang):null);
  const native=lang==="en"?en:nonempty(offline)?offline:nonempty(authored)&&authored!==en?authored:null;
  slots.push({id,en,native});
 };
 const identity=steps.map((step,i)=>{
  const mapped=mapping?.steps?.[i];
  return {id:mapped?.id||"guide-step-"+i,progressKey:mapped?.progressKey||null};
 });
 steps.forEach((step,i)=>{
  const d=details[i],rule=mapping?.steps?.[i]?.mandatoryRule;
  add("step:"+i,step.en,(d?d.titles?.[lang]:step[lang])||authoredHeading(step.en,lang));
  if(rule)add("rule:"+i,rule.acceptance,rule.translations?.[lang]);
  (d?.fields||[]).forEach((field,j)=>add("field:"+i+":"+j,field.en,field[lang]));
 });
 const missing=slots.filter(s=>s.native===null);
 const requests=lang==="roman"?[]:missing.map(({id,en})=>({id,en}));
 const signature=JSON.stringify({lang,identity,slots:slots.map(({id,en,native})=>[id,en,native])});
 return {lang,identity,slots,requests,signature};
}
// Strict length/order validation. A translation is never interpreted as a key or rule.
export function acceptGuideTranslations(plan,values){
 if(!Array.isArray(values)||values.length!==plan.requests.length||values.some(v=>!nonempty(v)))throw Error("Incomplete guide translation");
 return {signature:plan.signature,values:Object.fromEntries(plan.requests.map((r,i)=>[r.id,values[i]]))};
}
export function resolveGuideLocale(plan,result=null){
 const accepted=result?.signature===plan.signature?result.values:null;
 const text=Object.fromEntries(plan.slots.map(s=>{
  const translated=accepted&&Object.hasOwn(accepted,s.id)&&nonempty(accepted[s.id])?accepted[s.id]:null;
  return [s.id,{text:s.native||translated||s.en,language:s.native||translated?manualLanguageTag(plan.lang):"en",source:s.native?"authored":translated?"machine":"english-fallback",original:s.en}];
 }));
 return {text,fallbackCount:Object.values(text).filter(s=>s.source==="english-fallback").length,machineCount:Object.values(text).filter(s=>s.source==="machine").length};
}

const labelKeys=["requiredCertificate","requiredGuide","review","practice","conditional","external","fallback","machine","retry","overall","allSteps","module","screen","certificate","expand","collapse","unavailable","disabled","notConfigured","learningOnly","providerProgress","openProvider","original","scope","shared","reload","mappingMismatch"];
const translations={
en:["Required certification step","Required guide step","Review the listed controls and confirm understanding.","Use a safe test or approved draft; no unauthorized live actions.","Review the procedure; practice only when applicable and authorized.","External evidence is checked separately. This checkbox does not verify connectivity.","Some instructions are shown in English because a translation is unavailable.","Machine-translated guidance; the English original remains available.","Translate missing instructions","Overall learning progress","All applicable manual steps","Module progress","Screen progress","Certificate learning progress","View full progress breakdown","Hide breakdown","Unavailable","Disabled","Not configured","Learning progress only — not certificate eligibility or actual connectivity.","Provider checklist progress","Open provider checklist","English original","Applicable scope","Shared steps count once; disabled or unconfigured provider scopes are excluded.","Reload saved progress","Guide mapping mismatch. Checklist changes are disabled."],
roman:["Certificate ka required step","Guide ka required step","Controls review karein aur samajh confirm karein.","Safe test ya approved draft use karein; unauthorized live action na karein.","Procedure review karein; sirf applicable aur authorized action practice karein.","External evidence alag check hota hai. Checkbox connectivity verify nahi karta.","Kuch instructions English mein hain kyunke translation available nahi.","Machine translation hai; English original available hai.","Missing instructions translate karein","Overall learning progress","Tamam applicable manual steps","Module progress","Screen progress","Certificate learning progress","Puri progress detail dekhein","Detail band karein","Available nahi","Disabled","Configure nahi hua","Sirf learning progress — certificate eligibility ya actual connectivity nahi.","Provider checklist progress","Provider checklist kholein","English original","Applicable scope","Shared steps ek baar count hote hain; disabled ya unconfigured providers exclude hain.","Saved progress reload karein","Guide mapping match nahi karti. Checklist changes disabled hain."],
ur:["سرٹیفکیٹ کا لازمی مرحلہ","رہنما کا لازمی مرحلہ","درج شدہ کنٹرولز کا جائزہ لیں اور سمجھ کی تصدیق کریں۔","محفوظ ٹیسٹ یا منظور شدہ ڈرافٹ استعمال کریں؛ غیر مجاز لائیو کارروائی نہ کریں۔","طریقہ کار دیکھیں؛ صرف متعلقہ اور مجاز عمل کی مشق کریں۔","بیرونی ثبوت الگ جانچا جاتا ہے۔ یہ نشان کنکشن کی تصدیق نہیں کرتا۔","ترجمہ نہ ہونے کی وجہ سے بعض ہدایات انگریزی میں ہیں۔","مشینی ترجمہ؛ اصل انگریزی دستیاب ہے۔","باقی ہدایات کا ترجمہ کریں","مجموعی تعلیمی پیش رفت","تمام متعلقہ مراحل","ماڈیول کی پیش رفت","اسکرین کی پیش رفت","سرٹیفکیٹ کی تعلیمی پیش رفت","مکمل تفصیل دیکھیں","تفصیل چھپائیں","دستیاب نہیں","غیر فعال","ترتیب نہیں دی گئی","صرف سیکھنے کی پیش رفت، سرٹیفکیٹ کی اہلیت یا اصل کنکشن نہیں۔","فراہم کنندہ کی چیک لسٹ پیش رفت","فراہم کنندہ کی چیک لسٹ کھولیں","اصل انگریزی","متعلقہ دائرہ کار","مشترکہ مراحل ایک بار گنے جاتے ہیں؛ غیر فعال یا غیر ترتیب شدہ فراہم کنندگان شامل نہیں۔","محفوظ پیش رفت دوبارہ لوڈ کریں","رہنما کی میپنگ مختلف ہے۔ چیک لسٹ کی تبدیلی بند ہے۔"],
ar:["خطوة إلزامية للشهادة","خطوة إلزامية للدليل","راجع عناصر التحكم وتأكد من فهمها.","استخدم اختبارًا آمنًا أو مسودة معتمدة؛ لا تنفذ إجراءات فعلية غير مصرح بها.","راجع الإجراء وتدرّب عليه فقط عند انطباقه والتصريح به.","تُفحص الأدلة الخارجية بشكل مستقل. لا يؤكد هذا الخيار الاتصال.","تظهر بعض التعليمات بالإنجليزية لعدم توفر الترجمة.","ترجمة آلية؛ النص الإنجليزي الأصلي متاح.","ترجم التعليمات الناقصة","التقدم التعليمي الإجمالي","جميع الخطوات المنطبقة","تقدم الوحدة","تقدم الشاشة","التقدم التعليمي للشهادة","عرض تفاصيل التقدم","إخفاء التفاصيل","غير متاح","معطل","غير مهيأ","تقدم تعليمي فقط، وليس أهلية الشهادة أو الاتصال الفعلي.","تقدم قائمة المزود","فتح قائمة المزود","النص الإنجليزي الأصلي","النطاق المنطبق","تُحسب الخطوات المشتركة مرة واحدة؛ تُستبعد النطاقات المعطلة وغير المهيأة.","إعادة تحميل التقدم المحفوظ","عدم تطابق الدليل. تم تعطيل تعديلات القائمة."],
hi:["प्रमाणपत्र का अनिवार्य चरण","मार्गदर्शिका का अनिवार्य चरण","दिए गए नियंत्रणों की समीक्षा करें और समझ की पुष्टि करें।","सुरक्षित परीक्षण या स्वीकृत ड्राफ्ट का उपयोग करें; अनधिकृत लाइव कार्रवाई न करें।","प्रक्रिया की समीक्षा करें; लागू और अधिकृत होने पर ही अभ्यास करें।","बाहरी प्रमाण अलग जाँचा जाता है। यह चेकबॉक्स कनेक्टिविटी सत्यापित नहीं करता।","अनुवाद उपलब्ध न होने पर कुछ निर्देश अंग्रेज़ी में दिखाए गए हैं।","मशीन अनुवाद; मूल अंग्रेज़ी पाठ उपलब्ध है।","शेष निर्देशों का अनुवाद करें","कुल सीखने की प्रगति","सभी लागू चरण","मॉड्यूल की प्रगति","स्क्रीन की प्रगति","प्रमाणपत्र सीखने की प्रगति","पूरी प्रगति देखें","विवरण छिपाएँ","उपलब्ध नहीं","निष्क्रिय","कॉन्फ़िगर नहीं","केवल सीखने की प्रगति — प्रमाणपत्र पात्रता या वास्तविक कनेक्टिविटी नहीं।","प्रदाता चेकलिस्ट प्रगति","प्रदाता चेकलिस्ट खोलें","मूल अंग्रेज़ी","लागू दायरा","साझा चरण एक बार गिने जाते हैं; निष्क्रिय और असंरचित प्रदाता बाहर हैं।","सहेजी गई प्रगति पुनः लोड करें","मार्गदर्शिका मैपिंग मेल नहीं खाती। बदलाव निष्क्रिय हैं।"],
fr:["Étape obligatoire de certification","Étape obligatoire du guide","Examinez les contrôles et confirmez votre compréhension.","Utilisez un test sûr ou un brouillon approuvé ; aucune action réelle non autorisée.","Examinez la procédure et pratiquez-la uniquement si elle est applicable et autorisée.","Les preuves externes sont vérifiées séparément. Cette case ne vérifie pas la connexion.","Certaines instructions restent en anglais faute de traduction.","Traduction automatique ; le texte anglais original reste disponible.","Traduire les instructions manquantes","Progression globale de l’apprentissage","Toutes les étapes applicables","Progression par module","Progression par écran","Progression d’apprentissage du certificat","Afficher le détail complet","Masquer le détail","Indisponible","Désactivé","Non configuré","Progression d’apprentissage uniquement, sans preuve d’éligibilité ou de connexion réelle.","Progression du fournisseur","Ouvrir la liste du fournisseur","Original anglais","Périmètre applicable","Les étapes communes comptent une fois ; les fournisseurs désactivés ou non configurés sont exclus.","Recharger la progression enregistrée","Correspondance du guide incorrecte. Les modifications sont désactivées."],
es:["Paso obligatorio de certificación","Paso obligatorio de la guía","Revisa los controles y confirma que los comprendes.","Usa una prueba segura o un borrador aprobado; no realices acciones reales sin autorización.","Revisa el procedimiento y practícalo solo cuando sea aplicable y esté autorizado.","La evidencia externa se comprueba por separado. Esta casilla no verifica la conexión.","Algunas instrucciones se muestran en inglés porque no hay traducción.","Traducción automática; el original en inglés sigue disponible.","Traducir instrucciones pendientes","Progreso global de aprendizaje","Todos los pasos aplicables","Progreso por módulo","Progreso por pantalla","Progreso de aprendizaje del certificado","Ver desglose completo","Ocultar desglose","No disponible","Desactivado","Sin configurar","Solo progreso de aprendizaje; no demuestra elegibilidad ni conexión real.","Progreso del proveedor","Abrir lista del proveedor","Original en inglés","Ámbito aplicable","Los pasos comunes se cuentan una vez; se excluyen proveedores desactivados o sin configurar.","Recargar progreso guardado","La guía no coincide con la asignación. Los cambios están desactivados."],
zh:["证书必修步骤","指南必修步骤","查看所列控件并确认理解。","使用安全测试或已批准的草稿；不得执行未经授权的正式操作。","查看操作流程，仅在适用且获得授权时练习。","外部证据单独核验。此复选框不能验证连接。","部分说明因缺少翻译而以英语显示。","机器翻译；可查看英语原文。","翻译缺失的说明","总体学习进度","所有适用步骤","模块进度","页面进度","证书学习进度","查看完整进度明细","隐藏明细","不可用","已禁用","未配置","仅为学习进度，不代表证书资格或实际连接。","服务商清单进度","打开服务商清单","英语原文","适用范围","共享步骤仅计一次；已禁用或未配置的服务商不计入。","重新加载已保存进度","指南映射不一致。已禁用清单修改。"]
};
export const checklistUi=Object.freeze(Object.fromEntries(Object.entries(translations).map(([lang,values])=>{
 if(values.length!==labelKeys.length)throw Error("Incomplete checklist locale "+lang);
 return [lang,Object.freeze(Object.fromEntries(labelKeys.map((key,i)=>[key,values[i]])))];
})));
export const checklistLabels=lang=>checklistUi[normalizeManualLanguage(lang)];

// Authored headings for the expanded product and payment guides. Exact control
// names and examples stay in English so merchants can locate them in Buildzy.
const headings={
"Product Information":["Product ki maloomat","پروڈکٹ کی معلومات","معلومات المنتج","उत्पाद जानकारी","Informations produit","Información del producto","商品信息"],
"Pricing & Inventory":["Qeemat aur inventory","قیمت اور انوینٹری","الأسعار والمخزون","मूल्य और स्टॉक","Prix et stock","Precios e inventario","价格与库存"],
"Quantity & Shipping":["Miqdaar aur shipping","مقدار اور شپنگ","الكمية والشحن","मात्रा और शिपिंग","Quantité et livraison","Cantidad y envío","数量与配送"],
"Images & Variants":["Images aur variants","تصاویر اور متغیرات","الصور والمتغيرات","चित्र और वेरिएंट","Images et variantes","Imágenes y variantes","图片与规格"],
"Publishing & Verification":["Publish aur verification","اشاعت اور تصدیق","النشر والتحقق","प्रकाशन और सत्यापन","Publication et vérification","Publicación y verificación","发布与核验"],
"Barcode":["Barcode","بارکوڈ","الرمز الشريطي","बारकोड","Code-barres","Código de barras","条形码"],
"Advanced product settings":["Advanced product settings","پروڈکٹ کی جدید ترتیبات","إعدادات المنتج المتقدمة","उन्नत उत्पाद सेटिंग","Paramètres produit avancés","Configuración avanzada del producto","高级商品设置"],
"Product stock & editing":["Product stock aur editing","پروڈکٹ اسٹاک اور ترمیم","مخزون المنتج وتعديله","उत्पाद स्टॉक और संपादन","Stock et modification","Stock y edición del producto","商品库存与编辑"],
"Inventory tools — Bulk product import":["Inventory tools — bulk import","انوینٹری ٹولز — اجتماعی درآمد","أدوات المخزون — استيراد جماعي","इन्वेंट्री उपकरण — बल्क आयात","Outils de stock — import en masse","Herramientas de inventario — importación masiva","库存工具 — 批量导入"],
"Inventory tools — Bulk edit":["Inventory tools — bulk editing","انوینٹری ٹولز — اجتماعی ترمیم","أدوات المخزون — تعديل جماعي","इन्वेंट्री उपकरण — बल्क संपादन","Outils de stock — modification en masse","Herramientas de inventario — edición masiva","库存工具 — 批量编辑"],
"Inventory tools — Barcode lookup":["Inventory tools — barcode search","انوینٹری ٹولز — بارکوڈ تلاش","أدوات المخزون — بحث بالرمز الشريطي","इन्वेंट्री उपकरण — बारकोड खोज","Outils de stock — recherche par code-barres","Herramientas de inventario — búsqueda por código de barras","库存工具 — 条形码查询"],
"Merchant account and availability":["Merchant account aur availability","مرچنٹ اکاؤنٹ اور دستیابی","حساب التاجر والتوفر","व्यापारी खाता और उपलब्धता","Compte marchand et disponibilité","Cuenta de comercio y disponibilidad","商户账户与可用性"],
"Gateway configuration":["Gateway ki configuration","گیٹ وے کی ترتیب","تهيئة بوابة الدفع","गेटवे कॉन्फ़िगरेशन","Configuration de la passerelle","Configuración de la pasarela","支付网关配置"],
"Secure credentials":["Mehfooz credentials","محفوظ اسناد","بيانات الاعتماد الآمنة","सुरक्षित क्रेडेंशियल","Identifiants sécurisés","Credenciales seguras","安全凭据"],
"Save configuration safely":["Configuration mehfooz tareeqe se save karein","ترتیب محفوظ طریقے سے محفوظ کریں","احفظ الإعدادات بأمان","कॉन्फ़िगरेशन सुरक्षित रूप से सहेजें","Enregistrer la configuration en sécurité","Guardar la configuración de forma segura","安全保存配置"],
"Review verification and execution readiness":["Verification aur execution readiness ka review","تصدیق اور عمل درآمد کی تیاری کا جائزہ","مراجعة التحقق وجاهزية التنفيذ","सत्यापन और संचालन की तैयारी की समीक्षा","Examiner la vérification et l’état de préparation","Revisar la verificación y preparación operativa","检查核验与执行准备情况"]
};
function authoredHeading(en,lang){
 const index=["roman","ur","ar","hi","fr","es","zh"].indexOf(lang);
 return index>=0&&Object.hasOwn(headings,en)?headings[en][index]:null;
}
