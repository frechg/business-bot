export const fields = {
  title: "Business",
  offer: "What you offer",
  objective: "First objective",
  goal: "Longer-term goal",
  limits: "Time and capacity",
  owner: "Your part",
  claude: "Claude’s part",
  approval: "Ask first",
};
export const ideas = {
  studio: {
    title: "A knitwear studio",
    offer: "Hand-knit sweaters, made to order in small quantities.",
    objective: "Get my first sweater order",
    goal: "Earn an extra $500 a month doing something I enjoy.",
    limits: "Ten hours a week. One open commission at a time.",
    owner: "Design, photograph, knit and pack each piece.",
    claude: "Look after the shop, marketing and customer service.",
    approval: "Ask before publishing, contacting customers or spending money.",
  },
  lessons: {
    title: "Knitting lessons",
    offer:
      "Friendly one-to-one lessons for people picking up needles for the first time.",
    objective: "Book my first paying student",
    goal: "Build a small group of returning students.",
    limits: "Saturday mornings only. Start with one local student.",
    owner: "Teach each lesson and choose the projects.",
    claude: "Help find students, prepare materials and coordinate bookings.",
    approval:
      "Ask before publishing, confirming appointments or spending money.",
  },
};
export const blocked = (t, tasks) =>
  tasks.filter((x) => t.dependsOn.includes(x.id) && !x.done);
// Allow a planning request to finish and persist before offering a retry.
export const planTimeout = 180000;
export const planExpired = (stamp) =>
  stamp && Date.now() - stamp > planTimeout + 15000;
export const expired = (stamp) => stamp && Date.now() - stamp > 100000;
export function status(t, tasks) {
  if (t.done) return "Done";
  if (blocked(t, tasks).length) return "Waiting";
  if (t.output) return "For review";
  if (t.error || expired(t.running)) return "Retry";
  if (t.running) return "Drafting";
  return "Ready";
}
