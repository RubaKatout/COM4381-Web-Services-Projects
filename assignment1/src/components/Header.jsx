
import Icon from "./Icon.jsx";

const links = [
  { id: "home", text: "الرئيسية" },
  { id: "quran", text: "القرآن الكريم" },
  { id: "dictionary", text: "قاموس الكلمات" },
  { id: "tadabbur", text: "تدبّر اليوم" },
  { id: "saved", text: "استوقفتني آية" },
];

export default function Header({ dark, page, onNavigate, onToggleTheme }) {
  return (
    <header className="topbar">
      <div className="wrap topbar-inner">
        <button className="brand" onClick={() => onNavigate("home")}>
          <span className="brand-mark">
            <Icon name="book" />
          </span>
          <span>موسوعة القرآن</span>
        </button>

        <nav className="nav page-nav" aria-label="القائمة الرئيسية">
          {links.map(link => (
            <button
              key={link.id}
              className={`nav-link ${
                page === link.id ? "nav-current" : ""
              }`}
              onClick={() => onNavigate(link.id)}
            >
              {link.text}
            </button>
          ))}
        </nav>

        <button
          className="icon-button theme-button"
          onClick={onToggleTheme}
          aria-label={
            dark ? "تفعيل المظهر الفاتح" : "تفعيل المظهر الداكن"
          }
          title="تغيير المظهر"
        >
          <Icon name="moon" />
        </button>
      </div>
    </header>
  );
}
