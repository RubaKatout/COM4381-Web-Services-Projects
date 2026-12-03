import { useEffect, useState } from "react";
import "./App.css";

import { entries, initialAyahs } from "./data.js";
import Icon from "./components/Icon.jsx";
import Header from "./components/Header.jsx";
import Footer from "./components/Footer.jsx";

import { SearchResults } from "./features/dictionary/SearchResults.jsx";
import EntryViewer from "./features/dictionary/EntryViewer.jsx";
import SavedAyahs from "./features/saved-ayahs/SavedAyahs.jsx";
import QuranBrowser from "./features/quran-browser/QuranBrowser.jsx";
import Tadabbur from "./features/tadabbur/Tadabbur.jsx";

import { getAyahWithTafsir } from "./api/quranApi.js";
import { cleanSurahName } from "./utils/arabic.js";

const pages = {
  quran: {
    title: "القرآن الكريم",
    subtitle: "تصفّح سور القرآن الكريم واقرأ آياته"
  },
  dictionary: {
    title: "قاموس الكلمات",
    subtitle: "ابحث عن كلمة، اكتشف معناها، وتصفّح الآيات المرتبطة بها."
  },
  saved: {
    title: "استوقفتني آية",
    subtitle: "احتفظ بالآيات التي تلامس تفكّرك وأضف ملاحظاتك."
  },
  tadabbur: {
    title: "تدبّر اليوم",
    subtitle: "تأمل في آية من كتاب الله، واجعل لها أثرًا في يومك."
  }
};

