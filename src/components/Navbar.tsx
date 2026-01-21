"use client";

import { useState } from "react";
import { useSession, signOut } from "next-auth/react";
import { toast } from "sonner";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Tooltip from "@/components/Tooltip";
import NotificationBell from "@/components/NotificationBell";
import {
  Newspaper,
  PenSquare,
  AlertTriangle,
  Shield,
  Crown,
  LogOut,
  Menu,
  X,
  User,
  LogIn,
  Sun,
  Moon,
  Palette
} from "lucide-react";
import { useTheme, themes } from "@/components/ThemeProvider";

interface NavItem {
  label: string;
  href: string;
  roles: string[];
  icon: React.ElementType;
}

const navItems: NavItem[] = [
  { label: "Feed", href: "/", roles: ["USER", "MODERATOR", "ADMIN", "SUPER_ADMIN", "OWNER"], icon: Newspaper },
  { label: "Create Post", href: "/create-post", roles: ["USER", "MODERATOR", "ADMIN", "SUPER_ADMIN", "OWNER"], icon: PenSquare },
  { label: "Harassment Complaints", href: "/harassment", roles: ["SUPER_ADMIN", "OWNER"], icon: AlertTriangle },
  { label: "Moderation", href: "/moderation", roles: ["MODERATOR", "SUPER_ADMIN", "OWNER"], icon: Shield },
  { label: "Admin", href: "/admin", roles: ["SUPER_ADMIN", "OWNER"], icon: Crown },
];

