import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { filesApi, surveyApi } from "../api";
import { SAQ_LABEL } from "./Scope";
import { ErrorNote, NeedsScope } from "../ui";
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

  if (needsScope) return <NeedsScope title="Beyan anketi">Size sorulacak PCI DSS gereksinimleri SAQ tipinize göre belirlenir.</NeedsScope>;
  if (error && !questions.length) return <ErrorNote>{error}</ErrorNote>;
  if (!questions.length) return <p className="soft">Yükleniyor…</p>;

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
    <section className="survey">
      <aside className="contents">
        <h1>Beyan anketi</h1>
        <p>SAQ {SAQ_LABEL[saq]}. {questions.length} gereksinimden {answeredCount} tanesi yanıtlandı.</p>
        {firstUnansweredIdx !== -1 && firstUnansweredIdx !== step && (
          <button type="button" className="link" onClick={() => setStep(firstUnansweredIdx)}>İlk boş soruya git</button>
        )}
        <ol>
          {[...new Set(questions.map((x) => x.section))].map((s) => {
            const qs = questions.filter((x) => x.section === s);
            const done = qs.filter((x) => answers[x.id]?.value).length;
            const current = s === q.section;
            return (
              <li key={s}>
                <button type="button" aria-current={current ? "true" : undefined} onClick={() => setStep(questions.indexOf(qs[0]))}>
                  <span>{s}.</span><span>{SECTIONS[s] ?? `Ek ${s}`}</span><span className={done === qs.length ? "done" : "left"}>{done}/{qs.length}</span>
                </button>
                {current && (
                  <div className="codes">
                    {inSection.map((sq) => {
                      const empty = !answers[sq.id]?.value;
                      return (
                        <button key={sq.id} type="button" className={empty ? "empty" : ""} aria-current={sq.id === q.id ? "step" : undefined}
                          title={sq.requirementTitle} aria-label={`${sq.requirementCode} ${sq.requirementTitle}${empty ? ", boş" : ""}`}
                          onClick={() => setStep(questions.indexOf(sq))}>{sq.requirementCode}</button>
                      );
                    })}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </aside>

      <article className="question">
        <header>
          <p className="soft">Soru {step + 1} / {questions.length}</p>
          <h2><span className="question-code">{q.requirementCode}</span> {q.requirementTitle}</h2>
          <p className="asked">{q.text}</p>
          <p className="soft">{q.requirementDescription}</p>
        </header>

        {q.review && !q.review.stale && (
          <p className={q.review.decision === "Approved" ? "note" : "note bad"}>
            <strong>Denetçi {q.review.decision === "Approved" ? "onayladı" : "reddetti"}.</strong>
            {q.review.decision === "Rejected" && q.review.note && <> {q.review.note} ({q.review.auditorName})</>}
          </p>
        )}

        <fieldset>
          <legend className="sr">Cevabınız</legend>
          {OPTIONS.map((o) => (
            <label key={o.value} className="pick">
              <input type="radio" name={`q${q.id}`} checked={a.value === o.value} onChange={() => update({ value: o.value })} />
              <span><strong>{o.label}</strong><span>{o.desc}</span></span>
            </label>
          ))}
        </fieldset>

        {presets.length > 0 && (
          <div className="presets">
            <p>Hazır bir gerekçeyle başlayın:</p>
            {presets.map((p) => (
              <button key={p.text} type="button" aria-pressed={a.comment === p.text} onClick={() => applyPreset(p.text)}>
                {p.text}{p.specific && <span className="soft"> Bu gereksinime özel</span>}
              </button>
            ))}
          </div>
        )}

        <label className="field">
          {selected?.justify ? "Gerekçe (zorunlu)" : "Açıklama (isteğe bağlı)"}
          <textarea ref={commentRef} rows={3} value={a.comment} onChange={(e) => update({ comment: e.target.value })}
            placeholder={selected?.justify ?? "Mevcut kontrolü kısaca açıklayın"} />
        </label>

        {q.evidenceRequired && (a.value === "InPlace" || a.value === "InPlaceWithCcw") && (
          <div className="ask-evidence">
            <p>
              <strong>{q.evidenceUploaded ? "Kanıt belgesi yüklendi." : `Beklenen kanıt: ${q.evidenceHint}`}</strong>
              <span className="soft">{q.evidenceUploaded ? "İsterseniz ek belge yükleyebilirsiniz." : "Kanıt yüklenmezse gap analizinde eksik sayılır."}</span>
            </p>
            <input ref={fileInputRef} type="file" accept=".pdf,.docx,.txt,.md" hidden onChange={quickUpload} />
            <button type="button" className="quiet" disabled={uploading} onClick={() => fileInputRef.current?.click()}>
              {uploading ? "Yükleniyor…" : q.evidenceUploaded ? "Ek belge yükle" : "Kanıt yükle"}
            </button>
          </div>
        )}

        <ErrorNote>{error}</ErrorNote>

        <div className="actions">
          <button disabled={!a.value || missingJustification || saving} onClick={next}>
            {saving ? "Kaydediliyor…" : fromGap ? "Kaydet ve dön" : isLast ? "Bitir, kanıtlara geç" : "Kaydet ve ilerle"}
          </button>
          {fromGap
            ? <button type="button" className="link" onClick={() => nav("/gap")}>Gap analizine dön</button>
            : <button type="button" className="link" disabled={step === 0} onClick={() => setStep(step - 1)}>Önceki soru</button>}
        </div>
      </article>
    </section>
  );
}
