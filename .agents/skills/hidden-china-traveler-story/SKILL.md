---
name: hidden-china-traveler-story
description: Produce truthful bilingual Hidden China Travel customer stories from completed trips, exported chats, authorized customer feedback, actual itinerary and original photography; implement them in the existing Travel Journal architecture.
---

# Traveler Story workflow

## Goal
Create credible first-party editorial stories that explain how real travelers planned and experienced Yunnan, not generic travel guides, invented first-person diaries, or disguised promotional reviews.

## Inputs and evidence
- Read the complete relevant WhatsApp/WeChat/email conversation and final itinerary, including later feedback and complaints.
- Establish dates, route, traveler group, actual service scope, guide/driver role, travel preferences, confirmed changes, and supported outcomes. Distinguish proposed activities from actual visits.
- Map claims to private evidence. Do not commit source transcripts, passport details, phone numbers, payment or reservation links, hotel/flight details that identify customers, or screenshots containing personal identifiers.
- Obtain explicit publication permission for names, original messages, identifiable photos and minors (guardian consent). If uncertain, ask or omit; do not publish.
- Confirm when reviews were received relative to any complaints. Never present earlier feedback as a post-trip endorsement if it preceded the end. Preserve the full original wording, including grammar, emoji and punctuation. Clearly mark translated excerpts.
- Include material service shortcomings in balanced language and describe only improvements actually confirmed by the operator. Do not invent apology acceptance, compensation or resolution.
- Historical trip contracts belong to their actual contracting agency. Do not attribute old operations to the current licensed operator.

## Editorial approach
Choose a story angle from actual evidence: e.g. independence with local support, comfort-led route design, flexible private driving, or an on-trip problem handled by the local team. Open with a supported concrete event. Use Joy's editorial perspective when approved, never impersonate the traveler. Show the trip snapshot, relevant planning trade-offs, service details and human moments with original quotations. Avoid invented feelings or scenery and repetitive promotional language. No arbitrary word-count target. Make customer trust the first objective; SEO and conversion second.

## Media
Use authorized real photos and screenshots only. Choose one strong group or travel photo; keep faces intact on mobile. Crop interface headers, contact details, unrelated people and sensitive messages. Use irreversible opaque redaction, remove metadata, and inspect each exported image. Original screenshot excerpts should be labeled as excerpts; full original review text must remain accessible in server-rendered HTML. Convert to WebP under 500 KB per file and store in public/assets/traveler-stories/<story-key>/. Never upload raw private source material.

## Website implementation
Read AGENTS.md and PROJECT.md before editing; use existing src/lib/travel-journals.ts, src/lib/travel-journals-zh.ts, TravelJournalPage, and [lang]/traveler-stories routes. Keep bilingual versions in sync, add the featured journal when appropriate, preserve existing layout and shared design tokens. Use evidence/review blocks and native accessible details for long reviews. Verify images, alt text, metadata, canonical, hreflang, sitemap, language switcher, Article/Breadcrumb schema and CTA. No fabricated review rating, verification label or aggregate stars. Link relevant product, country guide and brand pages contextually without duplicating full articles. For Markdown posts respect the frontmatter FAQ single-source rule.

## Release
Create a feature branch. Run the repository's image and FAQ checks, affected lint, TypeScript and build; inspect desktop/mobile layout, review expansion, links and all images in preview. Open a PR, record asset upload status and any unresolved issues. Do not merge to production before required media and checks pass and release approval is obtained. Never claim a deployment or screenshot check without verified evidence.

## Site-wide story discovery
Add stable matching tags in both languages (country, services, styles, destinations) to the TravelJournal data. Use confirmed traveled destinations and delivered services only, not planned-but-cancelled visits. Reuse TravelerStoryCard, RelatedTravelerStories and TravelerStoryInline; the matching logic lives in src/lib/traveler-story-recommendations.ts. Country-specific guides require an exact country match; pages with no relevant story should render no story module. For similar product routes, state explicitly that the story is not a review of that exact package. Associate guest review excerpts with storySlug and optional storyFocus/storyAnchor in guest-reviews.ts, retaining original source and review timing. Never add fabricated star ratings. Use a real guest photo only where permission exists, with no text overlay across faces. Confirm that both locale routes are indexable and that archive/inline links resolve to the correct language.

## GEO evidence and publication metadata
For completed trips, add a short localized `evidenceSummary` describing confirmed delivered services and what the traveler arranged independently. Use `serviceLinks` for existing relevant product routes only. The template renders the summary in HTML and as Article `abstract`; keep the text consistent with the trip snapshot. Set `datePublished` only from the actual first public release (not the trip date), and localize `reviewByline` with the actual reviewer and feedback timing; omit when unknown. Keep client identities, consent and original wording protected. Do not link unrelated products or claim that structured data guarantees AI citations.
