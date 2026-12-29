// Offline Urdu guide and mandatory criteria, keyed by exact English source.
const rows=new Map([
 [
  "Choose your business type and preview a matching template.",
  "کاروبار کی قسم منتخب کرکے موزوں ٹیمپلیٹ کا پیش منظر دیکھیں۔"
 ],
 [
  "Apply the template, add products, then configure checkout, shipping and payments.",
  "ٹیمپلیٹ لگائیں، مصنوعات شامل کریں، پھر چیک آؤٹ، شپنگ اور ادائیگیاں ترتیب دیں۔"
 ],
 [
  "Preview the storefront on desktop and mobile before publishing.",
  "اشاعت سے پہلے ڈیسک ٹاپ اور موبائل پر اسٹور کا پیش منظر دیکھیں۔"
 ],
 [
  "Preview a template suitable for the business.",
  "کاروبار کے لیے موزوں ٹیمپلیٹ کا پیش منظر دیکھیں۔"
 ],
 [
  "Review template application and dependent product, checkout, shipping and payment setup in a draft.",
  "ڈرافٹ میں ٹیمپلیٹ لگانے اور متعلقہ مصنوعات، چیک آؤٹ، شپنگ اور ادائیگی کی ترتیب دیکھیں۔"
 ],
 [
  "Review desktop and mobile preview before any authorized publication.",
  "مجاز اشاعت سے پہلے ڈیسک ٹاپ اور موبائل پیش منظر دیکھیں۔"
 ],
 [
  "Choose manual or draft order and select a customer.",
  "دستی یا ڈرافٹ آرڈر منتخب کریں اور صارف چنیں۔"
 ],
 [
  "Add products and quantities, review shipping, tax and payment totals.",
  "مصنوعات اور مقداریں شامل کریں؛ شپنگ، ٹیکس اور ادائیگی کی مجموعی رقم دیکھیں۔"
 ],
 [
  "Save the draft or confirm the order; verify inventory and payment status.",
  "ڈرافٹ محفوظ کریں یا آرڈر کی تصدیق کریں؛ اسٹاک اور ادائیگی کی حالت جانچیں۔"
 ],
 [
  "Prepare an authorized draft with the intended customer.",
  "مطلوبہ صارف کے ساتھ مجاز ڈرافٹ تیار کریں۔"
 ],
 [
  "Check line quantities, totals, shipping and tax.",
  "ہر آئٹم کی مقدار، مجموعی رقم، شپنگ اور ٹیکس جانچیں۔"
 ],
 [
  "Review stock and payment effects; confirm only a genuine or sandbox order.",
  "اسٹاک اور ادائیگی پر اثر دیکھیں؛ صرف حقیقی یا سینڈ باکس آرڈر کی تصدیق کریں۔"
 ],
 [
  "Review risk settings and select rules appropriate for your store.",
  "خطرے کی ترتیبات دیکھیں اور اسٹور کے مطابق قواعد منتخب کریں۔"
 ],
 [
  "Open flagged orders and inspect the evidence before approving or rejecting.",
  "نشان زدہ آرڈرز کھولیں اور منظوری یا رد سے پہلے ثبوت جانچیں۔"
 ],
 [
  "Record the review decision; do not treat a risk score as proof of fraud.",
  "جائزے کا فیصلہ درج کریں؛ رسک اسکور کو دھوکا دہی کا ثبوت نہ سمجھیں۔"
 ],
 [
  "Identify appropriate risk rules and limitations.",
  "مناسب خطرے کے قواعد اور ان کی حدود پہچانیں۔"
 ],
 [
  "Review a flagged or simulated order and evidence.",
  "نشان زدہ یا فرضی آرڈر اور ثبوت کا جائزہ لیں۔"
 ],
 [
  "Record a justified test or authorized decision; no forced rejection.",
  "جائز آزمائشی یا مجاز فیصلہ درج کریں؛ رد کرنا لازمی نہیں۔"
 ],
 [
  "Configure support availability and publish accurate FAQs.",
  "معاونت کی دستیابی ترتیب دیں اور درست عمومی سوالات شائع کریں۔"
 ],
 [
  "Open the ticket queue and review the customer request.",
  "ٹکٹ کی قطار کھولیں اور صارف کی درخواست دیکھیں۔"
 ],
 [
  "Reply using the secure ticket workflow and close only resolved tickets.",
  "محفوظ ٹکٹ طریقے سے جواب دیں اور صرف حل شدہ ٹکٹ بند کریں۔"
 ],
 [
  "Review accurate FAQs and availability before publication.",
  "اشاعت سے پہلے درست عمومی سوالات اور دستیابی دیکھیں۔"
 ],
 [
  "Identify a test or authorized ticket and its status.",
  "آزمائشی یا مجاز ٹکٹ اور اس کی حالت پہچانیں۔"
 ],
 [
  "Review secure reply and resolution; close only resolved tickets.",
  "محفوظ جواب اور حل کا جائزہ لیں؛ صرف حل شدہ ٹکٹ بند کریں۔"
 ],
 [
  "Configure the selling location and staff permissions.",
  "فروخت کی جگہ اور عملے کی اجازتیں ترتیب دیں۔"
 ],
 [
  "Select products, quantities and customer if applicable.",
  "مصنوعات، مقداریں اور جہاں ضروری ہو صارف منتخب کریں۔"
 ],
 [
  "Review totals, collect payment and confirm sale; check stock and receipt.",
  "مجموعی رقم دیکھیں، ادائیگی وصول کرکے فروخت کی تصدیق کریں؛ اسٹاک اور رسید جانچیں۔"
 ],
 [
  "Review selling location and staff access.",
  "فروخت کی جگہ اور عملے کی رسائی دیکھیں۔"
 ],
 [
  "Prepare a test cart with correct items and quantities.",
  "صحیح اشیا اور مقداروں کے ساتھ آزمائشی کارٹ تیار کریں۔"
 ],
 [
  "Review tender, receipt and inventory; no real payment required.",
  "ادائیگی کے طریقے، رسید اور اسٹاک دیکھیں؛ حقیقی ادائیگی ضروری نہیں۔"
 ],
 [
  "Configure wholesale eligibility and pricing rules.",
  "تھوک کی اہلیت اور قیمت کے قواعد ترتیب دیں۔"
 ],
 [
  "Review customer approval and applicable minimum order quantities.",
  "صارف کی منظوری اور متعلقہ کم از کم آرڈر مقدار دیکھیں۔"
 ],
 [
  "Test a wholesale order with an approved customer account.",
  "منظور شدہ صارف اکاؤنٹ سے تھوک آرڈر آزمائیں۔"
 ],
 [
  "Review eligibility and wholesale pricing.",
  "تھوک کی اہلیت اور قیمت کا جائزہ لیں۔"
 ],
 [
  "Review approval, minimum quantities and permissions.",
  "منظوری، کم از کم مقدار اور اجازتیں دیکھیں۔"
 ],
 [
  "Test an eligible wholesale scenario if enabled.",
  "فعال ہونے پر اہل تھوک صورت حال آزمائیں۔"
 ],
 [
  "Search or filter customers and open a record.",
  "صارفین تلاش یا فلٹر کریں اور ریکارڈ کھولیں۔"
 ],
 [
  "Review order history and update permitted customer details.",
  "آرڈر ہسٹری دیکھیں اور مجاز صارف تفصیلات اپ ڈیٹ کریں۔"
 ],
 [
  "Protect customer information and verify changes.",
  "صارف کی معلومات محفوظ رکھیں اور تبدیلیوں کی تصدیق کریں۔"
 ],
 [
  "Locate an authorized customer or test record.",
  "مجاز صارف یا آزمائشی ریکارڈ تلاش کریں۔"
 ],
 [
  "Review history and permitted edits without unnecessary disclosure.",
  "غیر ضروری معلومات ظاہر کیے بغیر ہسٹری اور مجاز ترامیم دیکھیں۔"
 ],
 [
  "Explain customer privacy and review any approved changes.",
  "صارف کی رازداری سمجھائیں اور منظور شدہ تبدیلیاں دیکھیں۔"
 ],
 [
  "Review abandoned checkout records and eligible recovery contacts.",
  "نامکمل چیک آؤٹ ریکارڈ اور بحالی کے اہل رابطے دیکھیں۔"
 ],
 [
  "Configure recovery rules and consent before sending reminders.",
  "یاد دہانیاں بھیجنے سے پہلے بحالی کے قواعد اور رضامندی ترتیب دیں۔"
 ],
 [
  "Review recovered orders and campaign results.",
  "بحال شدہ آرڈرز اور مہم کے نتائج دیکھیں۔"
 ],
 [
  "Identify eligible recovery records.",
  "بحالی کے اہل ریکارڈ پہچانیں۔"
 ],
 [
  "Review consent and recovery rules before sending.",
  "بھیجنے سے پہلے رضامندی اور بحالی کے قواعد دیکھیں۔"
 ],
 [
  "Review recovered orders and campaign outcomes.",
  "بحال شدہ آرڈرز اور مہم کے نتائج کا جائزہ لیں۔"
 ],
 [
  "Choose a supported trigger and audience.",
  "معاون ٹرگر اور مخاطبین منتخب کریں۔"
 ],
 [
  "Configure message, timing and delivery provider; respect consent.",
  "پیغام، وقت اور ترسیل فراہم کنندہ ترتیب دیں؛ رضامندی کا احترام کریں۔"
 ],
 [
  "Test the workflow before enabling it and review delivery results.",
  "فعال کرنے سے پہلے طریقہ کار آزمائیں اور ترسیل کے نتائج دیکھیں۔"
 ],
 [
  "Review supported trigger and audience.",
  "معاون ٹرگر اور مخاطبین کا جائزہ لیں۔"
 ],
 [
  "Review message, timing, consent and provider.",
  "پیغام، وقت، رضامندی اور فراہم کنندہ دیکھیں۔"
 ],
 [
  "Test without contacting real customers unless authorized.",
  "اجازت کے بغیر حقیقی صارفین سے رابطہ کیے بغیر آزمائیں۔"
 ],
 [
  "Configure points, referral or affiliate reward rules.",
  "پوائنٹس، ریفرل یا افیلیئیٹ انعام کے قواعد ترتیب دیں۔"
 ],
 [
  "Set eligibility and redemption limits, then save.",
  "اہلیت اور استعمال کی حدود مقرر کرکے محفوظ کریں۔"
 ],
 [
  "Test an eligible checkout and verify reward and commission records.",
  "اہل چیک آؤٹ آزمائیں اور انعام و کمیشن ریکارڈ جانچیں۔"
 ],
 [
  "Review points, referral or affiliate rules.",
  "پوائنٹس، ریفرل یا افیلیئیٹ قواعد دیکھیں۔"
 ],
 [
  "Check eligibility and limits.",
  "اہلیت اور حدود جانچیں۔"
 ],
 [
  "Test rewards and commission in an eligible scenario.",
  "اہل صورت حال میں انعام اور کمیشن آزمائیں۔"
 ],
 [
  "Configure gift card value and availability.",
  "گفٹ کارڈ کی قدر اور دستیابی ترتیب دیں۔"
 ],
 [
  "Create or issue a card using the screen controls.",
  "اسکرین کے کنٹرولز سے کارڈ بنائیں یا جاری کریں۔"
 ],
 [
  "Test redemption and confirm remaining balance; protect gift codes.",
  "استعمال آزمائیں اور باقی بیلنس جانچیں؛ گفٹ کوڈ محفوظ رکھیں۔"
 ],
 [
  "Review permitted gift card values and availability.",
  "مجاز گفٹ کارڈ قدریں اور دستیابی دیکھیں۔"
 ],
 [
  "Review issuance with test data; no forced live issuance.",
  "آزمائشی ڈیٹا سے اجرا دیکھیں؛ حقیقی اجرا لازم نہیں۔"
 ],
 [
  "Test redemption and remaining balance securely.",
  "گفٹ کارڈ استعمال اور باقی بیلنس محفوظ طریقے سے آزمائیں۔"
 ],
 [
  "Select products and choose the discount type and value.",
  "مصنوعات اور رعایت کی قسم و قدر منتخب کریں۔"
 ],
 [
  "Review sale prices and promotion eligibility.",
  "فروخت کی قیمتیں اور پروموشن اہلیت دیکھیں۔"
 ],
 [
  "Save and check the displayed price and checkout total.",
  "محفوظ کرکے دکھائی گئی قیمت اور چیک آؤٹ کی مجموعی رقم جانچیں۔"
 ],
 [
  "Review eligible products and discount type/value.",
  "اہل مصنوعات اور رعایت کی قسم و قدر دیکھیں۔"
 ],
 [
  "Check displayed prices and eligibility.",
  "دکھائی گئی قیمتوں اور اہلیت کی جانچ کریں۔"
 ],
 [
  "Test qualifying totals without a live purchase.",
  "حقیقی خریداری کے بغیر اہل مجموعی رقم آزمائیں۔"
 ],
 [
  "Create a coupon with a unique code and discount rules.",
  "منفرد کوڈ اور رعایت کے قواعد کے ساتھ کوپن بنائیں۔"
 ],
 [
  "Set eligibility, dates and usage limits where supported.",
  "جہاں معاون ہو اہلیت، تاریخیں اور استعمال کی حدود مقرر کریں۔"
 ],
 [
  "Test a qualifying and non-qualifying checkout.",
  "اہل اور نااہل چیک آؤٹ آزمائیں۔"
 ],
 [
  "Review unique coupon code and rules.",
  "منفرد کوپن کوڈ اور قواعد دیکھیں۔"
 ],
 [
  "Check dates, limits and eligibility.",
  "تاریخیں، حدود اور اہلیت جانچیں۔"
 ],
 [
  "Test eligible and ineligible carts.",
  "اہل اور نااہل کارٹ آزمائیں۔"
 ],
 [
  "Configure subscription consent and welcome discount.",
  "سبسکرپشن کی رضامندی اور خوش آمدیدی رعایت ترتیب دیں۔"
 ],
 [
  "Enable only supported sign-in and delivery options.",
  "صرف معاون سائن ان اور ترسیل اختیارات فعال کریں۔"
 ],
 [
  "Subscribe with a test account and verify discount and subscriber record.",
  "آزمائشی اکاؤنٹ سے سبسکرائب کریں اور رعایت و سبسکرائبر ریکارڈ جانچیں۔"
 ],
 [
  "Review consent and welcome discount.",
  "رضامندی اور خوش آمدیدی رعایت دیکھیں۔"
 ],
 [
  "Review supported sign-in and delivery options.",
  "معاون سائن ان اور ترسیل کے اختیارات دیکھیں۔"
 ],
 [
  "Test subscription with a test account and consent.",
  "آزمائشی اکاؤنٹ اور رضامندی سے سبسکرپشن آزمائیں۔"
 ],
 [
  "Select the reporting period and campaign.",
  "رپورٹ کی مدت اور مہم منتخب کریں۔"
 ],
 [
  "Compare delivery, engagement and order attribution where available.",
  "جہاں دستیاب ہو ترسیل، تعامل اور آرڈر انتساب کا موازنہ کریں۔"
 ],
 [
  "Export or record results and investigate missing data.",
  "نتائج برآمد یا درج کریں اور گمشدہ ڈیٹا کی وجہ تلاش کریں۔"
 ],
 [
  "Select period and campaign.",
  "مدت اور مہم منتخب کریں۔"
 ],
 [
  "Review delivery, engagement and attribution.",
  "ترسیل، تعامل اور انتساب دیکھیں۔"
 ],
 [
  "Review export and missing data; protect customer information.",
  "برآمد اور گمشدہ ڈیٹا دیکھیں؛ صارف کی معلومات محفوظ رکھیں۔"
 ],
 [
  "Enter store title and description.",
  "اسٹور کا عنوان اور تفصیل درج کریں۔"
 ],
 [
  "Review indexing and canonical settings.",
  "انڈیکسنگ اور canonical ترتیبات دیکھیں۔"
 ],
 [
  "Save and check the public page metadata.",
  "محفوظ کرکے عوامی صفحے کا میٹا ڈیٹا جانچیں۔"
 ],
 [
  "Review store title and description.",
  "اسٹور کا عنوان اور تفصیل دیکھیں۔"
 ],
 [
  "Check indexing and canonical intent.",
  "انڈیکسنگ اور canonical مقصد جانچیں۔"
 ],
 [
  "Inspect metadata after authorized save.",
  "مجاز تبدیلی محفوظ کرنے کے بعد میٹا ڈیٹا دیکھیں۔"
 ],
 [
  "Select a product and enter its SEO title and description.",
  "پروڈکٹ منتخب کرکے اس کا SEO عنوان اور تفصیل درج کریں۔"
 ],
 [
  "Review URL and indexing options.",
  "URL اور انڈیکسنگ اختیارات دیکھیں۔"
 ],
 [
  "Save and inspect the product page metadata.",
  "محفوظ کرکے پروڈکٹ صفحے کا میٹا ڈیٹا دیکھیں۔"
 ],
 [
  "Review selected product SEO title and description.",
  "منتخب پروڈکٹ کا SEO عنوان اور تفصیل دیکھیں۔"
 ],
 [
  "Check URL and indexing options.",
  "URL اور انڈیکسنگ اختیارات جانچیں۔"
 ],
 [
  "Inspect product page metadata.",
  "پروڈکٹ صفحے کا میٹا ڈیٹا دیکھیں۔"
 ],
 [
  "Select a category and edit its title and description.",
  "زمرہ منتخب کرکے عنوان اور تفصیل میں ترمیم کریں۔"
 ],
 [
  "Review indexing settings and save.",
  "انڈیکسنگ ترتیبات دیکھ کر محفوظ کریں۔"
 ],
 [
  "Check the category landing page.",
  "زمرے کا لینڈنگ صفحہ جانچیں۔"
 ],
 [
  "Review selected category metadata.",
  "منتخب زمرے کا میٹا ڈیٹا دیکھیں۔"
 ],
 [
  "Check indexing settings before save.",
  "محفوظ کرنے سے پہلے انڈیکسنگ ترتیبات جانچیں۔"
 ],
 [
  "Inspect category landing page.",
  "زمرے کا لینڈنگ صفحہ دیکھیں۔"
 ],
 [
  "Select a collection and edit its search metadata.",
  "کلیکشن منتخب کرکے اس کے سرچ میٹا ڈیٹا میں ترمیم کریں۔"
 ],
 [
  "Review canonical and indexing settings.",
  "canonical اور انڈیکسنگ ترتیبات دیکھیں۔"
 ],
 [
  "Save and verify the public collection.",
  "محفوظ کرکے عوامی کلیکشن کی تصدیق کریں۔"
 ],
 [
  "Review selected collection metadata.",
  "منتخب کلیکشن کا میٹا ڈیٹا دیکھیں۔"
 ],
 [
  "Check canonical and indexing options.",
  "canonical اور انڈیکسنگ اختیارات جانچیں۔"
 ],
 [
  "Inspect public collection or preview.",
  "عوامی کلیکشن یا پیش منظر دیکھیں۔"
 ],
 [
  "Review sitemap, canonical URLs and indexing settings.",
  "سائٹ میپ، canonical URLs اور انڈیکسنگ ترتیبات دیکھیں۔"
 ],
 [
  "Resolve reported issues without blocking intended public pages.",
  "مطلوبہ عوامی صفحات بلاک کیے بغیر رپورٹ شدہ مسائل حل کریں۔"
 ],
 [
  "Verify the public sitemap and affected URLs.",
  "عوامی سائٹ میپ اور متاثرہ URLs جانچیں۔"
 ],
 [
  "Review sitemap, canonical and indexability.",
  "سائٹ میپ، canonical اور انڈیکس ہونے کی صلاحیت دیکھیں۔"
 ],
 [
  "Review fixes without blocking intended public URLs.",
  "مطلوبہ عوامی URLs بلاک کیے بغیر اصلاحات دیکھیں۔"
 ],
 [
  "Inspect sitemap and applicable URLs.",
  "سائٹ میپ اور متعلقہ URLs دیکھیں۔"
 ],
 [
  "Enter the old path and intended destination.",
  "پرانا راستہ اور مطلوبہ منزل درج کریں۔"
 ],
 [
  "Avoid redirect loops and conflicting rules.",
  "ری ڈائریکٹ کے چکر اور متضاد قواعد سے بچیں۔"
 ],
 [
  "Save and test the old address in a new tab.",
  "محفوظ کرکے پرانا پتہ نئے ٹیب میں آزمائیں۔"
 ],
 [
  "Review source and destination paths.",
  "ماخذ اور منزل کے راستے دیکھیں۔"
 ],
 [
  "Check loops and conflicting rules.",
  "چکر اور متضاد قواعد جانچیں۔"
 ],
 [
  "Test an approved redirect, preferably in a test environment.",
  "منظور شدہ ری ڈائریکٹ ترجیحاً آزمائشی ماحول میں آزمائیں۔"
 ],
 [
  "Review existing crawler rules.",
  "موجودہ کرالر قواعد دیکھیں۔"
 ],
 [
  "Adjust only rules needed for your public store.",
  "صرف عوامی اسٹور کے لیے ضروری قواعد بدلیں۔"
 ],
 [
  "Save and inspect robots.txt; avoid accidentally blocking the storefront.",
  "محفوظ کرکے robots.txt دیکھیں؛ غلطی سے اسٹور بلاک نہ کریں۔"
 ],
 [
  "Review current crawler rules.",
  "موجودہ کرالر قواعد کا جائزہ لیں۔"
 ],
 [
  "Review safe rule changes; avoid blocking public pages.",
  "محفوظ قواعد کی تبدیلی دیکھیں؛ عوامی صفحات بلاک نہ کریں۔"
 ],
 [
  "Inspect generated robots.txt.",
  "تیار شدہ robots.txt دیکھیں۔"
 ],
 [
  "Create or select a Google Tag Manager web container.",
  "Google Tag Manager ویب کنٹینر بنائیں یا منتخب کریں۔"
 ],
 [
  "Enter its container ID in the integration settings.",
  "انضمام کی ترتیبات میں اس کا container ID درج کریں۔"
 ],
 [
  "Publish the intended tags and verify with Tag Assistant.",
  "مطلوبہ ٹیگز شائع کرکے Tag Assistant سے تصدیق کریں۔"
 ],
 [
  "Review intended GTM web container.",
  "مطلوبہ GTM ویب کنٹینر دیکھیں۔"
 ],
 [
  "Identify correct container ID field.",
  "درست container ID خانہ پہچانیں۔"
 ],
 [
  "Review preview or Tag Assistant results; live tag publication is not required.",
  "پیش منظر یا Tag Assistant نتائج دیکھیں؛ لائیو ٹیگز کی اشاعت لازم نہیں۔"
 ],
 [
  "Add relevant search keywords and choose the applicable market.",
  "متعلقہ سرچ کلیدی الفاظ شامل کرکے موزوں مارکیٹ منتخب کریں۔"
 ],
 [
  "Review available ranking data after collection.",
  "ڈیٹا جمع ہونے کے بعد دستیاب رینکنگ دیکھیں۔"
 ],
 [
  "Compare results over time; missing data is not zero ranking.",
  "وقت کے ساتھ نتائج کا موازنہ کریں؛ گمشدہ ڈیٹا صفر رینکنگ نہیں۔"
 ],
 [
  "Review keywords and intended market.",
  "کلیدی الفاظ اور مطلوبہ مارکیٹ دیکھیں۔"
 ],
 [
  "Distinguish unavailable ranking data from a zero result.",
  "غیر دستیاب رینکنگ اور صفر نتیجے میں فرق کریں۔"
 ],
 [
  "Compare equivalent reporting periods.",
  "مساوی رپورٹنگ مدتوں کا موازنہ کریں۔"
 ],
 [
  "Choose consent notice text and applicable cookie categories.",
  "رضامندی نوٹس کا متن اور متعلقہ کوکی زمرے منتخب کریں۔"
 ],
 [
  "Configure analytics consent behavior before saving.",
  "محفوظ کرنے سے پہلے تجزیات کی رضامندی کا رویہ ترتیب دیں۔"
 ],
 [
  "Test first visit, rejection and acceptance in a fresh browser session.",
  "نئے براؤزر سیشن میں پہلا وزٹ، رد اور قبولیت آزمائیں۔"
 ],
 [
  "Review notice and cookie categories.",
  "نوٹس اور کوکی زمرے دیکھیں۔"
 ],
 [
  "Review consent-aware analytics configuration.",
  "رضامندی کے مطابق تجزیاتی ترتیب دیکھیں۔"
 ],
 [
  "Test first visit, acceptance and rejection in fresh session.",
  "نئے سیشن میں پہلا وزٹ، قبولیت اور رد آزمائیں۔"
 ],
 [
  "Choose the products or pages to update.",
  "اپ ڈیٹ کی جانے والی مصنوعات یا صفحات منتخب کریں۔"
 ],
 [
  "Review generated or imported SEO values before applying.",
  "لاگو کرنے سے پہلے تیار یا درآمد شدہ SEO قدریں دیکھیں۔"
 ],
 [
  "Verify a sample of updated public pages.",
  "اپ ڈیٹ شدہ عوامی صفحات کا نمونہ جانچیں۔"
 ],
 [
  "Review selected records.",
  "منتخب ریکارڈ دیکھیں۔"
 ],
 [
  "Preview proposed values before application.",
  "لاگو کرنے سے پہلے مجوزہ قدروں کا پیش منظر دیکھیں۔"
 ],
 [
  "Inspect sample metadata after approved change.",
  "منظور شدہ تبدیلی کے بعد نمونہ میٹا ڈیٹا دیکھیں۔"
 ],
 [
  "Select the public page to analyze.",
  "تجزیے کے لیے عوامی صفحہ منتخب کریں۔"
 ],
 [
  "Run the configured performance tool and review reported metrics.",
  "ترتیب شدہ کارکردگی ٹول چلائیں اور رپورٹ شدہ پیمائشیں دیکھیں۔"
 ],
 [
  "Apply improvements and retest the same URL.",
  "اصلاحات لاگو کرکے اسی URL کو دوبارہ آزمائیں۔"
 ],
 [
  "Select representative public URL.",
  "نمائندہ عوامی URL منتخب کریں۔"
 ],
 [
  "Review configured performance test and metrics.",
  "ترتیب شدہ کارکردگی ٹیسٹ اور پیمائشیں دیکھیں۔"
 ],
 [
  "Compare retest after authorized improvements.",
  "مجاز اصلاحات کے بعد دوبارہ ٹیسٹ کا موازنہ کریں۔"
 ],
 [
  "Run the available SEO checks.",
  "دستیاب SEO جانچ چلائیں۔"
 ],
 [
  "Review indexing, metadata and link warnings.",
  "انڈیکسنگ، میٹا ڈیٹا اور لنک انتباہات دیکھیں۔"
 ],
 [
  "Resolve issues and rerun the checks.",
  "مسائل حل کرکے جانچ دوبارہ چلائیں۔"
 ],
 [
  "Run available SEO checks.",
  "دستیاب SEO جانچ چلائیں۔"
 ],
 [
  "Identify indexing, metadata and link findings.",
  "انڈیکسنگ، میٹا ڈیٹا اور لنک نتائج پہچانیں۔"
 ],
 [
  "Review corrective action and retest.",
  "اصلاحی کارروائی دیکھیں اور دوبارہ آزمائیں۔"
 ],
 [
  "Create a post with title, content and search metadata.",
  "عنوان، مواد اور سرچ میٹا ڈیٹا کے ساتھ پوسٹ بنائیں۔"
 ],
 [
  "Review images, links and publication settings.",
  "تصاویر، لنکس اور اشاعت کی ترتیبات دیکھیں۔"
 ],
 [
  "Publish only when ready and inspect the public post.",
  "صرف تیار ہونے پر شائع کریں اور عوامی پوسٹ دیکھیں۔"
 ],
 [
  "Prepare a draft post with content and metadata.",
  "مواد اور میٹا ڈیٹا کے ساتھ ڈرافٹ پوسٹ تیار کریں۔"
 ],
 [
  "Preview content; publish only with approval.",
  "مواد کا پیش منظر دیکھیں؛ صرف منظوری پر شائع کریں۔"
 ],
 [
  "Select a date range and any available filters.",
  "تاریخ کی حد اور دستیاب فلٹر منتخب کریں۔"
 ],
 [
  "Review order totals and status inclusion.",
  "آرڈر کی مجموعی رقم اور شامل اسٹیٹس دیکھیں۔"
 ],
 [
  "Compare with order records before exporting.",
  "برآمد سے پہلے آرڈر ریکارڈ سے موازنہ کریں۔"
 ],
 [
  "Select date range and filters.",
  "تاریخ کی حد اور فلٹر منتخب کریں۔"
 ],
 [
  "Review totals and included statuses.",
  "مجموعی رقم اور شامل اسٹیٹس دیکھیں۔"
 ],
 [
  "Compare order records before export.",
  "برآمد سے پہلے آرڈر ریکارڈ سے موازنہ کریں۔"
 ],
 [
  "Set the reporting period.",
  "رپورٹنگ مدت مقرر کریں۔"
 ],
 [
  "Review recorded costs, discounts and revenue; missing costs affect results.",
  "درج شدہ لاگت، رعایت اور آمدنی دیکھیں؛ گمشدہ لاگت نتائج متاثر کرتی ہے۔"
 ],
 [
  "Reconcile the report against financial records.",
  "رپورٹ کا مالی ریکارڈ سے حساب ملائیں۔"
 ],
 [
  "Select reporting period.",
  "رپورٹنگ مدت منتخب کریں۔"
 ],
 [
  "Identify cost, discount and revenue inputs and missing costs.",
  "لاگت، رعایت، آمدنی کے اندراج اور گمشدہ لاگت پہچانیں۔"
 ],
 [
  "Reconcile with financial records.",
  "مالی ریکارڈ سے حساب ملائیں۔"
 ],
 [
  "Select a reporting period and ranking metric.",
  "رپورٹنگ مدت اور رینکنگ پیمائش منتخب کریں۔"
 ],
 [
  "Review product quantities and revenue.",
  "مصنوعات کی مقدار اور آمدنی دیکھیں۔"
 ],
 [
  "Use the results to review stock and assortment decisions.",
  "نتائج سے اسٹاک اور مصنوعات کے انتخاب کے فیصلے دیکھیں۔"
 ],
 [
  "Select period and metric.",
  "مدت اور پیمائش منتخب کریں۔"
 ],
 [
  "Explain stock and assortment decisions based on results.",
  "نتائج کے مطابق اسٹاک اور مصنوعات کے انتخاب کے فیصلے سمجھائیں۔"
 ],
 [
  "Select a date range and acquisition source.",
  "تاریخ کی حد اور صارف حصول کا ذریعہ منتخب کریں۔"
 ],
 [
  "Review new customer and session data where available.",
  "جہاں دستیاب ہو نئے صارفین اور سیشن ڈیٹا دیکھیں۔"
 ],
 [
  "Confirm tracking configuration before interpreting unavailable metrics.",
  "غیر دستیاب پیمائش سمجھنے سے پہلے ٹریکنگ ترتیب کی تصدیق کریں۔"
 ],
 [
  "Select period and source.",
  "مدت اور ذریعہ منتخب کریں۔"
 ],
 [
  "Review available customer/session data.",
  "دستیاب صارف اور سیشن ڈیٹا دیکھیں۔"
 ],
 [
  "Check tracking before interpreting unavailable data.",
  "غیر دستیاب ڈیٹا سمجھنے سے پہلے ٹریکنگ جانچیں۔"
 ],
 [
  "Select the reporting period.",
  "رپورٹنگ مدت منتخب کریں۔"
 ],
 [
  "Review sessions and completed orders using consistent definitions.",
  "یکساں تعریفوں سے سیشن اور مکمل آرڈرز دیکھیں۔"
 ],
 [
  "Check analytics consent and tracking if conversion data is unavailable.",
  "کنورژن ڈیٹا غیر دستیاب ہو تو تجزیاتی رضامندی اور ٹریکنگ جانچیں۔"
 ],
 [
  "Select period.",
  "مدت منتخب کریں۔"
 ],
 [
  "Compare sessions and orders consistently.",
  "سیشن اور آرڈرز کا یکساں موازنہ کریں۔"
 ],
 [
  "Review consent and tracking limitations.",
  "رضامندی اور ٹریکنگ کی حدود دیکھیں۔"
 ],
 [
  "Choose a reporting period.",
  "رپورٹنگ مدت منتخب کریں۔"
 ],
 [
  "Review included orders and order revenue.",
  "شامل آرڈرز اور آرڈر کی آمدنی دیکھیں۔"
 ],
 [
  "Compare average order value across equivalent periods.",
  "مساوی مدتوں میں آرڈر کی اوسط قدر کا موازنہ کریں۔"
 ],
 [
  "Choose period.",
  "مدت منتخب کریں۔"
 ],
 [
  "Review included orders and revenue.",
  "شامل آرڈرز اور آمدنی دیکھیں۔"
 ],
 [
  "Compare equivalent periods.",
  "مساوی مدتوں کا موازنہ کریں۔"
 ],
 [
  "Choose a date range and traffic source filter.",
  "تاریخ کی حد اور ٹریفک ذرائع کا فلٹر منتخب کریں۔"
 ],
 [
  "Review recorded referrals and campaign attribution.",
  "درج شدہ ریفرلز اور مہم کا انتساب دیکھیں۔"
 ],
 [
  "Check tracking configuration if traffic is missing.",
  "ٹریفک گمشدہ ہو تو ٹریکنگ ترتیب جانچیں۔"
 ],
 [
  "Choose period and filter.",
  "مدت اور فلٹر منتخب کریں۔"
 ],
 [
  "Review referral and campaign attribution.",
  "ریفرل اور مہم کا انتساب دیکھیں۔"
 ],
 [
  "Check tracking if data missing.",
  "ڈیٹا گمشدہ ہو تو ٹریکنگ جانچیں۔"
 ],
 [
  "Review abandoned and recovered checkout counts.",
  "نامکمل اور بحال شدہ چیک آؤٹ کی تعداد دیکھیں۔"
 ],
 [
  "Compare recovery outcomes with campaign records.",
  "بحالی کے نتائج کا مہم ریکارڈ سے موازنہ کریں۔"
 ],
 [
  "Choose reporting period.",
  "رپورٹنگ مدت منتخب کریں۔"
 ],
 [
  "Review abandoned and recovered counts.",
  "نامکمل اور بحال شدہ تعداد دیکھیں۔"
 ],
 [
  "Compare recovery and campaign records.",
  "بحالی اور مہم ریکارڈ کا موازنہ کریں۔"
 ],
 [
  "Select a date range.",
  "تاریخ کی حد منتخب کریں۔"
 ],
 [
  "Review repeat customer metrics and available order history.",
  "دوبارہ آنے والے صارفین کی پیمائش اور دستیاب آرڈر ہسٹری دیکھیں۔"
 ],
 [
  "Compare equivalent periods and respect customer privacy.",
  "مساوی مدتوں کا موازنہ کریں اور صارف کی رازداری کا احترام کریں۔"
 ],
 [
  "Review repeat customer metrics.",
  "دوبارہ آنے والے صارفین کی پیمائش دیکھیں۔"
 ],
 [
  "Compare equivalent periods with privacy safeguards.",
  "رازداری کے تحفظ کے ساتھ مساوی مدتوں کا موازنہ کریں۔"
 ],
 [
  "Select the available report dimensions and metrics.",
  "دستیاب رپورٹ جہتیں اور پیمائشیں منتخب کریں۔"
 ],
 [
  "Apply date and other filters, then preview results.",
  "تاریخ اور دیگر فلٹر لاگو کرکے نتائج کا پیش منظر دیکھیں۔"
 ],
 [
  "Export only the records you are authorized to access.",
  "صرف وہ ریکارڈ برآمد کریں جن تک آپ کی رسائی مجاز ہے۔"
 ],
 [
  "Select supported dimensions and metrics.",
  "معاون جہتیں اور پیمائشیں منتخب کریں۔"
 ],
 [
  "Apply filters and preview.",
  "فلٹر لاگو کرکے پیش منظر دیکھیں۔"
 ],
 [
  "Export only authorized records.",
  "صرف مجاز ریکارڈ برآمد کریں۔"
 ],
 [
  "Review visitor and traffic counts.",
  "وزیٹر اور ٹریفک کی تعداد دیکھیں۔"
 ],
 [
  "Verify the tracking setup if data is unavailable.",
  "ڈیٹا غیر دستیاب ہو تو ٹریکنگ ترتیب کی تصدیق کریں۔"
 ],
 [
  "Review tracking when data is unavailable.",
  "ڈیٹا غیر دستیاب ہو تو ٹریکنگ دیکھیں۔"
 ],
 [
  "Review your active plan and expiry date.",
  "فعال پلان اور میعاد ختم ہونے کی تاریخ دیکھیں۔"
 ],
 [
  "Choose an available renewal plan if needed.",
  "ضرورت پر دستیاب تجدیدی پلان منتخب کریں۔"
 ],
 [
  "Follow payment instructions and wait for confirmed activation.",
  "ادائیگی کی ہدایات پر عمل کریں اور تصدیق شدہ فعالی کا انتظار کریں۔"
 ],
 [
  "Identify current plan, expiry and entitlement.",
  "موجودہ پلان، میعاد اور استحقاق پہچانیں۔"
 ],
 [
  "Identify available renewal options; purchase is not required.",
  "دستیاب تجدیدی اختیارات پہچانیں؛ خریداری ضروری نہیں۔"
 ],
 [
  "Review payment and approval status without initiating a payment solely for certification.",
  "صرف سرٹیفکیٹ کے لیے ادائیگی شروع کیے بغیر ادائیگی اور منظوری کی حالت دیکھیں۔"
 ],
 [
  "Filter templates by business category and tier.",
  "کاروباری زمرے اور درجے سے ٹیمپلیٹس فلٹر کریں۔"
 ],
 [
  "Preview desktop and mobile layouts.",
  "ڈیسک ٹاپ اور موبائل لے آؤٹ کا پیش منظر دیکھیں۔"
 ],
 [
  "Apply an available template and review the store before publishing.",
  "دستیاب ٹیمپلیٹ لگائیں اور اشاعت سے پہلے اسٹور دیکھیں۔"
 ],
 [
  "Filter by category and tier.",
  "زمرے اور درجے سے فلٹر کریں۔"
 ],
 [
  "Compare mobile and desktop preview.",
  "موبائل اور ڈیسک ٹاپ پیش منظر کا موازنہ کریں۔"
 ],
 [
  "Review application of an entitled template; no purchase required.",
  "مجاز ٹیمپلیٹ لگانے کا جائزہ لیں؛ خریداری ضروری نہیں۔"
 ],
 [
  "Select an Executive-enabled market.",
  "Executive کی فعال کردہ مارکیٹ منتخب کریں۔"
 ],
 [
  "Configure supported shipping, currency and tax options.",
  "معاون شپنگ، کرنسی اور ٹیکس اختیارات ترتیب دیں۔"
 ],
 [
  "Test checkout for the destination before enabling sales.",
  "فروخت فعال کرنے سے پہلے منزل کے لیے چیک آؤٹ آزمائیں۔"
 ],
 [
  "Identify Executive-enabled market.",
  "Executive کی فعال کردہ مارکیٹ پہچانیں۔"
 ],
 [
  "Review shipping, currency and tax options.",
  "شپنگ، کرنسی اور ٹیکس اختیارات دیکھیں۔"
 ],
 [
  "Test destination checkout before activation.",
  "فعالی سے پہلے منزل کا چیک آؤٹ آزمائیں۔"
 ],
 [
  "Review your account details and update the allowed profile fields.",
  "اکاؤنٹ کی تفصیلات دیکھیں اور مجاز پروفائل خانے اپ ڈیٹ کریں۔"
 ],
 [
  "Use the official password reset flow to change your password.",
  "پاس ورڈ بدلنے کے لیے سرکاری ری سیٹ طریقہ استعمال کریں۔"
 ],
 [
  "Review security settings and sign out from shared devices.",
  "سیکیورٹی ترتیبات دیکھیں اور مشترکہ آلات سے سائن آؤٹ کریں۔"
 ],
 [
  "Review editable profile fields.",
  "قابل ترمیم پروفائل خانے دیکھیں۔"
 ],
 [
  "Review password reset; do not reset solely for guide completion.",
  "پاس ورڈ ری سیٹ کا جائزہ لیں؛ صرف رہنما مکمل کرنے کے لیے ری سیٹ نہ کریں۔"
 ],
 [
  "Review account security and shared-device sign-out.",
  "اکاؤنٹ سیکیورٹی اور مشترکہ آلات سے سائن آؤٹ دیکھیں۔"
 ],
 [
  "Create a staff invitation and assign only necessary permissions.",
  "عملے کی دعوت بنائیں اور صرف ضروری اجازتیں دیں۔"
 ],
 [
  "Ask the staff member to complete their own sign-in setup.",
  "عملے کے فرد سے اپنا سائن ان سیٹ اپ مکمل کرنے کو کہیں۔"
 ],
 [
  "Review access and revoke permissions when no longer needed.",
  "رسائی دیکھیں اور غیر ضروری اجازتیں منسوخ کریں۔"
 ],
 [
  "Review invitation and minimum permissions.",
  "دعوت اور کم از کم اجازتیں دیکھیں۔"
 ],
 [
  "Review staff sign-in setup without creating unnecessary accounts.",
  "غیر ضروری اکاؤنٹس بنائے بغیر عملے کا سائن ان سیٹ اپ دیکھیں۔"
 ],
 [
  "Review revocation; only revoke when authorized.",
  "منسوخی کا جائزہ لیں؛ صرف اجازت ہونے پر منسوخ کریں۔"
 ],
 [
  "Create a ticket describing the issue without passwords or API keys.",
  "پاس ورڈ یا API کلید کے بغیر مسئلے کی تفصیل کا ٹکٹ بنائیں۔"
 ],
 [
  "Include relevant error messages and safe screenshots.",
  "متعلقہ خرابی پیغامات اور محفوظ اسکرین شاٹس شامل کریں۔"
 ],
 [
  "Review responses and close the ticket when resolved.",
  "جوابات دیکھیں اور حل ہونے پر ٹکٹ بند کریں۔"
 ],
 [
  "Review ticket creation without secrets.",
  "راز ظاہر کیے بغیر ٹکٹ بنانے کا جائزہ لیں۔"
 ],
 [
  "Review safe diagnostics and screenshots.",
  "محفوظ تشخیص اور اسکرین شاٹس دیکھیں۔"
 ],
 [
  "Review response and resolution; no false support requests.",
  "جواب اور حل دیکھیں؛ جھوٹی معاونت درخواست نہ بنائیں۔"
 ],
 [
  "Review the mobile app configuration and available installation options.",
  "موبائل ایپ کی ترتیب اور دستیاب انسٹالیشن اختیارات دیکھیں۔"
 ],
 [
  "Save permitted branding and settings.",
  "مجاز برانڈنگ اور ترتیبات محفوظ کریں۔"
 ],
 [
  "Install from a supported browser and test navigation and offline behavior.",
  "معاون براؤزر سے انسٹال کرکے نیویگیشن اور آف لائن رویہ آزمائیں۔"
 ],
 [
  "Review installation and configuration options.",
  "انسٹالیشن اور ترتیب کے اختیارات دیکھیں۔"
 ],
 [
  "Review permitted branding settings.",
  "مجاز برانڈنگ ترتیبات دیکھیں۔"
 ],
 [
  "Review supported installation and navigation/offline behavior.",
  "معاون انسٹالیشن اور نیویگیشن یا آف لائن رویہ دیکھیں۔"
 ],
 [
  "Review API permissions and supported endpoints.",
  "API اجازتیں اور معاون endpoints دیکھیں۔"
 ],
 [
  "Create a scoped credential and store it securely outside public code.",
  "محدود دائرے کی اسناد بنائیں اور عوامی کوڈ سے باہر محفوظ رکھیں۔"
 ],
 [
  "Test an authorized request and revoke credentials no longer needed.",
  "مجاز درخواست آزمائیں اور غیر ضروری اسناد منسوخ کریں۔"
 ],
 [
  "Review permissions and endpoints.",
  "اجازتیں اور endpoints دیکھیں۔"
 ],
 [
  "Review scoped credential creation and storage.",
  "محدود دائرے کی اسناد بنانا اور محفوظ کرنا دیکھیں۔"
 ],
 [
  "Test authorized request and review revocation; do not revoke required live keys.",
  "مجاز درخواست آزمائیں اور منسوخی دیکھیں؛ مطلوبہ لائیو کلیدیں منسوخ نہ کریں۔"
 ],
 [
  "Select supported events and configure an HTTPS destination.",
  "معاون ایونٹس منتخب کریں اور HTTPS منزل ترتیب دیں۔"
 ],
 [
  "Store signing secrets securely and validate incoming signatures.",
  "دستخطی راز محفوظ رکھیں اور آنے والے دستخطوں کی توثیق کریں۔"
 ],
 [
  "Send a test event and review delivery status and retries.",
  "آزمائشی ایونٹ بھیجیں اور ترسیل کی حالت اور دوبارہ کوششیں دیکھیں۔"
 ],
 [
  "Review supported events and HTTPS destination.",
  "معاون ایونٹس اور HTTPS منزل دیکھیں۔"
 ],
 [
  "Review secret storage and signature validation.",
  "راز محفوظ کرنے اور دستخط کی توثیق کا جائزہ لیں۔"
 ],
 [
  "Review test delivery and retries; actual evidence separate.",
  "آزمائشی ترسیل اور دوبارہ کوششیں دیکھیں؛ حقیقی ثبوت الگ ہے۔"
 ],
 [
  "Review the API reference, SDK and authorization flow.",
  "API حوالہ، SDK اور اجازت کے طریقے کا جائزہ لیں۔"
 ],
 [
  "Register or authorize an application with minimum scopes.",
  "کم از کم اجازتوں سے ایپ رجسٹر یا مجاز کریں۔"
 ],
 [
  "Test in the sandbox before connecting real merchant data.",
  "حقیقی مرچنٹ ڈیٹا جوڑنے سے پہلے سینڈ باکس میں آزمائیں۔"
 ],
 [
  "Review API reference, SDK and authentication.",
  "API حوالہ، SDK اور شناخت کی تصدیق دیکھیں۔"
 ],
 [
  "Review least-privilege app registration.",
  "کم از کم اجازتوں والی ایپ رجسٹریشن دیکھیں۔"
 ],
 [
  "Test supported sandbox requests.",
  "معاون سینڈ باکس درخواستیں آزمائیں۔"
 ],
 [
  "Browse available applications and review requested permissions.",
  "دستیاب ایپس دیکھیں اور مانگی گئی اجازتوں کا جائزہ لیں۔"
 ],
 [
  "Approve only trusted applications and applicable fees.",
  "صرف قابل اعتماد ایپس اور متعلقہ فیس منظور کریں۔"
 ],
 [
  "Test the application and revoke access when no longer required.",
  "ایپ آزمائیں اور ضرورت نہ ہونے پر رسائی منسوخ کریں۔"
 ],
 [
  "Review applications and permissions.",
  "ایپس اور اجازتیں دیکھیں۔"
 ],
 [
  "Review fees and trust before approval; purchase optional.",
  "منظوری سے پہلے فیس اور اعتماد دیکھیں؛ خریداری اختیاری ہے۔"
 ],
 [
  "Review test and access revocation procedures.",
  "ٹیسٹ اور رسائی منسوخی کے طریقے دیکھیں۔"
 ],
 [
  "Enter the store name, logo and browser title.",
  "اسٹور نام، لوگو اور براؤزر عنوان درج کریں۔"
 ],
 [
  "Review branding and public store address.",
  "برانڈنگ اور عوامی اسٹور پتہ دیکھیں۔"
 ],
 [
  "Save and preview the storefront.",
  "محفوظ کرکے اسٹور فرنٹ کا پیش منظر دیکھیں۔"
 ],
 [
  "Review store name, logo and browser title.",
  "اسٹور نام، لوگو اور براؤزر عنوان دیکھیں۔"
 ],
 [
  "Identify correct public store URL and branding.",
  "درست عوامی اسٹور URL اور برانڈنگ پہچانیں۔"
 ],
 [
  "Preview and save authorized branding.",
  "مجاز برانڈنگ کا پیش منظر دیکھ کر محفوظ کریں۔"
 ],
 [
  "Choose single-page or sequential checkout where available.",
  "دستیابی کے مطابق ایک صفحے یا مرحلہ وار چیک آؤٹ منتخب کریں۔"
 ],
 [
  "Configure visible cart, shipping, payment and thank-you elements.",
  "نظر آنے والے کارٹ، شپنگ، ادائیگی اور شکریہ کے عناصر ترتیب دیں۔"
 ],
 [
  "Test a complete checkout on desktop and mobile.",
  "ڈیسک ٹاپ اور موبائل پر مکمل چیک آؤٹ آزمائیں۔"
 ],
 [
  "Identify supported checkout modes.",
  "معاون چیک آؤٹ طریقے پہچانیں۔"
 ],
 [
  "Review cart, shipping, payment and confirmation controls.",
  "کارٹ، شپنگ، ادائیگی اور تصدیق کے کنٹرول دیکھیں۔"
 ],
 [
  "Test checkout using supported sandbox or preview, not a real charge.",
  "معاون سینڈ باکس یا پیش منظر میں چیک آؤٹ آزمائیں، حقیقی چارج نہ کریں۔"
 ],
 [
  "Configure the available customer sign-in and registration layout.",
  "دستیاب صارف سائن ان اور رجسٹریشن لے آؤٹ ترتیب دیں۔"
 ],
 [
  "Choose required or optional sign-in according to your store policy.",
  "اسٹور پالیسی کے مطابق لازمی یا اختیاری سائن ان منتخب کریں۔"
 ],
 [
  "Test both guest and authenticated customer flows.",
  "مہمان اور تصدیق شدہ صارف دونوں طریقے آزمائیں۔"
 ],
 [
  "Review sign-in and registration design.",
  "سائن ان اور رجسٹریشن ڈیزائن دیکھیں۔"
 ],
 [
  "Identify guest versus required authentication behavior.",
  "مہمان اور لازمی شناخت کے رویے میں فرق پہچانیں۔"
 ],
 [
  "Test allowed guest and signed-in flows with test accounts.",
  "آزمائشی اکاؤنٹس سے مجاز مہمان اور سائن ان طریقے آزمائیں۔"
 ],
 [
  "Enter announcement text and select the intended pages.",
  "اعلان کا متن درج کریں اور مطلوبہ صفحات منتخب کریں۔"
 ],
 [
  "Set appearance and visibility, then save.",
  "ظاہری شکل اور نمائش مقرر کرکے محفوظ کریں۔"
 ],
 [
  "Preview each selected page on desktop and mobile.",
  "ہر منتخب صفحہ ڈیسک ٹاپ اور موبائل پر دیکھیں۔"
 ],
 [
  "Review text and target pages.",
  "متن اور مطلوبہ صفحات دیکھیں۔"
 ],
 [
  "Review appearance and visibility.",
  "ظاہری شکل اور نمائش دیکھیں۔"
 ],
 [
  "Preview selected pages on desktop/mobile.",
  "منتخب صفحات ڈیسک ٹاپ اور موبائل پر دیکھیں۔"
 ],
 [
  "Select header elements and configure their order, size and colors.",
  "ہیڈر عناصر منتخب کرکے ترتیب، سائز اور رنگ مقرر کریں۔"
 ],
 [
  "Review navigation, search and cart controls.",
  "نیویگیشن، سرچ اور کارٹ کنٹرول دیکھیں۔"
 ],
 [
  "Save and test desktop and mobile header behavior.",
  "محفوظ کرکے ڈیسک ٹاپ اور موبائل ہیڈر آزمائیں۔"
 ],
 [
  "Review header elements, order and styling.",
  "ہیڈر عناصر، ترتیب اور انداز دیکھیں۔"
 ],
 [
  "Verify navigation, search and cart placement.",
  "نیویگیشن، سرچ اور کارٹ کی جگہ جانچیں۔"
 ],
 [
  "Preview desktop/mobile and save only intended changes.",
  "ڈیسک ٹاپ اور موبائل پیش منظر دیکھیں اور صرف مطلوبہ تبدیلیاں محفوظ کریں۔"
 ],
 [
  "Select category artwork and configure images and labels.",
  "زمرے کی تصاویر منتخب کرکے تصاویر اور لیبل ترتیب دیں۔"
 ],
 [
  "Review alignment and links.",
  "سیدھ اور لنکس دیکھیں۔"
 ],
 [
  "Save and check category navigation.",
  "محفوظ کرکے زمرے کی نیویگیشن جانچیں۔"
 ],
 [
  "Review category images and labels.",
  "زمرے کی تصاویر اور لیبل دیکھیں۔"
 ],
 [
  "Check alignment and target links.",
  "سیدھ اور مطلوبہ لنکس جانچیں۔"
 ],
 [
  "Verify category navigation in preview.",
  "پیش منظر میں زمرے کی نیویگیشن جانچیں۔"
 ],
 [
  "Select collection content and layout.",
  "کلیکشن مواد اور لے آؤٹ منتخب کریں۔"
 ],
 [
  "Configure images and product selection.",
  "تصاویر اور مصنوعات کا انتخاب ترتیب دیں۔"
 ],
 [
  "Save and preview collection links and cards.",
  "محفوظ کرکے کلیکشن لنکس اور کارڈز کا پیش منظر دیکھیں۔"
 ],
 [
  "Review collection content and layout.",
  "کلیکشن مواد اور لے آؤٹ دیکھیں۔"
 ],
 [
  "Review media and product selection.",
  "میڈیا اور مصنوعات کا انتخاب دیکھیں۔"
 ],
 [
  "Verify collection cards and links.",
  "کلیکشن کارڈز اور لنکس جانچیں۔"
 ],
 [
  "Configure banner images and layout for supported screen sizes.",
  "معاون اسکرین سائز کے لیے بینر تصاویر اور لے آؤٹ ترتیب دیں۔"
 ],
 [
  "Review cropping, text readability and links.",
  "کٹائی، متن کی پڑھنے کی صلاحیت اور لنکس دیکھیں۔"
 ],
 [
  "Save and test on mobile and desktop.",
  "محفوظ کرکے موبائل اور ڈیسک ٹاپ پر آزمائیں۔"
 ],
 [
  "Review images and responsive layout.",
  "تصاویر اور ریسپانسیو لے آؤٹ دیکھیں۔"
 ],
 [
  "Check crop, readability and links.",
  "کٹائی، پڑھنے کی صلاحیت اور لنکس جانچیں۔"
 ],
 [
  "Test both mobile and desktop.",
  "موبائل اور ڈیسک ٹاپ دونوں آزمائیں۔"
 ],
 [
  "Configure supported search, sorting and filter options.",
  "معاون سرچ، ترتیب اور فلٹر اختیارات مقرر کریں۔"
 ],
 [
  "Review product visibility and catalog layout.",
  "مصنوعات کی نمائش اور کیٹلاگ لے آؤٹ دیکھیں۔"
 ],
 [
  "Test searches and filters with existing products.",
  "موجودہ مصنوعات سے سرچ اور فلٹر آزمائیں۔"
 ],
 [
  "Review search, sorting and filter settings.",
  "سرچ، ترتیب اور فلٹر ترتیبات دیکھیں۔"
 ],
 [
  "Check catalog visibility and layout.",
  "کیٹلاگ نمائش اور لے آؤٹ جانچیں۔"
 ],
 [
  "Test search and filters with sample products.",
  "نمونہ مصنوعات سے سرچ اور فلٹر آزمائیں۔"
 ],
 [
  "Configure wishlist appearance and supported visibility options.",
  "وش لسٹ کی ظاہری شکل اور معاون نمائش اختیارات ترتیب دیں۔"
 ],
 [
  "Save the design.",
  "ڈیزائن محفوظ کریں۔"
 ],
 [
  "Test adding and removing an item from the storefront.",
  "اسٹور فرنٹ سے آئٹم شامل اور ہٹا کر آزمائیں۔"
 ],
 [
  "Review wishlist appearance and visibility.",
  "وش لسٹ کی شکل اور نمائش دیکھیں۔"
 ],
 [
  "Save an approved draft.",
  "منظور شدہ ڈرافٹ محفوظ کریں۔"
 ],
 [
  "Test add/remove wishlist with test data.",
  "آزمائشی ڈیٹا سے وش لسٹ میں شامل کرنا اور ہٹانا آزمائیں۔"
 ],
 [
  "Choose typography and error-page settings.",
  "ٹائپوگرافی اور خرابی صفحے کی ترتیبات منتخب کریں۔"
 ],
 [
  "Preview text readability and fallback pages.",
  "متن کی پڑھنے کی صلاحیت اور متبادل صفحات دیکھیں۔"
 ],
 [
  "Save and test across screen sizes.",
  "محفوظ کرکے مختلف اسکرین سائز پر آزمائیں۔"
 ],
 [
  "Review typography and error page settings.",
  "ٹائپوگرافی اور خرابی صفحے کی ترتیبات دیکھیں۔"
 ],
 [
  "Check readability and fallback page.",
  "پڑھنے کی صلاحیت اور متبادل صفحہ جانچیں۔"
 ],
 [
  "Preview desktop/mobile and save intended design.",
  "ڈیسک ٹاپ اور موبائل پیش منظر دیکھ کر مطلوبہ ڈیزائن محفوظ کریں۔"
 ],
 [
  "Choose a section and available animation settings.",
  "سیکشن اور دستیاب اینیمیشن ترتیبات منتخب کریں۔"
 ],
 [
  "Avoid distracting movement and check mobile behavior.",
  "توجہ بھٹکانے والی حرکت سے بچیں اور موبائل رویہ جانچیں۔"
 ],
 [
  "Preview and save the intended effect.",
  "مطلوبہ اثر کا پیش منظر دیکھ کر محفوظ کریں۔"
 ],
 [
  "Review supported animation and target section.",
  "معاون اینیمیشن اور مطلوبہ سیکشن دیکھیں۔"
 ],
 [
  "Check motion and mobile usability.",
  "حرکت اور موبائل استعمال کی سہولت جانچیں۔"
 ],
 [
  "Preview an intended effect; activation is optional.",
  "مطلوبہ اثر کا پیش منظر دیکھیں؛ فعالی اختیاری ہے۔"
 ],
 [
  "Select the design to publish and the intended schedule.",
  "شائع ہونے والا ڈیزائن اور مطلوبہ شیڈول منتخب کریں۔"
 ],
 [
  "Confirm time zone and publication time.",
  "ٹائم زون اور اشاعت کے وقت کی تصدیق کریں۔"
 ],
 [
  "Review scheduled status and verify after publication.",
  "شیڈول کی حالت دیکھیں اور اشاعت کے بعد جانچیں۔"
 ],
 [
  "Review design selection and schedule.",
  "ڈیزائن کا انتخاب اور شیڈول دیکھیں۔"
 ],
 [
  "Check time zone and intended publication time.",
  "ٹائم زون اور مطلوبہ اشاعت کا وقت جانچیں۔"
 ],
 [
  "Review scheduled status; do not publish solely for certification.",
  "شیڈول کی حالت دیکھیں؛ صرف سرٹیفکیٹ کے لیے شائع نہ کریں۔"
 ],
 [
  "Select the page or design to test.",
  "آزمائش کے لیے صفحہ یا ڈیزائن منتخب کریں۔"
 ],
 [
  "Run available mobile checks and inspect reported issues.",
  "دستیاب موبائل جانچ چلائیں اور رپورٹ شدہ مسائل دیکھیں۔"
 ],
 [
  "Fix layout problems and repeat the test.",
  "لے آؤٹ مسائل درست کرکے ٹیسٹ دہرائیں۔"
 ],
 [
  "Select a test design or page.",
  "آزمائشی ڈیزائن یا صفحہ منتخب کریں۔"
 ],
 [
  "Run available mobile checks and identify results.",
  "دستیاب موبائل جانچ چلائیں اور نتائج پہچانیں۔"
 ],
 [
  "Review findings and retest after approved corrections.",
  "نتائج دیکھیں اور منظور شدہ اصلاحات کے بعد دوبارہ آزمائیں۔"
 ],
 [
  "Configure footer sections, links and colors.",
  "فوٹر سیکشن، لنکس اور رنگ ترتیب دیں۔"
 ],
 [
  "Review social and policy links.",
  "سوشل اور پالیسی لنکس دیکھیں۔"
 ],
 [
  "Save and test links on desktop and mobile.",
  "محفوظ کرکے ڈیسک ٹاپ اور موبائل پر لنکس آزمائیں۔"
 ],
 [
  "Review sections, links and colors.",
  "سیکشن، لنکس اور رنگ دیکھیں۔"
 ],
 [
  "Check social and policy destinations.",
  "سوشل اور پالیسی منزلیں جانچیں۔"
 ],
 [
  "Test footer at both breakpoints.",
  "دونوں اسکرین سائز پر فوٹر آزمائیں۔"
 ],
 [
  "Add or edit navigation items and their destinations.",
  "نیویگیشن آئٹمز اور منزلیں شامل یا ترمیم کریں۔"
 ],
 [
  "Arrange items and configure available dropdown behavior.",
  "آئٹمز ترتیب دیں اور دستیاب ڈراپ ڈاؤن رویہ مقرر کریں۔"
 ],
 [
  "Save and test each link on the storefront.",
  "محفوظ کرکے اسٹور فرنٹ پر ہر لنک آزمائیں۔"
 ],
 [
  "Review navigation items and destinations.",
  "نیویگیشن آئٹمز اور منزلیں دیکھیں۔"
 ],
 [
  "Review ordering and dropdown behavior.",
  "ترتیب اور ڈراپ ڈاؤن رویہ دیکھیں۔"
 ],
 [
  "Verify links in preview.",
  "پیش منظر میں لنکس جانچیں۔"
 ],
 [
  "Upload banner media and configure text and layout.",
  "بینر میڈیا اپ لوڈ کرکے متن اور لے آؤٹ ترتیب دیں۔"
 ],
 [
  "Set slide timing or video options where supported.",
  "معاون ہونے پر سلائیڈ وقت یا ویڈیو اختیارات مقرر کریں۔"
 ],
 [
  "Save and test media playback and mobile cropping.",
  "محفوظ کرکے میڈیا چلنا اور موبائل کٹائی آزمائیں۔"
 ],
 [
  "Review banner media, copy and layout.",
  "بینر میڈیا، متن اور لے آؤٹ دیکھیں۔"
 ],
 [
  "Review timing or video settings when supported.",
  "معاون ہونے پر وقت یا ویڈیو ترتیبات دیکھیں۔"
 ],
 [
  "Preview media and mobile cropping.",
  "میڈیا اور موبائل کٹائی کا پیش منظر دیکھیں۔"
 ],
 [
  "Choose category showcase layout and content.",
  "زمرہ نمائش کا لے آؤٹ اور مواد منتخب کریں۔"
 ],
 [
  "Set labels, images and links.",
  "لیبل، تصاویر اور لنکس مقرر کریں۔"
 ],
 [
  "Save and verify category tiles.",
  "محفوظ کرکے زمرہ ٹائلز جانچیں۔"
 ],
 [
  "Review category showcase structure.",
  "زمرہ نمائش کی ساخت دیکھیں۔"
 ],
 [
  "Review labels, media and target links.",
  "لیبل، میڈیا اور مطلوبہ لنکس دیکھیں۔"
 ],
 [
  "Verify category tiles in preview.",
  "پیش منظر میں زمرہ ٹائلز جانچیں۔"
 ],
 [
  "Select featured products and card layout.",
  "نمایاں مصنوعات اور کارڈ لے آؤٹ منتخب کریں۔"
 ],
 [
  "Review stock, prices and product images.",
  "اسٹاک، قیمتیں اور مصنوعات کی تصاویر دیکھیں۔"
 ],
 [
  "Save and verify the featured section.",
  "محفوظ کرکے نمایاں سیکشن جانچیں۔"
 ],
 [
  "Review selection and card layout.",
  "انتخاب اور کارڈ لے آؤٹ دیکھیں۔"
 ],
 [
  "Check stock, price and imagery consistency.",
  "اسٹاک، قیمت اور تصاویر کی مطابقت جانچیں۔"
 ],
 [
  "Verify featured section preview.",
  "نمایاں سیکشن کا پیش منظر جانچیں۔"
 ],
 [
  "Configure product grid, sorting and filter placement.",
  "پروڈکٹ گرڈ، ترتیب اور فلٹر کی جگہ مقرر کریں۔"
 ],
 [
  "Review product cards and pagination or lazy loading settings.",
  "پروڈکٹ کارڈز اور صفحہ بندی یا lazy loading ترتیبات دیکھیں۔"
 ],
 [
  "Save and test catalog navigation.",
  "محفوظ کرکے کیٹلاگ نیویگیشن آزمائیں۔"
 ],
 [
  "Review grid, sorting and filter placement.",
  "گرڈ، ترتیب اور فلٹر کی جگہ دیکھیں۔"
 ],
 [
  "Review product cards and paging/lazy loading.",
  "پروڈکٹ کارڈز اور صفحہ بندی یا lazy loading دیکھیں۔"
 ],
 [
  "Test catalog navigation in preview.",
  "پیش منظر میں کیٹلاگ نیویگیشن آزمائیں۔"
 ],
 [
  "Enter store story text and optional imagery.",
  "اسٹور کی کہانی کا متن اور اختیاری تصاویر درج کریں۔"
 ],
 [
  "Choose layout and review readability.",
  "لے آؤٹ منتخب کریں اور پڑھنے کی صلاحیت دیکھیں۔"
 ],
 [
  "Save and preview the story section.",
  "محفوظ کرکے کہانی سیکشن کا پیش منظر دیکھیں۔"
 ],
 [
  "Review copy and optional images.",
  "متن اور اختیاری تصاویر دیکھیں۔"
 ],
 [
  "Check layout and readability.",
  "لے آؤٹ اور پڑھنے کی صلاحیت جانچیں۔"
 ],
 [
  "Preview and save approved draft.",
  "منظور شدہ ڈرافٹ کا پیش منظر دیکھ کر محفوظ کریں۔"
 ],
 [
  "Enter footer copy and valid social links.",
  "فوٹر متن اور درست سوشل لنکس درج کریں۔"
 ],
 [
  "Review visibility and alignment.",
  "نمائش اور سیدھ دیکھیں۔"
 ],
 [
  "Save and test the public footer.",
  "محفوظ کرکے عوامی فوٹر آزمائیں۔"
 ],
 [
  "Review footer copy and valid social links.",
  "فوٹر متن اور درست سوشل لنکس دیکھیں۔"
 ],
 [
  "Check visibility and alignment.",
  "نمائش اور سیدھ جانچیں۔"
 ],
 [
  "Test footer links in preview.",
  "پیش منظر میں فوٹر لنکس آزمائیں۔"
 ],
 [
  "Enable the languages your store supports and select a default.",
  "اسٹور کی معاون زبانیں فعال کریں اور ڈیفالٹ منتخب کریں۔"
 ],
 [
  "Enter translations for applicable store content.",
  "متعلقہ اسٹور مواد کے تراجم درج کریں۔"
 ],
 [
  "Save and test switching languages on the storefront.",
  "محفوظ کرکے اسٹور فرنٹ پر زبان بدلنا آزمائیں۔"
 ],
 [
  "Review supported languages and default language.",
  "معاون زبانیں اور ڈیفالٹ زبان دیکھیں۔"
 ],
 [
  "Review translations for enabled languages.",
  "فعال زبانوں کے تراجم دیکھیں۔"
 ],
 [
  "Test language switching when enabled.",
  "فعال ہونے پر زبان بدلنا آزمائیں۔"
 ],
 [
  "Review store branding, published products and public URL.",
  "اسٹور برانڈنگ، شائع شدہ مصنوعات اور عوامی URL دیکھیں۔"
 ],
 [
  "Complete required payment and shipping setup.",
  "ضروری ادائیگی اور شپنگ ترتیب مکمل کریں۔"
 ],
 [
  "Open the public store and test an order before sharing the link.",
  "لنک شیئر کرنے سے پہلے عوامی اسٹور کھولیں اور آرڈر آزمائیں۔"
 ],
 [
  "Review branding, published products and store URL.",
  "برانڈنگ، شائع شدہ مصنوعات اور اسٹور URL دیکھیں۔"
 ],
 [
  "Review required payment and shipping setup.",
  "ضروری ادائیگی اور شپنگ ترتیب دیکھیں۔"
 ],
 [
  "Review test order and public readiness; no forced publication.",
  "آزمائشی آرڈر اور عوامی تیاری دیکھیں؛ اشاعت لازم نہیں۔"
 ],
 [
  "Review custom-domain entitlement and applicable fee.",
  "کسٹم ڈومین کا استحقاق اور متعلقہ فیس دیکھیں۔"
 ],
 [
  "Submit payment using the approved method if required.",
  "ضرورت پر منظور شدہ طریقے سے ادائیگی جمع کریں۔"
 ],
 [
  "Wait for Executive approval before configuring the domain.",
  "ڈومین ترتیب دینے سے پہلے Executive کی منظوری کا انتظار کریں۔"
 ],
 [
  "Review entitlement and fee.",
  "استحقاق اور فیس دیکھیں۔"
 ],
 [
  "Review payment workflow; do not pay solely for certification.",
  "ادائیگی کا طریقہ دیکھیں؛ صرف سرٹیفکیٹ کے لیے ادائیگی نہ کریں۔"
 ],
 [
  "Review Executive approval status before configuration.",
  "ترتیب سے پہلے Executive کی منظوری کی حالت دیکھیں۔"
 ],
 [
  "Enter a domain you control and copy the exact DNS instructions shown.",
  "اپنے اختیار والا ڈومین درج کریں اور دکھائی گئی درست DNS ہدایات نقل کریں۔"
 ],
 [
  "Apply the records at your DNS provider and wait for verification.",
  "DNS فراہم کنندہ پر ریکارڈ لاگو کریں اور تصدیق کا انتظار کریں۔"
 ],
 [
  "Confirm DNS, TLS and routing readiness before directing customers to it.",
  "صارفین کو بھیجنے سے پہلے DNS، TLS اور روٹنگ کی تیاری جانچیں۔"
 ],
 [
  "Review owned domain and exact DNS instructions.",
  "اپنے ڈومین اور درست DNS ہدایات دیکھیں۔"
 ],
 [
  "Review provider DNS record and verification status.",
  "فراہم کنندہ کا DNS ریکارڈ اور تصدیق کی حالت دیکھیں۔"
 ],
 [
  "Review DNS, TLS and routing evidence before use.",
  "استعمال سے پہلے DNS، TLS اور روٹنگ کا ثبوت دیکھیں۔"
 ]
]);
export const urduScreenText=en=>rows.get(en)||null;
