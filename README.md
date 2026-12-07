# Business delegation prototype

A mobile web experiment in delegating a small business. The owner chooses the work she wants to keep. The first order shows whether the shop respects that agreement.

Use Node 22.16+ and run `npm ci`, then `npm run dev`. Open http://127.0.0.1:4317. Set ANTHROPIC_API_KEY in a local .env for live generation. ANTHROPIC_MODEL optionally overrides the default. Without a key the app uses labeled samples. Never commit .env or the SQLite database.

Use the same hostname throughout to retain the owner cookie.

## Brief to Work at /

1. Choose a sweater studio or knitting lessons. The discovery card is reserved for later. Revise the brief through conversation with Claude. The pinned card opens the brief while the composer stays in place. State a decision in brief chat to update the affected fields, or explicitly request a brief change from another chat. A saved change lists the updated fields.
2. Get started approves the current brief. Claude proposes tasks, owners, dependencies and completion criteria. Home shows the first objective, customer and order counts, and a short update. Tap a heading or count for the full list. The top card opens your task conversation or Claude’s task details. Extra card edges indicate more work in the stack. Claude’s star turns while drafts run, unless reduced motion is enabled.
3. Tap a ready owner task to open its conversation. Claude asks one focused question. Reply, then tap Mark complete. The app saves the outcome and releases dependent work. Reopen the task to read the exchange. Claude can finish internal decisions and writing independently. Look under Handled by Claude to inspect them. External operations are proposals only.
4. Business contains the latest brief and tasks with drafts or results. The bottom composer opens the main, task or brief conversation depending on location. A photo is compressed and sent for one turn only. Dictation depends on browser support and microphone permission.
5. Use the top-left menu to make a new plan from the current brief and its conversation. Previous plans retain their own tasks and chats. Switch back from the same menu or download the active brief and tasks as JSON. Reset leaves both the planner and Marlow run in this browser. For simultaneous comparisons use separate browser profiles. Editing the brief after launch leaves the existing plan intact and pauses automatic drafts while it differs from the approved version.

Live planning requests structured task data from Claude. The app checks required fields, distinct task IDs and dependencies before starting work. If planning fails, Try again reuses the saved brief.

API mode uses credits for chat, planning and drafts. For a predictable walkthrough, select the example plan in settings before starting. Without a key, the brief is read-only. Example owner conversations use prepared questions and save typed answers locally. Other chats require the API. Example plans do not adapt to edits. The settings switch affects planning and drafts only.

To record an order or lesson booking, tell Claude in live chat who ordered what and tap the confirmation button. Counts include confirmed entries across plans in this demo. Matching names are grouped ignoring case, so use distinct nicknames. Recording an order does not take payment, update tasks or sync with the separate Marlow checkout.

## Original Marlow checkout at /studio

The existing two-person shop is accessible from the menu. It uses its own fixed brief and workflow within the same demo record. Generated planning tasks are not wired to the shop yet.

### Demo and sketch frames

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

Run `npm test` and `npm run build`. With Playwright Chromium installed, run `ANTHROPIC_API_KEY="" PORT=4319 npm run dev` and then `node tests/workspace.mjs` for the mobile sample flow. Use `TEST_URL=http://127.0.0.1:4319 npm run e2e` for sample checkout. For a live task conversation and delegation experiment run `TEST_URL=http://localhost:4318 node tests/delegation-live.mjs` against the API-enabled preview. It uses credits and assumes the generated knitwear plan includes a ready owner task. For a live brief and planning check, point `TEST_URL` at an API-enabled server and run `node tests/planner-live.mjs`.

With the original demo server on 4317, node tests/live.mjs exercises separate buyer and owner requests, publication, duplicate rejection and a rush reply. It uses credits in API mode. npm run e2e requires Playwright Chromium. The server binds locally. Before public hosting add access controls, generation budgets, persistent storage and link revocation. A production worker needs durable jobs, retries, reconciliation and explicit escalation on ambiguous commitments.
