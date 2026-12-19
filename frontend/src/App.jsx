import { NavLink, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import Login from "./pages/Login";
import Scope from "./pages/Scope";
import SurveyWizard from "./pages/SurveyWizard";
import Evidence from "./pages/Evidence";
import Gap from "./pages/Gap";
import Auditors from "./pages/Auditors";
import { AuditOrgs, AuditReview } from "./pages/Audit";
import { Icon, Logo } from "./ui";

const STEPS = [
  { to: "/scope", icon: "target", label: "Kapsam Belirleme", short: "Kapsam" },
  { to: "/survey", icon: "clipboard", label: "Beyan Anketi", short: "Beyan" },
  { to: "/evidence", icon: "upload", label: "Kanıt Yükleme", short: "Kanıt" },
  { to: "/gap", icon: "chart", label: "Gap Analizi", short: "Gap Raporu" },
];

export const isAuditor = () => localStorage.getItem("role") === "Auditor";
const home = () => (isAuditor() ? "/audit" : "/survey");

// role: "auditor" yalnızca denetçiye, "customer" yalnızca kurum hesabına açık sayfalar
function Protected({ role, children }) {
  if (!localStorage.getItem("token")) return <Navigate to="/login" replace />;
  if ((role === "auditor") !== isAuditor()) return <Navigate to={home()} replace />;
  return children;
}

function Shell({ children }) {
  const nav = useNavigate();
  const loc = useLocation();
  const auditor = isAuditor();
  const org = localStorage.getItem("org") ?? "";
  const initials = org.split(/\s+/).filter((w) => /^[\p{L}]/u.test(w)).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  const logout = () => { localStorage.clear(); nav("/login"); };
  const activeStepIdx = STEPS.findIndex((s) => loc.pathname.startsWith(s.to));

  return (
    <div className="app-frame">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="topbar-left">
            <Logo light />
          </div>

          {auditor ? (
            <nav className="pipeline-nav auditor-nav" aria-label="Denetçi menüsü">
              <NavLink to="/audit" className="pipe-item">
                <Icon name="building" size={16} />
                <span>Yetkili Kurumlar</span>
              </NavLink>
              <span className="auditor-mode-pill"><Icon name="shield" size={13} /> Bağımsız Denetçi Görünümü</span>
            </nav>
          ) : (
            <nav className="pipeline-nav" aria-label="Değerlendirme aşamaları">
              {STEPS.map((s, i) => {
                const passed = activeStepIdx > i;
                return (
                  <NavLink key={s.to} to={s.to} className={({ isActive }) => `pipe-item ${isActive ? "active" : ""} ${passed ? "passed" : ""}`}>
                    <span className="pipe-num">{passed ? <Icon name="check" size={12} /> : `0${i + 1}`}</span>
                    <span className="pipe-label">{s.label}</span>
                    <span className="pipe-short">{s.short}</span>
                  </NavLink>
                );
              })}
            </nav>
          )}

          <div className="topbar-right">
            {!auditor && (
              <NavLink to="/auditors" className={({ isActive }) => `share-pill ${isActive ? "active" : ""}`} title="Denetçi Erişimi">
                <Icon name="users" size={15} />
                <span>Denetçi Erişimi</span>
              </NavLink>
            )}
            <div className="user-chip">
              <span className="user-avatar">{initials || "K"}</span>
              <span className="user-meta">
                <strong title={org}>{org}</strong>
                <span>{auditor ? "Denetçi hesabı" : "Kurum hesabı"}</span>
              </span>
              <button className="logout-btn" onClick={logout} title="Çıkış yap" aria-label="Çıkış yap">
                <Icon name="logout" size={16} />
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="workspace">{children}</main>
    </div>
  );
}

const page = (el, role = "customer") => <Protected role={role}><Shell>{el}</Shell></Protected>;

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/scope" element={page(<Scope />)} />
      <Route path="/survey" element={page(<SurveyWizard />)} />
      <Route path="/evidence" element={page(<Evidence />)} />
      <Route path="/gap" element={page(<Gap />)} />
      <Route path="/auditors" element={page(<Auditors />)} />
      <Route path="/audit" element={page(<AuditOrgs />, "auditor")} />
      <Route path="/audit/:orgId" element={page(<AuditReview />, "auditor")} />
      <Route path="*" element={<Navigate to={localStorage.getItem("token") ? home() : "/login"} replace />} />
    </Routes>
  );
}
