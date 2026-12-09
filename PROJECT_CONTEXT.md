# Business delegation prototype · Product intent and decisions

Read this alongside README.md for the runnable flow. This records the thinking behind the first prototype. Later decisions from Galen take precedence. Keep this document current when the product direction changes.

## The question

> What product would people love to use that is just barely impossible to build today?

Galen's starting point was the gap between what an agent can do and what a person knows how to delegate. His own experience with coding agents made this tangible. Several threads can make progress while the person directing them loses track of what changed, what terms mean and which assumptions are becoming expensive to undo. Streaming more tool calls makes this harder. Asking people to write a perfect specification up front shifts a great deal of work onto them.

One design response is to give the person a persistent place to understand, influence and benefit from work that continues while they are away. They can inspect the actual thing being made, change direction in context and see consequential decisions at the right time.

## Why a tiny business?

> Having a capability and not knowing how to use it is basically the same as not having the capability.

Consider all the attention paid to the first one-person billion-dollar company. Galen's question was about the people who would love to earn an additional $1,000 a month doing something they enjoy. That figure expresses an ambition. It is neither a market estimate nor an earnings promise.

The inspiration was watching someone enjoy tending a virtual farm and selling clothes online. Could the same small, satisfying visits help someone tend something real that they own? Someone who loves knitting might never start a business if doing so means learning merchandising, finding buyers, managing deadlines and answering messages every evening.

A marketplace can already host the listings. The harder questions start before someone even thinks of themselves as a founder. What could I offer? Would this fit my life? Which parts would I enjoy doing every week? Who takes responsibility for the rest? In a real version Claude might choose an existing marketplace. A custom storefront gives the prototype a tangible result and a buyer we can invite into the experience.

**The owner defines the role they want. Claude infers the remaining work, takes responsibility within agreed limits and comes back for decisions that belong to the owner.** Physical work, exceptions and external commitments still need an accountable person. The owner retains control of what is made, the pace and the business itself.

## The capability bet

Within twelve months, better reliability on long, interdependent tasks combined with lower inference costs could make ongoing, bounded operational help economical for very small businesses. Useful model gains include retaining intent across interruptions, recognizing changed circumstances, using multiple tools, verifying results, recovering from errors and knowing when to ask. Cheap retries and independent checks matter when a business earns only a few hundred dollars.

Think in three durations. A project over days might get the shop open. An outcome over weeks might find paying customers within a time and spend budget. An ongoing responsibility might keep demand, promises and production capacity in balance indefinitely. A durable service can sleep between events.

The critical threshold is when the supervision, rework and cost needed to delegate become small enough that someone actually starts and keeps the business. Test this with a week of changing orders and deadlines. Count missed commitments, unnecessary interruptions, owner minutes and total cost per successfully handled order. Compare with a simpler workflow. Do not equate benchmark human task duration with unattended elapsed runtime. Verify primary sources before quoting forecasts.

Why Anthropic is a hypothesis worth testing. Claude could help people discover an opportunity, then stay involved across tools as their business develops. Model judgment, explicit permissions and trustworthy escalation all matter here. Existing business software and marketplaces are potential partners. The hard commercial questions are customer acquisition, willingness to pay and margin at low sales volume. Revenue-linked pricing and subscriptions remain open ideas.

## Design decisions

- **Discovery precedes this demo.** Imagine Claude drawing on what the person chooses to share about skills, interests, time and goals. It proposes a business and checks for fit. Start the playable prototype when that conversation has produced a brief.
- **The living brief is an agreement.** Capture desired outcome, role, constraints, approvals and evidence of success. Claude can propose how to verify progress. In the full product a change should identify affected promises and update downstream work. The original Marlow checkout uses a fixed brief. In the current prototype the owner revises the brief through conversation. The brief itself is a readable record of the agreement.
- **Work is home.** Galen calls the recurring activity “tending.” On return, a person should recognize their business, see what changed and know whether they need to act. Show the storefront, product, order or message itself. Chat can be invoked on a specific item. Avoid making someone reconstruct state from a transcript.
- **Make the handoff visible.** Starting should feel like the business begins moving. Keep visual continuity. Reveal independent work, then bring decisions forward as they become ready. Show dependencies honestly. Let completed work recede. Avoid artificial progress percentages and prolonged theatrical waiting.
- **Keep it personal.** A maker should recognize her own taste and products. Names, colors, type, photos, prices, income goal and current UI are provisional. The one-slot rule matters because it changes what happens later.
- **Design for the domain.** A maker needs commissions and photos. A neighborhood lawn service might need routes and recurring bookings. Start with one excellent experience. A general interface or multiple verticals can wait.

