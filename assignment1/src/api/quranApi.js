
import { stripMarks, stripBasmala } from "../utils/arabic.js";

export const BASE_URL = "https://api.alquran.cloud/v1";
const TEXT_EDITION = "quran-uthmani";  
const SEARCH_EDITION = "quran-simple";  
const TAFSIR_EDITION = "ar.muyassar";   

async function request(path, { allowNotFound = false } = {}) {
  let res;
  try {
    res = await fetch(BASE_URL + path);
  } catch {
    throw new Error("تعذّر الاتصال بالخادم. تحقّقي من الإنترنت وحاول مجددًا.");
  }
  if (res.status === 404 && allowNotFound) return null;
  if (!res.ok) throw new Error(`حدث خطأ أثناء الاتصال بالخدمة (رمز ${res.status}).`);
  const json = await res.json();
  return json.data;
}

let surahsCache = null;
export async function getSurahs() {
  if (!surahsCache) surahsCache = await request("/surah");
  return surahsCache;
}

export async function getAyahWithTafsir(surahNumber, ayahNumber) {
  const data = await request(`/ayah/${surahNumber}:${ayahNumber}/editions/${TEXT_EDITION},${TAFSIR_EDITION}`, { allowNotFound: true });
  if (!data) throw new Error("لم يتم العثور على هذه الآية. تحقّقي من رقم السورة والآية.");
  const [text, tafsir] = data;
  return {
    text: text.numberInSurah === 1 ? stripBasmala(text.text) : text.text,
    tafsir: tafsir?.text || "",
    surah: text.surah,
    ayahNumber: text.numberInSurah,
  };
}

export async function searchWord(word) {
  const keyword = stripMarks(word);
  if (!keyword) return { count: 0, matches: [] };
  const data = await request(`/search/${encodeURIComponent(keyword)}/all/${SEARCH_EDITION}`, { allowNotFound: true });
  return data || { count: 0, matches: [] }; 
}

export async function searchRootWords(rootEntries) {
  return Promise.all(
    rootEntries.map(async (entry) => {
      const result = await searchWord(entry.word);
      return {
        word: entry.word,
        root: entry.root,
        meaning: entry.meaning,
        count: result.count || 0,
        matches: result.matches || [],
      };
    })
  );
}

export async function getSurahAyahs(n) {
  const data = await request(`/surah/${n}/${TEXT_EDITION}`);
  return data.ayahs.map(a => ({
    number: a.number,
    numberInSurah: a.numberInSurah,
    text: a.numberInSurah === 1 ? stripBasmala(a.text) : a.text,
    surah: { number: data.number, name: data.name },
  }));
}

export async function getJuzAyahs(n) {
  const data = await request(`/juz/${n}/${TEXT_EDITION}`);
  return data.ayahs.map(a => ({
    number: a.number,
    numberInSurah: a.numberInSurah,
    text: a.numberInSurah === 1 ? stripBasmala(a.text) : a.text,
    surah: { number: a.surah.number, name: a.surah.name },
  }));
}
