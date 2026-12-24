// Ortak arayüz parçaları: sayfa başlığı, filtreler, arama ve boş durum
import { Link } from "react-router-dom";

export function PageHeader({ title, badge, subtitle, children }) {
  return (
    <header className="page-head">
      <div>
        <h1>{title}</h1>
        {(badge || subtitle) && <p className="lead">{badge && <strong>{badge}. </strong>}{subtitle}</p>}
      </div>
      {children && <div className="page-actions">{children}</div>}
    </header>
  );
}

/** Metin sekmeleri: [{ key, label, count }] */
export function Filters({ label, items, value, onChange }) {
  return (
    <div className="filters" role="group" aria-label={label}>
      {items.map((x) => (
        <button key={x.key} type="button" aria-pressed={value === x.key} onClick={() => onChange(x.key)}>
          {x.label}{x.count !== undefined && <span className="num"> {x.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Search({ value, onChange, label }) {
  return <input className="search" type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={label} aria-label={label} />;
}

export function NeedsScope({ title, children }) {
  return (
    <section>
      <PageHeader title={title} />
      <div className="blank">
        <h2>Önce kapsamınızı belirleyin</h2>
        <p>{children}</p>
        <Link to="/scope" className="button">Kapsamı belirle</Link>
      </div>
    </section>
  );
}

export const ErrorNote = ({ children }) => (children ? <p className="error" role="alert">{children}</p> : null);
