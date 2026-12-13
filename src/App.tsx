import { FormEvent, ReactNode, useEffect, useMemo, useState } from "react";

type Role = "Borrower" | "Lab Technician" | "Administrator";
type Page =
  | "Dashboard"
  | "Equipment"
  | "Borrow Request"
  | "My Requests"
  | "Approval"
  | "Issue"
  | "Active Loans"
  | "Return / Condition"
  | "Overdue"
  | "Reports"
  | "Administration";
type EquipmentStatus = "Available" | "Reserved" | "On Loan" | "Maintenance";
type RequestStatus = "Pending" | "Approved" | "Rejected" | "Issued" | "Returned" | "Cancelled";

interface Equipment {
  id: number;
  code: string;
  name: string;
  category: string;
  lab: string;
  condition: string;
  status: EquipmentStatus;
}

interface BorrowRequest {
  id: number;
  equipmentId: number;
  borrower: string;
  purpose: string;
  requested: string;
  from: string;
  due: string;
  status: RequestStatus;
  returned?: string;
  returnCondition?: string;
  rejectionReason?: string;
}

interface UserRecord {
  id: number;
  name: string;
  regNo: string;
  email: string;
  password: string;
  role: Role;
  status: "Active" | "Inactive";
}

interface Notice {
  type: "success" | "error";
  text: string;
}

interface AppNotification {
  id: number;
  role: Role;
  title: string;
  text: string;
  read: boolean;
  createdAt: string;
}

const student = "MBAZUMUTIMA Edson";
const today = "2025-03-12";
const currentDay = new Date().toISOString().slice(0, 10);
const storageKey = "ict-equipment-system";
const strongPassword = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

const initialEquipment: Equipment[] = [
  { id: 1, code: "ICT-PRO-001", name: "Projector", category: "Presentation", lab: "ICT Lab 1", condition: "Excellent", status: "Available" },
  { id: 2, code: "ICT-LAP-001", name: "Laptop", category: "Computing", lab: "ICT Lab 1", condition: "Good", status: "On Loan" },
  { id: 3, code: "ICT-HDM-001", name: "HDMI Cable", category: "Accessories", lab: "ICT Lab 2", condition: "Excellent", status: "Reserved" },
  { id: 4, code: "ICT-ROU-001", name: "Router", category: "Networking", lab: "Networking Lab", condition: "Good", status: "Available" },
  { id: 5, code: "ICT-SWI-001", name: "Network Switch", category: "Networking", lab: "Networking Lab", condition: "Good", status: "Maintenance" },
  { id: 6, code: "ICT-CRI-001", name: "Crimping Tool", category: "Tools", lab: "Networking Lab", condition: "Excellent", status: "Available" },
  { id: 7, code: "ICT-CAT-001", name: "Cable Tester", category: "Test Equipment", lab: "Networking Lab", condition: "Excellent", status: "Available" },
  { id: 8, code: "ICT-MUL-001", name: "Multimeter", category: "Test Equipment", lab: "Electronics Lab", condition: "Good", status: "Available" },
];

const initialRequests: BorrowRequest[] = [
  { id: 1048, equipmentId: 1, borrower: student, purpose: "Mobile application presentation", requested: "2025-03-11", from: "2025-03-14", due: "2025-03-17", status: "Pending" },
  { id: 1047, equipmentId: 3, borrower: "UWASE Aline", purpose: "Digital media practical", requested: "2025-03-10", from: "2025-03-13", due: "2025-03-15", status: "Approved" },
  { id: 1046, equipmentId: 2, borrower: student, purpose: "Class project presentation", requested: "2025-03-06", from: "2025-03-07", due: "2025-03-10", status: "Issued" },
  { id: 1045, equipmentId: 4, borrower: "MUGISHA Eric", purpose: "Network configuration practical", requested: "2025-03-04", from: "2025-03-05", due: "2025-03-08", status: "Issued" },
  { id: 1044, equipmentId: 6, borrower: student, purpose: "Podcast recording assignment", requested: "2025-02-26", from: "2025-02-27", due: "2025-03-01", status: "Returned", returned: "2025-03-01", returnCondition: "Excellent" },
  { id: 1043, equipmentId: 1, borrower: "NIYONSENGA Yves", purpose: "Programming assessment", requested: "2025-02-24", from: "2025-02-25", due: "2025-02-28", status: "Rejected" },
];

const initialUsers: UserRecord[] = [
  { id: 1, name: student, regNo: "26RP00999", email: "edson@college.ac.rw", password: "Student@2026", role: "Borrower", status: "Active" },
  { id: 2, name: "UWASE Aline", regNo: "26RP01001", email: "aline@college.ac.rw", password: "Student@2026", role: "Borrower", status: "Active" },
  { id: 3, name: "MUGISHA Eric", regNo: "26RP01002", email: "eric@college.ac.rw", password: "Student@2026", role: "Borrower", status: "Active" },
  { id: 4, name: "Lab Technician", regNo: "STAFF-TECH", email: "technician@lab.test", password: "Tech@2026", role: "Lab Technician", status: "Active" },
  { id: 5, name: "System Administrator", regNo: "STAFF-ADMIN", email: "admin@lab.test", password: "Admin@2026", role: "Administrator", status: "Active" },
];

const navByRole: Record<Role, Page[]> = {
  Borrower: ["Dashboard", "Equipment", "Borrow Request", "My Requests"],
  "Lab Technician": ["Dashboard", "Approval", "Issue", "Active Loans", "Return / Condition", "Overdue", "Reports"],
  Administrator: ["Dashboard", "Equipment", "Active Loans", "Overdue", "Reports", "Administration"],
};

const pageIcons: Record<Page, string> = {
  Dashboard: "grid",
  Equipment: "monitor",
  "Borrow Request": "plus",
  "My Requests": "file",
  Approval: "check",
  Issue: "out",
  "Active Loans": "briefcase",
  "Return / Condition": "return",
  Overdue: "clock",
  Reports: "chart",
  Administration: "settings",
};

function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const paths: Record<string, ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
    monitor: <><rect x="2.5" y="4" width="19" height="13" rx="2" /><path d="M8 21h8M12 17v4" /></>,
    plus: <path d="M12 5v14M5 12h14" />,
    file: <><path d="M6 2.5h8l4 4V21H6z" /><path d="M14 2.5V7h4M9 12h6M9 16h6" /></>,
    check: <><circle cx="12" cy="12" r="9" /><path d="m8 12 2.5 2.5L16 9" /></>,
    out: <><path d="M14 8V4H4v16h10v-4" /><path d="M10 12h11m-4-4 4 4-4 4" /></>,
    briefcase: <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V4h8v3M3 12h18M10 12v2h4v-2" /></>,
    return: <><path d="M9 7 4 12l5 5" /><path d="M4 12h10a6 6 0 0 1 6 6" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    chart: <><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1a1.7 1.7 0 0 0 1.9.3A1.7 1.7 0 0 0 10 3V2.8h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    menu: <path d="M4 7h16M4 12h16M4 17h16" />,
    close: <path d="m6 6 12 12M18 6 6 18" />,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
    user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    logout: <><path d="M10 5H4v14h6M14 8l4 4-4 4M18 12H8" /></>,
    arrow: <path d="m9 18 6-6-6-6" />,
    box: <><path d="m4 7 8-4 8 4-8 4zM4 7v10l8 4 8-4V7M12 11v10" /></>,
    users: <><circle cx="9" cy="8" r="3" /><circle cx="17" cy="9" r="2.5" /><path d="M3 20a6 6 0 0 1 12 0M14 15a5 5 0 0 1 7 5" /></>,
    download: <><path d="M12 3v12m-4-4 4 4 4-4" /><path d="M4 19h16" /></>,
    print: <><path d="M7 8V3h10v5M7 17H4V9h16v8h-3M7 14h10v7H7z" /></>,
    edit: <><path d="m4 20 4.5-1L19 8.5 15.5 5 5 15.5zM13.5 7l3.5 3.5" /></>,
    trash: <><path d="M4 7h16M9 7V4h6v3M7 7l1 14h8l1-14M10 11v6M14 11v6" /></>,
    eye: <><path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12Z" /><circle cx="12" cy="12" r="2.5" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M8 3v4M16 3v4M3 10h18" /></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name] || paths.box}</svg>;
}

