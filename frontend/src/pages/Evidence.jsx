import { useCallback, useEffect, useState } from "react";
import { useDropzone } from "react-dropzone";
import { useNavigate, useSearchParams } from "react-router-dom";
import { filesApi, surveyApi } from "../api";
import { Filters, PageHeader, Search } from "../ui";

const fmtSize = (b) => (b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.ceil(b / 1024)} KB`);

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
        <button className="quiet" onClick={() => nav("/gap")}>Gap analizini gör</button>
      </PageHeader>

      <div className="evidence">
        <div className="uploader">
          <h2>Belge yükle</h2>
          <label className="field">İlgili gereksinim
            <select value={reqCode} onChange={(e) => setReqCode(e.target.value)}>
              <option value="">Genel belge (gereksinime bağlanmaz)</option>
              {requirements.map((r) => (
                <option key={r.requirementCode} value={r.requirementCode}>{r.requirementCode} · {r.requirementTitle}</option>
              ))}
            </select>
          </label>
          <p className="soft">{hint ? <>Beklenen kanıt: <strong>{hint}</strong></> : "Kanıt sayılması için listeden bir gereksinim seçin."}</p>

          <div {...getRootProps()} className={`drop ${isDragActive ? "active" : ""}`}>
            <input {...getInputProps()} />
            <strong>{isDragActive ? "Bırakın" : "Dosyayı buraya sürükleyin ya da seçin"}</strong>
            <span>PDF, DOCX, TXT veya MD, en fazla 10 MB</span>
          </div>

          {uploads.map((u) => (
            <p key={u.name} className={u.error ? "error" : "soft"}>{u.name}: {u.error ?? "yükleniyor…"}</p>
          ))}
        </div>

        {missingReqs.length > 0 && (
          <div className="waiting">
            <h2>{missingReqs.length} gereksinim kanıt bekliyor</h2>
            <ul>
              {missingReqs.map((r) => (
                <li key={r.requirementCode}>
                  <button type="button" aria-pressed={reqCode === r.requirementCode} onClick={() => setReqCode(r.requirementCode)}>
                    <span className="num">{r.requirementCode}</span><span>{r.requirementTitle}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="list-head">
        <h2>Yüklenen belgeler</h2>
        <Search value={query} onChange={setQuery} label="Belge ara" />
        <Filters label="Belge türü" value={tab} onChange={setTab} items={[
          { key: "all", label: "Tümü", count: files.length },
          { key: "linked", label: "Gereksinime bağlı", count: files.filter((f) => f.requirementCode).length },
          { key: "general", label: "Genel", count: files.filter((f) => !f.requirementCode).length },
        ]} />
      </div>

      {visibleFiles.length === 0 ? (
        <p className="nothing">{files.length === 0 ? "Henüz belge yüklenmedi." : "Bu aramaya uyan belge yok."}</p>
      ) : (
        <ul className="rows files">
          {visibleFiles.map((f) => (
            <li key={f.id}>
              <span className="num">{f.requirementCode ?? "Genel"}</span>
              <span className="row-main"><strong>{f.fileName}</strong>
                {f.requirementCode && <span className="soft">{reqByCode[f.requirementCode]?.requirementTitle ?? `Gereksinim ${f.requirementCode}`}</span>}</span>
              <span className="soft num">{fmtSize(f.sizeBytes)}</span>
              <span className="soft num">{new Date(f.uploadedAt).toLocaleString("tr-TR", { dateStyle: "short", timeStyle: "short" })}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
