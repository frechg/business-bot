# Business Bot

A mobile web experiment in delegating a small business. The owner chooses the work she wants to keep. The first order shows whether the shop respects that agreement.

Use Node 22.16+ and run `npm ci`, then `npm run dev`. Open http://127.0.0.1:4317. Set ANTHROPIC_API_KEY in a local .env for live generation. ANTHROPIC_MODEL optionally overrides the default. Without a key the app uses labeled samples. Never commit .env or the SQLite database.

The preview in ANT Interview can reuse the existing key without copying it. From prototype-preview run `npm run build && node --env-file="$HOME/Projects/business-bot/.env" local.mjs`. Use the same hostname throughout to retain the owner cookie.

## Demo and sketch frames

1. **Brief.** The maker has ten hours a week and accepts one commission at a time. She keeps design, photography, knitting and packing. She approves publication and spend. The income goal is illustrative. At the sample prices, two orders would fall short of $500 even before costs.
2. **Start.** Tap Start my business. Disable the button during the save. Keep the header, return to the top and replace the brief with Work. Rows fade and rise over 380 ms with staggered starts through 390 ms. Respect reduced motion. Tap the studio name to revisit the brief.
3. **First decisions.** The maker can choose photos immediately. After 1.8 seconds the prepared brand moves from Claude’s work to For you. Open either sheet first. Approving Marlow changes the studio name. Selecting photos determines the catalog. Both decisions survive reload.
4. **Build.** The second decision triggers a real server-side Claude request for the entire HTML/CSS storefront and launch copy. Keep the tab open. Show dependencies and actual completion. A failure offers retry or an explicitly labeled sample.
5. **Review.** Scroll the sandboxed storefront, read the draft and optionally request a revision. Only Launch my shop makes the shop route available. Marketing stays unsent.
6. **Open.** Visit the shop in another tab on the same computer. Choose a sweater, size and nickname. Place a demo order. No charge, shipment or external account.
7. **Return.** Within a polling interval the owner sees one concrete knitting task. The server checks the saved version when accepting an order so two buyers cannot take the same slot. Further orders close automatically.
8. **Exception.** Simulate a rush inquiry. Claude drafts a reply respecting the limit. No message is sent. Reset via the ellipsis to start another run. Old demo links persist.

## What the demo establishes

The workflow, brand, photos and incoming inquiry are prepared. Claude generates the shop, revisions, marketing copy and reply in API mode. The app enforces capacity. This demonstrates the experience of delegated responsibility. Sustained reliability across independent tools remains the prediction to defend.

For a future-state sketch, show the owner taking next week off. Preserve existing promises, pause promotion, change availability and flag the one customer who needs a decision. Show what changed and why. Measure how often the owner must intervene, cost per fulfilled order and broken commitments.

## Verification and deployment

With the server running, node tests/live.mjs exercises separate buyer and owner requests, publication, duplicate rejection and a rush reply. It uses credits in API mode. npm run e2e requires Playwright Chromium. The server binds locally. Before public hosting add access controls, generation budgets, persistent storage and link revocation. A production worker needs durable jobs, retries, reconciliation and explicit escalation on ambiguous commitments.
