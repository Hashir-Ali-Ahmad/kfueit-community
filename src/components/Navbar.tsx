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
  LogIn
} from "lucide-react";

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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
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
    <nav className="bg-white border-b border-slate-200 fixed top-0 left-0 right-0 z-50 h-16 transition-all duration-300">
      <div className="max-w-7xl mx-auto px-4 h-full">
        <div className="flex justify-between items-center h-full">
          {/* LOGO */}
          <Link href="/" className="flex items-center gap-2 group relative z-50">
            <div className="p-1.5 bg-slate-900 rounded-lg text-white group-hover:bg-black transition-colors shadow-sm">
              <svg width="20" height="20" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-5 h-5">
                <path d="M10 8V24M10 16L22 8M10 16L22 24" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-lg text-slate-800 leading-tight group-hover:text-black transition-colors">
                KFUEIT
              </span>
              <span className="text-[10px] font-medium text-slate-500 tracking-wider uppercase group-hover:text-black transition-colors">
                Community
              </span>
            </div>
          </Link>

          {/* DESKTOP MENU */}
          <div className="hidden md:flex items-center gap-1">
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`
                    px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 flex items-center gap-2 border
                    ${
                      active
                        ? "bg-slate-100 text-slate-900 border-slate-200 shadow-sm"
                        : "text-slate-600 border-transparent hover:bg-slate-50 hover:text-slate-900"
                    }
                  `}
                >
                  <Icon className={`w-4 h-4 ${active ? "text-slate-900" : "text-slate-500"}`} />
                  {item.label}
                </Link>
              );
            })}
          </div>

          {/* USER SECTION - DESKTOP */}
          <div className="hidden md:flex items-center gap-4 pl-4 border-l border-slate-200">
            {session ? (
              <div className="flex items-center gap-4">
                <NotificationBell />
                <Link href="/profile" className="flex items-center gap-3 group">
                  <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-700 border border-slate-200 group-hover:border-slate-300 transition-colors">
                    <User className="w-4 h-4" />
                  </div>
                  <div className="flex flex-col items-start text-sm">
                    <span className="font-semibold text-slate-800 leading-none group-hover:text-slate-900 transition-colors">
                      {session.user?.name || "User"}
                    </span>
                    <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded border border-slate-200 font-medium mt-1">
                      {userRole}
                    </span>
                  </div>
                </Link>
                <Tooltip content="Logout" position="bottom">
                  <button
                    onClick={handleSignOut}
                    className="p-2 rounded-full cursor-pointer text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <LogOut className="w-5 h-5" />
                  </button>
                </Tooltip>
              </div>
            ) : (
              <Link
                href="/login"
                className="flex items-center cursor-pointer gap-2 px-5 py-2 rounded-full bg-black hover:bg-slate-800 text-white font-medium transition-all shadow-md shadow-slate-200 hover:shadow-slate-300"
              >
                <LogIn className="w-4 h-4" />
                <span>Login</span>
              </Link>
            )}
          </div>

          {/* MOBILE MENU & NOTIFICATIONS */}
          <div className="md:hidden flex items-center">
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
        className={`fixed inset-0 bg-white transform transition-all duration-300 ease-in-out md:hidden z-40 ${
          mobileMenuOpen ? "translate-y-0 opacity-100" : "-translate-y-full opacity-0 pointer-events-none"
        }`}
      >
        <div className="flex flex-col h-full pt-20 px-6">
          {/* USER INFO MOBILE */}
          {session && (
            <Link 
              href="/profile" 
              onClick={handleNavClick}
              className="mb-8 p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center gap-4 active:scale-95 transition-transform"
            >
              <div className="w-12 h-12 rounded-full bg-black/15 flex items-center justify-center text-black-600 border border-black-200 text-xl font-bold">
                {session.user?.name?.charAt(0).toUpperCase() || <User className="w-6 h-6"/>}
              </div>
              <div>
                <p className="font-bold text-slate-900 text-lg">{session.user?.name || "User"}</p>
                <p className="text-xs font-semibold text-black bg-blackpx-2 py-0.5 rounded-full inline-block mt-1">
                  {userRole}
                </p>
              </div>
            </Link>
          )}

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
                        ? "bg-black text-white shadow-lg shadow-black"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }
                  `}
                >
                  <Icon className={`w-6 h-6 ${active ? "text-white" : "text-slate-400"}`} />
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
                className="flex items-center justify-center gap-3 w-full px-6 py-4 rounded-2xl bg-red-50 text-red-600 font-bold hover:bg-red-100 transition-colors"
              >
                <LogOut className="w-6 h-6" />
                Sign Out
              </button>
            ) : (
              <Link
                href="/login"
                onClick={handleNavClick}
                className="flex items-center justify-center gap-3 w-full px-6 py-4 rounded-2xl bg-black text-white font-bold hover:bg-black transition-colors shadow-xl shadow-black"
              >
                <LogIn className="w-6 h-6" />
                Login to Community
              </Link>
            )}
            <p className="text-center text-slate-400 text-sm font-medium">
              KFUEIT Community v0.1.0
            </p>
          </div>
        </div>
      </div>
    </nav>
  );
}