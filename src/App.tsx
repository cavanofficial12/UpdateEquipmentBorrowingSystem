import { FormEvent, ReactNode, useEffect, useMemo, useState } from "react";

type Role = "Administrator" | "Technician" | "Borrower";
type User = {
  id: string;
  name: string;
  regNo: string;
  email: string;
  password: string;
  role: Role;
};
type Category = { id: string; name: string; code: string };
type Equipment = {
  id: string;
  name: string;
  code: string;
  categoryId: string;
  total: number;
  available: number;
};
type RequestStatus = "Pending" | "Approved" | "Rejected" | "Returned";
type BorrowRequest = {
  id: string;
  userId: string;
  equipmentId: string;
  quantity: number;
  borrowDate: string;
  returnDate: string;
  purpose: string;
  status: RequestStatus;
  rejectionReason?: string;
  returnCondition?: string;
  createdAt: string;
};
type Notice = {
  id: string;
  userId: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
};
type Store = {
  users: User[];
  categories: Category[];
  equipment: Equipment[];
  requests: BorrowRequest[];
  notifications: Notice[];
};

const STORAGE_KEY = "ict-lab-borrowing-system-v1";
const SESSION_KEY = "ict-lab-current-user";
const lime = "#d1e511";

const initialStore: Store = {
  users: [
    {
      id: "u-admin",
      name: "System Administrator",
      regNo: "STAFF-001",
      email: "admin@lab.test",
      password: "Admin@2026",
      role: "Administrator",
    },
    {
      id: "u-tech",
      name: "Lab Technician",
      regNo: "STAFF-002",
      email: "technician@lab.test",
      password: "Tech@2026",
      role: "Technician",
    },
  ],
  categories: [
    { id: "cat-computing", name: "Computing Devices", code: "COMP" },
    { id: "cat-network", name: "Networking", code: "NET" },
    { id: "cat-tools", name: "Tools & Testers", code: "TOOLS" },
    { id: "cat-accessories", name: "Accessories", code: "ACC" },
  ],
  equipment: [
    ["Projector", "EQ-PROJ-01", "cat-computing", 4],
    ["Laptop", "EQ-LAPT-01", "cat-computing", 12],
    ["HDMI Cable", "EQ-HDMI-01", "cat-accessories", 15],
    ["Router", "EQ-ROUT-01", "cat-network", 8],
    ["Network Switch", "EQ-SWIT-01", "cat-network", 6],
    ["Crimping Tool", "EQ-CRIM-01", "cat-tools", 10],
    ["Cable Tester", "EQ-TEST-01", "cat-tools", 7],
    ["Multimeter", "EQ-MULT-01", "cat-tools", 5],
  ].map(([name, code, categoryId, total], index) => ({
    id: `eq-${index + 1}`,
    name: String(name),
    code: String(code),
    categoryId: String(categoryId),
    total: Number(total),
    available: Number(total),
  })),
  requests: [],
  notifications: [],
};

function readStore(): Store {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : initialStore;
  } catch {
    return initialStore;
  }
}

function id(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

const today = () => new Date().toISOString().slice(0, 10);
const passwordError = (password: string) =>
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/.test(password)
    ? ""
    : "Use 8+ characters with uppercase, lowercase, number and symbol.";

function Icon({
  name,
  className = "h-5 w-5",
}: {
  name: string;
  className?: string;
}) {
  const paths: Record<string, ReactNode> = {
    dashboard: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </>
    ),
    equipment: (
      <>
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="M3 9h18M8 4v5" />
      </>
    ),
    users: (
      <>
        <circle cx="9" cy="8" r="4" />
        <path d="M2 21a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 8M18 15a6 6 0 0 1 4 6" />
      </>
    ),
    categories: (
      <>
        <path d="M3 6h7l2 3h9v10H3z" />
        <path d="M3 6V4h7l2 2" />
      </>
    ),
    requests: (
      <>
        <path d="M6 3h12v18H6z" />
        <path d="M9 7h6M9 11h6M9 15h4" />
      </>
    ),
    reports: (
      <>
        <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
      </>
    ),
    bell: (
      <>
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
        <path d="M10 21h4" />
      </>
    ),
    logout: (
      <>
        <path d="M10 17l5-5-5-5M15 12H3" />
        <path d="M14 3h7v18h-7" />
      </>
    ),
    plus: <path d="M12 5v14M5 12h14" />,
    edit: (
      <>
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z" />
      </>
    ),
    trash: (
      <>
        <path d="M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15" />
        <path d="M10 11v5M14 11v5" />
      </>
    ),
    close: <path d="M6 6l12 12M18 6L6 18" />,
    menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  };
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-slate-700">
        {label}
      </span>
      {children}
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  );
}

