import React, { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate, useLocation } from "react-router-dom";
import {
  Home,
  Search,
  Zap,
  Award,
  User,
  ShoppingBag,
  Calendar,
  Apple,
  Users,
  Receipt,
  Bell,
  X,
  AlertCircle,
} from "lucide-react";
import { settingsService } from "../../services/settingsService";
import { useWorkoutStore } from "../../store/useWorkoutStore";
import { useAuthStore } from "../../store/useAuthStore";
import { ToastContainer } from "../ui/ToastContainer";
import { motion, AnimatePresence } from "motion/react";

export function MobileLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { profile } = useAuthStore();
  const [settings, setSettings] = useState<any>(
    settingsService.getLocalSettings(),
  );
  const { isActive } = useWorkoutStore();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showPushNotification, setShowPushNotification] = useState(false);
  const [mobileTheme, setMobileTheme] = useState<string>(() => {
    return localStorage.getItem("flexflow-mobile-theme-mode") || "dark";
  });

  useEffect(() => {
    settingsService.getSettings().then(setSettings);

    const onSettingsChanged = (e: any) => setSettings(e.detail);
    window.addEventListener("app-settings-changed", onSettingsChanged);

    const onModalStateChanged = (e: any) => {
      setIsModalOpen(!!e.detail?.open);
    };
    window.addEventListener("mobile-modal-state", onModalStateChanged);

    const onMobileThemeChanged = (e: any) => {
      setMobileTheme(e.detail || localStorage.getItem("flexflow-mobile-theme-mode") || "dark");
    };
    window.addEventListener("mobile-theme-changed", onMobileThemeChanged);

    return () => {
      window.removeEventListener("app-settings-changed", onSettingsChanged);
      window.removeEventListener("mobile-modal-state", onModalStateChanged);
      window.removeEventListener("mobile-theme-changed", onMobileThemeChanged);
    };
  }, []);

  useEffect(() => {
    if (profile && (profile.role === 'user' || !profile.role)) {
      const isFullNamePlaceholder = !profile.full_name || 
        profile.full_name === 'Atleta' || 
        profile.full_name === 'Usuario Monster' || 
        profile.full_name === 'Usuario Fitness Pro' || 
        (profile.email && profile.full_name === profile.email.split('@')[0]);

      const hasMissing = isFullNamePlaceholder || !profile.phone || !profile.birth_date || !profile.height_cm || !profile.age || !profile.gender;

      if (hasMissing) {
        const timer = setTimeout(() => {
          setShowPushNotification(true);
        }, 1500);
        return () => clearTimeout(timer);
      }
    }
  }, [profile]);

  const isFullNamePlaceholder = !profile?.full_name || 
    profile?.full_name === 'Atleta' || 
    profile?.full_name === 'Usuario Monster' || 
    profile?.full_name === 'Usuario Fitness Pro' || 
    (profile?.email && profile?.full_name === profile?.email.split('@')[0]);

  const missingFields: string[] = [];
  if (profile && (profile.role === 'user' || !profile.role)) {
    if (isFullNamePlaceholder) missingFields.push("Nombre");
    if (!profile.phone) missingFields.push("Celular");
    if (!profile.birth_date) missingFields.push("Cumpleaños");
    if (!profile.height_cm || !profile.age || !profile.gender) missingFields.push("Datos Físicos");
  }

  const handlePushClick = () => {
    setShowPushNotification(false);
    navigate("/mobile/profile?openSettings=true");
  };

  const isWidgetEnabled = (id: string) => {
    if (!settings?.enabled_home_widgets) return true;
    return settings.enabled_home_widgets.includes(id);
  };

  const showStore =
    isWidgetEnabled("store") && settings?.show_store_to_athletes !== false;
  const showLibrary = isWidgetEnabled("library") || true; // Default true if not specified
  const showAwards = isWidgetEnabled("progress") || isWidgetEnabled("metrics");

  const primaryColor = settings?.primary_color || "#6366f1";
  let bgClass = "bg-[#0c0c0e]";
  let bgInlineStyle: any = {};

  const bgStyle = settings?.background_style || "brand_glow";

  if (bgStyle === "pure_black") {
    bgClass = "bg-[#000000]";
  } else if (bgStyle === "coal_vignette") {
    bgInlineStyle = {
      background: "radial-gradient(circle at center, #121215 0%, #000000 100%)",
    };
  } else if (bgStyle === "brand_glow") {
    bgInlineStyle = {
      background: `radial-gradient(circle at 50% 100%, ${primaryColor}22 0%, #000000 85%)`,
    };
  } else if (bgStyle === "brand_aurora") {
    bgInlineStyle = {
      background: `radial-gradient(ellipse at top, ${primaryColor}22 0%, transparent 60%), radial-gradient(ellipse at bottom, ${primaryColor}18 0%, #000000 90%)`,
    };
  } else if (bgStyle === "ocean_deep") {
    bgInlineStyle = {
      background: 'radial-gradient(circle at 50% 0%, #0f172a 0%, #020617 75%, #000000 100%)'
    };
  } else if (bgStyle === "cyber_violet") {
    bgInlineStyle = {
      background: 'radial-gradient(circle at 50% 0%, #2e1065 0%, #090514 75%, #000000 100%)'
    };
  } else if (bgStyle === "amber_sunset") {
    bgInlineStyle = {
      background: 'radial-gradient(circle at 50% 0%, #451a03 0%, #0c0a09 75%, #000000 100%)'
    };
  } else if (bgStyle === "bio_emerald") {
    bgInlineStyle = {
      background: 'radial-gradient(circle at 50% 0%, #064e3b 0%, #022c22 75%, #000000 100%)'
    };
  } else if (bgStyle === "slate_clean") {
    bgInlineStyle = {
      background: 'linear-gradient(180deg, #1e293b 0%, #0f172a 100%)'
    };
  }

  const isParticular = localStorage.getItem("flexflow-experience-type") === "particular";

  const allLinks = [];
  allLinks.push({
    to: "/mobile",
    end: true,
    element: <Home className="w-4 h-4" />,
    id: "home",
  });
  if (isWidgetEnabled("routines"))
    allLinks.push({
      to: "/mobile/library",
      element: <Search className="w-4 h-4" />,
      id: "library",
    });
  if (
    !isParticular &&
    ((profile?.role as string) === "coach" ||
    (profile?.role as string) === "admin")
  )
    allLinks.push({
      to: "/mobile/coach",
      element: <Users className="w-4 h-4" />,
      id: "coach",
    });
  if (showStore)
    allLinks.push({
      to: "/mobile/store",
      element: <ShoppingBag className="w-4 h-4" />,
      id: "store",
    });

  allLinks.push({
    to: "/mobile/history",
    element: <Calendar className="w-4 h-4" />,
    id: "history",
  });
  if (showStore) {
    allLinks.push({
      to: "/mobile/purchases",
      element: <Receipt className="w-4 h-4" />,
      id: "purchases",
    });
  }
  if (showAwards)
    allLinks.push({
      to: "/mobile/awards",
      element: <Award className="w-4 h-4" />,
      id: "awards",
    });
  allLinks.push({
    to: "/mobile/nutrition",
    element: <Apple className="w-4 h-4" />,
    id: "nutrition",
  });
  allLinks.push({
    to: "/mobile/profile",
    element: <User className="w-4 h-4" />,
    id: "profile",
  });

  const middleIndex = Math.floor(allLinks.length / 2);
  allLinks.splice(middleIndex, 0, {
    to: "/mobile/active",
    element: <Zap className="w-4 h-4" />,
    id: "train",
  });

  return (
    <div
      className={`min-h-dvh ${bgClass} ${mobileTheme === "light" ? "light-theme" : ""} text-white font-sans flex flex-col relative transition-all duration-700 overflow-hidden pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]`}
      style={bgInlineStyle}
    >
      <ToastContainer />

      {/* simulated push notification from top */}
      <AnimatePresence>
        {showPushNotification && (
          <motion.div
            initial={{ y: -100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -100, opacity: 0 }}
            transition={{ type: "spring", stiffness: 120, damping: 15 }}
            className="fixed top-4 left-4 right-4 z-[999]"
          >
            <div 
              onClick={handlePushClick}
              className="bg-zinc-950/95 border border-zinc-850 rounded-3xl p-4 shadow-[0_20px_40px_rgba(0,0,0,0.6)] backdrop-blur-xl relative flex flex-col gap-2.5 active:scale-98 transition-transform cursor-pointer"
            >
              <div className="flex items-center justify-between w-full">
                <div className="flex items-center gap-2">
                  <div 
                    className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
                    style={{ backgroundColor: settings?.primary_color || "#6366f1" }}
                  >
                    <Bell className="w-3.5 h-3.5 text-black" />
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-zinc-400">Monster</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[9px] font-bold text-zinc-500 uppercase">ahora</span>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowPushNotification(false);
                    }}
                    className="w-5 h-5 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-450 hover:text-white transition-colors"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              </div>
              <div className="flex items-start gap-3 pl-1">
                <div className="w-8 h-8 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center shrink-0 mt-0.5">
                  <AlertCircle className="w-5 h-5 text-amber-500" />
                </div>
                <div className="flex-1 space-y-1">
                  <h4 className="text-xs font-black text-white uppercase italic tracking-wide">¡Dile Hola a tu Perfil Completo!</h4>
                  <p className="text-[11px] text-zinc-400 leading-normal">
                    Faltan algunos datos en tu perfil: <span className="text-amber-400 font-bold">{missingFields.join(", ")}</span>. Completa tu información para un seguimiento óptimo y activar todas las funciones.
                  </p>
                </div>
              </div>
              <div className="pt-1.5 border-t border-zinc-900/50 flex justify-end">
                <div 
                  className="px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest text-[#000000] hover:opacity-90 transition-opacity"
                  style={{ backgroundColor: settings?.primary_color || "#6366f1" }}
                >
                  Configurar
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 🏛️ ATHLETE AMBIENT BRAND BACKDROP */}
      {settings?.banner_url && (
        <div
          className="absolute inset-0 pointer-events-none z-0 opacity-[4%] mix-blend-color-dodge bg-cover bg-center filter blur-3xl scale-110 select-none overflow-hidden transition-all duration-1000"
          style={{ backgroundImage: `url(${settings.banner_url})` }}
        />
      )}

      {/* Main Content Area */}
      <main className="flex-1 pb-32 relative z-10 bg-transparent">
        <Outlet />
      </main>

      {/* Bottom Navigation */}
      <nav className={`fixed bottom-6 left-2 right-2 z-50 transition-all duration-300 ${isModalOpen ? 'opacity-0 pointer-events-none translate-y-10' : 'opacity-100'}`}>
        <div className="bg-zinc-900/90 backdrop-blur-3xl border border-white/5 rounded-[2.5rem] px-1.5 py-2.5 flex items-center justify-between shadow-[0_20px_50px_rgba(0,0,0,0.8)] relative">
          <div className="flex flex-1 justify-between items-center">
            {allLinks.map((link) => {
              if (link.id === "train") {
                return (
                  <div
                    key="train"
                    className="flex-1 flex justify-center relative select-none"
                  >
                    <NavLink
                      to="/mobile/active"
                      state={isActive ? { continueSession: true } : undefined}
                      className="w-12 h-12 rounded-full flex items-center justify-center shadow-2xl hover:scale-110 active:scale-95 transition-all outline-none absolute z-10"
                      style={{
                        backgroundColor: settings?.primary_color || "#6366f1",
                        boxShadow: `0 8px 25px ${settings?.primary_color || "#6366f1"}66`,
                        WebkitTapHighlightColor: "transparent",
                        top: "-2rem",
                      }}
                    >
                      <Zap
                        className={`w-5.5 h-5.5 text-black fill-black ${isActive ? "animate-pulse" : ""}`}
                      />
                    </NavLink>
                    {/* Placeholder div to take up space in the flex container for the absolute button */}
                    <div className="w-12 h-12" />
                  </div>
                );
              }
              return (
                <NavLink
                  key={link.id}
                  to={link.to}
                  end={link.end}
                  className={({ isActive }) =>
                    `p-1.5 flex-1 min-w-0 rounded-2xl transition-all duration-300 flex justify-center items-center ${isActive ? "bg-opacity-10" : "text-zinc-500 hover:text-zinc-300"}`
                  }
                  style={({ isActive }) =>
                    isActive
                      ? {
                          backgroundColor: `${settings?.primary_color || "#6366f1"}1A`,
                          color: settings?.primary_color || "#6366f1",
                        }
                      : {}
                  }
                >
                  {link.element}
                </NavLink>
              );
            })}
          </div>
        </div>
      </nav>
    </div>
  );
}
