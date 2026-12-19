import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { auditApi } from "../api";
import { Icon, PageHeader } from "../ui";
import { SAQ_LABEL } from "./Scope";
import { ANSWER_LABEL } from "./SurveyWizard";

const fmtDate = (d) => new Date(d).toLocaleString("tr-TR", { dateStyle: "short", timeStyle: "short" });

// Denetçi kuyruğundaki bir kalemin durumu
const STATE = {
  Ready: { label: "İnceleme bekliyor", cls: "state-ready" },
  Stale: { label: "Kanıt değişti, yeniden incele", cls: "state-stale" },
  Approved: { label: "Onaylandı", cls: "state-approved" },
  Rejected: { label: "Reddedildi", cls: "state-rejected" },
};
const FILTERS = [
  { key: "todo", label: "İncelenecek", match: (s) => s === "Ready" || s === "Stale" },
  { key: "Approved", label: "Onaylanan", match: (s) => s === "Approved" },
  { key: "Rejected", label: "Reddedilen", match: (s) => s === "Rejected" },
  { key: "all", label: "Tümü", match: () => true },
];

// ---------------- Kurum portföyü ----------------
export function AuditOrgs() {
  const nav = useNavigate();
  const [orgs, setOrgs] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => { auditApi.orgs().then(setOrgs).catch((e) => setError(e.message)); }, []);

  return (
    <section>
      <PageHeader eyebrow="Bağımsız Denetçi Çalışma Alanı" title="Yetkili Kurumlar"
        subtitle="Size inceleme yetkisi veren müşteri kurumlar. Kurumların kanıt belgesi yüklediği beyanlar değerlendirmeniz için kuyruğa düşer." />
      {error && <div className="error">{error}</div>}

      {orgs === null && !error && <p className="muted">Yükleniyor…</p>}
      {orgs?.length === 0 && (
        <div className="card empty-state-card">
          <span className="empty-state-icon"><Icon name="building" size={24} /></span>
          <h3>Henüz atanmış kurum bulunmuyor</h3>
          <p className="muted">Müşteri kurumlar kendi panellerindeki "Denetçi Erişimi" ekranından e-posta adresinizle size yetki verebilir.</p>
        </div>
      )}

      {orgs && orgs.length > 0 && (
        <div className="org-portfolio-grid">
          {orgs.map((o) => (
            <div key={o.organizationId} className="card org-dossier-card" onClick={() => nav(`/audit/${o.organizationId}`)} role="button" tabIndex={0}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && nav(`/audit/${o.organizationId}`)}>
              <div className="org-dossier-top">
                <span className="org-dossier-icon"><Icon name="building" size={20} /></span>
                {o.saqType ? <span className="code">SAQ {SAQ_LABEL[o.saqType]}</span> : <span className="badge">Kapsam yok</span>}
              </div>

              <h3 className="org-dossier-name">{o.name}</h3>

              <div className="org-dossier-metrics">
                <div>
                  <span>Kanıtlı beyan</span>
                  <strong>{o.evidenced}</strong>
                </div>
                <div>
                  <span>Onaylı</span>
                  <strong className="ok-text">{o.approved}</strong>
                </div>
                <div>
                  <span>Reddedilen</span>
                  <strong className="error-text">{o.rejected}</strong>
                </div>
              </div>

              <div className="org-dossier-foot">
                {o.ready > 0
                  ? <span className="badge state-ready">{o.ready} kalem inceleme bekliyor</span>
                  : <span className="muted small">Bekleyen kalem yok</span>}
                <span className="dossier-open-link">İncele <Icon name="arrowRight" size={14} /></span>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

// ---------------- Kurum inceleme ekranı ----------------
export function AuditReview() {
  const { orgId } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("todo");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(null);

  const load = () => auditApi.org(orgId).then(setData).catch((e) => setError(e.message));
  useEffect(() => { load(); }, [orgId]);

  if (error && !data) return (
    <section>
      <Link to="/audit" className="back-link"><Icon name="arrowLeft" size={14} /> Yetkili Kurumlar</Link>
      <div className="error">{error}</div>
    </section>
  );
  if (!data) return <p className="muted">Yükleniyor…</p>;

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
      <Link to="/audit" className="back-link"><Icon name="arrowLeft" size={14} /> Yetkili Kurumlara Dön</Link>
      <PageHeader eyebrow={`Denetim Dosyası · SAQ ${SAQ_LABEL[data.saqType]}`} title={data.name}
        subtitle="Kurumun beyanını ve yüklediği kanıt belgelerini inceleyin. Kararınız kurumun Gap Analizine anında yansır; ret gerekçeniz kuruma kritik bulgu olarak iletilir." />

      <div className="audit-kpi-strip">
        <div className="card mini-stat"><span>Toplam Kanıtlı Beyan</span><strong>{data.items.length}</strong></div>
        <div className="card mini-stat"><span>İnceleme Bekleyen</span><strong>{count("todo")}</strong></div>
        <div className="card mini-stat"><span>Onaylanan</span><strong className="ok-text">{count("Approved")}</strong></div>
        <div className="card mini-stat"><span>Reddedilen</span><strong className="error-text">{count("Rejected")}</strong></div>
      </div>

      {data.declarationOnly > 0 && (
        <div className="hint neutral audit-hint">
          <Icon name="info" size={16} />
          <span><strong>{data.declarationOnly} gereksinim</strong> kurum tarafından yalnızca beyanla işaretlenmiş, henüz kanıt yüklenmemiş.
            Kanıtsız beyanlar denetim kuyruğuna dahil edilmez.</span>
        </div>
      )}
      {error && <div className="error">{error}</div>}

      <div className="section-head findings-toolbar">
        <h2>Kanıtlı Beyan Kuyruğu</h2>
        <div className="findings-filters">
          <div className="search-box">
            <Icon name="search" size={15} />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Gereksinim ara…" />
          </div>
          <div className="chips">
            {FILTERS.map((x) => (
              <button key={x.key} className={`chip ${filter === x.key ? "on" : ""}`} onClick={() => setFilter(x.key)}>
                {x.label} <b>{count(x.key)}</b>
              </button>
            ))}
          </div>
        </div>
      </div>

      {visible.length === 0 && <div className="card empty"><Icon name="checkCircle" size={22} /> Bu filtrede incelenecek kalem yok.</div>}
      <div className="review-list">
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

  // Dosya oturum belirteciyle indirilir; PDF ve metin yeni sekmede açılır, DOCX indirilir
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
    <div className={`review-item ${open ? "open" : ""}`}>
      <button className="review-head" onClick={onToggle} aria-expanded={open}>
        <span className={`chev ${open ? "open" : ""}`}>›</span>
        <span className="code">{q.requirementCode}</span>
        <span className="review-title">{q.requirementTitle}</span>
        <span className="muted small nowrap">{files.length} belge</span>
        <span className={`badge ${st.cls}`}>{st.label}</span>
      </button>

      {open && (
        <div className="review-body">
          <div className="review-grid">
            <div className="review-block">
              <h4>Kurum Beyanı ve Açıklaması</h4>
              <p className="review-q">{q.text}</p>
              <div className="declared-pill">Beyan: <strong>{ANSWER_LABEL[q.currentAnswer]}</strong></div>
              {q.currentComment && <blockquote>{q.currentComment}</blockquote>}
              {q.evidenceHint && <p className="muted small">Beklenen kanıt türü: {q.evidenceHint}</p>}
            </div>

            <div className="review-block">
              <h4>Ekli Kanıt Belgeleri ({files.length})</h4>
              {files.map((f) => (
                <div key={f.id} className="doc">
                  <div className="doc-row">
                    <Icon name="file" size={16} className="file-icon" />
                    <span className="file-name" title={f.fileName}>{f.fileName}</span>
                    <button type="button" className="ghost sm" onClick={() => openFile(f)}>
                      <Icon name="external" size={13} /> İncele
                    </button>
                  </div>
                  <span className="muted small">Yüklenme: {fmtDate(f.uploadedAt)}</span>
                </div>
              ))}
            </div>
          </div>

          {r && (
            <div className={`review-last ${r.decision === "Approved" ? "ok" : "bad"}`}>
              <Icon name={r.decision === "Approved" ? "checkCircle" : "alert"} size={16} />
              <span>
                <strong>{r.decision === "Approved" ? "Onaylandı" : "Reddedildi"}</strong> · {r.auditorName} · {fmtDate(r.reviewedAt)}
                {r.stale && <em> · Bu karardan sonra yeni kanıt yüklendi; karar yenilenmeli.</em>}
                {r.note && <span className="review-note">{r.note}</span>}
              </span>
            </div>
          )}

          <div className="review-actions">
            <label>Denetçi Değerlendirme Notu <span className="muted small">(ret kararında zorunludur; kurum bu notu bulgu olarak görür)</span>
              <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} maxLength={2000}
                placeholder="Örn. Kural setinde gözden geçirme tarihi bulunmuyor; son 6 aya ait imzalı tutanağı yükleyin." />
            </label>
            {error && <div className="error">{error}</div>}
            <div className="review-buttons">
              <button type="button" className="danger" disabled={busy} onClick={() => decide("Rejected")}><Icon name="x" size={16} /> Reddet</button>
              <button type="button" className="approve" disabled={busy} onClick={() => decide("Approved")}><Icon name="check" size={16} /> Onayla</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
