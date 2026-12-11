// Exact-source Roman Urdu base guide instructions.
const text=new Map([
 [
  "Choose your business type and preview a matching template.",
  "Business type choose karein aur matching template preview karein."
 ],
 [
  "Apply the template, add products, then configure checkout, shipping and payments.",
  "Template apply karein, products add karein, phir checkout, shipping aur payments configure karein."
 ],
 [
  "Preview the storefront on desktop and mobile before publishing.",
  "Publish se pehle storefront desktop aur mobile par preview karein."
 ],
 [
  "Choose manual or draft order and select a customer.",
  "Manual ya draft order choose karein aur customer select karein."
 ],
 [
  "Add products and quantities, review shipping, tax and payment totals.",
  "Products aur quantities add karein, shipping, tax aur payment totals review karein."
 ],
 [
  "Save the draft or confirm the order; verify inventory and payment status.",
  "Draft save ya order confirm karein; inventory aur payment status verify karein."
 ],
 [
  "Review risk settings and select rules appropriate for your store.",
  "Risk settings review karein aur apne store ke liye suitable rules select karein."
 ],
 [
  "Open flagged orders and inspect the evidence before approving or rejecting.",
  "Flagged orders kholein aur approve/reject se pehle evidence check karein."
 ],
 [
  "Record the review decision; do not treat a risk score as proof of fraud.",
  "Review decision record karein; risk score ko fraud ka proof na samjhein."
 ],
 [
  "Configure support availability and publish accurate FAQs.",
  "Support availability configure karein aur accurate FAQs publish karein."
 ],
 [
  "Open the ticket queue and review the customer request.",
  "Ticket queue kholein aur customer request review karein."
 ],
 [
  "Reply using the secure ticket workflow and close only resolved tickets.",
  "Secure ticket workflow se reply karein aur sirf resolved tickets close karein."
 ],
 [
  "Configure the selling location and staff permissions.",
  "Selling location aur staff permissions configure karein."
 ],
 [
  "Select products, quantities and customer if applicable.",
  "Products, quantities aur applicable customer select karein."
 ],
 [
  "Review totals, collect payment and confirm sale; check stock and receipt.",
  "Totals review karein, payment collect karke sale confirm karein; stock aur receipt check karein."
 ],
 [
  "Configure wholesale eligibility and pricing rules.",
  "Wholesale eligibility aur pricing rules configure karein."
 ],
 [
  "Review customer approval and applicable minimum order quantities.",
  "Customer approval aur applicable minimum order quantities review karein."
 ],
 [
  "Test a wholesale order with an approved customer account.",
  "Approved customer account se wholesale order test karein."
 ],
 [
  "Search or filter customers and open a record.",
  "Customers search ya filter karein aur record kholein."
 ],
 [
  "Review order history and update permitted customer details.",
  "Order history review karein aur permitted customer details update karein."
 ],
 [
  "Protect customer information and verify changes.",
  "Customer information protect karein aur changes verify karein."
 ],
 [
  "Review abandoned checkout records and eligible recovery contacts.",
  "Abandoned checkout records aur eligible recovery contacts review karein."
 ],
 [
  "Configure recovery rules and consent before sending reminders.",
  "Reminders send karne se pehle recovery rules aur consent configure karein."
 ],
 [
  "Review recovered orders and campaign results.",
  "Recovered orders aur campaign results review karein."
 ],
 [
  "Choose a supported trigger and audience.",
  "Supported trigger aur audience choose karein."
 ],
 [
  "Configure message, timing and delivery provider; respect consent.",
  "Message, timing aur delivery provider configure karein; consent ka khayal rakhein."
 ],
 [
  "Test the workflow before enabling it and review delivery results.",
  "Workflow enable karne se pehle test karein aur delivery results review karein."
 ],
 [
  "Configure points, referral or affiliate reward rules.",
  "Points, referral ya affiliate reward rules configure karein."
 ],
 [
  "Set eligibility and redemption limits, then save.",
  "Eligibility aur redemption limits set karke save karein."
 ],
 [
  "Test an eligible checkout and verify reward and commission records.",
  "Eligible checkout test karein aur reward aur commission records verify karein."
 ],
 [
  "Configure gift card value and availability.",
  "Gift card value aur availability configure karein."
 ],
 [
  "Create or issue a card using the screen controls.",
  "Screen controls se card create ya issue karein."
 ],
 [
  "Test redemption and confirm remaining balance; protect gift codes.",
  "Redemption test karein aur remaining balance confirm karein; gift codes protect karein."
 ],
 [
  "Select products and choose the discount type and value.",
  "Products select karein aur discount type aur value choose karein."
 ],
 [
  "Review sale prices and promotion eligibility.",
  "Sale prices aur promotion eligibility review karein."
 ],
 [
  "Save and check the displayed price and checkout total.",
  "Save karein aur displayed price aur checkout total check karein."
 ],
 [
  "Create a coupon with a unique code and discount rules.",
  "Unique code aur discount rules ke sath coupon banayein."
 ],
 [
  "Set eligibility, dates and usage limits where supported.",
  "Support hone par eligibility, dates aur usage limits set karein."
 ],
 [
  "Test a qualifying and non-qualifying checkout.",
  "Qualifying aur non-qualifying checkout test karein."
 ],
 [
  "Configure subscription consent and welcome discount.",
  "Subscription consent aur welcome discount configure karein."
 ],
 [
  "Enable only supported sign-in and delivery options.",
  "Sirf supported sign-in aur delivery options enable karein."
 ],
 [
  "Subscribe with a test account and verify discount and subscriber record.",
  "Test account se subscribe karein aur discount aur subscriber record verify karein."
 ],
 [
  "Select the reporting period and campaign.",
  "Reporting period aur campaign select karein."
 ],
 [
  "Compare delivery, engagement and order attribution where available.",
  "Available delivery, engagement aur order attribution compare karein."
 ],
 [
  "Export or record results and investigate missing data.",
  "Results export ya record karein aur missing data investigate karein."
 ],
 [
  "Enter store title and description.",
  "Store title aur description enter karein."
 ],
 [
  "Review indexing and canonical settings.",
  "Indexing aur canonical settings review karein."
 ],
 [
  "Save and check the public page metadata.",
  "Save karke public page metadata check karein."
 ],
 [
  "Select a product and enter its SEO title and description.",
  "Product select karein aur uska SEO title aur description enter karein."
 ],
 [
  "Review URL and indexing options.",
  "URL aur indexing options review karein."
 ],
 [
  "Save and inspect the product page metadata.",
  "Save karke product page metadata inspect karein."
 ],
 [
  "Select a category and edit its title and description.",
  "Category select karein aur title aur description edit karein."
 ],
 [
  "Review indexing settings and save.",
  "Indexing settings review karke save karein."
 ],
 [
  "Check the category landing page.",
  "Category landing page check karein."
 ],
 [
  "Select a collection and edit its search metadata.",
  "Collection select karein aur search metadata edit karein."
 ],
 [
  "Review canonical and indexing settings.",
  "Canonical aur indexing settings review karein."
 ],
 [
  "Save and verify the public collection.",
  "Save karke public collection verify karein."
 ],
 [
  "Review sitemap, canonical URLs and indexing settings.",
  "Sitemap, canonical URLs aur indexing settings review karein."
 ],
 [
  "Resolve reported issues without blocking intended public pages.",
  "Intended public pages block kiye baghair reported issues resolve karein."
 ],
 [
  "Verify the public sitemap and affected URLs.",
  "Public sitemap aur affected URLs verify karein."
 ],
 [
  "Enter the old path and intended destination.",
  "Purana path aur intended destination enter karein."
 ],
 [
  "Avoid redirect loops and conflicting rules.",
  "Redirect loops aur conflicting rules se bachein."
 ],
 [
  "Save and test the old address in a new tab.",
  "Save karke purana address new tab mein test karein."
 ],
 [
  "Review existing crawler rules.",
  "Existing crawler rules review karein."
 ],
 [
  "Adjust only rules needed for your public store.",
  "Sirf public store ke liye zaroori rules adjust karein."
 ],
 [
  "Save and inspect robots.txt; avoid accidentally blocking the storefront.",
  "Save karke robots.txt inspect karein; ghalti se storefront block na karein."
 ],
 [
  "Create or select a Google Tag Manager web container.",
  "Google Tag Manager web container create ya select karein."
 ],
 [
  "Enter its container ID in the integration settings.",
  "Integration settings mein container ID enter karein."
 ],
 [
  "Publish the intended tags and verify with Tag Assistant.",
  "Intended tags publish karein aur Tag Assistant se verify karein."
 ],
 [
  "Add relevant search keywords and choose the applicable market.",
  "Relevant search keywords add karein aur applicable market choose karein."
 ],
 [
  "Review available ranking data after collection.",
  "Collection ke baad available ranking data review karein."
 ],
 [
  "Compare results over time; missing data is not zero ranking.",
  "Waqt ke sath results compare karein; missing data zero ranking nahi hai."
 ],
 [
  "Choose consent notice text and applicable cookie categories.",
  "Consent notice text aur applicable cookie categories choose karein."
 ],
 [
  "Configure analytics consent behavior before saving.",
  "Save se pehle analytics consent behavior configure karein."
 ],
 [
  "Test first visit, rejection and acceptance in a fresh browser session.",
  "Fresh browser session mein first visit, rejection aur acceptance test karein."
 ],
 [
  "Choose the products or pages to update.",
  "Update karne wale products ya pages choose karein."
 ],
 [
  "Review generated or imported SEO values before applying.",
  "Apply se pehle generated ya imported SEO values review karein."
 ],
 [
  "Verify a sample of updated public pages.",
  "Updated public pages ka sample verify karein."
 ],
 [
  "Select the public page to analyze.",
  "Analyze karne ke liye public page select karein."
 ],
 [
  "Run the configured performance tool and review reported metrics.",
  "Configured performance tool run karein aur reported metrics review karein."
 ],
 [
  "Apply improvements and retest the same URL.",
  "Improvements apply karein aur same URL retest karein."
 ],
 [
  "Run the available SEO checks.",
  "Available SEO checks run karein."
 ],
 [
  "Review indexing, metadata and link warnings.",
  "Indexing, metadata aur link warnings review karein."
 ],
 [
  "Resolve issues and rerun the checks.",
  "Issues resolve karke checks dobara run karein."
 ],
 [
  "Create a post with title, content and search metadata.",
  "Title, content aur search metadata ke sath post banayein."
 ],
 [
  "Review images, links and publication settings.",
  "Images, links aur publication settings review karein."
 ],
 [
  "Publish only when ready and inspect the public post.",
  "Sirf ready hone par publish karein aur public post inspect karein."
 ],
 [
  "Select a date range and any available filters.",
  "Date range aur available filters select karein."
 ],
 [
  "Review order totals and status inclusion.",
  "Order totals aur included statuses review karein."
 ],
 [
  "Compare with order records before exporting.",
  "Export se pehle order records se compare karein."
 ],
 [
  "Set the reporting period.",
  "Reporting period set karein."
 ],
 [
  "Review recorded costs, discounts and revenue; missing costs affect results.",
  "Recorded costs, discounts aur revenue review karein; missing costs results affect karti hain."
 ],
 [
  "Reconcile the report against financial records.",
  "Report ko financial records ke sath reconcile karein."
 ],
 [
  "Select a reporting period and ranking metric.",
  "Reporting period aur ranking metric select karein."
 ],
 [
  "Review product quantities and revenue.",
  "Product quantities aur revenue review karein."
 ],
 [
  "Use the results to review stock and assortment decisions.",
  "Results se stock aur assortment decisions review karein."
 ],
 [
  "Select a date range and acquisition source.",
  "Date range aur acquisition source select karein."
 ],
 [
  "Review new customer and session data where available.",
  "Available new customer aur session data review karein."
 ],
 [
  "Confirm tracking configuration before interpreting unavailable metrics.",
  "Unavailable metrics interpret karne se pehle tracking configuration confirm karein."
 ],
 [
  "Select the reporting period.",
  "Reporting period select karein."
 ],
 [
  "Review sessions and completed orders using consistent definitions.",
  "Consistent definitions se sessions aur completed orders review karein."
 ],
 [
  "Check analytics consent and tracking if conversion data is unavailable.",
  "Conversion data unavailable ho to analytics consent aur tracking check karein."
 ],
 [
  "Choose a reporting period.",
  "Reporting period choose karein."
 ],
 [
  "Review included orders and order revenue.",
  "Included orders aur order revenue review karein."
 ],
 [
  "Compare average order value across equivalent periods.",
  "Equivalent periods mein average order value compare karein."
 ],
 [
  "Choose a date range and traffic source filter.",
  "Date range aur traffic source filter choose karein."
 ],
 [
  "Review recorded referrals and campaign attribution.",
  "Recorded referrals aur campaign attribution review karein."
 ],
 [
  "Check tracking configuration if traffic is missing.",
  "Traffic missing ho to tracking configuration check karein."
 ],
 [
  "Review abandoned and recovered checkout counts.",
  "Abandoned aur recovered checkout counts review karein."
 ],
 [
  "Compare recovery outcomes with campaign records.",
  "Recovery outcomes campaign records se compare karein."
 ],
 [
  "Select a date range.",
  "Date range select karein."
 ],
 [
  "Review repeat customer metrics and available order history.",
  "Repeat customer metrics aur available order history review karein."
 ],
 [
  "Compare equivalent periods and respect customer privacy.",
  "Equivalent periods compare karein aur customer privacy ka khayal rakhein."
 ],
 [
  "Select the available report dimensions and metrics.",
  "Available report dimensions aur metrics select karein."
 ],
 [
  "Apply date and other filters, then preview results.",
  "Date aur dusre filters apply karke results preview karein."
 ],
 [
  "Export only the records you are authorized to access.",
  "Sirf woh records export karein jin ka access authorized hai."
 ],
 [
  "Review visitor and traffic counts.",
  "Visitor aur traffic counts review karein."
 ],
 [
  "Verify the tracking setup if data is unavailable.",
  "Data unavailable ho to tracking setup verify karein."
 ],
 [
  "Review your active plan and expiry date.",
  "Active plan aur expiry date review karein."
 ],
 [
  "Choose an available renewal plan if needed.",
  "Zaroorat par available renewal plan choose karein."
 ],
 [
  "Follow payment instructions and wait for confirmed activation.",
  "Payment instructions follow karein aur confirmed activation ka intezar karein."
 ],
 [
  "Filter templates by business category and tier.",
  "Business category aur tier se templates filter karein."
 ],
 [
  "Preview desktop and mobile layouts.",
  "Desktop aur mobile layouts preview karein."
 ],
 [
  "Apply an available template and review the store before publishing.",
  "Available template apply karein aur publish se pehle store review karein."
 ],
 [
  "Select an Executive-enabled market.",
  "Executive-enabled market select karein."
 ],
 [
  "Configure supported shipping, currency and tax options.",
  "Supported shipping, currency aur tax options configure karein."
 ],
 [
  "Test checkout for the destination before enabling sales.",
  "Sales enable karne se pehle destination ka checkout test karein."
 ],
 [
  "Review your account details and update the allowed profile fields.",
  "Account details review karein aur allowed profile fields update karein."
 ],
 [
  "Use the official password reset flow to change your password.",
  "Password change karne ke liye official password reset flow use karein."
 ],
 [
  "Review security settings and sign out from shared devices.",
  "Security settings review karein aur shared devices se sign out karein."
 ],
 [
  "Create a staff invitation and assign only necessary permissions.",
  "Staff invitation create karein aur sirf zaroori permissions assign karein."
 ],
 [
  "Ask the staff member to complete their own sign-in setup.",
  "Staff member ko apna sign-in setup complete karne ko kahein."
 ],
 [
  "Review access and revoke permissions when no longer needed.",
  "Access review karein aur zaroorat khatam hone par permissions revoke karein."
 ],
 [
  "Create a ticket describing the issue without passwords or API keys.",
  "Password ya API keys ke baghair issue describe karta ticket create karein."
 ],
 [
  "Include relevant error messages and safe screenshots.",
  "Relevant error messages aur safe screenshots include karein."
 ],
 [
  "Review responses and close the ticket when resolved.",
  "Responses review karein aur resolve hone par ticket close karein."
 ],
 [
  "Review the mobile app configuration and available installation options.",
  "Mobile app configuration aur available installation options review karein."
 ],
 [
  "Save permitted branding and settings.",
  "Permitted branding aur settings save karein."
 ],
 [
  "Install from a supported browser and test navigation and offline behavior.",
  "Supported browser se install karein aur navigation aur offline behavior test karein."
 ],
 [
  "Review API permissions and supported endpoints.",
  "API permissions aur supported endpoints review karein."
 ],
 [
  "Create a scoped credential and store it securely outside public code.",
  "Scoped credential create karein aur public code se bahar securely store karein."
 ],
 [
  "Test an authorized request and revoke credentials no longer needed.",
  "Authorized request test karein aur unnecessary credentials revoke karein."
 ],
 [
  "Select supported events and configure an HTTPS destination.",
  "Supported events select karein aur HTTPS destination configure karein."
 ],
 [
  "Store signing secrets securely and validate incoming signatures.",
  "Signing secrets securely store karein aur incoming signatures validate karein."
 ],
 [
  "Send a test event and review delivery status and retries.",
  "Test event send karein aur delivery status aur retries review karein."
 ],
 [
  "Review the API reference, SDK and authorization flow.",
  "API reference, SDK aur authorization flow review karein."
 ],
 [
  "Register or authorize an application with minimum scopes.",
  "Minimum scopes ke sath application register ya authorize karein."
 ],
 [
  "Test in the sandbox before connecting real merchant data.",
  "Real merchant data connect karne se pehle sandbox mein test karein."
 ],
 [
  "Browse available applications and review requested permissions.",
  "Available applications browse karein aur requested permissions review karein."
 ],
 [
  "Approve only trusted applications and applicable fees.",
  "Sirf trusted applications aur applicable fees approve karein."
 ],
 [
  "Test the application and revoke access when no longer required.",
  "Application test karein aur zaroorat khatam hone par access revoke karein."
 ],
 [
  "Enter the store name, logo and browser title.",
  "Store name, logo aur browser title enter karein."
 ],
 [
  "Review branding and public store address.",
  "Branding aur public store address review karein."
 ],
 [
  "Save and preview the storefront.",
  "Save karke storefront preview karein."
 ],
 [
  "Choose single-page or sequential checkout where available.",
  "Available hone par single-page ya sequential checkout choose karein."
 ],
 [
  "Configure visible cart, shipping, payment and thank-you elements.",
  "Visible cart, shipping, payment aur thank-you elements configure karein."
 ],
 [
  "Test a complete checkout on desktop and mobile.",
  "Desktop aur mobile par complete checkout test karein."
 ],
 [
  "Configure the available customer sign-in and registration layout.",
  "Available customer sign-in aur registration layout configure karein."
 ],
 [
  "Choose required or optional sign-in according to your store policy.",
  "Store policy ke mutabiq required ya optional sign-in choose karein."
 ],
 [
  "Test both guest and authenticated customer flows.",
  "Guest aur authenticated customer flows dono test karein."
 ],
 [
  "Enter announcement text and select the intended pages.",
  "Announcement text enter karein aur intended pages select karein."
 ],
 [
  "Set appearance and visibility, then save.",
  "Appearance aur visibility set karke save karein."
 ],
 [
  "Preview each selected page on desktop and mobile.",
  "Har selected page desktop aur mobile par preview karein."
 ],
 [
  "Select header elements and configure their order, size and colors.",
  "Header elements select karein aur order, size aur colors configure karein."
 ],
 [
  "Review navigation, search and cart controls.",
  "Navigation, search aur cart controls review karein."
 ],
 [
  "Save and test desktop and mobile header behavior.",
  "Save karke desktop aur mobile header behavior test karein."
 ],
 [
  "Select category artwork and configure images and labels.",
  "Category artwork select karein aur images aur labels configure karein."
 ],
 [
  "Review alignment and links.",
  "Alignment aur links review karein."
 ],
 [
  "Save and check category navigation.",
  "Save karke category navigation check karein."
 ],
 [
  "Select collection content and layout.",
  "Collection content aur layout select karein."
 ],
 [
  "Configure images and product selection.",
  "Images aur product selection configure karein."
 ],
 [
  "Save and preview collection links and cards.",
  "Save karke collection links aur cards preview karein."
 ],
 [
  "Configure banner images and layout for supported screen sizes.",
  "Supported screen sizes ke liye banner images aur layout configure karein."
 ],
 [
  "Review cropping, text readability and links.",
  "Cropping, text readability aur links review karein."
 ],
 [
  "Save and test on mobile and desktop.",
  "Save karke mobile aur desktop par test karein."
 ],
 [
  "Configure supported search, sorting and filter options.",
  "Supported search, sorting aur filter options configure karein."
 ],
 [
  "Review product visibility and catalog layout.",
  "Product visibility aur catalog layout review karein."
 ],
 [
  "Test searches and filters with existing products.",
  "Existing products se searches aur filters test karein."
 ],
 [
  "Configure wishlist appearance and supported visibility options.",
  "Wishlist appearance aur supported visibility options configure karein."
 ],
 [
  "Save the design.",
  "Design save karein."
 ],
 [
  "Test adding and removing an item from the storefront.",
  "Storefront se item add aur remove karke test karein."
 ],
 [
  "Choose typography and error-page settings.",
  "Typography aur error-page settings choose karein."
 ],
 [
  "Preview text readability and fallback pages.",
  "Text readability aur fallback pages preview karein."
 ],
 [
  "Save and test across screen sizes.",
  "Save karke mukhtalif screen sizes par test karein."
 ],
 [
  "Choose a section and available animation settings.",
  "Section aur available animation settings choose karein."
 ],
 [
  "Avoid distracting movement and check mobile behavior.",
  "Distracting movement se bachein aur mobile behavior check karein."
 ],
 [
  "Preview and save the intended effect.",
  "Intended effect preview aur save karein."
 ],
 [
  "Select the design to publish and the intended schedule.",
  "Publish karne wala design aur intended schedule select karein."
 ],
 [
  "Confirm time zone and publication time.",
  "Time zone aur publication time confirm karein."
 ],
 [
  "Review scheduled status and verify after publication.",
  "Scheduled status review karein aur publication ke baad verify karein."
 ],
 [
  "Select the page or design to test.",
  "Test karne ke liye page ya design select karein."
 ],
 [
  "Run available mobile checks and inspect reported issues.",
  "Available mobile checks run karein aur reported issues inspect karein."
 ],
 [
  "Fix layout problems and repeat the test.",
  "Layout problems fix karke test repeat karein."
 ],
 [
  "Configure footer sections, links and colors.",
  "Footer sections, links aur colors configure karein."
 ],
 [
  "Review social and policy links.",
  "Social aur policy links review karein."
 ],
 [
  "Save and test links on desktop and mobile.",
  "Save karke desktop aur mobile par links test karein."
 ],
 [
  "Add or edit navigation items and their destinations.",
  "Navigation items aur destinations add ya edit karein."
 ],
 [
  "Arrange items and configure available dropdown behavior.",
  "Items arrange karein aur available dropdown behavior configure karein."
 ],
 [
  "Save and test each link on the storefront.",
  "Save karke storefront par har link test karein."
 ],
 [
  "Upload banner media and configure text and layout.",
  "Banner media upload karein aur text aur layout configure karein."
 ],
 [
  "Set slide timing or video options where supported.",
  "Support hone par slide timing ya video options set karein."
 ],
 [
  "Save and test media playback and mobile cropping.",
  "Save karke media playback aur mobile cropping test karein."
 ],
 [
  "Choose category showcase layout and content.",
  "Category showcase layout aur content choose karein."
 ],
 [
  "Set labels, images and links.",
  "Labels, images aur links set karein."
 ],
 [
  "Save and verify category tiles.",
  "Save karke category tiles verify karein."
 ],
 [
  "Select featured products and card layout.",
  "Featured products aur card layout select karein."
 ],
 [
  "Review stock, prices and product images.",
  "Stock, prices aur product images review karein."
 ],
 [
  "Save and verify the featured section.",
  "Save karke featured section verify karein."
 ],
 [
  "Configure product grid, sorting and filter placement.",
  "Product grid, sorting aur filter placement configure karein."
 ],
 [
  "Review product cards and pagination or lazy loading settings.",
  "Product cards aur pagination ya lazy loading settings review karein."
 ],
 [
  "Save and test catalog navigation.",
  "Save karke catalog navigation test karein."
 ],
 [
  "Enter store story text and optional imagery.",
  "Store story text aur optional imagery enter karein."
 ],
 [
  "Choose layout and review readability.",
  "Layout choose karein aur readability review karein."
 ],
 [
  "Save and preview the story section.",
  "Save karke story section preview karein."
 ],
 [
  "Enter footer copy and valid social links.",
  "Footer copy aur valid social links enter karein."
 ],
 [
  "Review visibility and alignment.",
  "Visibility aur alignment review karein."
 ],
 [
  "Save and test the public footer.",
  "Save karke public footer test karein."
 ],
 [
  "Enable the languages your store supports and select a default.",
  "Store ki supported languages enable karein aur default select karein."
 ],
 [
  "Enter translations for applicable store content.",
  "Applicable store content ki translations enter karein."
 ],
 [
  "Save and test switching languages on the storefront.",
  "Save karke storefront par languages switch karna test karein."
 ],
 [
  "Review store branding, published products and public URL.",
  "Store branding, published products aur public URL review karein."
 ],
 [
  "Complete required payment and shipping setup.",
  "Required payment aur shipping setup complete karein."
 ],
 [
  "Open the public store and test an order before sharing the link.",
  "Link share karne se pehle public store kholein aur order test karein."
 ],
 [
  "Review custom-domain entitlement and applicable fee.",
  "Custom-domain entitlement aur applicable fee review karein."
 ],
 [
  "Submit payment using the approved method if required.",
  "Required ho to approved method se payment submit karein."
 ],
 [
  "Wait for Executive approval before configuring the domain.",
  "Domain configure karne se pehle Executive approval ka intezar karein."
 ],
 [
  "Enter a domain you control and copy the exact DNS instructions shown.",
  "Apne control wala domain enter karein aur displayed exact DNS instructions copy karein."
 ],
 [
  "Apply the records at your DNS provider and wait for verification.",
  "DNS provider par records apply karein aur verification ka intezar karein."
 ],
 [
  "Confirm DNS, TLS and routing readiness before directing customers to it.",
  "Customers ko direct karne se pehle DNS, TLS aur routing readiness confirm karein."
 ]
]);
export const romanGuideText=en=>text.get(en)||null;

