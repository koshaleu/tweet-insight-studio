import type { ContentClassification, NormalizedPost } from "./types";

export const HOOK_TYPES = [
  "Question",
  "Contrarian claim",
  "Warning",
  "Tactical advice",
  "List",
  "Announcement",
  "Personal story",
  "Observation",
] as const;

export const FORMAT_TYPES = [
  "Short text",
  "Long text",
  "List",
  "Question",
  "Image post",
  "Quote post",
  "Announcement",
] as const;

export const CONTENT_JOBS = [
  "Trigger debate",
  "Give tactical advice",
  "Warn about mistake",
  "Make people feel smart",
  "Signal authority",
  "Challenge common belief",
  "Explain behavior",
  "Reference / other",
] as const;

export function classifyContent(
  p: Pick<NormalizedPost, "text" | "text_length" | "has_media" | "is_quote_status">,
): ContentClassification {
  const t = p.text || "";

  // formatType
  let formatType: string = "Short text";
  if (p.is_quote_status) formatType = "Quote post";
  else if (p.has_media) formatType = "Image post";
  else if (/^\s*\d+[\.\)]\s|\n\s*\d+[\.\)]\s/.test(t)) formatType = "List";
  else if (/\?\s*$/m.test(t) && p.text_length < 280) formatType = "Question";
  else if (p.text_length < 120) formatType = "Short text";
  else if (p.text_length > 500) formatType = "Long text";
  else if (/^(announcing|introducing|launching|today we|new:)/i.test(t.trim())) formatType = "Announcement";

  // hookType
  let hookType = "Observation";
  if (/\?/.test(t)) hookType = "Question";
  if (/(should|shouldn't|never|always|wrong|mistake|stop\s+\w+ing)/i.test(t))
    hookType = "Contrarian claim";
  if (/(warning|don't|avoid|careful|beware)/i.test(t)) hookType = "Warning";
  if (/(how to|pro[- ]?tip|lesson|framework|steps|here's how|tip:)/i.test(t))
    hookType = "Tactical advice";
  if (/^(announcing|introducing|launching|new:|today we)/i.test(t.trim()))
    hookType = "Announcement";
  if (/^\s*\d+[\.\)]\s/m.test(t)) hookType = "List";
  if (/\b(I|my|me|we|our)\b.*(learned|realized|built|shipped|failed|story)/i.test(t))
    hookType = "Personal story";

  // contentJob (best-effort heuristic)
  let contentJob = "Reference / other";
  if (hookType === "Tactical advice") contentJob = "Give tactical advice";
  else if (hookType === "Warning") contentJob = "Warn about mistake";
  else if (hookType === "Contrarian claim") contentJob = "Challenge common belief";
  else if (hookType === "Question") contentJob = "Trigger debate";
  else if (hookType === "Personal story") contentJob = "Signal authority";

  return { hookType, formatType, contentJob };
}
