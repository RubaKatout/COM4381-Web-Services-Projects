import Icon from "../../components/Icon.jsx";

export default function EntryViewer({ entry, onPrevious, onNext, index, total, onShowVerses }) {
  return <section className="panel viewer-card" id="word-card">
    <div className="section-heading"><div><p className="eyebrow">من محتويات القاموس</p><h2>بطاقة الكلمة</h2></div></div>
    <article className="entry-page">
      <div className="word-medallion"><span>۞</span></div>
      <p className="word-label">الكلمة المختارة</p><h3>{entry.word}</h3><p className="entry-meaning">{entry.meaning}</p>
      <div className="entry-meta">
        <div><span>الجذر اللغوي</span><strong>{entry.root}</strong></div><div><span>نوع الكلمة</span><strong>{entry.type}</strong></div><div><span>المصدر</span><strong>إدخال يدوي</strong></div>
      </div>
      <div className="entry-note"><strong><Icon name="leaf" /> ملاحظة لغوية</strong><p>{entry.example}</p></div>
      <div className="entry-actions"><button className="primary-button" onClick={() => onShowVerses(entry)}><Icon name="search" /> عرض آيات هذه الكلمة</button></div>
    </article>
    <div className="pager"><button className="outline-button" onClick={onPrevious} disabled={index === 0}>الكلمة السابقة</button><span>{index + 1} / {total}</span><button className="outline-button" onClick={onNext} disabled={index === total - 1}>الكلمة التالية</button></div>
  </section>;
}
