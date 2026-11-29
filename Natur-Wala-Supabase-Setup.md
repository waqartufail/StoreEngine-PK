# Natur-Wala ka central store setup

Is guide mein Owner ek martaba Supabase database, hosted app aur Google project banata hai. Har Admin apna account use karta hai. **Save** us store ki changes database mein likhta hai. Mobile par wahi store link refresh karein. Checkout bhi usi database mein stock update karta hai.

| Aap kya kholenge | Kis ka kaam hai |
|---|---|
| Supabase Dashboard | Owner database banaye aur app ke liye private login tayyar kare. |
| Render Dashboard | Owner React aur ASP.NET Core ko ek HTTPS address par deploy kare. |
| Google Cloud Console | Owner newsletter Google sign-in ka ek web client banaye. |
| Hosted app ke `/owner` aur `/admin` pages | Owner stores approve kare. Admin apni products, promotions aur Google checkbox manage kare. |

## 1. Apna current data sambhal lein

1. Purane browser ke Admin se **Export data** download karein. Har store ki file alag rakhein. In files mein orders aur customer details ho sakti hain.
2. Full ZIP extract karein. `backend`, `frontend` aur **root Dockerfile** ek hi level par honge.
3. Central database naya shuru hoga. Browser demo accounts, orders aur catalogs ki automatic migration is release mein shamil nahin hai. Central store mein existing catalog dobara enter karein ya purani export se alag migration plan karein. Agar pehle se hosted PostgreSQL par live orders hain, maujooda DB ka backup aur uski tested migration pehle karein.
4. Pura source apni **private GitHub repository** mein rakhein. Hosting ke liye root Dockerfile chahiye. Public Pages repo mein sirf Pages package ki files jati hain.

## 2. Supabase database banayein

1. Supabase Dashboard mein **New project** choose karein. Organization, project name aur region select karein. Database password apne password manager mein save karein. Project ready hone dein.
2. Project ke **SQL Editor → New query** mein full ZIP ki `backend/Database/supabase-setup.sql` file ka poora text paste karein. **Run** karein.
3. Pehli successful run ke result mein **app_password** milega. Is value ko abhi copy karke private save karein. API isi password se **naturwala_app** role use karegi. Script dobara chalane par existing password wahi rehta hai aur result NULL hota hai.
4. Project ke upar **Connect → Session pooler → View parameters** kholein. **Host**, **Port** aur **User** note karein. Agar User `postgres.abcdefghijkl` hai to app ke liye `naturwala_app.abcdefghijkl` likhein. Dot ke baad wala project reference bilkul same rahega. Database **postgres** rakhein. Session pooler aam tor par port **5432** deta hai.
5. Supabase **Database settings → SSL configuration** se server root certificate download karein. Agle step mein iski PEM text chahiye.
6. Schema ka naam **naturwala** hai. Isay Data API ki exposed schemas mein add karne ki zaroorat nahin. Tables pehli successful app startup par banti hain.

