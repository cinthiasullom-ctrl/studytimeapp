import React, { useEffect, useMemo, useState, useCallback } from "react";
import {
  ArrowLeft,
  User,
  Lock,
  Mail,
  Bell,
  Moon,
  Palette,
  Globe,
  Target,
  Clock,
  BatteryCharging,
  CloudUpload,
  Trash2,
  ChevronRight,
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
  red: "#F1685E",
  redTint: "#FDECEA",
  ink: "#1F1B3A",
  inkSoft: "#6E6A85",
  inkFaint: "#A6A2BC",
  border: "#EFEDF9",
  page: "#FAFAFD",
};

const STORAGE_KEY = "studytime:configuracion-data";
const DATA_KEYS_TO_WIPE = [
  "studytime:configuracion-data",
  "studytime:estadisticas-data",
  "studytime:recordatorios-data",
];

const THEME_OPTIONS = ["Claro", "Oscuro", "Sistema"];
const LANGUAGE_OPTIONS = ["Español", "English", "Português"];
const BREAK_OPTIONS = [10, 15, 20, 25, 30];

function defaultSettings() {
  return {
    email: "usuario@email.com",
    notifications: true,
    darkMode: false,
    theme: "Claro",
    language: "Español",
    breakMinutes: 25,
  };
}

async function loadOrSeed() {
  try {
    const res = await window.storage.get(STORAGE_KEY, false);
    if (res && res.value) return JSON.parse(res.value);
    throw new Error("empty");
  } catch (e) {
    const seeded = defaultSettings();
    try {
      await window.storage.set(STORAGE_KEY, JSON.stringify(seeded), false);
    } catch (err) {
      /* keep working in-memory */
    }
    return seeded;
  }
}

async function persist(settings) {
  try {
    await window.storage.set(STORAGE_KEY, JSON.stringify(settings), false);
  } catch (e) {
    /* ignore */
  }
}

