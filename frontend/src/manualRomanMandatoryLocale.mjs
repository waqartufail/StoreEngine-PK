// Exact-source authored Roman Urdu completion criteria. No browser translator required.
const rules=new Map([
 [
  "Identify store status, order/product totals and outstanding setup.",
  "Store status, order/product totals aur baqi setup pehchanein."
 ],
 [
  "Identify current plan, expiry and entitlement.",
  "Current plan, expiry aur entitlement pehchanein."
 ],
 [
  "Identify available renewal options; purchase is not required.",
  "Available renewal options dekhein; purchase zaroori nahi."
 ],
 [
  "Review payment and approval status without initiating a payment solely for certification.",
  "Sirf certification ke liye payment kiye baghair payment aur approval status dekhein."
 ],
 [
  "Preview a template suitable for the business.",
  "Business ke liye suitable template preview karein."
 ],
 [
  "Review template application and dependent product, checkout, shipping and payment setup in a draft.",
  "Draft mein template apply karne aur related product, checkout, shipping aur payment setup ka review karein."
 ],
 [
  "Review desktop and mobile preview before any authorized publication.",
  "Authorized publication se pehle desktop aur mobile preview dekhein."
 ],
 [
  "Prepare valid product name, description and category.",
  "Valid product name, description aur category tayyar karein."
 ],
 [
  "Review SKU, prices, stock and low-stock threshold.",
  "SKU, prices, stock aur low-stock threshold dekhein."
 ],
 [
  "Distinguish net quantity from packed shipping weight.",
  "Net quantity aur packed shipping weight ka farq samjhein."
 ],
 [
  "Review media and applicable variant values and stock.",
  "Media aur applicable variant values aur stock dekhein."
 ],
 [
  "Save a test product and verify intended visibility.",
  "Test product save karein aur intended visibility verify karein."
 ],
 [
  "Explain barcode generation and printing; print only if needed.",
  "Barcode generation aur printing samjhayein; sirf zaroorat par print karein."
 ],
 [
  "Review physical, digital, bundle, scheduled and custom-field options where applicable.",
  "Applicable physical, digital, bundle, scheduled aur custom-field options dekhein."
 ],
 [
  "Review stock filters and editing; deletion is never required.",
  "Stock filters aur editing dekhein; deletion zaroori nahi."
 ],
 [
  "Review CSV template, preview and validation; import only approved test data.",
  "CSV template, preview aur validation dekhein; sirf approved test data import karein."
 ],
 [
  "Review bulk field/value selection and affected records before applying.",
  "Apply karne se pehle bulk field/value selection aur affected records dekhein."
 ],
 [
  "Review barcode lookup using an existing or test code.",
  "Existing ya test code se barcode lookup ka review karein."
 ],
 [
  "Review product detail content, images and disclosures.",
  "Product detail content, images aur disclosures dekhein."
 ],
 [
  "Save approved test changes and inspect product detail preview.",
  "Approved test changes save karke product detail preview inspect karein."
 ],
 [
  "Review warehouse selection, allocation and stock transfer; reconcile quantities in a test scenario.",
  "Warehouse selection, allocation aur stock transfer dekhein; test scenario mein quantities reconcile karein."
 ],
 [
  "Locate a test or authorized order using supported filters.",
  "Supported filters se test ya authorized order dhoondein."
 ],
 [
  "Review shipping and payment state before any authorized status change.",
  "Authorized status change se pehle shipping aur payment state dekhein."
 ],
 [
  "Prepare an authorized draft with the intended customer.",
  "Intended customer ke sath authorized draft tayyar karein."
 ],
 [
  "Check line quantities, totals, shipping and tax.",
  "Line quantities, totals, shipping aur tax check karein."
 ],
 [
  "Review stock and payment effects; confirm only a genuine or sandbox order.",
  "Stock aur payment effects dekhein; sirf genuine ya sandbox order confirm karein."
 ],
 [
  "Identify appropriate risk rules and limitations.",
  "Suitable risk rules aur limitations pehchanein."
 ],
 [
  "Review a flagged or simulated order and evidence.",
  "Flagged ya simulated order aur evidence dekhein."
 ],
 [
  "Record a justified test or authorized decision; no forced rejection.",
  "Justified test ya authorized decision record karein; forced rejection nahi."
 ],
 [
  "Review selling location and staff access.",
  "Selling location aur staff access dekhein."
 ],
 [
  "Prepare a test cart with correct items and quantities.",
  "Correct items aur quantities ka test cart tayyar karein."
 ],
 [
  "Review tender, receipt and inventory; no real payment required.",
  "Tender, receipt aur inventory dekhein; real payment zaroori nahi."
 ],
 [
  "Locate an authorized customer or test record.",
  "Authorized customer ya test record dhoondein."
 ],
 [
  "Review history and permitted edits without unnecessary disclosure.",
  "Unnecessary disclosure ke baghair history aur permitted edits dekhein."
 ],
 [
  "Explain customer privacy and review any approved changes.",
  "Customer privacy samjhayein aur approved changes dekhein."
 ],
 [
  "Review accurate FAQs and availability before publication.",
  "Publication se pehle accurate FAQs aur availability dekhein."
 ],
 [
  "Identify a test or authorized ticket and its status.",
  "Test ya authorized ticket aur status pehchanein."
 ],
 [
  "Review secure reply and resolution; close only resolved tickets.",
  "Secure reply aur resolution dekhein; sirf resolved ticket close karein."
 ],
 [
  "Review eligibility and wholesale pricing.",
  "Eligibility aur wholesale pricing dekhein."
 ],
 [
  "Review approval, minimum quantities and permissions.",
  "Approval, minimum quantities aur permissions dekhein."
 ],
 [
  "Test an eligible wholesale scenario if enabled.",
  "Enabled ho to eligible wholesale scenario test karein."
 ],
 [
  "Review header elements, order and styling.",
  "Header elements, order aur styling dekhein."
 ],
 [
  "Verify navigation, search and cart placement.",
  "Navigation, search aur cart placement verify karein."
 ],
 [
  "Preview desktop/mobile and save only intended changes.",
  "Desktop/mobile preview karein aur sirf intended changes save karein."
 ],
 [
  "Review a section layout and style, preview both breakpoints and save an approved draft.",
  "Section layout aur style dekhein, dono breakpoints preview karein aur approved draft save karein."
 ],
 [
  "Identify supported checkout modes.",
  "Supported checkout modes pehchanein."
 ],
 [
  "Review cart, shipping, payment and confirmation controls.",
  "Cart, shipping, payment aur confirmation controls dekhein."
 ],
 [
  "Test checkout using supported sandbox or preview, not a real charge.",
  "Supported sandbox ya preview mein checkout test karein, real charge nahi."
 ],
 [
  "Review sign-in and registration design.",
  "Sign-in aur registration design dekhein."
 ],
 [
  "Identify guest versus required authentication behavior.",
  "Guest aur required authentication behavior ka farq pehchanein."
 ],
 [
  "Test allowed guest and signed-in flows with test accounts.",
  "Test accounts se allowed guest aur signed-in flows test karein."
 ],
 [
  "Review navigation items and destinations.",
  "Navigation items aur destinations dekhein."
 ],
 [
  "Review ordering and dropdown behavior.",
  "Ordering aur dropdown behavior dekhein."
 ],
 [
  "Verify links in preview.",
  "Preview mein links verify karein."
 ],
 [
  "Review store name, logo and browser title.",
  "Store name, logo aur browser title dekhein."
 ],
 [
  "Identify correct public store URL and branding.",
  "Correct public store URL aur branding pehchanein."
 ],
 [
  "Preview and save authorized branding.",
  "Authorized branding preview aur save karein."
 ],
 [
  "Filter by category and tier.",
  "Category aur tier se filter karein."
 ],
 [
  "Compare mobile and desktop preview.",
  "Mobile aur desktop preview compare karein."
 ],
 [
  "Review application of an entitled template; no purchase required.",
  "Entitled template apply karne ka review karein; purchase zaroori nahi."
 ],
 [
  "Review banner media, copy and layout.",
  "Banner media, copy aur layout dekhein."
 ],
 [
  "Review timing or video settings when supported.",
  "Support hone par timing ya video settings dekhein."
 ],
 [
  "Preview media and mobile cropping.",
  "Media aur mobile cropping preview karein."
 ],
 [
  "Review category showcase structure.",
  "Category showcase structure dekhein."
 ],
 [
  "Review labels, media and target links.",
  "Labels, media aur target links dekhein."
 ],
 [
  "Verify category tiles in preview.",
  "Preview mein category tiles verify karein."
 ],
 [
  "Review selection and card layout.",
  "Selection aur card layout dekhein."
 ],
 [
  "Check stock, price and imagery consistency.",
  "Stock, price aur imagery consistency check karein."
 ],
 [
  "Verify featured section preview.",
  "Featured section preview verify karein."
 ],
 [
  "Review collection content and layout.",
  "Collection content aur layout dekhein."
 ],
 [
  "Review media and product selection.",
  "Media aur product selection dekhein."
 ],
 [
  "Verify collection cards and links.",
  "Collection cards aur links verify karein."
 ],
 [
  "Review wishlist appearance and visibility.",
  "Wishlist appearance aur visibility dekhein."
 ],
 [
  "Save an approved draft.",
  "Approved draft save karein."
 ],
 [
  "Test add/remove wishlist with test data.",
  "Test data se wishlist add/remove test karein."
 ],
 [
  "Review search, sorting and filter settings.",
  "Search, sorting aur filter settings dekhein."
 ],
 [
  "Check catalog visibility and layout.",
  "Catalog visibility aur layout check karein."
 ],
 [
  "Test search and filters with sample products.",
  "Sample products se search aur filters test karein."
 ],
 [
  "Review typography and error page settings.",
  "Typography aur error page settings dekhein."
 ],
 [
  "Check readability and fallback page.",
  "Readability aur fallback page check karein."
 ],
 [
  "Preview desktop/mobile and save intended design.",
  "Desktop/mobile preview karein aur intended design save karein."
 ],
 [
  "Review supported animation and target section.",
  "Supported animation aur target section dekhein."
 ],
 [
  "Check motion and mobile usability.",
  "Motion aur mobile usability check karein."
 ],
 [
  "Preview an intended effect; activation is optional.",
  "Intended effect preview karein; activation optional hai."
 ],
 [
  "Review design selection and schedule.",
  "Design selection aur schedule dekhein."
 ],
 [
  "Check time zone and intended publication time.",
  "Time zone aur intended publication time check karein."
 ],
 [
  "Review scheduled status; do not publish solely for certification.",
  "Scheduled status dekhein; sirf certification ke liye publish na karein."
 ],
 [
  "Select a test design or page.",
  "Test design ya page select karein."
 ],
 [
  "Run available mobile checks and identify results.",
  "Available mobile checks run karein aur results pehchanein."
 ],
 [
  "Review findings and retest after approved corrections.",
  "Findings dekhein aur approved corrections ke baad retest karein."
 ],
 [
  "Review grid, sorting and filter placement.",
  "Grid, sorting aur filter placement dekhein."
 ],
 [
  "Review product cards and paging/lazy loading.",
  "Product cards aur paging/lazy loading dekhein."
 ],
 [
  "Test catalog navigation in preview.",
  "Preview mein catalog navigation test karein."
 ],
 [
  "Review copy and optional images.",
  "Copy aur optional images dekhein."
 ],
 [
  "Check layout and readability.",
  "Layout aur readability check karein."
 ],
 [
  "Preview and save approved draft.",
  "Approved draft preview aur save karein."
 ],
 [
  "Review footer copy and valid social links.",
  "Footer copy aur valid social links dekhein."
 ],
 [
  "Check visibility and alignment.",
  "Visibility aur alignment check karein."
 ],
 [
  "Test footer links in preview.",
  "Preview mein footer links test karein."
 ],
 [
  "Review supported languages and default language.",
  "Supported languages aur default language dekhein."
 ],
 [
  "Review translations for enabled languages.",
  "Enabled languages ki translations dekhein."
 ],
 [
  "Test language switching when enabled.",
  "Enabled ho to language switching test karein."
 ],
 [
  "Review text and target pages.",
  "Text aur target pages dekhein."
 ],
 [
  "Review appearance and visibility.",
  "Appearance aur visibility dekhein."
 ],
 [
  "Preview selected pages on desktop/mobile.",
  "Selected pages desktop/mobile par preview karein."
 ],
 [
  "Review category images and labels.",
  "Category images aur labels dekhein."
 ],
 [
  "Check alignment and target links.",
  "Alignment aur target links check karein."
 ],
 [
  "Verify category navigation in preview.",
  "Preview mein category navigation verify karein."
 ],
 [
  "Review images and responsive layout.",
  "Images aur responsive layout dekhein."
 ],
 [
  "Check crop, readability and links.",
  "Crop, readability aur links check karein."
 ],
 [
  "Test both mobile and desktop.",
  "Mobile aur desktop dono test karein."
 ],
 [
  "Review sections, links and colors.",
  "Sections, links aur colors dekhein."
 ],
 [
  "Check social and policy destinations.",
  "Social aur policy destinations check karein."
 ],
 [
  "Test footer at both breakpoints.",
  "Dono breakpoints par footer test karein."
 ],
 [
  "Review store title and description.",
  "Store title aur description dekhein."
 ],
 [
  "Check indexing and canonical intent.",
  "Indexing aur canonical intent check karein."
 ],
 [
  "Inspect metadata after authorized save.",
  "Authorized save ke baad metadata inspect karein."
 ],
 [
  "Review selected product SEO title and description.",
  "Selected product ka SEO title aur description dekhein."
 ],
 [
  "Check URL and indexing options.",
  "URL aur indexing options check karein."
 ],
 [
  "Inspect product page metadata.",
  "Product page metadata inspect karein."
 ],
 [
  "Review selected category metadata.",
  "Selected category metadata dekhein."
 ],
 [
  "Check indexing settings before save.",
  "Save se pehle indexing settings check karein."
 ],
 [
  "Inspect category landing page.",
  "Category landing page inspect karein."
 ],
 [
  "Review selected collection metadata.",
  "Selected collection metadata dekhein."
 ],
 [
  "Check canonical and indexing options.",
  "Canonical aur indexing options check karein."
 ],
 [
  "Inspect public collection or preview.",
  "Public collection ya preview inspect karein."
 ],
 [
  "Review sitemap, canonical and indexability.",
  "Sitemap, canonical aur indexability dekhein."
 ],
 [
  "Review fixes without blocking intended public URLs.",
  "Intended public URLs block kiye baghair fixes dekhein."
 ],
 [
  "Inspect sitemap and applicable URLs.",
  "Sitemap aur applicable URLs inspect karein."
 ],
 [
  "Review source and destination paths.",
  "Source aur destination paths dekhein."
 ],
 [
  "Check loops and conflicting rules.",
  "Loops aur conflicting rules check karein."
 ],
 [
  "Test an approved redirect, preferably in a test environment.",
  "Approved redirect preferably test environment mein test karein."
 ],
 [
  "Review current crawler rules.",
  "Current crawler rules dekhein."
 ],
 [
  "Review safe rule changes; avoid blocking public pages.",
  "Safe rule changes dekhein; public pages block na karein."
 ],
 [
  "Inspect generated robots.txt.",
  "Generated robots.txt inspect karein."
 ],
 [
  "Review GA4 property, web stream measurement ID, saved settings and realtime test; external proof remains separate.",
  "GA4 property, web stream measurement ID, saved settings aur realtime test dekhein; external proof alag hai."
 ],
 [
  "Review intended GTM web container.",
  "Intended GTM web container dekhein."
 ],
 [
  "Identify correct container ID field.",
  "Correct container ID field pehchanein."
 ],
 [
  "Review preview or Tag Assistant results; live tag publication is not required.",
  "Preview ya Tag Assistant results dekhein; live tag publication zaroori nahi."
 ],
 [
  "Review keywords and intended market.",
  "Keywords aur intended market dekhein."
 ],
 [
  "Distinguish unavailable ranking data from a zero result.",
  "Unavailable ranking data aur zero result ka farq samjhein."
 ],
 [
  "Compare equivalent reporting periods.",
  "Equivalent reporting periods compare karein."
 ],
 [
  "Review selected records.",
  "Selected records dekhein."
 ],
 [
  "Preview proposed values before application.",
  "Apply se pehle proposed values preview karein."
 ],
 [
  "Inspect sample metadata after approved change.",
  "Approved change ke baad sample metadata inspect karein."
 ],
 [
  "Review site ownership, sitemap submission and provider verification; no unverified success claim.",
  "Site ownership, sitemap submission aur provider verification dekhein; unverified success claim na karein."
 ],
 [
  "Select representative public URL.",
  "Representative public URL select karein."
 ],
 [
  "Review configured performance test and metrics.",
  "Configured performance test aur metrics dekhein."
 ],
 [
  "Compare retest after authorized improvements.",
  "Authorized improvements ke baad retest compare karein."
 ],
 [
  "Run available SEO checks.",
  "Available SEO checks run karein."
 ],
 [
  "Identify indexing, metadata and link findings.",
  "Indexing, metadata aur link findings pehchanein."
 ],
 [
  "Review corrective action and retest.",
  "Corrective action dekhein aur retest karein."
 ],
 [
  "Prepare a draft post with content and metadata.",
  "Content aur metadata ke sath draft post tayyar karein."
 ],
 [
  "Review images, links and publication settings.",
  "Images, links aur publication settings dekhein."
 ],
 [
  "Preview content; publish only with approval.",
  "Content preview karein; sirf approval par publish karein."
 ],
 [
  "Review eligible products and discount type/value.",
  "Eligible products aur discount type/value dekhein."
 ],
 [
  "Check displayed prices and eligibility.",
  "Displayed prices aur eligibility check karein."
 ],
 [
  "Test qualifying totals without a live purchase.",
  "Live purchase ke baghair qualifying totals test karein."
 ],
 [
  "Review unique coupon code and rules.",
  "Unique coupon code aur rules dekhein."
 ],
 [
  "Check dates, limits and eligibility.",
  "Dates, limits aur eligibility check karein."
 ],
 [
  "Test eligible and ineligible carts.",
  "Eligible aur ineligible carts test karein."
 ],
 [
  "Review consent and welcome discount.",
  "Consent aur welcome discount dekhein."
 ],
 [
  "Review supported sign-in and delivery options.",
  "Supported sign-in aur delivery options dekhein."
 ],
 [
  "Test subscription with a test account and consent.",
  "Test account aur consent se subscription test karein."
 ],
 [
  "Select period and campaign.",
  "Period aur campaign select karein."
 ],
 [
  "Review delivery, engagement and attribution.",
  "Delivery, engagement aur attribution dekhein."
 ],
 [
  "Review export and missing data; protect customer information.",
  "Export aur missing data dekhein; customer information protect karein."
 ],
 [
  "Identify eligible recovery records.",
  "Eligible recovery records pehchanein."
 ],
 [
  "Review consent and recovery rules before sending.",
  "Send karne se pehle consent aur recovery rules dekhein."
 ],
 [
  "Review recovered orders and campaign outcomes.",
  "Recovered orders aur campaign outcomes dekhein."
 ],
 [
  "Review supported trigger and audience.",
  "Supported trigger aur audience dekhein."
 ],
 [
  "Review message, timing, consent and provider.",
  "Message, timing, consent aur provider dekhein."
 ],
 [
  "Test without contacting real customers unless authorized.",
  "Authorization ke baghair real customers ko contact kiye bina test karein."
 ],
 [
  "Review points, referral or affiliate rules.",
  "Points, referral ya affiliate rules dekhein."
 ],
 [
  "Check eligibility and limits.",
  "Eligibility aur limits check karein."
 ],
 [
  "Test rewards and commission in an eligible scenario.",
  "Eligible scenario mein rewards aur commission test karein."
 ],
 [
  "Review permitted gift card values and availability.",
  "Permitted gift card values aur availability dekhein."
 ],
 [
  "Review issuance with test data; no forced live issuance.",
  "Test data se issuance dekhein; forced live issuance nahi."
 ],
 [
  "Test redemption and remaining balance securely.",
  "Redemption aur remaining balance securely test karein."
 ],
 [
  "Review selected courier, account and pickup details; actual connection separate.",
  "Selected courier, account aur pickup details dekhein; actual connection alag hai."
 ],
 [
  "Review charges, weight rules and city-specific checkout.",
  "Charges, weight rules aur city-specific checkout dekhein."
 ],
 [
  "Identify Executive-enabled market.",
  "Executive-enabled market pehchanein."
 ],
 [
  "Review shipping, currency and tax options.",
  "Shipping, currency aur tax options dekhein."
 ],
 [
  "Test destination checkout before activation.",
  "Activation se pehle destination checkout test karein."
 ],
 [
  "Identify available payment method for business country.",
  "Business country ke available payment methods pehchanein."
 ],
 [
  "Review merchant onboarding for an online gateway.",
  "Online gateway ke merchant onboarding ka review karein."
 ],
 [
  "Review secure credentials and sandbox environment.",
  "Secure credentials aur sandbox environment dekhein."
 ],
 [
  "Review supported webhook configuration.",
  "Supported webhook configuration dekhein."
 ],
 [
  "Review sandbox test and reconciliation; external proof separate.",
  "Sandbox test aur reconciliation dekhein; external proof alag hai."
 ],
 [
  "Select date range and filters.",
  "Date range aur filters select karein."
 ],
 [
  "Review totals and included statuses.",
  "Totals aur included statuses dekhein."
 ],
 [
  "Compare order records before export.",
  "Export se pehle order records compare karein."
 ],
 [
  "Select reporting period.",
  "Reporting period select karein."
 ],
 [
  "Identify cost, discount and revenue inputs and missing costs.",
  "Cost, discount, revenue inputs aur missing costs pehchanein."
 ],
 [
  "Reconcile with financial records.",
  "Financial records ke sath reconcile karein."
 ],
 [
  "Select period and metric.",
  "Period aur metric select karein."
 ],
 [
  "Review product quantities and revenue.",
  "Product quantities aur revenue dekhein."
 ],
 [
  "Explain stock and assortment decisions based on results.",
  "Results ki bunyaad par stock aur assortment decisions samjhayein."
 ],
 [
  "Select period and source.",
  "Period aur source select karein."
 ],
 [
  "Review available customer/session data.",
  "Available customer/session data dekhein."
 ],
 [
  "Check tracking before interpreting unavailable data.",
  "Unavailable data interpret karne se pehle tracking check karein."
 ],
 [
  "Select period.",
  "Period select karein."
 ],
 [
  "Compare sessions and orders consistently.",
  "Sessions aur orders consistently compare karein."
 ],
 [
  "Review consent and tracking limitations.",
  "Consent aur tracking limitations dekhein."
 ],
 [
  "Choose period.",
  "Period choose karein."
 ],
 [
  "Review included orders and revenue.",
  "Included orders aur revenue dekhein."
 ],
 [
  "Compare equivalent periods.",
  "Equivalent periods compare karein."
 ],
 [
  "Choose period and filter.",
  "Period aur filter choose karein."
 ],
 [
  "Review referral and campaign attribution.",
  "Referral aur campaign attribution dekhein."
 ],
 [
  "Check tracking if data missing.",
  "Data missing ho to tracking check karein."
 ],
 [
  "Choose reporting period.",
  "Reporting period choose karein."
 ],
 [
  "Review abandoned and recovered counts.",
  "Abandoned aur recovered counts dekhein."
 ],
 [
  "Compare recovery and campaign records.",
  "Recovery aur campaign records compare karein."
 ],
 [
  "Review repeat customer metrics.",
  "Repeat customer metrics dekhein."
 ],
 [
  "Compare equivalent periods with privacy safeguards.",
  "Privacy safeguards ke sath equivalent periods compare karein."
 ],
 [
  "Select supported dimensions and metrics.",
  "Supported dimensions aur metrics select karein."
 ],
 [
  "Apply filters and preview.",
  "Filters apply karke preview karein."
 ],
 [
  "Export only authorized records.",
  "Sirf authorized records export karein."
 ],
 [
  "Review visitor and traffic counts.",
  "Visitor aur traffic counts dekhein."
 ],
 [
  "Review tracking when data is unavailable.",
  "Data unavailable ho to tracking dekhein."
 ],
 [
  "Review notice and cookie categories.",
  "Notice aur cookie categories dekhein."
 ],
 [
  "Review consent-aware analytics configuration.",
  "Consent-aware analytics configuration dekhein."
 ],
 [
  "Test first visit, acceptance and rejection in fresh session.",
  "Fresh session mein first visit, acceptance aur rejection test karein."
 ],
 [
  "Review entitlement and fee.",
  "Entitlement aur fee dekhein."
 ],
 [
  "Review payment workflow; do not pay solely for certification.",
  "Payment workflow dekhein; sirf certification ke liye pay na karein."
 ],
 [
  "Review Executive approval status before configuration.",
  "Configuration se pehle Executive approval status dekhein."
 ],
 [
  "Review owned domain and exact DNS instructions.",
  "Owned domain aur exact DNS instructions dekhein."
 ],
 [
  "Review provider DNS record and verification status.",
  "Provider DNS record aur verification status dekhein."
 ],
 [
  "Review DNS, TLS and routing evidence before use.",
  "Use se pehle DNS, TLS aur routing evidence dekhein."
 ],
 [
  "Review applications and permissions.",
  "Applications aur permissions dekhein."
 ],
 [
  "Review fees and trust before approval; purchase optional.",
  "Approval se pehle fees aur trust dekhein; purchase optional hai."
 ],
 [
  "Review test and access revocation procedures.",
  "Test aur access revocation procedures dekhein."
 ],
 [
  "Review API reference, SDK and authentication.",
  "API reference, SDK aur authentication dekhein."
 ],
 [
  "Review least-privilege app registration.",
  "Minimum permissions wali app registration dekhein."
 ],
 [
  "Test supported sandbox requests.",
  "Supported sandbox requests test karein."
 ],
 [
  "Review permissions and endpoints.",
  "Permissions aur endpoints dekhein."
 ],
 [
  "Review scoped credential creation and storage.",
  "Scoped credential creation aur storage dekhein."
 ],
 [
  "Test authorized request and review revocation; do not revoke required live keys.",
  "Authorized request test karein aur revocation dekhein; required live keys revoke na karein."
 ],
 [
  "Review supported events and HTTPS destination.",
  "Supported events aur HTTPS destination dekhein."
 ],
 [
  "Review secret storage and signature validation.",
  "Secret storage aur signature validation dekhein."
 ],
 [
  "Review test delivery and retries; actual evidence separate.",
  "Test delivery aur retries dekhein; actual evidence alag hai."
 ],
 [
  "Review merchant-approved AI features, Executive access and safe draft/FAQ test.",
  "Merchant-approved AI features, Executive access aur safe draft/FAQ test dekhein."
 ],
 [
  "Review branding, published products and store URL.",
  "Branding, published products aur store URL dekhein."
 ],
 [
  "Review required payment and shipping setup.",
  "Required payment aur shipping setup dekhein."
 ],
 [
  "Review test order and public readiness; no forced publication.",
  "Test order aur public readiness dekhein; forced publication nahi."
 ],
 [
  "Review editable profile fields.",
  "Editable profile fields dekhein."
 ],
 [
  "Review password reset; do not reset solely for guide completion.",
  "Password reset ka review karein; sirf guide completion ke liye reset na karein."
 ],
 [
  "Review account security and shared-device sign-out.",
  "Account security aur shared-device sign-out dekhein."
 ],
 [
  "Review invitation and minimum permissions.",
  "Invitation aur minimum permissions dekhein."
 ],
 [
  "Review staff sign-in setup without creating unnecessary accounts.",
  "Unnecessary accounts banaye baghair staff sign-in setup dekhein."
 ],
 [
  "Review revocation; only revoke when authorized.",
  "Revocation dekhein; sirf authorization par revoke karein."
 ],
 [
  "Review ticket creation without secrets.",
  "Secrets ke baghair ticket creation dekhein."
 ],
 [
  "Review safe diagnostics and screenshots.",
  "Safe diagnostics aur screenshots dekhein."
 ],
 [
  "Review response and resolution; no false support requests.",
  "Response aur resolution dekhein; false support requests nahi."
 ],
 [
  "Review installation and configuration options.",
  "Installation aur configuration options dekhein."
 ],
 [
  "Review permitted branding settings.",
  "Permitted branding settings dekhein."
 ],
 [
  "Review supported installation and navigation/offline behavior.",
  "Supported installation aur navigation/offline behavior dekhein."
 ],
 [
  "Review eligible catalog, feed export and skipped products; manual upload is not API connection.",
  "Eligible catalog, feed export aur skipped products dekhein; manual upload API connection nahi."
 ],
 [
  "Review approved OAuth, account selection and disconnection without forcing authorization.",
  "Approved OAuth, account selection aur disconnection dekhein; authorization force na karein."
 ],
 [
  "Review suppliers, replenishment, purchase orders and physical receipt; do not order goods solely for certification.",
  "Suppliers, replenishment, purchase orders aur physical receipt dekhein; sirf certification ke liye goods order na karein."
 ],
 [
  "Review approved supplier API, draft submission and recovery; no forced external writes.",
  "Approved supplier API, draft submission aur recovery dekhein; external writes force na karein."
 ],
 [
  "Review channel prerequisites, supported operations and errors; actual connection separate.",
  "Channel prerequisites, supported operations aur errors dekhein; actual connection alag hai."
 ],
 [
  "Review Merchant Center business account and website verification.",
  "Merchant Center business account aur website verification dekhein."
 ],
 [
  "Review approved Cloud/service-account credentials and access.",
  "Approved Cloud/service-account credentials aur access dekhein."
 ],
 [
  "Review Buildzy direct API settings and test result.",
  "Buildzy direct API settings aur test result dekhein."
 ],
 [
  "Review shared Meta portfolio, catalog, authorization and product submission scope.",
  "Shared Meta portfolio, catalog, authorization aur product submission scope dekhein."
 ],
 [
  "Review website checkout attribution and campaign links.",
  "Website checkout attribution aur campaign links dekhein."
 ],
 [
  "Review Facebook association, source links and separate evidence.",
  "Facebook association, source links aur separate evidence dekhein."
 ],
 [
  "Review Instagram association, source links and separate evidence.",
  "Instagram association, source links aur separate evidence dekhein."
 ],
 [
  "Review seller credentials and permitted account operations.",
  "Seller credentials aur permitted account operations dekhein."
 ],
 [
  "Review SKU mapping and inventory reconciliation without unauthorized writes.",
  "Unauthorized writes ke baghair SKU mapping aur inventory reconciliation dekhein."
 ],
 [
  "Review seller authorization and permitted account operations.",
  "Seller authorization aur permitted account operations dekhein."
 ],
 [
  "Review eBay seller app, environment, finance signing when applicable and submission scope.",
  "eBay seller app, environment, applicable finance signing aur submission scope dekhein."
 ],
 [
  "Review seller authorization, approved credentials and listing lookup.",
  "Seller authorization, approved credentials aur listing lookup dekhein."
 ]
]);
export const romanMandatoryText=en=>rules.get(en)||null;