function Auth({
  store,
  updateStore,
  onLogin,
}: {
  store: Store;
  updateStore: (store: Store) => void;
  onLogin: (user: User) => void;
}) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    regNo: "",
    email: "",
    password: "",
    confirm: "",
  });
  const set = (key: string, value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  function submitLogin(event: FormEvent) {
    event.preventDefault();
    setError("");
    const user = store.users.find(
      (item) =>
        item.email.toLowerCase() === form.email.trim().toLowerCase() &&
        item.password === form.password,
    );
    if (!form.email.trim() || !form.password) {
      setError("Email and password are required.");
    } else if (!user) {
      setError("The email or password is incorrect.");
    } else {
      onLogin(user);
    }
  }

  function submitRegistration(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (
      !form.name.trim() ||
      !form.regNo.trim() ||
      !form.email.trim() ||
      !form.password ||
      !form.confirm
    ) {
      setError("Complete every required field.");
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(form.email)) {
      setError("Enter a valid email address.");
      return;
    }
    if (
      store.users.some(
        (user) => user.email.toLowerCase() === form.email.trim().toLowerCase(),
      )
    ) {
      setError("An account with this email already exists.");
      return;
    }
    if (
      store.users.some(
        (user) => user.regNo.toLowerCase() === form.regNo.trim().toLowerCase(),
      )
    ) {
      setError("This registration number is already in use.");
      return;
    }
    const strengthError = passwordError(form.password);
    if (strengthError) {
      setError(strengthError);
      return;
    }
    if (form.password !== form.confirm) {
      setError("Passwords do not match.");
      return;
    }
    const user: User = {
      id: id("user"),
      name: form.name.trim(),
      regNo: form.regNo.trim(),
      email: form.email.trim().toLowerCase(),
      password: form.password,
      role: "Borrower",
    };
    updateStore({ ...store, users: [...store.users, user] });
    onLogin(user);
  }

  return (
    <main className="auth-shell min-h-screen px-4 py-8 sm:px-6">
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-6xl items-center justify-center">
        <section className="grid w-full overflow-hidden rounded-[28px] bg-white shadow-2xl shadow-slate-950/20 lg:grid-cols-[1.05fr_.95fr]">
          <div className="hidden min-h-[650px] flex-col justify-between bg-[#102f32] p-12 text-white lg:flex">
            <div>
              <div className="mb-16 flex items-center gap-3">
                <div
                  className="grid h-11 w-11 place-items-center rounded-xl text-[#102f32]"
                  style={{ backgroundColor: lime }}
                >
                  <Icon name="equipment" />
                </div>
                <div>
                  <p className="font-bold">ICT Labs</p>
                  <p className="text-xs text-white/60">Equipment services</p>
                </div>
              </div>
              <p className="mb-4 text-sm font-bold uppercase tracking-[0.25em] text-[#d1e511]">
                Manage. Borrow. Return.
              </p>
              <h1 className="max-w-lg text-5xl font-bold leading-[1.08]">
                Equipment Borrowing System for ICT Labs
              </h1>
              <p className="mt-6 max-w-md text-lg leading-8 text-white/65">
                A reliable way to request, track and return shared laboratory
                equipment.
              </p>
            </div>
            <p className="text-sm text-white/55">Designed by 26RP00999</p>
          </div>
          <div className="flex min-h-[650px] flex-col p-6 sm:p-10 lg:p-14">
            <div className="mb-10 flex items-center gap-3 lg:hidden">
              <div
                className="grid h-10 w-10 place-items-center rounded-xl text-[#102f32]"
                style={{ backgroundColor: lime }}
              >
                <Icon name="equipment" />
              </div>
              <p className="font-bold text-[#102f32]">ICT Labs</p>
            </div>
            <div className="my-auto">
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#527074]">
                {mode === "login" ? "Welcome back" : "Borrower access"}
              </p>
              <h2 className="mt-2 text-3xl font-bold text-slate-950">
                {mode === "login" ? "Sign in to your portal" : "Create an account"}
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                {mode === "login"
                  ? "Use your registered credentials to continue."
                  : "Register to request available lab equipment."}
              </p>
              <form
                className="mt-8 space-y-4"
                onSubmit={mode === "login" ? submitLogin : submitRegistration}
              >
                {mode === "register" && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Full name *">
                      <input
                        className="input"
                        value={form.name}
                        onChange={(e) => set("name", e.target.value)}
                        autoComplete="name"
                      />
                    </Field>
                    <Field label="Registration number *">
                      <input
                        className="input"
                        value={form.regNo}
                        onChange={(e) => set("regNo", e.target.value)}
                      />
                    </Field>
                  </div>
                )}
                <Field label="Email address *">
                  <input
                    className="input"
                    type="email"
                    value={form.email}
                    onChange={(e) => set("email", e.target.value)}
                    autoComplete="email"
                  />
                </Field>
                <Field label="Password *">
                  <input
                    className="input"
                    type="password"
                    value={form.password}
                    onChange={(e) => set("password", e.target.value)}
                    autoComplete={mode === "login" ? "current-password" : "new-password"}
                  />
                </Field>
                {mode === "register" && (
                  <Field label="Confirm password *">
                    <input
                      className="input"
                      type="password"
                      value={form.confirm}
                      onChange={(e) => set("confirm", e.target.value)}
                      autoComplete="new-password"
                    />
                  </Field>
                )}
                {error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                  >
                    {error}
                  </div>
                )}
                <button className="primary-button w-full" type="submit">
                  {mode === "login" ? "Sign in" : "Register"}
                </button>
              </form>
              <div className="mt-6 flex items-center justify-center gap-2 text-sm text-slate-600">
                <span>
                  {mode === "login" ? "New borrower?" : "Already registered?"}
                </span>
                <button
                  className="font-bold text-[#304d50] underline decoration-[#d1e511] decoration-2 underline-offset-4"
                  onClick={() => {
                    setMode(mode === "login" ? "register" : "login");
                    setError("");
                    setForm({
                      name: "",
                      regNo: "",
                      email: "",
                      password: "",
                      confirm: "",
                    });
                  }}
                  type="button"
                >
                  {mode === "login" ? "Register" : "Sign in"}
                </button>
              </div>
            </div>
            <p className="mt-10 text-center text-sm text-slate-500">
              Need assistance? Contact ICT support:{" "}
              <a className="font-bold text-[#304d50]" href="tel:0787671887">
                0787671887
              </a>
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}

