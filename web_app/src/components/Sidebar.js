"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, Package, PlusCircle, Tag, Bell, User, LogOut, PanelLeftClose, PanelLeftOpen, Moon, Sun, Smartphone } from "lucide-react";
import { useTheme } from "./ThemeProvider";

export default function Sidebar({ isOpen = true, isMobile = false, onToggle }) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  const links = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/products", label: "Tracked Items", icon: Package },
    { href: "/track", label: "Track New Item", icon: PlusCircle },
    { href: "/codes", label: "Promo Codes", icon: Tag },
    { href: "/notifications", label: "Notifications", icon: Bell },
    { href: "/get-app", label: "Get Mobile App", icon: Smartphone },
    { href: "/profile", label: "Settings", icon: User },
  ];

  const sidebarClass = [
    "sidebar",
    !isOpen && !isMobile ? "collapsed" : "",
    isMobile && isOpen ? "mobile-open" : "",
  ].filter(Boolean).join(" ");

  const handleLogout = () => {
    localStorage.removeItem("token");
    router.push("/");
  };

  return (
    <aside className={sidebarClass}>
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <div className="logo-icon-badge">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
              <path d="M3 6h18" />
              <path d="M16 10a4 4 0 0 1-8 0" />
            </svg>
          </div>
          <span className="logo-text">SalePop</span>
        </div>
        {!isMobile && (
          <button
            className="sidebar-toggle-btn"
            onClick={onToggle}
            aria-label={isOpen ? "Collapse sidebar" : "Expand sidebar"}
            title={isOpen ? "Collapse menu" : "Expand menu"}
          >
            {isOpen ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}
          </button>
        )}
      </div>

      <nav className="nav-section">
        {links.map((link) => {
          const Icon = link.icon;
          const isActive = pathname === link.href;
          return (
            <div key={link.href} className="nav-link-wrapper">
              <Link
                href={link.href}
                className={`nav-link ${isActive ? "active" : ""}`}
                onClick={() => { if (isMobile) onToggle(); }}
              >
                <div className="nav-icon-box">
                  <Icon size={20} />
                </div>
                <span className="link-label">{link.label}</span>
              </Link>
              {!isOpen && !isMobile && (
                <div className="sidebar-tooltip">{link.label}</div>
              )}
            </div>
          );
        })}
      </nav>

      <div className="sidebar-bottom">
        <div className="nav-link-wrapper" style={{ marginBottom: "0.35rem" }}>
          <button
            type="button"
            className="nav-link"
            onClick={toggleTheme}
            title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
          >
            <div className="nav-icon-box">
              {isDark ? <Sun size={18} /> : <Moon size={18} />}
            </div>
            <span className="link-label">{isDark ? "Light Mode" : "Dark Mode"}</span>
          </button>
          {!isOpen && !isMobile && (
            <div className="sidebar-tooltip">{isDark ? "Light Mode" : "Dark Mode"}</div>
          )}
        </div>

        <div className="nav-link-wrapper">
          <button className="sidebar-logout-btn nav-link" onClick={handleLogout} title="Log Out">
            <div className="nav-icon-box">
              <LogOut size={18} />
            </div>
            <span className="link-label">Log Out</span>
          </button>
          {!isOpen && !isMobile && (
            <div className="sidebar-tooltip">Log Out</div>
          )}
        </div>
      </div>
    </aside>
  );
}
