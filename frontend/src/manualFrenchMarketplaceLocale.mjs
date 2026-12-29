// Exact-source French marketplace field translations.
const rows=new Map([
 [
  "In Admin → Commerce Channels → Marketplace & Product Feeds, expand Marketplace OAuth authorization. Choose the seller provider.",
  "Dans Admin → Commerce Channels → Marketplace & Product Feeds, développez Marketplace OAuth authorization. Choisissez le prestataire du compte vendeur."
 ],
 [
  "If available, press Authorize and connect, sign in on the provider website and consent only to the required permissions. Stay in the same Admin tab until Buildzy completes the callback.",
  "Si disponible, cliquez sur Authorize and connect, connectez-vous au site du prestataire et consentez uniquement aux autorisations nécessaires. Restez dans le même onglet Admin jusqu’à ce que Buildzy termine le traitement du retour d’autorisation."
 ],
 [
  "If authorization is disabled or unavailable, ask Executive to configure the approved platform app and enable the provider for your registered market. Do not create substitute credentials in unrelated fields.",
  "Si l’autorisation est désactivée ou indisponible, demandez à Executive de configurer l’application de plateforme approuvée et d’activer le prestataire pour votre marché enregistré. Ne créez pas d’identifiants de substitution dans des champs sans rapport."
 ],
 [
  "For Amazon select the applicable region where shown. If discovered shops appear, select the intended account and press Connect selected account.",
  "Pour Amazon, sélectionnez la région applicable lorsqu’elle est affichée. Si des boutiques découvertes apparaissent, sélectionnez le compte prévu et cliquez sur Connect selected account."
 ],
 [
  "Refresh to check authorization status and expiry. Disconnect removes local access; follow provider removal instructions and confirm only after personally removing authorization.",
  "Utilisez Refresh pour vérifier le statut et l’expiration de l’autorisation. Disconnect supprime l’accès local ; suivez les instructions de suppression du prestataire et confirmez uniquement après avoir vous-même retiré l’autorisation."
 ],
 [
  "Open Admin → Commerce Channels → Marketplace & Product Feeds. Select a channel available for your business country; request an unsupported channel using Add Channel.",
  "Ouvrez Admin → Commerce Channels → Marketplace & Product Feeds. Sélectionnez un canal disponible dans le pays de votre activité ; demandez l’ajout d’un canal non pris en charge avec Add Channel."
 ],
 [
  "Publish physical products with accurate title, price, stock, image, public HTTPS product link and relevant identifiers. Review shipping and policy requirements.",
  "Publiez des produits physiques avec un titre, un prix, un stock, une image, un lien produit HTTPS public et des identifiants pertinents et exacts. Examinez les exigences de livraison et les politiques applicables."
 ],
 [
  "Press Download product feed. Review exported and skipped counts. Open the TSV in a spreadsheet, correct skipped products in Buildzy and download again.",
  "Cliquez sur Download product feed. Examinez le nombre de produits exportés et ignorés. Ouvrez le TSV dans un tableur, corrigez les produits ignorés dans Buildzy et téléchargez à nouveau le fichier."
 ],
 [
  "Sign in to Merchant Center, open product data sources, add a file-based source, upload the TSV and review product processing. Manual feed upload does not connect an API.",
  "Connectez-vous à Merchant Center, ouvrez les sources de données produit, ajoutez une source basée sur un fichier, importez le TSV et examinez le traitement des produits. L’import manuel d’un flux ne connecte pas une API."
 ],
 [
  "Expand Suppliers and automatic replenishment. Choose New supplier, enter name, email and phone, check Active supplier and press Save supplier.",
  "Développez Suppliers and automatic replenishment. Choisissez New supplier, saisissez le nom, l’adresse électronique et le téléphone, cochez Active supplier et cliquez sur Save supplier."
 ],
 [
  "Select Product / variant and active Supplier. Enter Supplier SKU, Reorder threshold, Reorder quantity, Unit cost, Currency and Receive warehouse. Enable automatic draft orders only if desired; press Save rule.",
  "Sélectionnez Product / variant et un Supplier actif. Saisissez Supplier SKU, Reorder threshold, Reorder quantity, Unit cost, Currency et Receive warehouse. Activez les brouillons de commande automatiques uniquement si vous le souhaitez ; cliquez sur Save rule."
 ],
 [
  "Use Create order or automatic draft creation. Download PO, send it to the supplier yourself, then Mark ordered. Cancel only when appropriate.",
  "Utilisez Create order ou la création automatique de brouillons. Téléchargez le bon de commande, envoyez-le vous-même au fournisseur, puis sélectionnez Mark ordered. Annulez uniquement lorsque cela est approprié."
 ],
 [
  "When goods physically arrive, enter Receipt reference and Received quantity, then confirm Receive stock. Review remaining quantity and warehouse stock.",
  "Lorsque les marchandises arrivent physiquement, saisissez Receipt reference et Received quantity, puis confirmez Receive stock. Examinez la quantité restante et le stock de l’entrepôt."
 ],
 [
  "Ask supplier for its Buildzy Supplier API v1 compatible endpoint and bearer token. Executive must approve the HTTPS origin. There is no universal supplier API key website.",
  "Demandez au fournisseur son point de terminaison compatible Buildzy Supplier API v1 et son jeton bearer. Executive doit approuver l’origine HTTPS. Il n’existe pas de site universel de clés API pour les fournisseurs."
 ],
 [
  "Select Supplier, paste Approved API base URL and Bearer token, then press Save API connection. Never paste secrets into guide notes or screenshots.",
  "Sélectionnez Supplier, collez Approved API base URL et Bearer token, puis cliquez sur Save API connection. Ne collez jamais de secrets dans les notes du guide ou les captures d’écran."
 ],
 [
  "For an eligible draft PO choose Submit via API, confirm and monitor its status. Cancel queue only before sending. For API review, verify supplier-side result and enter reference before Confirm accepted or Confirm not ordered.",
  "Pour un brouillon de bon de commande admissible, sélectionnez Submit via API, confirmez et surveillez son statut. Annulez la mise en file d’attente uniquement avant l’envoi. Lors d’une vérification API, vérifiez le résultat côté fournisseur et saisissez la référence avant Confirm accepted ou Confirm not ordered."
 ],
 [
  "Refresh configuration; disconnect removes local API credentials. Receipt confirmation remains a separate physical stock action.",
  "Actualisez la configuration ; la déconnexion supprime les identifiants API locaux. La confirmation de réception reste une opération distincte sur le stock physique."
 ],
 [
  "Open the specific channel from the left menu. Complete its own authorization and lookup guide before enabling any available automation.",
  "Ouvrez le canal concerné depuis le menu de gauche. Terminez son propre guide d’autorisation et de consultation avant d’activer une automatisation disponible."
 ],
 [
  "Review available order, inventory, price, shipment and financial operation panels for the connected channel; verify mappings before enabling writes.",
  "Examinez les panneaux d’opérations disponibles pour les commandes, le stock, les prix, les expéditions et les opérations financières du canal connecté ; vérifiez les correspondances avant d’autoriser les écritures."
 ],
 [
  "If an operation reports unavailable, reconnect required or review, inspect provider permissions, environment and recorded error; never retry an uncertain write blindly.",
  "Si une opération indique unavailable, reconnect required ou review, examinez les autorisations du prestataire, l’environnement et l’erreur enregistrée ; ne relancez jamais à l’aveugle une écriture dont le résultat est incertain."
 ],
 [
  "Open Merchant Center, sign in with your business Google account, create/select the merchant account and complete business information.",
  "Ouvrez Merchant Center, connectez-vous avec votre compte Google professionnel, créez ou sélectionnez le compte marchand et complétez les informations de l’entreprise."
 ],
 [
  "In Merchant Center business information, add and verify your public Buildzy storefront URL using an offered verification method; claim the website where required.",
  "Dans les informations de l’entreprise de Merchant Center, ajoutez l’URL publique de votre boutique Buildzy et vérifiez-la avec une méthode proposée ; revendiquez le site Web si nécessaire."
 ],
 [
  "Open product data sources and create a dedicated primary API source using the supported API setup. Record the source ID, not the merchant account ID.",
  "Ouvrez les sources de données produit et créez une source API principale dédiée à l’aide de la configuration API prise en charge. Notez l’identifiant de la source, pas celui du compte marchand."
 ],
 [
  "Open Google Cloud Console, select or create a project. In APIs & Services → Library, find Merchant API and enable it.",
  "Ouvrez Google Cloud Console, sélectionnez ou créez un projet. Dans APIs & Services → Library, recherchez Merchant API et activez-la."
 ],
 [
  "Open IAM & Admin → Service Accounts, create an account for this integration. Grant its email the required Merchant Center access via Access and services; follow Google's registration requirements.",
  "Ouvrez IAM & Admin → Service Accounts et créez un compte pour cette intégration. Accordez à son adresse électronique les accès Merchant Center requis via Access and services ; suivez les exigences d’enregistrement de Google."
 ],
 [
  "Open that service account → Keys → Add key → Create new key → JSON, if your organization permits keys. Download and protect the file. Never send it in chat.",
  "Ouvrez ce compte de service → Keys → Add key → Create new key → JSON, si votre organisation autorise les clés. Téléchargez et protégez le fichier. Ne l’envoyez jamais dans une conversation."
 ],
 [
  "Follow Google Merchant API developer registration for the project and account. This is a separate required one-time step; if it requires an API call, use the official quickstart or request qualified assistance.",
  "Suivez la procédure d’enregistrement des développeurs Google Merchant API pour le projet et le compte. Cette étape distincte est obligatoire et ne s’effectue qu’une fois ; si elle nécessite un appel API, utilisez le guide de démarrage officiel ou demandez une assistance qualifiée."
 ],
 [
  "In Admin → Commerce Channels → Google Merchant Center, enter the numeric Merchant account ID from Merchant Center.",
  "Dans Admin → Commerce Channels → Google Merchant Center, saisissez le Merchant account ID numérique obtenu dans Merchant Center."
 ],
 [
  "Enter the dedicated source ID created for API product inputs.",
  "Saisissez l’identifiant de la source dédiée créée pour les entrées produit via API."
 ],
 [
  "Enter the values matching your source and market; use a supported language/label.",
  "Saisissez les valeurs correspondant à votre source et à votre marché ; utilisez une langue et un libellé pris en charge."
 ],
 [
  "Open the downloaded JSON file locally, copy its entire contents into Service account JSON and press Save connection. Credentials saved does not mean live verification.",
  "Ouvrez localement le fichier JSON téléchargé, copiez l’intégralité de son contenu dans Service account JSON et cliquez sur Save connection. L’enregistrement des identifiants ne signifie pas que la connexion réelle a été vérifiée."
 ],
 [
  "Select up to 3 eligible products and press Sync selected products; confirm live submission. Review each response and Merchant Center processing/policies.",
  "Sélectionnez jusqu’à trois produits admissibles et cliquez sur Sync selected products ; confirmez l’envoi réel. Examinez chaque réponse ainsi que le traitement et les politiques de Merchant Center."
 ],
 [
  "Disconnect if required; existing published products are not deleted. For permission errors review account access, registration, source ID and key validity.",
  "Utilisez Disconnect si nécessaire ; les produits déjà publiés ne sont pas supprimés. En cas d’erreur d’autorisation, vérifiez l’accès au compte, l’enregistrement, l’identifiant de source et la validité de la clé."
 ],
 [
  "Open Meta Commerce Manager, select your business portfolio, create/select a product catalog and obtain its catalog ID from catalog settings.",
  "Ouvrez Meta Commerce Manager, sélectionnez votre portefeuille professionnel, créez ou sélectionnez un catalogue de produits et récupérez son catalog ID dans les paramètres du catalogue."
 ],
 [
  "Prefer Buildzy Marketplace OAuth when available. For manual setup use an approved Meta app/business login and a token granted catalog_management access to that catalog. Follow official authorization requirements.",
  "Privilégiez Buildzy Marketplace OAuth lorsque disponible. Pour une configuration manuelle, utilisez une application Meta ou une connexion professionnelle approuvée et un jeton disposant de l’autorisation catalog_management sur ce catalogue. Suivez les exigences officielles d’autorisation."
 ],
 [
  "Open Commerce Channels → Facebook & Instagram → Marketplace connections. Enter Meta catalog ID and Catalog management access token, then Save channel credentials.",
  "Ouvrez Commerce Channels → Facebook & Instagram → Marketplace connections. Saisissez Meta catalog ID et Catalog management access token, puis cliquez sur Save channel credentials."
 ],
 [
  "Select eligible product, enter actual brand, choose condition and confirm Submit product. Review catalog response and Meta policies.",
  "Sélectionnez un produit admissible, saisissez sa marque réelle, choisissez son état et confirmez Submit product. Examinez la réponse du catalogue et les politiques Meta."
 ],
 [
  "Enable Meta order attribution and optional website checkout notice; Save checkout settings.",
  "Activez l’attribution des commandes Meta et, si souhaité, l’avis de paiement sur le site Web ; cliquez sur Save checkout settings."
 ],
 [
  "Choose Source, Campaign and Landing product or store home. Generate and use the displayed HTTPS link in your authorized Meta campaign; orders are placed on Buildzy.",
  "Choisissez Source, Campaign et Landing product ou la page d’accueil de la boutique. Générez et utilisez le lien HTTPS affiché dans votre campagne Meta autorisée ; les commandes sont passées sur Buildzy."
 ],
 [
  "Sign in to the Amazon Solution Provider Portal. Register as an SP-API developer and create an approved private seller app if you are connecting your own account. Public apps require the applicable approval.",
  "Connectez-vous à Amazon Solution Provider Portal. Inscrivez-vous comme développeur SP-API et créez une application vendeur privée approuvée si vous connectez votre propre compte. Les applications publiques nécessitent les approbations applicables."
 ],
 [
  "In the registered app's credentials view, obtain Login with Amazon client ID and secret. Self-authorize the private app to obtain the seller refresh token, or use Buildzy's approved OAuth connection.",
  "Dans la vue des identifiants de l’application enregistrée, obtenez Login with Amazon client ID et secret. Autorisez vous-même l’application privée pour obtenir le seller refresh token, ou utilisez la connexion OAuth approuvée de Buildzy."
 ],
 [
  "Obtain your seller ID and marketplace ID for the authorized selling region. Do not assume the registered Buildzy country equals the Amazon marketplace.",
  "Obtenez votre seller ID et votre marketplace ID pour la région de vente autorisée. Ne supposez pas que le pays enregistré dans Buildzy correspond au marché Amazon."
 ],
 [
  "Open Commerce Channels → Amazon → External listing lookup. Enter Amazon region, Amazon seller ID, Marketplace ID, LWA client ID, LWA client secret and LWA refresh token. Save encrypted credentials.",
  "Ouvrez Commerce Channels → Amazon → External listing lookup. Saisissez Amazon region, Amazon seller ID, Marketplace ID, LWA client ID, LWA client secret et LWA refresh token. Enregistrez les identifiants chiffrés."
 ],
 [
  "Enter existing Seller SKU and press Read external listing. Review external SKU, location and available quantity. A read does not change stock.",
  "Saisissez un Seller SKU existant et cliquez sur Read external listing. Examinez le SKU externe, l’emplacement et la quantité disponible. Une consultation ne modifie pas le stock."
 ],
 [
  "Open TikTok Shop Partner Center, register/select an eligible app under App & Service and complete the applicable approval for your shop and market.",
  "Ouvrez TikTok Shop Partner Center, enregistrez ou sélectionnez une application admissible sous App & Service et terminez les approbations applicables à votre boutique et à votre marché."
 ],
 [
  "Obtain the app key and app secret from the approved app configuration. Authorize the seller via the approved flow and obtain its seller access token; use official Get Authorized Shops to retrieve shop cipher.",
  "Obtenez app key et app secret depuis la configuration de l’application approuvée. Autorisez le vendeur via le processus approuvé et obtenez son seller access token ; utilisez l’opération officielle Get Authorized Shops pour récupérer le shop cipher."
 ],
 [
  "Open TikTok Shop → External listing lookup. Enter Application key, Application secret, Authorized shop cipher and Seller access token where requested. Save encrypted credentials.",
  "Ouvrez TikTok Shop → External listing lookup. Saisissez Application key, Application secret, Authorized shop cipher et Seller access token lorsque demandés. Enregistrez les identifiants chiffrés."
 ],
 [
  "Enter an existing External product ID and press Read external listing. If access is unavailable check authorization, permissions and shop cipher.",
  "Saisissez un External product ID existant et cliquez sur Read external listing. Si l’accès est indisponible, vérifiez l’autorisation, les permissions et le shop cipher."
 ],
 [
  "Register or sign in to eBay Developers Program and open application keys. Create/select the keyset for Sandbox or Production as appropriate.",
  "Inscrivez-vous ou connectez-vous à eBay Developers Program et ouvrez application keys. Créez ou sélectionnez le jeu de clés Sandbox ou Production selon le besoin."
 ],
 [
  "Use the user token authorization flow with required seller scopes. An application token alone is not a seller token. For automatic renewal obtain client ID, client secret and seller OAuth refresh token using the approved authorization-code flow.",
  "Utilisez le processus d’autorisation du jeton utilisateur avec les portées vendeur requises. Un jeton d’application seul n’est pas un jeton vendeur. Pour le renouvellement automatique, obtenez client ID, client secret et seller OAuth refresh token via le processus authorization-code approuvé."
 ],
 [
  "Open eBay → Marketplace connections. Select Credential environment and Authorization mode. Enter eBay user access token or Application client ID, Application client secret and Seller OAuth refresh token.",
  "Ouvrez eBay → Marketplace connections. Sélectionnez Credential environment et Authorization mode. Saisissez eBay user access token ou Application client ID, Application client secret et Seller OAuth refresh token."
 ],
 [
  "For applicable production EU/UK finance requests, follow eBay's official signing requirements and enter eBay public key JWE and RSA PKCS8 private signing key only in the matching fields.",
  "Pour les requêtes financières de production applicables dans l’UE ou au Royaume-Uni, suivez les exigences officielles de signature d’eBay et saisissez eBay public key JWE et RSA PKCS8 private signing key uniquement dans les champs correspondants."
 ],
 [
  "Save channel credentials. Select eligible product, actual brand and condition; for production allocate separate eBay stock, then confirm only intended Submit product operation.",
  "Enregistrez les identifiants du canal. Sélectionnez un produit admissible, sa marque réelle et son état ; en production, allouez un stock eBay distinct, puis confirmez uniquement l’opération Submit product prévue."
 ],
 [
  "Open the official Daraz Open Platform and register/select an approved developer application for your seller account. Follow the platform's account-specific authorization instructions.",
  "Ouvrez Daraz Open Platform officiel et enregistrez ou sélectionnez une application de développeur approuvée pour votre compte vendeur. Suivez les instructions d’autorisation propres à votre compte sur la plateforme."
 ],
 [
  "Obtain the application key and secret from the approved app; obtain the seller access token through the provider's authorization flow. If Buildzy OAuth is enabled, prefer the guided consent flow.",
  "Obtenez application key et secret depuis l’application approuvée ; obtenez le seller access token via le processus d’autorisation du prestataire. Si Buildzy OAuth est activé, privilégiez le processus de consentement guidé."
 ],
 [
  "Open Daraz → External listing lookup. Enter the fields shown for your account, including application key, secret and seller access token where requested. Save encrypted credentials.",
  "Ouvrez Daraz → External listing lookup. Renseignez les champs affichés pour votre compte, y compris application key, secret et seller access token lorsque demandés. Enregistrez les identifiants chiffrés."
 ],
 [
  "Enter an existing External product ID and select Read external listing. Review SKU and stock result. If access fails, review authorized seller and credential validity.",
  "Saisissez un External product ID existant et sélectionnez Read external listing. Examinez le SKU et le résultat de stock. Si l’accès échoue, vérifiez le vendeur autorisé et la validité des identifiants."
 ],
 [
  "In Channel inventory reconciliation, enter External listing ID / seller SKU and select Inspect external stock.",
  "Dans Channel inventory reconciliation, saisissez External listing ID / seller SKU et sélectionnez Inspect external stock."
 ],
 [
  "Select the exact External SKU & warehouse, Buildzy product and variant where applicable. Review stock before saving mapping.",
  "Sélectionnez exactement External SKU & warehouse, le produit Buildzy et sa variante le cas échéant. Examinez le stock avant d’enregistrer la correspondance."
 ],
 [
  "Review the channel's available listing creation, price update, stock, shipment and order controls. Configure only supported actions and confirm writes after validating product mappings and external account.",
  "Examinez les commandes disponibles du canal pour la création d’annonces, la mise à jour des prix, le stock, les expéditions et les commandes. Configurez uniquement les actions prises en charge et confirmez les écritures après validation des correspondances produit et du compte externe."
 ],
 [
  "Confirm the intended Facebook business presence is associated with the authorized Meta business portfolio and catalog. Review its eligibility and catalog visibility in the provider dashboard.",
  "Confirmez que la présence professionnelle Facebook prévue est associée au portefeuille professionnel Meta et au catalogue autorisés. Examinez son éligibilité et la visibilité du catalogue dans le tableau de bord du prestataire."
 ],
 [
  "Select facebook as the campaign source where available, enter a campaign name and choose the intended landing product or store home. Test the generated link and review Buildzy order attribution when applicable.",
  "Sélectionnez facebook comme source de campagne lorsque disponible, saisissez un nom de campagne et choisissez le produit de destination prévu ou la page d’accueil de la boutique. Testez le lien généré et examinez l’attribution des commandes Buildzy le cas échéant."
 ],
 [
  "Record only the verified Facebook outcome. A shared Meta token or another channel's successful test does not prove this channel is operational.",
  "Consignez uniquement le résultat Facebook vérifié. Un jeton Meta partagé ou un test réussi sur un autre canal ne prouve pas que ce canal fonctionne."
 ],
 [
  "Confirm the intended Instagram business presence is associated with the authorized Meta business portfolio and catalog. Review its eligibility and catalog visibility in the provider dashboard.",
  "Confirmez que la présence professionnelle Instagram prévue est associée au portefeuille professionnel Meta et au catalogue autorisés. Examinez son éligibilité et la visibilité du catalogue dans le tableau de bord du prestataire."
 ],
 [
  "Select instagram as the campaign source where available, enter a campaign name and choose the intended landing product or store home. Test the generated link and review Buildzy order attribution when applicable.",
  "Sélectionnez instagram comme source de campagne lorsque disponible, saisissez un nom de campagne et choisissez le produit de destination prévu ou la page d’accueil de la boutique. Testez le lien généré et examinez l’attribution des commandes Buildzy le cas échéant."
 ],
 [
  "Record only the verified Instagram outcome. A shared Meta token or another channel's successful test does not prove this channel is operational.",
  "Consignez uniquement le résultat Instagram vérifié. Un jeton Meta partagé ou un test réussi sur un autre canal ne prouve pas que ce canal fonctionne."
 ]
]);
export const frenchMarketplaceFieldText=en=>rows.get(en)||null;
