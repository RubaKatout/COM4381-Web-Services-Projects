
const BACKEND_API = "http://localhost:3000/api/quran-reflect";

export async function getRandomTadabbur() {
  const response = await fetch(`${BACKEND_API}/random`);

  if (!response.ok) {
    throw new Error("تعذر تحميل آية لها تأملات.");
  }

  return response.json();
}
export async function getTadabburByVerse(surahNumber, ayahNumber) {
  const response = await fetch(
    `${BACKEND_API}/verse?chapter=${surahNumber}&ayah=${ayahNumber}`
  );

  if (!response.ok) {
    throw new Error("تعذر تحميل التدبر لهذه الآية.");
  }

  const result = await response.json();
  return result.data || [];
}