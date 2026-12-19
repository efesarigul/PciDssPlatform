import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { authApi } from "../api";
import { Icon, Logo } from "../ui";

const POINTS = [
  { no: "I", title: "Otomatik kapsam belirleme", text: "Ödeme kanallarınıza göre doğru SAQ tipi ve yalnızca ilgili sorular" },
  { no: "II", title: "Kanıtlı beyan", text: "Her beyan belgeyle desteklenir, belgelerin bütünlüğü kayıt altına alınır" },
  { no: "III", title: "Gap analizi paneli", text: "Kaç eksik kaldığı ve her birinin ne olduğu tek ekranda" },
];

export default function Login() {
  const nav = useNavigate();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ fullName: "", email: "", password: "", organizationName: "", isAuditor: false });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  // Denetçi hesabı her zaman denetçi paneline gider
  const run = async (call, to) => {
    setError(""); setBusy(true);
    try {
      const res = await call();
      localStorage.setItem("token", res.token);
      localStorage.setItem("org", res.organizationName);
      localStorage.setItem("role", res.role);
      nav(res.role === "Auditor" ? "/audit" : to);
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  const submit = (e) => {
    e.preventDefault();
    run(() => (mode === "login" ? authApi.login(form.email, form.password) : authApi.register(form)), "/survey");
  };
  // Demo kurumu her girişte hazır başlangıç durumuna sıfırlanır
  const demo = () => run(authApi.demo, "/scope");
  // Demo denetçi, demo kurumu sıfırlamadan onun kanıtlı beyanlarını inceler
  const demoAuditor = () => run(authApi.demoAuditor, "/audit");

  return (
    <div className="broadsheet">
      <header className="broadsheet-head">
        <Logo />
        <div className="broadsheet-meta">
          <span>STANDART: PCI DSS v4.0.1</span>
          <span className="sep">/</span>
          <span>KAPSAM: SAQ A – SAQ D</span>
          <span className="sep">/</span>
          <span><Icon name="lock" size={12} /> Her kurum yalnızca kendi verisini görür</span>
        </div>
      </header>

      <div className="broadsheet-body">
        <section className="editorial-col">
          <div className="editorial-kicker">ÖN DEĞERLENDİRME VE UYUM ÇALIŞMA ALANI</div>
          <h1>Denetimden önce <em>eksiklerinizi</em> görün.</h1>
          <p className="editorial-lead">
            Kart ödemesi kabul eden kurumlar için uyum ön değerlendirmesi: beyan edin, kanıt yükleyin,
            hazırlık durumunuzu resmi denetim başlamadan önce net sayılarla görün.
          </p>

          <dl className="editorial-index">
            {POINTS.map((p) => (
              <div key={p.title} className="editorial-row">
                <dt>
                  <span className="roman">{p.no}.</span>
                  <strong>{p.title}</strong>
                </dt>
                <dd>{p.text}</dd>
              </div>
            ))}
          </dl>

          <div className="ledger-sample" aria-hidden="true">
            <div className="ledger-sample-head">
              <span>ÖRNEK DENETİM KAYDI — SAQ A-EP</span>
              <span>SHA-256 DOĞRULAMALI</span>
            </div>
            <div className="ledger-sample-line">
              <span className="mono-ref">1.4.1</span>
              <span className="sample-desc">Güvenilir ve güvenilmeyen ağlar arasında NSC</span>
              <span className="stamp ok">KANITLI · ONAYLI</span>
            </div>
            <div className="ledger-sample-line">
              <span className="mono-ref">10.4.1</span>
              <span className="sample-desc">Denetim kayıtlarının günlük gözden geçirilmesi</span>
              <span className="stamp warn">EKSİK KANIT</span>
            </div>
            <div className="ledger-sample-line">
              <span className="mono-ref">6.4.3</span>
              <span className="sample-desc">Ödeme sayfası betiklerinin envanteri ve bütünlüğü</span>
              <span className="stamp err">KRİTİK AÇIK</span>
            </div>
          </div>
        </section>

        <aside className="sheet-col">
          <div className="paper-sheet">
            <div className="sheet-tabs" role="tablist" aria-label="Giriş veya kayıt">
              <button type="button" role="tab" aria-selected={mode === "login"}
                className={mode === "login" ? "on" : ""} onClick={() => { setMode("login"); setError(""); }}>
                Giriş Yap
              </button>
              <button type="button" role="tab" aria-selected={mode === "register"}
                className={mode === "register" ? "on" : ""} onClick={() => { setMode("register"); setError(""); }}>
                Yeni Kayıt Aç
              </button>
            </div>

            <form className="sheet-form" onSubmit={submit}>
              <div className="sheet-title">
                <h2>{mode === "login" ? "Tekrar hoş geldiniz" : form.isAuditor ? "Denetçi hesabı oluşturun" : "Kurum kaydı oluşturun"}</h2>
                <p className="muted">
                  {mode === "login" ? "Hesabınıza giriş yapın."
                    : form.isAuditor ? "Kurumların size verdiği erişimle kanıtlı beyanlarını inceleyin."
                    : "Değerlendirmeye başlamak için kurumunuzu kaydedin."}
                </p>
              </div>

              {mode === "register" && (
                <>
                  <div className="segmented" role="radiogroup" aria-label="Hesap türü">
                    {[[false, "Kurum"], [true, "Denetçi"]].map(([v, label]) => (
                      <button key={label} type="button" role="radio" aria-checked={form.isAuditor === v}
                        className={form.isAuditor === v ? "on" : ""} onClick={() => setForm({ ...form, isAuditor: v })}>{label}</button>
                    ))}
                  </div>
                  <label>Ad Soyad<input required value={form.fullName} onChange={set("fullName")} /></label>
                  <label>{form.isAuditor ? "Denetim Firması" : "Kurum Adı"}
                    <input required value={form.organizationName} onChange={set("organizationName")} />
                  </label>
                </>
              )}

              <label>E-posta<input type="email" required value={form.email} onChange={set("email")} placeholder="ad@kurum.com" /></label>
              <label>Parola<input type="password" required minLength={12} value={form.password} onChange={set("password")}
                placeholder="En az 12 karakter" /></label>

              {error && <div className="error"><Icon name="alert" size={16} /><span>{error}</span></div>}

              <button className="block" disabled={busy}>
                {busy ? "Lütfen bekleyin…" : mode === "login" ? "Giriş yap" : "Kayıt ol"}
                {!busy && <Icon name="arrowRight" size={15} />}
              </button>
            </form>

            <div className="perforation">
              <div className="perforation-label">HAZIR SUNUM GEÇİŞİ</div>
              <button type="button" className="ticket-btn" disabled={busy} onClick={demo}>
                <span className="ticket-code">SAQ A-EP</span>
                <span className="ticket-copy">
                  <strong>Demo kurumla giriş</strong>
                  <span>Örnek e-ticaret kurumu, hazır beyan ve kanıtlarla açılır</span>
                </span>
                <Icon name="arrowRight" size={15} />
              </button>
              <button type="button" className="ticket-btn" disabled={busy} onClick={demoAuditor}>
                <span className="ticket-code alt">DENETÇİ</span>
                <span className="ticket-copy">
                  <strong>Demo denetçiyle giriş</strong>
                  <span>Demo kurumun kanıtlı beyanlarını denetçi gözüyle inceleyin</span>
                </span>
                <Icon name="arrowRight" size={15} />
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
