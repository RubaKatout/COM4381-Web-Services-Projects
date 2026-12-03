import Icon from "./Icon.jsx";

export default function Footer() {
  return <footer id="about" className="footer"><div className="wrap footer-main">
    <div className="footer-brand"><a className="brand" href="#top"><span className="brand-mark"><Icon name="book" /></span><span>موسوعة القرآن</span></a><p>مساحة تعليمية لاستكشاف المفردات والجذور، وحفظ الآيات.</p></div>
    <div><h3>أقسام الموسوعة</h3><a href="#dictionary">البحث اللغوية</a><a href="#word-card">بطاقة الكلمة</a><a href="#saved-ayahs">استوقفتني آية</a></div>
    <div><h3>التعلّم</h3><a href="#results">البحث في المفردات</a><a href="#top">العودة للأعلى</a></div>
  </div><div className="wrap footer-bottom"><span>احعل القرآن رفيق يومي </span><span>تُراجع النصوص والتفاسير والجذور من مصادر موثوقة.</span></div></footer>;
}


