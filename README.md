# Store Engine

This release starts with an empty directory and no registered merchants, catalog or orders. Use the [fresh GitHub Pages and Codespace setup](checkout-service/SETUP.md) for shared mobile and laptop checkout. The complete source also includes the standalone browser and ASP.NET Core/PostgreSQL editions.

## Direct start

Extract the full ZIP. Open RUN-LOCAL.html to see the directory, admin.html for merchant registration, and owner.html for offline approvals. Keep the files together in the same browser profile. The offline Executive login is prefilled. On GitHub Pages, executive.html uses a private password generated during service initialization.

## Stock, ratings, newsletter offers and disclosures

| Where to go | What happens |
|---|---|
| **Admin → Product Addition** | The stock list follows completed checkouts while open. It checks for changes every eight seconds while visible and on return to the tab. Saving an outdated product edit prompts you to review the current quantity. |
| **Store → product detail → Customer ratings** | Choose one to five stars. The page shows average and count. Selecting another star in the same browser updates that vote. Ratings are anonymous and do not require a purchase. |
| **Admin → Product Details** | Select a product, fill **Product disclosures**, then **Save product details**. Line breaks are preserved. Use this field for ingredients, allergens, refurbished condition, excluded accessories or warranty terms. The section appears on that product when populated. |
| **Admin → Promotions → Newsletter welcome discount** | Enable the rule, set the percentage (initially 15) and the minimum product subtotal, then choose **Save newsletter rule**. Set the minimum to zero to allow any eligible bag. **View subscribers** shows addresses and redemption status to this store’s Admin. |
| **Store → Newsletter welcome offer** | The shopper gives email consent and subscribes. An eligible bag applies the discount automatically. The percentage applies to merchandise after product promotions. Shipping is charged separately. Checkout, the receipt and the Admin order all use the same amount. A successful redemption consumes the offer once. A failed checkout leaves it available. |

**Example.** Two products at PKR 1,000 each qualify for a 15% welcome discount of PKR 300. With PKR 200 shipping, the order total is PKR 1,900. An order for two units reduces a stock count of five to three. Repeating the same checkout request returns the original order number.

### Enable Google for newsletter subscribers

1. In Google Cloud, configure Google Auth Platform for the storefront. For a project in testing, add the intended Google test accounts under **Audience**.
2. Under **Clients**, create an OAuth client of type **Web application**. Add the customer storefront to **Authorized JavaScript origins**. For `https://ACCOUNT.github.io/REPO/` enter `https://ACCOUNT.github.io`. Include the port when testing on localhost.
3. Merchants can select and save the newsletter Google sign-in preference before platform configuration. Shoppers can use Google once the shared ID is configured. Paste the public client ID into **Owner → Platform Google sign-in → Save Google settings**. In each store use **Admin → Promotions → Enable Google sign-in for newsletter signup**. Select **Require Google sign-in** if every subscriber must use Google.
4. Save the newsletter rule and open the hosted store. After the shopper checks the newsletter consent box, the Google sign-in button appears. For local HTML file testing use the email option. Google requires a supported web origin. The hosted API verifies the Google credential before issuing an offer.

Email-only signup records the address and consent when entered. Google sign-in verifies the Google account email. The Admin subscriber list records signups and whether offers were redeemed. Sending newsletters requires a mailing service. [Google Identity setup](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid)

### Which checkout does the Admin see?

The GitHub Pages release sends every checkout to the configured Codespace service. The store ID in the customer URL identifies the merchant. The base URL lists active stores. The service writes stock and order information together in a private file and signals the merchant's Admin. Browser-only testing shares state within one browser profile. The ASP.NET edition uses PostgreSQL.

### Product photos and detail pages

1. In **Admin → Product Addition**, click a product to edit it. Paste a public HTTPS image address into **Product image URL**, or use **Upload cover photo**. Wait for the preview and save the product. If a website blocks image embedding or the link opens a web page, upload the picture instead.
2. Open **Admin → Product Details**, select the product and enter its full description. You can replace the cover here and add up to **eight additional photos**. Select several PNG, JPEG or WebP files at once, or add gallery URLs individually. Use the arrow buttons to reorder photos, then choose **Save product details**. Individual uploads can be up to 16 MB. The browser resizes larger originals before saving.
3. On the store, click the product name or picture. The product has its own link, photo gallery, full description, price, stock and bag button. Reload the local storefront after editing. For the GitHub Pages edition, check for **Synced to GitHub** after saving. Uploaded photos travel with this export. Linked photos need their original image host to remain accessible.