function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4 backdrop-blur-sm">
      <section
        aria-modal="true"
        role="dialog"
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
      >
        <div className="sticky top-0 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-5">
          <h3 className="text-xl font-bold text-slate-950">{title}</h3>
          <button
            aria-label="Close"
            className="icon-button"
            onClick={onClose}
            type="button"
          >
            <Icon name="close" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </section>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 px-6 py-14 text-center text-sm text-slate-500">
      {text}
    </div>
  );
}

function Badge({ status }: { status: string }) {
  const tone =
    status === "Approved" || status === "Available" || status === "Returned"
      ? "bg-emerald-50 text-emerald-700"
      : status === "Rejected" || status === "Unavailable"
        ? "bg-red-50 text-red-700"
        : "bg-amber-50 text-amber-700";
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${tone}`}>
      {status}
    </span>
  );
}

function Dashboard({
  user,
  store,
  active,
}: {
  user: User;
  store: Store;
  active: (page: string) => void;
}) {
  const ownRequests = store.requests.filter((request) => request.userId === user.id);
  const stats =
    user.role === "Borrower"
      ? [
          ["Available equipment", store.equipment.filter((item) => item.available > 0).length, "equipment"],
          ["My pending requests", ownRequests.filter((item) => item.status === "Pending").length, "requests"],
          ["Items on loan", ownRequests.filter((item) => item.status === "Approved").length, "equipment"],
          ["Completed returns", ownRequests.filter((item) => item.status === "Returned").length, "reports"],
        ]
      : [
          ["Registered users", store.users.length, "users"],
          ["Equipment types", store.equipment.length, "equipment"],
          ["Pending requests", store.requests.filter((item) => item.status === "Pending").length, "requests"],
          ["Items on loan", store.requests.filter((item) => item.status === "Approved").length, "reports"],
        ];
  const recent =
    user.role === "Borrower"
      ? ownRequests.slice(-5).reverse()
      : store.requests.slice(-5).reverse();
  return (
    <div className="space-y-7">
      <section className="overflow-hidden rounded-3xl bg-[#102f32] p-7 text-white sm:p-9">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#d1e511]">
          {user.role} portal
        </p>
        <h2 className="mt-2 text-3xl font-bold">Welcome, {user.name.split(" ")[0]}</h2>
        <p className="mt-2 max-w-xl text-white/65">
          {user.role === "Borrower"
            ? "Find available equipment and keep track of your requests."
            : "Monitor laboratory equipment, requests and user activity."}
        </p>
        {user.role === "Borrower" && (
          <button
            className="mt-6 rounded-xl px-5 py-3 text-sm font-bold text-[#102f32]"
            style={{ backgroundColor: lime }}
            onClick={() => active("Equipment")}
          >
            Browse equipment
          </button>
        )}
      </section>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(([label, value, icon]) => (
          <article className="card p-5" key={String(label)}>
            <div className="mb-5 flex items-start justify-between">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#eef2d2] text-[#304d50]">
                <Icon name={String(icon)} />
              </div>
            </div>
            <p className="text-3xl font-bold text-slate-950">{value}</p>
            <p className="mt-1 text-sm text-slate-500">{label}</p>
          </article>
        ))}
      </div>
      <section className="card p-5 sm:p-6">
        <div className="mb-5 flex items-center justify-between">
          <h3 className="text-lg font-bold text-slate-950">Recent requests</h3>
          <button
            className="text-sm font-bold text-[#304d50]"
            onClick={() => active(user.role === "Borrower" ? "My requests" : "Requests")}
          >
            View all
          </button>
        </div>
        {recent.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Equipment</th>
                  <th>Borrower</th>
                  <th>Return date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((request) => (
                  <tr key={request.id}>
                    <td>{store.equipment.find((item) => item.id === request.equipmentId)?.name}</td>
                    <td>{store.users.find((item) => item.id === request.userId)?.name}</td>
                    <td>{request.returnDate}</td>
                    <td><Badge status={request.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty text="No borrowing requests yet." />
        )}
      </section>
    </div>
  );
}

function EquipmentView({
  user,
  store,
  updateStore,
}: {
  user: User;
  store: Store;
  updateStore: (store: Store) => void;
}) {
  const [selected, setSelected] = useState<Equipment | null>(null);
  const [editing, setEditing] = useState<Equipment | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", code: "", categoryId: "", total: "1" });
  const [requestForm, setRequestForm] = useState({
    quantity: "1",
    borrowDate: today(),
    returnDate: "",
    purpose: "",
  });

  function openEquipment(item?: Equipment) {
    setEditing(item || null);
    setForm(
      item
        ? {
            name: item.name,
            code: item.code,
            categoryId: item.categoryId,
            total: String(item.total),
          }
        : { name: "", code: "", categoryId: store.categories[0]?.id || "", total: "1" },
    );
    setError("");
    setShowForm(true);
  }

  function saveEquipment(event: FormEvent) {
    event.preventDefault();
    const total = Number(form.total);
    if (!form.name.trim() || !form.code.trim() || !form.categoryId || !form.total) {
      setError("Complete every required field.");
      return;
    }
    if (!Number.isInteger(total) || total < 1) {
      setError("Quantity must be a whole number of at least 1.");
      return;
    }
    if (
      store.equipment.some(
        (item) =>
          item.code.toLowerCase() === form.code.trim().toLowerCase() &&
          item.id !== editing?.id,
      )
    ) {
      setError("Equipment code must be unique.");
      return;
    }
    if (editing && total < editing.total - editing.available) {
      setError(
        `Quantity cannot be below ${editing.total - editing.available}; those items are on loan.`,
      );
      return;
    }
    const next = editing
      ? store.equipment.map((item) => {
          if (item.id !== editing.id) return item;
          const onLoan = item.total - item.available;
          return {
            ...item,
            name: form.name.trim(),
            code: form.code.trim().toUpperCase(),
            categoryId: form.categoryId,
            total,
            available: total - onLoan,
          };
        })
      : [
          ...store.equipment,
          {
            id: id("eq"),
            name: form.name.trim(),
            code: form.code.trim().toUpperCase(),
            categoryId: form.categoryId,
            total,
            available: total,
          },
        ];
    updateStore({ ...store, equipment: next });
    setShowForm(false);
  }

  function removeEquipment(item: Equipment) {
    if (store.requests.some((request) => request.equipmentId === item.id)) {
      alert("This equipment is linked to a borrowing record and cannot be deleted.");
      return;
    }
    if (confirm(`Delete ${item.name}? This action cannot be undone.`)) {
      updateStore({
        ...store,
        equipment: store.equipment.filter((equipment) => equipment.id !== item.id),
      });
    }
  }

  function submitRequest(event: FormEvent) {
    event.preventDefault();
    if (!selected) return;
    const quantity = Number(requestForm.quantity);
    if (
      !requestForm.quantity ||
      !requestForm.borrowDate ||
      !requestForm.returnDate ||
      !requestForm.purpose.trim()
    ) {
      setError("Complete every required field.");
      return;
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > selected.available) {
      setError(`Choose between 1 and ${selected.available} available items.`);
      return;
    }
    if (requestForm.borrowDate < today()) {
      setError("Borrow date cannot be in the past.");
      return;
    }
    if (requestForm.returnDate <= requestForm.borrowDate) {
      setError("Return date must be after the borrow date.");
      return;
    }
    const request: BorrowRequest = {
      id: id("request"),
      userId: user.id,
      equipmentId: selected.id,
      quantity,
      borrowDate: requestForm.borrowDate,
      returnDate: requestForm.returnDate,
      purpose: requestForm.purpose.trim(),
      status: "Pending",
      createdAt: new Date().toISOString(),
    };
    const staffNotices = store.users
      .filter((item) => item.role !== "Borrower")
      .map((item) => ({
        id: id("notice"),
        userId: item.id,
        title: "New borrowing request",
        body: `${user.name} requested ${quantity} × ${selected.name}.`,
        read: false,
        createdAt: new Date().toISOString(),
      }));
    updateStore({
      ...store,
      requests: [...store.requests, request],
      notifications: [...store.notifications, ...staffNotices],
    });
    setSelected(null);
    setError("");
  }

  return (
    <div>
      <div className="page-heading">
        <div>
          <h2>Equipment</h2>
          <p>
            {user.role === "Borrower"
              ? "Request equipment that is currently available."
              : "Manage laboratory equipment and stock levels."}
          </p>
        </div>
        {user.role === "Administrator" && (
          <button className="primary-button" onClick={() => openEquipment()}>
            <Icon name="plus" /> Add equipment
          </button>
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {store.equipment.map((item) => {
          const category = store.categories.find((cat) => cat.id === item.categoryId);
          return (
            <article className="card flex flex-col p-5" key={item.id}>
              <div className="flex items-start justify-between gap-4">
                <div className="grid h-12 w-12 place-items-center rounded-xl bg-[#eef2d2] text-[#304d50]">
                  <Icon name="equipment" className="h-6 w-6" />
                </div>
                <Badge status={item.available > 0 ? "Available" : "Unavailable"} />
              </div>
              <h3 className="mt-5 text-lg font-bold text-slate-950">{item.name}</h3>
              <p className="mt-1 text-sm text-slate-500">{category?.name} · {item.code}</p>
              <div className="my-5 flex items-end justify-between border-y border-slate-100 py-4">
                <span className="text-sm text-slate-500">Available</span>
                <span className="text-2xl font-bold text-slate-950">
                  {item.available}<small className="text-sm font-medium text-slate-400"> / {item.total}</small>
                </span>
              </div>
              {user.role === "Borrower" ? (
                <button
                  className="secondary-button mt-auto"
                  disabled={item.available === 0}
                  onClick={() => {
                    setSelected(item);
                    setError("");
                  }}
                >
                  Request equipment
                </button>
              ) : user.role === "Administrator" ? (
                <div className="mt-auto flex gap-2">
                  <button className="secondary-button flex-1" onClick={() => openEquipment(item)}>
                    <Icon name="edit" /> Edit
                  </button>
                  <button className="danger-button" aria-label={`Delete ${item.name}`} onClick={() => removeEquipment(item)}>
                    <Icon name="trash" />
                  </button>
                </div>
              ) : null}
            </article>
          );
        })}
      </div>
      {selected && (
        <Modal title={`Request ${selected.name}`} onClose={() => setSelected(null)}>
          <form className="space-y-4" onSubmit={submitRequest}>
            <Field label={`Quantity * (${selected.available} available)`}>
              <input className="input" min="1" max={selected.available} type="number" value={requestForm.quantity} onChange={(e) => setRequestForm({ ...requestForm, quantity: e.target.value })} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Borrow date *">
                <input className="input" min={today()} type="date" value={requestForm.borrowDate} onChange={(e) => setRequestForm({ ...requestForm, borrowDate: e.target.value })} />
              </Field>
              <Field label="Expected return *">
                <input className="input" min={requestForm.borrowDate || today()} type="date" value={requestForm.returnDate} onChange={(e) => setRequestForm({ ...requestForm, returnDate: e.target.value })} />
              </Field>
            </div>
            <Field label="Purpose *">
              <textarea className="input min-h-24 resize-y" value={requestForm.purpose} onChange={(e) => setRequestForm({ ...requestForm, purpose: e.target.value })} />
            </Field>
            {error && <p className="form-error">{error}</p>}
            <button className="primary-button w-full" type="submit">Submit request</button>
          </form>
        </Modal>
      )}
      {showForm && (
        <Modal title={editing ? "Edit equipment" : "Add equipment"} onClose={() => setShowForm(false)}>
          <form className="space-y-4" onSubmit={saveEquipment}>
            <Field label="Equipment name *"><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="Unique code *"><input className="input" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /></Field>
            <Field label="Category *">
              <select className="input" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
                {store.categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
              </select>
            </Field>
            <Field label="Total quantity *"><input className="input" min="1" type="number" value={form.total} onChange={(e) => setForm({ ...form, total: e.target.value })} /></Field>
            {error && <p className="form-error">{error}</p>}
            <button className="primary-button w-full" type="submit">Save equipment</button>
          </form>
        </Modal>
      )}
    </div>
  );
}

function RequestsView({
  user,
  store,
  updateStore,
}: {
  user: User;
  store: Store;
  updateStore: (store: Store) => void;
}) {
  const requests = user.role === "Borrower"
    ? store.requests.filter((request) => request.userId === user.id)
    : store.requests;
  const [action, setAction] = useState<{ request: BorrowRequest; type: "reject" | "return" } | null>(null);
  const [detail, setDetail] = useState("");
  const [error, setError] = useState("");

  function notifyBorrower(request: BorrowRequest, title: string, body: string, next: Store) {
    return {
      ...next,
      notifications: [
        ...next.notifications,
        { id: id("notice"), userId: request.userId, title, body, read: false, createdAt: new Date().toISOString() },
      ],
    };
  }

  function approve(request: BorrowRequest) {
    const item = store.equipment.find((equipment) => equipment.id === request.equipmentId);
    if (!item || item.available < request.quantity) {
      alert("This request cannot be approved because the requested quantity is no longer available.");
      return;
    }
    if (!confirm(`Approve this request for ${request.quantity} × ${item.name}?`)) return;
    const next = {
      ...store,
      requests: store.requests.map((entry) => entry.id === request.id ? { ...entry, status: "Approved" as const } : entry),
      equipment: store.equipment.map((entry) => entry.id === item.id ? { ...entry, available: entry.available - request.quantity } : entry),
    };
    updateStore(notifyBorrower(request, "Request approved", `Your request for ${item.name} was approved.`, next));
  }

  function submitAction(event: FormEvent) {
    event.preventDefault();
    if (!action || !detail.trim()) {
      setError(action?.type === "reject" ? "A rejection reason is required." : "Return condition is required.");
      return;
    }
    const item = store.equipment.find((equipment) => equipment.id === action.request.equipmentId);
    const status = action.type === "reject" ? "Rejected" : "Returned";
    let next: Store = {
      ...store,
      requests: store.requests.map((entry) => entry.id === action.request.id ? {
        ...entry,
        status,
        ...(action.type === "reject" ? { rejectionReason: detail.trim() } : { returnCondition: detail.trim() }),
      } : entry),
      equipment: action.type === "return"
        ? store.equipment.map((entry) => entry.id === action.request.equipmentId ? { ...entry, available: Math.min(entry.total, entry.available + action.request.quantity) } : entry)
        : store.equipment,
    };
    next = notifyBorrower(
      action.request,
      action.type === "reject" ? "Request rejected" : "Return recorded",
      action.type === "reject" ? `Reason: ${detail.trim()}` : `${item?.name} returned in ${detail.trim()} condition.`,
      next,
    );
    updateStore(next);
    setAction(null);
    setDetail("");
    setError("");
  }

  return (
    <div>
      <div className="page-heading">
        <div>
          <h2>{user.role === "Borrower" ? "My requests" : "Borrowing requests"}</h2>
          <p>{user.role === "Borrower" ? "Track approvals, loans and completed returns." : "Review requests and record equipment returns."}</p>
        </div>
      </div>
      <section className="card p-4 sm:p-6">
        {requests.length ? (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Borrower</th><th>Equipment</th><th>Dates</th><th>Qty</th><th>Status</th><th>Details</th>{user.role !== "Borrower" && <th>Actions</th>}</tr></thead>
              <tbody>
                {requests.slice().reverse().map((request) => {
                  const item = store.equipment.find((equipment) => equipment.id === request.equipmentId);
                  const borrower = store.users.find((entry) => entry.id === request.userId);
                  return (
                    <tr key={request.id}>
                      <td><span className="font-semibold">{borrower?.name}</span><br /><span className="text-xs text-slate-400">{borrower?.regNo}</span></td>
                      <td>{item?.name}</td>
                      <td><span className="whitespace-nowrap">{request.borrowDate}</span><br /><span className="whitespace-nowrap text-xs text-slate-400">to {request.returnDate}</span></td>
                      <td>{request.quantity}</td>
                      <td><Badge status={request.status} /></td>
                      <td className="max-w-56 text-xs text-slate-500">{request.rejectionReason ? `Rejected: ${request.rejectionReason}` : request.returnCondition ? `Returned: ${request.returnCondition}` : request.purpose}</td>
                      {user.role !== "Borrower" && (
                        <td>
                          <div className="flex min-w-max gap-2">
                            {request.status === "Pending" && <>
                              <button className="small-button bg-emerald-50 text-emerald-700" onClick={() => approve(request)}>Approve</button>
                              <button className="small-button bg-red-50 text-red-700" onClick={() => { setAction({ request, type: "reject" }); setError(""); }}>Reject</button>
                            </>}
                            {request.status === "Approved" && <button className="small-button bg-[#eef2d2] text-[#304d50]" onClick={() => { setAction({ request, type: "return" }); setError(""); }}>Record return</button>}
                            {!["Pending", "Approved"].includes(request.status) && <span className="text-xs text-slate-400">Complete</span>}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : <Empty text="No borrowing requests to display." />}
      </section>
      {action && (
        <Modal title={action.type === "reject" ? "Reject request" : "Record return"} onClose={() => setAction(null)}>
          <form className="space-y-4" onSubmit={submitAction}>
            <Field label={action.type === "reject" ? "Rejection reason *" : "Return condition *"}>
              {action.type === "return" ? (
                <select className="input" value={detail} onChange={(e) => setDetail(e.target.value)}>
                  <option value="">Select condition</option><option>Good</option><option>Damaged</option><option>Needs maintenance</option>
                </select>
              ) : <textarea className="input min-h-28" value={detail} onChange={(e) => setDetail(e.target.value)} />}
            </Field>
            {error && <p className="form-error">{error}</p>}
            <button className="primary-button w-full" type="submit">Confirm</button>
          </form>
        </Modal>
      )}
    </div>
  );
}

function UsersView({ store, updateStore }: { store: Store; updateStore: (store: Store) => void }) {
  const [editing, setEditing] = useState<User | null>(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", regNo: "", email: "", password: "", role: "Borrower" as Role });
  function show(user?: User) {
    setEditing(user || null);
    setForm(user ? { name: user.name, regNo: user.regNo, email: user.email, password: "", role: user.role } : { name: "", regNo: "", email: "", password: "", role: "Borrower" });
    setError("");
    setOpen(true);
  }
  function save(event: FormEvent) {
    event.preventDefault();
    if (!form.name.trim() || !form.regNo.trim() || !form.email.trim() || (!editing && !form.password)) return setError("Complete every required field.");
    if (!/^\S+@\S+\.\S+$/.test(form.email)) return setError("Enter a valid email address.");
    if (store.users.some((item) => item.email.toLowerCase() === form.email.trim().toLowerCase() && item.id !== editing?.id)) return setError("Email must be unique.");
    if (store.users.some((item) => item.regNo.toLowerCase() === form.regNo.trim().toLowerCase() && item.id !== editing?.id)) return setError("Registration number must be unique.");
    if (form.password && passwordError(form.password)) return setError(passwordError(form.password));
    const next: User = { id: editing?.id || id("user"), name: form.name.trim(), regNo: form.regNo.trim(), email: form.email.trim().toLowerCase(), password: form.password || editing?.password || "", role: form.role };
    updateStore({ ...store, users: editing ? store.users.map((item) => item.id === editing.id ? next : item) : [...store.users, next] });
    setOpen(false);
  }
  function remove(user: User) {
    if (store.requests.some((request) => request.userId === user.id)) return alert("This user is linked to borrowing records and cannot be deleted.");
    if (user.id === "u-admin") return alert("The primary administrator account cannot be deleted.");
    if (confirm(`Delete ${user.name}? This action cannot be undone.`)) updateStore({ ...store, users: store.users.filter((item) => item.id !== user.id), notifications: store.notifications.filter((notice) => notice.userId !== user.id) });
  }
  return (
    <div>
      <div className="page-heading"><div><h2>Users</h2><p>Add and maintain portal access for borrowers and staff.</p></div><button className="primary-button" onClick={() => show()}><Icon name="plus" /> Add user</button></div>
      <section className="card p-4 sm:p-6"><div className="table-wrap"><table><thead><tr><th>Name</th><th>Registration no.</th><th>Email</th><th>Role</th><th>Actions</th></tr></thead><tbody>
        {store.users.map((item) => <tr key={item.id}><td className="font-semibold">{item.name}</td><td>{item.regNo}</td><td>{item.email}</td><td>{item.role}</td><td><div className="flex gap-2"><button className="icon-button" aria-label={`Edit ${item.name}`} onClick={() => show(item)}><Icon name="edit" /></button><button className="icon-button text-red-600" aria-label={`Delete ${item.name}`} onClick={() => remove(item)}><Icon name="trash" /></button></div></td></tr>)}
      </tbody></table></div></section>
      {open && <Modal title={editing ? "Edit user" : "Add user"} onClose={() => setOpen(false)}><form className="space-y-4" onSubmit={save}>
        <Field label="Full name *"><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
        <Field label="Registration number *"><input className="input" value={form.regNo} onChange={(e) => setForm({ ...form, regNo: e.target.value })} /></Field>
        <Field label="Email *"><input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
        <Field label={editing ? "New password (leave blank to keep current)" : "Password *"}><input className="input" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></Field>
        <Field label="Role *"><select className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}><option>Borrower</option><option>Technician</option><option>Administrator</option></select></Field>
        {error && <p className="form-error">{error}</p>}<button className="primary-button w-full" type="submit">Save user</button>
      </form></Modal>}
    </div>
  );
}

function CategoriesView({ store, updateStore }: { store: Store; updateStore: (store: Store) => void }) {
  const [editing, setEditing] = useState<Category | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", code: "" });
  const [error, setError] = useState("");
  function show(category?: Category) { setEditing(category || null); setForm(category ? { name: category.name, code: category.code } : { name: "", code: "" }); setError(""); setOpen(true); }
  function save(event: FormEvent) {
    event.preventDefault();
    if (!form.name.trim() || !form.code.trim()) return setError("Name and code are required.");
    if (store.categories.some((item) => item.code.toLowerCase() === form.code.trim().toLowerCase() && item.id !== editing?.id)) return setError("Category code must be unique.");
    const category = { id: editing?.id || id("cat"), name: form.name.trim(), code: form.code.trim().toUpperCase() };
    updateStore({ ...store, categories: editing ? store.categories.map((item) => item.id === editing.id ? category : item) : [...store.categories, category] });
    setOpen(false);
  }
  function remove(category: Category) {
    if (store.equipment.some((item) => item.categoryId === category.id)) return alert("This category contains equipment and cannot be deleted.");
    if (confirm(`Delete ${category.name}? This action cannot be undone.`)) updateStore({ ...store, categories: store.categories.filter((item) => item.id !== category.id) });
  }
  return <div>
    <div className="page-heading"><div><h2>Categories</h2><p>Organise equipment into clear laboratory categories.</p></div><button className="primary-button" onClick={() => show()}><Icon name="plus" /> Add category</button></div>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{store.categories.map((category) => <article className="card p-5" key={category.id}><div className="flex items-start justify-between"><div className="grid h-11 w-11 place-items-center rounded-xl bg-[#eef2d2] text-[#304d50]"><Icon name="categories" /></div><span className="rounded-lg bg-slate-100 px-2 py-1 text-xs font-bold text-slate-500">{category.code}</span></div><h3 className="mt-5 font-bold text-slate-950">{category.name}</h3><p className="mt-1 text-sm text-slate-500">{store.equipment.filter((item) => item.categoryId === category.id).length} equipment types</p><div className="mt-5 flex gap-2 border-t border-slate-100 pt-4"><button className="secondary-button flex-1" onClick={() => show(category)}><Icon name="edit" /> Edit</button><button className="danger-button" onClick={() => remove(category)}><Icon name="trash" /></button></div></article>)}</div>
    {open && <Modal title={editing ? "Edit category" : "Add category"} onClose={() => setOpen(false)}><form className="space-y-4" onSubmit={save}><Field label="Category name *"><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field><Field label="Unique code *"><input className="input" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /></Field>{error && <p className="form-error">{error}</p>}<button className="primary-button w-full">Save category</button></form></Modal>}
  </div>;
}

function Reports({ store }: { store: Store }) {
  const totals = [
    ["Total requests", store.requests.length],
    ["Approved", store.requests.filter((item) => item.status === "Approved").length],
    ["Returned", store.requests.filter((item) => item.status === "Returned").length],
    ["Rejected", store.requests.filter((item) => item.status === "Rejected").length],
  ];
  return <div><div className="page-heading"><div><h2>Reports</h2><p>Current borrowing activity and inventory summary.</p></div></div><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{totals.map(([label, value]) => <article className="card p-6" key={String(label)}><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-3xl font-bold text-slate-950">{value}</p></article>)}</div><section className="card mt-6 p-6"><h3 className="text-lg font-bold">Inventory overview</h3><div className="mt-5 space-y-4">{store.equipment.map((item) => <div key={item.id}><div className="mb-2 flex justify-between text-sm"><span className="font-semibold">{item.name}</span><span className="text-slate-500">{item.available} of {item.total} available</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-[#304d50]" style={{ width: `${item.total ? (item.available / item.total) * 100 : 0}%` }} /></div></div>)}</div></section></div>;
}

function Portal({
  currentUser,
  store,
  updateStore,
  onLogout,
}: {
  currentUser: User;
  store: Store;
  updateStore: (store: Store) => void;
  onLogout: () => void;
}) {
  const user = store.users.find((item) => item.id === currentUser.id) || currentUser;
  const nav = user.role === "Administrator"
    ? [["Dashboard", "dashboard"], ["Equipment", "equipment"], ["Categories", "categories"], ["Users", "users"], ["Requests", "requests"], ["Reports", "reports"]]
    : user.role === "Technician"
      ? [["Dashboard", "dashboard"], ["Equipment", "equipment"], ["Requests", "requests"], ["Reports", "reports"]]
      : [["Dashboard", "dashboard"], ["Equipment", "equipment"], ["My requests", "requests"]];
  const [active, setActive] = useState("Dashboard");
  const [mobileNav, setMobileNav] = useState(false);
  const [noticesOpen, setNoticesOpen] = useState(false);
  const notices = store.notifications.filter((notice) => notice.userId === user.id).slice().reverse();
  const unread = notices.filter((notice) => !notice.read).length;
  function markAllRead() {
    updateStore({ ...store, notifications: store.notifications.map((notice) => notice.userId === user.id ? { ...notice, read: true } : notice) });
  }
  const content =
    active === "Dashboard" ? <Dashboard user={user} store={store} active={setActive} />
    : active === "Equipment" ? <EquipmentView user={user} store={store} updateStore={updateStore} />
    : active === "Users" ? <UsersView store={store} updateStore={updateStore} />
    : active === "Categories" ? <CategoriesView store={store} updateStore={updateStore} />
    : active === "Reports" ? <Reports store={store} />
    : <RequestsView user={user} store={store} updateStore={updateStore} />;
  return (
    <div className="min-h-screen bg-[#f4f6f2]">
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-72 transform flex-col bg-[#102f32] text-white transition-transform lg:translate-x-0 ${mobileNav ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex h-20 items-center gap-3 border-b border-white/10 px-6">
          <div className="grid h-10 w-10 place-items-center rounded-xl text-[#102f32]" style={{ backgroundColor: lime }}><Icon name="equipment" /></div>
          <div><p className="font-bold">ICT Labs</p><p className="text-xs text-white/50">Equipment services</p></div>
          <button className="ml-auto lg:hidden" onClick={() => setMobileNav(false)} aria-label="Close navigation"><Icon name="close" /></button>
        </div>
        <nav className="flex-1 space-y-1 p-4">
          <p className="px-3 pb-3 pt-2 text-[11px] font-bold uppercase tracking-[0.2em] text-white/35">Portal menu</p>
          {nav.map(([label, icon]) => <button key={label} onClick={() => { setActive(label); setMobileNav(false); }} className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-semibold transition ${active === label ? "bg-white text-[#102f32]" : "text-white/70 hover:bg-white/10 hover:text-white"}`}><Icon name={icon} />{label}</button>)}
        </nav>
        <div className="border-t border-white/10 p-5"><p className="text-sm font-bold">{user.name}</p><p className="mt-0.5 text-xs text-white/45">{user.role}</p><p className="mt-5 text-xs text-white/45">Designed by 26RP00999</p></div>
      </aside>
      {mobileNav && <button aria-label="Close navigation overlay" className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden" onClick={() => setMobileNav(false)} />}
      <div className="lg:pl-72">
        <header className="sticky top-0 z-20 flex h-20 items-center border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-7">
          <button className="icon-button mr-3 lg:hidden" onClick={() => setMobileNav(true)} aria-label="Open navigation"><Icon name="menu" /></button>
          <div><p className="text-sm font-bold text-slate-950">{active}</p><p className="hidden text-xs text-slate-400 sm:block">Equipment Borrowing System</p></div>
          <div className="relative ml-auto">
            <button className="icon-button relative mr-2" aria-label={`Notifications, ${unread} unread`} onClick={() => setNoticesOpen(!noticesOpen)}><Icon name="bell" />{unread > 0 && <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-red-500 px-1 text-center text-[10px] font-bold leading-5 text-white">{unread}</span>}</button>
            {noticesOpen && <div className="absolute right-0 top-12 w-[min(90vw,360px)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"><div className="flex items-center justify-between border-b border-slate-100 px-4 py-3"><p className="font-bold">Notifications</p>{unread > 0 && <button className="text-xs font-bold text-[#304d50]" onClick={markAllRead}>Mark all as read</button>}</div><div className="max-h-80 overflow-y-auto">{notices.length ? notices.map((notice) => <button key={notice.id} className={`block w-full border-b border-slate-100 px-4 py-3 text-left last:border-0 ${notice.read ? "bg-white" : "bg-[#f8fae9]"}`} onClick={() => updateStore({ ...store, notifications: store.notifications.map((item) => item.id === notice.id ? { ...item, read: true } : item) })}><span className="block text-sm font-bold text-slate-800">{notice.title}</span><span className="mt-1 block text-xs leading-5 text-slate-500">{notice.body}</span></button>) : <p className="px-5 py-10 text-center text-sm text-slate-500">No notifications yet.</p>}</div></div>}
          </div>
          <button className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold text-[#102f32] sm:px-4" style={{ backgroundColor: lime }} onClick={onLogout}><Icon name="logout" className="h-4 w-4" /><span className="hidden sm:inline">Sign out</span></button>
        </header>
        <main className="min-h-[calc(100vh-5rem)] p-4 sm:p-7 lg:p-8">{content}</main>
        <footer className="border-t border-slate-200 bg-white px-5 py-5 text-center text-sm text-slate-500">Need assistance? Contact ICT support: <a className="font-bold text-[#304d50]" href="tel:0787671887">0787671887</a></footer>
      </div>
    </div>
  );
}

export default function App() {
  const [store, setStore] = useState<Store>(readStore);
  const [sessionId, setSessionId] = useState(() => localStorage.getItem(SESSION_KEY) || "");
  useEffect(() => localStorage.setItem(STORAGE_KEY, JSON.stringify(store)), [store]);
  const currentUser = useMemo(() => store.users.find((user) => user.id === sessionId) || null, [store.users, sessionId]);
  function login(user: User) { localStorage.setItem(SESSION_KEY, user.id); setSessionId(user.id); }
  function logout() { localStorage.removeItem(SESSION_KEY); setSessionId(""); }
  return currentUser
    ? <Portal currentUser={currentUser} store={store} updateStore={setStore} onLogout={logout} />
    : <Auth store={store} updateStore={setStore} onLogin={login} />;
}
