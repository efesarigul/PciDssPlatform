import { useCallback, useEffect, useState } from "react";
import { useDropzone } from "react-dropzone";
import { useNavigate, useSearchParams } from "react-router-dom";
import { filesApi, surveyApi } from "../api";
import { Icon, PageHeader } from "../ui";

const fmtSize = (b) => (b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.ceil(b / 1024)} KB`);
const extOf = (name) => (name?.split(".").pop() || "DOSYA").toUpperCase();

export default function Evidence() {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [files, setFiles] = useState([]);
  const [requirements, setRequirements] = useState([]);
  const [reqCode, setReqCode] = useState(params.get("req") ?? "");
  const [uploads, setUploads] = useState([]);
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState("all");

  useEffect(() => {
    filesApi.list().then(setFiles);
    surveyApi.questions().then(({ questions: qs }) => {
      const uniq = [...new Map(qs.map((q) => [q.requirementCode, q])).values()];
      setRequirements(uniq);
    }).catch(() => setRequirements([]));
  }, []);

  const onDrop = useCallback(async (accepted, rejected) => {
    rejected.forEach((r) => setUploads((u) => [...u, { name: r.file.name, progress: 0, error: r.errors[0]?.message }]));
    for (const file of accepted) {
      setUploads((u) => [...u, { name: file.name, progress: 0 }]);
      const setP = (patch) => setUploads((u) => u.map((x) => (x.name === file.name ? { ...x, ...patch } : x)));
      try {
        const saved = await filesApi.upload(file, reqCode, (p) => setP({ progress: p }));
        setFiles((f) => [saved, ...f]);
        setUploads((u) => u.filter((x) => x.name !== file.name));
      } catch (e) { setP({ error: e.message }); }
    }
  }, [reqCode]);

  const reqByCode = Object.fromEntries(requirements.map((r) => [r.requirementCode, r]));
  const selectedReq = reqByCode[reqCode];
  const hint = selectedReq?.evidenceHint;
  const linkedCount = files.filter((f) => f.requirementCode).length;
  const missingReqs = requirements.filter((r) => r.evidenceRequired && !files.some((f) => f.requirementCode === r.requirementCode) &&
    (r.currentAnswer === "InPlace" || r.currentAnswer === "InPlaceWithCcw"));

  const visibleFiles = files.filter((f) => {
    if (tab === "linked" && !f.requirementCode) return false;
    if (tab === "general" && f.requirementCode) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return f.fileName.toLowerCase().includes(q) || (f.requirementCode ?? "").toLowerCase().includes(q);
  });

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    maxSize: 10 * 1024 * 1024,
    accept: {
      "application/pdf": [".pdf"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
      "text/plain": [".txt", ".md"],
    },
  });

  return (
    <section>
      <PageHeader title="Kanıtlar"
        subtitle="Politika, rapor ve yapılandırma belgelerinizi ilgili gereksinimle eşleştirerek yükleyin.">
        <button onClick={() => nav("/gap")}>Gap Analizini Gör <Icon name="arrowRight" size={16} /></button>
      </PageHeader>

      <div className="vault-layout">
        <aside className="vault-upload-col">
          <div className="card vault-upload-card">
            <h3 className="block-title">Belge yükle</h3>

            <label>İlgili gereksinim
              <select value={reqCode} onChange={(e) => setReqCode(e.target.value)}>
                <option value="">Genel belge (gereksinime bağlanmaz)</option>
                {requirements.map((r) => (
                  <option key={r.requirementCode} value={r.requirementCode}>
                    {r.requirementCode} · {r.requirementTitle}
                  </option>
                ))}
              </select>
            </label>

            {hint
              ? <div className="hint"><Icon name="file" size={16} /><span>Beklenen kanıt: <strong>{hint}</strong></span></div>
              : <div className="hint neutral"><Icon name="clipboard" size={16} /><span>Kanıt sayılması için listeden bir gereksinim seçin.</span></div>}

            <div {...getRootProps()} className={`dropzone ${isDragActive ? "active" : ""}`}>
              <input {...getInputProps()} />
              <span className="drop-icon"><Icon name="upload" size={20} /></span>
              <strong>{isDragActive ? "Bırakın…" : "Dosyaları sürükleyin veya seçin"}</strong>
              <span className="muted small">PDF, DOCX, TXT, MD · en fazla 10 MB</span>
            </div>

            {uploads.map((u) => (
              <div key={u.name} className={`upload-row ${u.error ? "err" : ""}`}>
                <span className="file-name">{u.name}</span>
                {u.error ? <span className="error-text">{u.error}</span>
                  : <div className="progress small"><div style={{ width: `${u.progress}%` }} /></div>}
              </div>
            ))}

            {missingReqs.length > 0 && (
              <div className="missing-reqs-box">
                <span className="presets-label">Kanıt bekleyenler ({missingReqs.length})</span>
                <div className="missing-req-chips">
                  {missingReqs.slice(0, 10).map((r) => (
                    <button key={r.requirementCode} type="button"
                      className={`subpill mid ${reqCode === r.requirementCode ? "active" : ""}`}
                      onClick={() => setReqCode(r.requirementCode)} title={r.requirementTitle}>
                      {r.requirementCode}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </aside>

        <div className="vault-list-col">
          <div className="card table-card">
            <div className="vault-toolbar">
              <div>
                <h2>Yüklenen belgeler</h2>
                <div className="table-stats">
                  <span>{files.length} belge</span>
                  {linkedCount > 0 && <span className="badge verdict-compliant">{linkedCount} bağlı</span>}
                </div>
              </div>

              <div className="vault-controls">
                <div className="search-box">
                  <Icon name="search" size={15} />
                  <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Ara…" />
                </div>
                <div className="chips">
                  <button type="button" className={`chip ${tab === "all" ? "on" : ""}`} onClick={() => setTab("all")}>Tümü</button>
                  <button type="button" className={`chip ${tab === "linked" ? "on" : ""}`} onClick={() => setTab("linked")}>Bağlı</button>
                  <button type="button" className={`chip ${tab === "general" ? "on" : ""}`} onClick={() => setTab("general")}>Genel</button>
                </div>
              </div>
            </div>

            {visibleFiles.length === 0 ? (
              <div className="vault-empty">
                <Icon name="file" size={22} />
                <p className="muted">{files.length === 0 ? "Henüz belge yüklenmedi." : "Sonuç bulunamadı."}</p>
              </div>
            ) : (
              <div className="artifact-list">
                {visibleFiles.map((f) => {
                  const req = f.requirementCode ? reqByCode[f.requirementCode] : null;
                  return (
                    <div key={f.id} className="artifact-row">
                      <span className="ext-badge">{extOf(f.fileName)}</span>
                      <div className="artifact-main">
                        <strong className="artifact-name" title={f.fileName}>{f.fileName}</strong>
                        <span className="artifact-sub">
                          {req ? req.requirementTitle : f.requirementCode ? `Gereksinim ${f.requirementCode}` : "Genel belge"}
                        </span>
                      </div>
                      <div className="artifact-meta">
                        {f.requirementCode ? <span className="code">{f.requirementCode}</span> : <span className="muted small">—</span>}
                        <span className="artifact-size">{fmtSize(f.sizeBytes)}</span>
                        <span className="artifact-date">{new Date(f.uploadedAt).toLocaleString("tr-TR", { dateStyle: "short", timeStyle: "short" })}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
