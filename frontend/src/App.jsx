import { NavLink, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import Login from "./pages/Login";
import Scope from "./pages/Scope";
import SurveyWizard from "./pages/SurveyWizard";
import Evidence from "./pages/Evidence";
import Gap from "./pages/Gap";
import Auditors from "./pages/Auditors";
import { AuditOrgs, AuditReview } from "./pages/Audit";
import { Icon, Logo } from "./ui";

const STEPS = [
  { to: "/scope", label: "Kapsam" },
  { to: "/survey", label: "Beyan Anketi" },
  { to: "/evidence", label: "Kanıtlar" },
  { to: "/gap", label: "Gap Analizi" },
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
  const auditor = isAuditor();
  const org = localStorage.getItem("org") ?? "";
  const initials = org.split(/\s+/).filter((w) => /^[\p{L}]/u.test(w)).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  const logout = () => { localStorage.clear(); nav("/login"); };

  return (
    <div className="app-frame">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="topbar-left">
            <Logo />
            {auditor ? (
              <nav className="topnav" aria-label="Menü">
                <NavLink to="/audit" className="topnav-link">Kurumlar</NavLink>
              </nav>
            ) : (
              <nav className="topnav" aria-label="Adımlar">
                {STEPS.map((s) => (
                  <NavLink key={s.to} to={s.to} className="topnav-link">
                    {s.label}
                  </NavLink>
                ))}
              </nav>
            )}
          </div>

          <div className="topbar-right">
            {!auditor && (
              <NavLink to="/auditors" className="topnav-link subtle-link">
                <Icon name="users" size={15} />
                <span>Denetçiler</span>
              </NavLink>
            )}
            <div className="user-chip">
              <span className="user-avatar">{initials || "K"}</span>
              <span className="user-org" title={org}>{org}</span>
              <button className="logout-btn" onClick={logout} title="Çıkış yap" aria-label="Çıkış yap">
                <Icon name="logout" size={15} />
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