function getInitialPage() {
  const hash = window.location.hash.replace(/^#/, "");
  if (hash === "saved-ayahs") return "saved";

  return ["home", "quran", "dictionary", "saved", "tadabbur"].includes(hash)
    ? hash
    : "home";
}

export default function App() {
  const [page, setPage] = useState(getInitialPage);
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [selectedEntry, setSelectedEntry] = useState(entries[3]);
  const [dark, setDark] = useState(false);
  const [tadabburAyah, setTadabburAyah] = useState(null);
  const [quranReturnContext, setQuranReturnContext] = useState(null);

  const [saved, setSaved] = useState(() => {
    try {
      const value = localStorage.getItem("quran-saved-ayahs");
      return value ? JSON.parse(value) : initialAyahs;
    } catch {
      return initialAyahs;
    }
  });

  const selectedIndex = entries.findIndex(
    entry => entry.word === selectedEntry.word
  );

  function makeNavigationSnapshot(overrides = {}) {
    return {
      page,
      query,
      submitted,
      selectedEntryWord: selectedEntry.word,
      tadabburAyah,
      quranReturnContext,
      ...overrides
    };
  }

  function applyNavigationSnapshot(snapshot = {}) {
    const requestedPage = snapshot.page || "home";
    const nextPage = requestedPage === "home" || pages[requestedPage]
      ? requestedPage
      : "home";

    setPage(nextPage);
    setQuery(snapshot.query || "");
    setSubmitted(snapshot.submitted || "");
    setTadabburAyah(snapshot.tadabburAyah || null);
    setQuranReturnContext(snapshot.quranReturnContext || null);

    const restoredEntry = entries.find(
      entry => entry.word === snapshot.selectedEntryWord
    );
    if (restoredEntry) setSelectedEntry(restoredEntry);
  }

  useEffect(() => {
    const currentSnapshot = makeNavigationSnapshot({ page });
    window.history.replaceState(
      currentSnapshot,
      "",
      `#${page}`
    );

    function handlePopState(event) {
      if (event.state) {
        applyNavigationSnapshot(event.state);
      } else {
        const hashPage = getInitialPage();
        applyNavigationSnapshot({ page: hashPage });
      }
      window.scrollTo({ top: 0, behavior: "auto" });
    }

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("quran-saved-ayahs", JSON.stringify(saved));
    } catch {
    }
  }, [saved]);

  function goToPage(nextPage, overrides = {}) {
    const snapshot = makeNavigationSnapshot({
      page: nextPage,
      ...overrides
    });

    window.history.pushState(snapshot, "", `#${nextPage}`);
    applyNavigationSnapshot(snapshot);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function navigate(next) {
    const overrides = {};

    if (next === "tadabbur") {
      overrides.tadabburAyah = null;
      overrides.quranReturnContext = null;
    } else {
      overrides.quranReturnContext = null;
      overrides.tadabburAyah = null;
    }

    goToPage(next, overrides);
  }

  function updateQuranPosition(context) {
    setQuranReturnContext(context);

    const currentState = window.history.state || makeNavigationSnapshot();
    window.history.replaceState(
      { ...currentState, quranReturnContext: context },
      "",
      window.location.href
    );
  }

  function returnToQuran() {
    if (!quranReturnContext) {
      goToPage("quran", { quranReturnContext: null });
      return;
    }

    goToPage("quran", {
      quranReturnContext,
      tadabburAyah: null
    });
  }

  function runSearch(text, sourceContext = null) {
    const cleaned = text.trim();
    const returnContext = sourceContext ||
      (page === "dictionary" ? quranReturnContext : null);

    goToPage("dictionary", {
      query: text,
      submitted: cleaned,
      quranReturnContext: returnContext,
      tadabburAyah: null
    });
  }

  async function saveVerse(match) {
    const id = `${match.surah.number}:${match.numberInSurah}`;

    if (saved.some(a => a.id === id)) {
      return false;
    }

    const newAyah = {
      id,
      text: match.text,
      surah: cleanSurahName(match.surah.name),
      surahNumber: String(match.surah.number),
      ayahNumber: String(match.numberInSurah),
      tafsir: "",
      note: ""
    };

    setSaved(prev => [newAyah, ...prev]);

    getAyahWithTafsir(
      match.surah.number,
      match.numberInSurah
    )
      .then(data => {
        setSaved(prev =>
          prev.map(a =>
            a.id === id
              ? { ...a, text: data.text, tafsir: data.tafsir }
              : a
          )
        );
      })
      .catch(error => {
        console.error("Tafsir error:", error);
      });

    return true;
  }

  function selectEntry(entry) {
    setSelectedEntry(entry);
    setQuery(entry.word);
    setSubmitted(entry.word);
  }

  function moveEntry(direction) {
    const nextIndex = Math.max(
      0,
      Math.min(entries.length - 1, selectedIndex + direction)
    );

    setSelectedEntry(entries[nextIndex]);
  }

  function openTadabbur(ayah) {
    const context = quranReturnContext || {
      surahNumber: ayah.surahNumber,
      ayahNumber: ayah.ayahNumber,
      surahName: ayah.surah
    };

    goToPage("tadabbur", {
      tadabburAyah: ayah,
      quranReturnContext: context
    });
  }

  return (
    <div
      className={`app-shell ${dark ? "theme-dark" : ""}`}
      id="top"
      dir="rtl"
      lang="ar"
    >
      <Header
        dark={dark}
        page={page}
        onNavigate={navigate}
        onToggleTheme={() => setDark(!dark)}
      />

      <main className="wrap main-content page-content">
        {page === "home" && (
          <>
            <section className="hero-card">
              <div className="book-cover">
                <span className="cover-kicker">
                  موسوعة لغوية وتفاعلية
                </span>

                <div className="cover-decoration">۞</div>

                <h1>
                  موسوعة
                  <br />
                  القرآن الكريم
                </h1>

                <span className="cover-line" />

                <p>المفردات · الآيات · التدبّر</p>

                <div className="cover-bottom">نورٌ على نور</div>
              </div>

              <div className="hero-details">
                <span className="pill">
                  <span className="live-dot" />
                  مساحة لاكتشاف القرآن وتدبّره
                </span>

                <h1>اكتشف الكلمة، واحفظ الآية</h1>

                <p className="hero-description">
                  اختر الميزة التي تريد استخدامها. كل أداة لها صفحة
                  مستقلة لتجربة أوضح وتنقّل أسهل.
                </p>

                <form
                  className="search-form"
                  onSubmit={e => {
                    e.preventDefault();
                    runSearch(query);
                  }}
                >
                  <Icon name="search" />

                  <input
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                    placeholder="ابحث عن كلمة مثل: رحمة..."
                    aria-label="ابحث عن كلمة"
                  />

                  <button className="primary-button" type="submit">
                    ابحث الآن <Icon name="arrow" />
                  </button>
                </form>

                <p className="search-hint">
                  جرّب:{" "}
                  {["رحمة", "صبر", "نور"].map(word => (
                    <button
                      key={word}
                      type="button"
                      onClick={() => runSearch(word)}
                    >
                      {word}
                    </button>
                  ))}
                </p>
              </div>
            </section>

            <section className="section-intro">
              <div>
                <p className="eyebrow">تصفّح الأدوات</p>
                <h2>اختر أين تبدأ</h2>
              </div>

              <p>افتح كل ميزة في صفحة مستقلة.</p>
            </section>

            <div className="feature-pages-grid">
              <button
                className="feature-page-card"
                onClick={() => navigate("quran")}
              >
                <span className="feature-card-icon">
                  <Icon name="book" />
                </span>
                <span className="eyebrow">01 · قراءة</span>
                <h2>القرآن الكريم</h2>
                <p>تصفّح سور القرآن الكريم، واختر السورة التي تريد قراءتها.</p>
                <span className="feature-card-link">
                  تصفّح القرآن <Icon name="arrow" />
                </span>
              </button>

              <button
                className="feature-page-card"
                onClick={() => navigate("dictionary")}
              >
                <span className="feature-card-icon">
                  <Icon name="search" />
                </span>
                <span className="eyebrow">02 · اكتشاف</span>
                <h2>قاموس الكلمات</h2>
                <p>ابحث عن المفردات والجذور، واقرأ المعنى والآيات التي وردت فيها.</p>
                <span className="feature-card-link">
                  افتح القاموس <Icon name="arrow" />
                </span>
              </button>

              <button
                className="feature-page-card"
                onClick={() => navigate("saved")}
              >
                <span className="feature-card-icon">
                  <Icon name="bookmark" />
                </span>
                <span className="eyebrow">03 · تدوين</span>
                <h2>استوقفتني آية</h2>
                <p>اجمع الآيات المهمة بالنسبة لك، مع التفسير والملاحظات الشخصية.</p>
                <span className="feature-card-link">
                  عرض آياتي <Icon name="arrow" />
                </span>
                <span className="feature-card-count">
                  {saved.length} آية محفوظة
                </span>
              </button>

              <button
                className="feature-page-card"
                onClick={() => navigate("tadabbur")}
              >
                <span className="feature-card-icon">
                  <Icon name="book-open" />
                </span>
                <span className="eyebrow">04 · تدبّر</span>
                <h2>وقفات تدبّرية</h2>
                <p>اقرأ وقفات تدبّرية وتأملات قرآنية مرتبطة بالآيات.</p>
                <span className="feature-card-link">
                  ابدأ التدبّر <Icon name="arrow" />
                </span>
              </button>
            </div>
          </>
        )}

        {page !== "home" && (
          <div className="page-heading">
            <button
              className="back-link"
              onClick={
                quranReturnContext &&
                (page === "dictionary" || page === "tadabbur")
                  ? returnToQuran
                  : () => navigate("home")
              }
            >
              <Icon name="arrow" />
              {quranReturnContext && (page === "dictionary" || page === "tadabbur")
                ? `العودة إلى سورة ${quranReturnContext.surahName || ""}`
                : "الرئيسية"}
            </button>

            <p className="eyebrow">موسوعة القرآن الكريم</p>
            <h1>{pages[page].title}</h1>
            <p>{pages[page].subtitle}</p>
          </div>
        )}

        {page === "quran" && (
          <QuranBrowser
            onSaveAyah={saveVerse}
            onSearchWord={runSearch}
            onOpenTadabbur={openTadabbur}
            onPositionChange={updateQuranPosition}
            initialSurahNumber={quranReturnContext?.surahNumber}
            initialAyahNumber={quranReturnContext?.ayahNumber}
          />
        )}

        {page === "tadabbur" && (
          <Tadabbur initialAyah={tadabburAyah} />
        )}

        {page === "dictionary" && (
          <>
            <form
              className="search-form page-search"
              onSubmit={e => {
                e.preventDefault();
                runSearch(query);
              }}
            >
              <Icon name="search" />
              <input
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="ابحث عن كلمة ..."
                aria-label="ابحث عن كلمة"
              />
              <button className="primary-button" type="submit">
                ابحث الآن <Icon name="arrow" />
              </button>
            </form>

            <p className="search-hint">
              اقتراحات:{" "}
              {["رحمة", "صبر", "ر ح م"].map(word => (
                <button
                  key={word}
                  type="button"
                  onClick={() => {
                    setQuery(word);
                    setSubmitted(word);
                  }}
                >
                  {word}
                </button>
              ))}
            </p>

            <div className="dictionary-layout">
              <div>
                <SearchResults
                  query={query}
                  submitted={submitted}
                  onSelect={selectEntry}
                  onSaveVerse={saveVerse}
                  savedIds={saved.map(a => a.id)}
                />
              </div>

              <div>
                <EntryViewer
                  entry={selectedEntry}
                  index={selectedIndex}
                  total={entries.length}
                  onPrevious={() => moveEntry(-1)}
                  onNext={() => moveEntry(1)}
                  onShowVerses={entry => {
                    const word = entry.word.replace(/[ً-ْ]/g, "");
                    setQuery(word);
                    setSubmitted(word);
                  }}
                />

                <section className="panel side-card dictionary-words">
                  <p className="eyebrow">تصفّح القاموس</p>
                  <h2>كلمات مقترحة</h2>
                  <div className="word-chips">
                    {entries.map(entry => (
                      <button
                        key={entry.word}
                        onClick={() => selectEntry(entry)}
                      >
                        {entry.word}
                      </button>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          </>
        )}

        {page === "saved" && (
          <SavedAyahs
            saved={saved}
            onSave={ayah => setSaved(prev => [ayah, ...prev])}
            onRemove={id =>
              setSaved(prev => prev.filter(ayah => ayah.id !== id))
            }
            onUpdateNote={(id, note) =>
              setSaved(prev =>
                prev.map(ayah =>
                  ayah.id === id ? { ...ayah, note } : ayah
                )
              )
            }
          />
        )}
      </main>

      <Footer />
    </div>
  );
}
