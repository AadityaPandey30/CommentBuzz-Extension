import { useEffect, useState } from "react";
import AuthGate from "./components/AuthGate";
import AnalyzeTab from "./components/AnalyzeTab";
import SettingsTab from "./components/SettingsTab";
import { getToken, getEmail, clearSession } from "./lib/storage";
import { brainDashboardUrl } from "./lib/api";

type Tab = "analyze" | "settings";

export default function App() {
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authed, setAuthed] = useState(false);
  const [email, setEmail] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("analyze");

  useEffect(() => {
    Promise.all([getToken(), getEmail()]).then(([token, storedEmail]) => {
      setAuthed(Boolean(token));
      setEmail(storedEmail);
      setCheckingAuth(false);
    });
  }, []);

  async function handleSignOut() {
    await clearSession();
    setAuthed(false);
  }

  if (checkingAuth) {
    return <div className="p-4 text-sm text-slate-500">Loading...</div>;
  }

  if (!authed) {
    return (
      <AuthGate
        onAuthed={() => {
          getEmail().then(setEmail);
          setAuthed(true);
        }}
      />
    );
  }

  return (
    <div className="flex h-full min-h-screen flex-col">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3">
        <div>
          <h1 className="text-sm font-semibold text-slate-900">AI Comment Assistant</h1>
          {email && <p className="text-xs text-slate-400">{email}</p>}
        </div>
        <button onClick={handleSignOut} className="text-xs text-slate-400 underline underline-offset-2">
          Sign out
        </button>
      </header>

      <nav className="flex gap-1 border-b border-slate-200 bg-white px-4">
        <TabButton active={tab === "analyze"} onClick={() => setTab("analyze")}>
          Analyze
        </TabButton>
        <TabButton active={tab === "settings"} onClick={() => setTab("settings")}>
          Settings
        </TabButton>
        <a
          href={brainDashboardUrl()}
          target="_blank"
          rel="noreferrer"
          className="ml-auto flex items-center px-2 text-xs text-brand-600 underline underline-offset-2"
        >
          View Brain
        </a>
      </nav>

      <main className="flex-1 overflow-y-auto">
        {tab === "analyze" ? <AnalyzeTab /> : <SettingsTab />}
      </main>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`border-b-2 px-3 py-2 text-sm font-medium transition ${
        active ? "border-brand-600 text-brand-700" : "border-transparent text-slate-500 hover:text-slate-700"
      }`}
    >
      {children}
    </button>
  );
}
