export function wrapPromptData(tag, text) {
  const safeTag = String(tag).replace(/[^a-z0-9_-]/giu, "");
  if (!safeTag) {
    throw new Error("Prompt data tag must contain letters, numbers, _ or -.");
  }

  const safeText = String(text ?? "").replace(
    new RegExp(`</${safeTag}>`, "giu"),
    ""
  );

  return `<${safeTag}>\n${safeText}\n</${safeTag}>`;
}
