
import { useEffect, useRef, useState } from "react";

function normalizeArabic(text = "") {
  return text
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/^سورة\s*/, "")
    .replace(/^سوره\s*/, "")
    .trim();
}

function cleanWord(word) {
  return word
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
    .replace(/[۞۩،؛؟.!]/g, "")
    .trim();
}

function isPreferredReciter(name) {
  const normalizedName = normalizeArabic(name);

  return [
    "ماهر المعيقلي",
    "ابو بكر الشاطري",
    "محمد صديق المنشاوي",
    "محمد صادق المنشاوي",
    "سعد الغامدي"
  ].some(name => normalizedName.includes(normalizeArabic(name)));
}

function QuranBrowser({
  onSaveAyah,
  onSearchWord,
  onOpenTadabbur,
  onPositionChange,
  initialSurahNumber,
  initialAyahNumber
}) {
  const [surahs, setSurahs] = useState([]);
  const [selectedSurah, setSelectedSurah] = useState(null);
  const [ayahs, setAyahs] = useState([]);
  const [search, setSearch] = useState("");

  const [loadingSurahs, setLoadingSurahs] = useState(true);
  const [loadingAyahs, setLoadingAyahs] = useState(false);
  const [loadingReciters, setLoadingReciters] = useState(true);
  const [loadingAyahAudio, setLoadingAyahAudio] = useState(false);
  const [error, setError] = useState("");

  const [reciters, setReciters] = useState([]);
  const [selectedReciter, setSelectedReciter] = useState(
    () => localStorage.getItem("quran-reciter") || ""
  );

  const [selectedMoshaf, setSelectedMoshaf] = useState(null);
  const [audioUrl, setAudioUrl] = useState("");
  const [selectedAyah, setSelectedAyah] = useState(null);
  const [selectedWord, setSelectedWord] = useState(null);
  const [savedMessage, setSavedMessage] = useState("");

  const audioRef = useRef(null);
  const currentClipRef = useRef(null);
  const pendingClipRef = useRef(null);
  const restoredInitialSelectionRef = useRef(false);

  useEffect(() => {
    async function fetchSurahs() {
      try {
        setLoadingSurahs(true);

        const response = await fetch(
          "https://api.alquran.cloud/v1/surah"
        );

        if (!response.ok) {
          throw new Error("Failed to fetch surahs");
        }

        const result = await response.json();
        setSurahs(result.data);
      } catch {
        setError("تعذر تحميل السور. تأكد من اتصال الإنترنت.");
      } finally {
        setLoadingSurahs(false);
      }
    }

    async function fetchReciters() {
      try {
        setLoadingReciters(true);

        const response = await fetch(
          "https://www.mp3quran.net/api/v3/reciters?language=ar"
        );

        if (!response.ok) {
          throw new Error("Failed to fetch reciters");
        }

        const result = await response.json();

        const filteredReciters = result.reciters.filter(reciter =>
          isPreferredReciter(reciter.name)
        );

        setReciters(filteredReciters);

        if (filteredReciters.length > 0) {
          const savedReciterExists = filteredReciters.some(
            reciter => String(reciter.id) === selectedReciter
          );

          if (!savedReciterExists) {
            setSelectedReciter(String(filteredReciters[0].id));
          }
        }
      } catch {
        setError("تعذر تحميل قائمة القراء.");
      } finally {
        setLoadingReciters(false);
      }
    }

    fetchSurahs();
    fetchReciters();
  }, []);

  useEffect(() => {
    if (
      restoredInitialSelectionRef.current ||
      !initialSurahNumber ||
      surahs.length === 0
    ) {
      return;
    }

    const matchingSurah = surahs.find(
      surah => Number(surah.number) === Number(initialSurahNumber)
    );

    if (matchingSurah) {
      restoredInitialSelectionRef.current = true;
      setSelectedSurah(matchingSurah);
    }
  }, [surahs, initialSurahNumber]);

  useEffect(() => {
    if (selectedReciter) {
      localStorage.setItem("quran-reciter", selectedReciter);
    }
  }, [selectedReciter]);

  useEffect(() => {
    if (!selectedSurah) return;

    async function fetchAyahs() {
      try {
        setLoadingAyahs(true);
        setAyahs([]);
        setError("");

        const response = await fetch(
          `https://api.alquran.cloud/v1/surah/${selectedSurah.number}`
        );

        if (!response.ok) {
          throw new Error("Failed to fetch ayahs");
        }

        const result = await response.json();
        setAyahs(result.data.ayahs);

        if (
          initialAyahNumber &&
          Number(selectedSurah.number) === Number(initialSurahNumber)
        ) {
          const matchingAyah = result.data.ayahs.find(
            ayah => Number(ayah.numberInSurah) === Number(initialAyahNumber)
          );

          if (matchingAyah) {
            setSelectedAyah(matchingAyah);
            setSelectedWord(null);
          }
        }
      } catch {
        setError("تعذر تحميل آيات السورة.");
      } finally {
        setLoadingAyahs(false);
      }
    }

    fetchAyahs();
  }, [selectedSurah]);

  useEffect(() => {
    if (!selectedAyah || loadingAyahs) return;

    const ayahElement = document.querySelector(
      `[data-ayah-number="${selectedAyah.numberInSurah}"]`
    );

    ayahElement?.scrollIntoView({
      behavior: "smooth",
      block: "center"
    });
  }, [selectedAyah, loadingAyahs]);

  useEffect(() => {
    const reciter = reciters.find(
      item => String(item.id) === selectedReciter
    );

    if (!reciter || !selectedSurah) {
      setSelectedMoshaf(null);
      setAudioUrl("");
      return;
    }

    const availableMoshaf = reciter.moshaf.find(moshaf =>
      moshaf.surah_list
        .split(",")
        .includes(String(selectedSurah.number))
    );

    setSelectedMoshaf(availableMoshaf || null);
    setAudioUrl("");
  }, [selectedReciter, selectedSurah, reciters]);

  const filteredSurahs = surahs.filter(surah => {
    const searchText = normalizeArabic(search);
    const surahName = normalizeArabic(
      surah.name.replace(/^سُورَةُ\s*/, "")
    );

    return surahName.includes(searchText);
  });

  function getSurahAudioUrl() {
    if (!selectedSurah || !selectedMoshaf) {
      return "";
    }

    const surahNumber = String(selectedSurah.number).padStart(3, "0");

    return `${selectedMoshaf.server}${surahNumber}.mp3`;
  }

  function startAudio(url, clip = null) {
    const audio = audioRef.current;

    if (!audio || !url) {
      setError("مشغّل الصوت غير جاهز.");
      return;
    }

    setError("");
    currentClipRef.current = clip;

    const absoluteUrl = new URL(url, window.location.href).href;

    if (
      audio.currentSrc === absoluteUrl &&
      audio.readyState >= 1
    ) {
      pendingClipRef.current = null;
      audio.currentTime = clip ? clip.start / 1000 : 0;

      audio.play().catch(() => {
        setError("تعذر تشغيل الصوت. حاول مرة أخرى.");
      });

      return;
    }

    pendingClipRef.current = clip;
    setAudioUrl(url);
  }

  function handleAudioLoaded() {
    const audio = audioRef.current;

    if (!audio) return;

    const clip = pendingClipRef.current;
    pendingClipRef.current = null;
    currentClipRef.current = clip;

    audio.currentTime = clip ? clip.start / 1000 : 0;

    audio.play().catch(() => {
      setError("تعذر تشغيل الصوت. حاول مرة أخرى.");
    });
  }

  function handleAudioTimeUpdate() {
    const audio = audioRef.current;
    const clip = currentClipRef.current;

    if (!audio || !clip) return;

    if (audio.currentTime * 1000 >= clip.end) {
      audio.pause();
      audio.currentTime = clip.end / 1000;
      currentClipRef.current = null;
    }
  }

  function handleAudioError() {
    if (audioUrl) {
      setError("تعذر تحميل التسجيل الصوتي.");
    }
  }

  function playSurah() {
    const url = getSurahAudioUrl();

    if (!url) {
      setError("هذا القارئ لا يوفر تسجيل هذه السورة.");
      return;
    }

    setLoadingAyahAudio(false);
    startAudio(url);
  }

  async function playAyah(ayah) {
    if (!selectedSurah || !selectedMoshaf) {
      setError("هذا القارئ لا يوفر تسجيل هذه السورة.");
      return;
    }

    try {
      setLoadingAyahAudio(true);
      setError("");

      const response = await fetch(
        `https://www.mp3quran.net/api/v3/ayat_timing?surah=${selectedSurah.number}&read=${selectedMoshaf.id}`
      );

      if (!response.ok) {
        throw new Error("تعذر تحميل توقيت الآيات.");
      }

      const timings = await response.json();

      if (!Array.isArray(timings)) {
        throw new Error("صيغة توقيت الآيات غير متوقعة.");
      }

      const timing = timings.find(
        item => Number(item.ayah) === Number(ayah.numberInSurah)
      );

      if (!timing) {
        throw new Error("لا يتوفر توقيت لهذه الآية مع القارئ المختار.");
      }

      const start = Number(timing.start_time);
      const end = Number(timing.end_time);

      if (
        !Number.isFinite(start) ||
        !Number.isFinite(end) ||
        end <= start
      ) {
        throw new Error("توقيت الآية غير صالح.");
      }

      const url = getSurahAudioUrl();

      if (!url) {
        throw new Error("لا يتوفر تسجيل هذه السورة.");
      }

      startAudio(url, { start, end });
    } catch (err) {
      setError(err.message || "تعذر تشغيل الآية المحددة.");
    } finally {
      setLoadingAyahAudio(false);
    }
  }

  function handleSelectSurah(surah) {
    if (audioRef.current) {
      audioRef.current.pause();
    }

    currentClipRef.current = null;
    pendingClipRef.current = null;

    setSelectedSurah(surah);
    setSelectedAyah(null);
    setSelectedWord(null);
    setSavedMessage("");
    setAudioUrl("");
    setError("");

    onPositionChange?.({
      surahNumber: surah.number,
      surahName: surah.name.replace("سُورَةُ ", ""),
      ayahNumber: null
    });
  }

  function backToIndex() {
    if (audioRef.current) {
      audioRef.current.pause();
    }

    currentClipRef.current = null;
    pendingClipRef.current = null;

    setSelectedSurah(null);
    setAyahs([]);
    setSelectedAyah(null);
    setSelectedWord(null);
    setSavedMessage("");
    setAudioUrl("");
    setError("");
    onPositionChange?.(null);
  }

  async function handleSaveAyah(ayah) {
    if (!onSaveAyah) {
        setError("تعذر الوصول إلى وظيفة حفظ الآية.");
        return;
    }

    try {
        const result = await onSaveAyah({
        ...ayah,
        surah: selectedSurah
        });

        if (result === false) {
        setSavedMessage("هذه الآية محفوظة مسبقًا.");
        } else {
        setSavedMessage("تمت إضافة الآية إلى استوقفتني آية.");
        }

        setSelectedWord(null);
        setError("");
    } catch (error) {
        console.error("Save ayah error:", error);
        setError("تعذر حفظ الآية.");
    }
    }

  function handleOpenTadabbur(ayah) {
    if (!onOpenTadabbur || !selectedSurah) {
      setError("تعذر فتح التدبر لهذه الآية.");
      return;
    }

    onOpenTadabbur({
      text: ayah.text,
      surah: selectedSurah.name,
      surahNumber: selectedSurah.number,
      ayahNumber: ayah.numberInSurah
    });
  }

  function handleDictionarySearch(word) {
    if (!onSearchWord) return;

    const cleaned = cleanWord(word);

    if (cleaned) {
      onSearchWord(cleaned, selectedSurah ? {
        surahNumber: selectedSurah.number,
        surahName: selectedSurah.name.replace("سُورَةُ ", ""),
        ayahNumber: selectedAyah?.numberInSurah || null
      } : null);
    }
  }

  function handleWordClick(event, ayah, word) {
    event.stopPropagation();

    setSelectedAyah(ayah);
    setSelectedWord(word);
    setSavedMessage("");

    onPositionChange?.({
      surahNumber: selectedSurah.number,
      surahName: selectedSurah.name.replace("سُورَةُ ", ""),
      ayahNumber: ayah.numberInSurah
    });
  }

  function handleAyahClick(ayah) {
    setSelectedAyah(ayah);
    setSelectedWord(null);
    setSavedMessage("");

    onPositionChange?.({
      surahNumber: selectedSurah.number,
      surahName: selectedSurah.name.replace("سُورَةُ ", ""),
      ayahNumber: ayah.numberInSurah
    });
  }

  return (
    <div className="quran-browser" dir="rtl">
      {!selectedSurah ? (
        <section className="quran-index">
          <div className="quran-index-heading">
            <span className="quran-ornament">۞</span>

            <p className="quran-index-kicker">
              موسوعة القرآن الكريم
            </p>

            <h1>فهرس السور</h1>

            <p className="quran-index-description">
              اختر السورة التي تريد قراءتها
            </p>
          </div>

          <div className="quran-index-search">
            <input
              type="text"
              placeholder="ابحث عن سورة..."
              value={search}
              onChange={event => setSearch(event.target.value)}
            />
          </div>

          {error && <p className="quran-error">{error}</p>}

          {loadingSurahs ? (
            <p className="quran-loading">جاري تحميل السور...</p>
          ) : (
            <div className="quran-index-list">
              {filteredSurahs.map(surah => (
                <button
                  key={surah.number}
                  className="quran-index-item"
                  onClick={() => handleSelectSurah(surah)}
                >
                  <span className="quran-index-number">
                    {surah.number}
                  </span>

                  <span className="quran-index-name">
                    {surah.name.replace("سُورَةُ ", "")}
                  </span>

                  <span className="quran-index-count">
                    {surah.numberOfAyahs} آية
                  </span>
                </button>
              ))}

              {filteredSurahs.length === 0 && (
                <p className="quran-empty">
                  لم يتم العثور على سورة بهذا الاسم.
                </p>
              )}
            </div>
          )}

          <div className="quran-index-footer">
            <span>114 سورة</span>
            <span>30 جزءًا</span>
            <span>6236 آية</span>
          </div>
        </section>
      ) : (
        <section className="mushaf-page">
          <button
            className="mushaf-back-button"
            onClick={backToIndex}
          >
            العودة إلى الفهرس
          </button>

          <div className="mushaf-page-header">
            <span>
              {selectedSurah.name.replace("سُورَةُ ", "")}
            </span>

            <span>{selectedSurah.number}</span>

            <span>
              {selectedSurah.revelationType === "Meccan"
                ? "مكية"
                : "مدنية"}
            </span>
          </div>

          <div className="mushaf-audio-controls">
            <label htmlFor="quran-reciter">اختر القارئ</label>

            <select
              id="quran-reciter"
              value={selectedReciter}
              onChange={event =>
                setSelectedReciter(event.target.value)
              }
              disabled={loadingReciters}
            >
              {loadingReciters && (
                <option value="">جاري تحميل القراء...</option>
              )}

              {reciters.map(reciter => (
                <option
                  key={reciter.id}
                  value={String(reciter.id)}
                >
                  {reciter.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              className="mushaf-play-button"
              onClick={playSurah}
              disabled={!selectedMoshaf}
            >
              تشغيل السورة كاملة
            </button>
          </div>

          <div className="mushaf-audio-player">
            <audio
              ref={audioRef}
              src={audioUrl || undefined}
              controls
              preload="metadata"
              onLoadedMetadata={handleAudioLoaded}
              onTimeUpdate={handleAudioTimeUpdate}
              onError={handleAudioError}
            />
          </div>

          <div className="mushaf-surah-title">
            <span className="mushaf-title-decoration">۞</span>

            <h2>
              {selectedSurah.name.replace("سُورَةُ ", "")}
            </h2>

            <span className="mushaf-title-decoration">۞</span>
          </div>

          {selectedSurah.number !== 1 &&
            selectedSurah.number !== 9 && (
              <p className="mushaf-basmala">
                بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
              </p>
            )}

          {error && <p className="quran-error">{error}</p>}

          {loadingAyahs ? (
            <p className="quran-loading">جاري تحميل الآيات...</p>
          ) : (
            <div className="mushaf-ayahs">
              {ayahs.map(ayah => (
                <div
                  className={`mushaf-ayah-block ${
                    selectedAyah?.number === ayah.number
                      ? "mushaf-ayah-selected"
                      : ""
                  }`}
                  key={ayah.number}
                  data-ayah-number={ayah.numberInSurah}
                  onClick={() => handleAyahClick(ayah)}
                >
                  <span className="mushaf-ayah-text">
                    {ayah.text.split(" ").map((word, index) => (
                      <button
                        type="button"
                        className="quran-word"
                        key={`${ayah.number}-${index}`}
                        onClick={event =>
                          handleWordClick(event, ayah, word)
                        }
                      >
                        {word}
                      </button>
                    ))}

                    <span className="mushaf-ayah-marker">
                      ۝{ayah.numberInSurah.toLocaleString("ar-EG")}
                    </span>
                  </span>

                  {selectedAyah?.number === ayah.number && (
                    <div
                      className="ayah-action-menu"
                      onClick={event => event.stopPropagation()}
                    >
                      {selectedWord ? (
                        <>
                          <span className="ayah-action-label">
                            الكلمة المحددة: {cleanWord(selectedWord)}
                          </span>

                          <button
                            type="button"
                            onClick={() =>
                              handleDictionarySearch(selectedWord)
                            }
                          >
                            قاموس الكلمة
                          </button>

                          <button
                            type="button"
                            onClick={() => setSelectedWord(null)}
                          >
                            خيارات الآية
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => handleSaveAyah(ayah)}
                          >
                            استوقفتني آية
                          </button>

                          <button
                            type="button"
                            onClick={() => handleOpenTadabbur(ayah)}
                          >
                            تدبّر هذه الآية
                          </button>

                          <button
                            type="button"
                            onClick={() => playAyah(ayah)}
                            disabled={loadingAyahAudio}
                          >
                            {loadingAyahAudio
                              ? "جاري تجهيز الآية..."
                              : "استماع للآية المحددة"}
                          </button>
                        </>
                      )}

                      {savedMessage && (
                        <p className="quran-success" role="status">
                          {savedMessage}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="mushaf-page-footer">
            <span>
              {selectedSurah.name.replace("سُورَةُ ", "")}
            </span>

            <span>{selectedSurah.number}</span>
          </div>
        </section>
      )}
    </div>
  );
}

export default QuranBrowser;
