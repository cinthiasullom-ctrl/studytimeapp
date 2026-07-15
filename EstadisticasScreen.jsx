import React, { useEffect, useMemo, useState, useCallback } from "react";
import {
  ArrowLeft,
  ClipboardList,
  CheckCircle2,
  Clock,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Flame,
  Trophy,
  AlertTriangle,
  Plus,
  CalendarDays,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from "recharts";

/* ------------------------------------------------------------------ */
/*  StudyTime — visual tokens (kept identical to the rest of the app)  */
/* ------------------------------------------------------------------ */
const C = {
  purple: "#7B6EF6",
  purpleDark: "#6355E8",
  purpleSoft: "#B7ADFB",
  purpleTint: "#F1EEFE",
  purpleTintCard: "#F4F2FE",
  green: "#2FBE7A",
  greenTint: "#E4F8ED",
  greenSoft: "#B8ECD1",
  blue: "#3E8EF7",
  blueTint: "#EAF2FF",
  yellow: "#F5B93D",
  red: "#F1685E",
  ink: "#1F1B3A",
  inkSoft: "#6E6A85",
  inkFaint: "#A6A2BC",
  track: "#ECEAF7",
  border: "#EFEDF9",
  page: "#FAFAFD",
};

const DAY_ABBR = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const DAY_FULL = [
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
  "Domingo",
];
const MONTH_ABBR = [
  "Ene",
  "Feb",
  "Mar",
  "Abr",
  "May",
  "Jun",
  "Jul",
  "Ago",
  "Sep",
  "Oct",
  "Nov",
  "Dic",
];
const MONTH_FULL = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

/* ------------------------------------------------------------------ */
/*  date helpers                                                       */
/* ------------------------------------------------------------------ */
const iso = (d) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x.toISOString().slice(0, 10);
};
const addDays = (d, n) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};
const startOfDay = (d) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};
const mondayOf = (d) => {
  const x = startOfDay(d);
  const day = x.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  return addDays(x, diff);
};
const startOfMonth = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
const endOfMonth = (d) => new Date(d.getFullYear(), d.getMonth() + 1, 0);
const startOfYear = (d) => new Date(d.getFullYear(), 0, 1);
const endOfYear = (d) => new Date(d.getFullYear(), 11, 31);
const diffDays = (a, b) =>
  Math.round((startOfDay(b) - startOfDay(a)) / 86400000);

function rangeFor(rangeType, anchor, custom) {
  switch (rangeType) {
    case "dia":
      return [startOfDay(anchor), startOfDay(anchor)];
    case "semana": {
      const s = mondayOf(anchor);
      return [s, addDays(s, 6)];
    }
    case "mes":
      return [startOfMonth(anchor), endOfMonth(anchor)];
    case "anio":
      return [startOfYear(anchor), endOfYear(anchor)];
    case "personalizado":
      return [startOfDay(custom.start), startOfDay(custom.end)];
    default:
      return [startOfDay(anchor), startOfDay(anchor)];
  }
}

function shiftAnchor(rangeType, anchor, dir) {
  switch (rangeType) {
    case "dia":
      return addDays(anchor, dir * 1);
    case "semana":
      return addDays(anchor, dir * 7);
    case "mes": {
      const x = new Date(anchor);
      x.setMonth(x.getMonth() + dir);
      return x;
    }
    case "anio": {
      const x = new Date(anchor);
      x.setFullYear(x.getFullYear() + dir);
      return x;
    }
    default:
      return anchor;
  }
}

function formatLabel(rangeType, start, end) {
  if (rangeType === "dia") {
    return `${DAY_FULL[(start.getDay() + 6) % 7]}, ${start.getDate()} ${
      MONTH_ABBR[start.getMonth()]
    } ${start.getFullYear()}`;
  }
  if (rangeType === "mes") {
    return `${MONTH_FULL[start.getMonth()]} ${start.getFullYear()}`;
  }
  if (rangeType === "anio") {
    return `${start.getFullYear()}`;
  }
  // semana / personalizado -> range
  const sameMonth = start.getMonth() === end.getMonth();
  const sameYear = start.getFullYear() === end.getFullYear();
  if (sameMonth && sameYear) {
    return `${start.getDate()} – ${end.getDate()} ${
      MONTH_ABBR[end.getMonth()]
    }, ${end.getFullYear()}`;
  }
  if (sameYear) {
    return `${start.getDate()} ${MONTH_ABBR[start.getMonth()]} – ${end.getDate()} ${
      MONTH_ABBR[end.getMonth()]
    }, ${end.getFullYear()}`;
  }
  return `${start.getDate()} ${MONTH_ABBR[start.getMonth()]} ${start.getFullYear()} – ${end.getDate()} ${
    MONTH_ABBR[end.getMonth()]
  } ${end.getFullYear()}`;
}

