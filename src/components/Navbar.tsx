"use client";

import { useState } from "react";
import { useSession, signOut } from "next-auth/react";
import { toast } from "sonner";
import Link from "next/link";
import { usePathname } from "next/navigation";

interface NavItem {
  label: string;
  href: string;
  roles: string[];
  icon?: string;
}

const navItems: NavItem[] = [
  { label: "Feed", href: "/", roles: ["USER", "ADMIN", "SUPER_ADMIN"], icon: "📰" },
  { label: "Create Post", href: "/create-post", roles: ["USER", "ADMIN", "SUPER_ADMIN"], icon: "✏️" },
  { label: "Harassment Complaints", href: "/harassment", roles: ["ADMIN", "SUPER_ADMIN"], icon: "⚠️" },
  { label: "Moderation", href: "/admin", roles: ["ADMIN", "SUPER_ADMIN"], icon: "🛡️" },
  { label: "Super Admin", href: "/super-admin", roles: ["SUPER_ADMIN"], icon: "👑" },
];

export default function Navbar() {
  const { data: session } = useSession();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const userRole = (session?.user as any)?.role || "USER";
  const pathname = usePathname() || "/";

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  const visibleNavItems = navItems.filter((item) => item.roles.includes(userRole));

  const handleSignOut = async () => {
    setMobileMenuOpen(false);
    toast.success("Logged out");
    await signOut({ redirect: true, callbackUrl: "/login" });
  };

  const handleNavClick = () => {
    setMobileMenuOpen(false);
  };

  return (
    <nav className="bg-white/80 border-b w-full border-blue-900  fixed top-0 z-50">
      <div className=" mx-auto px-4 sm:px-6 lg:px-12">
        <div className="flex justify-between items-center h-16">
          {/* LOGO */}
          <Link href="/" className="flex items-center gap-2 font-bold text-xl text-blue-900 hover:text-blue-950 transition">
            <span className="text-2xl">🎓</span>
            <span className="hidden sm:inline"> Community</span>
            <span className="sm:hidden">Community</span>
          </Link>

          {/* DESKTOP MENU */}
          <div className="hidden md:flex items-center gap-1">
            {visibleNavItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`px-3 py-2 rounded-md text-sm font-medium transition duration-200 flex items-center gap-2 ${
                  isActive(item.href)
                    ? "bg-blue-50 text-blue-900"
                    : "text-gray-700 hover:bg-gray-100 hover:text-blue-900"
                }`}
              >
                {item.icon}
                {item.label}
              </Link>
            ))}
          </div>

          {/* USER SECTION - DESKTOP */}
          <div className="hidden md:flex items-center gap-4">
            {session ? (
              <>
                <div className="flex items-center gap-2 px-3 py-2 bg-gray-100 rounded-md">
                  <span className="text-sm text-gray-700">👤 {session.user?.name || "User"}</span>
                  <span className="text-xs bg-gray-600 text-white px-2 py-1 rounded-full font-semibold">{userRole}</span>
                </div>
                <button
                  onClick={handleSignOut}
                  className="px-4 py-2 rounded-md bg-red-600 hover:bg-red-700 cursor-pointer text-white font-medium transition duration-200"
                >
                  Logout
                </button>
              </>
            ) : (
              <Link
                href="/login"
                className="px-4 py-2 rounded-md bg-blue-900 hover:bg-blue-950 text-white font-medium transition duration-200"
              >
                Login
              </Link>
            )}
          </div>

          {/* MOBILE MENU BUTTON */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden inline-flex items-center justify-center p-2 rounded-md text-gray-700 hover:bg-gray-100 focus:outline-none transition"
            aria-label="Toggle menu"
          >
            <svg
              className={`h-6 w-6 transition-transform ${mobileMenuOpen ? "rotate-90" : ""}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              {mobileMenuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* MOBILE MENU DRAWER OVERLAY */}
      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/40 backdrop-blur-sm md:hidden z-30" 
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* MOBILE MENU DRAWER */}
      <div
        className={`fixed top-0 left-0 bottom-0 w-full sm:w-80 bg-white/80 backdrop-blur-xl border-r border-white/20 shadow-2xl transform transition-all duration-300 ease-in-out md:hidden z-40 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex flex-col h-full overflow-hidden">

          {/* MOBILE DRAWER HEADER (logo + close) */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
            <Link href="/" className="flex items-center gap-2 font-bold text-lg text-gray-900">
              <span className="text-2xl">🎓</span>
              <span className="sm:inline">Community</span>
            </Link>
            <button
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close menu"
              className="p-2 rounded-md hover:bg-gray-100 transition"
            >
              <svg className="h-6 w-6 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* NAVIGATION ITEMS */}
          <div className="flex-1 overflow-y-auto px-2 py-4 space-y-1">
            {visibleNavItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={handleNavClick}
                className={`block px-4 py-3 text-base font-medium transition duration-200 flex items-center gap-3 border-l-4 ${
                  isActive(item.href)
                    ? "text-blue-900 bg-blue-50 border-blue-900"
                    : "text-gray-700 border-transparent hover:bg-blue-50 hover:text-blue-900 hover:border-blue-900"
                }`}
              >
                <span className="text-lg">{item.icon}</span>
                {item.label}
              </Link>
            ))}
          </div>

          {/* USER SECTION - MOBILE */}
          <div className="p-4 space-y-3 border-t border-gray-200">
            {session ? (
              <>
                <div className="flex items-center gap-3 px-4 py-3 bg-gray-100 rounded-lg">
                  <span className="text-xl">👤</span>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-gray-900">{session.user?.name || "User"}</p>
                    <p className="text-xs text-blue-600 font-semibold">{userRole}</p>
                  </div>
                </div>
                <button
                  onClick={handleSignOut}
                  className="w-full px-4 py-3 rounded-lg bg-red-600 hover:bg-red-700 text-white font-medium transition duration-200 flex items-center justify-center gap-2"
                >
                   Logout
                </button>
              </>
            ) : (
              <Link
                href="/login"
                onClick={handleNavClick}
                className="block w-full px-4 py-3 rounded-lg bg-blue-900 hover:bg-blue-700 text-white font-medium text-center transition duration-200"
              >
                Login
              </Link>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