### Product specifications, bullets and numbered steps

In **Admin → Product Details**, choose the product. Type one feature or instruction on each line, select the lines and click **Bullet list** or **Numbered list**. Press Enter at the end of an item to continue and again on an empty item to finish. The same list button removes the markers from selected items.

Use **Insert table** to enter column headings and values in a grid. For a phone, use **Feature** and **Specification**, then enter rows such as **RAM / 8 GB** and **Storage / 128 GB**. Add or remove rows and columns as needed. **Apply table** places the table into the description draft. **Edit table 1**, **Edit table 2**, etc. reopen existing tables. **Preview description** shows the customer formatting. Choose **Save product details** to persist the changes, then use the existing publishing flow for GitHub Pages. Wide tables scroll within the description on a phone.

### Headings, home-page video and footer links

In **Product Details**, place the cursor on a description line and choose **Heading** or **Subheading**. You can type over the selected text, preview the description and save. Existing plain-text descriptions keep their line breaks.

In **Hero banner**, edit the small heading, both title lines, description and shop button. An empty field hides its text. Upload a cover and additional slides or add an MP4/WebM up to 8 MiB or a direct HTTPS video URL. The full-width background fills the hero and crops to fit on phones. Clips request muted inline autoplay. The shopper has no playback toolbar. The browser controls autoplay permission. Set the slide interval from 2 to 30 seconds. A single video loops; multiple items rotate automatically, including when the pointer is over the banner. The banner image is also the video poster.

**Category showcase** controls the section title and visibility. Its tiles use current product categories and link to matching catalog items. **Featured products** lets the merchant choose products or use the newest four. **Catalog section** controls the catalog headings. Use **Store story** for an optional editorial section and **Footer** for the footer message and linked social icons. Click **Save section** in each tab. **Store** retains the name, browser title and logo. **Languages** includes translation fields for the new section copy.

Below the product details, **You may also like** links to up to four other in-stock items in the same store. Suggestions use product category, similar names, recently viewed categories in the current browser tab and the shopping bag. Other available products fill unused spots. Browsing history stays in the tab.

## Server edition

The included React, ASP.NET Core 8, EF Core and PostgreSQL 16 source supports a hosted multi-store application. Server data and local HTML data are independent.

## Server edition setup

1. Install Docker Desktop with Compose v2. On Windows, start Docker Desktop in Linux container mode.
2. Extract the ZIP. Open a terminal **in the extracted project folder**, next to docker-compose.yml.
3. Copy `.env.example` to `.env`. Set `POSTGRES_PASSWORD` to a new alphanumeric secret (at least 24 characters recommended). Set `Owner__Email` and `Owner__Password` to your chosen owner login. The owner password must contain 12–128 characters. Keep this file private.
4. Run the commands below. The first build needs internet access to download container images, NuGet packages and npm packages.

```sh
docker compose up --build -d
docker compose ps
docker compose logs api
```

Open **http://localhost:5173**. On Windows, double-clicking `run-server.bat` also walks through initial configuration and starts the stack. Linux/macOS users can run `bash run-server.sh`. A different `WEB_PORT` in .env changes the local URL. The server edition opens at the HTTP address above. The local HTML entry opens its own browser-based workspace.

| Portal | Local URL | First action |
|---|---|---|
| Owner | http://localhost:5173/owner | Sign in with the owner credentials from .env. |
| Admin | http://localhost:5173/admin | Choose **Create a store** and submit a registration. |
| Store directory | http://localhost:5173/store | Open an approved store. |
| Customer storefront | /store/{assigned-slug} | Use **Open store** from the merchant dashboard to get the exact link. |

New stores start empty and pending. Register an admin, open Owner in another tab, select a plan, and click **Activate**. Then sign in at Admin, add a product, and open the store to place the first order. The Owner and Admin sessions use separate cookies.

## Owner plans and data boundaries

| Owner action | Effect |
|---|---|
| Activate · Trial | Opens admin and storefront for 14 days. |
| Activate · Monthly / Yearly | Opens access for one calendar month / year. |
| Activate · Lifetime | Opens access without an expiry date. |
| Deactivate / Reject | Blocks admin operations, public catalog and checkout. Existing records remain available after reactivation. |

Each activation starts the selected term at the current UTC time. Changing or renewing a plan invalidates the previous admin session. Expiry is enforced by the API on access. The store disappears from the public directory when access ends. Browser views refresh access on focus or within 30 seconds. Each merchant manages one store, and the API derives the merchant’s store ID from its authenticated cookie.

