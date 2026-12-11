# Buildzy Help Assistant

The Help bubble appears in the signed-in Merchant Admin workspace, Buildzy Canvas,
Executive workspace and delegated Staff workspace. It does not appear in the
customer storefront. Ask how to perform a task, or choose the current screen or
another suggested topic. Help gives numbered steps and can open a relevant screen
when allowed. It never leaves Canvas in a way that could discard design edits.

Built-in guides run in the browser without a provider. They cover regular Admin
tabs as well as common tasks including CSV imports, product cards, announcements
and checkout. A question asking for a Sephora- or Ulta-inspired store gets a Canvas plan
even without AI, with links to the reviewed public references. Such references
are patterns to adapt, not live scans. Unknown sites aren't fetched. Help still gives
a concrete starting layout, then asks what to refine. The app replaces clarification-only
AI replies with a usable layout plan, even if the Worker has not yet been updated. Common guides are available in English
and Roman Urdu; English-only fallback guides are labelled.

## Contextual AI for Merchant Admin

- In DEV, the Worker config enables the dedicated Help model. It doesn't turn on
  AI Center's drafting, shopper or store FAQ features. Without dedicated settings
  an environment uses the existing AI Center provider and merchant opt-in.
- Merchants turn on **Use AI for this chat** in the bubble. Executive and Staff keep
  their role-appropriate built-in guides. The bubble shows whether AI is off,
  connecting, on, or unavailable. A fallback is labelled as a built-in guide,
  with a separate explanation when the selected AI mode fails or does not return
  usable design steps. The assistant can combine workflows and
  tailor steps to the Admin screen and the currently selected Canvas page. It
  answers follow-ups using one preceding user question. Clear chat also resets consent.
- The prompt includes only those inputs and static Buildzy knowledge. URLs are
  reduced to public hostnames, with known reference guidance included when
  relevant. It does not contain the merchant's order, customer or product records.
  AI generates plain-text numbered steps and selects verified guide IDs for links.
  It cannot perform any action or make changes. The existing tenant and platform
  quotas apply. A failed or unavailable provider falls back to built-in help.
- Executive → **AI provider → Test Help AI connection** tests the configured
  model with a fixed synthetic message; no store records are sent. The test
  charges one shared platform quota slot.

## Connectivity questions
Named setup questions use the reviewed English/Roman Urdu connection guides, even
with AI off. These guides open the correct merchant settings; Executive-only
provider and platform Google settings appear only in Executive Help. The built-in
marketplace, payment and courier lists drive guide coverage. Saved credentials,
manual workflows, tracking-only access and DEV sandbox execution are labelled
separately from verified live operation. For follow-up troubleshooting, opted-in
AI receives only the relevant connectivity entries, not the full provider catalog
or store records. Guides do not connect accounts or submit test transactions.

## Generate an editable Home draft

In signed-in Merchant Admin or Canvas, open Buildzy Help, describe the business,
colors and desired Home sections, turn on **Use AI for this chat**, and select
**Generate Home draft**. Review the proposed controls or expand **Build it
yourself · Steps**. **Open editable draft in Canvas** loads actual Canvas controls
into working Home edits, with confirmation before replacing any existing Home
layout. Undo restores the previous working layout. It does not write a saved
draft, publish a live store or change other pages, products, checkout or payment.
Use the normal **Save draft** and **Publish design** controls separately.

AI receives no merchant records or media. Existing banner artwork can be reused
in the browser; review the images, category destinations, selected tags and
promotion wording before publishing. An unavailable provider gives a separately
labelled starter only for the reviewed Ulta, Sephora and J. Junaid Jamshed references, not an
AI-generated design. Arbitrary external sites are not fetched.

### Design Store with AI in Launch Studio

Open **Launch Studio → Design Store with AI**. Enter up to 3,000 characters in
the large brief box and choose **Generate design**. The screen renders the
proposed Home in Buildzy's storefront components, with a desktop and mobile
view. With a preview present, enter only the changes you want and choose
**Update design**. The Worker receives the validated current proposal, not a
store record or a screenshot. A failed revision leaves the previous preview
unchanged; **Undo last change** restores an earlier successful preview.
**Open in Canvas** takes the selected preview into the editable Home working
draft. Nothing is saved or published by generating, revising or previewing.

### Screenshot reference in Design Store with AI (DEV)