## Interview access

Galen submitted the existing Render root URL to interviewers. It must open directly in a fresh browser with live Claude and a separate owner session. Keep the same URL and persistent data. Galen accepts public API usage costs for this demo and wants no invitation or spending limit during interviews.

## Current direction · Taking initiative through the first order

Galen wants the owner to feel that Claude has taken on the work that would have kept them from starting. Before Get started, shape the operating brief together and gather enough information to make visible progress in parallel. Let the owner start with examples. A satisfying first request is to review an identity Claude has already made.

Let the owner change an approved palette directly in brand chat, including after a sale. The shared demo shop reads the same colors. Keep the approved name, accounts and launch gate intact. The prototype has no general revision queue. Claude should describe only changes it can actually make.

The storefront should feel like an independent label that Claude built for this maker. Give Claude creative choices over layout, photography, lettering and copy while the app owns checkout and product facts. A failed design request should leave the shop usable. The earlier Marlow experiment gave Claude the entire HTML page. The launch journey uses a structured design so uploaded photos, capacity and later palette changes keep working.

Business collects things the owner would otherwise manage in separate services. Keep task documents in Work. Let the owner see the brand, collection, shop, domain, accounts, campaign and packaging accumulate. Explain simulated operations together in settings and at launch. Tell buyers what placing a test order does at checkout. Keep repeated disclaimers off the dashboard, assets and individual tasks. Protect the moment when the first order arrives and the owner gets to do what they wanted to do all along.

The knitwear launch uses a constrained dependency graph, model-generated decisions and supporting work, and explicit approval transitions. The brief grows through chat. Keep prompts and mobile previews concise. Save valid prose in full, including long task drafts and owner decisions. Length alone should never invalidate otherwise usable work. When retrying a knitwear task, Claude also receives recent messages from that task so the owner can supply missing facts in context. Private preparation can flag unknown measurements and must never invent them. Keep business facts and permissions distinct from operational state. The experimental response to an arbitrary change is a read-only preview. See ARCHITECTURE.md for what runs. The earlier open planner and separate Marlow demo remain available for comparison.

## Earlier direction · Brief to Work

The first objective makes the owner's ambition actionable. For a maker it might be getting a first paying order. Opening a shop is one possible step. Preserve the distinction between the longer-term goal, operating agreement and observable first objective.

Start with two editable suggested briefs and a deferred discovery option. Selecting an idea opens a conversation sheet. The brief slides into view inside it, with the same composer. Get started approves the brief, closes the sheet and opens Work. The two persistent tabs are Work (what is happening and where the owner can help) and Business (the brief and accumulated outputs). Chat slides over the current view and hides the tabs. Its scope follows the business, task or brief.

Keep the brief card pinned above Get started while chatting. Clear decisions in brief chat should update the relevant fields and preserve unrelated constraints. Show which fields actually changed. Center the business title from the brief above both tabs. The top-left menu contains demo controls. Keep the earlier Marlow checkout out of the reviewer experience so the focus stays on the current launch journey. Retain direct access at `/studio` for comparison. Only the selected tab icon has a pill. Work reveals the first objective with the tasks when planning finishes. Business shows just the asset grid.

Use the star logo on its own. The prototype has no product name for now.

Returning to Home should feel rewarding even when the owner has nothing to do. Give them a familiar place and a reason to look again. A shallow photo banner carries the objective. Customer and order counts and one quiet update show what has changed. Keep the heading and count inside the front card of each stack. A horizontal divider separates two tap targets. The header opens the list. The body opens the featured task directly, so an owner can answer Claude in one tap. Highlight only actionable owner work. For this prototype, rank ready tasks by how many other tasks they immediately unlock, breaking ties in plan order. Claude shows active work first. Completed work stays in the lists. Motion on Claude’s card means work is underway. The starter photos and chat-confirmed orders are prototype choices. There is no connected order feed. Watch whether the owner feels attached to the business as it changes.

Let Claude propose tasks before choosing an execution taxonomy. There is no application task count or draft quota. Observe what it actually delegates, which dependencies are necessary, what could run together and how choices change the plan. In one early run the only initial task belonged to the maker. Claude deferred channel selection until copy approval. Keep these findings visible when judging the plan. Avoid silently manufacturing activity. Decide later which actions to implement and how to clearly simulate others.