## Merchant workflow

- **Product Addition.** Click a stock record to load the edit form. Set **Net quantity** and **Product unit** (g or ml) for the pack size shoppers see. Set **Packed shipping weight (kg)** separately to include packaging. Only the packed weight drives weight-based delivery charges. Existing products retain their original shipping weight and show a size after you enter the labeled contents. Filter by name or stock status. Remove hides a product from the catalog while historical order lines keep their original values.
- **Promotions.** Choose 10% off, 20% off, PKR 100 off, a named custom percentage, or a named fixed amount. One promotion applies per product. The API rounds the discounted unit price to two decimals before multiplying by quantity.
- **Orders Status.** Combine order number, product, local date range and status filters. Click an order number to open its own detail URL. The screen contains delivery details, price snapshots, payment reference, shipping totals, order status and tracking.
- **Courier Configuration.** Set the default shipper, enabled services, pickup codes and dispatch notes. PostEx, TCS, Leopards and M&P are included. Add custom couriers as needed. The default at checkout is captured on the order. For manual bookings, enter the verified tracking number on Order Detail.
- **Payment Configurations.** Enable COD, Easypaisa, JazzCash, bank transfer, hosted card payment or a custom method. Each option supports instructions and a QR image (PNG, JPEG or WebP up to 1 MiB), or an HTTPS QR URL. At least one payment method and one default courier must remain enabled.
- **Store.** Configure store name, logo, banner and browser title. Branding changes preserve the public store URL. The ten original theme palettes in **Themes & Appearance** apply to both storefront and admin.
- **Export data.** Downloads this store’s settings, catalog and order snapshots as JSON. The optional WhatsApp link on an order opens a prefilled customer conversation for the admin to send.

### Shipping example

The highest nonzero shipping fee among the selected products applies once. When all selected product fees are zero, the default base fee applies. Each started kilogram above the included weight adds one extra charge.

With 5 kg included and PKR 50 per extra kg, products with shipping fees of PKR 85 and PKR 40 cost PKR 85 to ship at 5.000 kg, and PKR 135 at 5.001 kg. Checkout calculates the charge again on the server. Catalog, stock or price changes can require the buyer to review the bag.

### PostEx booking

