import { useState } from "react";
import Icon from "../../components/Icon.jsx";
import { getAyahWithTafsir } from "../../api/quranApi.js";
import { cleanSurahName } from "../../utils/arabic.js";

export default function SavedAyahs({ saved, onSave, onRemove, onUpdateNote }) {
  const [text, setText] = useState("");
  const [surah, setSurah] = useState("");
  const [surahNumber, setSurahNumber] = useState("");
  const [ayahNumber, setAyahNumber] = useState("");
  const [tafsir, setTafsir] = useState("");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  
async function fetchAyah() {
  const s = Number(surahNumber);
  const a = Number(ayahNumber);

  if (
    !Number.isInteger(s) ||
    !Number.isInteger(a) ||
    s < 1 ||
    s > 114 ||
    a < 1
  ) {
    setMessage(
      "اكتبي رقم السورة (1-114) ورقم الآية أولًا ثم اضغطي «جلب الآية والتفسير»."
    );
    return;
  }

  setLoading(true);
  setMessage("");

  try {
    const data = await getAyahWithTafsir(s, a);

    setText(data.text);
    setSurah(cleanSurahName(data.surah.name));
    setTafsir(data.tafsir || "");

    setMessage("تم جلب الآية والتفسير الميسر من واجهة القرآن.");
  } catch (err) {
    setMessage(err.message || "تعذّر جلب الآية، حاولي مرة أخرى.");
  } finally {
    setLoading(false);
  }
}


  function submit(event) {
    event.preventDefault();
    if (!text.trim() || !surah.trim() || !surahNumber.trim() || !ayahNumber.trim()) {
      setMessage("أكملي نص الآية واسم السورة ورقم السورة والآية.");
      return;
    }
    if (saved.some(x => x.id === `${surahNumber.trim()}:${ayahNumber.trim()}`)) { setMessage("هذه الآية محفوظة مسبقًا في قائمتك."); return; }
    onSave({ id: `${surahNumber.trim()}:${ayahNumber.trim()}`, text: text.trim(), surah: surah.trim(), surahNumber: surahNumber.trim(), ayahNumber: ayahNumber.trim(), tafsir: tafsir.trim(), note: note.trim() });
    setText(""); setSurah(""); setSurahNumber(""); setAyahNumber(""); setTafsir(""); setNote(""); setMessage("تمت إضافة الآية إلى قائمتك في هذا المتصفح.");
  }

  return <section className="panel saved-section" id="saved-ayahs">
    <div className="section-heading"><div><p className="eyebrow">مساحة شخصية</p><h2>استوقفتني آية</h2><p className="muted section-subtitle">اجمعي الآيات التي تريدين الرجوع إليها، واكتبي ملاحظتك الخاصة.</p></div><span className="feature-icon"><Icon name="bookmark" /></span></div>
    <form className="ayah-form" onSubmit={submit}>
      <label className="field full-field"><span>نص الآية</span><textarea value={text} onChange={e => setText(e.target.value)} placeholder="يظهر هنا نص الآية بعد الجلب، أو اكتبيه يدويًا..." rows="2" /></label>
      <label className="field"><span>اسم السورة</span><input value={surah} onChange={e => setSurah(e.target.value)} placeholder="مثال: الإخلاص" /></label>
      <label className="field"><span>رقم السورة</span><input value={surahNumber} onChange={e => setSurahNumber(e.target.value)} inputMode="numeric" placeholder="112" /></label>
      <label className="field"><span>رقم الآية</span><input value={ayahNumber} onChange={e => setAyahNumber(e.target.value)} inputMode="numeric" placeholder="1" /></label>
      <label className="field full-field"><span>التفسير أو المعنى (اختياري)</span><textarea value={tafsir} onChange={e => setTafsir(e.target.value)} placeholder="يُجلب تلقائيًا (التفسير الميسر) أو اكتبيه..." rows="2" /></label>
      <label className="field full-field"><span>لماذا استوقفتني؟ (اختياري)</span><textarea value={note} onChange={e => setNote(e.target.value)} placeholder="اكتبي تأملك أو ملاحظتك الشخصية..." rows="2" /></label>
      <div className="form-footer"><span className="muted tiny">اكتبي رقم السورة والآية ثم «جلب الآية»، ويُحفظ المحتوى محليًا في هذا المتصفح فقط.</span><span className="form-actions"><button className="outline-button" type="button" onClick={fetchAyah} disabled={loading}>{loading ? "جارٍ الجلب…" : "جلب الآية والتفسير"}</button><button className="primary-button" type="submit"><Icon name="bookmark" /> حفظ الآية</button></span></div>
      {message && <p className="form-message" role="status">{message}</p>}
    </form>
    <div className="saved-list-heading"><h3>آياتي المحفوظة</h3><span className="result-count">{saved.length} آية</span></div>
    {saved.length === 0 ? <p className="empty-state">لم تحفظي أي آية بعد. أضيفي آية من النموذج أعلاه.</p> : <div className="saved-grid">{saved.map(ayah => <article className="saved-ayah" key={ayah.id}>
      <div className="saved-ayah-top"><span className="surah-chip">سورة {ayah.surah} · {ayah.surahNumber}:{ayah.ayahNumber}</span><button className="small-icon-button" aria-label="حذف الآية" title="حذف الآية" onClick={() => onRemove(ayah.id)}><Icon name="close" /></button></div>
      <p className="quran-text">{ayah.text}</p><div className="saved-tafsir"><strong>التفسير / المعنى</strong><p>{ayah.tafsir || "لم يُضف تفسير بعد."}</p></div>
      <label className="field note-field"><span>ملاحظتي</span><textarea rows="2" value={ayah.note || ""} onChange={e => onUpdateNote(ayah.id, e.target.value)} placeholder="لماذا استوقفتك هذه الآية؟" /></label>
    </article>)}</div>}
  </section>;
}


