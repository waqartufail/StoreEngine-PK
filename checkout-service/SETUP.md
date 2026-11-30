# Store Engine • New GitHub repository se pehla live order tak

Yeh guide GitHub account **waqartufail** aur nayi public repository **StoreEngine-PK** ke liye hai. Agar naam badlein to steps aur links mein bhi wahi naam use karein. Is release ki initial directory mein zero stores, products aur orders hain. Purani repo, Codespace aur private data ko chherne ki zaroorat nahi hai.

## Existing StoreEngine-PK repo update

Menu aur responsive images add karne ke liye Pages ZIP se sirf `admin.html` aur `index.html` existing repo ke root mein replace karke commit karein. Apni connected `central-config.js` aur private data sambhal kar rakhein. GitHub Pages deployment complete hone par Admin reload karein.

Admin → Store menu → Show menu on storefront. Choose a design, add links and click Save menu. Store home, all products, a category, a product and an HTTPS website are supported. The order of the links is editable. To change banner framing, open Store designer → Hero banner → Banner image fit. Product and logo images scale with their proportions preserved.

## 1 — Nayi repo aur files

1. GitHub mein **+ → New repository** kholein. Owner **waqartufail**, repository name **StoreEngine-PK**, visibility **Public**, aur **Add a README file** select karein. **Create repository** karein.
2. Laptop par **Natur-Wala-GitHub-Pages.zip** extract karein. Nayi repo ki **Code** screen mein **Add file → Upload files** kholein. Extracted folder ke andar ke **index.html, admin.html, executive.html, store.html, central-config.js** aur poora **checkout-service** folder drag karein. **Commit changes** karein.
3. Repo ke root mein **index.html** aur **checkout-service/run.sh** dikhne chahiye. Purani repo ki config, exports, workspace.json, nw-store ya koi token copy karne ki zaroorat nahi hai.
4. Repo mein **Settings → Pages → Build and deployment** kholein. **Deploy from a branch → main → /(root) → Save** select karein. Pages deployment complete hone par **Visit site** link milega. Service connect karne se pehle setup message expected hai.

## 2 — Isi nayi repo ka Codespace banayein

1. **Code → Codespaces → Create codespace on main**. Editor mein **Terminal → New Terminal** kholein.
2. Neeche ka block repo ke root mein jaata hai, us repo ka naya checkout address set karta hai aur sirf public central-config.js commit karta hai.

```bash
cd /workspaces/StoreEngine-PK &&
node checkout-service/connect-pages.mjs &&
git add central-config.js &&
git commit -m "Connect Pages to this Codespace" &&
git push
```

Terminal ka printed HTTPS checkout address note karein. **Is repo ka apna Codespace address hoga.** GitHub Pages HTML ko serve karta hai aur Codespace orders, accounts aur inventory ki private file rakhta hai.

## 3 — Pehla Executive aur service

Isi terminal mein:

```bash
cd /workspaces/StoreEngine-PK &&
unset NW_DATA_DIR &&
bash checkout-service/run.sh init https://waqartufail.github.io/StoreEngine-PK/ samar4250@gmail.com
```

**Registered stores: 0** aur generated **Executive password** dekhein. Password private save karein. Yeh Store Engine ka password hai. Google account ka password use karne ki zaroorat nahi hai. Yeh one-time initialization hai. Private directory **/workspaces/.store-engine-private/StoreEngine-PK** hogi. Existing workspace par init data overwrite nahi karta.

```bash
bash checkout-service/run.sh serve
```

Service wala terminal chalne dein. **Ports** tab mein **8787** ki row dekhein. Agar row missing hai to **Forward a Port → 8787**. Row par right-click karke **Port Visibility → Public** select karein. Us HTTPS address ke aakhir mein **/health** kholein. Result **{"status":"ok"}** hona chahiye. **central-config.js** ka saved origin aur **Ports** ka address aik hona chahiye. Agar address badle, doosre terminal mein connect-pages.mjs aur Step 2 ke git commands repeat karein. Codespace band ho to service resume karein. Isi Codespace aur repo mein dobara **serve** command se wahi private data khulega.

## 4 — Executive password login aur Google setup

