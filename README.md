# Business delegation prototype

A mobile web experiment in delegating a small business. The owner chooses the work she wants to keep. The first order shows whether the shop respects that agreement.

Use Node 22.16+ and run `npm ci`, then `npm run dev`. Open http://127.0.0.1:4317. Set ANTHROPIC_API_KEY in a local .env for live generation. ANTHROPIC_MODEL optionally overrides the default. Without a key the app uses labeled samples. Never commit .env or the SQLite database.

Use the same hostname throughout to retain the owner cookie.

## Independent knitwear launch at /

Choose **A knitwear studio** in a fresh browser. From an older plan, use **Menu → Try the knitwear launch**. The old plan is preserved under Previous plans. Switching away from an open shop suspends its link until you restore it.

1. Review the brief in chat. In live mode try “My cream crewneck takes 15 hours and $42 of yarn. I like forest green.” Share a product photo or use the examples. Open the pinned brief to inspect the saved details. Get started accepts the brief.
2. Watch independent work start. Tap the highlighted brand review when it arrives. In live mode ask for a change in that task’s chat. Approving the identity releases the domain, account and creative work. You can still change colors in Business → Brand chat, even after launch. The brand and shop share the palette. Campaign and packaging text stay as drafted.
3. Explore Business. Each tile represents something the owner can revisit. Internal drafts remain in Work. Tap either card header for all tasks and retry any interrupted step there.
4. Review the actual shop, launch copy and packaging. Approval opens a demo shop on this server. The domain, accounts, packaging purchase, social post, ad campaign and payment setup are simulations. No external publishing, spend, payment or shipping occurs.
5. Open the shop link in another tab, choose a piece and place a demo order with a nickname. Return to Home. One order fills capacity, pauses the simulated campaign and gives the maker a knitting task. Orders shows the unsent confirmation once ready.
6. Open the menu for the activity history. With API access, **Explore a change** lets you try “I can’t knit for two weeks.” The preview reads current commitments and suggests changes without applying them.

Live mode uses Claude for decisions, optional supporting tasks, copy, pricing and identity choices. The launch sequence has explicit milestones. Claude also chooses the storefront composition, featured piece, typography and studio copy. Open **View full website** in the shop asset or launch review. The same responsive renderer powers the preview and buyer link. Existing shops and failed design requests use a default composition. Checkout, prices and availability remain under app control. Without an API key the launch uses example content. The fixed example option also allows a predictable plan with live chat available when configured.

Use demo data. Photos sent to the initial knitwear brief are stored in the server database. Selected photos, product details and branding become visible to anyone with the approved shop link. Live calls send relevant business information and chat input to Claude. Reset changes the owner session and leaves old runs in SQLite. Keep the hosted demo invitation private. Use fictional customers and photos you have permission to share.

See [How the launch works](ARCHITECTURE.md) for state transitions and boundaries. Run `npm run build` and `npm test`. With a server running, set TEST_URL to its origin and run `node tests/launch.mjs` for the sample walkthrough or `LIVE=1 node tests/launch.mjs` for the paid model walkthrough. Use a keyless server for the sample tests.

## Earlier open planning experiment

Choose lessons or open /?planner=1 in a fresh session for the earlier free-form planner. The following controls apply to that experiment.


1. Choose a sweater studio or knitting lessons. The discovery card is reserved for later. Revise the brief through conversation with Claude. The pinned card opens the brief while the composer stays in place. State a decision in brief chat to update the affected fields, or explicitly request a brief change from another chat. A saved change lists the updated fields.
2. Get started approves the current brief. Claude proposes tasks, owners, dependencies and completion criteria. Home shows the first objective, customer and order counts, and a short update. Tap a heading or count for the full list. The top card opens your task conversation or Claude’s task details. Extra card edges indicate more work in the stack. Claude’s star turns while drafts run, unless reduced motion is enabled.
3. Tap a ready owner task to open its conversation. Claude asks one focused question. Reply, then tap Mark complete. The app saves the outcome and releases dependent work. Reopen the task to read the exchange. Claude can finish internal decisions and writing independently. Look under Handled by Claude to inspect them. External operations are proposals only.
4. Business contains the latest brief. Drafts and results stay with their tasks. The bottom composer opens the main, task or brief conversation depending on location. A photo is compressed and sent for one turn only. Dictation depends on browser support and microphone permission.
5. Use the top-left menu to make a new plan from the current brief and its conversation. Previous plans retain their own tasks and chats. Switch back from the same menu or download the active brief and tasks as JSON. Reset leaves both the planner and Marlow run in this browser. For simultaneous comparisons use separate browser profiles. Editing the brief after launch leaves the existing plan intact and pauses automatic drafts while it differs from the approved version.

Live planning requests structured task data from Claude. The app checks required fields, distinct task IDs and dependencies before starting work. If planning fails, Try again reuses the saved brief.

API mode uses credits for chat, planning and drafts. For a predictable walkthrough, select the example plan in settings before starting. Without a key, the brief is read-only. Example owner conversations use prepared questions and save typed answers locally. Other chats require the API. Example plans do not adapt to edits. The settings switch affects planning and drafts only.

To record an order or lesson booking, tell Claude in live chat who ordered what and tap the confirmation button. Counts include confirmed entries across plans in this demo. Matching names are grouped ignoring case, so use distinct nicknames. Recording an order does not take payment, update tasks or sync with the separate Marlow checkout.

## Original Marlow checkout at /studio

Open `/studio` directly to revisit this earlier demo. It is hidden from the reviewer menu. It uses its own fixed brief and workflow within the same demo record. Generated planning tasks are not wired to the shop yet.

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

With the original demo server on 4317, node tests/live.mjs exercises separate buyer and owner requests, publication, duplicate rejection and a rush reply. It uses credits in API mode. npm run e2e requires Playwright Chromium. The default server binds locally. For reviewer hosting see below. Before broad public access add per-user authentication, usage budgets and data deletion. A production worker needs durable jobs, retries, reconciliation and explicit escalation on ambiguous commitments.


## Reviewer hosting

Run one Render web service with a persistent disk. See [render.yaml](render.yaml) for the equivalent configuration when creating a new service. Do not create a second service for an existing deployment. Deploys are manual so the reviewed version stays stable.

- Store the Claude key in the service environment as `ANTHROPIC_API_KEY`. Without it the app uses examples. Never put secrets or reviewer links in Git.
- Render supplies the hostname and HTTPS. Hosted mode requires `DATABASE_PATH` on the mounted disk and a random `DEMO_INVITE`. The health endpoint is `/healthz`.
- Share the service origin followed by `/#invite=` and the URL-encoded invite value. The app exchanges the fragment for a secure browser cookie and removes it from the address bar. Copy the original invitation when sharing. Each fresh browser gets an independent owner session. Buyer links work separately without reviewer access.
- Anyone with the invitation can use live Claude at your expense. Rotate the invite and redeploy to revoke reviewer access. Existing buyer links remain active independently. Remove the service and disk when the review ends if the records are no longer needed. Keep a backup first if needed.
- For verification, set `TEST_URL` to the HTTPS origin and pass `DEMO_INVITE` through the environment. Run `node tests/hosted.mjs` and `LIVE=1 node tests/launch.mjs`. The latter uses Claude credits and places a fictional order in a fresh session.
