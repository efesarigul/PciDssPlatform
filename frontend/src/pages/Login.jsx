import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { authApi } from "../api";
import { Icon, Logo } from "../ui";

const POINTS = [
  { no: "01", icon: "target", title: "Otomatik kapsam belirleme", text: "Ödeme kanallarınıza göre doğru SAQ tipi ve yalnızca ilgili sorular" },
  { no: "02", icon: "clipboard", title: "Kanıtlı beyan", text: "Her beyan belgeyle desteklenir, belgelerin bütünlüğü kayıt altına alınır" },
  { no: "03", icon: "chart", title: "Gap analizi paneli", text: "Kaç eksik kaldığı ve her birinin ne olduğu tek ekranda" },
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
    <div className="landing-shell">
      <header className="landing-topbar">
        <Logo />
        <div className="landing-badges">
          <span className="tech-pill"><Icon name="layers" size={13} /> 12 Ana Gereksinim · SAQ A – D</span>
          <span className="tech-pill secure"><Icon name="lock" size={13} /> Çok kiracılı izole veri mimarisi</span>
        </div>
      </header>

      <div className="landing-grid">
        <section className="landing-showcase">
          <div className="showcase-head">
            <span className="eyebrow">PCI DSS v4.0.1 · Ön değerlendirme platformu</span>
            <h1>Denetimden önce eksiklerinizi görün.</h1>
            <p className="showcase-lead">
              Kart ödemesi kabul eden kurumlar için uyum ön değerlendirmesi: ödeme mimarinize göre kapsamınızı çıkarın,
              beyanlarınızı SHA-256 doğrulamalı kanıtlarla eşleştirin ve resmi QSA denetimi öncesinde açık bulgularınızı kapatın.
            </p>
          </div>

          {/* Uygulamanın iş akışını tek bakışta anlatan canlı önizleme kartı */}
          <div className="preview-window" aria-hidden="true">
            <div className="preview-bar">
              <span className="preview-dots"><i /><i /><i /></span>
              <span className="preview-title">Örnek Uyum Akışı · SAQ A-EP</span>
              <span className="code">PCI DSS v4.0.1</span>
            </div>
            <div className="preview-rows">
              <div className="preview-row">
                <span className="code">1.4.1</span>
                <span className="preview-row-text">Güvenilir ve güvenilmeyen ağlar arasında NSC</span>
                <span className="badge state-approved"><Icon name="check" size={12} /> Kanıtlı · Onaylı</span>
              </div>
              <div className="preview-row">
                <span className="code">10.4.1</span>
                <span className="preview-row-text">Denetim kayıtlarının günlük gözden geçirilmesi</span>
                <span className="badge state-stale">Kanıt bekleniyor</span>
              </div>
              <div className="preview-row">
                <span className="code">6.4.3</span>
                <span className="preview-row-text">Ödeme sayfası betiklerinin envanteri ve bütünlüğü</span>
                <span className="badge state-rejected">Kritik bulgu</span>
              </div>
            </div>
          </div>

          <div className="pillar-grid">
            {POINTS.map((p) => (
              <div key={p.title} className="pillar-card">
                <div className="pillar-top">
                  <span className="pillar-no">{p.no}</span>
                  <span className="pillar-icon"><Icon name={p.icon} size={17} /></span>
                </div>
                <strong>{p.title}</strong>
                <span>{p.text}</span>
              </div>
            ))}
          </div>
        </section>

        <aside className="landing-auth-col">
          <div className="auth-studio">
            <div className="auth-tabs" role="tablist" aria-label="Giriş veya kayıt">
              <button type="button" role="tab" aria-selected={mode === "login"}
                className={mode === "login" ? "on" : ""} onClick={() => { setMode("login"); setError(""); }}>
                Giriş Yap
              </button>
              <button type="button" role="tab" aria-selected={mode === "register"}
                className={mode === "register" ? "on" : ""} onClick={() => { setMode("register"); setError(""); }}>
                Yeni Kayıt
              </button>
            </div>

            <form className="auth-form" onSubmit={submit}>
              <div className="auth-heading">
                <h2>{mode === "login" ? "Tekrar hoş geldiniz" : form.isAuditor ? "Denetçi hesabı oluşturun" : "Kurum kaydı oluşturun"}</h2>
                <p className="muted">
                  {mode === "login" ? "Hesabınıza giriş yaparak kaldığınız yerden devam edin."
                    : form.isAuditor ? "Kurumların size verdiği erişimle kanıtlı beyanlarını inceleyin."
                    : "Değerlendirmeye başlamak için kurumunuzu kaydedin."}
                </p>
              </div>

              {mode === "register" && (
                <>
                  <div className="segmented" role="radiogroup" aria-label="Hesap türü">
                    {[[false, "Kurum Hesabı"], [true, "Bağımsız Denetçi"]].map(([v, label]) => (
                      <button key={label} type="button" role="radio" aria-checked={form.isAuditor === v}
                        className={form.isAuditor === v ? "on" : ""} onClick={() => setForm({ ...form, isAuditor: v })}>{label}</button>
                    ))}
                  </div>
                  <label>Ad Soyad<input required value={form.fullName} onChange={set("fullName")} placeholder="Adınız Soyadınız" /></label>
                  <label>{form.isAuditor ? "Denetim Firması" : "Kurum Adı"}
                    <input required value={form.organizationName} onChange={set("organizationName")}
                      placeholder={form.isAuditor ? "Örn. Bağımsız Denetim A.Ş." : "Örn. Örnek Teknoloji A.Ş."} />
                  </label>
                </>
              )}

              <label>E-posta<input type="email" required value={form.email} onChange={set("email")} placeholder="ad@kurum.com" /></label>
              <label>Parola<input type="password" required minLength={12} value={form.password} onChange={set("password")}
                placeholder="En az 12 karakter" /></label>

              {error && <div className="error"><Icon name="alert" size={16} /><span>{error}</span></div>}

              <button className="block" disabled={busy}>
                {busy ? "Lütfen bekleyin…" : mode === "login" ? "Çalışma Alanına Gir" : "Hesabı Oluştur ve Başla"}
                {!busy && <Icon name="arrowRight" size={16} />}
              </button>
            </form>

            <div className="demo-dock">
              <div className="divider"><span>Tek tıkla canlı sunum modu</span></div>
              <button type="button" className="demo-btn" disabled={busy} onClick={demo}>
                <span className="demo-icon"><Icon name="building" size={18} /></span>
                <span className="demo-copy">
                  <strong>Demo kurumla giriş <em className="demo-tag">SAQ A-EP</em></strong>
                  <span>Örnek e-ticaret kurumu, hazır beyan ve kanıtlarla açılır</span>
                </span>
                <Icon name="arrowRight" size={16} />
              </button>
              <button type="button" className="demo-btn" disabled={busy} onClick={demoAuditor}>
                <span className="demo-icon auditor"><Icon name="shield" size={18} /></span>
                <span className="demo-copy">
                  <strong>Demo denetçiyle giriş <em className="demo-tag auditor">Denetçi</em></strong>
                  <span>Demo kurumun kanıtlı beyanlarını denetçi gözüyle inceleyin</span>
                </span>
                <Icon name="arrowRight" size={16} />
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
