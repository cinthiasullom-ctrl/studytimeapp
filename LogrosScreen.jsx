import React, { useEffect, useMemo, useState, useCallback } from "react";
import {
  ArrowLeft,
  Star,
  Medal,
  Gem,
  CalendarCheck2,
  ClipboardCheck,
  Timer,
  Target,
  GraduationCap,
  Clock,
  PartyPopper,
  Plus,
  CheckCircle2,
} from "lucide-react";

/* ------------------------------------------------------------------ */
/*  StudyTime — visual tokens (identical to the rest of the app)       */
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
  yellowTint: "#FDF3DE",
  orange: "#F2994A",
  orangeTint: "#FDECDD",
  red: "#F1685E",
  redTint: "#FDECEA",
  ink: "#1F1B3A",
  inkSoft: "#6E6A85",
  inkFaint: "#A6A2BC",
  track: "#ECEAF7",
  border: "#EFEDF9",
  page: "#FAFAFD",
};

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
const MONTH_ABBR = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
const fmtDate = (isoStr) => {
  const d = new Date(isoStr);
  return `${d.getDate()} ${MONTH_ABBR[d.getMonth()]}, ${d.getFullYear()}`;
};

/* ------------------------------------------------------------------ */
/*  shared seed data — same shape & same storage key used by the       */
/*  Estadísticas screen, so both views read/write one real record      */
/* ------------------------------------------------------------------ */
const STORAGE_KEY = "studytime:estadisticas-data";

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

  for (let i = 120; i >= -14; i--) {
    const d = addDays(today, -i);
    const key = iso(d);
    if (i > 7) {
      const roll = Math.random();
      let minutes = 0;
      if (roll > 0.12) minutes = Math.round((30 + Math.random() * 180) / 5) * 5;
      if (minutes > 0) {
        sessions.push({ date: key, minutes, subject: subjects[Math.floor(Math.random() * subjects.length)].id });
      }
      const nTasks = Math.random() < 0.65 ? 1 : Math.random() < 0.5 ? 2 : 0;
      for (let t = 0; t < nTasks; t++) {
        const subj = subjects[Math.floor(Math.random() * subjects.length)].id;
        let status;
        if (d < today) status = Math.random() < 0.78 ? "completada" : "vencida";
        else status = Math.random() < 0.3 ? "completada" : "pendiente";
        tasks.push({ id: `t${taskId++}`, dueDate: key, subject: subj, status });
      }
      if (Math.random() < 0.55) {
        const completed = d < today ? Math.random() < 0.8 : Math.random() < 0.25;
        reminders.push({ id: `r${remId++}`, date: key, completed });
      }
    }
  }

  const mondayOf = (d) => {
    const x = startOfDay(d);
    const day = x.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    return addDays(x, diff);
  };
  const showcaseMonday = mondayOf(addDays(today, -7));
  const pattern = [150, 195, 120, 165, 210, 90, 60];
  for (let i = 0; i < 7; i++) {
    const d = addDays(showcaseMonday, i);
    sessions.push({ date: iso(d), minutes: pattern[i], subject: subjects[i % subjects.length].id });
  }
  const statuses = [...Array(24).fill("completada"), ...Array(6).fill("pendiente"), ...Array(2).fill("vencida")];
  statuses.forEach((status, idx) => {
    const d = addDays(showcaseMonday, idx % 7);
    tasks.push({ id: `t${taskId++}`, dueDate: iso(d), subject: subjects[idx % subjects.length].id, status });
  });
  const remStatuses = [...Array(18).fill(true), ...Array(6).fill(false)];
  remStatuses.forEach((completed, idx) => {
    const d = addDays(showcaseMonday, idx % 7);
    reminders.push({ id: `r${remId++}`, date: iso(d), completed });
  });
  if (!sessions.some((s) => s.date === iso(today))) {
    sessions.push({ date: iso(today), minutes: 60, subject: "mat" });
  }
  return { subjects, sessions, tasks, reminders, showcaseAnchor: iso(addDays(showcaseMonday, 2)) };
}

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
      /* keep working in-memory */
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
/*  achievement engine — every value is derived from the real record   */
/* ------------------------------------------------------------------ */
function computeAchievements(data) {
  const tasksDone = data.tasks.filter((t) => t.status === "completada");
  const tasksSortedByDate = [...tasksDone].sort((a, b) => (a.dueDate > b.dueDate ? 1 : -1));

  const sessionsByDate = {};
  data.sessions.forEach((s) => {
    sessionsByDate[s.date] = (sessionsByDate[s.date] || 0) + s.minutes;
  });
  const studyDatesSorted = Object.keys(sessionsByDate).sort();

  // cumulative completed-tasks-by-date -> first date threshold reached
  function firstDateTasksReach(target) {
    let count = 0;
    for (const t of tasksSortedByDate) {
      count++;
      if (count >= target) return t.dueDate;
    }
    return null;
  }
  const tasksCompletedTotal = tasksDone.length;

  // cumulative hours -> first date threshold reached
  function firstDateHoursReach(targetHours) {
    let mins = 0;
    for (const d of studyDatesSorted) {
      mins += sessionsByDate[d];
      if (mins >= targetHours * 60) return d;
    }
    return null;
  }
  const totalMinutesAllTime = Object.values(sessionsByDate).reduce((a, b) => a + b, 0);
  const totalHoursAllTime = totalMinutesAllTime / 60;

  // distinct study days
  const distinctStudyDays = studyDatesSorted.length;
  function firstDateDaysReach(targetDays) {
    if (studyDatesSorted.length < targetDays) return null;
    return studyDatesSorted[targetDays - 1];
  }

  // first 5 consecutive calendar days with study sessions
  function firstFiveDayStreak() {
    let run = 1;
    for (let i = 1; i < studyDatesSorted.length; i++) {
      const prev = new Date(studyDatesSorted[i - 1]);
      const cur = new Date(studyDatesSorted[i]);
      const gap = Math.round((cur - prev) / 86400000);
      run = gap === 1 ? run + 1 : 1;
      if (run >= 5) return studyDatesSorted[i];
    }
    return null;
  }

  // current streak (consecutive days up to today)
  let streak = 0;
  let cursor = startOfDay(new Date());
  if (!sessionsByDate[iso(cursor)]) cursor = addDays(cursor, -1);
  while (sessionsByDate[iso(cursor)] > 0) {
    streak++;
    cursor = addDays(cursor, -1);
  }

  // a day where every task due that day was completed
  const tasksByDay = {};
  data.tasks.forEach((t) => {
    if (!tasksByDay[t.dueDate]) tasksByDay[t.dueDate] = [];
    tasksByDay[t.dueDate].push(t);
  });
  let perfectDay = null;
  Object.keys(tasksByDay)
    .sort()
    .forEach((day) => {
      if (perfectDay) return;
      const list = tasksByDay[day];
      if (list.length > 0 && list.every((t) => t.status === "completada")) perfectDay = day;
    });

  const defs = [
    {
      id: "primera-semana",
      title: "¡Primera semana!",
      description: "Completa 5 días consecutivos de estudio.",
      icon: CalendarCheck2,
      color: C.purple,
      colorTint: C.purpleTint,
      points: 100,
      target: 5,
      current: Math.min(distinctStudyDays, 5),
      unit: "días",
      obtainedDate: firstFiveDayStreak(),
    },
    {
      id: "tarea-completada",
      title: "Tarea completada",
      description: "Completa 10 tareas.",
      icon: ClipboardCheck,
      color: C.purple,
      colorTint: C.purpleTint,
      points: 150,
      target: 10,
      current: Math.min(tasksCompletedTotal, 10),
      unit: "tareas",
      obtainedDate: firstDateTasksReach(10),
    },
    {
      id: "enfoque-total",
      title: "Enfoque total",
      description: "Acumula 10 horas de estudio.",
      icon: Timer,
      color: C.orange,
      colorTint: C.orangeTint,
      points: 150,
      target: 10,
      current: Math.min(totalHoursAllTime, 10),
      unit: "horas",
      obtainedDate: firstDateHoursReach(10),
    },
    {
      id: "organizacion-100",
      title: "Organización al 100%",
      description: "Completa todas tus tareas del día.",
      icon: Target,
      color: C.red,
      colorTint: C.redTint,
      points: 100,
      target: 1,
      current: perfectDay ? 1 : 0,
      unit: "día",
      obtainedDate: perfectDay,
    },
    {
      id: "gran-estudiante",
      title: "Gran estudiante",
      description: "Completa 50 tareas.",
      icon: GraduationCap,
      color: C.blue,
      colorTint: C.blueTint,
      points: 300,
      target: 50,
      current: Math.min(tasksCompletedTotal, 50),
      unit: "tareas",
      obtainedDate: firstDateTasksReach(50),
    },
    {
      id: "maestro-tiempo",
      title: "Maestro del tiempo",
      description: "Acumula 50 horas de estudio.",
      icon: Clock,
      color: C.purple,
      colorTint: C.purpleTint,
      points: 300,
      target: 50,
      current: Math.min(totalHoursAllTime, 50),
      unit: "horas",
      obtainedDate: firstDateHoursReach(50),
    },
    {
      id: "constancia-imparable",
      title: "Constancia imparable",
      description: "Estudia 20 días en total.",
      icon: Star,
      color: C.yellow,
      colorTint: C.yellowTint,
      points: 200,
      target: 20,
      current: Math.min(distinctStudyDays, 20),
      unit: "días",
      obtainedDate: firstDateDaysReach(20),
    },
  ];

  const obtained = defs.filter((d) => d.obtainedDate).sort((a, b) => (a.obtainedDate > b.obtainedDate ? 1 : -1));
  const inProgress = defs.filter((d) => !d.obtainedDate);
  const totalPoints = obtained.reduce((a, d) => a + d.points, 0);
  const currentStreak = streak;

  return { obtained, inProgress, totalPoints, currentStreak };
}

