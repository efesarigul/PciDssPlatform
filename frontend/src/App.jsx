import { NavLink, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import Login from "./pages/Login";
import Scope from "./pages/Scope";
import SurveyWizard from "./pages/SurveyWizard";
import Evidence from "./pages/Evidence";
import Gap from "./pages/Gap";
import Auditors from "./pages/Auditors";
import { AuditOrgs, AuditReview } from "./pages/Audit";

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
  const logout = () => { localStorage.clear(); nav("/login"); };

  return (
    <>
      <header className="top">
        <div className="top-line">
          <strong>PCI DSS Ön Değerlendirme</strong>
          <span className="org" title={org}>{org}</span>
          <button type="button" className="link" onClick={logout}>Çıkış yap</button>
        </div>
        <nav aria-label={auditor ? "Menü" : "Adımlar"}>
          {auditor
            ? <NavLink to="/audit">Kurumlar</NavLink>
            : STEPS.map((s) => <NavLink key={s.to} to={s.to}>{s.label}</NavLink>)}
          {!auditor && <NavLink to="/auditors">Denetçiler</NavLink>}
        </nav>
      </header>
      <main>{children}</main>
    </>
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
