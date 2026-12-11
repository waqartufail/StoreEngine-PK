// Authored Simplified Chinese translations keyed by exact English source.
const rows=new Map([
 [
  "Choose your business type and preview a matching template.",
  "选择业务类型并预览匹配的模板。"
 ],
 [
  "Apply the template, add products, then configure checkout, shipping and payments.",
  "应用模板，添加商品，再配置结账、配送和付款。"
 ],
 [
  "Preview the storefront on desktop and mobile before publishing.",
  "发布前在桌面端和移动端预览店铺。"
 ],
 [
  "Preview a template suitable for the business.",
  "预览适合该业务的模板。"
 ],
 [
  "Review template application and dependent product, checkout, shipping and payment setup in a draft.",
  "在草稿中检查模板应用以及相关商品、结账、配送和付款设置。"
 ],
 [
  "Review desktop and mobile preview before any authorized publication.",
  "在任何获授权的发布之前检查桌面端和移动端预览。"
 ],
 [
  "Choose manual or draft order and select a customer.",
  "选择手动订单或草稿订单，并选择客户。"
 ],
 [
  "Add products and quantities, review shipping, tax and payment totals.",
  "添加商品及数量，检查运费、税费和付款总额。"
 ],
 [
  "Save the draft or confirm the order; verify inventory and payment status.",
  "保存草稿或确认订单；核实库存及付款状态。"
 ],
 [
  "Prepare an authorized draft with the intended customer.",
  "为目标客户准备获授权的订单草稿。"
 ],
 [
  "Check line quantities, totals, shipping and tax.",
  "检查各明细数量、总额、运费及税费。"
 ],
 [
  "Review stock and payment effects; confirm only a genuine or sandbox order.",
  "检查库存和付款的影响；仅确认真实订单或沙盒测试订单。"
 ],
 [
  "Review risk settings and select rules appropriate for your store.",
  "检查风险设置，选择适合店铺的规则。"
 ],
 [
  "Open flagged orders and inspect the evidence before approving or rejecting.",
  "打开标记订单，在批准或拒绝之前检查证据。"
 ],
 [
  "Record the review decision; do not treat a risk score as proof of fraud.",
  "记录审核决定；不要将风险评分当作欺诈证据。"
 ],
 [
  "Identify appropriate risk rules and limitations.",
  "确定适当的风险规则及其局限性。"
 ],
 [
  "Review a flagged or simulated order and evidence.",
  "检查标记订单或模拟订单及相关证据。"
 ],
 [
  "Record a justified test or authorized decision; no forced rejection.",
  "记录有依据的测试决定或获授权决定；不强制拒绝订单。"
 ],
 [
  "Configure support availability and publish accurate FAQs.",
  "配置客服可用时间并发布准确的常见问题解答。"
 ],
 [
  "Open the ticket queue and review the customer request.",
  "打开工单队列并查看客户请求。"
 ],
 [
  "Reply using the secure ticket workflow and close only resolved tickets.",
  "使用安全的工单流程回复，仅关闭已解决的工单。"
 ],
 [
  "Review accurate FAQs and availability before publication.",
  "发布前检查常见问题解答的准确性及客服可用时间。"
 ],
 [
  "Identify a test or authorized ticket and its status.",
  "确定测试工单或获授权工单及其状态。"
 ],
 [
  "Review secure reply and resolution; close only resolved tickets.",
  "检查安全回复和解决情况；仅关闭已解决的工单。"
 ],
 [
  "Configure the selling location and staff permissions.",
  "配置销售地点和员工权限。"
 ],
 [
  "Select products, quantities and customer if applicable.",
  "选择商品、数量及适用的客户。"
 ],
 [
  "Review totals, collect payment and confirm sale; check stock and receipt.",
  "检查总额，收款并确认销售；核对库存和收据。"
 ],
 [
  "Review selling location and staff access.",
  "检查销售地点及员工访问权限。"
 ],
 [
  "Prepare a test cart with correct items and quantities.",
  "准备包含正确商品及数量的测试购物车。"
 ],
 [
  "Review tender, receipt and inventory; no real payment required.",
  "检查付款方式、收据和库存；无需真实付款。"
 ],
 [
  "Configure wholesale eligibility and pricing rules.",
  "配置批发资格及定价规则。"
 ],
 [
  "Review customer approval and applicable minimum order quantities.",
  "检查客户审批和适用的最低订购数量。"
 ],
 [
  "Test a wholesale order with an approved customer account.",
  "使用已获批准的客户账户测试批发订单。"
 ],
 [
  "Review eligibility and wholesale pricing.",
  "检查批发资格和定价。"
 ],
 [
  "Review approval, minimum quantities and permissions.",
  "检查审批、最低数量及权限。"
 ],
 [
  "Test an eligible wholesale scenario if enabled.",
  "若功能已启用，测试符合条件的批发场景。"
 ],
 [
  "Search or filter customers and open a record.",
  "搜索或筛选客户并打开记录。"
 ],
 [
  "Review order history and update permitted customer details.",
  "查看订单历史并更新允许修改的客户资料。"
 ],
 [
  "Protect customer information and verify changes.",
  "保护客户信息并核实更改。"
 ],
 [
  "Locate an authorized customer or test record.",
  "找到获授权的客户记录或测试记录。"
 ],
 [
  "Review history and permitted edits without unnecessary disclosure.",
  "检查历史及允许的修改，避免不必要的信息披露。"
 ],
 [
  "Explain customer privacy and review any approved changes.",
  "说明客户隐私要求并检查任何获批准的更改。"
 ],
 [
  "Review abandoned checkout records and eligible recovery contacts.",
  "检查未完成结账的记录及符合挽回条件的联系人。"
 ],
 [
  "Configure recovery rules and consent before sending reminders.",
  "发送提醒前配置挽回规则并确认客户同意。"
 ],
 [
  "Review recovered orders and campaign results.",
  "检查挽回的订单和营销活动结果。"
 ],
 [
  "Identify eligible recovery records.",
  "识别符合挽回条件的记录。"
 ],
 [
  "Review consent and recovery rules before sending.",
  "发送前检查客户同意及挽回规则。"
 ],
 [
  "Review recovered orders and campaign outcomes.",
  "检查挽回的订单及营销活动成效。"
 ],
 [
  "Choose a supported trigger and audience.",
  "选择受支持的触发条件和目标受众。"
 ],
 [
  "Configure message, timing and delivery provider; respect consent.",
  "配置消息、发送时间和服务商；尊重客户同意。"
 ],
 [
  "Test the workflow before enabling it and review delivery results.",
  "启用前测试工作流程并检查发送结果。"
 ],
 [
  "Review supported trigger and audience.",
  "检查受支持的触发条件及受众。"
 ],
 [
  "Review message, timing, consent and provider.",
  "检查消息、时间、客户同意及服务商。"
 ],
 [
  "Test without contacting real customers unless authorized.",
  "除非获得授权，否则测试时不要联系真实客户。"
 ],
 [
  "Configure points, referral or affiliate reward rules.",
  "配置积分、推荐或联盟营销奖励规则。"
 ],
 [
  "Set eligibility and redemption limits, then save.",
  "设置资格及兑换限制，然后保存。"
 ],
 [
  "Test an eligible checkout and verify reward and commission records.",
  "测试符合条件的结账并核实奖励和佣金记录。"
 ],
 [
  "Review points, referral or affiliate rules.",
  "检查积分、推荐或联盟营销规则。"
 ],
 [
  "Check eligibility and limits.",
  "检查资格和限制。"
 ],
 [
  "Test rewards and commission in an eligible scenario.",
  "在符合条件的场景中测试奖励和佣金。"
 ],
 [
  "Configure gift card value and availability.",
  "配置礼品卡面值及可用性。"
 ],
 [
  "Create or issue a card using the screen controls.",
  "使用页面控件创建或发放礼品卡。"
 ],
 [
  "Test redemption and confirm remaining balance; protect gift codes.",
  "测试兑换并确认剩余余额；保护礼品卡代码。"
 ],
 [
  "Review permitted gift card values and availability.",
  "检查允许的礼品卡面值及可用性。"
 ],
 [
  "Review issuance with test data; no forced live issuance.",
  "使用测试数据检查发放流程；不强制实际发放。"
 ],
 [
  "Test redemption and remaining balance securely.",
  "安全地测试兑换及剩余余额。"
 ],
 [
  "Select products and choose the discount type and value.",
  "选择商品及折扣类型和数值。"
 ],
 [
  "Review sale prices and promotion eligibility.",
  "检查销售价格和促销资格。"
 ],
 [
  "Save and check the displayed price and checkout total.",
  "保存并检查显示价格及结账总额。"
 ],
 [
  "Review eligible products and discount type/value.",
  "检查符合条件的商品及折扣类型和数值。"
 ],
 [
  "Check displayed prices and eligibility.",
  "检查显示价格及资格。"
 ],
 [
  "Test qualifying totals without a live purchase.",
  "在不进行真实购买的情况下测试符合条件的总额。"
 ],
 [
  "Create a coupon with a unique code and discount rules.",
  "创建具有唯一代码和折扣规则的优惠券。"
 ],
 [
  "Set eligibility, dates and usage limits where supported.",
  "在受支持的情况下设置资格、日期及使用限制。"
 ],
 [
  "Test a qualifying and non-qualifying checkout.",
  "测试符合条件和不符合条件的结账。"
 ],
 [
  "Review unique coupon code and rules.",
  "检查优惠券的唯一代码及规则。"
 ],
 [
  "Check dates, limits and eligibility.",
  "检查日期、限制及资格。"
 ],
 [
  "Test eligible and ineligible carts.",
  "测试符合条件和不符合条件的购物车。"
 ],
 [
  "Configure subscription consent and welcome discount.",
  "配置订阅同意和欢迎折扣。"
 ],
 [
  "Enable only supported sign-in and delivery options.",
  "仅启用受支持的登录及发送选项。"
 ],
 [
  "Subscribe with a test account and verify discount and subscriber record.",
  "使用测试账户订阅并核实折扣及订阅者记录。"
 ],
 [
  "Review consent and welcome discount.",
  "检查订阅同意及欢迎折扣。"
 ],
 [
  "Review supported sign-in and delivery options.",
  "检查受支持的登录及发送选项。"
 ],
 [
  "Test subscription with a test account and consent.",
  "使用测试账户并取得同意后测试订阅。"
 ],
 [
  "Select the reporting period and campaign.",
  "选择报告期间及营销活动。"
 ],
 [
  "Compare delivery, engagement and order attribution where available.",
  "在数据可用时比较发送、互动和订单归因。"
 ],
 [
  "Export or record results and investigate missing data.",
  "导出或记录结果并调查缺失数据。"
 ],
 [
  "Select period and campaign.",
  "选择期间及营销活动。"
 ],
 [
  "Review delivery, engagement and attribution.",
  "检查发送、互动及归因。"
 ],
 [
  "Review export and missing data; protect customer information.",
  "检查导出结果及缺失数据；保护客户信息。"
 ],
 [
  "Enter store title and description.",
  "输入店铺标题和描述。"
 ],
 [
  "Review indexing and canonical settings.",
  "检查索引及规范网址（canonical）设置。"
 ],
 [
  "Save and check the public page metadata.",
  "保存并检查公开页面的元数据。"
 ],
 [
  "Review store title and description.",
  "检查店铺标题及描述。"
 ],
 [
  "Check indexing and canonical intent.",
  "检查索引和规范网址设置是否符合预期。"
 ],
 [
  "Inspect metadata after authorized save.",
  "在获授权保存后检查元数据。"
 ],
 [
  "Select a product and enter its SEO title and description.",
  "选择商品并输入其 SEO 标题及描述。"
 ],
 [
  "Review URL and indexing options.",
  "检查 URL 及索引选项。"
 ],
 [
  "Save and inspect the product page metadata.",
  "保存并检查商品页面元数据。"
 ],
 [
  "Review selected product SEO title and description.",
  "检查所选商品的 SEO 标题及描述。"
 ],
 [
  "Check URL and indexing options.",
  "检查 URL 和索引选项。"
 ],
 [
  "Inspect product page metadata.",
  "检查商品页面元数据。"
 ],
 [
  "Select a category and edit its title and description.",
  "选择分类并编辑其标题及描述。"
 ],
 [
  "Review indexing settings and save.",
  "检查索引设置并保存。"
 ],
 [
  "Check the category landing page.",
  "检查分类着陆页。"
 ],
 [
  "Review selected category metadata.",
  "检查所选分类的元数据。"
 ],
 [
  "Check indexing settings before save.",
  "保存前检查索引设置。"
 ],
 [
  "Inspect category landing page.",
  "检查分类着陆页。"
 ],
 [
  "Select a collection and edit its search metadata.",
  "选择商品合集并编辑其搜索元数据。"
 ],
 [
  "Review canonical and indexing settings.",
  "检查规范网址和索引设置。"
 ],
 [
  "Save and verify the public collection.",
  "保存并核实公开商品合集。"
 ],
 [
  "Review selected collection metadata.",
  "检查所选合集的元数据。"
 ],
 [
  "Check canonical and indexing options.",
  "检查规范网址及索引选项。"
 ],
 [
  "Inspect public collection or preview.",
  "检查公开合集或其预览。"
 ],
 [
  "Review sitemap, canonical URLs and indexing settings.",
  "检查站点地图、规范 URL 及索引设置。"
 ],
 [
  "Resolve reported issues without blocking intended public pages.",
  "修复报告的问题，不要阻止预期公开的页面。"
 ],
 [
  "Verify the public sitemap and affected URLs.",
  "核实公开站点地图及受影响的 URL。"
 ],
 [
  "Review sitemap, canonical and indexability.",
  "检查站点地图、规范网址及可索引性。"
 ],
 [
  "Review fixes without blocking intended public URLs.",
  "检查修复措施，不要阻止预期公开的 URL。"
 ],
 [
  "Inspect sitemap and applicable URLs.",
  "检查站点地图及适用的 URL。"
 ],
 [
  "Enter the old path and intended destination.",
  "输入旧路径及目标地址。"
 ],
 [
  "Avoid redirect loops and conflicting rules.",
  "避免重定向循环及冲突规则。"
 ],
 [
  "Save and test the old address in a new tab.",
  "保存并在新标签页中测试旧地址。"
 ],
 [
  "Review source and destination paths.",
  "检查源路径和目标路径。"
 ],
 [
  "Check loops and conflicting rules.",
  "检查循环及冲突规则。"
 ],
 [
  "Test an approved redirect, preferably in a test environment.",
  "测试获批准的重定向，最好在测试环境中进行。"
 ],
 [
  "Review existing crawler rules.",
  "检查现有爬虫规则。"
 ],
 [
  "Adjust only rules needed for your public store.",
  "仅调整公开店铺所需的规则。"
 ],
 [
  "Save and inspect robots.txt; avoid accidentally blocking the storefront.",
  "保存并检查 robots.txt；避免意外阻止店铺访问。"
 ],
 [
  "Review current crawler rules.",
  "检查当前爬虫规则。"
 ],
 [
  "Review safe rule changes; avoid blocking public pages.",
  "检查安全的规则更改；避免阻止公开页面。"
 ],
 [
  "Inspect generated robots.txt.",
  "检查生成的 robots.txt。"
 ],
 [
  "Create or select a Google Tag Manager web container.",
  "创建或选择 Google Tag Manager 网页容器。"
 ],
 [
  "Enter its container ID in the integration settings.",
  "在集成设置中输入容器 ID。"
 ],
 [
  "Publish the intended tags and verify with Tag Assistant.",
  "发布预期的标签并使用 Tag Assistant 验证。"
 ],
 [
  "Review intended GTM web container.",
  "检查目标 GTM 网页容器。"
 ],
 [
  "Identify correct container ID field.",
  "确定正确的容器 ID 字段。"
 ],
 [
  "Review preview or Tag Assistant results; live tag publication is not required.",
  "检查预览或 Tag Assistant 结果；无需实际发布标签。"
 ],
 [
  "Add relevant search keywords and choose the applicable market.",
  "添加相关搜索关键词并选择适用市场。"
 ],
 [
  "Review available ranking data after collection.",
  "数据收集后检查可用的排名数据。"
 ],
 [
  "Compare results over time; missing data is not zero ranking.",
  "比较不同时期的结果；数据缺失不代表排名为零。"
 ],
 [
  "Review keywords and intended market.",
  "检查关键词及目标市场。"
 ],
 [
  "Distinguish unavailable ranking data from a zero result.",
  "区分不可用的排名数据与零结果。"
 ],
 [
  "Compare equivalent reporting periods.",
  "比较等长的报告期间。"
 ],
 [
  "Choose consent notice text and applicable cookie categories.",
  "选择同意通知文本及适用的 Cookie 类别。"
 ],
 [
  "Configure analytics consent behavior before saving.",
  "保存前配置分析工具的同意处理方式。"
 ],
 [
  "Test first visit, rejection and acceptance in a fresh browser session.",
  "在新的浏览器会话中测试首次访问、拒绝和接受。"
 ],
 [
  "Review notice and cookie categories.",
  "检查通知及 Cookie 类别。"
 ],
 [
  "Review consent-aware analytics configuration.",
  "检查遵循用户同意的分析配置。"
 ],
 [
  "Test first visit, acceptance and rejection in fresh session.",
  "在新会话中测试首次访问、接受和拒绝。"
 ],
 [
  "Choose the products or pages to update.",
  "选择要更新的商品或页面。"
 ],
 [
  "Review generated or imported SEO values before applying.",
  "应用前检查生成或导入的 SEO 值。"
 ],
 [
  "Verify a sample of updated public pages.",
  "验证已更新公开页面的样本。"
 ],
 [
  "Review selected records.",
  "检查所选记录。"
 ],
 [
  "Preview proposed values before application.",
  "应用前预览拟设置的值。"
 ],
 [
  "Inspect sample metadata after approved change.",
  "在获批准的更改后检查元数据样本。"
 ],
 [
  "Select the public page to analyze.",
  "选择要分析的公开页面。"
 ],
 [
  "Run the configured performance tool and review reported metrics.",
  "运行已配置的性能工具并检查报告的指标。"
 ],
 [
  "Apply improvements and retest the same URL.",
  "应用改进并重新测试同一 URL。"
 ],
 [
  "Select representative public URL.",
  "选择具有代表性的公开 URL。"
 ],
 [
  "Review configured performance test and metrics.",
  "检查已配置的性能测试及指标。"
 ],
 [
  "Compare retest after authorized improvements.",
  "比较获授权改进后的复测结果。"
 ],
 [
  "Run the available SEO checks.",
  "运行可用的 SEO 检查。"
 ],
 [
  "Review indexing, metadata and link warnings.",
  "检查索引、元数据及链接警告。"
 ],
 [
  "Resolve issues and rerun the checks.",
  "解决问题并重新运行检查。"
 ],
 [
  "Run available SEO checks.",
  "运行可用的 SEO 检查。"
 ],
 [
  "Identify indexing, metadata and link findings.",
  "识别索引、元数据及链接方面的检查发现。"
 ],
 [
  "Review corrective action and retest.",
  "检查纠正措施并重新测试。"
 ],
 [
  "Create a post with title, content and search metadata.",
  "创建包含标题、内容及搜索元数据的文章。"
 ],
 [
  "Review images, links and publication settings.",
  "检查图片、链接及发布设置。"
 ],
 [
  "Publish only when ready and inspect the public post.",
  "仅在准备就绪后发布，并检查公开文章。"
 ],
 [
  "Prepare a draft post with content and metadata.",
  "准备包含内容和元数据的文章草稿。"
 ],
 [
  "Preview content; publish only with approval.",
  "预览内容；仅在获得批准后发布。"
 ],
 [
  "Select a date range and any available filters.",
  "选择日期范围及任何可用筛选条件。"
 ],
 [
  "Review order totals and status inclusion.",
  "检查订单总额及纳入统计的状态。"
 ],
 [
  "Compare with order records before exporting.",
  "导出前与订单记录进行比较。"
 ],
 [
  "Select date range and filters.",
  "选择日期范围及筛选条件。"
 ],
 [
  "Review totals and included statuses.",
  "检查总额及纳入统计的状态。"
 ],
 [
  "Compare order records before export.",
  "导出前比较订单记录。"
 ],
 [
  "Set the reporting period.",
  "设置报告期间。"
 ],
 [
  "Review recorded costs, discounts and revenue; missing costs affect results.",
  "检查已记录的成本、折扣和收入；缺失成本会影响结果。"
 ],
 [
  "Reconcile the report against financial records.",
  "将报告与财务记录进行对账。"
 ],
 [
  "Select reporting period.",
  "选择报告期间。"
 ],
 [
  "Identify cost, discount and revenue inputs and missing costs.",
  "识别成本、折扣、收入输入及缺失成本。"
 ],
 [
  "Reconcile with financial records.",
  "与财务记录进行对账。"
 ],
 [
  "Select a reporting period and ranking metric.",
  "选择报告期间和排名指标。"
 ],
 [
  "Review product quantities and revenue.",
  "检查商品数量及收入。"
 ],
 [
  "Use the results to review stock and assortment decisions.",
  "利用结果检查库存和商品组合决策。"
 ],
 [
  "Select period and metric.",
  "选择期间及指标。"
 ],
 [
  "Explain stock and assortment decisions based on results.",
  "根据结果说明库存及商品组合决策。"
 ],
 [
  "Select a date range and acquisition source.",
  "选择日期范围和客户获取来源。"
 ],
 [
  "Review new customer and session data where available.",
  "在数据可用时检查新客户和会话数据。"
 ],
 [
  "Confirm tracking configuration before interpreting unavailable metrics.",
  "解读不可用指标前确认跟踪配置。"
 ],
 [
  "Select period and source.",
  "选择期间及来源。"
 ],
 [
  "Review available customer/session data.",
  "检查可用的客户和会话数据。"
 ],
 [
  "Check tracking before interpreting unavailable data.",
  "解读不可用数据前检查跟踪设置。"
 ],
 [
  "Select the reporting period.",
  "选择报告期间。"
 ],
 [
  "Review sessions and completed orders using consistent definitions.",
  "使用一致的定义检查会话和已完成订单。"
 ],
 [
  "Check analytics consent and tracking if conversion data is unavailable.",
  "若转化数据不可用，检查分析同意及跟踪设置。"
 ],
 [
  "Select period.",
  "选择期间。"
 ],
 [
  "Compare sessions and orders consistently.",
  "按一致的口径比较会话和订单。"
 ],
 [
  "Review consent and tracking limitations.",
  "检查同意及跟踪的限制。"
 ],
 [
  "Choose a reporting period.",
  "选择报告期间。"
 ],
 [
  "Review included orders and order revenue.",
  "检查纳入统计的订单及订单收入。"
 ],
 [
  "Compare average order value across equivalent periods.",
  "比较等长期间的平均订单金额。"
 ],
 [
  "Choose period.",
  "选择期间。"
 ],
 [
  "Review included orders and revenue.",
  "检查纳入统计的订单及收入。"
 ],
 [
  "Compare equivalent periods.",
  "比较等长期间。"
 ],
 [
  "Choose a date range and traffic source filter.",
  "选择日期范围和流量来源筛选条件。"
 ],
 [
  "Review recorded referrals and campaign attribution.",
  "检查记录的引荐来源及营销活动归因。"
 ],
 [
  "Check tracking configuration if traffic is missing.",
  "若流量数据缺失，检查跟踪配置。"
 ],
 [
  "Choose period and filter.",
  "选择期间及筛选条件。"
 ],
 [
  "Review referral and campaign attribution.",
  "检查引荐来源及营销活动归因。"
 ],
 [
  "Check tracking if data missing.",
  "若数据缺失，检查跟踪设置。"
 ],
 [
  "Review abandoned and recovered checkout counts.",
  "检查未完成结账及已挽回结账的数量。"
 ],
 [
  "Compare recovery outcomes with campaign records.",
  "将挽回结果与营销活动记录进行比较。"
 ],
 [
  "Choose reporting period.",
  "选择报告期间。"
 ],
 [
  "Review abandoned and recovered counts.",
  "检查未完成结账及已挽回结账的数量。"
 ],
 [
  "Compare recovery and campaign records.",
  "比较挽回记录和营销活动记录。"
 ],
 [
  "Select a date range.",
  "选择日期范围。"
 ],
 [
  "Review repeat customer metrics and available order history.",
  "检查回头客指标及可用的订单历史。"
 ],
 [
  "Compare equivalent periods and respect customer privacy.",
  "比较等长期间并尊重客户隐私。"
 ],
 [
  "Review repeat customer metrics.",
  "检查回头客指标。"
 ],
 [
  "Compare equivalent periods with privacy safeguards.",
  "在保护隐私的前提下比较等长期间。"
 ],
 [
  "Select the available report dimensions and metrics.",
  "选择可用的报告维度及指标。"
 ],
 [
  "Apply date and other filters, then preview results.",
  "应用日期及其他筛选条件，然后预览结果。"
 ],
 [
  "Export only the records you are authorized to access.",
  "仅导出您有权访问的记录。"
 ],
 [
  "Select supported dimensions and metrics.",
  "选择受支持的维度及指标。"
 ],
 [
  "Apply filters and preview.",
  "应用筛选条件并预览。"
 ],
 [
  "Export only authorized records.",
  "仅导出获授权的记录。"
 ],
 [
  "Review visitor and traffic counts.",
  "检查访客数量及流量统计。"
 ],
 [
  "Verify the tracking setup if data is unavailable.",
  "若数据不可用，核实跟踪设置。"
 ],
 [
  "Review tracking when data is unavailable.",
  "数据不可用时检查跟踪设置。"
 ],
 [
  "Review your active plan and expiry date.",
  "检查当前有效套餐及到期日期。"
 ],
 [
  "Choose an available renewal plan if needed.",
  "如有需要，选择可用的续订套餐。"
 ],
 [
  "Follow payment instructions and wait for confirmed activation.",
  "按付款说明操作，并等待激活确认。"
 ],
 [
  "Identify current plan, expiry and entitlement.",
  "确定当前套餐、到期时间及使用权益。"
 ],
 [
  "Identify available renewal options; purchase is not required.",
  "确定可用续订选项；无需购买。"
 ],
 [
  "Review payment and approval status without initiating a payment solely for certification.",
  "检查付款及审批状态，不要仅为获得证书而付款。"
 ],
 [
  "Filter templates by business category and tier.",
  "按业务类别和等级筛选模板。"
 ],
 [
  "Preview desktop and mobile layouts.",
  "预览桌面端及移动端布局。"
 ],
 [
  "Apply an available template and review the store before publishing.",
  "应用可用模板并在发布前检查店铺。"
 ],
 [
  "Filter by category and tier.",
  "按类别及等级筛选。"
 ],
 [
  "Compare mobile and desktop preview.",
  "比较移动端与桌面端预览。"
 ],
 [
  "Review application of an entitled template; no purchase required.",
  "检查有权使用的模板的应用流程；无需购买。"
 ],
 [
  "Select an Executive-enabled market.",
  "选择由 Executive 启用的市场。"
 ],
 [
  "Configure supported shipping, currency and tax options.",
  "配置受支持的配送、货币及税费选项。"
 ],
 [
  "Test checkout for the destination before enabling sales.",
  "启用销售前测试目标地区的结账。"
 ],
 [
  "Identify Executive-enabled market.",
  "确定由 Executive 启用的市场。"
 ],
 [
  "Review shipping, currency and tax options.",
  "检查配送、货币及税费选项。"
 ],
 [
  "Test destination checkout before activation.",
  "激活前测试目标地区的结账。"
 ],
 [
  "Review your account details and update the allowed profile fields.",
  "检查账户资料并更新允许修改的个人资料字段。"
 ],
 [
  "Use the official password reset flow to change your password.",
  "使用官方密码重置流程更改密码。"
 ],
 [
  "Review security settings and sign out from shared devices.",
  "检查安全设置并退出共享设备上的登录。"
 ],
 [
  "Review editable profile fields.",
  "检查可编辑的个人资料字段。"
 ],
 [
  "Review password reset; do not reset solely for guide completion.",
  "检查密码重置流程；不要仅为完成指南而重置密码。"
 ],
 [
  "Review account security and shared-device sign-out.",
  "检查账户安全及共享设备退出登录流程。"
 ],
 [
  "Create a staff invitation and assign only necessary permissions.",
  "创建员工邀请，仅分配必要权限。"
 ],
 [
  "Ask the staff member to complete their own sign-in setup.",
  "请员工自行完成登录设置。"
 ],
 [
  "Review access and revoke permissions when no longer needed.",
  "检查访问权限，不再需要时撤销权限。"
 ],
 [
  "Review invitation and minimum permissions.",
  "检查邀请及最小权限。"
 ],
 [
  "Review staff sign-in setup without creating unnecessary accounts.",
  "检查员工登录设置，不要创建不必要的账户。"
 ],
 [
  "Review revocation; only revoke when authorized.",
  "检查撤销流程；仅在获得授权时撤销权限。"
 ],
 [
  "Create a ticket describing the issue without passwords or API keys.",
  "创建描述问题的工单，不包含密码或 API 密钥。"
 ],
 [
  "Include relevant error messages and safe screenshots.",
  "提供相关错误消息及不含敏感信息的截图。"
 ],
 [
  "Review responses and close the ticket when resolved.",
  "查看回复，问题解决后关闭工单。"
 ],
 [
  "Review ticket creation without secrets.",
  "检查工单创建流程，不披露秘密信息。"
 ],
 [
  "Review safe diagnostics and screenshots.",
  "检查不含敏感信息的诊断数据和截图。"
 ],
 [
  "Review response and resolution; no false support requests.",
  "检查回复及解决情况；不要提交虚假的客服请求。"
 ],
 [
  "Review the mobile app configuration and available installation options.",
  "检查移动应用配置和可用安装选项。"
 ],
 [
  "Save permitted branding and settings.",
  "保存允许设置的品牌信息及配置。"
 ],
 [
  "Install from a supported browser and test navigation and offline behavior.",
  "通过受支持的浏览器安装，测试导航和离线行为。"
 ],
 [
  "Review installation and configuration options.",
  "检查安装及配置选项。"
 ],
 [
  "Review permitted branding settings.",
  "检查允许设置的品牌信息。"
 ],
 [
  "Review supported installation and navigation/offline behavior.",
  "检查受支持的安装、导航及离线行为。"
 ],
 [
  "Review API permissions and supported endpoints.",
  "检查 API 权限及受支持的端点。"
 ],
 [
  "Create a scoped credential and store it securely outside public code.",
  "创建限定权限范围的凭据，并在公开代码之外安全存储。"
 ],
 [
  "Test an authorized request and revoke credentials no longer needed.",
  "测试获授权的请求，撤销不再需要的凭据。"
 ],
 [
  "Review permissions and endpoints.",
  "检查权限及端点。"
 ],
 [
  "Review scoped credential creation and storage.",
  "检查限定权限范围的凭据创建及存储流程。"
 ],
 [
  "Test authorized request and review revocation; do not revoke required live keys.",
  "测试获授权的请求并检查撤销流程；不要撤销必要的生产密钥。"
 ],
 [
  "Select supported events and configure an HTTPS destination.",
  "选择受支持的事件并配置 HTTPS 目标地址。"
 ],
 [
  "Store signing secrets securely and validate incoming signatures.",
  "安全存储签名密钥，并验证传入的签名。"
 ],
 [
  "Send a test event and review delivery status and retries.",
  "发送测试事件并检查投递状态及重试情况。"
 ],
 [
  "Review supported events and HTTPS destination.",
  "检查受支持的事件及 HTTPS 目标地址。"
 ],
 [
  "Review secret storage and signature validation.",
  "检查密钥存储及签名验证。"
 ],
 [
  "Review test delivery and retries; actual evidence separate.",
  "检查测试投递及重试；实际验证证据需单独提供。"
 ],
 [
  "Review the API reference, SDK and authorization flow.",
  "检查 API 参考文档、SDK 及授权流程。"
 ],
 [
  "Register or authorize an application with minimum scopes.",
  "以最小权限范围注册应用或进行授权。"
 ],
 [
  "Test in the sandbox before connecting real merchant data.",
  "连接真实商户数据前在沙盒中测试。"
 ],
 [
  "Review API reference, SDK and authentication.",
  "检查 API 参考文档、SDK 及身份验证。"
 ],
 [
  "Review least-privilege app registration.",
  "检查遵循最小权限原则的应用注册流程。"
 ],
 [
  "Test supported sandbox requests.",
  "测试受支持的沙盒请求。"
 ],
 [
  "Browse available applications and review requested permissions.",
  "浏览可用应用并检查请求的权限。"
 ],
 [
  "Approve only trusted applications and applicable fees.",
  "仅批准可信应用及适用费用。"
 ],
 [
  "Test the application and revoke access when no longer required.",
  "测试应用，不再需要时撤销访问权限。"
 ],
 [
  "Review applications and permissions.",
  "检查应用及权限。"
 ],
 [
  "Review fees and trust before approval; purchase optional.",
  "批准前检查费用及可信度；购买是可选的。"
 ],
 [
  "Review test and access revocation procedures.",
  "检查测试及访问权限撤销流程。"
 ],
 [
  "Enter the store name, logo and browser title.",
  "输入店铺名称、标志及浏览器标题。"
 ],
 [
  "Review branding and public store address.",
  "检查品牌信息及公开店铺地址。"
 ],
 [
  "Save and preview the storefront.",
  "保存并预览店铺。"
 ],
 [
  "Review store name, logo and browser title.",
  "检查店铺名称、标志及浏览器标题。"
 ],
 [
  "Identify correct public store URL and branding.",
  "确定正确的公开店铺 URL 及品牌信息。"
 ],
 [
  "Preview and save authorized branding.",
  "预览并保存获授权的品牌设置。"
 ],
 [
  "Choose single-page or sequential checkout where available.",
  "在可用时选择单页结账或分步结账。"
 ],
 [
  "Configure visible cart, shipping, payment and thank-you elements.",
  "配置可见的购物车、配送、付款及感谢页元素。"
 ],
 [
  "Test a complete checkout on desktop and mobile.",
  "在桌面端及移动端测试完整结账流程。"
 ],
 [
  "Identify supported checkout modes.",
  "确定受支持的结账模式。"
 ],
 [
  "Review cart, shipping, payment and confirmation controls.",
  "检查购物车、配送、付款及确认控件。"
 ],
 [
  "Test checkout using supported sandbox or preview, not a real charge.",
  "使用受支持的沙盒或预览测试结账，不进行真实扣款。"
 ],
 [
  "Configure the available customer sign-in and registration layout.",
  "配置可用的客户登录及注册布局。"
 ],
 [
  "Choose required or optional sign-in according to your store policy.",
  "根据店铺政策选择必须登录或可选登录。"
 ],
 [
  "Test both guest and authenticated customer flows.",
  "测试访客及已登录客户的流程。"
 ],
 [
  "Review sign-in and registration design.",
  "检查登录及注册设计。"
 ],
 [
  "Identify guest versus required authentication behavior.",
  "区分访客模式与强制身份验证的行为。"
 ],
 [
  "Test allowed guest and signed-in flows with test accounts.",
  "使用测试账户检查允许的访客及登录流程。"
 ],
 [
  "Enter announcement text and select the intended pages.",
  "输入公告文本并选择目标页面。"
 ],
 [
  "Set appearance and visibility, then save.",
  "设置外观及可见性，然后保存。"
 ],
 [
  "Preview each selected page on desktop and mobile.",
  "在桌面端及移动端预览每个所选页面。"
 ],
 [
  "Review text and target pages.",
  "检查文本及目标页面。"
 ],
 [
  "Review appearance and visibility.",
  "检查外观及可见性。"
 ],
 [
  "Preview selected pages on desktop/mobile.",
  "在桌面端及移动端预览所选页面。"
 ],
 [
  "Select header elements and configure their order, size and colors.",
  "选择页眉元素并配置其顺序、大小及颜色。"
 ],
 [
  "Review navigation, search and cart controls.",
  "检查导航、搜索及购物车控件。"
 ],
 [
  "Save and test desktop and mobile header behavior.",
  "保存并测试桌面端和移动端的页眉行为。"
 ],
 [
  "Review header elements, order and styling.",
  "检查页眉元素、顺序及样式。"
 ],
 [
  "Verify navigation, search and cart placement.",
  "核实导航、搜索及购物车的位置。"
 ],
 [
  "Preview desktop/mobile and save only intended changes.",
  "在桌面端和移动端预览，仅保存预期的更改。"
 ],
 [
  "Select category artwork and configure images and labels.",
  "选择分类视觉素材并配置图片及标签。"
 ],
 [
  "Review alignment and links.",
  "检查对齐方式及链接。"
 ],
 [
  "Save and check category navigation.",
  "保存并检查分类导航。"
 ],
 [
  "Review category images and labels.",
  "检查分类图片及标签。"
 ],
 [
  "Check alignment and target links.",
  "检查对齐方式及目标链接。"
 ],
 [
  "Verify category navigation in preview.",
  "在预览中核实分类导航。"
 ],
 [
  "Select collection content and layout.",
  "选择商品合集的内容及布局。"
 ],
 [
  "Configure images and product selection.",
  "配置图片及商品选择。"
 ],
 [
  "Save and preview collection links and cards.",
  "保存并预览合集链接及卡片。"
 ],
 [
  "Review collection content and layout.",
  "检查合集内容及布局。"
 ],
 [
  "Review media and product selection.",
  "检查媒体及商品选择。"
 ],
 [
  "Verify collection cards and links.",
  "核实合集卡片及链接。"
 ],
 [
  "Configure banner images and layout for supported screen sizes.",
  "为受支持的屏幕尺寸配置横幅图片及布局。"
 ],
 [
  "Review cropping, text readability and links.",
  "检查裁剪、文本可读性及链接。"
 ],
 [
  "Save and test on mobile and desktop.",
  "保存并在移动端和桌面端测试。"
 ],
 [
  "Review images and responsive layout.",
  "检查图片及响应式布局。"
 ],
 [
  "Check crop, readability and links.",
  "检查裁剪、可读性及链接。"
 ],
 [
  "Test both mobile and desktop.",
  "在移动端和桌面端均进行测试。"
 ],
 [
  "Configure supported search, sorting and filter options.",
  "配置受支持的搜索、排序及筛选选项。"
 ],
 [
  "Review product visibility and catalog layout.",
  "检查商品可见性及商品目录布局。"
 ],
 [
  "Test searches and filters with existing products.",
  "使用现有商品测试搜索及筛选。"
 ],
 [
  "Review search, sorting and filter settings.",
  "检查搜索、排序及筛选设置。"
 ],
 [
  "Check catalog visibility and layout.",
  "检查商品目录可见性及布局。"
 ],
 [
  "Test search and filters with sample products.",
  "使用示例商品测试搜索及筛选。"
 ],
 [
  "Configure wishlist appearance and supported visibility options.",
  "配置心愿单外观及受支持的可见性选项。"
 ],
 [
  "Save the design.",
  "保存设计。"
 ],
 [
  "Test adding and removing an item from the storefront.",
  "测试从店铺添加及移除商品的操作。"
 ],
 [
  "Review wishlist appearance and visibility.",
  "检查心愿单外观及可见性。"
 ],
 [
  "Save an approved draft.",
  "保存获批准的草稿。"
 ],
 [
  "Test add/remove wishlist with test data.",
  "使用测试数据检查心愿单的添加及移除操作。"
 ],
 [
  "Choose typography and error-page settings.",
  "选择字体排版及错误页面设置。"
 ],
 [
  "Preview text readability and fallback pages.",
  "预览文本可读性及备用页面。"
 ],
 [
  "Save and test across screen sizes.",
  "保存并在不同屏幕尺寸下测试。"
 ],
 [
  "Review typography and error page settings.",
  "检查字体排版及错误页面设置。"
 ],
 [
  "Check readability and fallback page.",
  "检查可读性及备用页面。"
 ],
 [
  "Preview desktop/mobile and save intended design.",
  "在桌面端及移动端预览并保存预期设计。"
 ],
 [
  "Choose a section and available animation settings.",
  "选择区块及可用的动画设置。"
 ],
 [
  "Avoid distracting movement and check mobile behavior.",
  "避免分散注意力的动画，并检查移动端行为。"
 ],
 [
  "Preview and save the intended effect.",
  "预览并保存预期效果。"
 ],
 [
  "Review supported animation and target section.",
  "检查受支持的动画及目标区块。"
 ],
 [
  "Check motion and mobile usability.",
  "检查动态效果及移动端易用性。"
 ],
 [
  "Preview an intended effect; activation is optional.",
  "预览预期效果；是否启用由您决定。"
 ],
 [
  "Select the design to publish and the intended schedule.",
  "选择要发布的设计及预定时间。"
 ],
 [
  "Confirm time zone and publication time.",
  "确认时区及发布时间。"
 ],
 [
  "Review scheduled status and verify after publication.",
  "检查定时发布状态，并在发布后核实。"
 ],
 [
  "Review design selection and schedule.",
  "检查所选设计及时间安排。"
 ],
 [
  "Check time zone and intended publication time.",
  "检查时区及预定发布时间。"
 ],
 [
  "Review scheduled status; do not publish solely for certification.",
  "检查定时发布状态；不要仅为获得证书而发布。"
 ],
 [
  "Select the page or design to test.",
  "选择要测试的页面或设计。"
 ],
 [
  "Run available mobile checks and inspect reported issues.",
  "运行可用的移动端检查并查看报告的问题。"
 ],
 [
  "Fix layout problems and repeat the test.",
  "修复布局问题并重复测试。"
 ],
 [
  "Select a test design or page.",
  "选择测试设计或页面。"
 ],
 [
  "Run available mobile checks and identify results.",
  "运行可用的移动端检查并确定结果。"
 ],
 [
  "Review findings and retest after approved corrections.",
  "检查发现的问题，在获批准的修复后重新测试。"
 ],
 [
  "Configure footer sections, links and colors.",
  "配置页脚区块、链接及颜色。"
 ],
 [
  "Review social and policy links.",
  "检查社交媒体及政策链接。"
 ],
 [
  "Save and test links on desktop and mobile.",
  "保存并在桌面端和移动端测试链接。"
 ],
 [
  "Review sections, links and colors.",
  "检查区块、链接及颜色。"
 ],
 [
  "Check social and policy destinations.",
  "检查社交媒体及政策链接的目标地址。"
 ],
 [
  "Test footer at both breakpoints.",
  "在两个响应式断点下测试页脚。"
 ],
 [
  "Add or edit navigation items and their destinations.",
  "添加或编辑导航项目及其目标地址。"
 ],
 [
  "Arrange items and configure available dropdown behavior.",
  "排列项目并配置可用的下拉菜单行为。"
 ],
 [
  "Save and test each link on the storefront.",
  "保存并测试店铺中的每个链接。"
 ],
 [
  "Review navigation items and destinations.",
  "检查导航项目及目标地址。"
 ],
 [
  "Review ordering and dropdown behavior.",
  "检查排序及下拉菜单行为。"
 ],
 [
  "Verify links in preview.",
  "在预览中核实链接。"
 ],
 [
  "Upload banner media and configure text and layout.",
  "上传横幅媒体并配置文本及布局。"
 ],
 [
  "Set slide timing or video options where supported.",
  "在受支持时设置轮播时间或视频选项。"
 ],
 [
  "Save and test media playback and mobile cropping.",
  "保存并测试媒体播放及移动端裁剪。"
 ],
 [
  "Review banner media, copy and layout.",
  "检查横幅媒体、文案及布局。"
 ],
 [
  "Review timing or video settings when supported.",
  "在受支持时检查时间或视频设置。"
 ],
 [
  "Preview media and mobile cropping.",
  "预览媒体及移动端裁剪。"
 ],
 [
  "Choose category showcase layout and content.",
  "选择分类展示的布局及内容。"
 ],
 [
  "Set labels, images and links.",
  "设置标签、图片及链接。"
 ],
 [
  "Save and verify category tiles.",
  "保存并核实分类展示卡片。"
 ],
 [
  "Review category showcase structure.",
  "检查分类展示结构。"
 ],
 [
  "Review labels, media and target links.",
  "检查标签、媒体及目标链接。"
 ],
 [
  "Verify category tiles in preview.",
  "在预览中核实分类展示卡片。"
 ],
 [
  "Select featured products and card layout.",
  "选择精选商品及卡片布局。"
 ],
 [
  "Review stock, prices and product images.",
  "检查库存、价格及商品图片。"
 ],
 [
  "Save and verify the featured section.",
  "保存并核实精选商品区块。"
 ],
 [
  "Review selection and card layout.",
  "检查所选商品及卡片布局。"
 ],
 [
  "Check stock, price and imagery consistency.",
  "检查库存、价格及图片的一致性。"
 ],
 [
  "Verify featured section preview.",
  "核实精选商品区块预览。"
 ],
 [
  "Configure product grid, sorting and filter placement.",
  "配置商品网格、排序及筛选控件位置。"
 ],
 [
  "Review product cards and pagination or lazy loading settings.",
  "检查商品卡片及分页或延迟加载设置。"
 ],
 [
  "Save and test catalog navigation.",
  "保存并测试商品目录导航。"
 ],
 [
  "Review grid, sorting and filter placement.",
  "检查网格、排序及筛选控件位置。"
 ],
 [
  "Review product cards and paging/lazy loading.",
  "检查商品卡片及分页或延迟加载。"
 ],
 [
  "Test catalog navigation in preview.",
  "在预览中测试商品目录导航。"
 ],
 [
  "Enter store story text and optional imagery.",
  "输入店铺故事文案及可选图片。"
 ],
 [
  "Choose layout and review readability.",
  "选择布局并检查可读性。"
 ],
 [
  "Save and preview the story section.",
  "保存并预览店铺故事区块。"
 ],
 [
  "Review copy and optional images.",
  "检查文案及可选图片。"
 ],
 [
  "Check layout and readability.",
  "检查布局及可读性。"
 ],
 [
  "Preview and save approved draft.",
  "预览并保存获批准的草稿。"
 ],
 [
  "Enter footer copy and valid social links.",
  "输入页脚文案及有效的社交媒体链接。"
 ],
 [
  "Review visibility and alignment.",
  "检查可见性及对齐方式。"
 ],
 [
  "Save and test the public footer.",
  "保存并测试公开页脚。"
 ],
 [
  "Review footer copy and valid social links.",
  "检查页脚文案及有效的社交媒体链接。"
 ],
 [
  "Check visibility and alignment.",
  "检查可见性及对齐方式。"
 ],
 [
  "Test footer links in preview.",
  "在预览中测试页脚链接。"
 ],
 [
  "Enable the languages your store supports and select a default.",
  "启用店铺支持的语言并选择默认语言。"
 ],
 [
  "Enter translations for applicable store content.",
  "输入适用店铺内容的翻译。"
 ],
 [
  "Save and test switching languages on the storefront.",
  "保存并测试店铺的语言切换。"
 ],
 [
  "Review supported languages and default language.",
  "检查受支持的语言及默认语言。"
 ],
 [
  "Review translations for enabled languages.",
  "检查已启用语言的翻译。"
 ],
 [
  "Test language switching when enabled.",
  "在启用后测试语言切换。"
 ],
 [
  "Review store branding, published products and public URL.",
  "检查店铺品牌信息、已发布商品及公开 URL。"
 ],
 [
  "Complete required payment and shipping setup.",
  "完成必要的付款及配送设置。"
 ],
 [
  "Open the public store and test an order before sharing the link.",
  "分享链接前打开公开店铺并测试订单。"
 ],
 [
  "Review branding, published products and store URL.",
  "检查品牌信息、已发布商品及店铺 URL。"
 ],
 [
  "Review required payment and shipping setup.",
  "检查必要的付款及配送设置。"
 ],
 [
  "Review test order and public readiness; no forced publication.",
  "检查测试订单及公开上线准备情况；不强制发布。"
 ],
 [
  "Review custom-domain entitlement and applicable fee.",
  "检查自定义域名使用权益及适用费用。"
 ],
 [
  "Submit payment using the approved method if required.",
  "如有需要，使用获批准的方式提交付款。"
 ],
 [
  "Wait for Executive approval before configuring the domain.",
  "配置域名前等待 Executive 批准。"
 ],
 [
  "Review entitlement and fee.",
  "检查使用权益及费用。"
 ],
 [
  "Review payment workflow; do not pay solely for certification.",
  "检查付款流程；不要仅为获得证书而付款。"
 ],
 [
  "Review Executive approval status before configuration.",
  "配置前检查 Executive 的审批状态。"
 ],
 [
  "Enter a domain you control and copy the exact DNS instructions shown.",
  "输入由您控制的域名，并准确复制显示的 DNS 指引。"
 ],
 [
  "Apply the records at your DNS provider and wait for verification.",
  "在 DNS 服务商处应用记录并等待验证。"
 ],
 [
  "Confirm DNS, TLS and routing readiness before directing customers to it.",
  "将客户引导至该域名前，确认 DNS、TLS 及路由已就绪。"
 ],
 [
  "Review owned domain and exact DNS instructions.",
  "检查自有域名及准确的 DNS 指引。"
 ],
 [
  "Review provider DNS record and verification status.",
  "检查服务商的 DNS 记录及验证状态。"
 ],
 [
  "Review DNS, TLS and routing evidence before use.",
  "使用前检查 DNS、TLS 及路由验证证据。"
 ]
]);
export const chineseScreenText=en=>rows.get(en)||null;