/* ------------------------------------------------------------------ */
/*  UI atoms                                                            */
/* ------------------------------------------------------------------ */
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

function IconBubble({ children, bg, size = 48 }) {
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.34,
        background: bg,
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

function ProgressBar({ value, fillColor = C.purple, height = 8 }) {
  return (
    <div style={{ width: "100%", height, borderRadius: 999, background: C.track, overflow: "hidden" }}>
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

/* ------------------------------------------------------------------ */
/*  main component                                                      */
/* ------------------------------------------------------------------ */
export default function LogrosScreen() {
  const [data, setData] = useState(null);
  const [pulse, setPulse] = useState(false);

  useEffect(() => {
    let mounted = true;
    loadOrSeed().then((d) => {
      if (!mounted) return;
      setData(d);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const achievements = useMemo(() => (data ? computeAchievements(data) : null), [data]);

  const handleQuickProgress = useCallback(async () => {
    if (!data) return;
    const todayKey = iso(new Date());
    const next = {
      ...data,
      tasks: [
        ...data.tasks,
        { id: `t-demo-${Date.now()}`, dueDate: todayKey, subject: data.subjects[0].id, status: "completada" },
      ],
      sessions: [...data.sessions, { date: todayKey, minutes: 30, subject: data.subjects[0].id }],
    };
    setData(next);
    setPulse(true);
    setTimeout(() => setPulse(false), 600);
    await persist(next);
  }, [data]);

  if (!data || !achievements) {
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
        Cargando logros…
      </div>
    );
  }

  const { obtained, inProgress, totalPoints } = achievements;

  return (
    <div style={{ minHeight: "100vh", width: "100%", background: C.page, fontFamily: "'Plus Jakarta Sans', sans-serif", color: C.ink }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; }
        .lg-fade-in { animation: lgFadeIn 520ms cubic-bezier(0.22,1,0.36,1) both; }
        @keyframes lgFadeIn { from { opacity: 0; transform: translateY(8px);} to { opacity:1; transform:translateY(0);} }
        .lg-pop { animation: lgPop 500ms cubic-bezier(0.22,1,0.36,1) both; }
        @keyframes lgPop { from { opacity: 0; transform: scale(0.94);} to { opacity:1; transform:scale(1);} }
        .lg-summary-grid { display:grid; grid-template-columns: 1fr; gap: 22px; }
        .lg-lists-grid { display:grid; grid-template-columns: 1fr; gap: 18px; }
        @media (min-width: 640px) { .lg-summary-grid { grid-template-columns: repeat(3, minmax(0,1fr)); } }
        @media (min-width: 980px) { .lg-lists-grid { grid-template-columns: repeat(2, minmax(0,1fr)); } }
        @media (min-width: 1400px) { .lg-shell { max-width: 1300px; margin: 0 auto; } }
        .lg-row:hover { background: ${C.purpleTint}44; }
        .lg-pulse { animation: lgPulse 600ms ease; }
        @keyframes lgPulse { 0% { transform: scale(1);} 30% { transform: scale(1.06);} 100% { transform: scale(1);} }
      `}</style>

      <div className="lg-shell" style={{ padding: "28px 20px 60px" }}>
        {/* header */}
        <div
          className="lg-fade-in"
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 16,
            marginBottom: 22,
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
              <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800, letterSpacing: -0.4 }}>Logros</h1>
              <p style={{ margin: "2px 0 0", fontSize: 14, color: C.inkSoft, fontWeight: 500 }}>
                Tus logros y objetivos alcanzados
              </p>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <button
              onClick={handleQuickProgress}
              title="Simular una tarea completada y 30 min de estudio hoy"
              className={pulse ? "lg-pulse" : ""}
              style={{
                width: 40,
                height: 40,
                borderRadius: 14,
                border: "none",
                background: C.purple,
                color: "#fff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                flexShrink: 0,
              }}
            >
              <Plus size={18} strokeWidth={2.6} />
            </button>

            <Card style={{ padding: "12px 20px", display: "flex", alignItems: "center", gap: 14 }}>
              <IconBubble bg={`linear-gradient(135deg, ${C.purple}, ${C.purpleDark})`} size={44}>
                <Star size={20} color="#fff" fill="#fff" />
              </IconBubble>
              <div>
                <div style={{ fontSize: 12.5, color: C.inkSoft, fontWeight: 600 }}>Puntos totales</div>
                <div style={{ fontSize: 22, fontWeight: 800 }}>{totalPoints.toLocaleString("es-PE")}</div>
              </div>
            </Card>
          </div>
        </div>

        {/* resumen de logros */}
        <Card className="lg-fade-in" style={{ padding: 24, marginBottom: 18, animationDelay: "60ms" }}>
          <h3 style={{ fontSize: 16.5, fontWeight: 700, margin: "0 0 20px" }}>Resumen de logros</h3>
          <div className="lg-summary-grid">
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <IconBubble bg={C.purpleTint}>
                <Medal size={22} color={C.purple} />
              </IconBubble>
              <div>
                <div style={{ fontSize: 26, fontWeight: 800 }}>{obtained.length}</div>
                <div style={{ fontSize: 13.5, color: C.inkSoft, fontWeight: 500 }}>Logros obtenidos</div>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <IconBubble bg={C.yellowTint}>
                <Star size={22} color={C.yellow} />
              </IconBubble>
              <div>
                <div style={{ fontSize: 26, fontWeight: 800 }}>{inProgress.length}</div>
                <div style={{ fontSize: 13.5, color: C.inkSoft, fontWeight: 500 }}>En progreso</div>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <IconBubble bg={C.greenTint}>
                <Gem size={22} color={C.green} />
              </IconBubble>
              <div>
                <div style={{ fontSize: 26, fontWeight: 800 }}>{totalPoints.toLocaleString("es-PE")}</div>
                <div style={{ fontSize: 13.5, color: C.inkSoft, fontWeight: 500 }}>Puntos totales</div>
              </div>
            </div>
          </div>
        </Card>

        {/* listas */}
        <div className="lg-lists-grid" style={{ marginBottom: 18 }}>
          <Card className="lg-fade-in" style={{ padding: 22, animationDelay: "120ms" }}>
            <h3 style={{ fontSize: 16.5, fontWeight: 700, margin: "0 0 6px" }}>Logros obtenidos</h3>
            <div style={{ display: "flex", flexDirection: "column" }}>
              {obtained.length === 0 && (
                <p style={{ fontSize: 13.5, color: C.inkFaint, padding: "16px 0" }}>
                  Aún no has desbloqueado logros — ¡sigue registrando tu estudio!
                </p>
              )}
              {obtained.map((a, idx) => {
                const Icon = a.icon;
                return (
                  <div
                    key={a.id}
                    className="lg-row lg-pop"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 14,
                      padding: "14px 8px",
                      borderTop: idx === 0 ? "none" : `1px solid ${C.border}`,
                      borderRadius: 14,
                      animationDelay: `${140 + idx * 60}ms`,
                    }}
                  >
                    <IconBubble bg={a.colorTint} size={44}>
                      <Icon size={20} color={a.color} />
                    </IconBubble>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 14.5, fontWeight: 700 }}>{a.title}</div>
                      <div style={{ fontSize: 13, color: C.inkSoft, fontWeight: 500 }}>{a.description}</div>
                      <div style={{ fontSize: 12, color: C.inkFaint, fontWeight: 500, marginTop: 2 }}>
                        Obtenido el {fmtDate(a.obtainedDate)}
                      </div>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4, flexShrink: 0 }}>
                      <CheckCircle2 size={20} color={C.green} fill={C.greenSoft} />
                      <span style={{ fontSize: 12.5, fontWeight: 700, color: C.green, whiteSpace: "nowrap" }}>
                        +{a.points} puntos
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card className="lg-fade-in" style={{ padding: 22, animationDelay: "180ms" }}>
            <h3 style={{ fontSize: 16.5, fontWeight: 700, margin: "0 0 6px" }}>Logros en progreso</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 20, paddingTop: 10 }}>
              {inProgress.length === 0 && (
                <p style={{ fontSize: 13.5, color: C.inkFaint }}>¡Has desbloqueado todos los logros disponibles!</p>
              )}
              {inProgress.map((a) => {
                const Icon = a.icon;
                const pct = Math.round((a.current / a.target) * 100);
                return (
                  <div key={a.id} style={{ display: "flex", alignItems: "flex-start", gap: 14 }}>
                    <IconBubble bg={a.colorTint} size={44}>
                      <Icon size={20} color={a.color} />
                    </IconBubble>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                        <div style={{ fontSize: 14.5, fontWeight: 700 }}>{a.title}</div>
                        <span style={{ fontSize: 12.5, fontWeight: 700, color: C.inkSoft, whiteSpace: "nowrap" }}>
                          +{a.points} puntos
                        </span>
                      </div>
                      <div style={{ fontSize: 13, color: C.inkSoft, fontWeight: 500, marginBottom: 10 }}>
                        {a.description}
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <ProgressBar value={pct} fillColor={a.color} />
                        <span style={{ fontSize: 12.5, fontWeight: 700, color: a.color, whiteSpace: "nowrap" }}>
                          {pct}%
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>

        {/* mensaje motivacional */}
        <Card
          className="lg-fade-in"
          style={{
            padding: "20px 24px",
            display: "flex",
            alignItems: "center",
            gap: 16,
            background: `linear-gradient(120deg, ${C.purpleTintCard}, ${C.blueTint})`,
            animationDelay: "240ms",
          }}
        >
          <IconBubble bg="#fff" size={46}>
            <PartyPopper size={22} color={C.purple} />
          </IconBubble>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700 }}>¡Sigue así, vas por buen camino!</div>
            <div style={{ fontSize: 13.5, color: C.inkSoft, fontWeight: 500 }}>
              Cada logro es un paso más hacia tus metas académicas.
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
