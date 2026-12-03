import { useEffect, useMemo, useState } from "react";
import Icon from "../../components/Icon.jsx";
import { entries } from "../../data.js";
import { searchWord, searchRootWords, getAyahWithTafsir } from "../../api/quranApi.js";
import { cleanSurahName, looksLikeRoot, normalizeArabic } from "../../utils/arabic.js";

const PAGE = 10;

function Highlight({ text, term }) {
  const key = normalizeArabic(term);
  if (!key) return text;
  return text.split(/(\s+)/).map((part, i) => normalizeArabic(part).includes(key) ? <mark key={i}>{part}</mark> : part);
}

export function SearchResults({ query, submitted, onSelect, onSaveVerse, savedIds }) {
  const cleaned = query.trim().replace(/[ً-ْ]/g, "");
  const local = useMemo(() => {
    if (!cleaned) return [];
    const needle = normalizeArabic(cleaned).replace(/\s/g, "");
    return entries.filter(e => {
      const searchable = normalizeArabic(`${e.word} ${e.root} ${e.type} ${e.meaning}`);
      const compactRoot = normalizeArabic(e.root).replace(/\s/g, "");
      return searchable.includes(normalizeArabic(cleaned)) || compactRoot === needle;
    });
  }, [cleaned]);

  const rootMatches = useMemo(() => {
    if (!submitted) return [];
    const normalized = normalizeArabic(submitted).replace(/\s/g, "");
    const isRootQuery = looksLikeRoot(submitted) || entries.some(
      (entry) => normalizeArabic(entry.root).replace(/\s/g, "") === normalized
    );
    if (!isRootQuery) return [];
    return entries.filter(
      (entry) => normalizeArabic(entry.root).replace(/\s/g, "") === normalized
    );
  }, [submitted]);

  const [state, setState] = useState({ status: "idle", data: null, error: "" });
  const [visible, setVisible] = useState(PAGE);

  useEffect(() => {
    if (!submitted) {
      setState({ status: "idle", data: null, error: "" });
      return;
    }

    const normalized = normalizeArabic(submitted).replace(/\s/g, "");
    const isKnownRoot = looksLikeRoot(submitted) || entries.some(
      (entry) => normalizeArabic(entry.root).replace(/\s/g, "") === normalized
    );
    let cancelled = false;

    async function runSearch() {
      setState({ status: "loading", data: null, error: "" });
      setVisible(PAGE);
      try {
        if (isKnownRoot) {
          const results = await searchRootWords(rootMatches);
          if (!cancelled) setState({ status: "root", data: results, error: "" });
        } else {
          const results = await searchWord(submitted);
          const normalizedQuery = normalizeArabic(submitted).replace(/\s/g, "");
          const dictionaryEntry = entries.find((entry) =>
            normalizeArabic(entry.word).replace(/\s/g, "") === normalizedQuery
          ) || entries.find((entry) =>
            normalizeArabic(entry.word).replace(/\s/g, "").includes(normalizedQuery) ||
            normalizedQuery.includes(normalizeArabic(entry.word).replace(/\s/g, ""))
          ) || null;

        
          let contextualTafsir = "";
          if (results.matches?.length) {
            const first = results.matches[0];
            try {
              const ayahData = await getAyahWithTafsir(
                first.surah.number,
                first.numberInSurah
              );
              contextualTafsir = ayahData.tafsir || "";
            } catch {
              contextualTafsir = "";
            }
          }

          if (!cancelled) {
            setState({
              status: "done",
              data: { ...results, dictionaryEntry, contextualTafsir },
              error: "",
            });
          }
        }
      } catch (err) {
        if (!cancelled) setState({ status: "error", data: null, error: err.message });
      }
    }

    runSearch();
    return () => { cancelled = true; };
  }, [submitted, rootMatches]);

  const { status, data, error } = state;
  const counter = status === "done"
    ? `${data.count} آية`
    : status === "root" && Array.isArray(data)
      ? `${data.reduce((sum, entry) => sum + entry.count, 0)} آية`
      : cleaned ? `${local.length} في القاموس` : "ابحثي عن كلمة";

  return <section className="panel results-card" id="results" aria-live="polite">
    <div className="section-heading"><div><p className="eyebrow">ابحثي واكتشفي</p><h2>نتائج البحث</h2></div><span className="result-count">{counter}</span></div>
    {!cleaned && !submitted && <p className="muted">اكتبي كلمة (مثل: رحمة، صبر، نور) واضغطي «ابحثي الآن» لعرض الآيات التي وردت فيها.</p>}

    {local.length > 0 && <>
      <h3 className="results-subtitle">من القاموس (الجذر والمعنى)</h3>
      {local.map(entry => <button className="result-row" key={entry.word} onClick={() => onSelect(entry)}>
        <span className="result-word">{entry.word}</span><span className="result-description">{entry.meaning}</span><span className="result-root">الجذر: {entry.root}</span><span className="result-arrow"><Icon name="arrow" /></span>
      </button>)}
    </>}

    {status === "loading" && <p className="empty-state"><span className="spinner" /> جارٍ البحث في القرآن الكريم…</p>}
    {status === "error" && <p className="empty-state error-state" role="alert">{error}</p>}
    {status === "root" && Array.isArray(data) && <>
      <h3 className="results-subtitle">نتائج الجذر: {submitted.replace(/\s/g, " · ")}</h3>
      {data.length === 0 && <p className="empty-state">لا توجد كلمات مسجلة لهذا الجذر في قاموس المشروع الحالي.</p>}
      {data.every(entry => entry.count === 0) && data.length > 0 && (
        <p className="empty-state">لم نجد آيات للكلمات المسجلة تحت هذا الجذر. جرّبي التأكد من الجذر أو الكلمات الموجودة في القاموس.</p>
      )}
      {data.map(entry => <div className="root-result" key={`${entry.root}-${entry.word}`}>
        <h3 className="results-subtitle">{entry.word}</h3>
        <p className="result-description"><strong>المعنى:</strong> {entry.meaning}</p>
        <p className="result-root">الجذر: {entry.root}</p>
        {entry.matches.slice(0, visible).map(m => {
          const id = `${m.surah.number}:${m.numberInSurah}`;
          const isSaved = savedIds.includes(id);
          return <article className="verse-card" key={`${entry.word}-${m.number}`}>
            <p className="verse-text"><Highlight text={m.text} term={entry.word} /></p>
            <div className="verse-footer">
              <span className="surah-chip">سورة {cleanSurahName(m.surah.name)} · الآية {m.numberInSurah}</span>
              <button className="outline-button" disabled={isSaved} onClick={() => onSaveVerse(m)}>{isSaved ? "محفوظة ✓" : "استوقفتني"}</button>
            </div>
          </article>;
        })}
        {entry.matches.length > visible && <div className="more-row">
          <button className="outline-button" onClick={() => setVisible(v => v + PAGE)}>
            عرض المزيد ({entry.matches.length - visible})
          </button>
        </div>}
      </div>)}
      <p className="muted">الجذور والكلمات هنا مأخوذة من قاموس المشروع المحلي؛ النتائج لا تشمل إلا الكلمات المسجلة تحته، وليست حصرًا كاملًا لكل مشتقات الجذر في القرآن.</p>
    </>}
    {status === "done" && data.dictionaryEntry && <article className="root-result word-meaning-card">
      <h3 className="results-subtitle">معنى الكلمة: {data.dictionaryEntry.word}</h3>
      <p className="result-description">{data.dictionaryEntry.meaning}</p>
      <p className="result-root">الجذر: {data.dictionaryEntry.root} · النوع: {data.dictionaryEntry.type}</p>
      {data.dictionaryEntry.example && <p className="muted">{data.dictionaryEntry.example}</p>}
    </article>}
    {status === "done" && !data.dictionaryEntry && data.contextualTafsir && <article className="root-result word-meaning-card">
      <h3 className="results-subtitle">تفسير سياقي لأول آية ظهرت</h3>
      <p className="result-description">{data.contextualTafsir}</p>
      <p className="muted">هذا تفسير الآية في سياقها، وليس تعريفًا معجميًا مستقلًا للكلمة.</p>
    </article>}
    {status === "done" && data.count === 0 && <p className="empty-state">لا توجد آيات تحتوي «{submitted}». جرّبي كلمة أخرى.</p>}
    {status === "done" && data.count > 0 && <>
      <h3 className="results-subtitle">آيات وردت فيها «{submitted}» <small>({data.count})</small></h3>
      <div className="verse-list">
        {data.matches.slice(0, visible).map(m => {
          const id = `${m.surah.number}:${m.numberInSurah}`;
          const isSaved = savedIds.includes(id);
          return <article className="verse-card" key={m.number}>
            <p className="verse-text"><Highlight text={m.text} term={submitted} /></p>
            <div className="verse-footer">
              <span className="surah-chip">سورة {cleanSurahName(m.surah.name)} · {id}</span>
              <button className="outline-button" disabled={isSaved} onClick={() => onSaveVerse(m)}>{isSaved ? "محفوظة ✓" : "استوقفتني"}</button>
            </div>
          </article>;
        })}
      </div>
      {visible < data.matches.length && <div className="more-row"><button className="outline-button" onClick={() => setVisible(v => v + PAGE)}>عرض المزيد ({data.matches.length - visible})</button></div>}
    </>}
  </section>;
}