for(const [en,roman] of Object.entries({
 "Marketplace OAuth authorization": "Marketplace OAuth ki authorization",
 "Product feed and channel selection": "Product feed aur channel selection",
 "Suppliers and automatic replenishment": "Suppliers aur automatic replenishment",
 "Direct supplier API integration": "Direct supplier API ki integration",
 "Channel operations": "Channel ke operations",
 "Create and verify Merchant Center account": "Merchant Center account banayein aur verify karein",
 "Google Cloud and service account credentials": "Google Cloud aur service account ki credentials",
 "Buildzy Google Merchant Center direct API": "Buildzy Google Merchant Center ki direct API",
 "Meta catalog and credentials": "Meta catalog aur credentials",
 "Meta website checkout": "Meta website ka checkout",
 "Amazon seller credentials": "Amazon seller ki credentials",
 "TikTok Shop authorization": "TikTok Shop ki authorization",
 "eBay seller app and credentials": "eBay seller app aur credentials",
 "Daraz seller authorization": "Daraz seller ki authorization",
 "Inventory reconciliation and supported operations": "Inventory reconciliation aur supported operations",
 "Facebook channel-specific verification": "Facebook channel ki alag verification",
 "Instagram channel-specific verification": "Instagram channel ki alag verification",
 "Barcode": "Barcode"
}))text.set(en,roman);
