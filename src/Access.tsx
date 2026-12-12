import { useState, useEffect, useRef } from "react";
import { motion } from "motion/react";
import {
  CheckCircle2,
  LoaderCircle,
  Users,
  KeyRound,
  Monitor,
  History,
  ChevronLeft,
  Copy,
} from "lucide-react";
import { LiderSMark } from "./components/BrandLogo";
import { requestJson } from "./lib/api";
const post = (path: string, data = {}) =>
  requestJson<{ code?: string }>("/api/" + path, {
    method: "POST",
    body: JSON.stringify(data),
  });
export const logout = () => {
  if (
    confirm(
      "Hesabdan çıxmaq istəyirsiniz?",
    )
  )
    post("logout")
      .then(() => (location.hash = ""))
      .then(() => location.reload());
};
const card =
  "rounded-3xl border border-blue-100 bg-white p-5 shadow-[0_6px_28px_#19387908] ";
const btn =
  "rounded-2xl bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-700 transition hover:bg-blue-100 active:scale-95 disabled:opacity-50 ";
const primary = btn + " !bg-[#1e5eff] !text-white";
export function Login() {
  const [digits, set] = useState(Array(6).fill("")),
    [error, err] = useState(""),
    [phase, p] = useState(0);
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  async function submit(code: string) {
    if (phase || code.length !== 6) return;
    p(1);
    err("");
    try {
      await post("login", { code });
      p(2);
      setTimeout(() => location.reload(), 750);
    } catch (e) {
      err(e instanceof Error ? e.message : "Bağlantını yoxlayın");
      set(Array(6).fill(""));
      p(0);
      setTimeout(() => refs.current[0]?.focus(), 50);
    }
  }
  function enter(i: number, v: string) {
    const a = [...digits],
      clean = v.replace(/\D/g, "").slice(0, 6);
    if (clean.length === 6) i = 0;
    a[i] = "";
    clean.split("").forEach((n, j) => {
      if (i + j < 6) a[i + j] = n;
    });
    set(a);
    err("");
    refs.current[Math.min(i + clean.length, 5)]?.select();
    if (a.every(Boolean)) void submit(a.join(""));
  }
  return (
    <main className="min-h-dvh grid place-items-center bg-[radial-gradient(ellipse_at_top,#dbeafe,#f6f9ff_65%)] px-3 text-center text-[#10234b]">
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className={card + "w-full max-w-md py-12 sm:px-10"}
      >
        <div className="flex justify-center">
          <LiderSMark size={70} />
        </div>
        <p className="mt-4 text-sm font-bold text-blue-600">Lider S Ansamblı</p>
        <h1 className="mt-7 text-3xl font-bold tracking-tight">
          {phase === 2 ? "Giriş uğurludur" : "Xoş gəlmisiniz"}
        </h1>
        <p className="mt-3 text-sm text-slate-500">
          Sizə verilən 6 rəqəmli giriş kodunu daxil edin.
        </p>
        <div className="my-7 grid grid-cols-6 gap-1.5 sm:gap-3">
          {digits.map((v, i) => (
            <motion.input
              key={i}
              ref={(el) => {
                refs.current[i] = el;
              }}
              aria-label={"Rəqəm " + (i + 1)}
              autoFocus={!i}
              autoComplete={i ? "off" : "one-time-code"}
              disabled={!!phase}
              inputMode="numeric"
              value={v}
              onFocus={(e) => e.target.select()}
              onPaste={(e) => {
                e.preventDefault();
                enter(i, e.clipboardData.getData("text"));
              }}
              onChange={(e) =>
                enter(
                  i,
                  e.target.value.length === 2
                    ? e.target.value.slice(-1)
                    : e.target.value,
                )
              }
              onKeyDown={(e) => {
                if (!v && e.key === "Backspace" && i)
                  refs.current[i - 1]?.select();
                if (e.key === "Enter") void submit(digits.join(""));
              }}
              animate={{ y: v ? -3 : 0 }}
              className="min-w-0 h-14 rounded-xl bg-blue-50/60 border border-blue-100 text-center text-2xl font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
            />
          ))}
        </div>
        {error && (
          <p role="alert" className="mb-4 text-sm text-red-600">
            {error}
          </p>
        )}
        <button
          className={primary + " flex w-full justify-center gap-2"}
          disabled={!!phase || !digits.every(Boolean)}
          onClick={() => submit(digits.join(""))}
        >
          {phase === 2 ? (
            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }}>
              <CheckCircle2 />
            </motion.span>
          ) : phase ? (
            <LoaderCircle className="animate-spin" />
          ) : (
            "Daxil ol"
          )}
        </button>
      </motion.section>
    </main>
  );
}
type Row = {
  id: number;
  name: string;
  member: number;
  actor: number;
  active: boolean;
  access_role: string;
  device: string;
  seen: string;
  created: string;
  expires: string;
  days: number;
  code?: string;
  event: string;
  status: string;
};
type Data = {
  members: Row[];
  sessions: Row[];
  invites: Row[];
  events: Row[];
  sid: number;
};
const date = (v: string) =>
  v
    ? new Date(v).toLocaleString("az-AZ", {
        dateStyle: "short",
        timeStyle: "short",
        timeZone: "Asia/Baku",
      })
    : "Hələ giriş olmayıb";
