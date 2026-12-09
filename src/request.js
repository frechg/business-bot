// A proxy can return an HTML error even when the app always sends JSON.
// Never replay a write here. It may already have been saved.
export async function request(endpoint, data) {
  if (data?.action !== "chat" || !globalThis.crypto?.randomUUID)
    return exchange(endpoint, data);
  const requestId = crypto.randomUUID();
  try {
    return await exchange(endpoint, { ...data, requestId });
  } catch (error) {
    // A dropped response may follow a successful save. Check the exact turn
    // before restoring the draft. Never repeat a potentially committed write.
    if (error.uncertain) {
      const current = await exchange(endpoint).catch(() => null);
      if (
        current?.workspace?.threads?.[data.thread]?.some(
          (m) => m.requestId === requestId,
        )
      )
        return current;
    }
    throw error;
  }
}
function uncertain(message) {
  return Object.assign(Error(message), { uncertain: true });
}
async function exchange(endpoint, data) {
  let response;
  try {
    response = await fetch(endpoint, {
      method: data ? "POST" : "GET",
      headers: {
        Accept: "application/json",
        ...(data && { "Content-Type": "application/json" }),
      },
      body: data ? JSON.stringify(data) : undefined,
    });
  } catch {
    throw uncertain(
      "Lost connection to the demo. Check your connection and the latest activity before trying again.",
    );
  }
  if (response.status === 413)
    throw Error(
      "That message is too large. Try a smaller photo or shorter message.",
    );
  let result;
  try {
    result = await response.json();
  } catch {
    throw uncertain(
      "The demo didn’t return a usable response (HTTP " +
        response.status +
        "). Check the latest activity before trying again.",
    );
  }
  if (!response.ok) throw Error(result?.error || "Please try again.");
  return result;
}
