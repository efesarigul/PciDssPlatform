import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { scopeApi } from "../api";
import { ErrorNote, PageHeader } from "../ui";

export const SAQ_LABEL = {
  A: "A", AEP: "A-EP", B: "B", BIP: "B-IP", C: "C", CVT: "C-VT", P2PE: "P2PE", SPoC: "SPoC",
  DMerchant: "D (Üye İşyeri)", DServiceProvider: "D (Servis Sağlayıcı)",
};

const ECOMMERCE = [
  { value: "FullyOutsourced", label: "Ödeme sayfası tamamen ödeme kuruluşunda (yönlendirme veya iframe)" },
  { value: "PartialOutsourced", label: "Ödeme formu bizim sitemizden geliyor, kart verisi doğrudan ödeme kuruluşuna gidiyor (direct post / JavaScript)" },
  { value: "OwnSystems", label: "Kart verisini kendi sunucumuz alıyor veya işliyor" },
];
const CARD_PRESENT = [
  { value: "StandaloneDialup", label: "Telefon hattı/mobil bağlantılı, başka sisteme bağlı olmayan POS cihazı" },
  { value: "StandaloneIp", label: "İnternet (IP) bağlantılı, başka sisteme bağlı olmayan POS cihazı" },
  { value: "ValidatedP2pe", label: "PCI listesinde yer alan doğrulanmış P2PE çözümü" },
  { value: "SoftwarePinOnCots", label: "PCI listesinde yer alan SPoC çözümü (telefon/tablet üzerinde PIN girişi)" },
  { value: "PaymentAppConnected", label: "İnternete bağlı yazarkasa/POS yazılımı veya ödeme uygulaması" },
];
const MOTO = [
  { value: "FullyOutsourced", label: "Tamamen ödeme kuruluşuna devredilmiş (kart verisine hiç dokunmuyoruz)" },
  { value: "VirtualTerminal", label: "Ödeme kuruluşunun web tabanlı sanal POS ekranına elle giriyoruz" },
  { value: "OwnSystems", label: "Kendi sistemlerimize giriyoruz" },
];

const EMPTY = { entityType: "Merchant", storesCardDataElectronically: false, ecommerce: null, cardPresent: null, moto: null };

function Channel({ title, subtitle, value, options, onChange }) {
  const enabled = value !== null;
  return (
    <div className="channel">
      <label className="pick">
        <input type="checkbox" checked={enabled} onChange={(e) => onChange(e.target.checked ? options[0].value : null)} />
        <span><strong>{title}</strong><span>{subtitle}</span></span>
      </label>
      {enabled && (
        <div className="suboptions" role="radiogroup" aria-label={title}>
          {options.map((o) => (
            <label key={o.value} className="pick small">
              <input type="radio" name={title} checked={value === o.value} onChange={() => onChange(o.value)} />
              <span>{o.label}</span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Scope() {
  const nav = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [result, setResult] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    scopeApi.get().then((r) => { if (r) { setForm(r.scope); setResult(r); } }).catch((e) => setError(e.message));
  }, []);

  const set = (patch) => { setForm({ ...form, ...patch }); setResult(null); };
  const isSp = form.entityType === "ServiceProvider";

  const save = async () => {
    setSaving(true); setError("");
    try { setResult(await scopeApi.save(form)); }
    catch (e) { setError(e.message); } finally { setSaving(false); }
  };

  return (
    <section>
      <PageHeader title="Kapsam"
        subtitle="Kart ödemelerini nasıl kabul ettiğinizi seçin. Size uygun SAQ tipi ve sorulacak gereksinimler buna göre belirlenir." />

      <div className="scope">
        <div>
          <fieldset>
            <legend>Kurumunuz ne yapıyor?</legend>
            <label className="pick">
              <input type="radio" name="entity" checked={!isSp} onChange={() => set({ entityType: "Merchant" })} />
              <span><strong>Üye işyeri</strong><span>Kendi mal veya hizmetimiz için kartlı ödeme alıyoruz</span></span>
            </label>
            <label className="pick">
              <input type="radio" name="entity" checked={isSp} onChange={() => set({ entityType: "ServiceProvider" })} />
              <span><strong>Servis sağlayıcı</strong><span>Başka kurumlar adına kart verisini işliyor, saklıyor veya güvenliğini etkiliyoruz</span></span>
            </label>
          </fieldset>

          {!isSp && (
            <>
              <fieldset>
                <legend>Kart verisi saklıyor musunuz?</legend>
                <label className="pick">
                  <input type="checkbox" checked={form.storesCardDataElectronically}
                    onChange={(e) => set({ storesCardDataElectronically: e.target.checked })} />
                  <span><strong>Elektronik ortamda saklıyoruz</strong><span>Kart numaraları (PAN) veritabanı, dosya veya log gibi elektronik ortamlarda tutuluyor</span></span>
                </label>
              </fieldset>

              <fieldset>
                <legend>Ödemeyi hangi yollarla alıyorsunuz?</legend>
                <Channel title="E-ticaret" subtitle="Web sitesi veya mobil uygulama üzerinden online tahsilat"
                  value={form.ecommerce} options={ECOMMERCE} onChange={(v) => set({ ecommerce: v })} />
                <Channel title="Yüz yüze ödeme (POS)" subtitle="Mağaza veya sahada fiziksel kart terminali kullanımı"
                  value={form.cardPresent} options={CARD_PRESENT} onChange={(v) => set({ cardPresent: v })} />
                <Channel title="Posta / telefon siparişi (MOTO)" subtitle="Çağrı merkezi veya sipariş formu üzerinden tahsilat"
                  value={form.moto} options={MOTO} onChange={(v) => set({ moto: v })} />
              </fieldset>
            </>
          )}
        </div>

        <aside className="scope-result" aria-live="polite">
          <ErrorNote>{error}</ErrorNote>
          {result ? (
            <>
              <h2>Belirlenen SAQ tipi</h2>
              <p className="saq">SAQ {SAQ_LABEL[result.saqType].split(" (")[0]}</p>
              {SAQ_LABEL[result.saqType].includes("(") && <p><strong>{SAQ_LABEL[result.saqType].split(" (")[1].replace(")", "")}</strong></p>}
              <p>{result.explanation}</p>
              <p><strong>{result.questionCount} gereksinim</strong> değerlendirilecek.</p>
              <button onClick={() => nav("/survey")}>Ankete geç</button>
              <p className="soft">Kesin SAQ tipini edinci bankanız onaylar.</p>
            </>
          ) : (
            <>
              <p>Seçimleriniz bitince size uygun anketi buradan öğrenin.</p>
              <button disabled={saving} onClick={save}>{saving ? "Hesaplanıyor…" : "SAQ tipini belirle"}</button>
            </>
          )}
        </aside>
      </div>
    </section>
  );
}
