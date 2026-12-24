import { useEffect, useState } from "react";
import { auditorsApi } from "../api";
import { ErrorNote, PageHeader } from "../ui";

const fmtDate = (d) => new Date(d).toLocaleDateString("tr-TR", { dateStyle: "medium" });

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

      <form className="grant" onSubmit={grant}>
        <label className="field">Denetçinin e-posta adresi
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <button disabled={busy}>{busy ? "Ekleniyor…" : "Erişim ver"}</button>
        <p className="soft">Denetçinin platformda denetçi hesabı açmış olması gerekir.</p>
        <ErrorNote>{error}</ErrorNote>
      </form>

      <div className="list-head"><h2>Erişimi olanlar</h2></div>
      {list === null && !error && <p className="soft">Yükleniyor…</p>}
      {list?.length === 0 && <p className="nothing">Henüz hiçbir denetçiye erişim vermediniz.</p>}
      <ul className="rows auditors">
        {list?.map((a) => (
          <li key={a.id}>
            <span className="row-main"><strong>{a.fullName}</strong><span className="soft">{a.firmName}</span></span>
            <span className="row-main"><span>{a.email}</span><span className="soft">{fmtDate(a.grantedAt)} tarihinden beri</span></span>
            <button type="button" className="link bad" onClick={() => revoke(a)} aria-label={`${a.fullName} erişimini kaldır`}>Erişimi kaldır</button>
          </li>
        ))}
      </ul>
    </section>
  );
}
