import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { authApi } from "../api";
import { ErrorNote } from "../ui";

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

  const register = mode === "register";

  return (
    <>
    <header className="top"><div className="top-line"><strong>PCI DSS Ön Değerlendirme</strong></div></header>
    <main className="login">
      <h1>Resmi denetimden önce kendi uyumunuzu görün</h1>
      <p className="login-intro">Kurumunuzu PCI DSS gereksinimlerine göre kendi beyanınız ve belgelerinizle değerlendirin; eksikleri denetçiden önce siz bulun.</p>

      <div className="login-panel">
        <h2>{register ? "Hesap oluşturun" : "Giriş yapın"}</h2>
        <form onSubmit={submit}>
          {register && (
            <>
              <fieldset className="inline-radios">
                <legend>Hesap türü</legend>
                {[[false, "Kurum"], [true, "Denetçi"]].map(([v, label]) => (
                  <label key={label}><input type="radio" name="accountType" checked={form.isAuditor === v} onChange={() => setForm({ ...form, isAuditor: v })} />{label}</label>
                ))}
              </fieldset>
              <label>Ad soyad
                <input required autoComplete="name" value={form.fullName} onChange={set("fullName")} />
              </label>
              <label>{form.isAuditor ? "Denetim firması" : "Kurum adı"}
                <input required autoComplete="organization" value={form.organizationName} onChange={set("organizationName")} />
              </label>
            </>
          )}
          <label>E-posta
            <input type="email" required autoComplete="email" value={form.email} onChange={set("email")} />
          </label>
          <label>Parola <span className="soft">(en az 12 karakter)</span>
            <input type="password" required minLength={12} autoComplete={register ? "new-password" : "current-password"} value={form.password} onChange={set("password")} />
          </label>
          <ErrorNote>{error}</ErrorNote>
          <div className="login-submit">
            <button disabled={busy}>{busy ? "Bekleyin…" : register ? "Kayıt ol" : "Giriş yap"}</button>
            <button type="button" className="link" onClick={() => { setMode(register ? "login" : "register"); setError(""); }}>
              {register ? "Zaten hesabım var" : "Hesap oluştur"}
            </button>
          </div>
        </form>

        <p className="demo">
          Hesabınız yoksa örnek veriyle deneyin:{" "}
          <button type="button" className="link" disabled={busy} onClick={demo}>Demo kurumu aç</button>{" "}
          <button type="button" className="link" disabled={busy} onClick={demoAuditor}>Demo denetçiyi aç</button>
        </p>
      </div>

      <h2>Değerlendirme nasıl ilerler?</h2>
      <table className="steps">
        <tbody>
          <tr><td>1</td><th scope="row">Kapsam</th><td>Ödeme kanallarınıza göre SAQ tipiniz belirlenir.</td></tr>
          <tr><td>2</td><th scope="row">Beyan</th><td>Size uygulanan gereksinimleri yanıtlarsınız.</td></tr>
          <tr><td>3</td><th scope="row">Kanıt</th><td>Politika ve raporlarınızı ilgili gereksinimlere bağlarsınız.</td></tr>
          <tr><td>4</td><th scope="row">Gap analizi</th><td>Eksikleri görür, denetçinizin incelemesine açarsınız.</td></tr>
        </tbody>
      </table>
    </main>
    </>
  );
}
