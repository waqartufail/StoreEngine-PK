# Buildzy Help Assistant

The Help bubble appears in the signed-in Merchant Admin workspace, Buildzy Canvas,
Executive workspace and delegated Staff workspace. It does not appear in the
customer storefront. Ask how to perform a task, or choose the current screen or
another suggested topic. The assistant provides numbered steps and can open the
relevant workspace screen when allowed. To protect unpublished Canvas work, it
never exits Canvas on the user's behalf.

Built-in guides run in the browser and do not need a provider. Merchant Admin
guides cover the workspace tabs, with deeper guides for common tasks such as CSV
import, product cards, announcement bars, accessibility warnings and checkout.
Common tasks have English and Roman Urdu instructions; topics without a separate
Roman Urdu version are labelled as English. Executive and Staff use local
guides; Staff topics are limited to the screens granted to their role.

## Optional AI matching in Merchant Admin

1. Executive → AI provider: verify that Workers AI is connected and enabled, using
   the synthetic connection probe. See the existing AI Center deployment settings.
2. In the merchant workspace, open Developer Tools → AI Center and enable the
   tenant's AI features.
3. In the Help bubble, type a question and check **Use AI matching for this question**
   before submitting. The checkbox is cleared for the next question.

Only the question, the known screen ID and static guide topics are included in
the Workers AI prompt. It returns one matching guide ID or no match. The app
never renders model-written instructions, sends order or customer records to the
provider, or changes any settings from the chat. The existing tenant and platform
AI quotas apply. If AI or the network is unavailable, the built-in guides still
work. The conversation stays in the current workspace tab's memory and **Clear
chat** removes it.
