// Brevity belongs in prompts and previews. Keep valid model text intact.
export function requiredText(value) {
  if (typeof value !== "string" || !value.trim()) throw Error("Invalid data");
  return value.trim();
}

export const requiredObject = (properties) => ({
  type: "object",
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});
export const textField = { type: "string" };
export const brandSchema = requiredObject({
  name: textField,
  tagline: textField,
  story: textField,
  ink: textField,
  paper: textField,
  accent: textField,
  style: { type: "string", enum: ["serif", "sans"] },
  mark: { type: "string", enum: ["loop", "star", "ridge"] },
});
