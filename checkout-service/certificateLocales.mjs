// Certificate presentation policy, independent of the eight-language Manual Guide.
// A language is never part of the certificate identity, registry or eligibility key.
export const certificateLanguages=Object.freeze({en:"English",ur:"اردو",ar:"العربية",hi:"हिन्दी",fr:"Français",es:"Español",zh:"中文"});
export const defaultCertificateLanguage="en";
export function requireCertificateLanguage(value=defaultCertificateLanguage){
 if(typeof value!=="string"||!Object.hasOwn(certificateLanguages,value))throw Object.assign(new Error("Unsupported certificate language. Choose English, Urdu, Arabic, Hindi, French, Spanish or Chinese."),{status:400});
 return value;
}
export function certificateDirection(value){return ["ur","ar"].includes(requireCertificateLanguage(value))?"rtl":"ltr";}
const policyIds=["home","products","sales","design","channels","seo","marketing","shipping","payments","analytics","domains","developers"];
const data={
en:{
 labels:["CERTIFICATE OF ACHIEVEMENT","Design preview presented to","Store","DESIGN PREVIEW — NOT AN ISSUED CERTIFICATE","ENVIRONMENT","BUILD · CUSTOMIZE · LAUNCH","Certificate design preview","Achievement"],
 titles:["Buildzy Workspace Excellence","Buildzy Product Master","Buildzy Sales & Customer Manager","Buildzy Store Designer","Buildzy Commerce Integration Specialist","Buildzy Search Engine Optimizer","Buildzy Growth Marketing Specialist","Buildzy Fulfillment & Tax Specialist","Buildzy Payment Integration Specialist","Buildzy Analytics & Reporting Specialist","Buildzy Front End Deployment Connector","Buildzy Developer"],
 captions:["Workspace setup • Navigation • Productivity","Product catalog • Inventory","Orders • Customers • CRM","Launch Studio • Store Designer","Commerce integration","SEO • Product visibility • Organic growth","Marketing • Campaigns • Conversion • Growth","Fulfillment • Shipping • Tax compliance","Payment integration","Analytics • Reporting • Insights • Performance","Front end • Custom domain • Deployment","API • SDK • Webhooks"]
},
ur:{
 labels:["سندِ کامیابی","ڈیزائن کا نمونہ پیش کیا جاتا ہے","اسٹور","ڈیزائن کا نمونہ — جاری شدہ سرٹیفکیٹ نہیں","ماحول","بنائیں · اپنی مرضی سے سجائیں · شروع کریں","سرٹیفکیٹ ڈیزائن کا نمونہ","کامیابی"],
 titles:["Buildzy ورک اسپیس میں مہارت","Buildzy پروڈکٹ ماسٹر","Buildzy سیلز اور کسٹمر مینیجر","Buildzy اسٹور ڈیزائنر","Buildzy کامرس انضمام کا ماہر","Buildzy سرچ انجن آپٹیمائزیشن کا ماہر","Buildzy گروتھ مارکیٹنگ کا ماہر","Buildzy آرڈر تکمیل اور ٹیکس کا ماہر","Buildzy ادائیگی انضمام کا ماہر","Buildzy تجزیات اور رپورٹنگ کا ماہر","Buildzy فرنٹ اینڈ تعیناتی کنیکٹر","Buildzy ڈویلپر"],
 captions:["ورک اسپیس ترتیب • نیویگیشن • پیداواری صلاحیت","پروڈکٹ کیٹلاگ • انوینٹری","آرڈرز • صارفین • CRM","لانچ اسٹوڈیو • اسٹور ڈیزائنر","کامرس انضمام","SEO • پروڈکٹ کی نمائش • قدرتی ترقی","مارکیٹنگ • مہمات • تبدیلی • ترقی","آرڈر تکمیل • شپنگ • ٹیکس تعمیل","ادائیگی انضمام","تجزیات • رپورٹنگ • بصیرت • کارکردگی","فرنٹ اینڈ • کسٹم ڈومین • تعیناتی","API • SDK • Webhooks"]
},
ar:{
 labels:["شهادة إنجاز","معاينة التصميم مقدمة إلى","المتجر","معاينة تصميم — ليست شهادة صادرة","البيئة","أنشئ · خصّص · أطلق","معاينة تصميم الشهادة","إنجاز"],
 titles:["Buildzy التميز في مساحة العمل","Buildzy خبير المنتجات","Buildzy مدير المبيعات والعملاء","Buildzy مصمم المتاجر","Buildzy أخصائي تكامل التجارة","Buildzy أخصائي تحسين محركات البحث","Buildzy أخصائي تسويق النمو","Buildzy أخصائي تنفيذ الطلبات والضرائب","Buildzy أخصائي تكامل الدفع","Buildzy أخصائي التحليلات والتقارير","Buildzy موصل نشر الواجهة الأمامية","Buildzy مطور"],
 captions:["إعداد مساحة العمل • التنقل • الإنتاجية","كتالوج المنتجات • المخزون","الطلبات • العملاء • CRM","استوديو الإطلاق • مصمم المتجر","تكامل التجارة","SEO • ظهور المنتجات • النمو العضوي","التسويق • الحملات • التحويل • النمو","تنفيذ الطلبات • الشحن • الامتثال الضريبي","تكامل الدفع","التحليلات • التقارير • الرؤى • الأداء","الواجهة الأمامية • نطاق مخصص • النشر","API • SDK • Webhooks"]
},
hi:{
 labels:["उपलब्धि प्रमाणपत्र","डिज़ाइन का पूर्वावलोकन प्रस्तुत है","स्टोर","डिज़ाइन पूर्वावलोकन — जारी प्रमाणपत्र नहीं","वातावरण","बनाएँ · अनुकूलित करें · शुरू करें","प्रमाणपत्र डिज़ाइन पूर्वावलोकन","उपलब्धि"],
 titles:["Buildzy कार्यक्षेत्र उत्कृष्टता","Buildzy उत्पाद विशेषज्ञ","Buildzy बिक्री और ग्राहक प्रबंधक","Buildzy स्टोर डिज़ाइनर","Buildzy वाणिज्य एकीकरण विशेषज्ञ","Buildzy खोज इंजन अनुकूलन विशेषज्ञ","Buildzy विकास विपणन विशेषज्ञ","Buildzy ऑर्डर पूर्ति और कर विशेषज्ञ","Buildzy भुगतान एकीकरण विशेषज्ञ","Buildzy विश्लेषण और रिपोर्टिंग विशेषज्ञ","Buildzy फ्रंट एंड परिनियोजन संयोजक","Buildzy डेवलपर"],
 captions:["कार्यक्षेत्र सेटअप • नेविगेशन • उत्पादकता","उत्पाद कैटलॉग • इन्वेंट्री","ऑर्डर • ग्राहक • CRM","लॉन्च स्टूडियो • स्टोर डिज़ाइनर","वाणिज्य एकीकरण","SEO • उत्पाद दृश्यता • जैविक वृद्धि","विपणन • अभियान • रूपांतरण • वृद्धि","ऑर्डर पूर्ति • शिपिंग • कर अनुपालन","भुगतान एकीकरण","विश्लेषण • रिपोर्टिंग • अंतर्दृष्टि • प्रदर्शन","फ्रंट एंड • कस्टम डोमेन • परिनियोजन","API • SDK • Webhooks"]
},
fr:{
 labels:["CERTIFICAT DE RÉUSSITE","Aperçu du design présenté à","Boutique","APERÇU DU DESIGN — CERTIFICAT NON DÉLIVRÉ","ENVIRONNEMENT","CRÉER · PERSONNALISER · LANCER","Aperçu du design du certificat","Réussite"],
 titles:["Buildzy — Excellence de l’espace de travail","Buildzy — Maîtrise des produits","Buildzy — Gestion des ventes et des clients","Buildzy — Conception de boutique","Buildzy — Spécialiste de l’intégration commerciale","Buildzy — Spécialiste du référencement","Buildzy — Spécialiste du marketing de croissance","Buildzy — Spécialiste de l’exécution des commandes et de la fiscalité","Buildzy — Spécialiste de l’intégration des paiements","Buildzy — Spécialiste de l’analyse et des rapports","Buildzy — Connecteur de déploiement frontal","Buildzy — Développeur"],
 captions:["Configuration de l’espace • Navigation • Productivité","Catalogue produits • Stocks","Commandes • Clients • CRM","Studio de lancement • Conception de boutique","Intégration commerciale","SEO • Visibilité des produits • Croissance organique","Marketing • Campagnes • Conversion • Croissance","Exécution des commandes • Expédition • Conformité fiscale","Intégration des paiements","Analyse • Rapports • Informations • Performance","Interface • Domaine personnalisé • Déploiement","API • SDK • Webhooks"]
},
es:{
 labels:["CERTIFICADO DE LOGRO","Vista previa del diseño presentada a","Tienda","VISTA PREVIA DEL DISEÑO — CERTIFICADO NO EMITIDO","ENTORNO","CREAR · PERSONALIZAR · LANZAR","Vista previa del diseño del certificado","Logro"],
 titles:["Buildzy — Excelencia del espacio de trabajo","Buildzy — Dominio de productos","Buildzy — Gestión de ventas y clientes","Buildzy — Diseño de tiendas","Buildzy — Especialista en integración comercial","Buildzy — Especialista en optimización de buscadores","Buildzy — Especialista en marketing de crecimiento","Buildzy — Especialista en cumplimiento de pedidos e impuestos","Buildzy — Especialista en integración de pagos","Buildzy — Especialista en análisis e informes","Buildzy — Conector de despliegue de interfaz","Buildzy — Desarrollador"],
 captions:["Configuración del espacio • Navegación • Productividad","Catálogo de productos • Inventario","Pedidos • Clientes • CRM","Estudio de lanzamiento • Diseño de tiendas","Integración comercial","SEO • Visibilidad de productos • Crecimiento orgánico","Marketing • Campañas • Conversión • Crecimiento","Cumplimiento de pedidos • Envíos • Cumplimiento fiscal","Integración de pagos","Análisis • Informes • Información • Rendimiento","Interfaz • Dominio personalizado • Despliegue","API • SDK • Webhooks"]
},
zh:{
 labels:["成就证书","设计预览呈予","店铺","设计预览 — 非正式签发证书","环境","构建 · 定制 · 发布","证书设计预览","成就"],
 titles:["Buildzy 工作空间卓越成就","Buildzy 商品管理专家","Buildzy 销售与客户管理专家","Buildzy 店铺设计师","Buildzy 商务集成专家","Buildzy 搜索引擎优化专家","Buildzy 增长营销专家","Buildzy 履约与税务专家","Buildzy 支付集成专家","Buildzy 分析与报告专家","Buildzy 前端部署连接专家","Buildzy 开发者"],
 captions:["工作空间设置 • 导航 • 生产力","商品目录 • 库存","订单 • 客户 • CRM","上线工作室 • 店铺设计","商务集成","SEO • 商品可见性 • 自然增长","营销 • 活动 • 转化 • 增长","履约 • 配送 • 税务合规","支付集成","分析 • 报告 • 洞察 • 性能","前端 • 自定义域名 • 部署","API • SDK • Webhooks"]
}
};
const labelKeys=["heading","presentedTo","store","previewNotice","environment","tagline","previewLabel","achievement"];
export function certificateLocale(language=defaultCertificateLanguage){
 const lang=requireCertificateLanguage(language),entry=data[lang];
 return {language:lang,dir:certificateDirection(lang),...Object.fromEntries(labelKeys.map((k,i)=>[k,entry.labels[i]])),titles:Object.fromEntries(policyIds.map((id,i)=>[id,entry.titles[i]])),captions:Object.fromEntries(policyIds.map((id,i)=>[id,entry.captions[i]]))};
}

