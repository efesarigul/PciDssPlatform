import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { filesApi, surveyApi } from "../api";
import { SAQ_LABEL } from "./Scope";
import { Icon, PageHeader } from "../ui";
import { presetsFor } from "../presets";

const OPTIONS = [
  { value: "InPlace", label: "Uygulanıyor", desc: "Kontrol devrede ve tüm gereksinimleri karşılıyor" },
  { value: "InPlaceWithCcw", label: "Telafi edici kontrolle uygulanıyor (CCW)", desc: "Eşdeğer koruma sağlayan alternatif kontrol mevcut", justify: "Uygulanan telafi edici kontrolü ve gereksinimi neden doğrudan karşılayamadığınızı açıklayın." },
  { value: "NotApplicable", label: "Uygulanamaz", desc: "İlgili teknoloji veya süreç kurum ortamında bulunmuyor", justify: "Gereksinimin ortamınızda neden geçerli olmadığını açıklayın." },
  { value: "NotTested", label: "Test edilmedi", desc: "Kontrol mevcut olabilir ancak henüz doğrulanmadı", justify: "Bu gereksinimin neden değerlendirme dışında bırakıldığını açıklayın." },
  { value: "NotInPlace", label: "Uygulanmıyor", desc: "Kontrol henüz kurulmadı veya eksik" },
];
export const ANSWER_LABEL = Object.fromEntries(OPTIONS.map((o) => [o.value, o.label]));

export const SECTIONS = {
  1: "Ağ güvenlik kontrolleri", 2: "Güvenli yapılandırma", 3: "Saklanan hesap verisinin korunması",
  4: "İletimde kriptografi", 5: "Kötü amaçlı yazılımdan korunma", 6: "Güvenli sistem ve yazılım",
  7: "Erişimin kısıtlanması", 8: "Kimlik doğrulama", 9: "Fiziksel erişim", 10: "Kayıt ve izleme",
  11: "Güvenlik testleri", 12: "Politika ve programlar",
};

const toneOf = (val) => (
  val === "InPlace" ? "ok"
    : val === "NotInPlace" ? "bad"
    : val === "InPlaceWithCcw" || val === "NotTested" ? "mid"
    : val === "NotApplicable" ? "na" : ""
);