Merchants can attach a screenshot of any public storefront while giving a design brief. This is optional and does not reduce the 3,000-character prompt allowance. The browser downsizes and re-encodes the screenshot, removing file metadata. Buildzy sends the image only when the merchant presses Generate or Update, using the DEV Workers AI visual model. It is not saved into the store design or used as store artwork. The URL pasted into a brief is *not* opened; screenshot evidence and previously reviewed patterns are labeled separately. If screenshot analysis fails, the design is not silently replaced by a starter.

A reference design opens as an unsaved Canvas draft. It can replace navigation, search layout and the announcement bar with native Buildzy controls, while retaining existing store records. Reference logos and imagery are never copied; reuse of the merchant's current logo and photos is opt-in in the reference workflow. Category links are created only for matches in the published catalog, and missing categories, tags and artwork are surfaced in preview. Structured requests can apply product card styling, product page colors and real footer colors without replacing footer links, catalog filters, product behavior, orders, inventory, payments or checkout. Review before Save draft and Publish design.

### OpenAI engine for Buildzy Design (DEV)

DEV selects OpenAI GPT-5.4 mini for **Launch Studio → Buildzy AI**, with no automatic provider or template fallback. The floating Help Assistant and the separate AI Center retain their existing engines. Add a project API key with billing and model access to the Cloudflare API Worker as a secret (not a plaintext variable):

```sh
cd cloudflare
npx wrangler secret put BUILDZY_OPENAI_API_KEY --config wrangler.dev.jsonc
```

Enter the key only at the secure CLI prompt. Do not add it to Git, chat, browser settings, or a merchant account. Then use **Executive → AI provider → Test OpenAI Design connection**. This runs one synthetic API request and can consume quota. If the secret is missing, Generate is disabled with an explanation. If OpenAI refuses, is unavailable, or returns an invalid design, the existing preview and prompt are retained. A reviewed starter opens only through its separately labeled button.

For an eligible public URL without a screenshot, DEV may request one OpenAI web search restricted to the public reference domain. Only the domain is sent for this lookup, never the URL path/query or tenant data. It consumes a separate capped AI request. The preview only credits a web source if the search completed and returned a citation on that domain. This is text research, not browser rendering or an exact visual copy. Screenshots use image input, and designs are validated as editable Canvas settings, not arbitrary HTML. Requests do not store OpenAI Responses objects (`store: false`). No automatic publishing, external asset copying, catalog mutations, or changes to checkout.

### Buildzy AI provider pool (DEV)

Set `WORKSPACE_DESIGN_AI_PROVIDER=pool` to use the approved, fixed provider pool. DEV uses the pool; this change does not enable it on QA or Production. Keep `WORKSPACE_DESIGN_ALLOW_PAID_OPENAI=false` unless paid fallback is deliberately approved. When enabled, OpenAI is tried only after eligible non-OpenAI providers. Pool requests do not perform a URL lookup. Use a public screenshot for visual matching.

| Provider | Cloudflare Worker setup | Draft inputs |
|---|---|---|
| Cloudflare Qwen | Workers AI binding `AI`; no extra key | Prompt and optional screenshot |
| Google Gemini | Secret `BUILDZY_GEMINI_API_KEY` | Prompt and optional screenshot |
| Groq | Secret `BUILDZY_GROQ_API_KEY` | Text only |
| OpenRouter | Secret `BUILDZY_OPENROUTER_API_KEY` (fixed `openrouter/free` route) | Text only |
| OpenAI (optional paid fallback) | Secret `BUILDZY_OPENAI_API_KEY` and explicit paid opt-in | Prompt and optional screenshot |

Use the vendors' free-tier accounts/projects for the DEV trial and check vendor billing settings. Routing can’t verify paid vs. free account plans for Cloudflare, Google, or Groq. Never paste keys into chat or the merchant UI. Test each configured route from **Executive → AI provider**; those tests send a synthetic prompt only. Provider results on that page are local to the responding Worker instance; aggregate attempts can be inspected in Worker logs (provider and outcome only). Briefs, images and keys are not logged.

The merchant sees which providers may process a brief before generating. Only the submitted brief, optional approved screenshot and validated revision context are passed; text-only models don't receive screenshots. Use public sample content and not private screenshots on free tiers. The router distributes first choices across stores and the UTC date, skips unconfigured/ineligible providers, and tries others automatically after quota, connection or invalid-output failures. A refusal is not retried elsewhere. A request that reaches a provider uses one slot from the store’s daily Design quota, separate from Help and AI Center. Each provider attempt, including fallback and connection probes, still reserves a shared platform slot. Daily quotas reset at 00:00 UTC. Short cooldowns avoid hammering a temporarily unavailable provider on the same Worker instance. Failed attempts don't publish, replace the draft, or substitute a starter.
