import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { auditApi } from "../api";
import { ErrorNote, Filters, PageHeader, Search } from "../ui";
import { SAQ_LABEL } from "./Scope";
import { ANSWER_LABEL } from "./SurveyWizard";

const fmtDate = (d) => new Date(d).toLocaleString("tr-TR", { dateStyle: "short", timeStyle: "short" });

const STATE = {
  Ready: { label: "İnceleme bekliyor" },
  Stale: { label: "Kanıt değişti" },
  Approved: { label: "Onaylandı" },
  Rejected: { label: "Reddedildi" },
};
const FILTERS = [
  { key: "todo", label: "İncelenecek", match: (s) => s === "Ready" || s === "Stale" },
  { key: "Approved", label: "Onaylanan", match: (s) => s === "Approved" },
  { key: "Rejected", label: "Reddedilen", match: (s) => s === "Rejected" },
  { key: "all", label: "Tümü", match: () => true },
];

export function AuditOrgs() {
  const [orgs, setOrgs] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => { auditApi.orgs().then(setOrgs).catch((e) => setError(e.message)); }, []);

  return (
    <section>
      <PageHeader title="Kurumlar" subtitle="Size erişim veren kurumlar ve inceleme bekleyen kanıtlı beyanları." />
      <ErrorNote>{error}</ErrorNote>
      {orgs === null && !error && <p className="soft">Yükleniyor…</p>}
      {orgs?.length === 0 && (
        <div className="blank"><h2>Henüz kurum yok</h2><p>Kurumlar kendi panellerindeki Denetçiler sayfasından e-posta adresinizle erişim verebilir.</p></div>
      )}
      {orgs?.length > 0 && (
        <ul className="rows orgs">
          {orgs.map((o) => (
            <li key={o.organizationId}>
              <Link to={`/audit/${o.organizationId}`}>
                <span className="row-main"><strong>{o.name}</strong>
                  <span className="soft">{o.saqType ? `SAQ ${SAQ_LABEL[o.saqType]}` : "Kapsam belirlenmemiş"}, {o.evidenced} kanıtlı beyan, {o.approved} onaylı, {o.rejected} reddedilen</span></span>
                <span>{o.ready > 0 ? <strong>{o.ready} beyan sizi bekliyor</strong> : <span className="soft">Bekleyen yok</span>}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function AuditReview() {
  const { orgId } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("todo");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(null);

  const load = () => auditApi.org(orgId).then(setData).catch((e) => setError(e.message));
  useEffect(() => { load(); }, [orgId]);

  const back = <Link to="/audit" className="back">Bütün kurumlar</Link>;
  if (error && !data) return <section>{back}<ErrorNote>{error}</ErrorNote></section>;
  if (!data) return <p className="soft">Yükleniyor…</p>;

  const f = FILTERS.find((x) => x.key === filter);
  const count = (key) => data.items.filter((i) => FILTERS.find((x) => x.key === key).match(i.state)).length;
  const visible = data.items.filter((i) => {
    if (!f.match(i.state)) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return i.question.requirementCode.toLowerCase().includes(q)
      || i.question.requirementTitle.toLowerCase().includes(q);
  });

  return (
    <section>
      {back}
      <PageHeader title={data.name} badge={`SAQ ${SAQ_LABEL[data.saqType]}`}
        subtitle="Kurumun beyanını ve yüklediği belgeleri inceleyin. Ret kararınız kuruma kritik bulgu olarak gösterilir." />
      <ErrorNote>{error}</ErrorNote>

      <div className="list-head">
        <h2>Kanıtlı beyanlar</h2>
        <Search value={query} onChange={setQuery} label="Gereksinim ara" />
        <Filters label="İnceleme durumu" value={filter} onChange={setFilter} items={FILTERS.map((x) => ({ key: x.key, label: x.label, count: count(x.key) }))} />
      </div>
      {data.declarationOnly > 0 && <p className="soft">{data.declarationOnly} gereksinim yalnızca beyanla işaretlenmiş, henüz kanıt yüklenmemiş.</p>}

      {visible.length === 0 && <p className="nothing">Bu filtrede beyan yok.</p>}
      <div className="reviews">
        {visible.map((item) => (
          <ReviewItem key={item.question.id} item={item} orgId={orgId} open={open === item.question.id}
            onToggle={() => setOpen(open === item.question.id ? null : item.question.id)}
            onSaved={load} />
        ))}
      </div>
    </section>
  );
}

function ReviewItem({ item, orgId, open, onToggle, onSaved }) {
  const { question: q, state, files } = item;
  const st = STATE[state];
  const r = q.review;
  const [note, setNote] = useState(r?.note ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const decide = async (decision) => {
    setBusy(true);
    setError("");
    try { await auditApi.review(orgId, q.id, decision, note); onSaved(); }
    catch (e) { setError(e.message); } finally { setBusy(false); }
  };

  const openFile = async (f) => {
    const inline = !/\.docx$/i.test(f.fileName);
    const w = inline ? window.open("", "_blank") : null;
    try {
      const url = URL.createObjectURL(await auditApi.file(orgId, f.id));
      if (w) w.location.href = url;
      else { const a = document.createElement("a"); a.href = url; a.download = f.fileName; a.click(); }
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (e) { w?.close(); setError(e.message); }
  };

  return (
    <div className={`review ${open ? "open" : ""}`}>
      <button type="button" className="review-head" onClick={onToggle} aria-expanded={open}>
        <span className="num code">{q.requirementCode}</span>
        <strong>{q.requirementTitle}</strong>
        <span className="soft">{files.length} belge</span>
        <span className={`state ${state.toLowerCase()}`}>{st.label}</span>
      </button>

      {open && (
        <div className="review-body">
          <div>
            <h3>Kurumun beyanı</h3>
            <p>{q.text}</p>
            <p className="declared">{ANSWER_LABEL[q.currentAnswer]}</p>
            {q.currentComment && <p>“{q.currentComment}”</p>}
            {q.evidenceHint && <p className="soft">Beklenen kanıt: {q.evidenceHint}</p>}
          </div>
          <div>
            <h3>Belgeler</h3>
            <ul className="docs">
              {files.map((f) => (
                <li key={f.id}><button type="button" className="link" onClick={() => openFile(f)}>{f.fileName}</button><span className="soft num">{fmtDate(f.uploadedAt)}</span></li>
              ))}
            </ul>

            {r && (
              <p className={r.decision === "Approved" ? "note" : "note bad"}>
                <strong>{r.decision === "Approved" ? "Onaylandı" : "Reddedildi"}.</strong> {r.auditorName}, {fmtDate(r.reviewedAt)}.
                {r.stale && " Bu karardan sonra yeni kanıt yüklendi."}
                {r.note && <span>{r.note}</span>}
              </p>
            )}

            <label className="field">Denetçi notu (ret için zorunlu)
              <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} maxLength={2000} />
            </label>
            <ErrorNote>{error}</ErrorNote>
            <div className="actions">
              <button type="button" disabled={busy} onClick={() => decide("Approved")}>Onayla</button>
              <button type="button" className="quiet bad" disabled={busy} onClick={() => decide("Rejected")}>Reddet</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
