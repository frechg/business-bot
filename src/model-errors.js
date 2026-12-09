// Log only fixed categories and numeric status codes, never prompts or model output.
export function modelFailure(operation, e) {
  let reason = "interrupted",
    message = "The request was interrupted.";
  if (e.name === "TimeoutError") {
    reason = "timeout";
    message = "Claude took too long to respond.";
  } else if (Number.isInteger(e.status)) {
    reason = "HTTP " + e.status;
    message =
      e.status === 429
        ? "Claude is handling too many requests. Wait a minute before retrying."
        : "Claude couldn’t process the request (HTTP " + e.status + ").";
  } else if (e.code === "truncated" || e.code === "tooLong") {
    reason = "too long";
    message = "Claude’s answer was too long. Ask for a shorter version.";
  } else if (
    e instanceof SyntaxError ||
    ["Invalid data", "Invalid collection", "Invalid price"].includes(e.message)
  ) {
    reason = "invalid output";
    message =
      "Claude’s answer was missing required details or had an unexpected format.";
  }
  console.warn(operation + " failed (" + reason + ")");
  return message;
}
