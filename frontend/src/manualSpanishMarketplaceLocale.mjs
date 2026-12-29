// Exact-source Spanish marketplace field translations.
const rows=new Map([
 [
  "In Admin → Commerce Channels → Marketplace & Product Feeds, expand Marketplace OAuth authorization. Choose the seller provider.",
  "En Admin → Commerce Channels → Marketplace & Product Feeds, despliega Marketplace OAuth authorization. Elige el proveedor de la cuenta del vendedor."
 ],
 [
  "If available, press Authorize and connect, sign in on the provider website and consent only to the required permissions. Stay in the same Admin tab until Buildzy completes the callback.",
  "Si está disponible, pulsa Authorize and connect, inicia sesión en el sitio del proveedor y concede únicamente los permisos necesarios. Permanece en la misma pestaña de Admin hasta que Buildzy complete la devolución de llamada."
 ],
 [
  "If authorization is disabled or unavailable, ask Executive to configure the approved platform app and enable the provider for your registered market. Do not create substitute credentials in unrelated fields.",
  "Si la autorización está deshabilitada o no disponible, solicita a Executive que configure la aplicación de plataforma aprobada y habilite el proveedor para tu mercado registrado. No crees credenciales alternativas en campos no relacionados."
 ],
 [
  "For Amazon select the applicable region where shown. If discovered shops appear, select the intended account and press Connect selected account.",
  "Para Amazon, selecciona la región aplicable donde se muestre. Si aparecen tiendas detectadas, selecciona la cuenta prevista y pulsa Connect selected account."
 ],
 [
  "Refresh to check authorization status and expiry. Disconnect removes local access; follow provider removal instructions and confirm only after personally removing authorization.",
  "Pulsa Refresh para comprobar el estado y el vencimiento de la autorización. Disconnect elimina el acceso local; sigue las instrucciones de eliminación del proveedor y confirma únicamente después de retirar tú mismo la autorización."
 ],
 [
  "Open Admin → Commerce Channels → Marketplace & Product Feeds. Select a channel available for your business country; request an unsupported channel using Add Channel.",
  "Abre Admin → Commerce Channels → Marketplace & Product Feeds. Selecciona un canal disponible para el país de tu negocio; solicita un canal no compatible mediante Add Channel."
 ],
 [
  "Publish physical products with accurate title, price, stock, image, public HTTPS product link and relevant identifiers. Review shipping and policy requirements.",
  "Publica productos físicos con título, precio, stock, imagen, enlace público HTTPS del producto e identificadores pertinentes y correctos. Revisa los requisitos de envío y las políticas."
 ],
 [
  "Press Download product feed. Review exported and skipped counts. Open the TSV in a spreadsheet, correct skipped products in Buildzy and download again.",
  "Pulsa Download product feed. Revisa las cantidades exportadas y omitidas. Abre el TSV en una hoja de cálculo, corrige los productos omitidos en Buildzy y vuelve a descargarlo."
 ],
 [
  "Sign in to Merchant Center, open product data sources, add a file-based source, upload the TSV and review product processing. Manual feed upload does not connect an API.",
  "Inicia sesión en Merchant Center, abre las fuentes de datos de productos, añade una fuente basada en archivos, sube el TSV y revisa el procesamiento de productos. La carga manual del feed no conecta una API."
 ],
 [
  "Expand Suppliers and automatic replenishment. Choose New supplier, enter name, email and phone, check Active supplier and press Save supplier.",
  "Despliega Suppliers and automatic replenishment. Elige New supplier, introduce el nombre, correo electrónico y teléfono, marca Active supplier y pulsa Save supplier."
 ],
 [
  "Select Product / variant and active Supplier. Enter Supplier SKU, Reorder threshold, Reorder quantity, Unit cost, Currency and Receive warehouse. Enable automatic draft orders only if desired; press Save rule.",
  "Selecciona Product / variant y un Supplier activo. Introduce Supplier SKU, Reorder threshold, Reorder quantity, Unit cost, Currency y Receive warehouse. Habilita los borradores de pedido automáticos solo si lo deseas; pulsa Save rule."
 ],
 [
  "Use Create order or automatic draft creation. Download PO, send it to the supplier yourself, then Mark ordered. Cancel only when appropriate.",
  "Utiliza Create order o la creación automática de borradores. Descarga la orden de compra, envíala tú mismo al proveedor y selecciona Mark ordered. Cancela únicamente cuando corresponda."
 ],
 [
  "When goods physically arrive, enter Receipt reference and Received quantity, then confirm Receive stock. Review remaining quantity and warehouse stock.",
  "Cuando llegue físicamente la mercancía, introduce Receipt reference y Received quantity, y confirma Receive stock. Revisa la cantidad restante y el stock del almacén."
 ],
 [
  "Ask supplier for its Buildzy Supplier API v1 compatible endpoint and bearer token. Executive must approve the HTTPS origin. There is no universal supplier API key website.",
  "Solicita al proveedor su endpoint compatible con Buildzy Supplier API v1 y su bearer token. Executive debe aprobar el origen HTTPS. No existe un sitio universal de claves API para proveedores."
 ],
 [
  "Select Supplier, paste Approved API base URL and Bearer token, then press Save API connection. Never paste secrets into guide notes or screenshots.",
  "Selecciona Supplier, pega Approved API base URL y Bearer token, y pulsa Save API connection. Nunca pegues secretos en las notas de la guía ni en capturas de pantalla."
 ],
 [
  "For an eligible draft PO choose Submit via API, confirm and monitor its status. Cancel queue only before sending. For API review, verify supplier-side result and enter reference before Confirm accepted or Confirm not ordered.",
  "Para un borrador de orden de compra elegible, elige Submit via API, confirma y supervisa su estado. Cancela la cola solo antes del envío. Durante la revisión de API, verifica el resultado del proveedor e introduce la referencia antes de Confirm accepted o Confirm not ordered."
 ],
 [
  "Refresh configuration; disconnect removes local API credentials. Receipt confirmation remains a separate physical stock action.",
  "Actualiza la configuración; la desconexión elimina las credenciales locales de API. La confirmación de recepción sigue siendo una operación separada sobre el stock físico."
 ],
 [
  "Open the specific channel from the left menu. Complete its own authorization and lookup guide before enabling any available automation.",
  "Abre el canal específico desde el menú izquierdo. Completa su propia guía de autorización y consulta antes de habilitar cualquier automatización disponible."
 ],
 [
  "Review available order, inventory, price, shipment and financial operation panels for the connected channel; verify mappings before enabling writes.",
  "Revisa los paneles disponibles de pedidos, inventario, precios, envíos y operaciones financieras del canal conectado; verifica las asignaciones antes de habilitar operaciones de escritura."
 ],
 [
  "If an operation reports unavailable, reconnect required or review, inspect provider permissions, environment and recorded error; never retry an uncertain write blindly.",
  "Si una operación indica unavailable, reconnect required o review, inspecciona los permisos del proveedor, el entorno y el error registrado; nunca repitas a ciegas una escritura de resultado incierto."
 ],
 [
  "Open Merchant Center, sign in with your business Google account, create/select the merchant account and complete business information.",
  "Abre Merchant Center, inicia sesión con tu cuenta empresarial de Google, crea o selecciona la cuenta de comerciante y completa la información del negocio."
 ],
 [
  "In Merchant Center business information, add and verify your public Buildzy storefront URL using an offered verification method; claim the website where required.",
  "En la información del negocio de Merchant Center, añade la URL pública de tu tienda Buildzy y verifícala mediante un método ofrecido; reclama la propiedad del sitio web cuando sea necesario."
 ],
 [
  "Open product data sources and create a dedicated primary API source using the supported API setup. Record the source ID, not the merchant account ID.",
  "Abre las fuentes de datos de productos y crea una fuente API principal dedicada mediante la configuración API compatible. Anota el ID de la fuente, no el ID de la cuenta de comerciante."
 ],
 [
  "Open Google Cloud Console, select or create a project. In APIs & Services → Library, find Merchant API and enable it.",
  "Abre Google Cloud Console, selecciona o crea un proyecto. En APIs & Services → Library, busca Merchant API y habilítala."
 ],
 [
  "Open IAM & Admin → Service Accounts, create an account for this integration. Grant its email the required Merchant Center access via Access and services; follow Google's registration requirements.",
  "Abre IAM & Admin → Service Accounts y crea una cuenta para esta integración. Concede a su correo electrónico el acceso requerido a Merchant Center mediante Access and services; sigue los requisitos de registro de Google."
 ],
 [
  "Open that service account → Keys → Add key → Create new key → JSON, if your organization permits keys. Download and protect the file. Never send it in chat.",
  "Abre esa cuenta de servicio → Keys → Add key → Create new key → JSON, si tu organización permite claves. Descarga y protege el archivo. Nunca lo envíes por chat."
 ],
 [
  "Follow Google Merchant API developer registration for the project and account. This is a separate required one-time step; if it requires an API call, use the official quickstart or request qualified assistance.",
  "Sigue el registro de desarrolladores de Google Merchant API para el proyecto y la cuenta. Es un paso obligatorio e independiente que se realiza una sola vez; si requiere una llamada API, utiliza la guía de inicio rápido oficial o solicita ayuda cualificada."
 ],
 [
  "In Admin → Commerce Channels → Google Merchant Center, enter the numeric Merchant account ID from Merchant Center.",
  "En Admin → Commerce Channels → Google Merchant Center, introduce el Merchant account ID numérico obtenido de Merchant Center."
 ],
 [
  "Enter the dedicated source ID created for API product inputs.",
  "Introduce el ID de la fuente dedicada creada para las entradas de productos mediante API."
 ],
 [
  "Enter the values matching your source and market; use a supported language/label.",
  "Introduce los valores que correspondan a tu fuente y mercado; utiliza un idioma y una etiqueta compatibles."
 ],
 [
  "Open the downloaded JSON file locally, copy its entire contents into Service account JSON and press Save connection. Credentials saved does not mean live verification.",
  "Abre localmente el archivo JSON descargado, copia todo su contenido en Service account JSON y pulsa Save connection. Guardar las credenciales no significa que se haya verificado la conexión real."
 ],
 [
  "Select up to 3 eligible products and press Sync selected products; confirm live submission. Review each response and Merchant Center processing/policies.",
  "Selecciona hasta 3 productos elegibles y pulsa Sync selected products; confirma el envío real. Revisa cada respuesta, el procesamiento y las políticas de Merchant Center."
 ],
 [
  "Disconnect if required; existing published products are not deleted. For permission errors review account access, registration, source ID and key validity.",
  "Desconecta mediante Disconnect si es necesario; los productos publicados anteriormente no se eliminan. Si hay errores de permisos, revisa el acceso a la cuenta, el registro, el ID de fuente y la validez de la clave."
 ],
 [
  "Open Meta Commerce Manager, select your business portfolio, create/select a product catalog and obtain its catalog ID from catalog settings.",
  "Abre Meta Commerce Manager, selecciona tu portafolio empresarial, crea o selecciona un catálogo de productos y obtén su catalog ID desde la configuración del catálogo."
 ],
 [
  "Prefer Buildzy Marketplace OAuth when available. For manual setup use an approved Meta app/business login and a token granted catalog_management access to that catalog. Follow official authorization requirements.",
  "Prioriza Buildzy Marketplace OAuth cuando esté disponible. Para la configuración manual utiliza una aplicación o inicio de sesión empresarial de Meta aprobado y un token con acceso catalog_management a ese catálogo. Sigue los requisitos oficiales de autorización."
 ],
 [
  "Open Commerce Channels → Facebook & Instagram → Marketplace connections. Enter Meta catalog ID and Catalog management access token, then Save channel credentials.",
  "Abre Commerce Channels → Facebook & Instagram → Marketplace connections. Introduce Meta catalog ID y Catalog management access token, y pulsa Save channel credentials."
 ],
 [
  "Select eligible product, enter actual brand, choose condition and confirm Submit product. Review catalog response and Meta policies.",
  "Selecciona un producto elegible, introduce la marca real, elige el estado del producto y confirma Submit product. Revisa la respuesta del catálogo y las políticas de Meta."
 ],
 [
  "Enable Meta order attribution and optional website checkout notice; Save checkout settings.",
  "Habilita la atribución de pedidos de Meta y, si lo deseas, el aviso de checkout en el sitio web; pulsa Save checkout settings."
 ],
 [
  "Choose Source, Campaign and Landing product or store home. Generate and use the displayed HTTPS link in your authorized Meta campaign; orders are placed on Buildzy.",
  "Elige Source, Campaign y Landing product o la página principal de la tienda. Genera y utiliza el enlace HTTPS mostrado en tu campaña autorizada de Meta; los pedidos se realizan en Buildzy."
 ],
 [
  "Sign in to the Amazon Solution Provider Portal. Register as an SP-API developer and create an approved private seller app if you are connecting your own account. Public apps require the applicable approval.",
  "Inicia sesión en Amazon Solution Provider Portal. Regístrate como desarrollador de SP-API y crea una aplicación privada de vendedor aprobada si conectas tu propia cuenta. Las aplicaciones públicas requieren la aprobación aplicable."
 ],
 [
  "In the registered app's credentials view, obtain Login with Amazon client ID and secret. Self-authorize the private app to obtain the seller refresh token, or use Buildzy's approved OAuth connection.",
  "En la vista de credenciales de la aplicación registrada, obtén Login with Amazon client ID y secret. Autoriza tú mismo la aplicación privada para obtener el seller refresh token, o utiliza la conexión OAuth aprobada de Buildzy."
 ],
 [
  "Obtain your seller ID and marketplace ID for the authorized selling region. Do not assume the registered Buildzy country equals the Amazon marketplace.",
  "Obtén tu seller ID y marketplace ID para la región de venta autorizada. No supongas que el país registrado en Buildzy coincide con el mercado de Amazon."
 ],
 [
  "Open Commerce Channels → Amazon → External listing lookup. Enter Amazon region, Amazon seller ID, Marketplace ID, LWA client ID, LWA client secret and LWA refresh token. Save encrypted credentials.",
  "Abre Commerce Channels → Amazon → External listing lookup. Introduce Amazon region, Amazon seller ID, Marketplace ID, LWA client ID, LWA client secret y LWA refresh token. Guarda las credenciales cifradas."
 ],
 [
  "Enter existing Seller SKU and press Read external listing. Review external SKU, location and available quantity. A read does not change stock.",
  "Introduce un Seller SKU existente y pulsa Read external listing. Revisa el SKU externo, la ubicación y la cantidad disponible. Una consulta de lectura no modifica el stock."
 ],
 [
  "Open TikTok Shop Partner Center, register/select an eligible app under App & Service and complete the applicable approval for your shop and market.",
  "Abre TikTok Shop Partner Center, registra o selecciona una aplicación elegible en App & Service y completa las aprobaciones aplicables a tu tienda y mercado."
 ],
 [
  "Obtain the app key and app secret from the approved app configuration. Authorize the seller via the approved flow and obtain its seller access token; use official Get Authorized Shops to retrieve shop cipher.",
  "Obtén app key y app secret de la configuración de la aplicación aprobada. Autoriza al vendedor mediante el flujo aprobado y obtén su seller access token; utiliza la operación oficial Get Authorized Shops para recuperar shop cipher."
 ],
 [
  "Open TikTok Shop → External listing lookup. Enter Application key, Application secret, Authorized shop cipher and Seller access token where requested. Save encrypted credentials.",
  "Abre TikTok Shop → External listing lookup. Introduce Application key, Application secret, Authorized shop cipher y Seller access token cuando se soliciten. Guarda las credenciales cifradas."
 ],
 [
  "Enter an existing External product ID and press Read external listing. If access is unavailable check authorization, permissions and shop cipher.",
  "Introduce un External product ID existente y pulsa Read external listing. Si el acceso no está disponible, comprueba la autorización, los permisos y shop cipher."
 ],
 [
  "Register or sign in to eBay Developers Program and open application keys. Create/select the keyset for Sandbox or Production as appropriate.",
  "Regístrate o inicia sesión en eBay Developers Program y abre application keys. Crea o selecciona el conjunto de claves para Sandbox o Production, según corresponda."
 ],
 [
  "Use the user token authorization flow with required seller scopes. An application token alone is not a seller token. For automatic renewal obtain client ID, client secret and seller OAuth refresh token using the approved authorization-code flow.",
  "Utiliza el flujo de autorización de token de usuario con los ámbitos de vendedor necesarios. Un token de aplicación por sí solo no es un token de vendedor. Para la renovación automática, obtén client ID, client secret y seller OAuth refresh token mediante el flujo authorization-code aprobado."
 ],
 [
  "Open eBay → Marketplace connections. Select Credential environment and Authorization mode. Enter eBay user access token or Application client ID, Application client secret and Seller OAuth refresh token.",
  "Abre eBay → Marketplace connections. Selecciona Credential environment y Authorization mode. Introduce eBay user access token o Application client ID, Application client secret y Seller OAuth refresh token."
 ],
 [
  "For applicable production EU/UK finance requests, follow eBay's official signing requirements and enter eBay public key JWE and RSA PKCS8 private signing key only in the matching fields.",
  "Para las solicitudes financieras de producción aplicables en la UE o el Reino Unido, sigue los requisitos oficiales de firma de eBay e introduce eBay public key JWE y RSA PKCS8 private signing key únicamente en los campos correspondientes."
 ],
 [
  "Save channel credentials. Select eligible product, actual brand and condition; for production allocate separate eBay stock, then confirm only intended Submit product operation.",
  "Guarda las credenciales del canal. Selecciona el producto elegible, la marca real y el estado; para producción asigna stock independiente a eBay y confirma únicamente la operación Submit product prevista."
 ],
 [
  "Open the official Daraz Open Platform and register/select an approved developer application for your seller account. Follow the platform's account-specific authorization instructions.",
  "Abre Daraz Open Platform oficial y registra o selecciona una aplicación de desarrollador aprobada para tu cuenta de vendedor. Sigue las instrucciones de autorización específicas de tu cuenta en la plataforma."
 ],
 [
  "Obtain the application key and secret from the approved app; obtain the seller access token through the provider's authorization flow. If Buildzy OAuth is enabled, prefer the guided consent flow.",
  "Obtén application key y secret de la aplicación aprobada; obtén el seller access token mediante el flujo de autorización del proveedor. Si Buildzy OAuth está habilitado, prioriza el flujo guiado de consentimiento."
 ],
 [
  "Open Daraz → External listing lookup. Enter the fields shown for your account, including application key, secret and seller access token where requested. Save encrypted credentials.",
  "Abre Daraz → External listing lookup. Introduce los campos mostrados para tu cuenta, incluidos application key, secret y seller access token cuando se soliciten. Guarda las credenciales cifradas."
 ],
 [
  "Enter an existing External product ID and select Read external listing. Review SKU and stock result. If access fails, review authorized seller and credential validity.",
  "Introduce un External product ID existente y selecciona Read external listing. Revisa el SKU y el resultado de stock. Si falla el acceso, verifica el vendedor autorizado y la validez de las credenciales."
 ],
 [
  "In Channel inventory reconciliation, enter External listing ID / seller SKU and select Inspect external stock.",
  "En Channel inventory reconciliation, introduce External listing ID / seller SKU y selecciona Inspect external stock."
 ],
 [
  "Select the exact External SKU & warehouse, Buildzy product and variant where applicable. Review stock before saving mapping.",
  "Selecciona exactamente External SKU & warehouse, el producto Buildzy y su variante cuando corresponda. Revisa el stock antes de guardar la asignación."
 ],
 [
  "Review the channel's available listing creation, price update, stock, shipment and order controls. Configure only supported actions and confirm writes after validating product mappings and external account.",
  "Revisa los controles disponibles del canal para crear anuncios, actualizar precios, gestionar stock, envíos y pedidos. Configura únicamente acciones compatibles y confirma las escrituras después de validar las asignaciones de productos y la cuenta externa."
 ],
 [
  "Confirm the intended Facebook business presence is associated with the authorized Meta business portfolio and catalog. Review its eligibility and catalog visibility in the provider dashboard.",
  "Confirma que la presencia empresarial prevista de Facebook está asociada al portafolio empresarial de Meta y al catálogo autorizados. Revisa su elegibilidad y la visibilidad del catálogo en el panel del proveedor."
 ],
 [
  "Select facebook as the campaign source where available, enter a campaign name and choose the intended landing product or store home. Test the generated link and review Buildzy order attribution when applicable.",
  "Selecciona facebook como fuente de campaña cuando esté disponible, introduce un nombre de campaña y elige el producto de destino previsto o la página principal de la tienda. Prueba el enlace generado y revisa la atribución de pedidos de Buildzy cuando corresponda."
 ],
 [
  "Record only the verified Facebook outcome. A shared Meta token or another channel's successful test does not prove this channel is operational.",
  "Registra únicamente el resultado verificado de Facebook. Un token compartido de Meta o una prueba exitosa de otro canal no demuestra que este canal esté operativo."
 ],
 [
  "Confirm the intended Instagram business presence is associated with the authorized Meta business portfolio and catalog. Review its eligibility and catalog visibility in the provider dashboard.",
  "Confirma que la presencia empresarial prevista de Instagram está asociada al portafolio empresarial de Meta y al catálogo autorizados. Revisa su elegibilidad y la visibilidad del catálogo en el panel del proveedor."
 ],
 [
  "Select instagram as the campaign source where available, enter a campaign name and choose the intended landing product or store home. Test the generated link and review Buildzy order attribution when applicable.",
  "Selecciona instagram como fuente de campaña cuando esté disponible, introduce un nombre de campaña y elige el producto de destino previsto o la página principal de la tienda. Prueba el enlace generado y revisa la atribución de pedidos de Buildzy cuando corresponda."
 ],
 [
  "Record only the verified Instagram outcome. A shared Meta token or another channel's successful test does not prove this channel is operational.",
  "Registra únicamente el resultado verificado de Instagram. Un token compartido de Meta o una prueba exitosa de otro canal no demuestra que este canal esté operativo."
 ]
]);
export const spanishMarketplaceFieldText=en=>rows.get(en)||null;