Implementation in src/briefs.js, src/planning.js and src/workspace.jsx. One SQLite run contains the editable brief, approved snapshot, plan, outputs and scoped threads. Chat sees shared facts, summarized task state and its recent thread. The owner should feel invited to contribute something only they can provide. Ready owner tasks open directly into a persistent conversation with one concrete question. Mark complete saves the cumulative answer for downstream work. No separate form or second write-up. Task notes capture decisions and corrections. There is no general memory extraction or automatic replanning.

Claude owns reversible decisions inside the brief. Choosing a channel is an internal decision. Publishing a listing or spending money still requires the appropriate authority. In new plans the planner identifies private text deliverables and the worker reports whether each is finished. Only when both agree can the server mark the task handled and release dependents. This is model judgment about private work and can be wrong. No external action runs. Keep results inspectable. Draft calls run independently on the Node server with version-checked merges. The menu can generate a fresh plan from the same brief and restore previous plans. Existing plans retain their assignments. Jobs can be interrupted by a restart and retried. They can prepare text, never perform external work. This is a local experiment.

The original Marlow buyer loop remains available separately at /studio while the plan experiment is open-ended. Connecting a generated plan to that consequential buyer event remains important. The following notes describe that earlier walkthrough and its constraints.

## The original Marlow demo in one breath

Move from “That's my business” to “I just need to knit.”

1. Read the agreement. Ten hours a week, one open commission, approvals before publishing or spending. The $500 monthly aspiration in the sample still needs a credible margin and capacity plan.
2. Tap Start my business. Work appears. Pick sample sweater photos and approve one prepared Marlow identity in either order. The second action unlocks generation.
3. Claude designs the actual responsive storefront in HTML and CSS and drafts the launch post. Galen explicitly chose model-designed pages. An earlier template-only proposal is obsolete. Keep checkout, authoritative product facts and permissions under application control.
4. Inspect the result. Ask for a change in ordinary language and see its effect. Launch only with approval. The post remains a draft.
5. A second person chooses a real item and size and gives a nickname on the demo shop. Return to the owner view. The next task is specific, for example “Knit a cream sweater for Wayne.” The shop closes commissions automatically. The original agreement has survived contact with a customer.
6. Optionally simulate a second rush request. Show the proposed reply and why capacity matters. No message goes out.

**The first sale is the ending to protect.** If the opening looks like a website generator, spend more of the demo after launch. Stay with the same maker. The broader vision can be illustrated with one later scene.

## What is real in Marlow

React, esbuild, Node and SQLite. No general agent framework. See src/app.jsx for Work and review sheets, src/catalog.js for facts and prompts, src/api.js for transitions, src/store.js for generated content isolation and local.mjs for the server. The owner cookie and shop ID serve different purposes. Version checks guard competing orders. Polling updates the owner view. Launch exposes a route on the current host. Localhost links work on that computer only.

The brief, brand, images, timing and incoming inquiry are prepared. Live Claude calls generate the page, campaign, revision and reply when configured. Samples are labeled. Orders persist. Capacity enforcement is deterministic. No payments, ads, outbound communication, real browser operations or multi-day autonomous execution occur. This is an interaction prototype. It does not establish model readiness.

## Earlier Marlow priorities

1. Let Galen use the current build. Capture his reactions before redesigning. Look closely at the transition into Work, whether the shop feels personally owned, and whether the first order lands emotionally.
2. Verify the full mobile loop and deployment early. Two independent sessions, both approval orders, a revision, refresh, competing buyers, failed generation and reset. Check generated prices, product labels, availability and checkout controls. Preserve the last good draft. Protect paid calls and owner data before exposing a hosted demo.
3. If the capability still feels abstract, sketch an established business interrupted by a change. “I'm away next week.” Show which existing promise is at risk, how future availability and promotion change, and the one decision requiring the maker. Label speculative screens. A robot fleet, other verticals, onboarding build, banking, formation, real ads and a general autonomous runtime all expand scope.
4. For production, discuss durable jobs, event triggers, permission checks, idempotent writes, verification, budget limits, recovery, audit history and escalation. Keep hard limits in software. Test whether new model judgment actually reduces supervision across unfamiliar cases.

Preserve the pace of a small design experiment. Make narrow, reversible changes. Commit meaningful increments and report exactly what was tested.