/* ------------------------------------------------------------------ */
/*  UI atoms                                                            */
/* ------------------------------------------------------------------ */
function Card({ children, style }) {
  return (
    <div
      style={{
        background: "#fff",
        borderRadius: 22,
        border: `1px solid ${C.border}`,
        boxShadow: "0 8px 24px -12px rgba(76, 63, 168, 0.14)",
        overflow: "hidden",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

function IconBubble({ children, bg = C.purpleTint, size = 42 }) {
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

function Toggle({ checked, onChange }) {
  return (
    <button
      onClick={onChange}
      aria-pressed={checked}
      style={{
        width: 46,
        height: 27,
        borderRadius: 999,
        border: "none",
        background: checked ? `linear-gradient(135deg, ${C.purple}, ${C.purpleDark})` : "#E3E1F0",
        position: "relative",
        cursor: "pointer",
        flexShrink: 0,
        transition: "background 220ms ease",
        padding: 0,
      }}
    >
      <span
        style={{
          position: "absolute",
          top: 3,
          left: checked ? 22 : 3,
          width: 21,
          height: 21,
          borderRadius: "50%",
          background: "#fff",
          boxShadow: "0 2px 6px rgba(31,27,58,0.25)",
          transition: "left 220ms cubic-bezier(0.22,1,0.36,1)",
        }}
      />
    </button>
  );
}

function Row({ icon, iconBg, title, subtitle, right, onClick, isLast }) {
  return (
    <div
      onClick={onClick}
      className="cfg-row"
      style={{
        display: "flex",
        alignItems: "center",
        gap: 14,
        padding: "16px 18px",
        borderBottom: isLast ? "none" : `1px solid ${C.border}`,
        cursor: onClick ? "pointer" : "default",
      }}
    >
      <IconBubble bg={iconBg}>{icon}</IconBubble>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 14.5, fontWeight: 700 }}>{title}</div>
        <div
          style={{
            fontSize: 12.5,
            color: C.inkSoft,
            fontWeight: 500,
            marginTop: 2,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {subtitle}
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>{right}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  confirm-delete modal                                                */
/* ------------------------------------------------------------------ */
function ConfirmDeleteModal({ onClose, onConfirm }) {
  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(31,27,58,0.35)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 200,
        padding: 20,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "#fff",
          borderRadius: 22,
          padding: 24,
          width: "100%",
          maxWidth: 380,
          boxShadow: "0 24px 60px -20px rgba(31,27,58,0.45)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>¿Eliminar todos los datos?</h3>
          <button
            onClick={onClose}
            style={{
              width: 30,
              height: 30,
              borderRadius: 10,
              border: "none",
              background: C.purpleTint,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
            }}
          >
            <X size={15} color={C.purple} />
          </button>
        </div>
        <p style={{ fontSize: 13.5, color: C.inkSoft, lineHeight: 1.5, margin: "0 0 20px" }}>
          Esta acción borrará tus estadísticas, recordatorios y preferencias guardadas en este dispositivo. No se
          puede deshacer.
        </p>
        <div style={{ display: "flex", gap: 10 }}>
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
            onClick={onConfirm}
            style={{
              flex: 1,
              padding: "12px 0",
              borderRadius: 14,
              border: "none",
              background: C.red,
              color: "#fff",
              fontWeight: 700,
              fontSize: 14,
              cursor: "pointer",
              fontFamily: "inherit",
            }}
          >
            Eliminar
          </button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  main component                                                      */
/* ------------------------------------------------------------------ */
export default function ConfiguracionScreen() {
  const [settings, setSettings] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    let mounted = true;
    loadOrSeed().then((s) => {
      if (!mounted) return;
      setSettings(s);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 1800);
    return () => clearTimeout(t);
  }, [toast]);

  const update = useCallback((patch) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      persist(next);
      return next;
    });
  }, []);

  const cycleTheme = useCallback(() => {
    setSettings((prev) => {
      const idx = THEME_OPTIONS.indexOf(prev.theme);
      const next = { ...prev, theme: THEME_OPTIONS[(idx + 1) % THEME_OPTIONS.length] };
      persist(next);
      return next;
    });
  }, []);

  const cycleLanguage = useCallback(() => {
    setSettings((prev) => {
      const idx = LANGUAGE_OPTIONS.indexOf(prev.language);
      const next = { ...prev, language: LANGUAGE_OPTIONS[(idx + 1) % LANGUAGE_OPTIONS.length] };
      persist(next);
      return next;
    });
  }, []);

  const cycleBreak = useCallback(() => {
    setSettings((prev) => {
      const idx = BREAK_OPTIONS.indexOf(prev.breakMinutes);
      const next = { ...prev, breakMinutes: BREAK_OPTIONS[(idx + 1) % BREAK_OPTIONS.length] };
      persist(next);
      return next;
    });
  }, []);

  const handleWipeData = useCallback(async () => {
    for (const key of DATA_KEYS_TO_WIPE) {
      try {
        await window.storage.delete(key, false);
      } catch (e) {
        /* key may not exist, ignore */
      }
    }
    const fresh = defaultSettings();
    setSettings(fresh);
    await persist(fresh);
    setConfirmOpen(false);
    setToast("Se eliminaron los datos guardados en este dispositivo.");
  }, []);

  const sections = useMemo(() => {
    if (!settings) return [];
    return [
      {
        title: "Cuenta",
        rows: [
          {
            icon: <User size={19} color={C.purple} />,
            title: "Información personal",
            subtitle: "Actualiza tus datos personales",
            right: <ChevronRight size={18} color={C.inkFaint} />,
            onClick: () => setToast("Abriendo información personal…"),
          },
          {
            icon: <Lock size={19} color={C.purple} />,
            title: "Cambiar contraseña",
            subtitle: "Asegura tu cuenta",
            right: <ChevronRight size={18} color={C.inkFaint} />,
            onClick: () => setToast("Abriendo cambio de contraseña…"),
          },
          {
            icon: <Mail size={19} color={C.purple} />,
            title: "Correo electrónico",
            subtitle: "Gestiona tu correo asociado",
            right: (
              <>
                <span style={{ fontSize: 13, color: C.inkFaint, fontWeight: 600 }}>{settings.email}</span>
                <ChevronRight size={18} color={C.inkFaint} />
              </>
            ),
            onClick: () => setToast("Abriendo edición de correo…"),
          },
        ],
      },
      {
        title: "Preferencias",
        rows: [
          {
            icon: <Bell size={19} color={C.purple} />,
            title: "Notificaciones",
            subtitle: "Configura cómo y cuándo recibes recordatorios",
            right: <Toggle checked={settings.notifications} onChange={() => update({ notifications: !settings.notifications })} />,
          },
          {
            icon: <Moon size={19} color={C.purple} />,
            title: "Modo oscuro",
            subtitle: "Activa el modo oscuro de la aplicación",
            right: <Toggle checked={settings.darkMode} onChange={() => update({ darkMode: !settings.darkMode })} />,
          },
          {
            icon: <Palette size={19} color={C.purple} />,
            title: "Tema de la aplicación",
            subtitle: "Elige el tema que prefieras",
            right: (
              <>
                <span style={{ fontSize: 13, color: C.inkFaint, fontWeight: 600 }}>{settings.theme}</span>
                <ChevronRight size={18} color={C.inkFaint} />
              </>
            ),
            onClick: cycleTheme,
          },
          {
            icon: <Globe size={19} color={C.purple} />,
            title: "Idioma",
            subtitle: "Selecciona el idioma de la aplicación",
            right: (
              <>
                <span style={{ fontSize: 13, color: C.inkFaint, fontWeight: 600 }}>{settings.language}</span>
                <ChevronRight size={18} color={C.inkFaint} />
              </>
            ),
            onClick: cycleLanguage,
          },
        ],
      },
      {
        title: "Estudio",
        rows: [
          {
            icon: <Target size={19} color={C.purple} />,
            title: "Metas de estudio",
            subtitle: "Define tus metas diarias y semanales",
            right: <ChevronRight size={18} color={C.inkFaint} />,
            onClick: () => setToast("Abriendo metas de estudio…"),
          },
          {
            icon: <Clock size={19} color={C.purple} />,
            title: "Horario de estudio",
            subtitle: "Configura tus horarios de estudio",
            right: <ChevronRight size={18} color={C.inkFaint} />,
            onClick: () => setToast("Abriendo horario de estudio…"),
          },
          {
            icon: <BatteryCharging size={19} color={C.purple} />,
            title: "Descansos",
            subtitle: "Ajusta la duración de tus descansos",
            right: (
              <>
                <span style={{ fontSize: 13, color: C.inkFaint, fontWeight: 600 }}>{settings.breakMinutes} min</span>
                <ChevronRight size={18} color={C.inkFaint} />
              </>
            ),
            onClick: cycleBreak,
          },
        ],
      },
      {
        title: "Datos y seguridad",
        rows: [
          {
            icon: <CloudUpload size={19} color={C.purple} />,
            title: "Copia de seguridad",
            subtitle: "Guarda una copia de tus datos",
            right: <ChevronRight size={18} color={C.inkFaint} />,
            onClick: () => setToast("Generando copia de seguridad…"),
          },
          {
            icon: <Trash2 size={19} color={C.red} />,
            iconBg: C.redTint,
            title: "Eliminar datos",
            subtitle: "Elimina todos los datos de la aplicación",
            right: <ChevronRight size={18} color={C.inkFaint} />,
            onClick: () => setConfirmOpen(true),
          },
        ],
      },
    ];
  }, [settings, cycleTheme, cycleLanguage, cycleBreak, update]);

  if (!settings) {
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
        Cargando configuración…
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
        .cfg-fade-in { animation: cfgFadeIn 520ms cubic-bezier(0.22,1,0.36,1) both; }
        @keyframes cfgFadeIn { from { opacity: 0; transform: translateY(8px);} to { opacity:1; transform:translateY(0);} }
        .cfg-row:hover { background: ${C.purpleTint}55; }
        .cfg-shell { max-width: 640px; margin: 0 auto; }
        @media (min-width: 860px) { .cfg-shell { max-width: 760px; } }
        @media (min-width: 1200px) { .cfg-shell { max-width: 860px; } }
        .cfg-toast { animation: cfgToastIn 240ms ease both; }
        @keyframes cfgToastIn { from { opacity:0; transform: translate(-50%, 10px);} to { opacity:1; transform: translate(-50%, 0);} }
      `}</style>

      <div className="cfg-shell" style={{ padding: "28px 20px 60px" }}>
        {/* header */}
        <div className="cfg-fade-in" style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 24 }}>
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
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, letterSpacing: -0.4 }}>Configuración</h1>
            <p style={{ margin: "2px 0 0", fontSize: 13.5, color: C.inkSoft, fontWeight: 500 }}>
              Personaliza tu experiencia en StudyTime
            </p>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          {sections.map((section, sIdx) => (
            <div key={section.title} className="cfg-fade-in" style={{ animationDelay: `${60 + sIdx * 60}ms` }}>
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 800,
                  color: C.purple,
                  textTransform: "uppercase",
                  letterSpacing: 0.4,
                  margin: "0 4px 10px",
                }}
              >
                {section.title}
              </div>
              <Card>
                {section.rows.map((row, rIdx) => (
                  <Row
                    key={row.title}
                    icon={row.icon}
                    iconBg={row.iconBg || C.purpleTint}
                    title={row.title}
                    subtitle={row.subtitle}
                    right={row.right}
                    onClick={row.onClick}
                    isLast={rIdx === section.rows.length - 1}
                  />
                ))}
              </Card>
            </div>
          ))}
        </div>
      </div>

      {confirmOpen && <ConfirmDeleteModal onClose={() => setConfirmOpen(false)} onConfirm={handleWipeData} />}

      {toast && (
        <div
          className="cfg-toast"
          style={{
            position: "fixed",
            bottom: 28,
            left: "50%",
            transform: "translateX(-50%)",
            background: C.ink,
            color: "#fff",
            padding: "12px 20px",
            borderRadius: 14,
            fontSize: 13.5,
            fontWeight: 600,
            boxShadow: "0 16px 40px -16px rgba(31,27,58,0.55)",
            zIndex: 300,
            whiteSpace: "nowrap",
          }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}