function Status({ value }: { value: string }) {
  const tone = ["Available", "Approved", "Returned", "Active"].includes(value)
    ? "green"
    : ["Pending", "Reserved", "Fair"].includes(value)
      ? "amber"
      : ["Rejected", "Overdue", "Cancelled"].includes(value)
        ? "red"
        : ["Issued", "On Loan"].includes(value)
          ? "blue"
          : "gray";
  return <span className={`status status-${tone}`}><i />{value}</span>;
}

function Empty({ text }: { text: string }) {
  return <div className="empty"><div className="empty-icon"><Icon name="file" size={26} /></div><p>{text}</p></div>;
}

function Modal({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-head"><h3>{title}</h3><button className="icon-button" onClick={onClose} aria-label="Close"><Icon name="close" /></button></div>
        {children}
      </div>
    </div>
  );
}

function Login({ users, onLogin, onRegister }: { users: UserRecord[]; onLogin: (user: UserRecord) => void; onRegister: (user: UserRecord) => void }) {
  const [role, setRole] = useState<Role>("Borrower");
  const [registering, setRegistering] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const selectRole = (next: Role) => {
    setRole(next);
    setEmail("");
    setPassword("");
    setError("");
  };

  const submitLogin = (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) return setError("Enter both your email and password.");
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError("Enter a valid email address.");
    const user = users.find((item) => item.email.toLowerCase() === email.trim().toLowerCase() && item.password === password && item.role === role);
    if (!user || user.status !== "Active") return setError("The email, password or selected portal is incorrect.");
    onLogin(user);
  };

  const submitRegistration = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const name = String(data.get("name")).trim();
    const regNo = String(data.get("regNo")).trim();
    const nextEmail = String(data.get("email")).trim().toLowerCase();
    const nextPassword = String(data.get("password"));
    const confirmPassword = String(data.get("confirmPassword"));
    if (!name || !regNo || !nextEmail || !nextPassword || !confirmPassword) return setError("All registration fields are required.");
    if (!/^\S+@\S+\.\S+$/.test(nextEmail)) return setError("Enter a valid email address.");
    if (users.some((item) => item.email.toLowerCase() === nextEmail)) return setError("That email address is already registered.");
    if (users.some((item) => item.regNo.toLowerCase() === regNo.toLowerCase())) return setError("That registration number is already registered.");
    if (!strongPassword.test(nextPassword)) return setError("Password must be 8+ characters with uppercase, lowercase, number and symbol.");
    if (nextPassword !== confirmPassword) return setError("Passwords do not match.");
    onRegister({ id: Date.now(), name, regNo, email: nextEmail, password: nextPassword, role: "Borrower", status: "Active" });
  };

  return (
    <main className="login-page">
      <section className="login-brand">
        <div className="brand-orb"><div className="logo-badge">26RP<br /><b>00999</b></div></div>
        <div className="brand-copy">
          <span className="eyebrow light">ICT LAB SERVICES</span>
          <h1>Borrow smarter.<br />Learn without limits.</h1>
          <p>A simple, accountable way to access the equipment you need for practical learning and innovation.</p>
        </div>
        <div className="feature-row">
          <span><Icon name="check" size={17} /> Easy requests</span>
          <span><Icon name="clock" size={17} /> Live tracking</span>
          <span><Icon name="box" size={17} /> Safe returns</span>
        </div>
      </section>
      <section className="login-panel">
        <div className="mobile-brand"><div className="logo-badge small">26RP<br /><b>00999</b></div><strong>ICT Equipment</strong></div>
        {!registering ? (
          <form className="login-card" onSubmit={submitLogin}>
            <span className="eyebrow">WELCOME BACK</span>
            <h2>Sign in to your account</h2>
            <p>Choose your portal and enter your credentials.</p>
            <div className="role-picker">
              {(["Borrower", "Lab Technician", "Administrator"] as Role[]).map((item) => (
                <button type="button" key={item} className={role === item ? "selected" : ""} onClick={() => selectRole(item)}>
                  <Icon name={item === "Borrower" ? "user" : item === "Lab Technician" ? "settings" : "users"} size={18} />
                  <span>{item === "Lab Technician" ? "Technician" : item}</span>
                </button>
              ))}
            </div>
            {error && <div className="form-error">{error}</div>}
            <label>Email address<input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="name@example.com" autoComplete="email" required /></label>
            <label>Password<input value={password} onChange={(e) => setPassword(e.target.value)} type="password" autoComplete="current-password" required /></label>
            <div className="login-help"><label className="check-row"><input type="checkbox" /> Remember me</label><button type="button">Forgot password?</button></div>
            <button className="primary wide" type="submit">Sign in <Icon name="arrow" size={18} /></button>
            <button className="register-button" type="button" onClick={() => { setRegistering(true); setError(""); }}>Register as borrower</button>
          </form>
        ) : (
          <form className="login-card register-card" onSubmit={submitRegistration}>
            <span className="eyebrow">BORROWER REGISTRATION</span>
            <h2>Create your account</h2>
            <p>Register to request ICT laboratory equipment.</p>
            {error && <div className="form-error">{error}</div>}
            <div className="registration-grid">
              <label>Full name<input name="name" autoComplete="name" required /></label>
              <label>Registration number<input name="regNo" required /></label>
              <label className="full">Email address<input name="email" type="email" autoComplete="email" required /></label>
              <label>Password<input name="password" type="password" autoComplete="new-password" required /></label>
              <label>Confirm password<input name="confirmPassword" type="password" autoComplete="new-password" required /></label>
            </div>
            <button className="primary wide" type="submit">Register <Icon name="arrow" size={18} /></button>
            <button className="text-register" type="button" onClick={() => { setRegistering(false); setError(""); }}>Back to sign in</button>
          </form>
        )}
        <p className="support-credit">Need assistance? Contact ICT support: <a href="tel:0787671887">0787671887</a></p>
        <p className="student-credit">Designed by <b>26RP00999</b></p>
      </section>
    </main>
  );
}

type PersistedData = {
  equipment: Equipment[];
  requests: BorrowRequest[];
  users: UserRecord[];
  categories: string[];
  notifications: AppNotification[];
};

function storedData(): PersistedData {
  try {
    const value = localStorage.getItem(storageKey);
    if (value) return JSON.parse(value);
  } catch {
    // Fall back to the initial records when browser storage is unavailable.
  }
  return {
    equipment: initialEquipment,
    requests: initialRequests,
    users: initialUsers,
    categories: ["Presentation", "Computing", "Accessories", "Networking", "Tools", "Test Equipment"],
    notifications: [],
  };
}

