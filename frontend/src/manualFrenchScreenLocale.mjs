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
 ],
 [
  "Apply date and other filters, then preview results.",
  "Appliquez les filtres de dates et les autres filtres, puis prévisualisez les résultats."
 ],
 [
  "Export only the records you are authorized to access.",
  "Exportez uniquement les enregistrements auxquels vous êtes autorisé à accéder."
 ],
 [
  "Select supported dimensions and metrics.",
  "Sélectionnez les dimensions et indicateurs pris en charge."
 ],
 [
  "Apply filters and preview.",
  "Appliquez les filtres et prévisualisez les résultats."
 ],
 [
  "Export only authorized records.",
  "Exportez uniquement les enregistrements autorisés."
 ],
 [
  "Review visitor and traffic counts.",
  "Examinez le nombre de visiteurs et les volumes de trafic."
 ],
 [
  "Verify the tracking setup if data is unavailable.",
  "Vérifiez la configuration du suivi si les données sont indisponibles."
 ],
 [
  "Review tracking when data is unavailable.",
  "Examinez le suivi lorsque les données sont indisponibles."
 ],
 [
  "Review your active plan and expiry date.",
  "Examinez votre forfait actif et sa date d’expiration."
 ],
 [
  "Choose an available renewal plan if needed.",
  "Choisissez un forfait de renouvellement disponible si nécessaire."
 ],
 [
  "Follow payment instructions and wait for confirmed activation.",
  "Suivez les instructions de paiement et attendez la confirmation de l’activation."
 ],
 [
  "Identify current plan, expiry and entitlement.",
  "Identifiez le forfait actuel, son expiration et les droits associés."
 ],
 [
  "Identify available renewal options; purchase is not required.",
  "Identifiez les options de renouvellement disponibles ; aucun achat requis."
 ],
 [
  "Review payment and approval status without initiating a payment solely for certification.",
  "Examinez le statut du paiement et de l’approbation sans effectuer de paiement uniquement pour obtenir le certificat."
 ],
 [
  "Filter templates by business category and tier.",
  "Filtrez les modèles par catégorie d’activité et par niveau."
 ],
 [
  "Preview desktop and mobile layouts.",
  "Prévisualisez les mises en page sur ordinateur et mobile."
 ],
 [
  "Apply an available template and review the store before publishing.",
  "Appliquez un modèle disponible et examinez la boutique avant publication."
 ],
 [
  "Filter by category and tier.",
  "Filtrez par catégorie et par niveau."
 ],
 [
  "Compare mobile and desktop preview.",
  "Comparez les aperçus sur mobile et ordinateur."
 ],
 [
  "Review application of an entitled template; no purchase required.",
  "Examinez l’application d’un modèle auquel vous avez droit ; aucun achat requis."
 ],
 [
  "Select an Executive-enabled market.",
  "Sélectionnez un marché activé par Executive."
 ],
 [
  "Configure supported shipping, currency and tax options.",
  "Configurez les options de livraison, de devise et de taxes prises en charge."
 ],
 [
  "Test checkout for the destination before enabling sales.",
  "Testez le passage de commande pour la destination avant d’activer les ventes."
 ],
 [
  "Identify Executive-enabled market.",
  "Identifiez un marché activé par Executive."
 ],
 [
  "Review shipping, currency and tax options.",
  "Examinez les options de livraison, de devise et de taxes."
 ],
 [
  "Test destination checkout before activation.",
  "Testez le passage de commande pour la destination avant activation."
 ],
 [
  "Review your account details and update the allowed profile fields.",
  "Examinez les informations de votre compte et actualisez les champs de profil autorisés."
 ],
 [
  "Use the official password reset flow to change your password.",
  "Utilisez la procédure officielle de réinitialisation pour modifier votre mot de passe."
 ],
 [
  "Review security settings and sign out from shared devices.",
  "Examinez les paramètres de sécurité et déconnectez-vous des appareils partagés."
 ],
 [
  "Review editable profile fields.",
  "Examinez les champs de profil modifiables."
 ],
 [
  "Review password reset; do not reset solely for guide completion.",
  "Examinez la procédure de réinitialisation du mot de passe ; ne le réinitialisez pas uniquement pour terminer le guide."
 ],
 [
  "Review account security and shared-device sign-out.",
  "Examinez la sécurité du compte et la déconnexion des appareils partagés."
 ],
 [
  "Create a staff invitation and assign only necessary permissions.",
  "Créez une invitation pour un membre du personnel et attribuez uniquement les autorisations nécessaires."
 ],
 [
  "Ask the staff member to complete their own sign-in setup.",
  "Demandez au membre du personnel de terminer lui-même sa configuration de connexion."
 ],
 [
  "Review access and revoke permissions when no longer needed.",
  "Examinez les accès et révoquez les autorisations devenues inutiles."
 ],
 [
  "Review invitation and minimum permissions.",
  "Examinez l’invitation et les autorisations minimales."
 ],
 [
  "Review staff sign-in setup without creating unnecessary accounts.",
  "Examinez la configuration de connexion du personnel sans créer de comptes inutiles."
 ],
 [
  "Review revocation; only revoke when authorized.",
  "Examinez la procédure de révocation ; révoquez uniquement lorsque vous êtes autorisé."
 ],
 [
  "Create a ticket describing the issue without passwords or API keys.",
  "Créez un ticket décrivant le problème sans inclure de mots de passe ni de clés API."
 ],
 [
  "Include relevant error messages and safe screenshots.",
  "Incluez les messages d’erreur pertinents et des captures d’écran sans données sensibles."
 ],
 [
  "Review responses and close the ticket when resolved.",
  "Examinez les réponses et fermez le ticket lorsque le problème est résolu."
 ],
 [
  "Review ticket creation without secrets.",
  "Examinez la création de tickets sans divulguer de secrets."
 ],
 [
  "Review safe diagnostics and screenshots.",
  "Examinez les diagnostics et les captures d’écran ne contenant pas de données sensibles."
 ],
 [
  "Review response and resolution; no false support requests.",
  "Examinez la réponse et la résolution ; ne créez pas de fausses demandes de support."
 ],
 [
  "Review the mobile app configuration and available installation options.",
  "Examinez la configuration de l’application mobile et les options d’installation disponibles."
 ],
 [
  "Save permitted branding and settings.",
  "Enregistrez l’identité visuelle et les paramètres autorisés."
 ],
 [
  "Install from a supported browser and test navigation and offline behavior.",
  "Installez depuis un navigateur compatible et testez la navigation et le fonctionnement hors ligne."
 ],
 [
  "Review installation and configuration options.",
  "Examinez les options d’installation et de configuration."
 ],
 [
  "Review permitted branding settings.",
  "Examinez les paramètres d’identité visuelle autorisés."
 ],
 [
  "Review supported installation and navigation/offline behavior.",
  "Examinez l’installation prise en charge, la navigation et le fonctionnement hors ligne."
 ],
 [
  "Review API permissions and supported endpoints.",
  "Examinez les autorisations API et les points de terminaison pris en charge."
 ],
 [
  "Create a scoped credential and store it securely outside public code.",
  "Créez un identifiant d’accès à portée limitée et conservez-le en sécurité hors du code public."
 ],
 [
  "Test an authorized request and revoke credentials no longer needed.",
  "Testez une requête autorisée et révoquez les identifiants devenus inutiles."
 ],
 [
  "Review permissions and endpoints.",
  "Examinez les autorisations et les points de terminaison."
 ],
 [
  "Review scoped credential creation and storage.",
  "Examinez la création et le stockage d’identifiants à portée limitée."
 ],
 [
  "Test authorized request and review revocation; do not revoke required live keys.",
  "Testez une requête autorisée et examinez la révocation ; ne révoquez pas les clés de production nécessaires."
 ],
 [
  "Select supported events and configure an HTTPS destination.",
  "Sélectionnez les événements pris en charge et configurez une destination HTTPS."
 ],
 [
  "Store signing secrets securely and validate incoming signatures.",
  "Conservez les secrets de signature en sécurité et validez les signatures entrantes."
 ],
 [
  "Send a test event and review delivery status and retries.",
  "Envoyez un événement de test et examinez le statut de livraison et les nouvelles tentatives."
 ],
 [
  "Review supported events and HTTPS destination.",
  "Examinez les événements pris en charge et la destination HTTPS."
 ],
 [
  "Review secret storage and signature validation.",
  "Examinez le stockage des secrets et la validation des signatures."
 ],
 [
  "Review test delivery and retries; actual evidence separate.",
  "Examinez la livraison de test et les nouvelles tentatives ; les preuves réelles sont distinctes."
 ],
 [
  "Review the API reference, SDK and authorization flow.",
  "Examinez la documentation API, le SDK et le processus d’autorisation."
 ],
 [
  "Register or authorize an application with minimum scopes.",
  "Enregistrez ou autorisez une application avec les portées minimales."
 ],
 [
  "Test in the sandbox before connecting real merchant data.",
  "Testez dans le sandbox avant de connecter des données marchandes réelles."
 ],
 [
  "Review API reference, SDK and authentication.",
  "Examinez la documentation API, le SDK et l’authentification."
 ],
 [
  "Review least-privilege app registration.",
  "Examinez l’enregistrement d’une application selon le principe du moindre privilège."
 ],
 [
  "Test supported sandbox requests.",
  "Testez les requêtes sandbox prises en charge."
 ],
 [
  "Browse available applications and review requested permissions.",
  "Parcourez les applications disponibles et examinez les autorisations demandées."
 ],
 [
  "Approve only trusted applications and applicable fees.",
  "Approuvez uniquement les applications de confiance et les frais applicables."
 ],
 [
  "Test the application and revoke access when no longer required.",
  "Testez l’application et révoquez son accès lorsqu’il n’est plus nécessaire."
 ],
 [
  "Review applications and permissions.",
  "Examinez les applications et leurs autorisations."
 ],
 [
  "Review fees and trust before approval; purchase optional.",
  "Examinez les frais et la fiabilité avant approbation ; l’achat est facultatif."
 ],
 [
  "Review test and access revocation procedures.",
  "Examinez les procédures de test et de révocation d’accès."
 ],
 [
  "Enter the store name, logo and browser title.",
  "Saisissez le nom de la boutique, son logo et le titre du navigateur."
 ],
 [
  "Review branding and public store address.",
  "Examinez l’identité visuelle et l’adresse publique de la boutique."
 ],
 [
  "Save and preview the storefront.",
  "Enregistrez et prévisualisez la boutique."
 ],
 [
  "Review store name, logo and browser title.",
  "Examinez le nom de la boutique, son logo et le titre du navigateur."
 ],
 [
  "Identify correct public store URL and branding.",
  "Identifiez l’URL publique correcte de la boutique et son identité visuelle."
 ],
 [
  "Preview and save authorized branding.",
  "Prévisualisez et enregistrez l’identité visuelle autorisée."
 ],
 [
  "Choose single-page or sequential checkout where available.",
  "Choisissez le passage de commande sur une seule page ou par étapes, lorsque disponible."
 ],
 [
  "Configure visible cart, shipping, payment and thank-you elements.",
  "Configurez les éléments visibles du panier, de la livraison, du paiement et de la page de remerciement."
 ],
 [
  "Test a complete checkout on desktop and mobile.",
  "Testez un passage de commande complet sur ordinateur et mobile."
 ],
 [
  "Identify supported checkout modes.",
  "Identifiez les modes de passage de commande pris en charge."
 ],
 [
  "Review cart, shipping, payment and confirmation controls.",
  "Examinez les commandes du panier, de la livraison, du paiement et de la confirmation."
 ],
 [
  "Test checkout using supported sandbox or preview, not a real charge.",
  "Testez le passage de commande dans un sandbox pris en charge ou en aperçu, sans débit réel."
 ],
 [
  "Configure the available customer sign-in and registration layout.",
  "Configurez la mise en page disponible pour la connexion et l’inscription des clients."
 ],
 [
  "Choose required or optional sign-in according to your store policy.",
  "Choisissez une connexion obligatoire ou facultative selon la politique de votre boutique."
 ],
 [
  "Test both guest and authenticated customer flows.",
  "Testez les parcours des clients invités et authentifiés."
 ],
 [
  "Review sign-in and registration design.",
  "Examinez la conception de la connexion et de l’inscription."
 ],
 [
  "Identify guest versus required authentication behavior.",
  "Identifiez la différence entre le parcours invité et l’authentification obligatoire."
 ],
 [
  "Test allowed guest and signed-in flows with test accounts.",
  "Testez les parcours invités et connectés autorisés avec des comptes de test."
 ],
 [
  "Enter announcement text and select the intended pages.",
  "Saisissez le texte de l’annonce et sélectionnez les pages prévues."
 ],
 [
  "Set appearance and visibility, then save.",
  "Définissez l’apparence et la visibilité, puis enregistrez."
 ],
 [
  "Preview each selected page on desktop and mobile.",
  "Prévisualisez chaque page sélectionnée sur ordinateur et mobile."
 ],
 [
  "Review text and target pages.",
  "Examinez le texte et les pages cibles."
 ],
 [
  "Review appearance and visibility.",
  "Examinez l’apparence et la visibilité."
 ],
 [
  "Preview selected pages on desktop/mobile.",
  "Prévisualisez les pages sélectionnées sur ordinateur et mobile."
 ],
 [
  "Select header elements and configure their order, size and colors.",
  "Sélectionnez les éléments d’en-tête et configurez leur ordre, leur taille et leurs couleurs."
 ],
 [
  "Review navigation, search and cart controls.",
  "Examinez les commandes de navigation, de recherche et du panier."
 ],
 [
  "Save and test desktop and mobile header behavior.",
  "Enregistrez et testez le comportement de l’en-tête sur ordinateur et mobile."
 ],
 [
  "Review header elements, order and styling.",
  "Examinez les éléments d’en-tête, leur ordre et leur style."
 ],
 [
  "Verify navigation, search and cart placement.",
  "Vérifiez l’emplacement de la navigation, de la recherche et du panier."
 ],
 [
  "Preview desktop/mobile and save only intended changes.",
  "Prévisualisez sur ordinateur et mobile et enregistrez uniquement les modifications prévues."
 ],
 [
  "Select category artwork and configure images and labels.",
  "Sélectionnez les visuels des catégories et configurez les images et les libellés."
 ],
 [
  "Review alignment and links.",
  "Examinez l’alignement et les liens."
 ],
 [
  "Save and check category navigation.",
  "Enregistrez et vérifiez la navigation par catégorie."
 ],
 [
  "Review category images and labels.",
  "Examinez les images et les libellés des catégories."
 ],
 [
  "Check alignment and target links.",
  "Vérifiez l’alignement et les liens cibles."
 ],
 [
  "Verify category navigation in preview.",
  "Vérifiez la navigation par catégorie dans l’aperçu."
 ],
 [
  "Select collection content and layout.",
  "Sélectionnez le contenu et la mise en page de la collection."
 ],
 [
  "Configure images and product selection.",
  "Configurez les images et la sélection de produits."
 ],
 [
  "Save and preview collection links and cards.",
  "Enregistrez et prévisualisez les liens et les cartes de collection."
 ],
 [
  "Review collection content and layout.",
  "Examinez le contenu et la mise en page de la collection."
 ],
 [
  "Review media and product selection.",
  "Examinez les médias et la sélection de produits."
 ],
 [
  "Verify collection cards and links.",
  "Vérifiez les cartes et les liens de collection."
 ],
 [
  "Configure banner images and layout for supported screen sizes.",
  "Configurez les images et la mise en page des bannières pour les tailles d’écran prises en charge."
 ],
 [
  "Review cropping, text readability and links.",
  "Examinez le recadrage, la lisibilité du texte et les liens."
 ],
 [
  "Save and test on mobile and desktop.",
  "Enregistrez et testez sur mobile et ordinateur."
 ],
 [
  "Review images and responsive layout.",
  "Examinez les images et la mise en page adaptative."
 ],
 [
  "Check crop, readability and links.",
  "Vérifiez le recadrage, la lisibilité et les liens."
 ],
 [
  "Test both mobile and desktop.",
  "Testez sur mobile et sur ordinateur."
 ],
 [
  "Configure supported search, sorting and filter options.",
  "Configurez les options de recherche, de tri et de filtrage prises en charge."
 ],
 [
  "Review product visibility and catalog layout.",
  "Examinez la visibilité des produits et la mise en page du catalogue."
 ],
 [
  "Test searches and filters with existing products.",
  "Testez les recherches et les filtres avec les produits existants."
 ],
 [
  "Review search, sorting and filter settings.",
  "Examinez les paramètres de recherche, de tri et de filtrage."
 ],
 [
  "Check catalog visibility and layout.",
  "Vérifiez la visibilité et la mise en page du catalogue."
 ],
 [
  "Test search and filters with sample products.",
  "Testez la recherche et les filtres avec des produits d’exemple."
 ],
 [
  "Configure wishlist appearance and supported visibility options.",
  "Configurez l’apparence de la liste d’envies et les options de visibilité prises en charge."
 ],
 [
  "Save the design.",
  "Enregistrez la conception."
 ],
 [
  "Test adding and removing an item from the storefront.",
  "Testez l’ajout et le retrait d’un article depuis la boutique."
 ],
 [
  "Review wishlist appearance and visibility.",
  "Examinez l’apparence et la visibilité de la liste d’envies."
 ],
 [
  "Save an approved draft.",
  "Enregistrez un brouillon approuvé."
 ],
 [
  "Test add/remove wishlist with test data.",
  "Testez l’ajout et le retrait de la liste d’envies avec des données de test."
 ],
 [
  "Choose typography and error-page settings.",
  "Choisissez la typographie et les paramètres des pages d’erreur."
 ],
 [
  "Preview text readability and fallback pages.",
  "Prévisualisez la lisibilité du texte et les pages de secours."
 ],
 [
  "Save and test across screen sizes.",
  "Enregistrez et testez sur différentes tailles d’écran."
 ],
 [
  "Review typography and error page settings.",
  "Examinez la typographie et les paramètres des pages d’erreur."
 ],
 [
  "Check readability and fallback page.",
  "Vérifiez la lisibilité et la page de secours."
 ],
 [
  "Preview desktop/mobile and save intended design.",
  "Prévisualisez sur ordinateur et mobile et enregistrez la conception prévue."
 ],
 [
  "Choose a section and available animation settings.",
  "Choisissez une section et les paramètres d’animation disponibles."
 ],
 [
  "Avoid distracting movement and check mobile behavior.",
  "Évitez les mouvements gênants et vérifiez le comportement sur mobile."
 ],
 [
  "Preview and save the intended effect.",
  "Prévisualisez et enregistrez l’effet prévu."
 ],
 [
  "Review supported animation and target section.",
  "Examinez l’animation prise en charge et la section cible."
 ],
 [
  "Check motion and mobile usability.",
  "Vérifiez les mouvements et la facilité d’utilisation sur mobile."
 ],
 [
  "Preview an intended effect; activation is optional.",
  "Prévisualisez un effet prévu ; l’activation est facultative."
 ],
 [
  "Select the design to publish and the intended schedule.",
  "Sélectionnez la conception à publier et le calendrier prévu."
 ],
 [
  "Confirm time zone and publication time.",
  "Confirmez le fuseau horaire et l’heure de publication."
 ],
 [
  "Review scheduled status and verify after publication.",
  "Examinez le statut de la programmation et vérifiez après publication."
 ],
 [
  "Review design selection and schedule.",
  "Examinez la sélection de la conception et le calendrier."
 ],
 [
  "Check time zone and intended publication time.",
  "Vérifiez le fuseau horaire et l’heure de publication prévue."
 ],
 [
  "Review scheduled status; do not publish solely for certification.",
  "Examinez le statut de la programmation ; ne publiez pas uniquement pour obtenir le certificat."
 ],
 [
  "Select the page or design to test.",
  "Sélectionnez la page ou la conception à tester."
 ],
 [
  "Run available mobile checks and inspect reported issues.",
  "Exécutez les contrôles mobiles disponibles et inspectez les problèmes signalés."
 ],
 [
  "Fix layout problems and repeat the test.",
  "Corrigez les problèmes de mise en page et répétez le test."
 ],
 [
  "Select a test design or page.",
  "Sélectionnez une conception ou une page de test."
 ],
 [
  "Run available mobile checks and identify results.",
  "Exécutez les contrôles mobiles disponibles et identifiez les résultats."
 ],
 [
  "Review findings and retest after approved corrections.",
  "Examinez les constats et retestez après les corrections approuvées."
 ],
 [
  "Configure footer sections, links and colors.",
  "Configurez les sections, les liens et les couleurs du pied de page."
 ],
 [
  "Review social and policy links.",
  "Examinez les liens vers les réseaux sociaux et les politiques."
 ],
 [
  "Save and test links on desktop and mobile.",
  "Enregistrez et testez les liens sur ordinateur et mobile."
 ],
 [
  "Review sections, links and colors.",
  "Examinez les sections, les liens et les couleurs."
 ],
 [
  "Check social and policy destinations.",
  "Vérifiez les destinations des liens sociaux et des politiques."
 ],
 [
  "Test footer at both breakpoints.",
  "Testez le pied de page aux deux points de rupture."
 ],
 [
  "Add or edit navigation items and their destinations.",
  "Ajoutez ou modifiez les éléments de navigation et leurs destinations."
 ],
 [
  "Arrange items and configure available dropdown behavior.",
  "Organisez les éléments et configurez le comportement des menus déroulants disponible."
 ],
 [
  "Save and test each link on the storefront.",
  "Enregistrez et testez chaque lien sur la boutique."
 ],
 [
  "Review navigation items and destinations.",
  "Examinez les éléments de navigation et leurs destinations."
 ],
 [
  "Review ordering and dropdown behavior.",
  "Examinez l’ordre et le comportement des menus déroulants."
 ],
 [
  "Verify links in preview.",
  "Vérifiez les liens dans l’aperçu."
 ],
 [
  "Upload banner media and configure text and layout.",
  "Importez les médias de bannière et configurez le texte et la mise en page."
 ],
 [
  "Set slide timing or video options where supported.",
  "Définissez la durée des diapositives ou les options vidéo lorsque prises en charge."
 ],
 [
  "Save and test media playback and mobile cropping.",
  "Enregistrez et testez la lecture des médias et le recadrage sur mobile."
 ],
 [
  "Review banner media, copy and layout.",
  "Examinez les médias de bannière, le texte et la mise en page."
 ],
 [
  "Review timing or video settings when supported.",
  "Examinez les paramètres de durée ou de vidéo lorsqu’ils sont pris en charge."
 ],
 [
  "Preview media and mobile cropping.",
  "Prévisualisez les médias et le recadrage sur mobile."
 ],
 [
  "Choose category showcase layout and content.",
  "Choisissez la mise en page et le contenu de la présentation des catégories."
 ],
 [
  "Set labels, images and links.",
  "Définissez les libellés, les images et les liens."
 ],
 [
  "Save and verify category tiles.",
  "Enregistrez et vérifiez les vignettes de catégorie."
 ],
 [
  "Review category showcase structure.",
  "Examinez la structure de présentation des catégories."
 ],
 [
  "Review labels, media and target links.",
  "Examinez les libellés, les médias et les liens cibles."
 ],
 [
  "Verify category tiles in preview.",
  "Vérifiez les vignettes de catégorie dans l’aperçu."
 ],
 [
  "Select featured products and card layout.",
  "Sélectionnez les produits mis en avant et la disposition des cartes."
 ],
 [
  "Review stock, prices and product images.",
  "Examinez le stock, les prix et les images des produits."
 ],
 [
  "Save and verify the featured section.",
  "Enregistrez et vérifiez la section des produits mis en avant."
 ],
 [
  "Review selection and card layout.",
  "Examinez la sélection et la disposition des cartes."
 ],
 [
  "Check stock, price and imagery consistency.",
  "Vérifiez la cohérence du stock, des prix et des images."
 ],
 [
  "Verify featured section preview.",
  "Vérifiez l’aperçu de la section des produits mis en avant."
 ],
 [
  "Configure product grid, sorting and filter placement.",
  "Configurez la grille de produits, le tri et l’emplacement des filtres."
 ],
 [
  "Review product cards and pagination or lazy loading settings.",
  "Examinez les cartes produit et les paramètres de pagination ou de chargement différé."
 ],
 [
  "Save and test catalog navigation.",
  "Enregistrez et testez la navigation dans le catalogue."
 ],
 [
  "Review grid, sorting and filter placement.",
  "Examinez la grille, le tri et l’emplacement des filtres."
 ],
 [
  "Review product cards and paging/lazy loading.",
  "Examinez les cartes produit et la pagination ou le chargement différé."
 ],
 [
  "Test catalog navigation in preview.",
  "Testez la navigation dans le catalogue en aperçu."
 ],
 [
  "Enter store story text and optional imagery.",
  "Saisissez le texte de présentation de la boutique et les images facultatives."
 ],
 [
  "Choose layout and review readability.",
  "Choisissez la mise en page et examinez la lisibilité."
 ],
 [
  "Save and preview the story section.",
  "Enregistrez et prévisualisez la section de présentation."
 ],
 [
  "Review copy and optional images.",
  "Examinez le texte et les images facultatives."
 ],
 [
  "Check layout and readability.",
  "Vérifiez la mise en page et la lisibilité."
 ],
 [
  "Preview and save approved draft.",
  "Prévisualisez et enregistrez le brouillon approuvé."
 ],
 [
  "Enter footer copy and valid social links.",
  "Saisissez le texte du pied de page et des liens sociaux valides."
 ],
 [
  "Review visibility and alignment.",
  "Examinez la visibilité et l’alignement."
 ],
 [
  "Save and test the public footer.",
  "Enregistrez et testez le pied de page public."
 ],
 [
  "Review footer copy and valid social links.",
  "Examinez le texte du pied de page et les liens sociaux valides."
 ],
 [
  "Check visibility and alignment.",
  "Vérifiez la visibilité et l’alignement."
 ],
 [
  "Test footer links in preview.",
  "Testez les liens du pied de page dans l’aperçu."
 ],
 [
  "Enable the languages your store supports and select a default.",
  "Activez les langues prises en charge par votre boutique et sélectionnez une langue par défaut."
 ],
 [
  "Enter translations for applicable store content.",
  "Saisissez les traductions du contenu de boutique concerné."
 ],
 [
  "Save and test switching languages on the storefront.",
  "Enregistrez et testez le changement de langue sur la boutique."
 ],
 [
  "Review supported languages and default language.",
  "Examinez les langues prises en charge et la langue par défaut."
 ],
 [
  "Review translations for enabled languages.",
  "Examinez les traductions des langues activées."
 ],
 [
  "Test language switching when enabled.",
  "Testez le changement de langue lorsqu’il est activé."
 ],
 [
  "Review store branding, published products and public URL.",
  "Examinez l’identité visuelle, les produits publiés et l’URL publique de la boutique."
 ],
 [
  "Complete required payment and shipping setup.",
  "Terminez la configuration obligatoire du paiement et de la livraison."
 ],
 [
  "Open the public store and test an order before sharing the link.",
  "Ouvrez la boutique publique et testez une commande avant de partager le lien."
 ],
 [
  "Review branding, published products and store URL.",
  "Examinez l’identité visuelle, les produits publiés et l’URL de la boutique."
 ],
 [
  "Review required payment and shipping setup.",
  "Examinez la configuration obligatoire du paiement et de la livraison."
 ],
 [
  "Review test order and public readiness; no forced publication.",
  "Examinez la commande de test et l’état de préparation à l’ouverture publique ; aucune publication obligatoire."
 ],
 [
  "Review custom-domain entitlement and applicable fee.",
  "Examinez le droit d’utilisation du domaine personnalisé et les frais applicables."
 ],
 [
  "Submit payment using the approved method if required.",
  "Effectuez le paiement par la méthode approuvée si nécessaire."
 ],
 [
  "Wait for Executive approval before configuring the domain.",
  "Attendez l’approbation de Executive avant de configurer le domaine."
 ],
 [
  "Review entitlement and fee.",
  "Examinez les droits et les frais."
 ],
 [
  "Review payment workflow; do not pay solely for certification.",
  "Examinez le processus de paiement ; ne payez pas uniquement pour obtenir le certificat."
 ],
 [
  "Review Executive approval status before configuration.",
  "Examinez le statut d’approbation de Executive avant configuration."
 ],
 [
  "Enter a domain you control and copy the exact DNS instructions shown.",
  "Saisissez un domaine que vous contrôlez et copiez exactement les instructions DNS affichées."
 ],
 [
  "Apply the records at your DNS provider and wait for verification.",
  "Appliquez les enregistrements chez votre fournisseur DNS et attendez la vérification."
 ],
 [
  "Confirm DNS, TLS and routing readiness before directing customers to it.",
  "Confirmez que le DNS, TLS et le routage sont prêts avant d’y diriger les clients."
 ],
 [
  "Review owned domain and exact DNS instructions.",
  "Examinez le domaine dont vous êtes propriétaire et les instructions DNS exactes."
 ],
 [
  "Review provider DNS record and verification status.",
  "Examinez l’enregistrement DNS du fournisseur et son statut de vérification."
 ],
 [
  "Review DNS, TLS and routing evidence before use.",
  "Examinez les preuves relatives au DNS, à TLS et au routage avant utilisation."
 ]
]);
export const frenchScreenText=en=>rows.get(en)||null;
