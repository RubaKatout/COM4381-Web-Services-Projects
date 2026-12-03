import { useEffect, useState } from "react";
import {
  getRandomTadabbur,
  getTadabburByVerse
} from "../../api/tadabburApi.js";

function Tadabbur({ initialAyah = null }) {
  const [ayah, setAyah] = useState(null);
  const [reflections, setReflections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadAyahWithReflections(selectedAyah) {
    setLoading(true);
    setError("");
    setAyah(null);
    setReflections([]);

    try {
      const data = await getTadabburByVerse(
        selectedAyah.surahNumber,
        selectedAyah.ayahNumber
      );

      if (!data.length) {
        throw new Error(
          "لا توجد وقفة تدبرية منشورة لهذه الآية في Quran Reflect."
        );
      }

      setAyah(selectedAyah);
      setReflections(data);
    } catch (err) {
      setError(
        err.message || "تعذر تحميل التدبر لهذه الآية."
      );
    } finally {
      setLoading(false);
    }
  }

  async function loadRandomTadabbur() {
    setLoading(true);
    setError("");
    setAyah(null);
    setReflections([]);

    try {
      const result = await getRandomTadabbur();

      const response = await fetch(
        `https://api.alquran.cloud/v1/ayah/${result.chapter}:${result.ayah}`
      );

      if (!response.ok) {
        throw new Error("تعذر تحميل نص الآية.");
      }

      const ayahResult = await response.json();
      const selectedAyah = ayahResult.data;

      setAyah({
        text: selectedAyah.text,
        surah: selectedAyah.surah.name,
        surahNumber: result.chapter,
        ayahNumber: selectedAyah.numberInSurah
      });

      setReflections(result.data || []);
    } catch (err) {
      setError(
        err.message || "تعذر تحميل آية لها تدبر."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (initialAyah) {
      loadAyahWithReflections(initialAyah);
    } else {
      loadRandomTadabbur();
    }
  }, [initialAyah]);

  return (
    <div className="tadabbur-page">
      <section className="tadabbur-intro">
        <span className="tadabbur-kicker">
          مساحة يومية للتأمل
        </span>

        <h2>
          {initialAyah ? "تدبّر هذه الآية" : "تدبّر اليوم"}
        </h2>

        <p>
          آية من القرآن الكريم، ووقفة تدبّرية تعينك على التأمل في معانيها.
        </p>
      </section>

      {loading && (
        <div className="tadabbur-status">
          <span className="tadabbur-loader"></span>
          <p>جاري تحميل الآية والوقفات التدبرية...</p>
        </div>
      )}

      {error && !loading && (
        <div className="tadabbur-error" role="status">
          {error}

          <button
            className="tadabbur-retry"
            onClick={
              initialAyah
                ? () => loadAyahWithReflections(initialAyah)
                : loadRandomTadabbur
            }
          >
            إعادة المحاولة
          </button>
        </div>
      )}

      {ayah && !loading && (
        <>
          <section className="daily-ayah-card">
            <div className="daily-ayah-heading">
              <span>آية تستحق التأمل</span>
              <span className="daily-ayah-decoration">۞</span>
            </div>

            <div className="daily-ayah-text">
              ﴿ {ayah.text} ﴾
            </div>

            <div className="daily-ayah-reference">
              سورة {ayah.surah}
              <span>•</span>
              الآية {ayah.ayahNumber}
            </div>

            {!initialAyah && (
              <button
                className="primary-button random-ayah-button"
                onClick={loadRandomTadabbur}
                disabled={loading}
              >
                آية أخرى <span>↻</span>
              </button>
            )}
          </section>

          {reflections.length > 0 && (
            <section className="tadabbur-reflections">
              <div className="tadabbur-section-heading">
                <h3>وقفة تدبّرية</h3>

                <p>
                  تأملات منشورة مرتبطة بهذه الآية.
                </p>
              </div>

              <div className="tadabbur-grid">
                {reflections.map(post => (
                  <article
                    className="tadabbur-card"
                    key={post.id}
                  >
                    <p className="tadabbur-post-body">
                      {post.body}
                    </p>
                  </article>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}

export default Tadabbur;