export function Admin({ back }: { back: () => void }) {
  const [data, set] = useState<Data>(),
    [tab, select] = useState(0),
    [code, show] = useState(""),
    [error, err] = useState(""),
    [busy, wait] = useState(false),
    [name, type] = useState(""),
    [copied, copy] = useState(false);
  const activeTab = useRef(tab);
  activeTab.current = tab;
  async function refresh() {
    const requested = activeTab.current;
    try {
      const result = await requestJson<Data>(requested===1?"/api/admin?codes=1":"/api/admin");
      if (activeTab.current===requested) set(result);
    } catch {
      err("Panel yüklənmədi");
    }
  }
  useEffect(() => {
    void refresh();
    const t = setInterval(refresh, 20000);
    return () => clearInterval(t);
  }, [tab]);
  async function act(action: string, id?: number, target?: number) {
    if (busy) return;
    const title = action === "edit" ? prompt("Ad və soyad", who(id!)) : name;
    if (["add", "edit"].includes(action) && !title?.trim()) return;
    if (
      !["add", "edit"].includes(action) &&
      !confirm(
        who(id!) +
          " — " +
          (action === "invite"
            ? "Yeni kod yaradılsın? Əvvəlki kod qüvvədən düşəcək."
            : "Əməliyyatı təsdiqləyirsiniz?"),
      )
    )
      return;
    wait(true);
    err("");
    try {
      const result = await post("admin", { action, id, target, name: title });
      if (result.code) {
        copy(false);
        show(result.code);
      }
      if (action === "add") type("");
      await refresh();
    } catch {
      err("Əməliyyat alınmadı. Yenidən sınayın.");
    } finally {
      wait(false);
    }
  }
  const who = (id: number) =>
    data?.members.find((m) => m.id === id)?.name || "Arxiv";
  const tabs = ["Üzvlər", "Kodlar", "Sessiyalar", "Tarixçə"];
  const icons = [Users, KeyRound, Monitor, History];
  const button = (label: string, a: string, id: number, t?: number) => (
    <button className={btn} disabled={busy} onClick={() => act(a, id, t)}>
      {label}
    </button>
  );
  return (
    <main className="min-h-dvh bg-[#f5f8fe] text-[#10234b]">
      <div className="mx-auto max-w-5xl px-4 py-7">
        <header className="flex items-center gap-3">
          <LiderSMark />
          <b className="grow">Lider S Ansamblı</b>
          <button className={btn + " flex"} onClick={back}>
            <ChevronLeft size={18} />
            Geri
          </button>
        </header>
        <h1 className="my-6 text-3xl font-bold tracking-tight">
          Admin paneli
        </h1>
        {error && (
          <p role="alert" className="text-red-600">
            {error}
          </p>
        )}
        {data && (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                "Bütün üzvlər",
                "Aktiv üzvlər",
                "Açıq sessiyalar",
                "Aktiv kodlar",
              ].map((l, i) => (
                <div
                  key={l}
                  className={card + (i === 0 ? " !bg-blue-600 text-white" : "")}
                >
                  <p className="text-sm">{l}</p>
                  <strong className="mt-2 block text-3xl">
                    {
                      [
                        data.members.length,
                        data.members.filter((m) => m.active).length,
                        data.sessions.length,
                        data.invites.filter((v) => v.status === "Aktiv")
                          .length,
                      ][i]
                    }
                  </strong>
                </div>
              ))}
            </div>
            <nav className="my-6 grid grid-cols-2 sm:grid-cols-4 gap-2">
              {tabs.map((l, i) => {
                const Icon = icons[i];
                return (
                  <button
                    key={l}
                    onClick={() => select(i)}
                    className={
                      (tab === i ? primary : btn) + " flex justify-center gap-2"
                    }
                  >
                    <Icon size={18} />
                    {l}
                  </button>
                );
              })}
            </nav>
            {!tab && (
              <form
                className="mb-4 flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  void act("add");
                }}
              >
                <input
                  className="min-w-0 flex-1 rounded-2xl bg-white border border-blue-100 px-4"
                  value={name}
                  maxLength={90}
                  required
                  placeholder="Ad və soyad"
                  onChange={(e) => type(e.target.value)}
                />
                <button disabled={busy} className={primary}>
                  Üzv əlavə et
                </button>
              </form>
            )}
            <div className="grid gap-3">
              {[data.members, data.invites, data.sessions, data.events][
                tab
              ].map((r) => (
                <motion.article
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  key={tab + "-" + r.id}
                  className={card + "min-w-0 space-y-2 text-sm text-slate-500"}
                >
                  <h2 className="font-bold text-base text-slate-900">
                    {tab ? who(r.member) : r.name}
                  </h2>
                  {!tab ? (
                    <>
                      <p>
                        {r.access_role === "admin"
                          ? "Administrator"
                          : "Musiqiçi"}{" "}
                        · {r.active ? "Aktiv" : "Deaktiv"} ·{" "}
                        {data.invites.find((v) => v.member === r.id)?.status ||
                          "Kod yoxdur"}
                      </p>
                      <p>Son fəaliyyət · {date(r.seen)}</p>
                      <div className="flex flex-wrap gap-2">
                        {r.active && button("Kod yarat", "invite", r.id)}
                        {button("Redaktə", "edit", r.id)}
                        {r.access_role !== "admin" &&
                          button(
                            r.active ? "Deaktiv et" : "Aktiv et",
                            "toggle",
                            r.id,
                          )}
                        {button("Sessiyaları bağla", "all", r.id)}
                      </div>
                    </>
                  ) : tab === 3 ? (
                    <p>
                      {r.event} · {who(r.actor)} · {date(r.created)}
                    </p>
                  ) : (
                    <>
                      {tab === 1 && r.status === "Aktiv" && (
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-blue-50 p-4 text-blue-800">
                          {r.code ? <button type="button" className="flex items-center gap-3 font-mono text-2xl font-bold tracking-widest" aria-label={r.code+" kodunu kopyala"} onClick={async()=>{
                            try {await navigator.clipboard.writeText(r.code!); copy(true); window.setTimeout(()=>copy(false),1600)}
                            catch {err("Kodu əl ilə kopyalayın.")}
                          }}>{r.code}<Copy size={17}/></button> :
                          <span>Kod növbəti girişdən sonra görünəcək.</span>}
                          <strong>{r.days} gün qalıb</strong>
                        </div>
                      )}
                      <p className="break-all">
                        {tab === 1
                          ? r.status
                          : (r.id === data.sid ? "Bu cihaz · " : "") + r.device}
                      </p>
                      <p>
                        Yaradılıb · {date(r.created)}{" "}
                        {tab === 2 && " · Son fəaliyyət " + date(r.seen)}
                      </p>
                      <p>Bitir · {date(r.expires)}</p>
                      <div className="flex gap-2">
                        {tab === 2 ? (
                          button("Bağla", "revoke", r.member, r.id)
                        ) : (
                          <>
                            {r.status === "Aktiv" &&
                              button("Ləğv et", "invalidate", r.member, r.id)}
                            {data.members.some(
                              (m) => m.id === r.member && m.active,
                            ) && button("Yeni kod", "invite", r.member)}
                          </>
                        )}
                      </div>
                    </>
                  )}
                </motion.article>
              ))}
              {![data.members, data.invites, data.sessions, data.events][tab]
                .length && <p className={card}>Hələ qeyd yoxdur.</p>}
            </div>
          </>
        )}
        {copied && !code && tab===1 && <p role="status" className="fixed bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-blue-700 px-5 py-3 text-white">Kod kopyalandı</p>}
        {code && (
          <div className="fixed inset-0 grid place-items-center bg-slate-950/40 p-4">
            <div role="dialog" className={card + "text-center"}>
              Bu kodu “Kodlar” bölməsində yenidən görə bilərsiniz. Kod 365 gün qüvvədədir.
              <b className="my-6 block text-4xl tracking-widest">{code}</b>
              <button
                className={primary}
                onClick={() =>
                  navigator.clipboard.writeText(code).then(() => copy(true))
                }
              >
                <Copy className="inline" size={16} />{" "}
                {copied ? "Kopyalandı" : "Kopyala"}
              </button>{" "}
              <button className={btn} onClick={() => show("")}>
                Bağla
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
