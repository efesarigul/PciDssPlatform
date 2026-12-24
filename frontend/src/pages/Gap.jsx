import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { gapApi } from "../api";
import { ErrorNote, Filters, NeedsScope, PageHeader, Search } from "../ui";
import { SAQ_LABEL } from "./Scope";
import { SECTIONS } from "./SurveyWizard";

const SEVERITY = { Critical: "Kritik", Medium: "Orta", Low: "Düşük" };
const EVIDENCE_KINDS = ["MissingEvidence", "AuditorRejected"];

const actionLabel = (f) => (f.kind === "MissingEvidence" ? "Kanıt yükle" : EVIDENCE_KINDS.includes(f.kind) ? "Belgeyi gör" : "Beyanı güncelle");

/** Adet dağılımı: tamam, eksik, kritik. Sayılar yanında yazılı olduğu için ekran okuyucuya kapalı. */
function Bar({ done, open, crit, scale }) {
  const total = done + open + crit;
  return (
    <span className="bar" aria-hidden="true" style={scale ? { width: `${(total / scale) * 100}%` } : undefined}>
      {done > 0 && <i className="done" style={{ flexGrow: done }} />}
      {open > 0 && <i className="open" style={{ flexGrow: open }} />}
      {crit > 0 && <i className="crit" style={{ flexGrow: crit }} />}
    </span>
  );
}

export default function Gap() {
  const nav = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [severity, setSeverity] = useState("");
  const [section, setSection] = useState(null);
  const [query, setQuery] = useState("");

  useEffect(() => { gapApi.get().then(setData).catch((e) => setError(e.message)); }, []);

  if (error.includes("Kapsam")) return <NeedsScope title="Gap analizi">Gap analizi, SAQ tipinize göre sorulan gereksinimlere verdiğiniz beyanlardan hesaplanır.</NeedsScope>;
  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!data) return <p className="soft">Yükleniyor…</p>;

  const count = (s) => data.findings.filter((f) => f.severity === s).length;
  const critical = count("Critical");
  const bySection = Object.fromEntries(data.sections.map((s) => [s.section, s]));
  const visible = data.findings.filter((f) => {
    if (severity && f.severity !== severity) return false;
    if (section && f.section !== section) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return f.requirementCode.toLowerCase().includes(q)
      || f.requirementTitle.toLowerCase().includes(q)
      || f.issue.toLowerCase().includes(q);
  });

  const act = (f) => (EVIDENCE_KINDS.includes(f.kind)
    ? nav(`/evidence?req=${encodeURIComponent(f.requirementCode)}`)
    : nav(`/survey?q=${f.questionId}`));

  const unanswered = data.total - data.answered;
  const facts = [
    data.open > 0 && `Geçerli ${data.total - data.notApplicable} gereksinimde toplam ${data.open} eksik var.`,
    data.missingEvidence > 0 && `${data.missingEvidence} beyanın kanıtı yüklenmemiş.`,
    unanswered > 0 && `${unanswered} soru cevaplanmamış.`,
    data.auditorApproved > 0 && `Denetçi ${data.auditorApproved} beyanı onayladı.`,
    data.auditorRejected > 0 && `Denetçi ${data.auditorRejected} beyanı reddetti.`,
  ].filter(Boolean);

  const applicable = data.total - data.notApplicable;
  const widest = Math.max(...data.sections.map((s) => s.total - s.notApplicable));

  return (
    <section>
      <PageHeader title="Gap analizi" badge={`SAQ ${SAQ_LABEL[data.saqType]}`}
        subtitle="Beyanlarınız, kanıtlarınız ve denetçi kararlarından anlık hesaplanır." />

      <div className="result">
        <h2>{data.open === 0 ? "Denetime hazır" : "Denetime hazır değil"}</h2>
        <Bar done={data.complete} open={data.open - critical} crit={critical} />
        <ul>
          <li className="done"><strong>{data.complete}</strong> gereksinim tamam</li>
          {data.open - critical > 0 && <li className="open"><strong>{data.open - critical}</strong> eksik</li>}
          {critical > 0 && <li className="crit"><strong>{critical}</strong> kritik eksik</li>}
        </ul>
        <p>{facts.join(" ")}</p>
      </div>

      <h2>Ana gereksinimlere göre özet</h2>
      <div className="scroll">
        <table className="sections">
          <thead><tr><th>No</th><th>Ana gereksinim</th><th className="dist">Dağılım</th><th>Geçerli</th><th>Tamam</th><th>Eksik</th><th>Kritik</th></tr></thead>
          <tbody>
            {Object.entries(SECTIONS).map(([n, name]) => {
              const s = bySection[n];
              if (!s) return <tr key={n} className="out"><td>{n}</td><td>{name}</td><td className="dist" /><td colSpan={4}>Kapsam dışı</td></tr>;
              const active = section === s.section;
              return (
                <tr key={n} className={active ? "active" : ""}>
                  <td>{n}</td>
                  <td><button type="button" className="link" aria-pressed={active} title="Bu bölümün bulgularını göster" onClick={() => setSection(active ? null : s.section)}>{name}</button></td>
                  <td className="dist"><Bar done={s.complete} open={s.open - s.criticalCount} crit={s.criticalCount} scale={widest} /></td>
                  <td>{s.total - s.notApplicable}</td><td>{s.complete}</td>
                  <td>{s.open > 0 ? <strong>{s.open}</strong> : "–"}</td>
                  <td>{s.criticalCount > 0 ? <strong className="critical">{s.criticalCount}</strong> : "–"}</td>
                </tr>
              );
            })}
          </tbody>
          <tfoot><tr><td /><td>Toplam</td><td className="dist" /><td>{applicable}</td><td>{data.complete}</td><td>{data.open}</td><td>{critical}</td></tr></tfoot>
        </table>
      </div>

      <div className="list-head">
        <h2>{section ? `Bulgular: ${section}. ${SECTIONS[section]}` : "Bulgular"}</h2>
        {section && <button type="button" className="link" onClick={() => setSection(null)}>Bütün bölümleri göster</button>}
        <Search value={query} onChange={setQuery} label="Bulgu ara" />
        <Filters label="Önem derecesi" value={severity} onChange={setSeverity} items={[
          { key: "", label: "Tümü", count: data.findings.length },
          ...Object.entries(SEVERITY).map(([key, label]) => ({ key, label, count: count(key) })),
        ]} />
      </div>
      {visible.length === 0 && <p className="nothing">Bu filtrede bulgu yok.</p>}
      {Object.entries(SEVERITY).map(([key, label]) => {
        const items = visible.filter((f) => f.severity === key);
        if (items.length === 0) return null;
        return (
          <div key={key} className={`severity ${key.toLowerCase()}`}>
            <h3>{label}</h3>
            <ul className="findings">
              {items.map((f) => (
                <li key={f.questionId}>
                  <span className="code">{f.requirementCode}</span>
                  <span className="row-main">
                    <strong>{f.requirementTitle}</strong>
                    <span>{f.kind === "AuditorRejected" && "Denetçi kararı: "}{f.issue}</span>
                    <span className="soft">{f.recommendation}</span>
                  </span>
                  <button type="button" className="link" onClick={() => act(f)} aria-label={`${f.requirementCode}: ${actionLabel(f)}`}>{actionLabel(f)}</button>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </section>
  );
}
