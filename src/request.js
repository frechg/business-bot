// A proxy can return an HTML error even when the app always sends JSON.
// Never replay a write here. It may already have been saved.
export async function request(endpoint, data) {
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
    throw Error(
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
    throw Error(
      "The demo didn’t return a usable response (HTTP " +
        response.status +
        "). Check the latest activity before trying again.",
    );
  }
  if (!response.ok) throw Error(result?.error || "Please try again.");
  return result;
}