// Issued document text is distinct from preview text. Never remove the test label.
const issuedLabels={
 en:["Presented to","Issued by Buildzy","Certificate ID","Issue date","TEST CERTIFICATE — NOT VALID FOR PRODUCTION","Buildzy-issued achievement; no third-party endorsement implied.","Print / Save as PDF"],
 ur:["پیش کیا جاتا ہے","Buildzy کی جانب سے جاری کردہ","سرٹیفکیٹ ID","تاریخ اجرا","ٹیسٹ سرٹیفکیٹ — پروڈکشن کے لیے درست نہیں","Buildzy کی جاری کردہ کامیابی؛ کسی تیسرے فریق کی توثیق مراد نہیں۔","پرنٹ / PDF محفوظ کریں"],
 ar:["تُمنح إلى","صادرة عن Buildzy","معرّف الشهادة","تاريخ الإصدار","شهادة اختبار — غير صالحة للإنتاج","إنجاز صادر عن Buildzy؛ لا يعني اعتماداً من طرف ثالث.","طباعة / حفظ PDF"],
 hi:["प्रदान किया जाता है","Buildzy द्वारा जारी","प्रमाणपत्र ID","जारी करने की तारीख","परीक्षण प्रमाणपत्र — प्रोडक्शन के लिए मान्य नहीं","Buildzy द्वारा जारी उपलब्धि; तीसरे पक्ष का समर्थन न समझें।","प्रिंट / PDF सहेजें"],
 fr:["Décerné à","Délivré par Buildzy","Identifiant du certificat","Date de délivrance","CERTIFICAT DE TEST — NON VALABLE EN PRODUCTION","Réussite reconnue par Buildzy, sans approbation d’un tiers.","Imprimer / enregistrer en PDF"],
 es:["Otorgado a","Emitido por Buildzy","ID del certificado","Fecha de emisión","CERTIFICADO DE PRUEBA — NO VÁLIDO EN PRODUCCIÓN","Logro reconocido por Buildzy, sin respaldo de terceros.","Imprimir / guardar en PDF"],
 zh:["授予","由 Buildzy 签发","证书编号","签发日期","测试证书 — 不适用于生产环境","由 Buildzy 签发的成就证书，不代表第三方认可。","打印 / 保存为 PDF"]
};
export function issuedCertificateLocale(language=defaultCertificateLanguage){
 const locale=certificateLocale(language);
 const keys=["awardedTo","issuedBy","certificateId","issueDate","testNotice","endorsementNotice","print"];
 return {...locale,...Object.fromEntries(keys.map((k,i)=>[k,issuedLabels[locale.language][i]]))};
}
