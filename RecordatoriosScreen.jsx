import React, { useEffect, useMemo, useState, useCallback } from "react";
import {
  ArrowLeft,
  Plus,
  Bell,
  CheckCircle2,
  Clock,
  CalendarX2,
  BookOpen,
  ClipboardList,
  PenLine,
  User,
  MoreHorizontal,
  MoreVertical,
  CalendarDays,
  FlaskConical,
  X,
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
  orange: "#F2994A",
  orangeTint: "#FDECDD",
  red: "#F1685E",
  redTint: "#FDECEA",
  pink: "#EC6FA0",
  pinkTint: "#FCE9F1",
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

function relativeDayLabel(dueISO, todayISO) {
  const diff = Math.round((new Date(dueISO) - new Date(todayISO)) / 86400000);
  if (diff === 0) return "Hoy";
  if (diff === 1) return "Mañana";
  if (diff === -1) return "Ayer";
  const d = new Date(dueISO);
  return `${d.getDate()} ${MONTH_ABBR[d.getMonth()]} ${d.getFullYear()}`;
}

const CATEGORY_META = {
  Estudio: { icon: BookOpen, color: C.purple, tint: C.purpleTint },
  Tareas: { icon: ClipboardList, color: C.blue, tint: C.blueTint },
  Exámenes: { icon: PenLine, color: C.orange, tint: C.orangeTint },
  Personal: { icon: User, color: C.green, tint: C.greenTint },
  Otros: { icon: MoreHorizontal, color: C.pink, tint: C.pinkTint },
};

/* ------------------------------------------------------------------ */
/*  seed / storage                                                      */
/* ------------------------------------------------------------------ */
const STORAGE_KEY = "studytime:recordatorios-data";

function seedData() {
  const today = startOfDay(new Date());
  const items = [
    {
      id: "r1",
      title: "Estudiar Matemáticas",
      subtitle: "Repasar ecuaciones cuadráticas",
      category: "Estudio",
      icon: "book",
      dueDate: iso(today),
      dueTime: "5:00 PM",
      status: "pendiente",
    },
    {
      id: "r2",
      title: "Entrega de Tarea",
      subtitle: "Programación - Algoritmos",
      category: "Tareas",
      icon: "clipboard",
      dueDate: iso(addDays(today, 1)),
      dueTime: "9:00 AM",
      status: "pendiente",
    },
    {
      id: "r3",
      title: "Estudiar Base de Datos",
      subtitle: "Repasar normalización",
      category: "Estudio",
      icon: "book",
      dueDate: iso(addDays(today, 5)),
      dueTime: "4:00 PM",
      status: "pendiente",
    },
    {
      id: "r4",
      title: "Examen de Inglés",
      subtitle: "Unidad 2 - Vocabulario",
      category: "Exámenes",
      icon: "pencil",
      dueDate: iso(addDays(today, 8)),
      dueTime: "8:00 AM",
      status: "pendiente",
    },
    {
      id: "r5",
      title: "Practicar Laboratorio",
      subtitle: "Base de Datos - Consultas SQL",
      category: "Estudio",
      icon: "flask",
      dueDate: iso(addDays(today, 10)),
      dueTime: "10:00 AM",
      status: "pendiente",
    },
    {
      id: "r6",
      title: "Repasar clase anterior",
      subtitle: "Estudio - Apuntes de la semana",
      category: "Estudio",
      icon: "book",
      dueDate: iso(addDays(today, -2)),
      dueTime: "6:00 PM",
      status: "completado",
    },
    {
      id: "r7",
      title: "Leer capítulo 3",
      subtitle: "Estudio - Lectura complementaria",
      category: "Estudio",
      icon: "book",
      dueDate: iso(addDays(today, -5)),
      dueTime: "7:30 PM",
      status: "completado",
    },
    {
      id: "r8",
      title: "Subir informe",
      subtitle: "Tareas - Laboratorio de Física",
      category: "Tareas",
      icon: "clipboard",
      dueDate: iso(addDays(today, -1)),
      dueTime: "11:59 PM",
      status: "completado",
    },
    {
      id: "r9",
      title: "Preparar exposición",
      subtitle: "Tareas - Historia Universal",
      category: "Tareas",
      icon: "clipboard",
      dueDate: iso(addDays(today, 3)),
      dueTime: "2:00 PM",
      status: "pendiente",
    },
    {
      id: "r10",
      title: "Simulacro examen parcial",
      subtitle: "Exámenes - Cálculo",
      category: "Exámenes",
      icon: "pencil",
      dueDate: iso(addDays(today, -3)),
      dueTime: "9:00 AM",
      status: "completado",
    },
    {
      id: "r11",
      title: "Cita médica",
      subtitle: "Personal - Control anual",
      category: "Personal",
      icon: "user",
      dueDate: iso(addDays(today, 4)),
      dueTime: "3:30 PM",
      status: "pendiente",
    },
    {
      id: "r12",
      title: "Renovar carnet universitario",
      subtitle: "Otros - Trámite administrativo",
      category: "Otros",
      icon: "dots",
      dueDate: iso(addDays(today, -4)),
      dueTime: "12:00 PM",
      status: "completado",
    },
  ];
  return { items };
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

function IconBubble({ children, bg, size = 46 }) {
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
/*  add-reminder modal                                                  */
/* ------------------------------------------------------------------ */
function NewReminderModal({ onClose, onSave }) {
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [category, setCategory] = useState("Estudio");
  const [date, setDate] = useState(iso(new Date()));
  const [time, setTime] = useState("9:00 AM");

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(31, 27, 58, 0.35)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 200,
        padding: 20,
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "#fff",
          borderRadius: 22,
          padding: 24,
          width: "100%",
          maxWidth: 420,
          boxShadow: "0 24px 60px -20px rgba(31,27,58,0.45)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Nuevo recordatorio</h3>
          <button
            onClick={onClose}
            style={{
              width: 32,
              height: 32,
              borderRadius: 10,
              border: "none",
              background: C.purpleTint,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
            }}
          >
            <X size={16} color={C.purple} />
          </button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div>
            <label style={labelStyle}>Título</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej. Estudiar Física"
              style={inputStyle}
            />
          </div>
          <div>
            <label style={labelStyle}>Descripción</label>
            <input
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="Detalle breve"
              style={inputStyle}
            />
          </div>
          <div style={{ display: "flex", gap: 12 }}>
            <div style={{ flex: 1 }}>
              <label style={labelStyle}>Categoría</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)} style={inputStyle}>
                {Object.keys(CATEGORY_META).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div style={{ display: "flex", gap: 12 }}>
            <div style={{ flex: 1 }}>
              <label style={labelStyle}>Fecha</label>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={inputStyle} />
            </div>
            <div style={{ flex: 1 }}>
              <label style={labelStyle}>Hora</label>
              <input
                value={time}
                onChange={(e) => setTime(e.target.value)}
                placeholder="9:00 AM"
                style={inputStyle}
              />
            </div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
          <button
            onClick={onClose}
            style={{
              flex: 1,
              padding: "12px 0",
              borderRadius: 14,
              border: `1px solid ${C.border}`,
              background: "#fff",
              color: C.inkSoft,
              fontWeight: 700,
              fontSize: 14,
              cursor: "pointer",
              fontFamily: "inherit",
            }}
          >
            Cancelar
          </button>
          <button
            onClick={() => {
              if (!title.trim()) return;
              onSave({ title: title.trim(), subtitle: subtitle.trim(), category, dueDate: date, dueTime: time });
            }}
            style={{
              flex: 1,
              padding: "12px 0",
              borderRadius: 14,
              border: "none",
              background: `linear-gradient(135deg, ${C.purple}, ${C.purpleDark})`,
              color: "#fff",
              fontWeight: 700,
              fontSize: 14,
              cursor: "pointer",
              fontFamily: "inherit",
            }}
          >
            Guardar
          </button>
        </div>
      </div>
    </div>
  );
}

const labelStyle = { display: "block", fontSize: 12.5, fontWeight: 600, color: C.inkSoft, marginBottom: 5 };
const inputStyle = {
  width: "100%",
  padding: "10px 12px",
  borderRadius: 12,
  border: `1px solid ${C.border}`,
  fontFamily: "inherit",
  fontSize: 13.5,
  color: C.ink,
  background: C.page,
};

/* ------------------------------------------------------------------ */
/*  main component                                                      */
/* ------------------------------------------------------------------ */
export default function RecordatoriosScreen() {
  const [data, setData] = useState(null);
  const [tab, setTab] = useState("todos");
  const [modalOpen, setModalOpen] = useState(false);
  const [openMenuId, setOpenMenuId] = useState(null);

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

  const todayISO = iso(new Date());

  const stats = useMemo(() => {
    if (!data) return null;
    const items = data.items;
    const total = items.length;
    const completados = items.filter((i) => i.status === "completado").length;
    const vencidos = items.filter((i) => i.status === "pendiente" && i.dueDate < todayISO).length;
    const pendientes = items.filter((i) => i.status === "pendiente").length - vencidos;

    const byCategory = {};
    items.forEach((i) => {
      byCategory[i.category] = (byCategory[i.category] || 0) + 1;
    });

    const upcoming = items
      .filter((i) => i.status !== "completado")
      .slice()
      .sort((a, b) => (a.dueDate > b.dueDate ? 1 : a.dueDate < b.dueDate ? -1 : 0));

    let filtered = upcoming;
    if (tab === "hoy") filtered = upcoming.filter((i) => i.dueDate === todayISO);
    else if (tab === "manana") filtered = upcoming.filter((i) => i.dueDate === iso(addDays(new Date(), 1)));
    else if (tab === "semana")
      filtered = upcoming.filter((i) => {
        const diff = Math.round((new Date(i.dueDate) - new Date(todayISO)) / 86400000);
        return diff >= 0 && diff <= 7;
      });

    return { total, completados, pendientes, vencidos, byCategory, filtered };
  }, [data, tab, todayISO]);

  const handleAddReminder = useCallback(
    async (fields) => {
      const next = {
        ...data,
        items: [
          ...data.items,
          {
            id: `r-${Date.now()}`,
            title: fields.title,
            subtitle: fields.subtitle || "Sin descripción",
            category: fields.category,
            dueDate: fields.dueDate,
            dueTime: fields.dueTime || "9:00 AM",
            status: "pendiente",
          },
        ],
      };
      setData(next);
      setModalOpen(false);
      await persist(next);
    },
    [data]
  );

  const toggleComplete = useCallback(
    async (id) => {
      const next = {
        ...data,
        items: data.items.map((i) =>
          i.id === id ? { ...i, status: i.status === "completado" ? "pendiente" : "completado" } : i
        ),
      };
      setData(next);
      setOpenMenuId(null);
      await persist(next);
    },
    [data]
  );

  const deleteReminder = useCallback(
    async (id) => {
      const next = { ...data, items: data.items.filter((i) => i.id !== id) };
      setData(next);
      setOpenMenuId(null);
      await persist(next);
    },
    [data]
  );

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
        Cargando recordatorios…
      </div>
    );
  }

  const TABS = [
    { key: "todos", label: "Todos" },
    { key: "hoy", label: "Hoy" },
    { key: "manana", label: "Mañana" },
    { key: "semana", label: "Próximos 7 días" },
  ];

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
        .rc-fade-in { animation: rcFadeIn 520ms cubic-bezier(0.22,1,0.36,1) both; }
        @keyframes rcFadeIn { from { opacity: 0; transform: translateY(8px);} to { opacity:1; transform:translateY(0);} }
        .rc-row { transition: background 160ms ease; }
        .rc-row:hover { background: ${C.purpleTint}55; }
        .rc-stat-grid { display:grid; grid-template-columns: repeat(1, minmax(0,1fr)); gap: 16px; }
        .rc-main-grid { display:grid; grid-template-columns: 1fr; gap: 18px; }
        @media (min-width: 620px) { .rc-stat-grid { grid-template-columns: repeat(2, minmax(0,1fr)); } }
        @media (min-width: 980px) { .rc-stat-grid { grid-template-columns: repeat(4, minmax(0,1fr)); } .rc-main-grid { grid-template-columns: 1.5fr 1fr; } }
        @media (min-width: 1400px) { .rc-shell { max-width: 1300px; margin: 0 auto; } }
        .rc-tab { transition: all 160ms ease; }
        .rc-icon-btn { transition: transform 160ms ease, background 160ms ease; }
        .rc-icon-btn:hover { transform: translateY(-1px); }
      `}</style>

      <div className="rc-shell" style={{ padding: "28px 20px 60px" }}>
        {/* header */}
        <div
          className="rc-fade-in"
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
              <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800, letterSpacing: -0.4 }}>Recordatorios</h1>
              <p style={{ margin: "2px 0 0", fontSize: 14, color: C.inkSoft, fontWeight: 500 }}>
                Organiza y recibe recordatorios importantes
              </p>
            </div>
          </div>

          <button
            onClick={() => setModalOpen(true)}
            className="rc-icon-btn"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "12px 20px",
              borderRadius: 16,
              border: "none",
              background: `linear-gradient(135deg, ${C.purple}, ${C.purpleDark})`,
              color: "#fff",
              fontWeight: 700,
              fontSize: 14,
              cursor: "pointer",
              fontFamily: "inherit",
              boxShadow: "0 10px 24px -10px rgba(99,85,232,0.55)",
            }}
          >
            <Plus size={17} strokeWidth={2.6} />
            Nuevo recordatorio
          </button>
        </div>

        {/* stat cards */}
        <div className="rc-stat-grid" style={{ marginBottom: 18 }}>
          <Card
            className="rc-fade-in"
            style={{ padding: 20, background: `linear-gradient(160deg, ${C.purpleTintCard}, #fff 70%)`, animationDelay: "40ms" }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
              <IconBubble bg={C.purpleTint} size={42}>
                <Bell size={19} color={C.purple} />
              </IconBubble>
              <span style={{ fontSize: 14, fontWeight: 600, color: C.inkSoft }}>Todos</span>
            </div>
            <div style={{ fontSize: 30, fontWeight: 800, marginBottom: 4 }}>{stats.total}</div>
            <div style={{ fontSize: 12.5, color: C.inkFaint, fontWeight: 500, marginBottom: 12 }}>recordatorios</div>
            <ProgressBar value={100} fillColor={C.purple} />
          </Card>

          <Card
            className="rc-fade-in"
            style={{ padding: 20, background: `linear-gradient(160deg, ${C.greenTint}, #fff 70%)`, animationDelay: "90ms" }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
              <IconBubble bg={C.greenTint} size={42}>
                <CheckCircle2 size={19} color={C.green} />
              </IconBubble>
              <span style={{ fontSize: 14, fontWeight: 600, color: C.inkSoft }}>Completados</span>
            </div>
            <div style={{ fontSize: 30, fontWeight: 800, marginBottom: 4 }}>{stats.completados}</div>
            <div style={{ fontSize: 12.5, color: C.inkFaint, fontWeight: 500, marginBottom: 12 }}>recordatorios</div>
            <ProgressBar value={stats.total ? (stats.completados / stats.total) * 100 : 0} fillColor={C.green} />
          </Card>

          <Card
            className="rc-fade-in"
            style={{ padding: 20, background: `linear-gradient(160deg, ${C.orangeTint}, #fff 70%)`, animationDelay: "140ms" }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
              <IconBubble bg={C.orangeTint} size={42}>
                <Clock size={19} color={C.orange} />
              </IconBubble>
              <span style={{ fontSize: 14, fontWeight: 600, color: C.inkSoft }}>Pendientes</span>
            </div>
            <div style={{ fontSize: 30, fontWeight: 800, marginBottom: 4 }}>{stats.pendientes}</div>
            <div style={{ fontSize: 12.5, color: C.inkFaint, fontWeight: 500, marginBottom: 12 }}>recordatorios</div>
            <ProgressBar value={stats.total ? (stats.pendientes / stats.total) * 100 : 0} fillColor={C.orange} />
          </Card>

          <Card
            className="rc-fade-in"
            style={{ padding: 20, background: `linear-gradient(160deg, ${C.redTint}, #fff 70%)`, animationDelay: "190ms" }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
              <IconBubble bg={C.redTint} size={42}>
                <CalendarX2 size={19} color={C.red} />
              </IconBubble>
              <span style={{ fontSize: 14, fontWeight: 600, color: C.inkSoft }}>Vencidos</span>
            </div>
            <div style={{ fontSize: 30, fontWeight: 800, marginBottom: 4 }}>{stats.vencidos}</div>
            <div style={{ fontSize: 12.5, color: C.inkFaint, fontWeight: 500, marginBottom: 12 }}>recordatorios</div>
            <ProgressBar value={stats.total ? (stats.vencidos / stats.total) * 100 : 0} fillColor={C.red} />
          </Card>
        </div>

        {/* main grid */}
        <div className="rc-main-grid">
          <Card className="rc-fade-in" style={{ padding: 22, animationDelay: "240ms" }}>
            <h3 style={{ fontSize: 16.5, fontWeight: 700, margin: "0 0 16px" }}>Próximos recordatorios</h3>

            <div
              style={{
                display: "flex",
                gap: 6,
                background: C.page,
                borderRadius: 14,
                padding: 5,
                marginBottom: 16,
                overflowX: "auto",
              }}
            >
              {TABS.map((t) => (
                <button
                  key={t.key}
                  onClick={() => setTab(t.key)}
                  className="rc-tab"
                  style={{
                    flex: "1 0 auto",
                    padding: "9px 14px",
                    borderRadius: 10,
                    border: "none",
                    background: tab === t.key ? "#fff" : "transparent",
                    color: tab === t.key ? C.purple : C.inkSoft,
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: "pointer",
                    fontFamily: "inherit",
                    boxShadow: tab === t.key ? "0 4px 10px -4px rgba(76,63,168,0.35)" : "none",
                    whiteSpace: "nowrap",
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div style={{ display: "flex", flexDirection: "column" }}>
              {stats.filtered.length === 0 && (
                <p style={{ fontSize: 13.5, color: C.inkFaint, padding: "20px 4px" }}>
                  No hay recordatorios en este rango.
                </p>
              )}
              {stats.filtered.map((item, idx) => {
                const meta = CATEGORY_META[item.category] || CATEGORY_META.Otros;
                const Icon = meta.icon;
                const isOverdue = item.dueDate < todayISO;
                return (
                  <div
                    key={item.id}
                    className="rc-row"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 14,
                      padding: "13px 6px",
                      borderTop: idx === 0 ? "none" : `1px solid ${C.border}`,
                      borderRadius: 12,
                      position: "relative",
                    }}
                  >
                    <IconBubble bg={meta.tint} size={44}>
                      <Icon size={19} color={meta.color} />
                    </IconBubble>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 14.5, fontWeight: 700 }}>{item.title}</div>
                      <div
                        style={{
                          fontSize: 12.5,
                          color: C.inkSoft,
                          fontWeight: 500,
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {item.subtitle}
                      </div>
                    </div>
                    <div style={{ textAlign: "right", flexShrink: 0 }}>
                      <div
                        style={{
                          fontSize: 12.5,
                          fontWeight: 700,
                          color: isOverdue ? C.red : C.inkSoft,
                          whiteSpace: "nowrap",
                        }}
                      >
                        {relativeDayLabel(item.dueDate, todayISO)}
                      </div>
                      <div style={{ fontSize: 12, color: C.inkFaint, fontWeight: 500, whiteSpace: "nowrap" }}>
                        {item.dueTime}
                      </div>
                    </div>
                    <button
                      onClick={() => toggleComplete(item.id)}
                      title="Marcar como completado"
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 11,
                        border: "none",
                        background: C.purpleTint,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        cursor: "pointer",
                        flexShrink: 0,
                      }}
                    >
                      <Bell size={16} color={C.purple} />
                    </button>
                    <div style={{ position: "relative", flexShrink: 0 }}>
                      <button
                        onClick={() => setOpenMenuId(openMenuId === item.id ? null : item.id)}
                        style={{
                          width: 30,
                          height: 30,
                          borderRadius: 10,
                          border: "none",
                          background: "transparent",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          cursor: "pointer",
                        }}
                      >
                        <MoreVertical size={17} color={C.inkFaint} />
                      </button>
                      {openMenuId === item.id && (
                        <div
                          style={{
                            position: "absolute",
                            top: "calc(100% + 4px)",
                            right: 0,
                            background: "#fff",
                            borderRadius: 12,
                            border: `1px solid ${C.border}`,
                            boxShadow: "0 12px 30px -12px rgba(76,63,168,0.35)",
                            zIndex: 30,
                            minWidth: 160,
                            overflow: "hidden",
                          }}
                        >
                          <div
                            onClick={() => toggleComplete(item.id)}
                            style={{ padding: "10px 14px", fontSize: 13, fontWeight: 600, cursor: "pointer" }}
                          >
                            Marcar completado
                          </div>
                          <div
                            onClick={() => deleteReminder(item.id)}
                            style={{ padding: "10px 14px", fontSize: 13, fontWeight: 600, cursor: "pointer", color: C.red }}
                          >
                            Eliminar
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div style={{ marginTop: 14, paddingTop: 14, borderTop: `1px solid ${C.border}` }}>
              <button
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  background: "none",
                  border: "none",
                  color: C.purple,
                  fontWeight: 700,
                  fontSize: 13.5,
                  cursor: "pointer",
                  fontFamily: "inherit",
                  padding: "4px 2px",
                }}
              >
                <CalendarDays size={16} />
                Ver calendario completo
              </button>
            </div>
          </Card>

          <Card className="rc-fade-in" style={{ padding: 22, animationDelay: "300ms" }}>
            <h3 style={{ fontSize: 16.5, fontWeight: 700, margin: "0 0 16px" }}>Categorías</h3>
            <div style={{ display: "flex", flexDirection: "column" }}>
              {Object.entries(CATEGORY_META).map(([name, meta], idx) => {
                const Icon = meta.icon;
                const count = stats.byCategory[name] || 0;
                return (
                  <div
                    key={name}
                    className="rc-row"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 12,
                      padding: "12px 6px",
                      borderTop: idx === 0 ? "none" : `1px solid ${C.border}`,
                      borderRadius: 12,
                    }}
                  >
                    <IconBubble bg={meta.tint} size={38}>
                      <Icon size={17} color={meta.color} />
                    </IconBubble>
                    <span style={{ flex: 1, fontSize: 14, fontWeight: 600 }}>{name}</span>
                    <span
                      style={{
                        minWidth: 28,
                        textAlign: "center",
                        padding: "3px 10px",
                        borderRadius: 999,
                        background: meta.tint,
                        color: meta.color,
                        fontSize: 12.5,
                        fontWeight: 700,
                      }}
                    >
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>

      {modalOpen && <NewReminderModal onClose={() => setModalOpen(false)} onSave={handleAddReminder} />}
    </div>
  );
}