1. Executive kholein: https://waqartufail.github.io/StoreEngine-PK/executive.html . **samar4250@gmail.com** aur Step 3 ka generated password use karein.
2. Google Auth Platform mein apna project kholein ya banayein. **Branding** aur **Audience** configure karein. Agar External app **Testing** mein hai to samar4250@gmail.com aur apne testers ko **Test users** mein add karein.
3. **Clients → Create client → Web application**. **Authorized JavaScript origins** mein **https://waqartufail.github.io** save karein. **Client ID** copy karein (ending **.apps.googleusercontent.com**).
4. Executive → **Google settings → Google web client ID → Save Google settings**. Ab sign out karke Executive ya Admin login page reload karein, **Sign in with Google** use karein aur **samar4250@gmail.com** select karein. Verified Executive account approvals screen par jaata hai. Email in the signup form does not grant Executive access.
5. Doosra Executive banane ke liye **Executive accounts → Executive email + naya Store Engine password (minimum 12 characters) → Add executive**. Yeh account password se Executive portal khol sakta hai. Matching Google-managed, verified identity ke saath Google sign-in bhi available hai. Sirf trusted platform managers ko add karein. Normal password login hamesha available hai.
6. Merchant newsletter ke liye Admin → **Promotions** mein newsletter aur Google toggle select karein. Shoppers ka Google consent aur Executive account permissions alag hain.

## 5 — Pehla merchant aur pending approval

1. Nayi tab mein https://waqartufail.github.io/StoreEngine-PK/admin.html kholein. **Create a store** form mein store name, manager name, merchant email aur alag password enter karein. **Request approval** dabayein aur confirmation dekhein.
2. Executive mein **Approvals** tab khula rakhein. Pending store aam tor par paanch seconds mein top par aata hai. **Refresh** se foran check karein. Agar naam nahi milta to dono URLs mein **/StoreEngine-PK/** check karein aur Step 3 ka health check kholein.
3. Store ke saamne **Approval plan → Trial → Activate**. Ab merchant Admin page par usi merchant email/password se login kar sakta hai.

## 6 — Plan fees aur trial ke baad renewal

1. Executive → **Plans & fees**. **Plan to price** mein Monthly, Yearly ya Lifetime choose karein, apni **Plan fee (PKR)** enter karke **Publish fee** karein. Custom duration chahiye to **Subscription plans** form mein naam aur din save karein, phir uski fee publish karein.
2. Merchant → **Active plan** par published fees dikhti hain. Trial free aur 14 din ka hai. Unpublished price ke liye “Fee not published” dikhega. Merchant **Select Monthly**, ya apne pasand ka published plan select kare. Screen par requested plan aur quoted fee aayegi.
3. Executive → **Approvals** mein store ke saamne **Requested plan** aur fee dekhein. **Set plan** confirm karne par term us din se start hoti hai. Merchant dobara sign in karke active plan dekhe. Plan selection se card charge ya payment collection nahi hota.
4. Expired trial ka merchant password se login kar ke **Renew your plan** screen par request kar sakta hai. Approval tak product management aur storefront band rehte hain. Pending, rejected aur deactivated merchants ka access blocked rehta hai.

## 7 — Mobile par pehla checkout verify karein

Laptop par merchant Admin → **Product Addition** mein ek product aur stock 3 save karein. **Store link** se poora **?store=...** URL mobile par kholein. Ek unit order karein. Mobile par order number, laptop ke Orders Status mein wahi order aur stock 2 dekhein. Sirf base URL kholne par active stores ki directory aati hai.

## Offline aur full-source alternatives

Full ZIP extract karke **RUN-LOCAL.html**, **admin.html** aur **owner.html** ek browser profile mein open karein. Local Executive password login prefilled hai. Local files mein Google widget available nahi hai. Shared cross-device testing ke liye Steps 1–7 ki hosted URLs use karein. ASP.NET/PostgreSQL edition ke liye full ZIP ki README aur .env.example dekhein. Primary **Owner__Email** ko **samar4250@gmail.com** set karein, apna **Owner__Password** rakhein aur empty database use karein.

Private workspace ko repo mein commit na karein. Codespace delete karne se pehle private backup rakhein. Google login ki setup guide: https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid . GitHub Pages settings: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site . Ports: https://docs.github.com/en/codespaces/developing-in-a-codespace/forwarding-ports-in-your-codespace .
