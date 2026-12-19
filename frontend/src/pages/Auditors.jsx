import { useEffect, useState } from "react";
import { auditorsApi } from "../api";
import { Icon, PageHeader } from "../ui";

const fmtDate = (d) => new Date(d).toLocaleDateString("tr-TR", { dateStyle: "medium" });
const initialsOf = (name = "") => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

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
      <PageHeader title="Denetçiler"
        subtitle="Erişim verdiğiniz denetçiler kanıtlı beyanlarınızı inceleyip onaylar veya reddeder; verinizi değiştiremez." />

      <div className="auditors-layout">
        <aside className="auditors-invite-col">
          <form className="card" onSubmit={grant}>
            <h3 className="block-title">Denetçi ekle</h3>
            <label>E-posta adresi
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="denetci@firma.com" />
            </label>
            {error && <div className="error"><Icon name="alert" size={16} /><span>{error}</span></div>}
            <button className="block" disabled={busy}>
              {busy ? "Ekleniyor…" : "Erişim ver"}
            </button>
            <p className="muted small grant-note">
              Denetçinin platformda denetçi hesabı açmış olması gerekir.
            </p>
          </form>
        </aside>

        <div className="auditors-list-col">
          <div className="card table-card">
            <div className="table-head">
              <h2>Erişimi olan denetçiler</h2>
              <div className="table-stats"><span>{list?.length ?? 0} kişi</span></div>
            </div>

            {list === null && <div className="vault-empty"><p className="muted">Yükleniyor…</p></div>}
            {list?.length === 0 && (
              <div className="vault-empty">
                <Icon name="users" size={22} />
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
                        <span className="badge">{a.firmName}</span>
                      </div>
                      <span className="muted small">{a.email} · {fmtDate(a.grantedAt)}</span>
                    </div>
                    <button className="danger sm" onClick={() => revoke(a)}>Kaldır</button>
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