function fmtHM(totalMinutes) {
  const h = Math.floor(totalMinutes / 60);
  const m = Math.round(totalMinutes % 60);
  if (h <= 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

/* ------------------------------------------------------------------ */
/*  seed data — generated once, then persisted so the screen behaves   */
/*  like it is reading "real" records the user has produced elsewhere  */
/* ------------------------------------------------------------------ */
function seedData() {
  const today = startOfDay(new Date());
  const subjects = [
    { id: "mat", name: "Matemáticas", progress: 85 },
    { id: "prog", name: "Programación", progress: 75 },
    { id: "bd", name: "Base de Datos", progress: 60 },
    { id: "ing", name: "Inglés", progress: 40 },
  ];

  const sessions = [];
  const tasks = [];
  const reminders = [];
  let taskId = 1;
  let remId = 1;

  // ---- filler window: 120 days back to 14 days forward ----
  for (let i = 120; i >= -14; i--) {
    const d = addDays(today, -i);
    const key = iso(d);

    // study sessions (skip the "showcase week" handled below)
    if (i > 7) {
      const roll = Math.random();
      let minutes = 0;
      if (roll > 0.12) {
        minutes = Math.round(((30 + Math.random() * 180) / 5)) * 5;
      }
      if (minutes > 0) {
        sessions.push({
          date: key,
          minutes,
          subject: subjects[Math.floor(Math.random() * subjects.length)].id,
        });
      }

      // tasks: 0-2 per day
      const nTasks = Math.random() < 0.65 ? 1 : Math.random() < 0.5 ? 2 : 0;
      for (let t = 0; t < nTasks; t++) {
        const subj = subjects[Math.floor(Math.random() * subjects.length)].id;
        let status;
        if (d < today) {
          status = Math.random() < 0.78 ? "completada" : "vencida";
        } else {
          status = Math.random() < 0.3 ? "completada" : "pendiente";
        }
        tasks.push({ id: `t${taskId++}`, dueDate: key, subject: subj, status });
      }

      // reminders: 0-1 per day
      if (Math.random() < 0.55) {
        const completed = d < today ? Math.random() < 0.8 : Math.random() < 0.25;
        reminders.push({ id: `r${remId++}`, date: key, completed });
      }
    }
  }

  // ---- last full week (Mon..Sun) crafted to read cleanly on first load ----
  const showcaseMonday = mondayOf(addDays(today, -7));
  const pattern = [150, 195, 120, 165, 210, 90, 60]; // matches 2h30,3h15,2h,2h45,3h30,1h30,1h
  for (let i = 0; i < 7; i++) {
    const d = addDays(showcaseMonday, i);
    sessions.push({
      date: iso(d),
      minutes: pattern[i],
      subject: subjects[i % subjects.length].id,
    });
  }
  // 32 tasks: 24 completadas, 6 pendientes, 2 vencidas
  const statuses = [
    ...Array(24).fill("completada"),
    ...Array(6).fill("pendiente"),
    ...Array(2).fill("vencida"),
  ];
  statuses.forEach((status, idx) => {
    const d = addDays(showcaseMonday, idx % 7);
    tasks.push({
      id: `t${taskId++}`,
      dueDate: iso(d),
      subject: subjects[idx % subjects.length].id,
      status,
    });
  });
  // 24 reminders: 18 cumplidos, 6 pendientes
  const remStatuses = [...Array(18).fill(true), ...Array(6).fill(false)];
  remStatuses.forEach((completed, idx) => {
    const d = addDays(showcaseMonday, idx % 7);
    reminders.push({ id: `r${remId++}`, date: iso(d), completed });
  });

  // today gets a small session so a "current" streak reads naturally
  if (!sessions.some((s) => s.date === iso(today))) {
    sessions.push({ date: iso(today), minutes: 60, subject: "mat" });
  }

  return { subjects, sessions, tasks, reminders, showcaseAnchor: iso(addDays(showcaseMonday, 2)) };
}

/* ------------------------------------------------------------------ */
/*  storage helpers (personal — this user's own study record)          */
/* ------------------------------------------------------------------ */
const STORAGE_KEY = "studytime:estadisticas-data";

async function loadOrSeed() {
  try {
    const res = await window.storage.get(STORAGE_KEY, false);
    if (res && res.value) return JSON.parse(res.value);
    throw new Error("empty");
  } catch (e) {
    const seeded = seedData();
    try {
      await window.storage.set(STORAGE_KEY, JSON.stringify(seeded), false);
    } catch (err) {
      /* ignore persistence failure, keep working in-memory */
    }
    return seeded;
  }
}

async function persist(data) {
  try {
    await window.storage.set(STORAGE_KEY, JSON.stringify(data), false);
  } catch (e) {
    /* ignore */
  }
}

/* ------------------------------------------------------------------ */
/*  small UI atoms                                                      */
/* ------------------------------------------------------------------ */
function ProgressBar({ value, trackColor = C.track, fillColor = C.purple, height = 8 }) {
  return (
    <div
      style={{
        width: "100%",
        height,
        borderRadius: 999,
        background: trackColor,
        overflow: "hidden",
      }}
    >
      <div
        style={{
          width: `${Math.max(0, Math.min(100, value))}%`,
          height: "100%",
          borderRadius: 999,
          background: fillColor,
          transition: "width 700ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      />
    </div>
  );
}

function Card({ children, style, className = "" }) {
  return (
    <div
      className={className}
      style={{
        background: "#fff",
        borderRadius: 24,
        border: `1px solid ${C.border}`,
        boxShadow: "0 8px 24px -12px rgba(76, 63, 168, 0.14)",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  main component                                                      */
/* ------------------------------------------------------------------ */
export default function EstadisticasScreen() {
  const [data, setData] = useState(null);
  const [rangeType, setRangeType] = useState("semana");
  const [anchor, setAnchor] = useState(new Date());
  const [customStart, setCustomStart] = useState(iso(addDays(new Date(), -6)));
  const [customEnd, setCustomEnd] = useState(iso(new Date()));
  const [menuOpen, setMenuOpen] = useState(false);
  const [pulse, setPulse] = useState(false);

  useEffect(() => {
    let mounted = true;
    loadOrSeed().then((d) => {
      if (!mounted) return;
      setData(d);
      if (d.showcaseAnchor) setAnchor(new Date(d.showcaseAnchor));
    });
    return () => {
      mounted = false;
    };
  }, []);

  const [start, end] = useMemo(
    () => rangeFor(rangeType, anchor, { start: customStart, end: customEnd }),
    [rangeType, anchor, customStart, customEnd]
  );

  const label = useMemo(() => formatLabel(rangeType, start, end), [rangeType, start, end]);

  const stats = useMemo(() => {
    if (!data) return null;
    const startISO = iso(start);
    const endISO = iso(end);
    const inRange = (d) => d >= startISO && d <= endISO;

    const tasksInRange = data.tasks.filter((t) => inRange(t.dueDate));
    const remindersInRange = data.reminders.filter((r) => inRange(r.date));
    const sessionsInRange = data.sessions.filter((s) => inRange(s.date));

    const tasksCompleted = tasksInRange.filter((t) => t.status === "completada").length;
    const tasksPending = tasksInRange.filter((t) => t.status === "pendiente").length;
    const tasksOverdue = tasksInRange.filter((t) => t.status === "vencida").length;
    const tasksTotal = tasksInRange.length;

    const remindersCompleted = remindersInRange.filter((r) => r.completed).length;
    const remindersTotal = remindersInRange.length;

    const totalMinutes = sessionsInRange.reduce((a, s) => a + s.minutes, 0);

    const productivity = tasksTotal > 0 ? Math.round((tasksCompleted / tasksTotal) * 100) : 0;

    // bar data
    const byDate = {};
    data.sessions.forEach((s) => {
      byDate[s.date] = (byDate[s.date] || 0) + s.minutes;
    });
    let barData = [];
    const nDays = diffDays(start, end) + 1;

    if (rangeType === "dia") {
      barData = [{ label: DAY_ABBR[(start.getDay() + 6) % 7], minutes: byDate[iso(start)] || 0 }];
    } else if (rangeType === "semana" || (rangeType === "personalizado" && nDays <= 8)) {
      for (let i = 0; i < nDays; i++) {
        const d = addDays(start, i);
        barData.push({ label: DAY_ABBR[(d.getDay() + 6) % 7], minutes: byDate[iso(d)] || 0 });
      }
    } else if (rangeType === "mes" || (rangeType === "personalizado" && nDays <= 62)) {
      let cur = new Date(start);
      let wk = 1;
      while (cur <= end) {
        const weekEnd = new Date(Math.min(addDays(cur, 6).getTime(), end.getTime()));
        let sum = 0;
        let d = new Date(cur);
        while (d <= weekEnd) {
          sum += byDate[iso(d)] || 0;
          d = addDays(d, 1);
        }
        barData.push({ label: `Sem ${wk}`, minutes: sum });
        cur = addDays(weekEnd, 1);
        wk++;
      }
    } else if (rangeType === "anio") {
      const y = start.getFullYear();
      for (let m = 0; m < 12; m++) {
        let sum = 0;
        Object.keys(byDate).forEach((k) => {
          const kd = new Date(k);
          if (kd.getFullYear() === y && kd.getMonth() === m) sum += byDate[k];
        });
        barData.push({ label: MONTH_ABBR[m], minutes: sum });
      }
    } else {
      // long custom range -> group by month
      let cur = startOfMonth(start);
      while (cur <= end) {
        const mEnd = endOfMonth(cur);
        let sum = 0;
        Object.keys(byDate).forEach((k) => {
          const kd = new Date(k);
          if (kd.getFullYear() === cur.getFullYear() && kd.getMonth() === cur.getMonth()) sum += byDate[k];
        });
        barData.push({ label: `${MONTH_ABBR[cur.getMonth()]} ${String(cur.getFullYear()).slice(2)}`, minutes: sum });
        cur = new Date(cur.getFullYear(), cur.getMonth() + 1, 1);
      }
    }
    const barDataHours = barData.map((b) => ({ ...b, hours: +(b.minutes / 60).toFixed(2) }));

    // sparkline for the "Horas de estudio" card (last 12 buckets of current view)
    const sparkline = barDataHours.slice(-12);

    // pie data
    const pieData = [
      { name: "Completadas", value: tasksCompleted, color: C.green },
      { name: "Pendientes", value: tasksPending, color: C.yellow },
      { name: "Vencidas", value: tasksOverdue, color: C.red },
    ];

    // streak (independent of the selected filter — always "up to today")
    let streak = 0;
    let cursor = startOfDay(new Date());
    const todayKey = iso(cursor);
    if (!byDate[todayKey]) cursor = addDays(cursor, -1);
    while (byDate[iso(cursor)] > 0) {
      streak++;
      cursor = addDays(cursor, -1);
    }

    const bestSubject = [...data.subjects].sort((a, b) => b.progress - a.progress)[0];
    const worstSubject = [...data.subjects].sort((a, b) => a.progress - b.progress)[0];

    return {
      tasksCompleted,
      tasksTotal,
      tasksPending,
      tasksOverdue,
      remindersCompleted,
      remindersTotal,
      totalMinutes,
      productivity,
      barDataHours,
      sparkline,
      pieData,
      streak,
      bestSubject,
      worstSubject,
    };
  }, [data, start, end, rangeType]);

  const periodPhrase =
    { dia: "hoy", semana: "esta semana", mes: "este mes", anio: "este año", personalizado: "en este período" }[
      rangeType
    ] || "en este período";

  const handleQuickSession = useCallback(async () => {
    if (!data) return;
    const todayKey = iso(new Date());
    const next = {
      ...data,
      sessions: [...data.sessions, { date: todayKey, minutes: 30, subject: data.subjects[0].id }],
    };
    setData(next);
    setPulse(true);
    setTimeout(() => setPulse(false), 600);
    await persist(next);
  }, [data]);

  const RANGE_OPTIONS = [
    { key: "dia", label: "Día" },
    { key: "semana", label: "Semana" },
    { key: "mes", label: "Mes" },
    { key: "anio", label: "Año" },
    { key: "personalizado", label: "Personalizado" },
  ];

  if (!data || !stats) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: C.page,
          fontFamily: "'Plus Jakarta Sans', sans-serif",
          color: C.inkSoft,
        }}
      >
        Cargando estadísticas…
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        width: "100%",
        background: C.page,
        fontFamily: "'Plus Jakarta Sans', sans-serif",
        color: C.ink,
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; }
        .st-fade-in { animation: stFadeIn 520ms cubic-bezier(0.22,1,0.36,1) both; }
        @keyframes stFadeIn { from { opacity: 0; transform: translateY(8px);} to { opacity:1; transform:translateY(0);} }
        .st-grid-top { display:grid; grid-template-columns: repeat(1, minmax(0,1fr)); gap: 18px; }
        .st-grid-charts { display:grid; grid-template-columns: repeat(1, minmax(0,1fr)); gap: 18px; }
        .st-grid-bottom { display:grid; grid-template-columns: repeat(1, minmax(0,1fr)); gap: 18px; }
        @media (min-width: 720px) {
          .st-grid-top { grid-template-columns: repeat(3, minmax(0,1fr)); }
          .st-grid-bottom { grid-template-columns: repeat(2, minmax(0,1fr)); }
        }
        @media (min-width: 980px) {
          .st-grid-charts { grid-template-columns: 1.15fr 0.85fr; }
        }
        @media (min-width: 1400px) {
          .st-shell { max-width: 1400px; margin: 0 auto; }
        }
        .st-pulse { animation: stPulse 600ms ease; }
        @keyframes stPulse { 0% { transform: scale(1);} 30% { transform: scale(1.05);} 100% { transform: scale(1);} }
        .st-scale-hover { transition: transform 180ms ease, box-shadow 180ms ease; }
        .st-scale-hover:hover { transform: translateY(-2px); }
        .st-menu-item:hover { background: ${C.purpleTint}; }
      `}</style>

      <div className="st-shell" style={{ padding: "28px 20px 60px" }}>
        {/* ---------------- header ---------------- */}
        <div
          className="st-fade-in"
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 16,
            marginBottom: 26,
            position: "relative",
            zIndex: 50,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <button
              aria-label="Volver"
              style={{
                width: 44,
                height: 44,
                borderRadius: 16,
                background: C.purpleTint,
                border: "none",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                flexShrink: 0,
              }}
            >
              <ArrowLeft size={20} color={C.purple} strokeWidth={2.4} />
            </button>
            <div>
              <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800, letterSpacing: -0.4 }}>
                Estadísticas
              </h1>
              <p style={{ margin: "2px 0 0", fontSize: 14, color: C.inkSoft, fontWeight: 500 }}>
                Tu progreso académico en detalle
              </p>
            </div>
          </div>

          {/* range selector */}
          <div style={{ display: "flex", alignItems: "center", gap: 8, position: "relative", zIndex: 100 }}>
            {rangeType !== "personalizado" && (
              <button
                onClick={() => setAnchor((a) => shiftAnchor(rangeType, a, -1))}
                aria-label="Período anterior"
                style={navBtnStyle}
              >
                <ChevronLeft size={16} color={C.purple} />
              </button>
            )}

            <button
              onClick={() => setMenuOpen((o) => !o)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                background: "#fff",
                border: `1.5px solid ${C.purpleSoft}55`,
                borderRadius: 16,
                padding: "10px 16px",
                cursor: "pointer",
                boxShadow: "0 4px 14px -8px rgba(76,63,168,0.35)",
                fontFamily: "inherit",
              }}
            >
              <CalendarDays size={17} color={C.purple} />
              <span style={{ fontWeight: 600, fontSize: 14, color: C.ink, whiteSpace: "nowrap" }}>
                {label}
              </span>
              <ChevronDown size={16} color={C.inkFaint} />
            </button>

            {rangeType !== "personalizado" && (
              <button
                onClick={() => setAnchor((a) => shiftAnchor(rangeType, a, 1))}
                aria-label="Período siguiente"
                style={navBtnStyle}
              >
                <ChevronRight size={16} color={C.purple} />
              </button>
            )}

            {menuOpen && (
              <div
                style={{
                  position: "absolute",
                  top: "calc(100% + 8px)",
                  right: 0,
                  background: "#fff",
                  borderRadius: 16,
                  border: `1px solid ${C.border}`,
                  boxShadow: "0 16px 40px -16px rgba(76,63,168,0.35)",
                  padding: 8,
                  zIndex: 20,
                  minWidth: 200,
                }}
              >
                {RANGE_OPTIONS.map((opt) => (
                  <div
                    key={opt.key}
                    className="st-menu-item"
                    onClick={() => {
                      setRangeType(opt.key);
                      setMenuOpen(false);
                    }}
                    style={{
                      padding: "10px 12px",
                      borderRadius: 10,
                      cursor: "pointer",
                      fontSize: 14,
                      fontWeight: rangeType === opt.key ? 700 : 500,
                      color: rangeType === opt.key ? C.purple : C.ink,
                    }}
                  >
                    {opt.label}
                  </div>
                ))}
                {rangeType === "personalizado" && (
                  <div style={{ padding: 10, borderTop: `1px solid ${C.border}`, marginTop: 4 }}>
                    <label style={miniLabelStyle}>Desde</label>
                    <input
                      type="date"
                      value={customStart}
                      onChange={(e) => setCustomStart(e.target.value)}
                      style={dateInputStyle}
                    />
                    <label style={{ ...miniLabelStyle, marginTop: 8 }}>Hasta</label>
                    <input
                      type="date"
                      value={customEnd}
                      onChange={(e) => setCustomEnd(e.target.value)}
                      style={dateInputStyle}
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* ---------------- top stat cards ---------------- */}
        <div className="st-grid-top" style={{ marginBottom: 18 }}>
          <Card
            className="st-fade-in st-scale-hover"
            style={{
              padding: 22,
              background: `linear-gradient(160deg, ${C.purpleTintCard} 0%, #ffffff 70%)`,
              animationDelay: "40ms",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 18 }}>
              <IconBubble bg={C.purpleTint}>
                <ClipboardList size={22} color={C.purple} />
              </IconBubble>
              <span style={{ fontSize: 14.5, fontWeight: 600, color: C.inkSoft }}>
                Tareas completadas
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 14 }}>
              <span style={{ fontSize: 34, fontWeight: 800 }}>{stats.tasksCompleted}</span>
              <span style={{ fontSize: 14, color: C.inkFaint, fontWeight: 500 }}>
                de {stats.tasksTotal}
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <ProgressBar
                value={stats.tasksTotal ? (stats.tasksCompleted / stats.tasksTotal) * 100 : 0}
                fillColor={`linear-gradient(90deg, ${C.purple}, ${C.purpleDark})`}
              />
              <span style={{ fontSize: 13, fontWeight: 700, color: C.purple, whiteSpace: "nowrap" }}>
                {stats.tasksTotal ? Math.round((stats.tasksCompleted / stats.tasksTotal) * 100) : 0}%
              </span>
            </div>
          </Card>

          <Card
            className="st-fade-in st-scale-hover"
            style={{
              padding: 22,
              background: `linear-gradient(160deg, ${C.greenTint} 0%, #ffffff 70%)`,
              animationDelay: "100ms",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 18 }}>
              <IconBubble bg={C.greenTint} border={C.greenSoft}>
                <CheckCircle2 size={22} color={C.green} />
              </IconBubble>
              <span style={{ fontSize: 14.5, fontWeight: 600, color: C.inkSoft }}>
                Recordatorios cumplidos
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 14 }}>
              <span style={{ fontSize: 34, fontWeight: 800 }}>{stats.remindersCompleted}</span>
              <span style={{ fontSize: 14, color: C.inkFaint, fontWeight: 500 }}>
                de {stats.remindersTotal}
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <ProgressBar
                value={stats.remindersTotal ? (stats.remindersCompleted / stats.remindersTotal) * 100 : 0}
                fillColor={C.green}
              />
              <span style={{ fontSize: 13, fontWeight: 700, color: C.green, whiteSpace: "nowrap" }}>
                {stats.remindersTotal
                  ? Math.round((stats.remindersCompleted / stats.remindersTotal) * 100)
                  : 0}
                %
              </span>
            </div>
          </Card>

          <Card
            className="st-fade-in st-scale-hover"
            style={{
              padding: 22,
              background: `linear-gradient(160deg, ${C.blueTint} 0%, #ffffff 70%)`,
              animationDelay: "160ms",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 18,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <IconBubble bg={C.blueTint} border="#BFDBFE">
                  <Clock size={22} color={C.blue} />
                </IconBubble>
                <span style={{ fontSize: 14.5, fontWeight: 600, color: C.inkSoft }}>
                  Horas de estudio
                </span>
              </div>
              <button
                onClick={handleQuickSession}
                title="Registrar 30 min de estudio para hoy"
                className={pulse ? "st-pulse" : ""}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 10,
                  border: "none",
                  background: C.blue,
                  color: "#fff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                }}
              >
                <Plus size={16} strokeWidth={3} />
              </button>
            </div>
            <div style={{ marginBottom: 8 }}>
              <span style={{ fontSize: 30, fontWeight: 800 }}>{fmtHM(stats.totalMinutes)}</span>
            </div>
            <div style={{ fontSize: 13, color: C.inkFaint, fontWeight: 500, marginBottom: 6, textTransform: "capitalize" }}>
              {periodPhrase}
            </div>
            <div style={{ height: 40 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats.sparkline}>
                  <defs>
                    <linearGradient id="sparkFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={C.blue} stopOpacity={0.35} />
                      <stop offset="100%" stopColor={C.blue} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <Area
                    type="monotone"
                    dataKey="hours"
                    stroke={C.blue}
                    strokeWidth={2}
                    fill="url(#sparkFill)"
                    isAnimationActive
                    animationDuration={700}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>

        {/* ---------------- charts row ---------------- */}
        <div className="st-grid-charts" style={{ marginBottom: 18 }}>
          <Card className="st-fade-in" style={{ padding: "22px 22px 10px", animationDelay: "200ms" }}>
            <h3 style={sectionTitleStyle}>Horas de estudio por día</h3>
            <div style={{ height: 300 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.barDataHours} margin={{ top: 22, right: 8, left: -18, bottom: 0 }}>
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12, fill: C.inkFaint, fontFamily: "inherit" }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12, fill: C.inkFaint, fontFamily: "inherit" }}
                    tickFormatter={(v) => `${v}h`}
                  />
                  <Tooltip
                    cursor={{ fill: C.purpleTint }}
                    formatter={(v) => [fmtHM(v * 60), "Estudio"]}
                    contentStyle={{
                      borderRadius: 12,
                      border: `1px solid ${C.border}`,
                      fontFamily: "inherit",
                      fontSize: 13,
                    }}
                  />
                  <Bar dataKey="hours" radius={[8, 8, 8, 8]} maxBarSize={38} isAnimationActive animationDuration={700}>
                    {stats.barDataHours.map((entry, idx) => (
                      <Cell key={idx} fill={idx % 2 === 0 ? C.purpleSoft : C.purple} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="st-fade-in" style={{ padding: 22, animationDelay: "260ms" }}>
            <h3 style={sectionTitleStyle}>Tareas por estado</h3>
            <div style={{ display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
              <div style={{ position: "relative", width: 190, height: 190, flexShrink: 0 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={stats.pieData}
                      dataKey="value"
                      innerRadius={62}
                      outerRadius={90}
                      startAngle={90}
                      endAngle={-270}
                      paddingAngle={stats.pieData.some((d) => d.value > 0) ? 3 : 0}
                      isAnimationActive
                      animationDuration={700}
                    >
                      {stats.pieData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} stroke="none" />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    pointerEvents: "none",
                  }}
                >
                  <span style={{ fontSize: 28, fontWeight: 800 }}>{stats.tasksTotal}</span>
                  <span style={{ fontSize: 12.5, color: C.inkFaint, fontWeight: 600 }}>Total</span>
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 14, flex: 1, minWidth: 140 }}>
                {stats.pieData.map((d) => (
                  <div key={d.name} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span
                      style={{
                        width: 11,
                        height: 11,
                        borderRadius: 4,
                        background: d.color,
                        flexShrink: 0,
                      }}
                    />
                    <div>
                      <div style={{ fontSize: 13.5, color: C.inkSoft, fontWeight: 500 }}>{d.name}</div>
                      <div style={{ fontSize: 15, fontWeight: 800 }}>
                        {d.value}{" "}
                        <span style={{ fontSize: 12.5, color: C.inkFaint, fontWeight: 600 }}>
                          ({stats.tasksTotal ? Math.round((d.value / stats.tasksTotal) * 100) : 0}%)
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </div>

        {/* ---------------- bottom row ---------------- */}
        <div className="st-grid-bottom">
          <Card className="st-fade-in" style={{ padding: 22, animationDelay: "320ms" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
              <h3 style={{ ...sectionTitleStyle, marginBottom: 0 }}>Materias</h3>
              <IconBubble bg={C.purpleTint} size={38}>
                <ClipboardList size={18} color={C.purple} />
              </IconBubble>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {data.subjects.map((s) => (
                <div key={s.id}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                    <span style={{ fontSize: 14, fontWeight: 600 }}>{s.name}</span>
                    <span style={{ fontSize: 14, fontWeight: 700, color: C.purple }}>{s.progress}%</span>
                  </div>
                  <ProgressBar value={s.progress} fillColor={C.purple} />
                </div>
              ))}
            </div>
          </Card>

          <Card className="st-fade-in" style={{ padding: 22, animationDelay: "380ms" }}>
            <h3 style={sectionTitleStyle}>Resumen semanal</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <SummaryRow icon={<CheckCircle2 size={16} color={C.purple} />} bg={C.purpleTint}>
                Completaste <b>{stats.tasksCompleted}</b> tareas {periodPhrase}.
              </SummaryRow>
              <SummaryRow icon={<Clock size={16} color={C.green} />} bg={C.greenTint}>
                Estudiaste un total de <b>{fmtHM(stats.totalMinutes)}</b>.
              </SummaryRow>
              <SummaryRow icon={<Trophy size={16} color={C.yellow} />} bg="#FDF3DE">
                Tu productividad fue de <b>{stats.productivity}%</b>.
              </SummaryRow>
              <SummaryRow icon={<Flame size={16} color="#F97316" />} bg="#FFEEE0">
                {stats.streak > 0
                  ? <>¡Lograste mantener una racha de <b>{stats.streak}</b> día{stats.streak === 1 ? "" : "s"}!</>
                  : <>Aún no inicias una racha de estudio — ¡hoy es un buen día!</>}
              </SummaryRow>
              <SummaryRow icon={<Trophy size={16} color={C.green} />} bg={C.greenTint}>
                Tu mejor avance es en <b>{stats.bestSubject.name}</b> ({stats.bestSubject.progress}%).
              </SummaryRow>
              <SummaryRow icon={<AlertTriangle size={16} color={C.red} />} bg="#FDECEA">
                Refuerza <b>{stats.worstSubject.name}</b> ({stats.worstSubject.progress}%).
              </SummaryRow>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  small sub-components                                               */
/* ------------------------------------------------------------------ */
function IconBubble({ children, bg, border, size = 44 }) {
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.36,
        background: bg,
        border: border ? `1px solid ${border}` : "none",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
      }}
    >
      {children}
    </div>
  );
}

function SummaryRow({ icon, bg, children }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
      <span
        style={{
          width: 30,
          height: 30,
          borderRadius: 10,
          background: bg,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          marginTop: 1,
        }}
      >
        {icon}
      </span>
      <p style={{ margin: 0, fontSize: 14, color: C.ink, lineHeight: 1.5, fontWeight: 500 }}>{children}</p>
    </div>
  );
}

const sectionTitleStyle = {
  fontSize: 16.5,
  fontWeight: 700,
  margin: "0 0 18px",
  color: C.ink,
};

const navBtnStyle = {
  width: 36,
  height: 36,
  borderRadius: 12,
  border: `1px solid ${C.border}`,
  background: "#fff",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  cursor: "pointer",
  flexShrink: 0,
};

const miniLabelStyle = {
  display: "block",
  fontSize: 12,
  fontWeight: 600,
  color: C.inkSoft,
  marginBottom: 4,
};

const dateInputStyle = {
  width: "100%",
  padding: "8px 10px",
  borderRadius: 10,
  border: `1px solid ${C.border}`,
  fontFamily: "inherit",
  fontSize: 13,
  color: C.ink,
};
