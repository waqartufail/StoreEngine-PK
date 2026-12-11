// Authored French translations keyed by exact English source.
const rows=new Map([
 [
  "Choose your business type and preview a matching template.",
  "Choisissez votre type d’activité et prévisualisez un modèle adapté."
 ],
 [
  "Apply the template, add products, then configure checkout, shipping and payments.",
  "Appliquez le modèle, ajoutez des produits, puis configurez la commande, la livraison et les paiements."
 ],
 [
  "Preview the storefront on desktop and mobile before publishing.",
  "Prévisualisez la boutique sur ordinateur et mobile avant publication."
 ],
 [
  "Preview a template suitable for the business.",
  "Prévisualisez un modèle adapté à l’activité."
 ],
 [
  "Review template application and dependent product, checkout, shipping and payment setup in a draft.",
  "Examinez dans un brouillon l’application du modèle et les configurations associées des produits, de la commande, de la livraison et du paiement."
 ],
 [
  "Review desktop and mobile preview before any authorized publication.",
  "Examinez les aperçus sur ordinateur et mobile avant toute publication autorisée."
 ],
 [
  "Choose manual or draft order and select a customer.",
  "Choisissez une commande manuelle ou un brouillon et sélectionnez un client."
 ],
 [
  "Add products and quantities, review shipping, tax and payment totals.",
  "Ajoutez les produits et les quantités, puis vérifiez les totaux de livraison, de taxes et de paiement."
 ],
 [
  "Save the draft or confirm the order; verify inventory and payment status.",
  "Enregistrez le brouillon ou confirmez la commande ; vérifiez le stock et le statut du paiement."
 ],
 [
  "Prepare an authorized draft with the intended customer.",
  "Préparez un brouillon autorisé avec le client prévu."
 ],
 [
  "Check line quantities, totals, shipping and tax.",
  "Vérifiez les quantités par ligne, les totaux, la livraison et les taxes."
 ],
 [
  "Review stock and payment effects; confirm only a genuine or sandbox order.",
  "Examinez les effets sur le stock et le paiement ; confirmez uniquement une commande réelle ou de test sandbox."
 ],
 [
  "Review risk settings and select rules appropriate for your store.",
  "Examinez les paramètres de risque et choisissez les règles adaptées à votre boutique."
 ],
 [
  "Open flagged orders and inspect the evidence before approving or rejecting.",
  "Ouvrez les commandes signalées et examinez les preuves avant de les approuver ou de les rejeter."
 ],
 [
  "Record the review decision; do not treat a risk score as proof of fraud.",
  "Consignez la décision de contrôle ; ne considérez pas un score de risque comme une preuve de fraude."
 ],
 [
  "Identify appropriate risk rules and limitations.",
  "Identifiez les règles de risque appropriées et leurs limites."
 ],
 [
  "Review a flagged or simulated order and evidence.",
  "Examinez une commande signalée ou simulée et les preuves associées."
 ],
 [
  "Record a justified test or authorized decision; no forced rejection.",
  "Consignez une décision de test justifiée ou autorisée ; aucun rejet obligatoire."
 ],
 [
  "Configure support availability and publish accurate FAQs.",
  "Configurez la disponibilité du support et publiez des FAQ exactes."
 ],
 [
  "Open the ticket queue and review the customer request.",
  "Ouvrez la file de tickets et examinez la demande du client."
 ],
 [
  "Reply using the secure ticket workflow and close only resolved tickets.",
  "Répondez via le processus sécurisé de gestion des tickets et ne fermez que les tickets résolus."
 ],
 [
  "Review accurate FAQs and availability before publication.",
  "Vérifiez l’exactitude des FAQ et la disponibilité avant publication."
 ],
 [
  "Identify a test or authorized ticket and its status.",
  "Identifiez un ticket de test ou autorisé et son statut."
 ],
 [
  "Review secure reply and resolution; close only resolved tickets.",
  "Examinez la réponse sécurisée et la résolution ; ne fermez que les tickets résolus."
 ],
 [
  "Configure the selling location and staff permissions.",
  "Configurez le point de vente et les autorisations du personnel."
 ],
 [
  "Select products, quantities and customer if applicable.",
  "Sélectionnez les produits, les quantités et le client, le cas échéant."
 ],
 [
  "Review totals, collect payment and confirm sale; check stock and receipt.",
  "Vérifiez les totaux, encaissez le paiement et confirmez la vente ; contrôlez le stock et le reçu."
 ],
 [
  "Review selling location and staff access.",
  "Examinez le point de vente et les accès du personnel."
 ],
 [
  "Prepare a test cart with correct items and quantities.",
  "Préparez un panier de test avec les articles et quantités corrects."
 ],
 [
  "Review tender, receipt and inventory; no real payment required.",
  "Examinez le moyen de paiement, le reçu et le stock ; aucun paiement réel requis."
 ],
 [
  "Configure wholesale eligibility and pricing rules.",
  "Configurez les conditions d’accès à la vente en gros et les règles tarifaires."
 ],
 [
  "Review customer approval and applicable minimum order quantities.",
  "Examinez l’approbation du client et les quantités minimales applicables."
 ],
 [
  "Test a wholesale order with an approved customer account.",
  "Testez une commande de gros avec un compte client approuvé."
 ],
 [
  "Review eligibility and wholesale pricing.",
  "Examinez l’éligibilité et les tarifs de gros."
 ],
 [
  "Review approval, minimum quantities and permissions.",
  "Examinez les approbations, les quantités minimales et les autorisations."
 ],
 [
  "Test an eligible wholesale scenario if enabled.",
  "Testez un scénario de vente en gros admissible si la fonction est activée."
 ],
 [
  "Search or filter customers and open a record.",
  "Recherchez ou filtrez les clients et ouvrez une fiche."
 ],
 [
  "Review order history and update permitted customer details.",
  "Examinez l’historique des commandes et actualisez les informations client autorisées."
 ],
 [
  "Protect customer information and verify changes.",
  "Protégez les informations client et vérifiez les modifications."
 ],
 [
  "Locate an authorized customer or test record.",
  "Localisez une fiche client autorisée ou une fiche de test."
 ],
 [
  "Review history and permitted edits without unnecessary disclosure.",
  "Examinez l’historique et les modifications permises sans divulgation inutile."
 ],
 [
  "Explain customer privacy and review any approved changes.",
  "Expliquez les règles de confidentialité client et examinez les modifications approuvées."
 ],
 [
  "Review abandoned checkout records and eligible recovery contacts.",
  "Examinez les commandes abandonnées et les contacts admissibles à la relance."
 ],
 [
  "Configure recovery rules and consent before sending reminders.",
  "Configurez les règles de relance et le consentement avant d’envoyer des rappels."
 ],
 [
  "Review recovered orders and campaign results.",
  "Examinez les commandes récupérées et les résultats de campagne."
 ],
 [
  "Identify eligible recovery records.",
  "Identifiez les dossiers admissibles à la relance."
 ],
 [
  "Review consent and recovery rules before sending.",
  "Examinez le consentement et les règles de relance avant l’envoi."
 ],
 [
  "Review recovered orders and campaign outcomes.",
  "Examinez les commandes récupérées et les résultats des campagnes."
 ],
 [
  "Choose a supported trigger and audience.",
  "Choisissez un déclencheur et un public pris en charge."
 ],
 [
  "Configure message, timing and delivery provider; respect consent.",
  "Configurez le message, le calendrier et le prestataire d’envoi ; respectez le consentement."
 ],
 [
  "Test the workflow before enabling it and review delivery results.",
  "Testez le processus avant de l’activer et examinez les résultats d’envoi."
 ],
 [
  "Review supported trigger and audience.",
  "Examinez le déclencheur et le public pris en charge."
 ],
 [
  "Review message, timing, consent and provider.",
  "Examinez le message, le calendrier, le consentement et le prestataire."
 ],
 [
  "Test without contacting real customers unless authorized.",
  "Testez sans contacter de vrais clients, sauf autorisation."
 ],
 [
  "Configure points, referral or affiliate reward rules.",
  "Configurez les règles de points, de parrainage ou de récompenses d’affiliation."
 ],
 [
  "Set eligibility and redemption limits, then save.",
  "Définissez les critères d’éligibilité et les limites d’utilisation, puis enregistrez."
 ],
 [
  "Test an eligible checkout and verify reward and commission records.",
  "Testez une commande admissible et vérifiez les enregistrements de récompenses et de commissions."
 ],
 [
  "Review points, referral or affiliate rules.",
  "Examinez les règles de points, de parrainage ou d’affiliation."
 ],
 [
  "Check eligibility and limits.",
  "Vérifiez l’éligibilité et les limites."
 ],
 [
  "Test rewards and commission in an eligible scenario.",
  "Testez les récompenses et les commissions dans un scénario admissible."
 ],
 [
  "Configure gift card value and availability.",
  "Configurez la valeur et la disponibilité des cartes-cadeaux."
 ],
 [
  "Create or issue a card using the screen controls.",
  "Créez ou émettez une carte avec les commandes de l’écran."
 ],
 [
  "Test redemption and confirm remaining balance; protect gift codes.",
  "Testez l’utilisation et confirmez le solde restant ; protégez les codes cadeaux."
 ],
 [
  "Review permitted gift card values and availability.",
  "Examinez les valeurs autorisées et la disponibilité des cartes-cadeaux."
 ],
 [
  "Review issuance with test data; no forced live issuance.",
  "Examinez l’émission avec des données de test ; aucune émission réelle obligatoire."
 ],
 [
  "Test redemption and remaining balance securely.",
  "Testez l’utilisation et le solde restant de manière sécurisée."
 ],
 [
  "Select products and choose the discount type and value.",
  "Sélectionnez les produits ainsi que le type et la valeur de remise."
 ],
 [
  "Review sale prices and promotion eligibility.",
  "Examinez les prix de vente et l’éligibilité à la promotion."
 ],
 [
  "Save and check the displayed price and checkout total.",
  "Enregistrez et vérifiez le prix affiché et le total de la commande."
 ],
 [
  "Review eligible products and discount type/value.",
  "Examinez les produits admissibles ainsi que le type et la valeur de remise."
 ],
 [
  "Check displayed prices and eligibility.",
  "Vérifiez les prix affichés et l’éligibilité."
 ],
 [
  "Test qualifying totals without a live purchase.",
  "Testez les totaux admissibles sans achat réel."
 ],
 [
  "Create a coupon with a unique code and discount rules.",
  "Créez un coupon avec un code unique et des règles de remise."
 ],
 [
  "Set eligibility, dates and usage limits where supported.",
  "Définissez l’éligibilité, les dates et les limites d’utilisation lorsque ces options sont disponibles."
 ],
 [
  "Test a qualifying and non-qualifying checkout.",
  "Testez une commande admissible et une commande non admissible."
 ],
 [
  "Review unique coupon code and rules.",
  "Examinez le code unique du coupon et ses règles."
 ],
 [
  "Check dates, limits and eligibility.",
  "Vérifiez les dates, les limites et l’éligibilité."
 ],
 [
  "Test eligible and ineligible carts.",
  "Testez les paniers admissibles et non admissibles."
 ],
 [
  "Configure subscription consent and welcome discount.",
  "Configurez le consentement à l’abonnement et la remise de bienvenue."
 ],
 [
  "Enable only supported sign-in and delivery options.",
  "Activez uniquement les options de connexion et d’envoi prises en charge."
 ],
 [
  "Subscribe with a test account and verify discount and subscriber record.",
  "Abonnez-vous avec un compte de test et vérifiez la remise et la fiche d’abonné."
 ],
 [
  "Review consent and welcome discount.",
  "Examinez le consentement et la remise de bienvenue."
 ],
 [
  "Review supported sign-in and delivery options.",
  "Examinez les options de connexion et d’envoi prises en charge."
 ],
 [
  "Test subscription with a test account and consent.",
  "Testez l’abonnement avec un compte de test et le consentement."
 ],
 [
  "Select the reporting period and campaign.",
  "Sélectionnez la période de rapport et la campagne."
 ],
 [
  "Compare delivery, engagement and order attribution where available.",
  "Comparez l’envoi, l’engagement et l’attribution des commandes lorsque les données sont disponibles."
 ],
 [
  "Export or record results and investigate missing data.",
  "Exportez ou consignez les résultats et recherchez la cause des données manquantes."
 ],
 [
  "Select period and campaign.",
  "Sélectionnez la période et la campagne."
 ],
 [
  "Review delivery, engagement and attribution.",
  "Examinez l’envoi, l’engagement et l’attribution."
 ],
 [
  "Review export and missing data; protect customer information.",
  "Examinez l’export et les données manquantes ; protégez les informations client."
 ],
 [
  "Enter store title and description.",
  "Saisissez le titre et la description de la boutique."
 ],
 [
  "Review indexing and canonical settings.",
  "Examinez les paramètres d’indexation et d’URL canonique."
 ],
 [
  "Save and check the public page metadata.",
  "Enregistrez et vérifiez les métadonnées de la page publique."
 ],
 [
  "Review store title and description.",
  "Examinez le titre et la description de la boutique."
 ],
 [
  "Check indexing and canonical intent.",
  "Vérifiez les objectifs d’indexation et de canonicalisation."
 ],
 [
  "Inspect metadata after authorized save.",
  "Inspectez les métadonnées après un enregistrement autorisé."
 ],
 [
  "Select a product and enter its SEO title and description.",
  "Sélectionnez un produit et saisissez son titre et sa description SEO."
 ],
 [
  "Review URL and indexing options.",
  "Examinez les options d’URL et d’indexation."
 ],
 [
  "Save and inspect the product page metadata.",
  "Enregistrez et inspectez les métadonnées de la page produit."
 ],
 [
  "Review selected product SEO title and description.",
  "Examinez le titre et la description SEO du produit sélectionné."
 ],
 [
  "Check URL and indexing options.",
  "Vérifiez les options d’URL et d’indexation."
 ],
 [
  "Inspect product page metadata.",
  "Inspectez les métadonnées de la page produit."
 ],
 [
  "Select a category and edit its title and description.",
  "Sélectionnez une catégorie et modifiez son titre et sa description."
 ],
 [
  "Review indexing settings and save.",
  "Examinez les paramètres d’indexation et enregistrez."
 ],
 [
  "Check the category landing page.",
  "Vérifiez la page de destination de la catégorie."
 ],
 [
  "Review selected category metadata.",
  "Examinez les métadonnées de la catégorie sélectionnée."
 ],
 [
  "Check indexing settings before save.",
  "Vérifiez les paramètres d’indexation avant l’enregistrement."
 ],
 [
  "Inspect category landing page.",
  "Inspectez la page de destination de la catégorie."
 ],
 [
  "Select a collection and edit its search metadata.",
  "Sélectionnez une collection et modifiez ses métadonnées de recherche."
 ],
 [
  "Review canonical and indexing settings.",
  "Examinez les paramètres de canonicalisation et d’indexation."
 ],
 [
  "Save and verify the public collection.",
  "Enregistrez et vérifiez la collection publique."
 ],
 [
  "Review selected collection metadata.",
  "Examinez les métadonnées de la collection sélectionnée."
 ],
 [
  "Check canonical and indexing options.",
  "Vérifiez les options de canonicalisation et d’indexation."
 ],
 [
  "Inspect public collection or preview.",
  "Inspectez la collection publique ou son aperçu."
 ],
 [
  "Review sitemap, canonical URLs and indexing settings.",
  "Examinez le sitemap, les URL canoniques et les paramètres d’indexation."
 ],
 [
  "Resolve reported issues without blocking intended public pages.",
  "Corrigez les problèmes signalés sans bloquer les pages destinées au public."
 ],
 [
  "Verify the public sitemap and affected URLs.",
  "Vérifiez le sitemap public et les URL concernées."
 ],
 [
  "Review sitemap, canonical and indexability.",
  "Examinez le sitemap, les URL canoniques et l’indexabilité."
 ],
 [
  "Review fixes without blocking intended public URLs.",
  "Examinez les corrections sans bloquer les URL destinées au public."
 ],
 [
  "Inspect sitemap and applicable URLs.",
  "Inspectez le sitemap et les URL applicables."
 ],
 [
  "Enter the old path and intended destination.",
  "Saisissez l’ancien chemin et la destination prévue."
 ],
 [
  "Avoid redirect loops and conflicting rules.",
  "Évitez les boucles de redirection et les règles contradictoires."
 ],
 [
  "Save and test the old address in a new tab.",
  "Enregistrez et testez l’ancienne adresse dans un nouvel onglet."
 ],
 [
  "Review source and destination paths.",
  "Examinez les chemins source et destination."
 ],
 [
  "Check loops and conflicting rules.",
  "Vérifiez les boucles et les règles contradictoires."
 ],
 [
  "Test an approved redirect, preferably in a test environment.",
  "Testez une redirection approuvée, de préférence dans un environnement de test."
 ],
 [
  "Review existing crawler rules.",
  "Examinez les règles actuelles d’exploration."
 ],
 [
  "Adjust only rules needed for your public store.",
  "Modifiez uniquement les règles nécessaires à votre boutique publique."
 ],
 [
  "Save and inspect robots.txt; avoid accidentally blocking the storefront.",
  "Enregistrez et inspectez robots.txt ; évitez de bloquer involontairement la boutique."
 ],
 [
  "Review current crawler rules.",
  "Examinez les règles actuelles d’exploration."
 ],
 [
  "Review safe rule changes; avoid blocking public pages.",
  "Examinez les modifications sûres des règles ; évitez de bloquer les pages publiques."
 ],
 [
  "Inspect generated robots.txt.",
  "Inspectez le fichier robots.txt généré."
 ],
 [
  "Create or select a Google Tag Manager web container.",
  "Créez ou sélectionnez un conteneur Web Google Tag Manager."
 ],
 [
  "Enter its container ID in the integration settings.",
  "Saisissez son identifiant de conteneur dans les paramètres d’intégration."
 ],
 [
  "Publish the intended tags and verify with Tag Assistant.",
  "Publiez les balises prévues et vérifiez-les avec Tag Assistant."
 ],
 [
  "Review intended GTM web container.",
  "Examinez le conteneur Web GTM prévu."
 ],
 [
  "Identify correct container ID field.",
  "Identifiez le champ correct pour l’identifiant du conteneur."
 ],
 [
  "Review preview or Tag Assistant results; live tag publication is not required.",
  "Examinez l’aperçu ou les résultats de Tag Assistant ; aucune publication réelle de balises requise."
 ],
 [
  "Add relevant search keywords and choose the applicable market.",
  "Ajoutez des mots-clés de recherche pertinents et choisissez le marché concerné."
 ],
 [
  "Review available ranking data after collection.",
  "Examinez les données de classement disponibles après leur collecte."
 ],
 [
  "Compare results over time; missing data is not zero ranking.",
  "Comparez les résultats au fil du temps ; des données manquantes ne signifient pas un classement nul."
 ],
 [
  "Review keywords and intended market.",
  "Examinez les mots-clés et le marché prévu."
 ],
 [
  "Distinguish unavailable ranking data from a zero result.",
  "Distinguez les données de classement indisponibles d’un résultat nul."
 ],
 [
  "Compare equivalent reporting periods.",
  "Comparez des périodes de rapport équivalentes."
 ],
 [
  "Choose consent notice text and applicable cookie categories.",
  "Choisissez le texte de l’avis de consentement et les catégories de cookies applicables."
 ],
 [
  "Configure analytics consent behavior before saving.",
  "Configurez le comportement du consentement analytique avant l’enregistrement."
 ],
 [
  "Test first visit, rejection and acceptance in a fresh browser session.",
  "Testez la première visite, le refus et l’acceptation dans une nouvelle session de navigateur."
 ],
 [
  "Review notice and cookie categories.",
  "Examinez l’avis et les catégories de cookies."
 ],
 [
  "Review consent-aware analytics configuration.",
  "Examinez la configuration analytique respectant le consentement."
 ],
 [
  "Test first visit, acceptance and rejection in fresh session.",
  "Testez la première visite, l’acceptation et le refus dans une nouvelle session."
 ],
 [
  "Choose the products or pages to update.",
  "Choisissez les produits ou pages à actualiser."
 ],
 [
  "Review generated or imported SEO values before applying.",
  "Examinez les valeurs SEO générées ou importées avant de les appliquer."
 ],
 [
  "Verify a sample of updated public pages.",
  "Vérifiez un échantillon des pages publiques actualisées."
 ],
 [
  "Review selected records.",
  "Examinez les enregistrements sélectionnés."
 ],
 [
  "Preview proposed values before application.",
  "Prévisualisez les valeurs proposées avant leur application."
 ],
 [
  "Inspect sample metadata after approved change.",
  "Inspectez un échantillon de métadonnées après une modification approuvée."
 ],
 [
  "Select the public page to analyze.",
  "Sélectionnez la page publique à analyser."
 ],
 [
  "Run the configured performance tool and review reported metrics.",
  "Exécutez l’outil de performance configuré et examinez les indicateurs obtenus."
 ],
 [
  "Apply improvements and retest the same URL.",
  "Appliquez les améliorations et testez de nouveau la même URL."
 ],
 [
  "Select representative public URL.",
  "Sélectionnez une URL publique représentative."
 ],
 [
  "Review configured performance test and metrics.",
  "Examinez le test de performance configuré et ses indicateurs."
 ],
 [
  "Compare retest after authorized improvements.",
  "Comparez les résultats du nouveau test après les améliorations autorisées."
 ],
 [
  "Run the available SEO checks.",
  "Exécutez les contrôles SEO disponibles."
 ],
 [
  "Review indexing, metadata and link warnings.",
  "Examinez les avertissements concernant l’indexation, les métadonnées et les liens."
 ],
 [
  "Resolve issues and rerun the checks.",
  "Résolvez les problèmes et relancez les contrôles."
 ],
 [
  "Run available SEO checks.",
  "Exécutez les contrôles SEO disponibles."
 ],
 [
  "Identify indexing, metadata and link findings.",
  "Identifiez les constats concernant l’indexation, les métadonnées et les liens."
 ],
 [
  "Review corrective action and retest.",
  "Examinez les mesures correctives et effectuez un nouveau test."
 ],
 [
  "Create a post with title, content and search metadata.",
  "Créez un article avec un titre, un contenu et des métadonnées de recherche."
 ],
 [
  "Review images, links and publication settings.",
  "Examinez les images, les liens et les paramètres de publication."
 ],
 [
  "Publish only when ready and inspect the public post.",
  "Publiez uniquement lorsque tout est prêt et inspectez l’article public."
 ],
 [
  "Prepare a draft post with content and metadata.",
  "Préparez un brouillon d’article avec son contenu et ses métadonnées."
 ],
 [
  "Preview content; publish only with approval.",
  "Prévisualisez le contenu ; publiez uniquement après approbation."
 ],
 [
  "Select a date range and any available filters.",
  "Sélectionnez une plage de dates et les filtres disponibles."
 ],
 [
  "Review order totals and status inclusion.",
  "Examinez les totaux des commandes et les statuts inclus."
 ],
 [
  "Compare with order records before exporting.",
  "Comparez avec les fiches de commandes avant l’export."
 ],
 [
  "Select date range and filters.",
  "Sélectionnez la plage de dates et les filtres."
 ],
 [
  "Review totals and included statuses.",
  "Examinez les totaux et les statuts inclus."
 ],
 [
  "Compare order records before export.",
  "Comparez les fiches de commandes avant l’export."
 ],
 [
  "Set the reporting period.",
  "Définissez la période du rapport."
 ],
 [
  "Review recorded costs, discounts and revenue; missing costs affect results.",
  "Examinez les coûts, remises et revenus enregistrés ; les coûts manquants affectent les résultats."
 ],
 [
  "Reconcile the report against financial records.",
  "Rapprochez le rapport des écritures financières."
 ],
 [
  "Select reporting period.",
  "Sélectionnez la période de rapport."
 ],
 [
  "Identify cost, discount and revenue inputs and missing costs.",
  "Identifiez les données de coûts, de remises et de revenus ainsi que les coûts manquants."
 ],
 [
  "Reconcile with financial records.",
  "Effectuez le rapprochement avec les écritures financières."
 ],
 [
  "Select a reporting period and ranking metric.",
  "Sélectionnez une période de rapport et un indicateur de classement."
 ],
 [
  "Review product quantities and revenue.",
  "Examinez les quantités de produits et les revenus."
 ],
 [
  "Use the results to review stock and assortment decisions.",
  "Utilisez les résultats pour examiner les décisions de stock et d’assortiment."
 ],
 [
  "Select period and metric.",
  "Sélectionnez la période et l’indicateur."
 ],
 [
  "Explain stock and assortment decisions based on results.",
  "Expliquez les décisions de stock et d’assortiment à partir des résultats."
 ],
 [
  "Select a date range and acquisition source.",
  "Sélectionnez une plage de dates et une source d’acquisition."
 ],
 [
  "Review new customer and session data where available.",
  "Examinez les données de nouveaux clients et de sessions lorsqu’elles sont disponibles."
 ],
 [
  "Confirm tracking configuration before interpreting unavailable metrics.",
  "Confirmez la configuration du suivi avant d’interpréter les indicateurs indisponibles."
 ],
 [
  "Select period and source.",
  "Sélectionnez la période et la source."
 ],
 [
  "Review available customer/session data.",
  "Examinez les données de clients et de sessions disponibles."
 ],
 [
  "Check tracking before interpreting unavailable data.",
  "Vérifiez le suivi avant d’interpréter les données indisponibles."
 ],
 [
  "Select the reporting period.",
  "Sélectionnez la période de rapport."
 ],
 [
  "Review sessions and completed orders using consistent definitions.",
  "Examinez les sessions et les commandes terminées à l’aide de définitions cohérentes."
 ],
 [
  "Check analytics consent and tracking if conversion data is unavailable.",
  "Vérifiez le consentement analytique et le suivi si les données de conversion sont indisponibles."
 ],
 [
  "Select period.",
  "Sélectionnez la période."
 ],
 [
  "Compare sessions and orders consistently.",
  "Comparez les sessions et les commandes de manière cohérente."
 ],
 [
  "Review consent and tracking limitations.",
  "Examinez les limites du consentement et du suivi."
 ],
 [
  "Choose a reporting period.",
  "Choisissez une période de rapport."
 ],
 [
  "Review included orders and order revenue.",
  "Examinez les commandes incluses et leurs revenus."
 ],
 [
  "Compare average order value across equivalent periods.",
  "Comparez le panier moyen sur des périodes équivalentes."
 ],
 [
  "Choose period.",
  "Choisissez la période."
 ],
 [
  "Review included orders and revenue.",
  "Examinez les commandes et les revenus inclus."
 ],
 [
  "Compare equivalent periods.",
  "Comparez des périodes équivalentes."
 ],
 [
  "Choose a date range and traffic source filter.",
  "Choisissez une plage de dates et un filtre de source de trafic."
 ],
 [
  "Review recorded referrals and campaign attribution.",
  "Examinez les sites référents enregistrés et l’attribution des campagnes."
 ],
 [
  "Check tracking configuration if traffic is missing.",
  "Vérifiez la configuration du suivi si les données de trafic sont manquantes."
 ],
 [
  "Choose period and filter.",
  "Choisissez la période et le filtre."
 ],
 [
  "Review referral and campaign attribution.",
  "Examinez les sources référentes et l’attribution des campagnes."
 ],
 [
  "Check tracking if data missing.",
  "Vérifiez le suivi si les données sont manquantes."
 ],
 [
  "Review abandoned and recovered checkout counts.",
  "Examinez le nombre de commandes abandonnées et récupérées."
 ],
 [
  "Compare recovery outcomes with campaign records.",
  "Comparez les résultats de relance avec les fiches de campagne."
 ],
 [
  "Choose reporting period.",
  "Choisissez la période de rapport."
 ],
 [
  "Review abandoned and recovered counts.",
  "Examinez les nombres d’abandons et de récupérations."
 ],
 [
  "Compare recovery and campaign records.",
  "Comparez les fiches de relance et de campagne."
 ],
 [
  "Select a date range.",
  "Sélectionnez une plage de dates."
 ],
 [
  "Review repeat customer metrics and available order history.",
  "Examinez les indicateurs de clients récurrents et l’historique des commandes disponible."
 ],
 [
  "Compare equivalent periods and respect customer privacy.",
  "Comparez des périodes équivalentes et respectez la confidentialité des clients."
 ],
 [
  "Review repeat customer metrics.",
  "Examinez les indicateurs de clients récurrents."
 ],
 [
  "Compare equivalent periods with privacy safeguards.",
  "Comparez des périodes équivalentes avec des garanties de confidentialité."
 ],
 [
  "Select the available report dimensions and metrics.",
  "Sélectionnez les dimensions et les indicateurs de rapport disponibles."
 ]
]);
export const frenchScreenText=en=>rows.get(en)||null;