export default function Navbar() {
  const { data: session } = useSession();
  const { theme, setTheme, accentColor, setAccentColor } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);

  const rawRole = (session?.user as any)?.role || "USER";
  const userRole = 
    rawRole === "USER" ? "Student" :
    rawRole === "ADMIN" ? "Faculty" :
    rawRole === "MODERATOR" ? "Moderator" :
    rawRole === "SUPER_ADMIN" ? "Admin" :
    rawRole === "OWNER" ? "Owner" : rawRole;

  const pathname = usePathname() || "/";

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  const visibleNavItems = navItems.filter((item) => {
    // Special check for Harassment Complaints badge
    if (item.href === "/harassment") {
        const isCommittee = (session?.user as any)?.badges?.includes("HARASSMENT_COMMITTEE");
        const isOwnerOrSuper = rawRole === "SUPER_ADMIN" || rawRole === "OWNER";
        return isCommittee || isOwnerOrSuper;
    }
    return item.roles.includes(rawRole);
  });

  const handleSignOut = async () => {
    setMobileMenuOpen(false);
    toast.success("Logged out");
    await signOut({ redirect: true, callbackUrl: "/login" });
  };

  const handleNavClick = () => {
    setMobileMenuOpen(false);
  };

  return (
    <nav className="bg-card border-b border-border fixed top-0 left-0 right-0 z-50 h-16 transition-all duration-300">
      <div className="max-w-7xl mx-auto px-4 h-full">
        <div className="hidden md:flex items-center justify-between h-full gap-4">
          {/* LEFT: LOGO */}
          <div className="flex justify-start items-center shrink-0">
            <Link href="/" className="flex items-center gap-2 group relative z-50">
              <div className="p-1.5 bg-foreground rounded-lg text-background transition-colors shadow-sm">
                <svg width="20" height="20" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-5 h-5">
                  <path d="M10 8V24M10 16L22 8M10 16L22 24" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <div className="flex flex-col leading-none">
                <span className="font-bold text-lg text-foreground transition-colors">
                  KFUEIT
                </span>
                <span className="text-[11px] font-bold text-muted-foreground tracking-widest uppercase transition-colors">
                  Community
                </span>
              </div>
            </Link>
          </div>

          {/* CENTER: DESKTOP MENU */}
          <div className="hidden md:flex justify-center items-center gap-1 xl:gap-2 flex-1 min-w-0">
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`
                    px-2 lg:px-3 py-2 rounded-full text-xs lg:text-sm font-medium transition-all duration-200 flex items-center gap-1.5 border whitespace-nowrap
                    ${
                      active
                        ? "bg-secondary text-foreground border-border shadow-sm"
                        : "text-muted-foreground border-transparent hover:bg-secondary/50 hover:text-foreground"
                    }
                  `}
                >
                  <Icon className={`w-4 h-4 ${active ? "text-foreground" : "text-muted-foreground"}`} />
                  <span className="hidden lg:block">{item.label}</span>
                </Link>
              );
            })}
          </div>

          {/* RIGHT: ACTIONS & USER */}
          <div className="flex items-center gap-2 shrink-0">
            {/* UTILITIES (Palette, Theme, Notifications) */}
            <div className="flex items-center gap-1 sm:gap-2 pr-2 sm:pr-4 border-r border-border">
               <div className="relative">
                  <button 
                  onClick={() => setShowColorPicker(!showColorPicker)}
                  className="p-2 rounded-xl hover:bg-secondary transition-all cursor-pointer text-muted-foreground hover:text-foreground active:scale-95 border border-transparent hover:border-border"
                  >
                    <Palette size={19} style={{ color: accentColor }} />
                  </button>
                  
                  {showColorPicker && (
                    <div className="absolute top-14 right-0 bg-card/95 backdrop-blur-xl border border-border rounded-2xl shadow-2xl p-5 w-[280px] z-[60] animate-in fade-in zoom-in-95 duration-200">
                      <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-3 px-1">
                        Accent Color
                      </p>
                      <div className="grid grid-cols-7 gap-3">
                        {Object.entries(themes).map(([name, color]) => (
                          <button
                            key={name}
                            onClick={() => {
                              setAccentColor(color);
                              setShowColorPicker(false);
                            }}
                            className={`w-7 h-7 rounded-full cursor-pointer transition-all duration-300 relative flex items-center justify-center group/color ${
                              accentColor === color 
                                ? 'ring-2 ring-accent ring-offset-2 ring-offset-card scale-110 shadow-lg' 
                                : 'hover:scale-125'
                            }`}
                            style={{ backgroundColor: color }}
                          >
                            {accentColor === color && (
                              <div className="w-1.5 h-1.5 rounded-full bg-white shadow-sm animate-in zoom-in duration-300" />
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
               </div>

               <button
                  onClick={() => setTheme(theme === "light" ? "dark" : "light")}
                  className="p-2 rounded-xl hover:bg-secondary transition-all cursor-pointer text-muted-foreground hover:text-foreground active:scale-95 border border-transparent hover:border-border"
                >
                  {theme === "light" ? <Moon size={19} /> : <Sun size={19} />}
               </button>

               {session && <NotificationBell />}
            </div>

            {/* USER SECTION */}
            <div className="flex items-center gap-2 pl-2">
            {session ? (
              <div className="flex items-center gap-2 sm:gap-4">
                <Link href="/profile" className="flex items-center gap-3 group whitespace-nowrap">
                  <div className="w-8 h-8 rounded-xl bg-secondary flex items-center justify-center text-foreground border border-border group-hover:border-accent transition-all duration-300 group-hover:shadow-lg group-hover:shadow-accent/5">
                    <User className="w-4.5 h-4.5 transition-transform group-hover:scale-110" />
                  </div>
                  <div className="hidden lg:flex items-center gap-2">
                    <span className="font-bold text-sm text-foreground transition-colors">
                      {session.user?.name?.split(' ')[0] || "User"}
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-tighter bg-accent/10 text-accent px-1.5 py-0.5 rounded-md border border-accent/20">
                      {userRole}
                    </span>
                  </div>
                </Link>
                <Tooltip content="Logout" position="bottom">
                  <button
                    onClick={handleSignOut}
                    className="p-2 rounded-xl cursor-pointer text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all border border-transparent hover:border-destructive/20 active:scale-95"
                  >
                    <LogOut className="w-4.5 h-4.5" />
                  </button>
                </Tooltip>
              </div>
            ) : (
              <Link
                href="/login"
                className="flex items-center cursor-pointer gap-2 px-4 py-1.5 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground font-medium transition-all shadow-md shadow-black/10 hover:shadow-black/20 text-sm whitespace-nowrap"
              >
                <LogIn className="w-4 h-4" />
                <span>Login</span>
              </Link>
            )}
            </div>
          </div>
        </div>

        {/* MOBILE & TABLET LAYOUT */}
        <div className="md:hidden flex justify-between items-center h-full">
          <Link href="/" className="flex items-center gap-2 group relative z-50">
             <div className="p-1.5 bg-foreground rounded-lg text-background transition-colors shadow-sm">
                <svg width="20" height="20" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-5 h-5">
                  <path d="M10 8V24M10 16L22 8M10 16L22 24" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <span className="font-bold text-lg text-foreground">KFUEIT</span>
          </Link>
          <div className="flex items-center gap-2">

            {session && <NotificationBell />}
            
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors relative z-50"
              aria-label="Toggle menu"
              >
              {mobileMenuOpen ? (
                <X className="w-6 h-6" />
              ) : (
                <Menu className="w-6 h-6" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* MOBILE MENU FULL SCREEN DRAWER */}
      <div
        className={`fixed inset-0 bg-background transform transition-all duration-300 ease-in-out md:hidden z-40 overflow-y-auto h-[100dvh] scrollbar-hide ${
          mobileMenuOpen ? "translate-y-0 opacity-100 " : "-translate-y-full opacity-0 pointer-events-none"
        }`}
      >
        <div className="flex flex-col min-h-full pt-20 px-6">
          {/* USER INFO MOBILE */}
          {session && (
            <Link 
              href="/profile" 
              onClick={handleNavClick}
              className="mb-6 p-4 bg-secondary rounded-2xl border border-border flex items-center justify-between active:scale-95 transition-transform"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-accent flex items-center justify-center text-accent-foreground text-xl font-bold">
                  {session.user?.name?.charAt(0).toUpperCase() || <User className="w-6 h-6"/>}
                </div>
                <div>
                  <p className="font-bold text-foreground text-lg">{session.user?.name || "User"}</p>
                  <p className="text-xs font-semibold text-muted-foreground">
                    {userRole}
                  </p>
                </div>
              </div>
              
              <div className="flex flex-col gap-2">
                 <button 
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setTheme(theme === "light" ? "dark" : "light");
                  }}
                  className="p-2 rounded-full bg-card border border-border text-foreground shadow-sm"
                 >
                    {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
                 </button>
              </div>
            </Link>
          )}

          {/* ACCENT COLOR MOBILE */}
          <div className="mb-8 p-4 bg-secondary rounded-2xl border border-border">
             <div className="flex items-center justify-between mb-3 text-sm font-bold text-foreground">
                <div className="flex items-center gap-2">
                   <Palette size={16} style={{ color: accentColor }} />
                   Accent Color
                </div>
             </div>
             <div className="flex flex-wrap gap-3 justify-center bg-card/50 p-4 rounded-xl border border-border/50">
                {Object.entries(themes).map(([name, color]) => (
                  <button
                    key={name}
                    onClick={() => setAccentColor(color)}
                    className={`w-8 h-8 rounded-full cursor-pointer transition-all duration-300 relative flex items-center justify-center active:scale-90 ${
                      accentColor === color 
                        ? 'ring-2 ring-accent ring-offset-2 ring-offset-secondary scale-110 shadow-lg' 
                        : 'hover:scale-110'
                    }`}
                    style={{ backgroundColor: color }}
                  >
                    {accentColor === color && (
                      <div className="w-1.5 h-1.5 rounded-full bg-white shadow-sm animate-in zoom-in duration-300" />
                    )}
                  </button>
                ))}
             </div>
          </div>

          {/* NAVIGATION ITEMS */}
          <div className="flex-1 space-y-2">
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={handleNavClick}
                  className={`
                    flex items-center gap-4 px-5 py-4 rounded-2xl transition-all duration-200
                    ${
                      active
                        ? "bg-primary text-primary-foreground shadow-lg shadow-black/10"
                        : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                    }
                  `}
                >
                  <Icon className={`w-6 h-6 ${active ? "text-primary-foreground" : "text-muted-foreground"}`} />
                  <span className="font-bold text-lg">{item.label}</span>
                </Link>
              );
            })}
          </div>

          {/* FOOTER ACTIONS */}
          <div className="py-8 space-y-4">
            {session ? (
              <button
                onClick={handleSignOut}
                className="flex items-center justify-center gap-3 w-full px-6 py-4 rounded-2xl bg-destructive/10 text-destructive font-bold hover:bg-destructive/20 transition-colors"
              >
                <LogOut className="w-6 h-6" />
                Sign Out
              </button>
            ) : (
              <Link
                href="/login"
                onClick={handleNavClick}
                className="flex items-center justify-center gap-3 w-full px-6 py-4 rounded-2xl bg-primary text-primary-foreground font-bold hover:bg-primary/90 transition-colors shadow-xl shadow-black/5"
              >
                <LogIn className="w-6 h-6" />
                Login to Community
              </Link>
            )}
            <p className="text-center text-muted-foreground text-sm font-medium">
              KFUEIT Community 
            </p>
          </div>
        </div>
      </div>
    </nav>
  );
}