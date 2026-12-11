// Exact-source Simplified Chinese marketplace field translations.
const rows=new Map([
 [
  "In Admin → Commerce Channels → Marketplace & Product Feeds, expand Marketplace OAuth authorization. Choose the seller provider.",
  "在 Admin → Commerce Channels → Marketplace & Product Feeds 中展开 Marketplace OAuth authorization，选择卖家账户服务商。"
 ],
 [
  "If available, press Authorize and connect, sign in on the provider website and consent only to the required permissions. Stay in the same Admin tab until Buildzy completes the callback.",
  "若可用，点击 Authorize and connect，在服务商网站登录并仅同意必要的权限。在 Buildzy 完成回调之前，保持同一个 Admin 标签页打开。"
 ],
 [
  "If authorization is disabled or unavailable, ask Executive to configure the approved platform app and enable the provider for your registered market. Do not create substitute credentials in unrelated fields.",
  "若授权已禁用或不可用，请 Executive 配置获批准的平台应用并为您的注册市场启用服务商。不要在无关字段中创建替代凭据。"
 ],
 [
  "For Amazon select the applicable region where shown. If discovered shops appear, select the intended account and press Connect selected account.",
  "对于 Amazon，请在显示区域选择器时选择适用区域。如果显示已发现的店铺，请选择目标账户并点击 Connect selected account。"
 ],
 [
  "Refresh to check authorization status and expiry. Disconnect removes local access; follow provider removal instructions and confirm only after personally removing authorization.",
  "点击 Refresh 检查授权状态及到期时间。Disconnect 会移除本地访问权限；按照服务商的移除指引操作，并仅在您亲自撤销授权后确认。"
 ],
 [
  "Open Admin → Commerce Channels → Marketplace & Product Feeds. Select a channel available for your business country; request an unsupported channel using Add Channel.",
  "打开 Admin → Commerce Channels → Marketplace & Product Feeds。选择您的业务所在国家可用的渠道；通过 Add Channel 请求尚不支持的渠道。"
 ],
 [
  "Publish physical products with accurate title, price, stock, image, public HTTPS product link and relevant identifiers. Review shipping and policy requirements.",
  "发布具有准确标题、价格、库存、图片、公开 HTTPS 商品链接及相关标识符的实体商品。检查配送及政策要求。"
 ],
 [
  "Press Download product feed. Review exported and skipped counts. Open the TSV in a spreadsheet, correct skipped products in Buildzy and download again.",
  "点击 Download product feed。检查已导出和已跳过的商品数量。在电子表格中打开 TSV 文件，在 Buildzy 中修正被跳过的商品后重新下载。"
 ],
 [
  "Sign in to Merchant Center, open product data sources, add a file-based source, upload the TSV and review product processing. Manual feed upload does not connect an API.",
  "登录 Merchant Center，打开商品数据源，添加基于文件的数据源，上传 TSV 并检查商品处理结果。手动上传商品 Feed 不代表 API 已连接。"
 ],
 [
  "Expand Suppliers and automatic replenishment. Choose New supplier, enter name, email and phone, check Active supplier and press Save supplier.",
  "展开 Suppliers and automatic replenishment。选择 New supplier，输入名称、电子邮件和电话，勾选 Active supplier 并点击 Save supplier。"
 ],
 [
  "Select Product / variant and active Supplier. Enter Supplier SKU, Reorder threshold, Reorder quantity, Unit cost, Currency and Receive warehouse. Enable automatic draft orders only if desired; press Save rule.",
  "选择 Product / variant 和有效的 Supplier。输入 Supplier SKU、Reorder threshold、Reorder quantity、Unit cost、Currency 及 Receive warehouse。仅在需要时启用自动创建采购订单草稿；点击 Save rule。"
 ],
 [
  "Use Create order or automatic draft creation. Download PO, send it to the supplier yourself, then Mark ordered. Cancel only when appropriate.",
  "使用 Create order 或自动草稿创建功能。下载采购订单，自行发送给供应商，然后选择 Mark ordered。仅在适当情况下取消订单。"
 ],
 [
  "When goods physically arrive, enter Receipt reference and Received quantity, then confirm Receive stock. Review remaining quantity and warehouse stock.",
  "货物实际到达后，输入 Receipt reference 和 Received quantity，然后确认 Receive stock。检查剩余数量及仓库库存。"
 ],
 [
  "Ask supplier for its Buildzy Supplier API v1 compatible endpoint and bearer token. Executive must approve the HTTPS origin. There is no universal supplier API key website.",
  "向供应商索取兼容 Buildzy Supplier API v1 的端点及 bearer token。Executive 必须批准 HTTPS 源地址。不存在适用于所有供应商的通用 API 密钥网站。"
 ],
 [
  "Select Supplier, paste Approved API base URL and Bearer token, then press Save API connection. Never paste secrets into guide notes or screenshots.",
  "选择 Supplier，粘贴 Approved API base URL 和 Bearer token，然后点击 Save API connection。切勿将秘密凭据粘贴到指南备注或截图中。"
 ],
 [
  "For an eligible draft PO choose Submit via API, confirm and monitor its status. Cancel queue only before sending. For API review, verify supplier-side result and enter reference before Confirm accepted or Confirm not ordered.",
  "对符合条件的采购订单草稿选择 Submit via API，确认并监控其状态。仅在发送前取消队列中的请求。进行 API 审核时，请核实供应商端结果并输入参考编号，再选择 Confirm accepted 或 Confirm not ordered。"
 ],
 [
  "Refresh configuration; disconnect removes local API credentials. Receipt confirmation remains a separate physical stock action.",
  "刷新配置；断开连接会移除本地 API 凭据。确认收货仍是独立的实体库存操作。"
 ],
 [
  "Open the specific channel from the left menu. Complete its own authorization and lookup guide before enabling any available automation.",
  "从左侧菜单打开指定渠道。启用任何可用自动化功能之前，先完成该渠道自身的授权及查询指南。"
 ],
 [
  "Review available order, inventory, price, shipment and financial operation panels for the connected channel; verify mappings before enabling writes.",
  "检查已连接渠道可用的订单、库存、价格、发货及财务操作面板；启用写入操作前核实映射关系。"
 ],
 [
  "If an operation reports unavailable, reconnect required or review, inspect provider permissions, environment and recorded error; never retry an uncertain write blindly.",
  "若操作显示 unavailable、reconnect required 或 review，请检查服务商权限、环境和已记录的错误；切勿盲目重试结果不确定的写入操作。"
 ],
 [
  "Open Merchant Center, sign in with your business Google account, create/select the merchant account and complete business information.",
  "打开 Merchant Center，使用企业 Google 账户登录，创建或选择商户账户并填写业务信息。"
 ],
 [
  "In Merchant Center business information, add and verify your public Buildzy storefront URL using an offered verification method; claim the website where required.",
  "在 Merchant Center 的业务信息中添加公开的 Buildzy 店铺 URL，并使用提供的方法进行验证；在需要时声明网站所有权。"
 ],
 [
  "Open product data sources and create a dedicated primary API source using the supported API setup. Record the source ID, not the merchant account ID.",
  "打开商品数据源，使用受支持的 API 设置创建专用的主要 API 数据源。记录数据源 ID，而不是商户账户 ID。"
 ],
 [
  "Open Google Cloud Console, select or create a project. In APIs & Services → Library, find Merchant API and enable it.",
  "打开 Google Cloud Console，选择或创建项目。在 APIs & Services → Library 中找到 Merchant API 并启用。"
 ],
 [
  "Open IAM & Admin → Service Accounts, create an account for this integration. Grant its email the required Merchant Center access via Access and services; follow Google's registration requirements.",
  "打开 IAM & Admin → Service Accounts，为此集成创建服务账户。通过 Access and services 为该账户的电子邮件授予必要的 Merchant Center 访问权限；遵循 Google 的注册要求。"
 ],
 [
  "Open that service account → Keys → Add key → Create new key → JSON, if your organization permits keys. Download and protect the file. Never send it in chat.",
  "若您的组织允许创建密钥，打开该服务账户 → Keys → Add key → Create new key → JSON。下载并妥善保护文件。切勿在聊天中发送该文件。"
 ],
 [
  "Follow Google Merchant API developer registration for the project and account. This is a separate required one-time step; if it requires an API call, use the official quickstart or request qualified assistance.",
  "按照 Google Merchant API 开发者注册要求，为项目和账户完成注册。这是独立且必须执行一次的步骤；若需要 API 调用，请使用官方快速入门指南或寻求专业协助。"
 ],
 [
  "In Admin → Commerce Channels → Google Merchant Center, enter the numeric Merchant account ID from Merchant Center.",
  "在 Admin → Commerce Channels → Google Merchant Center 中输入从 Merchant Center 获取的数字 Merchant account ID。"
 ],
 [
  "Enter the dedicated source ID created for API product inputs.",
  "输入为 API 商品输入创建的专用数据源 ID。"
 ],
 [
  "Enter the values matching your source and market; use a supported language/label.",
  "输入与您的数据源及市场相匹配的值；使用受支持的语言及标签。"
 ],
 [
  "Open the downloaded JSON file locally, copy its entire contents into Service account JSON and press Save connection. Credentials saved does not mean live verification.",
  "在本地打开下载的 JSON 文件，将完整内容复制到 Service account JSON 中，然后点击 Save connection。保存凭据不代表实际连接已验证。"
 ],
 [
  "Select up to 3 eligible products and press Sync selected products; confirm live submission. Review each response and Merchant Center processing/policies.",
  "最多选择 3 个符合条件的商品并点击 Sync selected products；确认实际提交操作。检查每个响应、Merchant Center 的处理结果及政策。"
 ],
 [
  "Disconnect if required; existing published products are not deleted. For permission errors review account access, registration, source ID and key validity.",
  "如有需要，点击 Disconnect；已发布的商品不会被删除。若出现权限错误，请检查账户访问权限、注册状态、数据源 ID 及密钥有效性。"
 ],
 [
  "Open Meta Commerce Manager, select your business portfolio, create/select a product catalog and obtain its catalog ID from catalog settings.",
  "打开 Meta Commerce Manager，选择企业资产组合，创建或选择商品目录，并从目录设置获取 catalog ID。"
 ],
 [
  "Prefer Buildzy Marketplace OAuth when available. For manual setup use an approved Meta app/business login and a token granted catalog_management access to that catalog. Follow official authorization requirements.",
  "优先使用可用的 Buildzy Marketplace OAuth。手动配置时，请使用获批准的 Meta 应用或企业登录方式，以及对该目录具有 catalog_management 权限的令牌。遵循官方授权要求。"
 ],
 [
  "Open Commerce Channels → Facebook & Instagram → Marketplace connections. Enter Meta catalog ID and Catalog management access token, then Save channel credentials.",
  "打开 Commerce Channels → Facebook & Instagram → Marketplace connections。输入 Meta catalog ID 和 Catalog management access token，然后点击 Save channel credentials。"
 ],
 [
  "Select eligible product, enter actual brand, choose condition and confirm Submit product. Review catalog response and Meta policies.",
  "选择符合条件的商品，输入真实品牌，选择商品状况并确认 Submit product。检查目录响应及 Meta 政策。"
 ],
 [
  "Enable Meta order attribution and optional website checkout notice; Save checkout settings.",
  "启用 Meta 订单归因，并按需启用网站结账通知；点击 Save checkout settings。"
 ],
 [
  "Choose Source, Campaign and Landing product or store home. Generate and use the displayed HTTPS link in your authorized Meta campaign; orders are placed on Buildzy.",
  "选择 Source、Campaign 及 Landing product 或店铺首页。在获授权的 Meta 营销活动中生成并使用显示的 HTTPS 链接；订单在 Buildzy 上完成。"
 ],
 [
  "Sign in to the Amazon Solution Provider Portal. Register as an SP-API developer and create an approved private seller app if you are connecting your own account. Public apps require the applicable approval.",
  "登录 Amazon Solution Provider Portal。注册为 SP-API 开发者；若连接自己的卖家账户，请创建获批准的私有卖家应用。公开应用需要取得适用的审批。"
 ],
 [
  "In the registered app's credentials view, obtain Login with Amazon client ID and secret. Self-authorize the private app to obtain the seller refresh token, or use Buildzy's approved OAuth connection.",
  "在已注册应用的凭据页面中获取 Login with Amazon client ID 及 secret。自行授权私有应用以获取 seller refresh token，或使用 Buildzy 获批准的 OAuth 连接。"
 ],
 [
  "Obtain your seller ID and marketplace ID for the authorized selling region. Do not assume the registered Buildzy country equals the Amazon marketplace.",
  "获取获授权销售区域的 seller ID 和 marketplace ID。不要假定 Buildzy 注册国家与 Amazon 市场一致。"
 ],
 [
  "Open Commerce Channels → Amazon → External listing lookup. Enter Amazon region, Amazon seller ID, Marketplace ID, LWA client ID, LWA client secret and LWA refresh token. Save encrypted credentials.",
  "打开 Commerce Channels → Amazon → External listing lookup。输入 Amazon region、Amazon seller ID、Marketplace ID、LWA client ID、LWA client secret 及 LWA refresh token。保存加密凭据。"
 ],
 [
  "Enter existing Seller SKU and press Read external listing. Review external SKU, location and available quantity. A read does not change stock.",
  "输入现有 Seller SKU 并点击 Read external listing。检查外部 SKU、位置及可用数量。读取操作不会更改库存。"
 ],
 [
  "Open TikTok Shop Partner Center, register/select an eligible app under App & Service and complete the applicable approval for your shop and market.",
  "打开 TikTok Shop Partner Center，在 App & Service 下注册或选择符合条件的应用，并完成适用于您的店铺和市场的审批。"
 ],
 [
  "Obtain the app key and app secret from the approved app configuration. Authorize the seller via the approved flow and obtain its seller access token; use official Get Authorized Shops to retrieve shop cipher.",
  "从获批准的应用配置中获取 app key 及 app secret。通过获批准的流程授权卖家并获取 seller access token；使用官方 Get Authorized Shops 获取 shop cipher。"
 ],
 [
  "Open TikTok Shop → External listing lookup. Enter Application key, Application secret, Authorized shop cipher and Seller access token where requested. Save encrypted credentials.",
  "打开 TikTok Shop → External listing lookup。根据要求输入 Application key、Application secret、Authorized shop cipher 及 Seller access token。保存加密凭据。"
 ],
 [
  "Enter an existing External product ID and press Read external listing. If access is unavailable check authorization, permissions and shop cipher.",
  "输入现有 External product ID 并点击 Read external listing。若无法访问，请检查授权、权限及 shop cipher。"
 ],
 [
  "Register or sign in to eBay Developers Program and open application keys. Create/select the keyset for Sandbox or Production as appropriate.",
  "注册或登录 eBay Developers Program，并打开 application keys。根据实际需要创建或选择 Sandbox 或 Production 密钥组。"
 ],
 [
  "Use the user token authorization flow with required seller scopes. An application token alone is not a seller token. For automatic renewal obtain client ID, client secret and seller OAuth refresh token using the approved authorization-code flow.",
  "使用包含必要卖家权限范围的用户令牌授权流程。单独的应用令牌不是卖家令牌。若需自动续期，请通过获批准的 authorization-code 流程获取 client ID、client secret 及 seller OAuth refresh token。"
 ],
 [
  "Open eBay → Marketplace connections. Select Credential environment and Authorization mode. Enter eBay user access token or Application client ID, Application client secret and Seller OAuth refresh token.",
  "打开 eBay → Marketplace connections。选择 Credential environment 和 Authorization mode。输入 eBay user access token，或输入 Application client ID、Application client secret 及 Seller OAuth refresh token。"
 ],
 [
  "For applicable production EU/UK finance requests, follow eBay's official signing requirements and enter eBay public key JWE and RSA PKCS8 private signing key only in the matching fields.",
  "对适用的欧盟或英国生产环境财务请求，遵循 eBay 官方签名要求，仅在对应字段中输入 eBay public key JWE 和 RSA PKCS8 private signing key。"
 ],
 [
  "Save channel credentials. Select eligible product, actual brand and condition; for production allocate separate eBay stock, then confirm only intended Submit product operation.",
  "保存渠道凭据。选择符合条件的商品、真实品牌及商品状况；在生产环境中为 eBay 分配独立库存，然后仅确认预期的 Submit product 操作。"
 ],
 [
  "Open the official Daraz Open Platform and register/select an approved developer application for your seller account. Follow the platform's account-specific authorization instructions.",
  "打开官方 Daraz Open Platform，为您的卖家账户注册或选择获批准的开发者应用。遵循平台针对该账户的授权指引。"
 ],
 [
  "Obtain the application key and secret from the approved app; obtain the seller access token through the provider's authorization flow. If Buildzy OAuth is enabled, prefer the guided consent flow.",
  "从获批准的应用获取 application key 及 secret；通过服务商授权流程获取 seller access token。若已启用 Buildzy OAuth，请优先使用引导式同意流程。"
 ],
 [
  "Open Daraz → External listing lookup. Enter the fields shown for your account, including application key, secret and seller access token where requested. Save encrypted credentials.",
  "打开 Daraz → External listing lookup。填写账户显示的字段，包括按要求提供的 application key、secret 及 seller access token。保存加密凭据。"
 ],
 [
  "Enter an existing External product ID and select Read external listing. Review SKU and stock result. If access fails, review authorized seller and credential validity.",
  "输入现有 External product ID 并选择 Read external listing。检查 SKU 及库存结果。若访问失败，请检查已授权卖家及凭据有效性。"
 ],
 [
  "In Channel inventory reconciliation, enter External listing ID / seller SKU and select Inspect external stock.",
  "在 Channel inventory reconciliation 中输入 External listing ID / seller SKU，并选择 Inspect external stock。"
 ],
 [
  "Select the exact External SKU & warehouse, Buildzy product and variant where applicable. Review stock before saving mapping.",
  "选择准确的 External SKU & warehouse、Buildzy 商品及适用规格。保存映射前检查库存。"
 ],
 [
  "Review the channel's available listing creation, price update, stock, shipment and order controls. Configure only supported actions and confirm writes after validating product mappings and external account.",
  "检查渠道可用的商品刊登创建、价格更新、库存、发货及订单控件。仅配置受支持的操作，并在验证商品映射及外部账户后确认写入操作。"
 ],
 [
  "Confirm the intended Facebook business presence is associated with the authorized Meta business portfolio and catalog. Review its eligibility and catalog visibility in the provider dashboard.",
  "确认目标 Facebook 企业主页或业务身份已关联至获授权的 Meta 企业资产组合及目录。在服务商控制台检查其资格及目录可见性。"
 ],
 [
  "Select facebook as the campaign source where available, enter a campaign name and choose the intended landing product or store home. Test the generated link and review Buildzy order attribution when applicable.",
  "在可用时选择 facebook 作为营销活动来源，输入活动名称并选择目标商品着陆页或店铺首页。测试生成的链接，并在适用时检查 Buildzy 订单归因。"
 ],
 [
  "Record only the verified Facebook outcome. A shared Meta token or another channel's successful test does not prove this channel is operational.",
  "仅记录已经验证的 Facebook 结果。共享 Meta 令牌或其他渠道的成功测试不能证明该渠道正常运行。"
 ],
 [
  "Confirm the intended Instagram business presence is associated with the authorized Meta business portfolio and catalog. Review its eligibility and catalog visibility in the provider dashboard.",
  "确认目标 Instagram 企业账户或业务身份已关联至获授权的 Meta 企业资产组合及目录。在服务商控制台检查其资格及目录可见性。"
 ],
 [
  "Select instagram as the campaign source where available, enter a campaign name and choose the intended landing product or store home. Test the generated link and review Buildzy order attribution when applicable.",
  "在可用时选择 instagram 作为营销活动来源，输入活动名称并选择目标商品着陆页或店铺首页。测试生成的链接，并在适用时检查 Buildzy 订单归因。"
 ],
 [
  "Record only the verified Instagram outcome. A shared Meta token or another channel's successful test does not prove this channel is operational.",
  "仅记录已经验证的 Instagram 结果。共享 Meta 令牌或其他渠道的成功测试不能证明该渠道正常运行。"
 ]
]);
export const chineseMarketplaceFieldText=en=>rows.get(en)||null;