export default function App() {
  const initial = useMemo(storedData, []);
  const [currentUser, setCurrentUser] = useState<UserRecord | null>(() => {
    const sessionId = Number(localStorage.getItem(`${storageKey}-session`));
    return initial.users.find((user) => user.id === sessionId) || null;
  });
  const [page, setPage] = useState<Page>("Dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [equipment, setEquipment] = useState(initial.equipment);
  const [requests, setRequests] = useState(initial.requests);
  const [users, setUsers] = useState(initial.users);
  const [categories, setCategories] = useState(initial.categories);
  const [notifications, setNotifications] = useState(initial.notifications);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const role = currentUser?.role || null;

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify({ equipment, requests, users, categories, notifications }));
  }, [equipment, requests, users, categories, notifications]);

  const flash = (text: string, type: Notice["type"] = "success") => {
    setNotice({ text, type });
    window.setTimeout(() => setNotice(null), 3600);
  };

  const go = (next: Page) => {
    setPage(next);
    setMobileOpen(false);
  };

  const addNotification = (targetRole: Role, title: string, text: string) => {
    setNotifications((old) => [{ id: Date.now(), role: targetRole, title, text, read: false, createdAt: new Date().toISOString() }, ...old]);
  };

  if (!role || !currentUser) return <Login users={users} onLogin={(next) => { setCurrentUser(next); localStorage.setItem(`${storageKey}-session`, String(next.id)); setPage("Dashboard"); }} onRegister={(next) => { setUsers((old) => [...old, next]); setCurrentUser(next); localStorage.setItem(`${storageKey}-session`, String(next.id)); setPage("Dashboard"); }} />;

  const currentName = currentUser.name;
  const roleNotifications = notifications.filter((item) => item.role === role);
  const unreadCount = roleNotifications.filter((item) => !item.read).length;

  const content = () => {
    const props = { role, currentName, equipment, setEquipment, requests, setRequests, users, setUsers, categories, setCategories, flash, go, addNotification };
    switch (page) {
      case "Dashboard": return <Dashboard {...props} />;
      case "Equipment": return <EquipmentPage {...props} />;
      case "Borrow Request": return <BorrowForm {...props} />;
      case "My Requests": return <MyRequests {...props} />;
      case "Approval": return <Approval {...props} />;
      case "Issue": return <Issue {...props} />;
      case "Active Loans": return <ActiveLoans {...props} />;
      case "Return / Condition": return <Returns {...props} />;
      case "Overdue": return <Overdue {...props} />;
      case "Reports": return <Reports {...props} />;
      case "Administration": return <Administration {...props} />;
    }
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileOpen ? "open" : ""}`}>
        <div className="side-brand">
          <div className="logo-badge side">26RP<br /><b>00999</b></div>
          <div><strong>ICT Equipment</strong><span>Borrowing System</span></div>
          <button className="side-close" onClick={() => setMobileOpen(false)}><Icon name="close" /></button>
        </div>
        <div className="profile-card">
          <div className="avatar">{currentName.split(" ").map((x) => x[0]).slice(0, 2).join("")}</div>
          <div><strong>{currentName}</strong><span>{role}</span></div>
        </div>
        <nav>
          <span className="nav-label">MAIN MENU</span>
          {navByRole[role].map((item) => (
            <button key={item} className={page === item ? "active" : ""} onClick={() => go(item)}>
              <Icon name={pageIcons[item]} /><span>{item}</span>{item === "Approval" && <b className="nav-count">{requests.filter((r) => r.status === "Pending").length}</b>}
            </button>
          ))}
        </nav>
        <div className="side-footer">
          <div className="support"><Icon name="check" /><div><b>Need assistance?</b><span>Contact ICT support: 0787671887</span></div></div>
        </div>
      </aside>
      {mobileOpen && <button className="scrim" onClick={() => setMobileOpen(false)} aria-label="Close menu" />}
      <main className="main">
        <header className="topbar">
          <button className="menu-button" onClick={() => setMobileOpen(true)}><Icon name="menu" /></button>
          <div><span className="crumb">ICT LABS / {page.toUpperCase()}</span><h1>{page}</h1></div>
          <div className="top-actions">
            <div className="searchbox"><Icon name="search" size={17} /><input aria-label="Search" placeholder="Search anything..." /></div>
            <div className="notification-wrap">
              <button className="icon-button notification" onClick={() => setNotificationsOpen((open) => !open)} aria-label={`${unreadCount} unread notifications`}><Icon name="bell" />{unreadCount > 0 && <b>{unreadCount}</b>}</button>
              {notificationsOpen && <div className="notification-panel"><div className="notification-head"><strong>Notifications</strong>{unreadCount > 0 && <button onClick={() => setNotifications((old) => old.map((item) => item.role === role ? { ...item, read: true } : item))}>Mark all as read</button>}</div>{roleNotifications.length ? roleNotifications.map((item) => <button key={item.id} className={item.read ? "" : "unread"} onClick={() => setNotifications((old) => old.map((noticeItem) => noticeItem.id === item.id ? { ...noticeItem, read: true } : noticeItem))}><strong>{item.title}</strong><span>{item.text}</span></button>) : <p>No notifications yet.</p>}</div>}
            </div>
            <div className="top-avatar">{currentName.slice(0, 1)}</div>
            <button className="top-logout" onClick={() => { setCurrentUser(null); localStorage.removeItem(`${storageKey}-session`); setPage("Dashboard"); }}><Icon name="logout" size={17} /> Sign out</button>
          </div>
        </header>
        <div className="page-content">{content()}</div>
      </main>
      {notice && <div className={`toast ${notice.type}`}><Icon name={notice.type === "success" ? "check" : "close"} /><div><b>{notice.type === "success" ? "Success" : "Unable to complete"}</b><span>{notice.text}</span></div><button onClick={() => setNotice(null)}><Icon name="close" size={16} /></button></div>}
    </div>
  );
}

type ScreenProps = {
  role: Role;
  equipment: Equipment[];
  setEquipment: React.Dispatch<React.SetStateAction<Equipment[]>>;
  requests: BorrowRequest[];
  setRequests: React.Dispatch<React.SetStateAction<BorrowRequest[]>>;
  users: UserRecord[];
  setUsers: React.Dispatch<React.SetStateAction<UserRecord[]>>;
  categories: string[];
  setCategories: React.Dispatch<React.SetStateAction<string[]>>;
  flash: (text: string, type?: Notice["type"]) => void;
  go: (page: Page) => void;
  currentName: string;
  addNotification: (role: Role, title: string, text: string) => void;
};

function PageHeading({ eyebrow, title, text, action }: { eyebrow?: string; title: string; text: string; action?: ReactNode }) {
  return <div className="page-heading"><div>{eyebrow && <span className="eyebrow">{eyebrow}</span>}<h2>{title}</h2><p>{text}</p></div>{action}</div>;
}

function Dashboard({ role, currentName, equipment, requests, go }: ScreenProps) {
  const available = equipment.filter((x) => x.status === "Available").length;
  const active = requests.filter((x) => x.status === "Issued").length;
  const pending = requests.filter((x) => x.status === "Pending").length;
  const overdue = requests.filter((x) => x.status === "Issued" && x.due < today).length;
  const stats = role === "Borrower"
    ? [[available, "Items available", "monitor", "mint"], [requests.filter((x) => x.borrower === currentName && x.status === "Pending").length, "Pending requests", "clock", "amber"], [requests.filter((x) => x.borrower === currentName && x.status === "Issued").length, "Active loans", "briefcase", "blue"], [requests.filter((x) => x.borrower === currentName && x.status === "Returned").length, "Completed returns", "return", "violet"]]
    : [[equipment.length, "Total equipment", "monitor", "mint"], [pending, "Awaiting approval", "clock", "amber"], [active, "Active loans", "briefcase", "blue"], [overdue, "Overdue items", "clock", "red"]];
  const visible = role === "Borrower" ? requests.filter((x) => x.borrower === currentName) : requests;

  return (
    <>
      <PageHeading eyebrow="OVERVIEW" title={`Good morning, ${role === "Borrower" ? currentName.split(" ")[0] : currentFirst(role)}.`} text={role === "Borrower" ? "Here is what is happening with your equipment requests." : "Here is today’s equipment activity across ICT labs."} action={<button className="primary" onClick={() => go(role === "Borrower" ? "Borrow Request" : "Approval")}><Icon name={role === "Borrower" ? "plus" : "check"} size={18} />{role === "Borrower" ? "New request" : "Review requests"}</button>} />
      <div className="stats-grid">
        {stats.map(([value, label, icon, color]) => <div className="stat-card" key={String(label)}><div className={`stat-icon ${color}`}><Icon name={String(icon)} /></div><div><strong>{value}</strong><span>{label}</span></div><div className="trend">View <Icon name="arrow" size={14} /></div></div>)}
      </div>
      <div className="dashboard-grid">
        <section className="card span-2">
          <div className="card-head"><div><h3>Recent activity</h3><p>Latest borrowing requests and updates</p></div><button className="text-button" onClick={() => go(role === "Borrower" ? "My Requests" : "Active Loans")}>View all <Icon name="arrow" size={15} /></button></div>
          <div className="table-wrap"><table><thead><tr><th>Request</th><th>Equipment</th><th>Date</th><th>Status</th></tr></thead><tbody>{visible.slice(0, 4).map((r) => { const item = equipment.find((x) => x.id === r.equipmentId); return <tr key={r.id}><td><b>BR-{r.id}</b>{role !== "Borrower" && <small>{r.borrower}</small>}</td><td><div className="item-cell"><span className="mini-icon"><Icon name="monitor" size={16} /></span><div><b>{item?.name}</b><small>{item?.code}</small></div></div></td><td>{formatDate(r.requested)}</td><td><Status value={r.status} /></td></tr>; })}</tbody></table></div>
        </section>
        <section className="card quick-card">
          <div className="card-head"><div><h3>Quick actions</h3><p>Common tasks</p></div></div>
          {(role === "Borrower" ? [["plus", "Request equipment", "Borrow Request"], ["monitor", "Browse inventory", "Equipment"], ["file", "Track my requests", "My Requests"]] : [["check", "Approve requests", "Approval"], ["out", "Issue equipment", "Issue"], ["return", "Record a return", "Return / Condition"], ["chart", "Generate report", "Reports"]]).map(([icon, label, target]) => <button key={label} onClick={() => go(target as Page)}><span><Icon name={icon} /></span><b>{label}</b><Icon name="arrow" size={16} /></button>)}
        </section>
      </div>
    </>
  );
}

function currentFirst(role: Role) {
  return role === "Lab Technician" ? "Claudine" : "Administrator";
}

function EquipmentPage({ role, equipment, categories, setEquipment, flash, go }: ScreenProps) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [editing, setEditing] = useState<Equipment | null>(null);
  const [viewing, setViewing] = useState<Equipment | null>(null);
  const filtered = equipment.filter((x) => (category === "All" || x.category === category) && `${x.name} ${x.code} ${x.lab}`.toLowerCase().includes(search.toLowerCase()));

  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const next: Equipment = {
      id: editing?.id || Date.now(), code: String(data.get("code")), name: String(data.get("name")),
      category: String(data.get("category")), lab: String(data.get("lab")), condition: String(data.get("condition")),
      status: String(data.get("status")) as EquipmentStatus,
    };
    if (!next.code || !next.name) return flash("Code and equipment name are required.", "error");
    if (equipment.some((item) => item.code.toLowerCase() === next.code.toLowerCase() && item.id !== next.id)) return flash("Equipment code must be unique.", "error");
    setEquipment((old) => editing?.id ? old.map((x) => x.id === editing.id ? next : x) : [next, ...old]);
    flash(editing?.id ? "Equipment details updated." : "Equipment added to inventory.");
    setEditing(null);
  };

  return (
    <>
      <PageHeading eyebrow="INVENTORY" title="Equipment catalogue" text="Browse ICT lab equipment and check live availability." action={role === "Administrator" ? <button className="primary" onClick={() => setEditing({ id: 0, code: "", name: "", category: categories[0], lab: "ICT Lab 1", condition: "Excellent", status: "Available" })}><Icon name="plus" size={18} /> Add equipment</button> : <button className="primary" onClick={() => go("Borrow Request")}><Icon name="plus" size={18} /> Borrow an item</button>} />
      <section className="card">
        <div className="filters"><div className="search-field"><Icon name="search" size={18} /><input placeholder="Search equipment, code or lab..." value={search} onChange={(e) => setSearch(e.target.value)} /></div><select value={category} onChange={(e) => setCategory(e.target.value)}><option>All</option>{categories.map((x) => <option key={x}>{x}</option>)}</select><span className="result-count">{filtered.length} items</span></div>
        <div className="equipment-grid">
          {filtered.map((item) => <article className="equipment-card" key={item.id}>
            <div className="equipment-visual"><Icon name={item.category === "Camera" ? "eye" : "monitor"} size={34} /><Status value={item.status} /></div>
            <div className="equipment-body"><small>{item.code}</small><h3>{item.name}</h3><div className="meta-row"><span>{item.category}</span><span>{item.lab}</span></div><div className="condition"><span>Condition</span><b>{item.condition}</b></div></div>
            <div className="equipment-actions"><button className="secondary" onClick={() => setViewing(item)}><Icon name="eye" size={16} /> Details</button>{role === "Borrower" ? <button disabled={item.status !== "Available"} className="primary compact" onClick={() => go("Borrow Request")}>Request</button> : role === "Administrator" && <button className="icon-button" onClick={() => setEditing(item)}><Icon name="edit" size={17} /></button>}</div>
          </article>)}
        </div>
        {!filtered.length && <Empty text="No equipment matches your filters." />}
      </section>
      {viewing && <Modal title="Equipment details" onClose={() => setViewing(null)}><div className="detail-list"><div><span>Asset name</span><b>{viewing.name}</b></div><div><span>Asset code</span><b>{viewing.code}</b></div><div><span>Category</span><b>{viewing.category}</b></div><div><span>Location</span><b>{viewing.lab}</b></div><div><span>Condition</span><b>{viewing.condition}</b></div><div><span>Status</span><Status value={viewing.status} /></div></div><div className="modal-actions"><button className="secondary" onClick={() => setViewing(null)}>Close</button></div></Modal>}
      {editing && <Modal title={editing.id ? "Update equipment" : "Add equipment"} onClose={() => setEditing(null)}><form onSubmit={save} className="form-grid"><label>Asset code<input name="code" defaultValue={editing.code} placeholder="ICT-LAP-000" required /></label><label>Equipment name<input name="name" defaultValue={editing.name} placeholder="Device name" required /></label><label>Category<select name="category" defaultValue={editing.category} required>{categories.map((x) => <option key={x}>{x}</option>)}</select></label><label>Lab / location<input name="lab" defaultValue={editing.lab} required /></label><label>Condition<select name="condition" defaultValue={editing.condition} required><option>Excellent</option><option>Good</option><option>Fair</option><option>Damaged</option></select></label><label>Status<select name="status" defaultValue={editing.status} required><option>Available</option><option>Reserved</option><option>On Loan</option><option>Maintenance</option></select></label><div className="modal-actions full"><button type="button" className="secondary" onClick={() => setEditing(null)}>Cancel</button><button className="primary">Save equipment</button></div></form></Modal>}
    </>
  );
}

function BorrowForm({ currentName, equipment, requests, setRequests, flash, go, addNotification }: ScreenProps) {
  const available = equipment.filter((x) => x.status === "Available");
  const [selected, setSelected] = useState(available[0]?.id || 0);
  const [purpose, setPurpose] = useState("");
  const [from, setFrom] = useState(currentDay);
  const [due, setDue] = useState("");
  const item = equipment.find((x) => x.id === selected);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!selected) return flash("Select an available item.", "error");
    if (!available.some((availableItem) => availableItem.id === selected)) return flash("Only currently available items can be requested.", "error");
    if (purpose.trim().length < 8) return flash("Please provide a clear purpose (at least 8 characters).", "error");
    if (!from || !due || from < currentDay || due <= from) return flash("Borrow date cannot be in the past and return date must be after it.", "error");
    setRequests([{ id: Math.max(0, ...requests.map((x) => x.id)) + 1, equipmentId: selected, borrower: currentName, purpose, requested: currentDay, from, due, status: "Pending" }, ...requests]);
    addNotification("Lab Technician", "New borrowing request", `${currentName} requested ${item?.name}.`);
    flash("Borrow request submitted for technician review.");
    go("My Requests");
  };

  return (
    <>
      <PageHeading eyebrow="NEW REQUEST" title="Borrow equipment" text="Complete the form below. A lab technician will review your request." />
      <div className="form-layout">
        <form className="card borrow-form" onSubmit={submit}>
          <div className="section-title"><span>1</span><div><h3>Choose equipment</h3><p>Only available items can be requested.</p></div></div>
          <label>Equipment<select value={selected} onChange={(e) => setSelected(Number(e.target.value))}><option value="">Select an item</option>{available.map((x) => <option key={x.id} value={x.id}>{x.name} — {x.code}</option>)}</select></label>
          {item && <div className="selected-item"><span className="large-icon"><Icon name="monitor" size={28} /></span><div><b>{item.name}</b><span>{item.code} · {item.lab}</span></div><Status value={item.status} /></div>}
          <div className="divider" />
          <div className="section-title"><span>2</span><div><h3>Borrowing details</h3><p>Tell us when and why you need it.</p></div></div>
          <label>Purpose of borrowing<textarea value={purpose} onChange={(e) => setPurpose(e.target.value)} placeholder="e.g. Presenting my mobile application project..." rows={4} required /><small>{purpose.length}/200 characters</small></label>
          <div className="two-fields"><label>Borrow date<input type="date" min={currentDay} required value={from} onChange={(e) => setFrom(e.target.value)} /></label><label>Expected return<input type="date" min={from || currentDay} required value={due} onChange={(e) => setDue(e.target.value)} /></label></div>
          <label className="check-row agreement"><input type="checkbox" required /> I accept responsibility for the equipment while it is in my care.</label>
          <div className="form-actions"><button type="button" className="secondary" onClick={() => go("Equipment")}>Cancel</button><button className="primary">Submit request <Icon name="arrow" size={17} /></button></div>
        </form>
        <aside className="card guide-card"><div className="guide-icon"><Icon name="file" /></div><h3>Before you submit</h3><ul><li>Request only what you need for academic work.</li><li>Collect approved items from the assigned lab.</li><li>Return equipment on or before the due date.</li><li>Report any damage immediately.</li></ul><div className="info-box"><b>Typical review time</b><span>Requests are usually reviewed within one working day.</span></div></aside>
      </div>
    </>
  );
}

function MyRequests({ currentName, equipment, requests, setRequests, flash }: ScreenProps) {
  const [editing, setEditing] = useState<BorrowRequest | null>(null);
  const mine = requests.filter((x) => x.borrower === currentName);
  const cancel = (r: BorrowRequest) => {
    if (!window.confirm(`Cancel request BR-${r.id}?`)) return;
    setRequests((old) => old.map((x) => x.id === r.id ? { ...x, status: "Cancelled" } : x));
    flash("Pending request cancelled.");
  };
  const update = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editing) return;
    const data = new FormData(e.currentTarget);
    const due = String(data.get("due"));
    const purpose = String(data.get("purpose"));
    if (purpose.length < 8) return flash("Purpose must be at least 8 characters.", "error");
    if (!due || due <= editing.from) return flash("Return date must be after the borrow date.", "error");
    setRequests((old) => old.map((x) => x.id === editing.id ? { ...x, purpose, due } : x));
    setEditing(null);
    flash("Request updated successfully.");
  };
  return (
    <>
      <PageHeading eyebrow="BORROWING" title="My requests" text="Track, update or cancel your equipment requests." />
      <section className="card">
        <div className="table-wrap"><table><thead><tr><th>Request</th><th>Equipment</th><th>Borrowing period</th><th>Purpose</th><th>Status</th><th>Actions</th></tr></thead><tbody>{mine.map((r) => { const item = equipment.find((x) => x.id === r.equipmentId); return <tr key={r.id}><td><b>BR-{r.id}</b><small>{formatDate(r.requested)}</small></td><td><div className="item-cell"><span className="mini-icon"><Icon name="monitor" size={16} /></span><div><b>{item?.name}</b><small>{item?.code}</small></div></div></td><td><b>{formatDate(r.from)}</b><small>to {formatDate(r.due)}</small></td><td className="purpose-cell">{r.purpose}</td><td><Status value={r.status} /></td><td><div className="row-actions">{r.status === "Pending" ? <><button onClick={() => setEditing(r)} title="Edit"><Icon name="edit" size={17} /></button><button className="danger" onClick={() => cancel(r)} title="Cancel"><Icon name="close" size={17} /></button></> : <button title="View"><Icon name="eye" size={17} /></button>}</div></td></tr>; })}</tbody></table></div>
      </section>
      {editing && <Modal title={`Update request BR-${editing.id}`} onClose={() => setEditing(null)}><form className="form-grid one" onSubmit={update}><label>Purpose<textarea name="purpose" defaultValue={editing.purpose} rows={3} /></label><label>Expected return date<input name="due" type="date" defaultValue={editing.due} min={editing.from} /></label><div className="modal-actions"><button type="button" className="secondary" onClick={() => setEditing(null)}>Cancel</button><button className="primary">Save changes</button></div></form></Modal>}
    </>
  );
}

function Approval({ equipment, requests, setRequests, setEquipment, flash, addNotification }: ScreenProps) {
  const pending = requests.filter((x) => x.status === "Pending");
  const act = (r: BorrowRequest, approved: boolean) => {
    const item = equipment.find((x) => x.id === r.equipmentId);
    if (approved && item?.status !== "Available") return flash("Only available equipment can be approved.", "error");
    const rejectionReason = approved ? "" : window.prompt("Enter the required rejection reason:")?.trim();
    if (!approved && !rejectionReason) return flash("A rejection reason is required.", "error");
    if (!window.confirm(`${approved ? "Approve" : "Reject"} request BR-${r.id}?`)) return;
    setRequests((old) => old.map((x) => x.id === r.id ? { ...x, status: approved ? "Approved" : "Rejected", rejectionReason } : x));
    if (approved) setEquipment((old) => old.map((x) => x.id === r.equipmentId ? { ...x, status: "Reserved" } : x));
    addNotification("Borrower", approved ? "Request approved" : "Request rejected", approved ? `Request BR-${r.id} was approved.` : `Request BR-${r.id} was rejected: ${rejectionReason}`);
    flash(`Request BR-${r.id} ${approved ? "approved" : "rejected"}.`);
  };
  return <><PageHeading eyebrow="TECHNICIAN WORKSPACE" title="Request approval" text="Review pending requests and confirm equipment availability." /><section className="card"><div className="card-head"><div><h3>Pending review</h3><p>{pending.length} requests need your attention</p></div></div>{pending.length ? <div className="request-list">{pending.map((r) => { const item = equipment.find((x) => x.id === r.equipmentId); return <article key={r.id}><div className="request-id"><span>BR</span><b>{r.id}</b></div><div className="request-main"><div><h3>{item?.name}</h3><p>{r.borrower} · {item?.code}</p></div><div className="request-details"><span><b>Purpose</b>{r.purpose}</span><span><b>Period</b>{formatDate(r.from)} — {formatDate(r.due)}</span><span><b>Availability</b><Status value={item?.status || "Unknown"} /></span></div></div><div className="approval-actions"><button className="secondary danger-text" onClick={() => act(r, false)}>Reject</button><button className="primary" onClick={() => act(r, true)}><Icon name="check" size={17} /> Approve</button></div></article>; })}</div> : <Empty text="All caught up. There are no pending requests." />}</section></>;
}

function Issue({ equipment, requests, setRequests, setEquipment, flash, addNotification }: ScreenProps) {
  const approved = requests.filter((x) => x.status === "Approved");
  const issue = (r: BorrowRequest) => {
    if (!window.confirm(`Issue this equipment to ${r.borrower}?`)) return;
    setRequests((old) => old.map((x) => x.id === r.id ? { ...x, status: "Issued" } : x));
    setEquipment((old) => old.map((x) => x.id === r.equipmentId ? { ...x, status: "On Loan" } : x));
    addNotification("Borrower", "Equipment issued", `Request BR-${r.id} has been issued.`);
    flash("Equipment issued. Inventory status changed to On Loan.");
  };
  return <><PageHeading eyebrow="HANDOVER" title="Issue equipment" text="Verify approved requests and hand equipment to borrowers." /><section className="card"><div className="table-wrap"><table><thead><tr><th>Request</th><th>Borrower</th><th>Equipment</th><th>Due date</th><th>Status</th><th>Action</th></tr></thead><tbody>{approved.map((r) => { const item = equipment.find((x) => x.id === r.equipmentId); return <tr key={r.id}><td><b>BR-{r.id}</b></td><td><b>{r.borrower}</b><small>Student borrower</small></td><td><div className="item-cell"><span className="mini-icon"><Icon name="monitor" size={16} /></span><div><b>{item?.name}</b><small>{item?.code}</small></div></div></td><td>{formatDate(r.due)}</td><td><Status value={r.status} /></td><td><button className="primary compact" onClick={() => issue(r)}>Issue item</button></td></tr>; })}</tbody></table></div>{!approved.length && <Empty text="There are no approved items waiting for issue." />}</section></>;
}

function ActiveLoans({ equipment, requests }: ScreenProps) {
  const active = requests.filter((x) => x.status === "Issued");
  return <><PageHeading eyebrow="LIVE TRACKING" title="Active loans" text="Monitor all equipment currently issued to borrowers." /><div className="stats-grid mini"><div className="stat-card"><div className="stat-icon blue"><Icon name="briefcase" /></div><div><strong>{active.length}</strong><span>Items on loan</span></div></div><div className="stat-card"><div className="stat-icon red"><Icon name="clock" /></div><div><strong>{active.filter((x) => x.due < today).length}</strong><span>Overdue</span></div></div></div><section className="card"><div className="table-wrap"><table><thead><tr><th>Loan</th><th>Borrower</th><th>Equipment</th><th>Issued</th><th>Due date</th><th>Condition</th></tr></thead><tbody>{active.map((r) => { const item = equipment.find((x) => x.id === r.equipmentId); const late = r.due < today; return <tr key={r.id}><td><b>LN-{r.id}</b><small>BR-{r.id}</small></td><td><b>{r.borrower}</b></td><td><div className="item-cell"><span className="mini-icon"><Icon name="monitor" size={16} /></span><div><b>{item?.name}</b><small>{item?.code}</small></div></div></td><td>{formatDate(r.from)}</td><td className={late ? "red-text" : ""}><b>{formatDate(r.due)}</b>{late && <small>{daysLate(r.due)} days overdue</small>}</td><td><Status value={item?.condition || "Good"} /></td></tr>; })}</tbody></table></div></section></>;
}

function Returns({ equipment, requests, setRequests, setEquipment, flash, addNotification }: ScreenProps) {
  const active = requests.filter((x) => x.status === "Issued");
  const [selected, setSelected] = useState<BorrowRequest | null>(null);
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selected) return;
    const data = new FormData(e.currentTarget);
    const condition = String(data.get("condition"));
    if (!condition) return flash("Return condition is required.", "error");
    const damaged = condition === "Damaged";
    setRequests((old) => old.map((x) => x.id === selected.id ? { ...x, status: "Returned", returned: currentDay, returnCondition: condition } : x));
    setEquipment((old) => old.map((x) => x.id === selected.equipmentId ? { ...x, condition, status: damaged ? "Maintenance" : "Available" } : x));
    addNotification("Borrower", "Return recorded", `Return for request BR-${selected.id} was recorded in ${condition} condition.`);
    setSelected(null);
    flash(`Return recorded. Item marked ${damaged ? "for Maintenance" : "Available"}.`);
  };
  return <><PageHeading eyebrow="CHECK-IN" title="Return & condition" text="Inspect returned equipment and update its condition." /><section className="card"><div className="table-wrap"><table><thead><tr><th>Loan</th><th>Borrower</th><th>Equipment</th><th>Expected return</th><th>Action</th></tr></thead><tbody>{active.map((r) => { const item = equipment.find((x) => x.id === r.equipmentId); return <tr key={r.id}><td><b>LN-{r.id}</b></td><td><b>{r.borrower}</b></td><td><div className="item-cell"><span className="mini-icon"><Icon name="monitor" size={16} /></span><div><b>{item?.name}</b><small>{item?.code}</small></div></div></td><td>{formatDate(r.due)}</td><td><button className="primary compact" onClick={() => setSelected(r)}><Icon name="return" size={16} /> Record return</button></td></tr>; })}</tbody></table></div>{!active.length && <Empty text="No active loans are awaiting return." />}</section>{selected && <Modal title={`Record return — LN-${selected.id}`} onClose={() => setSelected(null)}><form className="form-grid one" onSubmit={submit}><div className="info-box"><b>{equipment.find((x) => x.id === selected.equipmentId)?.name}</b><span>Inspect the item carefully before confirming.</span></div><label>Condition on return<select name="condition" required defaultValue=""><option value="" disabled>Select condition</option><option>Excellent</option><option>Good</option><option>Fair</option><option>Damaged</option></select></label><label>Inspection notes<textarea name="notes" rows={3} placeholder="Add any observations..." /></label><div className="modal-actions"><button type="button" className="secondary" onClick={() => setSelected(null)}>Cancel</button><button className="primary">Confirm return</button></div></form></Modal>}</>;
}

function Overdue({ equipment, requests }: ScreenProps) {
  const overdue = requests.filter((x) => x.status === "Issued" && x.due < today);
  return <><PageHeading eyebrow="ATTENTION REQUIRED" title="Overdue equipment" text="Follow up on equipment that has passed its expected return date." /><section className="overdue-banner"><div><Icon name="clock" size={30} /></div><span><b>{overdue.length} overdue loan{overdue.length !== 1 && "s"}</b>Borrowers should return these items as soon as possible.</span></section><section className="card"><div className="table-wrap"><table><thead><tr><th>Loan</th><th>Borrower</th><th>Equipment</th><th>Due date</th><th>Delay</th><th>Contact</th></tr></thead><tbody>{overdue.map((r) => { const item = equipment.find((x) => x.id === r.equipmentId); return <tr key={r.id}><td><b>LN-{r.id}</b></td><td><b>{r.borrower}</b><small>{r.borrower === student ? "edson@college.ac.rw" : "student@college.ac.rw"}</small></td><td><b>{item?.name}</b><small>{item?.code}</small></td><td className="red-text"><b>{formatDate(r.due)}</b></td><td><span className="overdue-days">{daysLate(r.due)} days</span></td><td><button className="secondary compact" onClick={() => window.alert("Reminder sent to borrower.")}>Send reminder</button></td></tr>; })}</tbody></table></div></section></>;
}

function Reports({ equipment, requests, flash }: ScreenProps) {
  const [type, setType] = useState("Borrowing");
  const [from, setFrom] = useState("2025-02-01");
  const [to, setTo] = useState("2025-03-31");
  const rows = requests.filter((r) => {
    const date = type === "Return" ? r.returned : r.requested;
    if (type === "Return" && r.status !== "Returned") return false;
    if (type === "Overdue" && !(r.status === "Issued" && r.due < today)) return false;
    return !!date && date >= from && date <= to;
  });
  const exportCsv = () => {
    const lines = [["Request", "Borrower", "Equipment", "Requested", "Due", "Status"], ...rows.map((r) => [`BR-${r.id}`, r.borrower, equipment.find((x) => x.id === r.equipmentId)?.name || "", r.requested, r.due, r.status])];
    const blob = new Blob([lines.map((line) => line.map((v) => `"${v}"`).join(",")).join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `${type.toLowerCase()}-report.csv`; a.click(); URL.revokeObjectURL(url);
    flash("CSV report exported.");
  };
  return <><PageHeading eyebrow="ANALYTICS" title="Reports" text="Generate, export and print equipment activity reports." action={<div className="heading-actions"><button className="secondary" onClick={() => window.print()}><Icon name="print" size={17} /> Print</button><button className="primary" onClick={exportCsv}><Icon name="download" size={17} /> Export CSV</button></div>} /><section className="card report-controls"><div className="report-types">{["Borrowing", "Return", "Overdue"].map((x) => <button key={x} onClick={() => setType(x)} className={type === x ? "active" : ""}><Icon name={x === "Borrowing" ? "out" : x === "Return" ? "return" : "clock"} /><span><b>{x} report</b><small>{x === "Borrowing" ? "All equipment requests" : x === "Return" ? "Completed returns" : "Late active loans"}</small></span></button>)}</div><div className="date-filters"><label>From date<input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label><label>To date<input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label><div><span>Records found</span><b>{rows.length}</b></div></div></section><section className="card report-table"><div className="card-head"><div><h3>{type} report</h3><p>{formatDate(from)} — {formatDate(to)}</p></div><span className="report-badge">Generated {formatDate(today)}</span></div><div className="table-wrap"><table><thead><tr><th>Request</th><th>Borrower</th><th>Equipment</th><th>Requested</th><th>Due</th><th>Status</th></tr></thead><tbody>{rows.map((r) => <tr key={r.id}><td><b>BR-{r.id}</b></td><td>{r.borrower}</td><td><b>{equipment.find((x) => x.id === r.equipmentId)?.name}</b></td><td>{formatDate(r.requested)}</td><td>{formatDate(r.due)}</td><td><Status value={type === "Overdue" ? "Overdue" : r.status} /></td></tr>)}</tbody></table></div>{!rows.length && <Empty text="No records found for the selected report and dates." />}</section></>;
}

function Administration({ users, setUsers, equipment, setEquipment, categories, setCategories, requests, flash }: ScreenProps) {
  const [tab, setTab] = useState<"Users" | "Equipment" | "Categories">("Users");
  const [editUser, setEditUser] = useState<UserRecord | null>(null);
  const [editEquipment, setEditEquipment] = useState<Equipment | null>(null);
  const [editCategory, setEditCategory] = useState<{ old: string; value: string } | null>(null);

  const deleteUser = (u: UserRecord) => {
    if (requests.some((r) => r.borrower === u.name)) return flash("This user is linked to borrowing records and cannot be deleted.", "error");
    if (window.confirm(`Delete user ${u.name}? This cannot be undone.`)) { setUsers((old) => old.filter((x) => x.id !== u.id)); flash("User deleted."); }
  };
  const deleteEquipment = (item: Equipment) => {
    if (requests.some((r) => r.equipmentId === item.id)) return flash("This equipment is linked to a request or loan and cannot be deleted.", "error");
    if (window.confirm(`Delete ${item.name}? This cannot be undone.`)) { setEquipment((old) => old.filter((x) => x.id !== item.id)); flash("Equipment deleted."); }
  };
  const deleteCategory = (name: string) => {
    if (equipment.some((x) => x.category === name)) return flash("This category is in use by equipment and cannot be deleted.", "error");
    if (window.confirm(`Delete category ${name}?`)) { setCategories((old) => old.filter((x) => x !== name)); flash("Category deleted."); }
  };
  const saveUser = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const data = new FormData(e.currentTarget);
    const password = String(data.get("password"));
    const next: UserRecord = { id: editUser?.id || Date.now(), name: String(data.get("name")).trim(), regNo: String(data.get("regNo")).trim(), email: String(data.get("email")).trim().toLowerCase(), password: password || editUser?.password || "", role: String(data.get("role")) as Role, status: String(data.get("status")) as "Active" | "Inactive" };
    if (!next.name || !next.regNo || !/^\S+@\S+\.\S+$/.test(next.email) || !next.password) return flash("Name, registration number, valid email and password are required.", "error");
    if (users.some((item) => item.email.toLowerCase() === next.email && item.id !== next.id)) return flash("Email address must be unique.", "error");
    if (users.some((item) => item.regNo.toLowerCase() === next.regNo.toLowerCase() && item.id !== next.id)) return flash("Registration number must be unique.", "error");
    if (password && !strongPassword.test(password)) return flash("Password must be 8+ characters with uppercase, lowercase, number and symbol.", "error");
    setUsers((old) => editUser?.id ? old.map((x) => x.id === editUser.id ? next : x) : [...old, next]); setEditUser(null); flash(editUser?.id ? "User updated." : "User added.");
  };
  const saveEquipment = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const data = new FormData(e.currentTarget);
    const next: Equipment = { id: editEquipment?.id || Date.now(), code: String(data.get("code")), name: String(data.get("name")), category: String(data.get("category")), lab: String(data.get("lab")), condition: String(data.get("condition")), status: String(data.get("status")) as EquipmentStatus };
    if (!next.code || !next.name || !next.category || !next.lab || !next.condition || !next.status) return flash("All equipment fields are required.", "error");
    if (equipment.some((item) => item.code.toLowerCase() === next.code.toLowerCase() && item.id !== next.id)) return flash("Equipment code must be unique.", "error");
    setEquipment((old) => editEquipment?.id ? old.map((x) => x.id === editEquipment.id ? next : x) : [...old, next]); setEditEquipment(null); flash(editEquipment?.id ? "Equipment updated." : "Equipment added.");
  };
  const saveCategory = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); if (!editCategory) return; const value = editCategory.value.trim();
    if (!value) return flash("Category name is required.", "error");
    if (categories.some((x) => x.toLowerCase() === value.toLowerCase() && x !== editCategory.old)) return flash("That category already exists.", "error");
    setCategories((old) => editCategory.old ? old.map((x) => x === editCategory.old ? value : x) : [...old, value]);
    if (editCategory.old) setEquipment((old) => old.map((x) => x.category === editCategory.old ? { ...x, category: value } : x));
    setEditCategory(null); flash(editCategory.old ? "Category updated." : "Category added.");
  };

  return (
    <>
      <PageHeading eyebrow="SYSTEM MANAGEMENT" title="Administration" text="Manage users, inventory records and equipment categories." action={<button className="primary" onClick={() => tab === "Users" ? setEditUser({ id: 0, name: "", regNo: "", email: "", password: "", role: "Borrower", status: "Active" }) : tab === "Equipment" ? setEditEquipment({ id: 0, code: "", name: "", category: categories[0], lab: "ICT Lab 1", condition: "Excellent", status: "Available" }) : setEditCategory({ old: "", value: "" })}><Icon name="plus" size={18} /> Add {tab.slice(0, -1).toLowerCase()}</button>} />
      <div className="admin-tabs">{(["Users", "Equipment", "Categories"] as const).map((x) => <button key={x} className={tab === x ? "active" : ""} onClick={() => setTab(x)}><Icon name={x === "Users" ? "users" : x === "Equipment" ? "monitor" : "file"} />{x}<span>{x === "Users" ? users.length : x === "Equipment" ? equipment.length : categories.length}</span></button>)}</div>
      <section className="card">
        {tab === "Users" && <div className="table-wrap"><table><thead><tr><th>User</th><th>Email</th><th>Role</th><th>Status</th><th>Actions</th></tr></thead><tbody>{users.map((u) => <tr key={u.id}><td><div className="user-cell"><span>{u.name.split(" ").map((x) => x[0]).slice(0, 2).join("")}</span><b>{u.name}</b></div></td><td>{u.email}</td><td>{u.role}</td><td><Status value={u.status} /></td><td><div className="row-actions"><button onClick={() => setEditUser(u)}><Icon name="edit" size={17} /></button><button className="danger" onClick={() => deleteUser(u)}><Icon name="trash" size={17} /></button></div></td></tr>)}</tbody></table></div>}
        {tab === "Equipment" && <div className="table-wrap"><table><thead><tr><th>Asset</th><th>Category</th><th>Lab</th><th>Condition</th><th>Status</th><th>Actions</th></tr></thead><tbody>{equipment.map((x) => <tr key={x.id}><td><div className="item-cell"><span className="mini-icon"><Icon name="monitor" size={16} /></span><div><b>{x.name}</b><small>{x.code}</small></div></div></td><td>{x.category}</td><td>{x.lab}</td><td>{x.condition}</td><td><Status value={x.status} /></td><td><div className="row-actions"><button onClick={() => setEditEquipment(x)}><Icon name="edit" size={17} /></button><button className="danger" onClick={() => deleteEquipment(x)}><Icon name="trash" size={17} /></button></div></td></tr>)}</tbody></table></div>}
        {tab === "Categories" && <div className="category-grid">{categories.map((x) => <article key={x}><span><Icon name="file" /></span><div><b>{x}</b><small>{equipment.filter((item) => item.category === x).length} equipment items</small></div><div className="row-actions"><button onClick={() => setEditCategory({ old: x, value: x })}><Icon name="edit" size={17} /></button><button className="danger" onClick={() => deleteCategory(x)}><Icon name="trash" size={17} /></button></div></article>)}</div>}
      </section>
      {editUser && <Modal title={editUser.id ? "Update user" : "Add user"} onClose={() => setEditUser(null)}><form className="form-grid" onSubmit={saveUser}><label>Full name<input name="name" defaultValue={editUser.name} required /></label><label>Registration number<input name="regNo" defaultValue={editUser.regNo} required /></label><label>Email address<input name="email" type="email" defaultValue={editUser.email} required /></label><label>{editUser.id ? "New password (optional)" : "Password"}<input name="password" type="password" required={!editUser.id} /></label><label>Role<select name="role" defaultValue={editUser.role} required><option>Borrower</option><option>Lab Technician</option><option>Administrator</option></select></label><label>Status<select name="status" defaultValue={editUser.status} required><option>Active</option><option>Inactive</option></select></label><div className="modal-actions full"><button type="button" className="secondary" onClick={() => setEditUser(null)}>Cancel</button><button className="primary">Save user</button></div></form></Modal>}
      {editEquipment && <Modal title={editEquipment.id ? "Update equipment" : "Add equipment"} onClose={() => setEditEquipment(null)}><form className="form-grid" onSubmit={saveEquipment}><label>Asset code<input name="code" defaultValue={editEquipment.code} required /></label><label>Name<input name="name" defaultValue={editEquipment.name} required /></label><label>Category<select name="category" defaultValue={editEquipment.category} required>{categories.map((x) => <option key={x}>{x}</option>)}</select></label><label>Lab<input name="lab" defaultValue={editEquipment.lab} required /></label><label>Condition<select name="condition" defaultValue={editEquipment.condition} required><option>Excellent</option><option>Good</option><option>Fair</option><option>Damaged</option></select></label><label>Status<select name="status" defaultValue={editEquipment.status} required><option>Available</option><option>Reserved</option><option>On Loan</option><option>Maintenance</option></select></label><div className="modal-actions full"><button type="button" className="secondary" onClick={() => setEditEquipment(null)}>Cancel</button><button className="primary">Save equipment</button></div></form></Modal>}
      {editCategory && <Modal title={editCategory.old ? "Update category" : "Add category"} onClose={() => setEditCategory(null)}><form className="form-grid one" onSubmit={saveCategory}><label>Category name<input autoFocus required value={editCategory.value} onChange={(e) => setEditCategory({ ...editCategory, value: e.target.value })} /></label><div className="modal-actions"><button type="button" className="secondary" onClick={() => setEditCategory(null)}>Cancel</button><button className="primary">Save category</button></div></form></Modal>}
    </>
  );
}

function formatDate(value: string) {
  if (!value) return "—";
  return new Date(`${value}T12:00:00`).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function daysLate(date: string) {
  return Math.max(1, Math.ceil((new Date(today).getTime() - new Date(date).getTime()) / 86400000));
}