1. In the **server Admin → Courier Configuration → PostEx API token** panel, paste your merchant token and select **Save PostEx token**. The panel shows **Configured** and clears the field. To rotate the token, save its replacement there. The API encrypts each merchant’s credential. Back up the Data Protection key volume (appkeys) along with PostgreSQL.
2. If you only have the double-click **admin.html** open, the same panel can generate a **private token file**. Enter the registered server merchant email and token, choose **Download private token file**, then move it unchanged to **private/postex/** on the server. The file contains the credential. Keep it private and outside your GitHub Pages repository. Compose mounts this folder into the API. Without Docker, set **PostEx__SecretDirectory** to its absolute path. The server first uses the credential saved via Admin, then the optional legacy environment variable **PostEx__Stores__42__Token** (replace 42 with the store ID), then the private file. A local HTML store cannot submit a live shipment.
3. In Courier Configuration, enable PostEx, enter the registered pickup code and select PostEx as the default shipper before checkout. The customer’s phone must be a Pakistani mobile number for API booking.
4. Open the order and choose **Book with PostEx**. For a prepaid order, verify receipt with the payment provider and mark the payment verified first. The worker submits a single shipment and records the returned tracking number. COD sends the order total for collection. Verified prepaid orders send zero.
5. If a request times out, returns an ambiguous response, or the process stops during submission, inspect the merchant portal using reference `NW-{store ID}-{order ID}`. Record the existing tracking number, or confirm that no booking exists before retrying. An interrupted send becomes eligible for manual reconciliation after two minutes.

The adapter uses the PostEx Merchant API v3 create-order endpoint. Provider response parsing and the URL, token header and request payload are covered by the included stub test. Live merchant acceptance requires credentials. TCS, Leopards, M&P and custom courier dispatch are manual.

### Payment collection

For Easypaisa, JazzCash, bank transfers and custom methods, the buyer follows the merchant instructions and enters a reference. For card payments, supply an HTTPS checkout link issued by your card processor. The customer pays on the hosted page and enters the provider reference. The admin must match the **amount, reference and order** against the merchant account before marking a payment verified. This build does not collect card numbers, generate dynamic provider invoices or receive settlement webhooks.

## Database and upgrades

Compose keeps PostgreSQL data in the named pgdata volume and cookie-protection keys in appkeys. Stop services with `docker compose down`. Retain both volumes. The API creates a fresh schema and runs `backend/Database/upgrade.sql` at startup.

**Upgrading the original PostgreSQL deployment.** Back up your database and stop the old stack first. Reuse its Compose project name and database credentials to select the existing volume (for example, `docker compose -p independent-ecommerce up --build -d` if that was its name). Previously shared product/order rows remain unassigned and private. After registering and approving the correct store, verify the old rows belong to it, then run the optional assignment script against that database. It assigns **all unassigned** original products and orders to the chosen store in one transaction. It preserves order-item links. Mixed historical ownership requires an explicit row-by-row mapping.

```sh
# Replace 42 and the database/user names with the intended values.
# Use the same Compose project name on these commands as on startup.
docker compose cp backend/Database/assign-legacy.sql db:/tmp/assign-legacy.sql
docker compose exec db psql -U storeuser -d storedb -v shop_id=42 -f /tmp/assign-legacy.sql
```


## Run without Docker

Start PostgreSQL 16 and create a database owned by the application’s DB user. Set the API process variables `ConnectionStrings__Default` (e.g. `Host=localhost;Database=storedb;Username=storeuser;Password=YOUR_PASSWORD`), `Owner__Email`, `Owner__Password` and `ASPNETCORE_URLS=http://127.0.0.1:8080`. Then run `dotnet run --project backend` using .NET SDK 8. In another terminal, run `npm ci` and `npm run dev` inside frontend with Node 22+. Vite proxies /api and /health to port 8080. Set API_ORIGIN on the Vite process if the API uses a different address.

For HTTPS hosting, expose the frontend through your TLS reverse proxy and set `Cookies__Secure=true`. Use `/health` to check the API. Docker binds the local web port to loopback. For a container-to-container TLS proxy, connect it to the web service over the Compose network.

## Verification

See `tests/README.md` for test commands and the verification scope for this release.

## Design a store without code

Open **Admin → Store designer**. Choose a design area, change its controls and check the live **Desktop** and **Mobile** previews. **Save design** applies the draft to this store. GitHub Pages saves through the shared checkout service. On a hosted server the layout is stored with the merchant’s branding in PostgreSQL.

- **Header & logo** changes position, size, shape and the placement of the store name. Upload the logo itself under **Store**.
- **Hero banner** can fill the cover or put the photo and text side by side. **Category showcase**, **Featured products** and **Catalog & filters** each support grid, vertical list and swipeable horizontal layouts.
- Choose filter buttons or a dropdown. Position the filters above the catalog, on its left or on its right. Sidebars move above products on small screens.
- **Footer** independently aligns the store name, message, category links and social icons. Edit footer content in the **Footer** tab.
- Choose **Homepage section order** and use the arrows to move whole sections. **Add custom section** adds a heading, text and optional HTTPS photo with its own alignment and layout. Sections can be hidden or removed from the draft. Use **Languages** to translate their headings and text.
- **Preview default layout** restores the theme’s layout choices in the draft and retains custom content. Save to apply it. Existing stores use their original layout until the merchant saves a change.

## Merchandising and languages

- Enter comma-separated categories in Product Addition, for example Honey, Gifts, Pantry. Each category is selectable above the catalog and linked in the footer. Price sorting uses the discounted price. Newest and oldest use the product creation sequence, including for products created before this release.
- In **Hero banner**, set the cover, video, up to eight additional slides and their interval. Save to publish using your selected deployment mode.
- Footer social links display service icons, their accessible names and a tooltip with the destination URL. Custom platforms use a link icon.
- Admin can enable English, Urdu, Arabic, Hindi, French, Spanish and Chinese, choose a default, and translate store content. A previously selected language outside this list falls back to English.
- Selected social logos are from Simple Icons. See licenses/.

### Merchant dashboard

Open admin.html in the direct-run folder, or use your existing admin URL when hosting. After sign-in, choose a dashboard card or use the left menu. Store branding controls the name and logo shown in the admin workspace. Themes & Appearance offers 25 palettes, including 10 glass themes, for both Admin and Store. The Executive portal is branded Store Engine.

The Executive sees incoming approvals, publishes PKR fees, and can create custom plans. Merchants can request a published plan even after trial expiry. The Executive approves the request before access resumes. Configure the primary Executive email on initialization. Add other password-enabled Executives in Executive accounts. Verified, allowlisted Google identities can also sign in after the shared client ID is configured. See checkout-service/SETUP.md for setup, public URLs and the two-device verification procedure.
