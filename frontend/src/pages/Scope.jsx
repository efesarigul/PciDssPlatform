import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { scopeApi } from "../api";
import { Icon, PageHeader } from "../ui";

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

function Channel({ icon, title, subtitle, value, options, onChange }) {
  const enabled = value !== null;
  return (
    <div className={`channel-box ${enabled ? "enabled" : ""}`}>
      <label className="channel-toggle">
        <span className="channel-icon"><Icon name={icon} size={18} /></span>
        <span className="channel-meta">
          <strong>{title}</strong>
          <span>{subtitle}</span>
        </span>
        <input type="checkbox" checked={enabled} onChange={(e) => onChange(e.target.checked ? options[0].value : null)} />
        <span className="switch-ui" aria-hidden="true" />
      </label>
      {enabled && (
        <div className="channel-options">
          {options.map((o) => (
            <label key={o.value} className={`option ${value === o.value ? "selected" : ""}`}>
              <input type="radio" checked={value === o.value} onChange={() => onChange(o.value)} />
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
  const activeChannels = [
    form.ecommerce && "E-ticaret",
    form.cardPresent && "Yüz yüze POS",
    form.moto && "MOTO",
  ].filter(Boolean);

  const save = async () => {
    setSaving(true); setError("");
    try { setResult(await scopeApi.save(form)); }
    catch (e) { setError(e.message); } finally { setSaving(false); }
  };

  return (
    <section>
      <PageHeader eyebrow="Aşama 01 / 04 · Ödeme Mimarisi" title="Kapsam Belirleme"
        subtitle="Kart ödemelerini nasıl kabul ettiğinizi beyan edin. Size uygun SAQ (öz değerlendirme anketi) tipi ve buna göre sorulacak PCI DSS gereksinimleri bu cevaplardan belirlenir." />

      <div className="scope-layout">
        <div className="scope-main">
          <div className="card scope-step-card">
            <div className="step-kicker"><span>01</span> Kurum tipi</div>
            <div className="role-grid">
              <label className={`role-tile ${!isSp ? "selected" : ""}`}>
                <input type="radio" checked={!isSp} onChange={() => set({ entityType: "Merchant" })} />
                <span className="role-tile-icon"><Icon name="building" size={20} /></span>
                <strong>Üye işyeri</strong>
                <span>Kendi mal veya hizmetimiz için kartlı ödeme alıyoruz</span>
              </label>
              <label className={`role-tile ${isSp ? "selected" : ""}`}>
                <input type="radio" checked={isSp} onChange={() => set({ entityType: "ServiceProvider" })} />
                <span className="role-tile-icon"><Icon name="layers" size={20} /></span>
                <strong>Servis sağlayıcı</strong>
                <span>Başka kurumlar adına kart verisini işliyor, saklıyor veya güvenliğini etkiliyoruz</span>
              </label>
            </div>
          </div>

          {!isSp && (
            <>
              <div className="card scope-step-card">
                <div className="step-kicker"><span>02</span> Kart verisi saklama (CDE sınırı)</div>
                <label className={`pan-toggle ${form.storesCardDataElectronically ? "active" : ""}`}>
                  <span className="channel-icon"><Icon name="database" size={18} /></span>
                  <span className="channel-meta">
                    <strong>Elektronik PAN saklama</strong>
                    <span>Kart numaralarını (PAN) veritabanı, dosya, log gibi elektronik ortamlarda saklıyoruz</span>
                  </span>
                  <input type="checkbox" checked={form.storesCardDataElectronically}
                    onChange={(e) => set({ storesCardDataElectronically: e.target.checked })} />
                  <span className="switch-ui" aria-hidden="true" />
                </label>
              </div>

              <div className="card scope-step-card">
                <div className="step-kicker"><span>03</span> Aktif ödeme kanalları</div>
                <div className="channels-stack">
                  <Channel icon="globe" title="E-ticaret (internet üzerinden ödeme)"
                    subtitle="Web sitesi veya mobil uygulama üzerinden online tahsilat"
                    value={form.ecommerce} options={ECOMMERCE} onChange={(v) => set({ ecommerce: v })} />
                  <Channel icon="creditCard" title="Yüz yüze ödeme (POS cihazı)"
                    subtitle="Mağaza veya sahada fiziksel kart terminali kullanımı"
                    value={form.cardPresent} options={CARD_PRESENT} onChange={(v) => set({ cardPresent: v })} />
                  <Channel icon="phone" title="Posta/telefon siparişi (MOTO)"
                    subtitle="Çağrı merkezi veya sipariş formu üzerinden kart tahsilatı"
                    value={form.moto} options={MOTO} onChange={(v) => set({ moto: v })} />
                </div>
              </div>
            </>
          )}
        </div>

        <aside className="scope-rail">
          <div className="card passport-card">
            <div className="passport-head">
              <span className="eyebrow">Kapsam Pasaportu</span>
              <h3>Mimari Özeti</h3>
            </div>

            <dl className="passport-list">
              <div>
                <dt>Kurum rolü</dt>
                <dd>{isSp ? "Servis sağlayıcı" : "Üye işyeri"}</dd>
              </div>
              {!isSp && (
                <>
                  <div>
                    <dt>Elektronik PAN saklama</dt>
                    <dd>{form.storesCardDataElectronically ? "Evet (saklanıyor)" : "Hayır (saklanmıyor)"}</dd>
                  </div>
                  <div>
                    <dt>Seçili kanallar</dt>
                    <dd>{activeChannels.length ? activeChannels.join(" · ") : "Henüz seçilmedi"}</dd>
                  </div>
                </>
              )}
            </dl>

            {error && <div className="error"><Icon name="alert" size={16} /><span>{error}</span></div>}

            {result ? (
              <div className="saq-passport-result">
                <div className="saq-stamp">
                  <span className="saq-stamp-lbl">Belirlenen Öz Değerlendirme Tipi</span>
                  <span className="saq-badge">SAQ {SAQ_LABEL[result.saqType]}</span>
                </div>
                <p>{result.explanation}</p>
                <div className="saq-count-box">
                  <strong>{result.questionCount} gereksinim</strong>
                  <span>değerlendirme kapsamınıza alındı</span>
                </div>
                <p className="muted small">Kesin SAQ tipini edinci bankanız onaylar.</p>
                <button className="block" onClick={() => nav("/survey")}>
                  Beyan Anketine Geç <Icon name="arrowRight" size={16} />
                </button>
              </div>
            ) : (
              <div className="passport-cta">
                <p className="muted small">Seçimlerinizi tamamladığınızda uygun SAQ tipini hesaplayın.</p>
                <button className="block" disabled={saving} onClick={save}>
                  {saving ? "Hesaplanıyor…" : "SAQ Tipini Belirle"}
                  {!saving && <Icon name="target" size={16} />}
                </button>
              </div>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}
