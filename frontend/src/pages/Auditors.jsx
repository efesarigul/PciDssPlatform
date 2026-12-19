import { useEffect, useState } from "react";
import { auditorsApi } from "../api";
import { Icon, PageHeader } from "../ui";

const fmtDate = (d) => new Date(d).toLocaleDateString("tr-TR", { dateStyle: "medium" });
const initialsOf = (name = "") => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

// Kurumun, beyan ve kanıtlarını inceleyebilecek denetçileri yönettiği ekran
export default function Auditors() {
  const [list, setList] = useState(null);
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { auditorsApi.list().then(setList).catch((e) => setError(e.message)); }, []);

  const grant = async (e) => {
    e.preventDefault();
    setError(""); setBusy(true);
    try {
      const a = await auditorsApi.grant(email);
      setList((l) => [...(l ?? []), a]);
      setEmail("");
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  const revoke = async (a) => {
    if (!window.confirm(`${a.fullName} (${a.firmName}) artık beyan ve kanıtlarınızı göremeyecek. Devam edilsin mi?`)) return;
    try {
      await auditorsApi.revoke(a.id);
      setList((l) => l.filter((x) => x.id !== a.id));
    } catch (err) { setError(err.message); }
  };

  return (
    <section>
      <PageHeader eyebrow="Dış Denetim Yönetişimi" title="Denetçi Erişimi"
        subtitle="Erişim verdiğiniz bağımsız denetçiler, kanıt yüklediğiniz beyanlarınızı inceleyip onaylar veya gerekçeyle reddeder. Denetçiler kurum verinizi değiştiremez; kararları Gap Analizi ekranınıza yansır." />

      <div className="auditors-layout">
        <aside className="auditors-invite-col">
          <form className="card invite-card" onSubmit={grant}>
            <div className="step-kicker"><span>+</span> Denetçi Yetkilendir</div>
            <label>Denetçinin kayıtlı e-posta adresi
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="denetci@denetimfirmasi.com" />
            </label>
            {error && <div className="error"><Icon name="alert" size={16} /><span>{error}</span></div>}
            <button className="block" disabled={busy}>
              <Icon name="users" size={16} /> {busy ? "Yetki veriliyor…" : "İnceleme Erişimi Ver"}
            </button>
            <p className="muted small grant-note">
              Denetçinin platformda "Bağımsız Denetçi" rolüyle kayıtlı olması gerekir. Erişimi dilediğiniz an geri alabilirsiniz.
            </p>
          </form>

          <div className="card rules-card">
            <h4>Denetçi neleri görebilir?</h4>
            <ul className="rules-list">
              <li><Icon name="checkCircle" size={15} /><span>Yalnızca <strong>kanıt belgesi yüklenmiş</strong> beyanlarınızı ve ekli dosyaları inceler.</span></li>
              <li><Icon name="shield" size={15} /><span>Karardan sonra yeni bir kanıt yüklerseniz eski karar otomatik olarak <strong>eskimiş</strong> işaretlenir.</span></li>
              <li><Icon name="lock" size={15} /><span>Beyanlarınızı düzenleyemez, yeni dosya yükleyemez ve diğer kurumları göremez.</span></li>
            </ul>
          </div>
        </aside>

        <div className="auditors-list-col">
          <div className="card table-card">
            <div className="table-head">
              <h2>Yetkili Denetçiler</h2>
              <div className="table-stats"><span>{list?.length ?? 0} aktif yetki</span></div>
            </div>

            {list === null && <div className="vault-empty"><p className="muted">Yükleniyor…</p></div>}
            {list?.length === 0 && (
              <div className="vault-empty">
                <Icon name="users" size={24} />
                <p className="muted">Henüz hiçbir denetçiye erişim vermediniz.</p>
              </div>
            )}

            {list && list.length > 0 && (
              <div className="auditor-cards">
                {list.map((a) => (
                  <div key={a.id} className="auditor-row-card">
                    <span className="auditor-avatar">{initialsOf(a.fullName)}</span>
                    <div className="auditor-info">
                      <div className="auditor-name-line">
                        <strong>{a.fullName}</strong>
                        <span className="tech-pill">{a.firmName}</span>
                      </div>
                      <span className="muted small">{a.email} · Yetki tarihi: {fmtDate(a.grantedAt)}</span>
                    </div>
                    <button className="danger sm" onClick={() => revoke(a)}>Erişimi kaldır</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
