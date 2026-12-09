# How the launch works

The owner delegates an outcome. Claude decides how to position the collection, what to charge, how to describe it and what additional preparation will help. The application decides when work may run, what approval means and whether another order can be accepted.

## Three kinds of state

| Question | Where to look | Example |
| --- | --- | --- |
| What have we agreed? | Current brief, details and retained product photos. Get started snapshots the brief and details. | One commission at a time. A sweater takes 15 hours. |
| What exists right now? | Assets, shop availability and the order record. | The shop is open and the simulated campaign is running. |
| What needs doing? | Tasks, dependencies, results and conversations. | The post needs approval. The shop copy can already be drafted. |

The brief is a living document. Its view combines editable business terms, cumulative production notes, photos, launch approach and approved identity. A proposed name belongs to the brand until approved. Current availability and order details come from business records. Copying those into a prose brief would create two sources that can disagree. Conversation history retains earlier exchanges. There is no full revision history for every field.

Before launch, a material edit pauses new work. In-flight drafts can finish against the approved snapshot. Restore that agreement or start a separate plan with the edited brief. Replanning archives the old plan and assets together. An open shop keeps its approved terms even when the working brief changes. Automatically reconciling later edits across existing assets remains an open problem.

## State machines and the dependency graph

The system already has several small state machines. A task can wait, become ready, run, finish or need a retry. A brand moves from proposed to approved. A shop moves from preview to open to full. These can change independently. A single global sequence would force unrelated work to wait.

[launchPhase](src/launch.js) derives a human-readable phase from these facts. It is a summary. The transition checks live in the server actions and scheduler.

| Trigger | Guard | Committed effect |
| --- | --- | --- |
| Get started | Brief exists and no active plan | Save the agreement and prepare the launch graph |
| Work becomes ready | Prerequisites complete, brief current, no existing run or failure | Claim the task before starting its model call or simulation |
| Brand approval | Proposed identity available | Freeze the identity and release setup work |
| Launch approval | Shop, accounts, campaign and packaging ready | Simulate the approved operations, then open the demo checkout |
| Order arrives | Shop open, valid piece and size, slot free | Save order, close availability, pause campaign, create knitting and reply tasks in one version-checked write |
| Maker finishes knitting | Active knitting task | Bring forward packing |
| Hypothetical change | Live model available | Return proposed consequences to the caller. No writes. |

### Trace one action in the code

1. [workspace.jsx](src/workspace.jsx) opens a task. [studio.jsx](src/studio.jsx) renders the brand, launch approval and asset views. A review button sends an explicit finish action. A chat reply alone cannot approve.
2. [api.js](src/api.js) checks the owner session and saved version. The buyer route separately exposes only the approved storefront fields and selected photos.
3. [planning.js](src/planning.js) checks dependencies and delegates the transition to [launch.js](src/launch.js). The existing scheduler starts eligible tasks together. Each result merges into the latest SQLite row after checking the plan and run identity.
4. [home.js](src/home.js) ranks ready work by immediate unlocks. The client polls for changes. The activity history records milestones for inspection. The saved current state is authoritative.

The launch graph includes fixed operations to make the experience repeatable. Claude can add independent preparation and attach it as an input to the collection, shop, packaging or campaign. A generated identity combines a name, palette, lettering and a selected vector motif. A shared storefront renders the generated offer and copy. External setup is modeled with timed transitions and persistent simulated assets. The separate open planner lets Claude choose the entire task graph.

## Storefront design

The site task sends Claude the public brand and catalog fields. [shop-design.js](src/shop-design.js) checks the returned composition and supplies defaults for older shops or a failed design request. The response can choose a cover, featured product, image treatment, display type, collection layout, and studio note placement. The coastal photograph is available only with the example cream sweater. Other shops use their own product photography.

[boutique.jsx](src/boutique.jsx) renders the same design for the embedded preview, full-screen preview and buyer page. Generated text is rendered as text. The original product index follows the piece even if the featured piece appears first. The order endpoint still validates availability and pricing comes from the saved collection.

## What this tests

The first order is a real event inside the demo. Capacity enforcement is deterministic. Claude drafts the customer response. The broader ability to notice unfamiliar consequences and execute a revised plan over days remains a hypothesis. Explore a change isolates that judgment so a surprising suggestion cannot corrupt the walkthrough.

For a real service, persist jobs and retries outside the Node process, give external operations idempotency keys and receipts, version approvals against exact asset revisions, and reconcile actual provider state. The prototype stores one JSON snapshot per run, polls it and keeps compressed photos there. Split media and operational records before scaling. A server restart can interrupt work and require a retry.
