

const MARKS = /[ً-ٰٟۖ-ۭـ]/g; // تشكيل + ألف خنجرية + علامات المصحف + تطويل

export function stripMarks(text = "") {
  return String(text).replace(MARKS, "").replace(/\s+/g, " ").trim();
}

export function normalizeArabic(text = "") {
  return String(text)
    .replace(MARKS, "")
    .replace(/[إأآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/\s+/g, " ")
    .trim();
}

export function cleanSurahName(name = "") {
  const [first, ...rest] = name.trim().split(/\s+/);
  return normalizeArabic(first) === "سوره" ? rest.join(" ") : name.trim();
}

export function stripBasmala(text = "") {
  const words = text.trim().split(/\s+/);
  if (words.length > 4 && normalizeArabic(words.slice(0, 4).join(" ")) === "بسم الله الرحمن الرحيم") {
    return words.slice(4).join(" ");
  }
  return text.trim();
}

export function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function looksLikeRoot(text = "") {
  const parts = text.trim().split(/\s+/);
  return parts.length >= 2 && parts.length <= 4 && parts.every(p => normalizeArabic(p).length === 1);
}
