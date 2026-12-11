// Offline Product Addition field instructions. Exact English source keys; language order ur/ar/hi/fr/es/zh.
const langs=['ur','ar','hi','fr','es','zh'];
const rows=new Map(([
 [
  "Open Admin → Product Addition. Use Add a product for a new item.",
  "ایڈمن میں Product Addition کھولیں۔ نئی چیز کے لیے Add a product استعمال کریں۔",
  "افتح Admin ← Product Addition. استخدم Add a product لإضافة عنصر جديد.",
  "Admin → Product Addition खोलें। नए आइटम के लिए Add a product उपयोग करें।",
  "Ouvrez Admin → Product Addition. Utilisez Add a product pour un nouvel article.",
  "Abre Admin → Product Addition. Usa Add a product para un artículo nuevo.",
  "打开 Admin → Product Addition。使用 Add a product 新增商品。"
 ],
 [
  "Enter the required name, up to 160 characters.",
  "ضروری نام درج کریں، زیادہ سے زیادہ 160 حروف۔",
  "أدخل الاسم المطلوب، بحد أقصى 160 حرفًا.",
  "अनिवार्य नाम दर्ज करें, अधिकतम 160 वर्ण।",
  "Saisissez le nom obligatoire, limité à 160 caractères.",
  "Introduce el nombre obligatorio, hasta 160 caracteres.",
  "输入必填名称，最多160个字符。"
 ],
 [
  "Enter the short description. Use Product Details for full formatted content.",
  "مختصر تفصیل درج کریں۔ مکمل فارمیٹ شدہ مواد کے لیے Product Details استعمال کریں۔",
  "أدخل الوصف المختصر. استخدم Product Details للمحتوى الكامل المنسق.",
  "संक्षिप्त विवरण दर्ज करें। पूर्ण फ़ॉर्मेट किए गए विवरण के लिए Product Details उपयोग करें।",
  "Saisissez la description courte. Utilisez Product Details pour le contenu complet mis en forme.",
  "Introduce la descripción breve. Usa Product Details para el contenido completo con formato.",
  "输入简短描述。完整格式化内容请使用 Product Details。"
 ],
 [
  "Enter one or more categories separated by commas.",
  "ایک یا زیادہ زمرے کاما سے الگ کرکے درج کریں۔",
  "أدخل فئة واحدة أو أكثر مفصولة بفواصل.",
  "एक या अधिक श्रेणियाँ कॉमा से अलग करके दर्ज करें।",
  "Saisissez une ou plusieurs catégories séparées par des virgules.",
  "Introduce una o varias categorías separadas por comas.",
  "输入一个或多个类别，以逗号分隔。"
 ],
 [
  "Enter available units. Variant stock is summed automatically; bundle stock is calculated from components.",
  "دستیاب یونٹس درج کریں۔ ویریئنٹس کا اسٹاک خود جمع ہوتا ہے؛ بنڈل کا اسٹاک اجزا سے شمار ہوتا ہے۔",
  "أدخل الوحدات المتاحة. يُجمع مخزون المتغيرات تلقائيًا ويُحسب مخزون الحزمة من مكوناتها.",
  "उपलब्ध इकाइयाँ दर्ज करें। वेरिएंट स्टॉक स्वतः जुड़ता है; बंडल स्टॉक घटकों से गणना होता है।",
  "Saisissez les unités disponibles. Les stocks des variantes sont additionnés automatiquement ; celui du lot est calculé à partir des composants.",
  "Introduce las unidades disponibles. El stock de variantes se suma automáticamente; el del paquete se calcula a partir de sus componentes.",
  "输入可用数量。规格库存自动汇总，组合商品库存按组件计算。"
 ],
 [
  "Enter your product reference, up to 80 characters.",
  "اپنا پروڈکٹ ریفرنس درج کریں، زیادہ سے زیادہ 80 حروف۔",
  "أدخل مرجع المنتج، بحد أقصى 80 حرفًا.",
  "उत्पाद संदर्भ दर्ज करें, अधिकतम 80 वर्ण।",
  "Saisissez votre référence produit, limitée à 80 caractères.",
  "Introduce la referencia del producto, hasta 80 caracteres.",
  "输入商品参考编号，最多80个字符。"
 ],
 [
  "Enter the selling price greater than zero.",
  "فروخت کی قیمت صفر سے زیادہ درج کریں۔",
  "أدخل سعر البيع أكبر من الصفر.",
  "बिक्री मूल्य शून्य से अधिक दर्ज करें।",
  "Saisissez un prix de vente supérieur à zéro.",
  "Introduce un precio de venta superior a cero.",
  "输入大于零的销售价格。"
 ],
 [
  "Enter the purchase or production cost, zero or greater.",
  "خرید یا پیداواری لاگت صفر یا اس سے زیادہ درج کریں۔",
  "أدخل تكلفة الشراء أو الإنتاج، صفرًا أو أكثر.",
  "खरीद या उत्पादन लागत शून्य या अधिक दर्ज करें।",
  "Saisissez le coût d’achat ou de production, positif ou nul.",
  "Introduce el coste de compra o producción, igual o superior a cero.",
  "输入大于或等于零的采购或生产成本。"
 ],
 [
  "Enter a whole number at which positive remaining stock is considered low.",
  "وہ صحیح عدد درج کریں جس کی حد پر باقی مثبت اسٹاک کم سمجھا جائے۔",
  "أدخل عددًا صحيحًا يمثل الحد الذي يُعتبر عنده المخزون المتبقي الموجب منخفضًا.",
  "वह पूर्णांक दर्ज करें जिस सीमा पर शेष धनात्मक स्टॉक कम माना जाए।",
  "Saisissez un nombre entier définissant le seuil auquel le stock restant positif est considéré comme faible.",
  "Introduce un número entero que defina el umbral de stock restante positivo considerado bajo.",
  "输入整数阈值，剩余正库存达到该阈值时视为低库存。"
 ],
 [
  "Review selling price minus applicable promotion and cost, before other expenses.",
  "دیگر اخراجات سے پہلے فروخت کی قیمت میں سے متعلقہ رعایت اور لاگت منہا کرکے جائزہ لیں۔",
  "راجع سعر البيع مطروحًا منه الخصم المنطبق والتكلفة، قبل المصروفات الأخرى.",
  "अन्य खर्चों से पहले बिक्री मूल्य में से लागू छूट और लागत घटाकर देखें।",
  "Examinez le prix de vente diminué de la promotion applicable et du coût, avant les autres dépenses.",
  "Revisa el precio de venta menos la promoción aplicable y el coste, antes de otros gastos.",
  "检查销售价格减去适用促销折扣及成本后的金额，不含其他费用。"
 ],
 [
  "Enter actual contents; leave blank if not applicable. Pieces require whole numbers.",
  "اصل مقدار درج کریں؛ غیر متعلقہ ہو تو خالی چھوڑیں۔ عددی اشیا کے لیے صحیح اعداد لازم ہیں۔",
  "أدخل المحتوى الفعلي؛ اتركه فارغًا إن لم ينطبق. عدد القطع يجب أن يكون صحيحًا.",
  "वास्तविक मात्रा दर्ज करें; लागू न होने पर खाली छोड़ें। पीस के लिए पूर्णांक आवश्यक हैं।",
  "Saisissez le contenu réel ; laissez vide si non applicable. Les pièces exigent un nombre entier.",
  "Introduce el contenido real; deja vacío si no aplica. Las piezas requieren números enteros.",
  "输入实际净含量；不适用则留空。件数必须为整数。"
 ],
 [
  "Select g, ml or pcs according to the product.",
  "پروڈکٹ کے مطابق g، ml یا pcs منتخب کریں۔",
  "اختر g أو ml أو pcs حسب المنتج.",
  "उत्पाद के अनुसार g, ml या pcs चुनें।",
  "Choisissez g, ml ou pcs selon le produit.",
  "Selecciona g, ml o pcs según el producto.",
  "根据商品选择 g、ml 或 pcs。"
 ],
 [
  "Enter weight including packaging in kilograms, minimum 0.001.",
  "پیکنگ سمیت وزن کلوگرام میں درج کریں، کم از کم 0.001۔",
  "أدخل الوزن مع التغليف بالكيلوغرام، بحد أدنى 0.001.",
  "पैकेजिंग सहित वजन किलोग्राम में दर्ज करें, न्यूनतम 0.001।",
  "Saisissez le poids avec emballage en kilogrammes, au minimum 0,001.",
  "Introduce el peso con embalaje en kilogramos, mínimo 0,001.",
  "输入包含包装的公斤重量，最小0.001。"
 ],
 [
  "Enter the product shipping fee, zero or greater. Checkout shipping rules determine final charges.",
  "پروڈکٹ شپنگ فیس صفر یا زیادہ درج کریں۔ آخری چارج چیک آؤٹ کے شپنگ قواعد طے کریں گے۔",
  "أدخل رسوم شحن المنتج، صفرًا أو أكثر. تحدد قواعد الشحن عند الدفع الرسوم النهائية.",
  "उत्पाद शिपिंग शुल्क शून्य या अधिक दर्ज करें। चेकआउट शिपिंग नियम अंतिम शुल्क तय करते हैं।",
  "Saisissez les frais de livraison du produit, positifs ou nuls. Les règles de livraison du paiement déterminent les frais finaux.",
  "Introduce el coste de envío del producto, igual o superior a cero. Las reglas de envío del checkout determinan el importe final.",
  "输入大于或等于零的商品运费。最终费用由结账配送规则决定。"
 ],
 [
  "For non-bundle items, use variants when customers need to choose an option. All variants share the product price.",
  "غیر بنڈل اشیا میں صارف کے انتخاب کے لیے ویریئنٹس استعمال کریں۔ تمام ویریئنٹس کی قیمت مشترک ہے۔",
  "للمنتجات غير المجمعة، استخدم المتغيرات عندما يحتاج العميل إلى اختيار خيار. جميع المتغيرات تشترك في سعر المنتج.",
  "गैर-बंडल आइटम में ग्राहक विकल्प के लिए वेरिएंट उपयोग करें। सभी वेरिएंट का उत्पाद मूल्य समान है।",
  "Pour les articles hors lot, utilisez des variantes si le client doit choisir une option. Toutes partagent le prix du produit.",
  "En artículos que no son paquetes, usa variantes si el cliente necesita elegir una opción. Todas comparten el precio del producto.",
  "非组合商品需要客户选择时使用规格。所有规格共享商品价格。"
 ],
 [
  "Enter the option name, up to 80 characters, or leave blank for a generic selector.",
  "آپشن کا نام زیادہ سے زیادہ 80 حروف میں درج کریں، یا عمومی سلیکٹر کے لیے خالی چھوڑیں۔",
  "أدخل اسم الخيار بحد أقصى 80 حرفًا، أو اتركه فارغًا لمحدد عام.",
  "विकल्प का नाम अधिकतम 80 वर्णों में दर्ज करें या सामान्य चयनकर्ता के लिए खाली छोड़ें।",
  "Saisissez le nom de l’option, limité à 80 caractères, ou laissez vide pour un sélecteur générique.",
  "Introduce el nombre de la opción, hasta 80 caracteres, o déjalo vacío para un selector genérico.",
  "输入选项名称，最多80个字符；通用选择器可留空。"
 ],
 [
  "Enter the initial prompt, up to 120 characters.",
  "ابتدائی ہدایت درج کریں، زیادہ سے زیادہ 120 حروف۔",
  "أدخل النص الإرشادي الأولي، بحد أقصى 120 حرفًا.",
  "प्रारंभिक संकेत दर्ज करें, अधिकतम 120 वर्ण।",
  "Saisissez l’invite initiale, limitée à 120 caractères.",
  "Introduce el mensaje inicial, hasta 120 caracteres.",
  "输入初始提示，最多120个字符。"
 ],
 [
  "Press Add variant to create each row, up to 100 variants.",
  "ہر قطار کے لیے Add variant دبائیں، زیادہ سے زیادہ 100 ویریئنٹس۔",
  "اضغط Add variant لإنشاء كل صف، حتى 100 متغير.",
  "हर पंक्ति बनाने के लिए Add variant दबाएँ, अधिकतम 100 वेरिएंट।",
  "Cliquez sur Add variant pour créer chaque ligne, jusqu’à 100 variantes.",
  "Pulsa Add variant para crear cada fila, hasta 100 variantes.",
  "点击 Add variant 新建每一行，最多100个规格。"
 ],
 [
  "Enter the option value in the row.",
  "قطار میں آپشن کی قدر درج کریں۔",
  "أدخل قيمة الخيار في الصف.",
  "पंक्ति में विकल्प का मान दर्ज करें।",
  "Saisissez la valeur de l’option dans la ligne.",
  "Introduce el valor de la opción en la fila.",
  "在行中输入选项值。"
 ],
 [
  "Enter the variant reference.",
  "ویریئنٹ ریفرنس درج کریں۔",
  "أدخل مرجع المتغير.",
  "वेरिएंट संदर्भ दर्ज करें।",
  "Saisissez la référence de la variante.",
  "Introduce la referencia de la variante.",
  "输入规格参考编号。"
 ],
 [
  "Enter nonnegative stock for each variant. Total product stock is the sum.",
  "ہر ویریئنٹ کا غیر منفی اسٹاک درج کریں۔ پروڈکٹ کا مجموعی اسٹاک ان کا حاصل جمع ہے۔",
  "أدخل مخزونًا غير سالب لكل متغير. إجمالي مخزون المنتج هو مجموعها.",
  "प्रत्येक वेरिएंट का गैर-ऋणात्मक स्टॉक दर्ज करें। कुल उत्पाद स्टॉक इनका योग है।",
  "Saisissez un stock non négatif pour chaque variante. Le stock total du produit est leur somme.",
  "Introduce stock no negativo para cada variante. El stock total del producto es la suma.",
  "输入各规格非负库存，商品总库存为其总和。"
 ],
 [
  "Remove an unwanted variant row before saving. Review the resulting total stock.",
  "محفوظ کرنے سے پہلے غیر مطلوب ویریئنٹ قطار ہٹائیں اور نیا مجموعی اسٹاک دیکھیں۔",
  "احذف صف المتغير غير المطلوب قبل الحفظ وراجع إجمالي المخزون الناتج.",
  "सहेजने से पहले अनचाही वेरिएंट पंक्ति हटाएँ और नया कुल स्टॉक देखें।",
  "Supprimez une ligne de variante indésirable avant d’enregistrer et vérifiez le stock total obtenu.",
  "Elimina una fila de variante no deseada antes de guardar y revisa el stock total resultante.",
  "保存前移除不需要的规格行，并检查调整后的总库存。"
 ],
 [
  "Paste a direct public HTTPS image address; wait for a valid preview.",
  "براہ راست عوامی HTTPS تصویر کا پتہ پیسٹ کریں اور درست پیش منظر کا انتظار کریں۔",
  "ألصق عنوان صورة HTTPS عامًا ومباشرًا وانتظر معاينة صالحة.",
  "सीधा सार्वजनिक HTTPS चित्र पता पेस्ट करें और सही पूर्वावलोकन की प्रतीक्षा करें।",
  "Collez une adresse d’image HTTPS publique directe et attendez un aperçu valide.",
  "Pega una dirección pública directa HTTPS de imagen y espera una vista previa válida.",
  "粘贴公开的 HTTPS 图片直链，等待有效预览。"
 ],
 [
  "Choose a JPEG, PNG or WebP file and wait until preparation finishes.",
  "JPEG، PNG یا WebP فائل منتخب کریں اور تیاری مکمل ہونے دیں۔",
  "اختر ملف JPEG أو PNG أو WebP وانتظر انتهاء التجهيز.",
  "JPEG, PNG या WebP फ़ाइल चुनें और तैयारी पूरी होने दें।",
  "Choisissez un fichier JPEG, PNG ou WebP et attendez la fin de la préparation.",
  "Selecciona un archivo JPEG, PNG o WebP y espera a que termine la preparación.",
  "选择 JPEG、PNG 或 WebP 文件，等待准备完成。"
 ],
 [
  "Inspect the preview. Use Remove cover photo to clear it if needed.",
  "پیش منظر دیکھیں۔ ضرورت ہو تو Remove cover photo سے تصویر ہٹائیں۔",
  "افحص المعاينة. استخدم Remove cover photo لإزالتها عند الحاجة.",
  "पूर्वावलोकन देखें। आवश्यकता पर Remove cover photo से हटाएँ।",
  "Inspectez l’aperçu. Utilisez Remove cover photo pour l’effacer si nécessaire.",
  "Inspecciona la vista previa. Usa Remove cover photo para quitarla si es necesario.",
  "检查预览。如需清除，使用 Remove cover photo。"
 ],
 [
  "Check to publish, uncheck to hide. A scheduled future date delays publication.",
  "شائع کرنے کے لیے نشان لگائیں، چھپانے کے لیے ہٹائیں۔ مستقبل کی مقررہ تاریخ اشاعت مؤخر کرتی ہے۔",
  "حدد للنشر وألغ التحديد للإخفاء. يؤخر التاريخ المستقبلي المجدول النشر.",
  "प्रकाशित करने के लिए चेक करें, छिपाने के लिए अनचेक करें। भविष्य की निर्धारित तारीख प्रकाशन टालती है।",
  "Cochez pour publier, décochez pour masquer. Une date future programmée retarde la publication.",
  "Marca para publicar, desmarca para ocultar. Una fecha futura programada retrasa la publicación.",
  "勾选发布，取消勾选隐藏。未来的计划日期会延迟发布。"
 ],
 [
  "Press Save product after required fields and image processing are complete. Check for Product saved.",
  "ضروری خانے اور تصویر کی تیاری مکمل ہونے پر Save product دبائیں۔ Product saved پیغام دیکھیں۔",
  "اضغط Save product بعد اكتمال الحقول المطلوبة ومعالجة الصور. تحقق من رسالة Product saved.",
  "अनिवार्य फ़ील्ड और चित्र प्रोसेसिंग पूरी होने पर Save product दबाएँ। Product saved संदेश देखें।",
  "Cliquez sur Save product après avoir rempli les champs requis et traité les images. Vérifiez le message Product saved.",
  "Pulsa Save product cuando estén completos los campos obligatorios y el procesamiento de imágenes. Comprueba Product saved.",
  "必填字段及图片处理完成后点击 Save product，确认出现 Product saved。"
 ],
 [
  "When editing an existing product, use Cancel editing to discard unsaved form changes.",
  "موجودہ پروڈکٹ کی ترمیم میں غیر محفوظ تبدیلیاں رد کرنے کے لیے Cancel editing استعمال کریں۔",
  "عند تعديل منتج موجود، استخدم Cancel editing للتخلي عن التغييرات غير المحفوظة.",
  "मौजूदा उत्पाद संपादित करते समय असहेजे बदलाव त्यागने के लिए Cancel editing उपयोग करें।",
  "Lors de la modification d’un produit existant, utilisez Cancel editing pour abandonner les changements non enregistrés.",
  "Al editar un producto existente, usa Cancel editing para descartar cambios sin guardar.",
  "编辑现有商品时，使用 Cancel editing 放弃未保存的更改。"
 ],
 [
  "Open the storefront and check category, price, image, stock and options.",
  "اسٹور فرنٹ کھول کر زمرہ، قیمت، تصویر، اسٹاک اور آپشنز دیکھیں۔",
  "افتح واجهة المتجر وتحقق من الفئة والسعر والصورة والمخزون والخيارات.",
  "स्टोरफ्रंट खोलकर श्रेणी, मूल्य, चित्र, स्टॉक और विकल्प जाँचें।",
  "Ouvrez la boutique et vérifiez la catégorie, le prix, l’image, le stock et les options.",
  "Abre la tienda y comprueba categoría, precio, imagen, stock y opciones.",
  "打开店铺，检查类别、价格、图片、库存和选项。"
 ],
 [
  "Press Generate barcode to create a unique BZ-prefixed product code.",
  "BZ سے شروع ہونے والا منفرد کوڈ بنانے کے لیے Generate barcode دبائیں۔",
  "اضغط Generate barcode لإنشاء رمز منتج فريد يبدأ بـ BZ.",
  "BZ से शुरू होने वाला अद्वितीय उत्पाद कोड बनाने के लिए Generate barcode दबाएँ।",
  "Cliquez sur Generate barcode pour créer un code produit unique préfixé par BZ.",
  "Pulsa Generate barcode para crear un código de producto único con prefijo BZ.",
  "点击 Generate barcode 生成以 BZ 开头的唯一商品编码。"
 ],
 [
  "When the barcode preview appears, press Print barcode and allow the print window.",
  "بارکوڈ پیش منظر آنے پر Print barcode دبائیں اور پرنٹ ونڈو کی اجازت دیں۔",
  "عند ظهور معاينة الباركود اضغط Print barcode واسمح بفتح نافذة الطباعة.",
  "बारकोड पूर्वावलोकन आने पर Print barcode दबाएँ और प्रिंट विंडो की अनुमति दें।",
  "Lorsque l’aperçu du code-barres apparaît, cliquez sur Print barcode et autorisez la fenêtre d’impression.",
  "Cuando aparezca la vista previa del código de barras, pulsa Print barcode y permite la ventana de impresión.",
  "条码预览出现后点击 Print barcode，允许打开打印窗口。"
 ],
 [
  "Choose Physical product for tangible stock and shipping.",
  "مادی اسٹاک اور شپنگ کے لیے Physical product منتخب کریں۔",
  "اختر Physical product للمخزون المادي والشحن.",
  "भौतिक स्टॉक और शिपिंग के लिए Physical product चुनें।",
  "Choisissez Physical product pour les articles physiques à stocker et expédier.",
  "Selecciona Physical product para existencias físicas y envío.",
  "实体库存及配送商品请选择 Physical product。"
 ],
 [
  "Choose Digital product for online-payment-only sales; deliver file or access manually after payment verification. No shipping charge.",
  "صرف آن لائن ادائیگی والی فروخت کے لیے Digital product منتخب کریں؛ ادائیگی کی تصدیق کے بعد فائل یا رسائی دستی فراہم کریں۔ شپنگ فیس نہیں۔",
  "اختر Digital product للمبيعات بالدفع الإلكتروني فقط؛ سلّم الملف أو الوصول يدويًا بعد التحقق من الدفع. لا رسوم شحن.",
  "केवल ऑनलाइन भुगतान वाली बिक्री के लिए Digital product चुनें; भुगतान सत्यापन के बाद फ़ाइल या पहुँच मैन्युअल रूप से दें। शिपिंग शुल्क नहीं।",
  "Choisissez Digital product pour les ventes exclusivement payées en ligne ; livrez manuellement le fichier ou l’accès après vérification du paiement. Pas de frais de livraison.",
  "Selecciona Digital product para ventas solo con pago en línea; entrega manualmente el archivo o acceso tras verificar el pago. Sin gastos de envío.",
  "仅支持在线付款的销售请选择 Digital product；付款核实后手动交付文件或访问权限。无运费。"
 ],
 [
  "Choose Product bundle to combine physical non-variant products. Stock is calculated from components and variants are disabled.",
  "بغیر ویریئنٹ والی مادی مصنوعات ملانے کے لیے Product bundle منتخب کریں۔ اسٹاک اجزا سے شمار ہوتا ہے اور ویریئنٹس غیر فعال ہیں۔",
  "اختر Product bundle للجمع بين منتجات مادية بلا متغيرات. يُحسب المخزون من المكونات وتُعطّل المتغيرات.",
  "गैर-वेरिएंट भौतिक उत्पादों को जोड़ने के लिए Product bundle चुनें। स्टॉक घटकों से गणना होता है और वेरिएंट अक्षम रहते हैं।",
  "Choisissez Product bundle pour combiner des produits physiques sans variantes. Le stock est calculé à partir des composants et les variantes sont désactivées.",
  "Selecciona Product bundle para combinar productos físicos sin variantes. El stock se calcula con los componentes y se desactivan las variantes.",
  "选择 Product bundle 组合无规格的实体商品。库存按组件计算，规格功能禁用。"
 ],
 [
  "Add a component and select an eligible existing product, excluding the current product.",
  "جزو شامل کرکے موجودہ اہل پروڈکٹ منتخب کریں، زیر ترمیم پروڈکٹ کے علاوہ۔",
  "أضف مكونًا واختر منتجًا موجودًا مؤهلًا باستثناء المنتج الحالي.",
  "घटक जोड़ें और वर्तमान उत्पाद को छोड़कर पात्र मौजूदा उत्पाद चुनें।",
  "Ajoutez un composant et sélectionnez un produit existant admissible, hors produit actuel.",
  "Añade un componente y selecciona un producto existente apto, excluido el actual.",
  "添加组件并选择符合条件的现有商品，不包括当前商品。"
 ],
 [
  "Enter 1–100 units per selected component; up to 20 components.",
  "ہر منتخب جزو کی 1–100 یونٹس درج کریں؛ زیادہ سے زیادہ 20 اجزا۔",
  "أدخل 1–100 وحدة لكل مكون مختار؛ حتى 20 مكونًا.",
  "हर चयनित घटक के लिए 1–100 इकाइयाँ दर्ज करें; अधिकतम 20 घटक।",
  "Saisissez 1 à 100 unités par composant sélectionné ; jusqu’à 20 composants.",
  "Introduce 1–100 unidades por componente seleccionado; hasta 20 componentes.",
  "每个选定组件输入1–100件，最多20个组件。"
 ],
 [
  "Remove an unwanted component before saving.",
  "محفوظ کرنے سے پہلے غیر مطلوب جزو ہٹائیں۔",
  "أزل المكون غير المطلوب قبل الحفظ.",
  "सहेजने से पहले अनचाहा घटक हटाएँ।",
  "Supprimez un composant indésirable avant d’enregistrer.",
  "Elimina un componente no deseado antes de guardar.",
  "保存前移除不需要的组件。"
 ],
 [
  "Select local date and time for automatic publication of a published product. Leave blank for no schedule.",
  "شائع شدہ پروڈکٹ کی خودکار اشاعت کے لیے مقامی تاریخ اور وقت منتخب کریں۔ شیڈول نہ ہو تو خالی چھوڑیں۔",
  "اختر التاريخ والوقت المحليين للنشر التلقائي لمنتج محدد للنشر. اتركه فارغًا دون جدولة.",
  "प्रकाशित उत्पाद के स्वतः प्रकाशन के लिए स्थानीय तारीख और समय चुनें। शेड्यूल न हो तो खाली छोड़ें।",
  "Sélectionnez la date et l’heure locales pour la publication automatique d’un produit à publier. Laissez vide sans programmation.",
  "Selecciona fecha y hora locales para publicar automáticamente un producto marcado para publicar. Déjalo vacío si no hay programación.",
  "为已标记发布的商品选择本地日期和时间以自动发布。不安排时间则留空。"
 ],
 [
  "Add a field, then enter Field name and Value. Up to 20 fields; name up to 80 and value up to 1000 characters.",
  "فیلڈ شامل کرکے Field name اور Value درج کریں۔ زیادہ سے زیادہ 20 فیلڈز؛ نام 80 اور قدر 1000 حروف تک۔",
  "أضف حقلًا ثم أدخل Field name وValue. حتى 20 حقلًا؛ الاسم 80 حرفًا والقيمة 1000 حرف كحد أقصى.",
  "फ़ील्ड जोड़ें, फिर Field name और Value दर्ज करें। अधिकतम 20 फ़ील्ड; नाम 80 और मान 1000 वर्ण तक।",
  "Ajoutez un champ puis saisissez Field name et Value. Jusqu’à 20 champs ; nom limité à 80 caractères et valeur à 1000.",
  "Añade un campo e introduce Field name y Value. Hasta 20 campos; nombre de hasta 80 caracteres y valor de hasta 1000.",
  "添加字段后输入 Field name 和 Value。最多20个字段，名称最多80字符，值最多1000字符。"
 ],
 [
  "Remove a custom specification row before saving.",
  "محفوظ کرنے سے پہلے کسٹم تفصیل کی قطار ہٹائیں۔",
  "أزل صف المواصفة المخصصة قبل الحفظ.",
  "सहेजने से पहले कस्टम विनिर्देश की पंक्ति हटाएँ।",
  "Supprimez une ligne de spécification personnalisée avant d’enregistrer.",
  "Elimina una fila de especificación personalizada antes de guardar.",
  "保存前移除自定义规格行。"
 ],
 [
  "Type part of the product name to filter the stock list.",
  "اسٹاک فہرست فلٹر کرنے کے لیے پروڈکٹ نام کا حصہ لکھیں۔",
  "اكتب جزءًا من اسم المنتج لتصفية قائمة المخزون.",
  "स्टॉक सूची फ़िल्टर करने के लिए उत्पाद नाम का भाग लिखें।",
  "Saisissez une partie du nom du produit pour filtrer la liste des stocks.",
  "Escribe parte del nombre del producto para filtrar la lista de existencias.",
  "输入部分商品名称筛选库存列表。"
 ],
 [
  "Select All, In Stock, Out of Stock or Low Stock.",
  "All، In Stock، Out of Stock یا Low Stock منتخب کریں۔",
  "اختر All أو In Stock أو Out of Stock أو Low Stock.",
  "All, In Stock, Out of Stock या Low Stock चुनें।",
  "Sélectionnez All, In Stock, Out of Stock ou Low Stock.",
  "Selecciona All, In Stock, Out of Stock o Low Stock.",
  "选择 All、In Stock、Out of Stock 或 Low Stock。"
 ],
 [
  "Press Clear filters to reset search and stock status.",
  "تلاش اور اسٹاک اسٹیٹس ری سیٹ کرنے کے لیے Clear filters دبائیں۔",
  "اضغط Clear filters لإعادة ضبط البحث وحالة المخزون.",
  "खोज और स्टॉक स्थिति रीसेट करने के लिए Clear filters दबाएँ।",
  "Cliquez sur Clear filters pour réinitialiser la recherche et l’état du stock.",
  "Pulsa Clear filters para restablecer la búsqueda y el estado de existencias.",
  "点击 Clear filters 重置搜索及库存状态。"
 ],
 [
  "Review name, net size, SKU, visibility, schedule, type, profit, price, stock, packed weight, shipping and stock badge when shown.",
  "ظاہر ہونے پر نام، خالص مقدار، SKU، نمائش، شیڈول، قسم، منافع، قیمت، اسٹاک، پیک شدہ وزن، شپنگ اور اسٹاک نشان دیکھیں۔",
  "راجع الاسم والكمية الصافية وSKU والظهور والجدولة والنوع والربح والسعر والمخزون والوزن المعبأ والشحن وشارة المخزون عند عرضها.",
  "दिखने पर नाम, शुद्ध मात्रा, SKU, दृश्यता, शेड्यूल, प्रकार, लाभ, मूल्य, स्टॉक, पैक वजन, शिपिंग और स्टॉक बैज देखें।",
  "Vérifiez le nom, la quantité nette, le SKU, la visibilité, la programmation, le type, le bénéfice, le prix, le stock, le poids emballé, la livraison et l’indicateur de stock affichés.",
  "Revisa nombre, cantidad neta, SKU, visibilidad, programación, tipo, beneficio, precio, stock, peso embalado, envío e indicador de stock cuando se muestren.",
  "查看显示的名称、净含量、SKU、可见性、计划、类型、利润、价格、库存、包装重量、配送及库存标记。"
 ],
 [
  "Select a product row to populate the editor; change fields and save.",
  "ایڈیٹر بھرنے کے لیے پروڈکٹ کی قطار منتخب کریں، خانے بدلیں اور محفوظ کریں۔",
  "اختر صف منتج لتعبئة المحرر؛ عدّل الحقول واحفظ.",
  "संपादक भरने के लिए उत्पाद पंक्ति चुनें; फ़ील्ड बदलें और सहेजें।",
  "Sélectionnez une ligne de produit pour remplir l’éditeur ; modifiez les champs et enregistrez.",
  "Selecciona una fila de producto para rellenar el editor; cambia los campos y guarda.",
  "选择商品行填充编辑器，修改字段并保存。"
 ],
 [
  "Press Remove on the intended product and confirm removal from the catalog.",
  "مطلوبہ پروڈکٹ پر Remove دبائیں اور کیٹلاگ سے ہٹانے کی تصدیق کریں۔",
  "اضغط Remove على المنتج المقصود وأكد إزالته من الكتالوج.",
  "इच्छित उत्पाद पर Remove दबाएँ और कैटलॉग से हटाने की पुष्टि करें।",
  "Cliquez sur Remove pour le produit voulu et confirmez son retrait du catalogue.",
  "Pulsa Remove en el producto deseado y confirma su retirada del catálogo.",
  "对目标商品点击 Remove，并确认从目录中移除。"
 ],
 [
  "Open an existing product and inspect recorded dates, reasons, before/after stock and changes.",
  "موجودہ پروڈکٹ کھول کر درج تاریخیں، وجوہات، پہلے اور بعد کا اسٹاک اور تبدیلیاں دیکھیں۔",
  "افتح منتجًا موجودًا وافحص التواريخ والأسباب والمخزون قبل وبعد والتغييرات المسجلة.",
  "मौजूदा उत्पाद खोलकर दर्ज तारीखें, कारण, पहले और बाद का स्टॉक और बदलाव देखें।",
  "Ouvrez un produit existant et examinez les dates, motifs, stocks avant/après et variations enregistrés.",
  "Abre un producto existente e inspecciona fechas, motivos, stock anterior/posterior y cambios registrados.",
  "打开现有商品，检查记录的日期、原因、变更前后库存及变动量。"
 ],
 [
  "Download the template and retain its column names.",
  "ٹیمپلیٹ ڈاؤن لوڈ کریں اور کالم نام برقرار رکھیں۔",
  "نزّل القالب واحتفظ بأسماء أعمدته.",
  "टेम्पलेट डाउनलोड करें और कॉलम नाम बरकरार रखें।",
  "Téléchargez le modèle et conservez les noms de colonnes.",
  "Descarga la plantilla y conserva los nombres de columnas.",
  "下载模板并保留列名。"
 ],
 [
  "Fill 1–100 new products, maximum 1 MB. CSV does not include images or promotions. Set published=false to keep an item hidden.",
  "1–100 نئی مصنوعات درج کریں، زیادہ سے زیادہ 1 MB۔ CSV میں تصاویر یا پروموشنز شامل نہیں۔ چھپانے کے لیے published=false رکھیں۔",
  "املأ 1–100 منتج جديد، بحد أقصى 1 MB. لا يشمل CSV الصور أو العروض. اضبط published=false لإخفاء العنصر.",
  "1–100 नए उत्पाद भरें, अधिकतम 1 MB। CSV में चित्र या प्रमोशन नहीं हैं। आइटम छिपाने के लिए published=false सेट करें।",
  "Renseignez 1 à 100 nouveaux produits, maximum 1 Mo. Le CSV ne contient ni images ni promotions. Définissez published=false pour masquer un article.",
  "Rellena 1–100 productos nuevos, máximo 1 MB. El CSV no incluye imágenes ni promociones. Define published=false para ocultar un artículo.",
  "填写1–100个新商品，文件最大1 MB。CSV 不包含图片或促销。设置 published=false 隐藏商品。"
 ],
 [
  "Put comma-separated variant names in a single quoted CSV cell, or use exported variant JSON for exact stock.",
  "ویریئنٹ نام کاما سے الگ کرکے ایک quoted CSV سیل میں رکھیں، یا درست اسٹاک کے لیے برآمد شدہ variant JSON استعمال کریں۔",
  "ضع أسماء المتغيرات مفصولة بفواصل في خلية CSV واحدة بين علامتي اقتباس، أو استخدم JSON المتغيرات المصدّر للمخزون الدقيق.",
  "वेरिएंट नाम कॉमा से अलग करके एक उद्धृत CSV सेल में रखें, या सटीक स्टॉक के लिए निर्यातित वेरिएंट JSON उपयोग करें।",
  "Placez les noms des variantes séparés par des virgules dans une cellule CSV entre guillemets, ou utilisez le JSON des variantes exporté pour le stock exact.",
  "Pon los nombres de variantes separados por comas en una sola celda CSV entre comillas, o usa el JSON de variantes exportado para el stock exacto.",
  "将逗号分隔的规格名称放入一个带引号的 CSV 单元格，或使用导出的规格 JSON 指定准确库存。"
 ],
 [
  "Select the prepared .csv file; choosing alone does not import.",
  "تیار .csv فائل منتخب کریں؛ صرف منتخب کرنے سے درآمد نہیں ہوتی۔",
  "اختر ملف .csv المجهز؛ الاختيار وحده لا يستورد الملف.",
  "तैयार .csv फ़ाइल चुनें; केवल चुनने से आयात नहीं होता।",
  "Sélectionnez le fichier .csv préparé ; la sélection seule ne lance pas l’importation.",
  "Selecciona el archivo .csv preparado; seleccionarlo no importa datos.",
  "选择准备好的 .csv 文件；仅选择不会导入。"
 ],
 [
  "Review the parsed count and allocation details. Named variants split total stock as evenly as possible in listed order.",
  "پڑھی گئی تعداد اور مختص اسٹاک کی تفصیلات دیکھیں۔ نام والے ویریئنٹس مجموعی اسٹاک درج ترتیب میں حتی الامکان برابر تقسیم کرتے ہیں۔",
  "راجع العدد المحلل وتفاصيل التخصيص. تقسم المتغيرات المسماة إجمالي المخزون بالتساوي قدر الإمكان حسب ترتيبها المدرج.",
  "पार्स की गई संख्या और आवंटन विवरण देखें। नामित वेरिएंट कुल स्टॉक सूची क्रम में यथासंभव बराबर बाँटते हैं।",
  "Vérifiez le nombre analysé et les détails d’allocation. Les variantes nommées répartissent le stock total aussi équitablement que possible dans l’ordre indiqué.",
  "Revisa el recuento analizado y la asignación. Las variantes nombradas reparten el stock total lo más equitativamente posible en el orden indicado.",
  "检查解析数量和分配详情。具名规格按列表顺序尽可能平均分配总库存。"
 ],
 [
  "Press Upload CSV when valid rows are ready; imports create new products immediately. Review confirmation and stock list.",
  "درست قطاریں تیار ہوں تو Upload CSV دبائیں؛ درآمد سے فوراً نئی مصنوعات بنتی ہیں۔ تصدیق اور اسٹاک فہرست دیکھیں۔",
  "اضغط Upload CSV عند جاهزية الصفوف الصالحة؛ ينشئ الاستيراد منتجات جديدة فورًا. راجع التأكيد وقائمة المخزون.",
  "मान्य पंक्तियाँ तैयार हों तो Upload CSV दबाएँ; आयात तुरंत नए उत्पाद बनाता है। पुष्टि और स्टॉक सूची देखें।",
  "Cliquez sur Upload CSV lorsque les lignes valides sont prêtes ; l’import crée immédiatement de nouveaux produits. Vérifiez la confirmation et la liste des stocks.",
  "Pulsa Upload CSV cuando estén listas las filas válidas; la importación crea productos nuevos inmediatamente. Revisa la confirmación y el stock.",
  "有效行就绪后点击 Upload CSV；导入立即创建新商品。检查确认信息及库存列表。"
 ],
 [
  "Clear the selected file and parsed preview before choosing a replacement.",
  "متبادل فائل منتخب کرنے سے پہلے منتخب فائل اور تجزیہ شدہ پیش منظر صاف کریں۔",
  "امسح الملف المحدد والمعاينة المحللة قبل اختيار بديل.",
  "बदलाव वाली फ़ाइल चुनने से पहले चयनित फ़ाइल और पार्स किया पूर्वावलोकन साफ़ करें।",
  "Effacez le fichier sélectionné et l’aperçu analysé avant de choisir un remplacement.",
  "Borra el archivo seleccionado y la vista previa analizada antes de elegir otro.",
  "选择替换文件前清除已选文件及解析预览。"
 ],
 [
  "Export existing product records. Keep the file private because it includes cost prices.",
  "موجودہ پروڈکٹ ریکارڈ برآمد کریں۔ لاگت کی قیمتوں کی وجہ سے فائل نجی رکھیں۔",
  "صدّر سجلات المنتجات الحالية. احتفظ بالملف سريًا لأنه يتضمن أسعار التكلفة.",
  "मौजूदा उत्पाद रिकॉर्ड निर्यात करें। फ़ाइल निजी रखें क्योंकि उसमें लागत मूल्य हैं।",
  "Exportez les fiches produits existantes. Gardez le fichier confidentiel car il contient les prix de revient.",
  "Exporta los registros de productos existentes. Mantén el archivo privado porque contiene precios de coste.",
  "导出现有商品记录。文件含成本价，请妥善保密。"
 ],
 [
  "Select specific product checkboxes or use Select / clear all.",
  "مخصوص مصنوعات کے چیک باکس منتخب کریں یا Select / clear all استعمال کریں۔",
  "حدد مربعات المنتجات المعينة أو استخدم Select / clear all.",
  "विशिष्ट उत्पाद चेकबॉक्स चुनें या Select / clear all उपयोग करें।",
  "Cochez les produits voulus ou utilisez Select / clear all.",
  "Marca productos concretos o usa Select / clear all.",
  "勾选指定商品，或使用 Select / clear all。"
 ],
 [
  "Choose Selling price, Cost price, Stock (non-variant only), Category, Low stock threshold or Publication status.",
  "Selling price، Cost price، Stock (صرف بغیر ویریئنٹ)، Category، Low stock threshold یا Publication status منتخب کریں۔",
  "اختر Selling price أو Cost price أو Stock (بلا متغيرات فقط) أو Category أو Low stock threshold أو Publication status.",
  "Selling price, Cost price, Stock (केवल गैर-वेरिएंट), Category, Low stock threshold या Publication status चुनें।",
  "Choisissez Selling price, Cost price, Stock (sans variantes uniquement), Category, Low stock threshold ou Publication status.",
  "Selecciona Selling price, Cost price, Stock (solo sin variantes), Category, Low stock threshold o Publication status.",
  "选择 Selling price、Cost price、Stock（仅无规格商品）、Category、Low stock threshold 或 Publication status。"
 ],
 [
  "Enter the new value, or choose Published/Hidden for publication status.",
  "نئی قدر درج کریں یا اشاعت کے اسٹیٹس کے لیے Published/Hidden منتخب کریں۔",
  "أدخل القيمة الجديدة أو اختر Published/Hidden لحالة النشر.",
  "नया मान दर्ज करें या प्रकाशन स्थिति के लिए Published/Hidden चुनें।",
  "Saisissez la nouvelle valeur ou choisissez Published/Hidden pour l’état de publication.",
  "Introduce el nuevo valor o elige Published/Hidden para el estado de publicación.",
  "输入新值，或为发布状态选择 Published/Hidden。"
 ],
 [
  "Review selection and value, then confirm Apply. Maximum 100 selected records.",
  "انتخاب اور قدر دیکھ کر Apply کی تصدیق کریں۔ زیادہ سے زیادہ 100 منتخب ریکارڈ۔",
  "راجع الاختيار والقيمة ثم أكد Apply. بحد أقصى 100 سجل محدد.",
  "चयन और मान देखकर Apply की पुष्टि करें। अधिकतम 100 चयनित रिकॉर्ड।",
  "Vérifiez la sélection et la valeur, puis confirmez Apply. Maximum 100 enregistrements sélectionnés.",
  "Revisa la selección y el valor, luego confirma Apply. Máximo 100 registros seleccionados.",
  "检查选择及数值，然后确认 Apply。最多选择100条记录。"
 ],
 [
  "Scan with a keyboard-wedge USB/Bluetooth scanner or type the product-level code.",
  "کی بورڈ کی طرح کام کرنے والے USB/Bluetooth اسکینر سے اسکین کریں یا پروڈکٹ کا کوڈ لکھیں۔",
  "امسح بقارئ USB/Bluetooth يعمل كلوحة مفاتيح أو اكتب رمز المنتج.",
  "कीबोर्ड की तरह काम करने वाले USB/Bluetooth स्कैनर से स्कैन करें या उत्पाद कोड टाइप करें।",
  "Scannez avec un lecteur USB/Bluetooth à émulation clavier ou saisissez le code du produit.",
  "Escanea con un lector USB/Bluetooth que emule el teclado o escribe el código de producto.",
  "使用模拟键盘输入的 USB/Bluetooth 扫描器扫描，或输入商品级编码。"
 ],
 [
  "Press Enter or Find product to open the matching editor. If not found, check the code.",
  "متعلقہ ایڈیٹر کھولنے کے لیے Enter یا Find product دبائیں۔ نہ ملے تو کوڈ چیک کریں۔",
  "اضغط Enter أو Find product لفتح المحرر المطابق. إذا لم يُعثر عليه فتحقق من الرمز.",
  "मिलता संपादक खोलने के लिए Enter या Find product दबाएँ। नहीं मिले तो कोड जाँचें।",
  "Appuyez sur Enter ou Find product pour ouvrir l’éditeur correspondant. Si introuvable, vérifiez le code.",
  "Pulsa Enter o Find product para abrir el editor correspondiente. Si no aparece, comprueba el código.",
  "按 Enter 或点击 Find product 打开匹配的编辑器。找不到时检查编码。"
 ]
]).map(([en,...tr])=>[en,tr]));
export function productFieldLocale(en,lang){const i=langs.indexOf(lang);return i<0?null:rows.get(en)?.[i]||null;}