export default function SurveyWizard() {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const fromGap = params.get("q");
  const [saq, setSaq] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [needsScope, setNeedsScope] = useState(false);
  const commentRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    surveyApi.questions().then(({ saqType, questions: qs }) => {
      setSaq(saqType);
      setQuestions(qs);
      const init = {};
      qs.forEach((q) => { if (q.currentAnswer) init[q.id] = { value: q.currentAnswer, comment: q.currentComment ?? "" }; });
      setAnswers(init);
      const target = qs.findIndex((q) => String(q.id) === fromGap);
      const firstEmpty = qs.findIndex((q) => !q.currentAnswer);
      setStep(target !== -1 ? target : firstEmpty === -1 ? 0 : firstEmpty);
    }).catch((e) => { setError(e.message); setNeedsScope(e.message.includes("Kapsam")); });
  }, []);

  if (needsScope) return (
    <section>
      <PageHeader title="Beyan Anketi" />
      <div className="card empty-state-card">
        <span className="empty-state-icon"><Icon name="target" size={22} /></span>
        <h3>Önce kapsamınızı belirleyin</h3>
        <p className="muted">Size sorulacak PCI DSS gereksinimleri SAQ tipinize göre belirlenir.</p>
        <Link to="/scope"><button>Kapsam Belirlemeye Git <Icon name="arrowRight" size={16} /></button></Link>
      </div>
    </section>
  );
  if (error && !questions.length) return <div className="error">{error}</div>;
  if (!questions.length) return <p className="muted">Yükleniyor…</p>;

  const q = questions[step];
  const a = answers[q.id] ?? { value: null, comment: "" };
  const update = (patch) => setAnswers({ ...answers, [q.id]: { ...a, ...patch } });
  const isLast = step === questions.length - 1;
  const selected = OPTIONS.find((o) => o.value === a.value);
  const missingJustification = selected?.justify && (!a.comment.trim() || a.comment.trim().endsWith(":"));
  const presets = presetsFor(q.requirementCode, a.value);

  const applyPreset = (text) => {
    update({ comment: text.endsWith(":") ? `${text} ` : text });
    requestAnimationFrame(() => {
      const el = commentRef.current;
      if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
    });
  };

  const quickUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true); setError("");
    try {
      await filesApi.upload(file, q.requirementCode);
      setQuestions((qs) => qs.map((item) => (
        item.requirementCode === q.requirementCode ? { ...item, evidenceUploaded: true } : item
      )));
    } catch (err) { setError(err.message); } finally { setUploading(false); }
  };

  const sections = [...new Set(questions.map((x) => x.section))];
  const inSection = questions.filter((x) => x.section === q.section);
  const answeredCount = Object.keys(answers).length;
  const firstUnansweredIdx = questions.findIndex((x) => !answers[x.id]);

  const next = async () => {
    setSaving(true); setError("");
    try {
      await surveyApi.save([{ questionId: q.id, value: a.value, comment: a.comment }]);
      if (fromGap) nav("/gap");
      else isLast ? nav("/evidence") : setStep(step + 1);
    } catch (e) { setError(e.message); } finally { setSaving(false); }
  };

  return (
    <section>
      <PageHeader title="Beyan Anketi" badge={`SAQ ${SAQ_LABEL[saq]}`}
        subtitle="Her cevap kaydedilir; sol menüden istediğiniz bölüme veya gereksinime geçebilirsiniz.">
        {firstUnansweredIdx !== -1 && firstUnansweredIdx !== step && (
          <button className="ghost sm" onClick={() => setStep(firstUnansweredIdx)}>
            Boş soruya atla <Icon name="arrowRight" size={14} />
          </button>
        )}
      </PageHeader>

      <div className="survey-workbench">
        <aside className="survey-rail">
          <div className="card rail-card">
            <div className="rail-progress">
              <div className="rail-progress-top">
                <strong>{answeredCount} / {questions.length}</strong>
                <span className="muted small">cevaplandı</span>
              </div>
              <div className="progress">
                <div style={{ width: `${(answeredCount / questions.length) * 100}%` }} />
              </div>
            </div>

            <div className="rail-sections">
              {sections.map((s) => {
                const secQs = questions.filter((x) => x.section === s);
                const doneCount = secQs.filter((x) => answers[x.id]?.value).length;
                const allDone = doneCount === secQs.length;
                const isCurrent = s === q.section;
                return (
                  <div key={s} className={`rail-sec ${isCurrent ? "current" : ""}`}>
                    <button type="button" className="rail-sec-btn"
                      onClick={() => setStep(questions.findIndex((x) => x.section === s))}>
                      <span className={`rail-sec-no ${allDone ? "done" : ""}`}>
                        {allDone ? <Icon name="check" size={12} /> : s}
                      </span>
                      <span className="rail-sec-name">{SECTIONS[s] ?? `Ek ${s}`}</span>
                      <span className="rail-sec-count">{doneCount}/{secQs.length}</span>
                    </button>

                    {isCurrent && (
                      <div className="rail-subpills">
                        {secQs.map((sq) => {
                          const idx = questions.indexOf(sq);
                          const tone = toneOf(answers[sq.id]?.value);
                          return (
                            <button key={sq.id} type="button"
                              onClick={() => setStep(idx)}
                              className={`subpill ${idx === step ? "active" : ""} ${tone}`}
                              title={sq.requirementTitle}>
                              {sq.requirementCode}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </aside>

        <div className="survey-stage">
          <div className="card question-card">
            <div className="question-meta">
              <div className="question-badges">
                <span className="code">{q.requirementCode}</span>
                <span className="req-title-pill">{q.requirementTitle}</span>
                {q.review && !q.review.stale && (
                  <span className={`badge ${q.review.decision === "Approved" ? "state-approved" : "state-rejected"}`}>
                    Denetçi: {q.review.decision === "Approved" ? "Onaylandı" : "Reddedildi"}
                  </span>
                )}
              </div>
              <span className="question-pos">
                {inSection.indexOf(q) + 1}/{inSection.length} · Toplam {step + 1}/{questions.length}
              </span>
            </div>

            <h3>{q.text}</h3>
            <p className="req-desc">{q.requirementDescription}</p>

            {q.review && !q.review.stale && q.review.decision === "Rejected" && q.review.note && (
              <div className="error">
                <Icon name="shield" size={16} />
                <span><strong>Denetçi notu ({q.review.auditorName}):</strong> {q.review.note}</span>
              </div>
            )}

            <div className="answer-tiles">
              {OPTIONS.map((o) => (
                <label key={o.value} className={`answer-tile answer-${o.value} ${a.value === o.value ? "selected" : ""}`}>
                  <input type="radio" name={`q${q.id}`} checked={a.value === o.value} onChange={() => update({ value: o.value })} />
                  <span className="answer-tile-body">
                    <strong>{o.label}</strong>
                    <span>{o.desc}</span>
                  </span>
                </label>
              ))}
            </div>

            {presets.length > 0 && (
              <div className="presets">
                <span className="presets-label">Hazır gerekçeler</span>
                <div className="presets-list">
                  {presets.map((p) => (
                    <button key={p.text} type="button" onClick={() => applyPreset(p.text)}
                      className={`preset ${p.specific ? "specific" : ""} ${a.comment === p.text ? "on" : ""}`}>
                      {p.specific && <span className="preset-tag">Özel</span>}
                      {p.text}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <label className="comment-field">
              <span>{selected?.justify ? "Gerekçe (zorunlu)" : "Açıklama (opsiyonel)"}</span>
              <textarea ref={commentRef} rows={3} value={a.comment} onChange={(e) => update({ comment: e.target.value })}
                placeholder={selected?.justify ?? "Mevcut kontrolü kısaca açıklayın…"} />
            </label>

            {q.evidenceRequired && (a.value === "InPlace" || a.value === "InPlaceWithCcw") && (
              <div className={`evidence-inline-box ${q.evidenceUploaded ? "ok" : "warn"}`}>
                <div className="evidence-inline-copy">
                  <Icon name={q.evidenceUploaded ? "checkCircle" : "file"} size={18} />
                  <div>
                    {q.evidenceUploaded
                      ? <strong>Kanıt belgesi yüklendi.</strong>
                      : <strong>Beklenen kanıt: {q.evidenceHint}</strong>}
                    <span>
                      {q.evidenceUploaded
                        ? "İsterseniz ek belge yükleyebilirsiniz."
                        : "Kanıt yüklenmezse Gap Analizinde eksik sayılır."}
                    </span>
                  </div>
                </div>
                <input ref={fileInputRef} type="file" accept=".pdf,.docx,.txt,.md" hidden onChange={quickUpload} />
                <button type="button" className="ghost sm" disabled={uploading} onClick={() => fileInputRef.current?.click()}>
                  <Icon name="upload" size={14} />
                  {uploading ? "Yükleniyor…" : q.evidenceUploaded ? "Ek belge yükle" : "Kanıt yükle"}
                </button>
              </div>
            )}

            {error && <div className="error"><Icon name="alert" size={16} /><span>{error}</span></div>}

            <div className="actions">
              {fromGap
                ? <button className="ghost" onClick={() => nav("/gap")}><Icon name="arrowLeft" size={16} /> Gap Analizine Dön</button>
                : <button className="ghost" disabled={step === 0} onClick={() => setStep(step - 1)}><Icon name="arrowLeft" size={16} /> Geri</button>}
              <button disabled={!a.value || missingJustification || saving} onClick={next}>
                {saving ? "Kaydediliyor…" : fromGap ? "Kaydet ve Dön" : isLast ? "Bitir, Kanıtlara Geç" : "Kaydet ve İlerle"}
                {!saving && <Icon name="arrowRight" size={16} />}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
