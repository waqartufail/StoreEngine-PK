// Authored translations for the new Plans manual. Stable English text identifies each slot.
const langs=["en","ur","roman","ar","hi","fr","es","zh"];
const rows=[
  [
    "Open Overview → Plans and explore package cards using hover or tap.",
    "Overview → Plans کھولیں اور ہوور یا ٹیپ سے پیکیج کارڈز دیکھیں۔",
    "Overview → Plans kholein aur hover ya tap se package cards dekhein.",
    "افتح Overview → Plans واستكشف بطاقات الباقات بالتمرير أو النقر.",
    "Overview → Plans खोलें और होवर या टैप करके पैकेज कार्ड देखें।",
    "Ouvrez Overview → Plans et explorez les cartes des forfaits au survol ou au toucher.",
    "Abra Overview → Plans y explore las tarjetas de los planes al pasar el cursor o tocar.",
    "打开 Overview → Plans，通过悬停或轻触查看套餐卡片。"
  ],
  [
    "Compare included features, excluded features and current promotional prices.",
    "شامل اور غیر شامل خصوصیات اور موجودہ تشہیری قیمتوں کا موازنہ کریں۔",
    "Included aur not included features aur current promotional prices compare karein.",
    "قارن الميزات المشمولة وغير المشمولة والأسعار الترويجية الحالية.",
    "शामिल और शामिल न होने वाली सुविधाओं तथा वर्तमान प्रचार कीमतों की तुलना करें।",
    "Comparez les fonctionnalités incluses, exclues et les tarifs promotionnels actuels.",
    "Compare las funciones incluidas, excluidas y los precios promocionales actuales.",
    "比较包含及不包含的功能与当前促销价格。"
  ],
  [
    "Review payment eligibility before checkout; no purchase is required for learning.",
    "چیک آؤٹ سے پہلے ادائیگی کی اہلیت دیکھیں؛ سیکھنے کے لیے خریداری ضروری نہیں۔",
    "Checkout se pehle payment eligibility check karein; learning ke liye purchase zaroori nahi.",
    "راجع أهلية الدفع قبل إتمام الشراء؛ لا يلزم الشراء للتعلم.",
    "चेकआउट से पहले भुगतान पात्रता देखें; सीखने के लिए खरीदारी आवश्यक नहीं है।",
    "Vérifiez l’éligibilité au paiement avant le règlement ; aucun achat n’est requis pour apprendre.",
    "Revise la elegibilidad de pago antes de finalizar; no es necesario comprar para aprender.",
    "结账前检查付款资格；学习无需购买。"
  ],
  [
    "Identify available packages and distinguish configured plans from unconfigured previews.",
    "دستیاب پیکیجز شناخت کریں اور ترتیب شدہ پلانز کو غیر ترتیب شدہ پیش نظاروں سے الگ سمجھیں۔",
    "Available packages pehchanein aur configured plans ko unconfigured previews se alag samjhein.",
    "حدد الباقات المتاحة وميّز الخطط المهيأة عن المعاينات غير المهيأة.",
    "उपलब्ध पैकेज पहचानें और कॉन्फ़िगर किए गए प्लान को बिना कॉन्फ़िगरेशन वाले पूर्वावलोकन से अलग समझें।",
    "Identifiez les forfaits disponibles et distinguez les offres configurées des aperçus non configurés.",
    "Identifique los paquetes disponibles y distinga los planes configurados de las vistas previas sin configurar.",
    "识别可用套餐，并区分已配置的套餐与未配置的预览。"
  ],
  [
    "Explain permission differences and distinguish regular prices from active offers.",
    "اجازتوں کے فرق کی وضاحت کریں اور معمول کی قیمتوں کو فعال آفرز سے الگ سمجھیں۔",
    "Permission differences samjhein aur regular prices ko active offers se alag pehchanein.",
    "اشرح اختلافات الصلاحيات وميّز الأسعار العادية عن العروض النشطة.",
    "अनुमतियों के अंतर समझाएँ और नियमित कीमतों को सक्रिय ऑफ़र से अलग पहचानें।",
    "Expliquez les différences d’accès et distinguez les prix habituels des offres actives.",
    "Explique las diferencias de permisos y distinga los precios habituales de las ofertas activas.",
    "说明权限差异，并区分常规价格与有效优惠。"
  ],
  [
    "Review renewal restrictions and payment steps without creating a live transaction.",
    "لائیو ٹرانزیکشن بنائے بغیر تجدید کی پابندیاں اور ادائیگی کے مراحل دیکھیں۔",
    "Live transaction banaye baghair renewal restrictions aur payment steps review karein.",
    "راجع قيود التجديد وخطوات الدفع دون إنشاء معاملة فعلية.",
    "लाइव लेनदेन बनाए बिना नवीनीकरण प्रतिबंध और भुगतान चरणों की समीक्षा करें।",
    "Examinez les restrictions de renouvellement et les étapes de paiement sans créer de transaction réelle.",
    "Revise las restricciones de renovación y los pasos de pago sin crear una transacción real.",
    "查看续订限制和付款步骤，不创建真实交易。"
  ]
];
const byEnglish=new Map(rows.map(row=>[row[0],Object.fromEntries(langs.map((lang,i)=>[lang,row[i]]))]));
export function planGuideLocale(en,lang){return byEnglish.get(en)?.[lang]||null;}
