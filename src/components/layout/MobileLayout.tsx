import React, { useEffect, useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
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
} from "lucide-react";
import { settingsService } from "../../services/settingsService";
import { useWorkoutStore } from "../../store/useWorkoutStore";
import { useAuthStore } from "../../store/useAuthStore";
import { ToastContainer } from "../ui/ToastContainer";

export function MobileLayout() {
  const { profile } = useAuthStore();
  const [settings, setSettings] = useState<any>(
    settingsService.getLocalSettings(),
  );
  const { isActive } = useWorkoutStore();
  const [isModalOpen, setIsModalOpen] = useState(false);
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

  const isWidgetEnabled = (id: string) => {
    if (!settings?.enabled_home_widgets) return true;
    return settings.enabled_home_widgets.includes(id);
  };

  const showStore =
    isWidgetEnabled("store") && settings?.show_store_to_athletes !== false;
  const showLibrary = isWidgetEnabled("library") || true; // Default true if not specified
  const showAwards = isWidgetEnabled("progress") || isWidgetEnabled("metrics");

  const primaryColor = settings?.primary_color || "#6366f1";
  let bgClass = "bg-black";
  let bgInlineStyle: any = {};

  if (mobileTheme === "light") {
    bgClass = "bg-zinc-50";
    if (settings?.background_style === "pure_black") {
      bgClass = "bg-white";
    } else if (settings?.background_style === "coal_vignette") {
      bgInlineStyle = {
        background: "radial-gradient(circle at center, #f4f4f5 0%, #e4e4e7 100%)",
      };
    } else if (settings?.background_style === "brand_glow") {
      bgInlineStyle = {
        background: `radial-gradient(circle at 50% 100%, ${primaryColor}13 0%, #fafafa 85%)`,
      };
    } else if (settings?.background_style === "brand_aurora") {
      bgInlineStyle = {
        background: `linear-gradient(180deg, ${primaryColor}0a 0%, #fafafa 70%, ${primaryColor}15 100%)`,
      };
    }
  } else {
    if (settings?.background_style === "pure_black") {
      bgClass = "bg-[#000000]";
    } else if (settings?.background_style === "coal_vignette") {
      bgInlineStyle = {
        background: "radial-gradient(circle at center, #121215 0%, #000000 100%)",
      };
    } else if (settings?.background_style === "brand_glow") {
      bgInlineStyle = {
        background: `radial-gradient(circle at 50% 100%, ${primaryColor}13 0%, #000000 85%)`,
      };
    } else if (settings?.background_style === "brand_aurora") {
      bgInlineStyle = {
        background: `linear-gradient(180deg, ${primaryColor}06 0%, #000000 70%, ${primaryColor}0a 100%)`,
      };
    }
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
  if (showStore && !isParticular)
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
  if (!isParticular) {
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
      className={`min-h-screen ${bgClass} ${mobileTheme === "light" ? "light-theme" : ""} text-white font-sans flex flex-col relative transition-all duration-700 overflow-hidden`}
      style={bgInlineStyle}
    >
      <ToastContainer />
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
