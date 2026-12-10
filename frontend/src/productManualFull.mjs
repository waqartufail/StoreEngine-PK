// Source: Products.jsx, ProductMedia.jsx, InventoryTools.jsx, CanvasProductImport.jsx.
// Preserve original five checklist IDs; newly introduced sections append at index 5.
const field=(name,en,roman,example)=>({name,en,roman,example});
export const fullProductManual=[
{title:"Product Information",fields:[
field("Product Addition","Open Admin → Product Addition. Use Add a product for a new item.","Admin mein Product Addition kholein. Naya item Add a product se banayein.","Velvet Matte Lipstick"),
field("Product name","Enter the required name, up to 160 characters.","Product name enter karein, maximum 160 characters.","Velvet Matte Lipstick"),
field("Description","Enter the short description. Use Product Details for full formatted content.","Short description enter karein. Full formatted detail Product Details mein dein.","Smooth matte finish lipstick"),
field("Category","Enter one or more categories separated by commas.","Ek ya zyada categories comma se separate karke enter karein.","Makeup, Lip Care")]},
{title:"Pricing & Inventory",fields:[
field("Stock quantity","Enter available units. Variant stock is summed automatically; bundle stock is calculated from components.","Available stock enter karein. Variants ka total automatically calculate hota hai; bundle ka stock components se aata hai.","120"),
field("SKU","Enter your product reference, up to 80 characters.","Product ka reference SKU enter karein, maximum 80 characters.","COS-001"),
field("Price (PKR)","Enter the selling price greater than zero.","Selling price zero se zyada enter karein.","1250"),
field("Cost price (PKR)","Enter the purchase or production cost, zero or greater.","Purchase ya production cost enter karein.","650"),
field("Low stock threshold","Enter a whole number at which positive remaining stock is considered low.","Low stock ki limit whole number mein dein. Positive stock is limit tak low stock hoga.","15"),
field("Estimated gross profit per unit","Review selling price minus applicable promotion and cost, before other expenses.","Selling price se applicable discount aur cost minus hone ke baad estimated profit dekhein. Dusre expenses shamil nahi.","1250 − 650 = PKR 600")]},
{title:"Quantity & Shipping",fields:[
field("Net quantity","Enter actual contents; leave blank if not applicable. Pieces require whole numbers.","Actual contents enter karein; zaroorat na ho to blank rakhein. pcs whole number hona chahiye.","4"),
field("Product unit","Select g, ml or pcs according to the product.","Product ke mutabiq g, ml ya pcs select karein.","g"),
field("Packed shipping weight (kg)","Enter weight including packaging in kilograms, minimum 0.001.","Packing samet weight kg mein enter karein, minimum 0.001.","0.035 kg"),
field("Shipping charge (PKR)","Enter the product shipping fee, zero or greater. Checkout shipping rules determine final charges.","Product shipping fee enter karein. Final charges checkout ke shipping rules se calculate honge.","150")]},
{title:"Images & Variants",fields:[
field("Product variants","For non-bundle items, use variants when customers need to choose an option. All variants share the product price.","Non-bundle product mein customer options ke liye variants use karein. Sab variants ka product price same hai.","Shade"),
field("Variant dropdown label","Enter the option name, up to 80 characters, or leave blank for a generic selector.","Dropdown ka naam enter karein, maximum 80 characters. Generic selector ke liye blank rakhein.","Shade"),
field("Default dropdown text","Enter the initial prompt, up to 120 characters.","Dropdown ka initial prompt enter karein, maximum 120 characters.","Select Shade"),
field("Add variant","Press Add variant to create each row, up to 100 variants.","Har variant ke liye Add variant press karein, maximum 100.","Ruby Red"),
field("Variant value","Enter the option value in the row.","Row mein variant value enter karein.","Ruby Red"),
field("Variant SKU","Enter the variant reference.","Variant ka separate SKU enter karein.","COS-001-RED"),
field("Variant stock","Enter nonnegative stock for each variant. Total product stock is the sum.","Har variant ka stock enter karein. Product stock in sab ka total hai.","Red 40 + Pink 40 + Coral 40 = 120"),
field("Remove variant","Remove an unwanted variant row before saving. Review the resulting total stock.","Unwanted variant row Remove variant se hata dein aur total stock check karein.","Remove Coral"),
field("Product image URL (HTTPS)","Paste a direct public HTTPS image address; wait for a valid preview.","Direct public HTTPS image link paste karein aur preview check karein.","https://example.com/lipstick.jpg (illustrative)"),
field("Upload cover photo","Choose a JPEG, PNG or WebP file and wait until preparation finishes.","JPEG, PNG ya WebP choose karein aur photo prepare hone dein.","lipstick-front.jpg"),
field("Cover photo preview / Remove cover photo","Inspect the preview. Use Remove cover photo to clear it if needed.","Preview check karein. Photo hatani ho to Remove cover photo press karein.","Replace a blurry photo")]},
{title:"Publishing & Verification",fields:[
field("Published on storefront","Check to publish, uncheck to hide. A scheduled future date delays publication.","Publish karne ke liye check karein; hide karne ke liye uncheck. Future schedule publication delay karta hai.","Published: checked"),
field("Save product","Press Save product after required fields and image processing are complete. Check for Product saved.","Required fields aur photo preparation complete hone par Save product press karein. Product saved message check karein.","Product saved."),
field("Cancel editing","When editing an existing product, use Cancel editing to discard unsaved form changes.","Existing product edit karte waqt unsaved changes hatane ke liye Cancel editing press karein.","Return to Add a product"),
field("Storefront verification","Open the storefront and check category, price, image, stock and options.","Storefront open karke category, price, image, stock aur options verify karein.","Makeup → Velvet Matte Lipstick")]},
{title:"Barcode",fields:[
field("Generate barcode","Press Generate barcode to create a unique BZ-prefixed product code.","Generate barcode press karein. BZ se start hone wala code banega.","BZ-0123456789ABCDEF (sample)"),
field("Print barcode","When the barcode preview appears, press Print barcode and allow the print window.","Barcode preview aane par Print barcode press karein aur print window allow karein.","Print a label for the product")]},
{title:"Advanced product settings",fields:[
field("Product type — Physical product","Choose Physical product for tangible stock and shipping.","Physical items ke liye Physical product select karein.","Lipstick"),
field("Product type — Digital product","Choose Digital product for online-payment-only sales; deliver file or access manually after payment verification. No shipping charge.","Digital product online payment ke liye hai. Payment verify karke file ya access manually dein. Shipping charge nahi.","PDF guide"),
field("Product type — Product bundle","Choose Product bundle to combine physical non-variant products. Stock is calculated from components and variants are disabled.","Physical non-variant products combine karne ke liye Product bundle select karein. Stock components se calculate hota hai aur variants disabled hain.","Lipstick gift set"),
field("Add bundle component","Add a component and select an eligible existing product, excluding the current product.","Add bundle component press karke eligible existing product select karein.","Lipstick"),
field("Units per bundle","Enter 1–100 units per selected component; up to 20 components.","Har component ki units 1–100 enter karein; maximum 20 components.","2 lipsticks"),
field("Remove component","Remove an unwanted component before saving.","Unwanted component Remove component se hata dein.","Remove extra lipstick"),
field("Publish at (local time; optional)","Select local date and time for automatic publication of a published product. Leave blank for no schedule.","Published product ka local date/time set karein. Schedule nahi chahiye to blank rakhein.","20 December 2026, 10:00 AM"),
field("Custom fields / specifications — Add custom field","Add a field, then enter Field name and Value. Up to 20 fields; name up to 80 and value up to 1000 characters.","Add custom field press karein, Field name aur Value enter karein. Maximum 20 fields.","Finish: Matte"),
field("Remove field","Remove a custom specification row before saving.","Custom specification Remove field se hata dein.","Remove Finish")]},
{title:"Product stock & editing",fields:[
field("Product Name search","Type part of the product name to filter the stock list.","Product Name search mein naam ka hissa enter karein.","Lipstick"),
field("Stock status","Select All, In Stock, Out of Stock or Low Stock.","Stock status dropdown mein All, In Stock, Out of Stock ya Low Stock select karein.","Low Stock"),
field("Clear filters","Press Clear filters to reset search and stock status.","Clear filters se search aur stock status reset karein.","All"),
field("Product stock record","Review name, net size, SKU, visibility, schedule, type, profit, price, stock, packed weight, shipping and stock badge when shown.","Product row mein available details, visibility, price, stock aur shipping check karein.","Stock 120 · In Stock"),
field("Edit product","Select a product row to populate the editor; change fields and save.","Product row select karein, fields change karein aur Save product press karein.","Change price to 1300"),
field("Remove","Press Remove on the intended product and confirm removal from the catalog.","Sahi product par Remove press karein aur catalog se removal confirm karein.","Remove discontinued item"),
field("Inventory movement history","Open an existing product and inspect recorded dates, reasons, before/after stock and changes.","Existing product open karke history mein date, reason, purana/naya stock aur delta dekhein.","120 → 119 (−1)")]},
{title:"Inventory tools — Bulk product import",fields:[
field("Download CSV template","Download the template and retain its column names.","Download CSV template press karein aur column names same rakhein.","buildzy-template.csv"),
field("Prepare CSV","Fill 1–100 new products, maximum 1 MB. CSV does not include images or promotions. Set published=false to keep an item hidden.","1–100 products fill karein, file maximum 1 MB. Images/promotions CSV mein nahi. Hide karne ke liye published=false.","name=Velvet Matte Lipstick; published=false"),
field("Variants CSV cell","Put comma-separated variant names in a single quoted CSV cell, or use exported variant JSON for exact stock.","Variants ke naam ek quoted CSV cell mein comma se separate karein. Exact variant stock ke liye exported JSON use karein.",'"Ruby Red, Nude Pink, Coral"'),
field("Choose product CSV","Select the prepared .csv file; choosing alone does not import.","Choose product CSV se file select karein. Sirf select karne se import nahi hoga.","cosmetics.csv"),
field("Review products and stock split","Review the parsed count and allocation details. Named variants split total stock as evenly as possible in listed order.","Parsed count aur stock split review karein. Named variants mein stock listed order mein mumkin had tak barabar split hota hai.","120 / 3 = 40 each"),
field("Upload CSV","Press Upload CSV when valid rows are ready; imports create new products immediately. Review confirmation and stock list.","Valid rows ready hon to Upload CSV press karein. Naye products immediately create honge; confirmation aur stock list check karein.","40 products imported."),
field("Clear selected CSV","Clear the selected file and parsed preview before choosing a replacement.","Nayi file select karne se pehle Clear selected CSV press karein.","Clear cosmetics.csv"),
field("Export CSV","Export existing product records. Keep the file private because it includes cost prices.","Export CSV se existing products download karein. Cost prices ki wajah se file private rakhein.","buildzy-products.csv")]},
{title:"Inventory tools — Bulk edit",fields:[
field("Select / clear all","Select specific product checkboxes or use Select / clear all.","Products ke checkboxes select karein ya Select / clear all use karein.","Select 3 products"),
field("Field","Choose Selling price, Cost price, Stock (non-variant only), Category, Low stock threshold or Publication status.","Field dropdown se required field select karein. Stock sirf non-variant products ke liye.","Selling price"),
field("New value / Status","Enter the new value, or choose Published/Hidden for publication status.","New value enter karein ya publication ke liye Published/Hidden select karein.","1500"),
field("Apply to selected products","Review selection and value, then confirm Apply. Maximum 100 selected records.","Selection aur value review karke Apply confirm karein. Maximum 100 records.","Apply to 3 selected products")]},
{title:"Inventory tools — Barcode lookup",fields:[
field("Scan barcode or type code","Scan with a keyboard-wedge USB/Bluetooth scanner or type the product-level code.","USB/Bluetooth keyboard-wedge scanner se scan karein ya product code type karein.","BZ-0123456789ABCDEF (sample)"),
field("Find product","Press Enter or Find product to open the matching editor. If not found, check the code.","Enter ya Find product press karein. Barcode not found ho to code check karein.","Open Velvet Matte Lipstick")]}
];
