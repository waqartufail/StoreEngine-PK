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
 ]
]);
export const chineseScreenText=en=>rows.get(en)||null;
