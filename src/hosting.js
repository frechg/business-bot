import { createHash, timingSafeEqual, createHmac } from "node:crypto";

const digest = (value) => createHash("sha256").update(value).digest();
const matches = (a, b) => timingSafeEqual(digest(a), digest(b));

// A reviewer can start independent demos. The owner cookie still selects
// exactly one private run. Shop links confer neither permission.
export function reviewerAccess(invite) {
  if (!/^[A-Za-z0-9_+/=-]{32,128}$/.test(invite || ""))
    throw Error(
      "Set DEMO_INVITE to a random base64 or URL-safe value of 32–128 characters.",
    );
  const ticket = createHmac("sha256", invite)
    .update("reviewer-v1")
    .digest("hex");
  return {
    allowed(cookie = "") {
      return matches(
        cookie.match(/(?:^|;\s*)__Host-review=([a-f0-9]{64})(?:;|$)/)?.[1] ||
          "",
        ticket,
      );
    },
    exchange(value) {
      return matches(value, invite)
        ? "__Host-review=" +
            ticket +
            "; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000"
        : null;
    },
  };
}

// Fragments stay out of HTTP access logs. Remove the invitation from the
// address bar before loading the app or opening any outgoing links.
export const entryScript = `<script type="module">
addEventListener("hashchange",()=>{if(location.hash.startsWith("#invite="))location.reload()});
const invite = location.hash.startsWith("#invite=") ? location.hash.slice(8) : null;
if (invite !== null) {
  history.replaceState(null,"",location.pathname+location.search);
  try {
    const response = await fetch("/access",{method:"POST",headers:{"Content-Type":"text/plain"},body:decodeURIComponent(invite)});
    if(!response.ok) throw Error();
    location.reload();
  } catch {
    document.getElementById("app").textContent="This invitation could not be opened. Please check the full link or request a new one.";
  }
} else {
  const script=document.createElement("script");script.src="/app.js";document.body.append(script);
}
</script>`;
