import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { authApi } from "../api";
import { Icon, Logo } from "../ui";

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
  const demo = () => run(authApi.demo, "/scope");
  const demoAuditor = () => run(authApi.demoAuditor, "/audit");

  return (
    <div className="login-screen">
      <div className="login-wrap">
        <div className="login-brand">
          <Logo />
        </div>

        <div className="login-card">
          <div className="login-head">
            <h1>{mode === "login" ? "Giriş yapın" : "Hesap oluşturun"}</h1>
            <p className="muted">
              {mode === "login"
                ? "PCI DSS ön değerlendirme çalışma alanınıza devam edin."
                : form.isAuditor
                  ? "Kurumların size açtığı beyan ve kanıtları inceleyin."
                  : "Değerlendirmeye başlamak için kurumunuzu kaydedin."}
            </p>
          </div>

          <form className="login-form" onSubmit={submit}>
            {mode === "register" && (
              <>
                <div className="segmented" role="radiogroup" aria-label="Hesap türü">
                  {[[false, "Kurum"], [true, "Denetçi"]].map(([v, label]) => (
                    <button key={label} type="button" role="radio" aria-checked={form.isAuditor === v}
                      className={form.isAuditor === v ? "on" : ""} onClick={() => setForm({ ...form, isAuditor: v })}>{label}</button>
                  ))}
                </div>
                <label>Ad Soyad
                  <input required value={form.fullName} onChange={set("fullName")} placeholder="Adınız Soyadınız" />
                </label>
                <label>{form.isAuditor ? "Denetim Firması" : "Kurum Adı"}
                  <input required value={form.organizationName} onChange={set("organizationName")}
                    placeholder={form.isAuditor ? "Örn. Örnek Denetim Ltd." : "Örn. Örnek E-Ticaret A.Ş."} />
                </label>
              </>
            )}

            <label>E-posta
              <input type="email" required value={form.email} onChange={set("email")} placeholder="ad@kurum.com" />
            </label>
            <label>Parola
              <input type="password" required minLength={12} value={form.password} onChange={set("password")}
                placeholder="En az 12 karakter" />
            </label>

            {error && <div className="error"><Icon name="alert" size={16} /><span>{error}</span></div>}

            <button className="block" disabled={busy}>
              {busy ? "Bekleyin…" : mode === "login" ? "Giriş yap" : "Kayıt ol"}
            </button>
          </form>

          <div className="login-divider"><span>veya hızlı inceleme</span></div>

          <div className="demo-grid">
            <button type="button" className="demo-tile" disabled={busy} onClick={demo}>
              <Icon name="building" size={16} />
              <div>
                <strong>Demo kurum</strong>
                <span>Hazır örnek veriyle aç</span>
              </div>
            </button>
            <button type="button" className="demo-tile" disabled={busy} onClick={demoAuditor}>
              <Icon name="shield" size={16} />
              <div>
                <strong>Demo denetçi</strong>
                <span>Denetçi gözüyle incele</span>
              </div>
            </button>
          </div>
        </div>

        <p className="login-switch">
          {mode === "login" ? "Hesabınız yok mu?" : "Zaten hesabınız var mı?"}{" "}
          <button type="button" className="link" onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}>
            {mode === "login" ? "Kayıt olun" : "Giriş yapın"}
          </button>
        </p>
      </div>
    </div>
  );
}