[Supabase connection modes](https://supabase.com/docs/guides/database/connecting-to-postgres) · [Session pooler aur certificate](https://supabase.com/docs/guides/database/psql)

## 3. App ko ek HTTPS address par deploy karein

Neeche Render ka example hai. Is service mein React storefront, Owner/Admin pages aur ASP.NET API ek saath run hote hain.

1. Render Dashboard mein **New → Web Service** select karein. GitHub connect karke **full source wali private repository** aur apni branch choose karein.
2. **Language / runtime → Docker**. Agar repo kholte hi `Dockerfile`, `backend` aur `frontend` dikhte hain to Root Directory khaali rakhein. Agar ye sab ek folder andar hain to us folder ko Root Directory rakhein. Dockerfile path **./Dockerfile** rakhein.
3. **Environment → Secret Files** mein **supabase-ca.crt** add karein. Downloaded certificate ko text editor mein khol kar BEGIN CERTIFICATE se END CERTIFICATE tak poora text paste karein.
4. **Environment Variables** mein yeh values dalein. Neeche diye brackets ko apni asli value se replace karein.

| Key | Value |
|---|---|
| `ConnectionStrings__Default` | Neeche ka poora connection string ek line mein |
| `Owner__Email` | Platform Owner ka email |
| `Owner__Password` | Owner ke liye unique 12–128 character password |
| `Database__Mode` | `supabase` |
| `Cookies__Secure` | `true` |
| `PORT` | `8080` |

```text
Host=<SESSION_POOLER_HOST>;Port=<SESSION_POOLER_PORT>;Database=postgres;Username=naturwala_app.<PROJECT_REF>;Password=<APP_PASSWORD_FROM_SQL>;SSL Mode=VerifyFull;Root Certificate=/etc/secrets/supabase-ca.crt;Maximum Pool Size=10
```

5. Production mein ASP.NET ki encryption keys bhi redeploy ke baad available honi chahiye. Render ke disk-supporting instance par persistent disk ko **/var/data** par mount karein aur **DataProtection__KeyDirectory** ko **/var/data/naturwala-keys** set karein. Baghair persistent keys ke redeploy se sessions expire ho sakti hain aur pehle se save courier tokens ko dobara enter karna par sakta hai.
6. Health check path **/health** set karein aur **Deploy Web Service** karein. Service ready hone par uska HTTPS URL copy karein. Misal ke taur par `https://my-naturwala.onrender.com`. Browser mein uske aage `/health` lagane par `{"status":"ok"}` milna chahiye.
7. Agar deployment database login par ruk jaye to **Session pooler ka exact host**, **app user ke dot ke baad project reference**, **SQL se mila password** aur certificate file path dobara check karein. Private deployment variables ya database passwords GitHub files aur chat mein paste na karein.

[Render Docker](https://render.com/docs/docker) · [Render environment aur secret files](https://render.com/docs/configure-environment-variables) · [Persistent disks](https://render.com/docs/disks)

## 4. Store 1 aur Store 2 activate karein

1. Hosted address par **/admin** kholein. Store 1 ke liye alag Admin email ke saath registration submit karein. Store 2 ke liye doosra Admin account banayein.
2. **/owner** kholein. Step 3 wale Owner email/password se login karein. Dono registrations par plan select karein aur **Activate** karein.
3. **/admin** mein Store 2 ke Admin account se login karein. Dashboard mein **store name aur slug** check karein. **Open store** click karein. Yeh usi account ka `/store/<actual-slug>` kholega. **Store link** tab se bhi exact public URL copy kar sakte hain. Mobile ko wohi poora URL bhejein.
4. Product ya banner save karke mobile par refresh karein. Khula storefront visible hone par takriban har 8 seconds mein bhi update check karta hai. Har save ke baad GitHub commit, token ya Sync button ki zaroorat nahin.

## 5. Owner ka ek Google project banayein

1. Google Cloud Console mein project selector kholein aur **New Project** banayein, misal ke taur par **Natur-Wala Platform**.
2. Is project mein **Google Auth Platform → Branding / Get started** kholein. App ka naam, support email aur developer contact email set karein. Public release ke liye maange gaye homepage, privacy aur authorized domain details bhi poori karein.
3. **Audience** mein public shoppers ke liye **External** select karein. Testing mode mein jis Google account se test karna hai usay **Test users** mein add karein.
4. **Clients → Create client → Web application** select karein. **Authorized JavaScript origins** mein hosted app ka exact origin likhein, misal ke taur par `https://my-naturwala.onrender.com`. Yahan `/admin`, `/store/store-two` ya repo path mat lagayein. Sab stores isi origin par hain is liye ek entry kafi hai.
5. Client create karke **Client ID** copy karein. Yeh `.apps.googleusercontent.com` par khatam hoti hai. Integration Google Identity Services ka popup use karti hai aur ASP.NET Google ID token verify karta hai. Is flow ke liye Supabase Authentication ka Google provider, redirect callback ya client secret enter karne ka koi step nahin.
6. Hosted **/owner → Platform Google sign-in** mein client ID paste karke **Save Google settings** karein. Yeh poore platform ka one-time setup hai.
7. Agar future mein actual sign-in page kisi aur custom domain par serve hota hai to uska origin bhi isi Google client mein add karein. GitHub Pages agar sirf hosted app par forward karta hai to login hosted app par hota hai.

[Google Identity web client setup](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid)

## 6. Admin sirf apne store ke liye Google enable kare

1. **/admin → Promotions → Newsletter welcome discount** kholein.
2. **Enable newsletter promotion** tick karein. Discount **15%** rakhein ya apni percentage aur minimum subtotal set karein.
3. **Enable Google sign-in for newsletter signup** tick karein. Email aur Google dono options chahiye to **Require Google sign-in** khaali rehne dein. Sirf verified Google users ko offer dena ho to usay bhi tick karein.
4. **Save newsletter rule** click karein. Shopper store footer mein newsletter consent tick karega to Google button dikhega. Store 1 ka checkbox off aur Store 2 ka on reh sakta hai. Owner aur Admin ka apna portal login email/password se hota hai.

## 7. Apna purana GitHub Pages address rakhna ho

1. **Natur-Wala-GitHub-Pages.zip** extract karein. `central-config.js` text editor mein kholein.
2. Khaali value mein wohi hosted app origin dalein jo step 3 mein mila. Misal:

```javascript
window.NATUR_WALA_PLATFORM = "https://my-naturwala.onrender.com";
```

3. Public Pages publishing folder mein **index.html**, **store.html**, **admin.html** aur **central-config.js** ek saath upload/replace karein. Existing `nw-store` catalog ka backup rakhein. Config mein sirf public app URL jata hai.
4. Pages ka `admin.html` ab hosted Admin kholega. Pages ka `index.html?store=<actual-hosted-slug>` usi hosted store par le jayega. Purane browser-demo store ka slug nayi registration se alag ho sakta hai. **Hosted Admin → Open store** se naya link lein. Baghair slug ke Pages home par store directory khulegi.
5. Agar seedha hosted store link share karte hain to yeh poora step skip kar sakte hain.

## 8. Aakhri test

| Test | Expected result |
|---|---|
| Dono stores mein alag product banayein, har Admin se Open store karein | Har link par usi store ka naam aur catalog dikhe. |
| Store 2 ki quantity 5 rakhein, mobile se 2 units checkout karein | Order number mile. Store 2 ki quantity 3 ho. Store 1 ki quantity pehle jaisi rahe. |
| Store 2 mein Google on aur Store 1 mein off karein | Newsletter consent ke baad Google button sirf Store 2 par aaye. |
| Google test account se eligible offer claim karke checkout karein | Merchandise discount ek dafa apply ho aur shipping alag charge ho. |
