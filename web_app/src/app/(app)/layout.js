"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Menu } from "lucide-react";
import Sidebar from "../../components/Sidebar";
import Footer from "../../components/Footer";

export default function AppLayout({ children }) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/");
    } else {
      setMounted(true);
    }
  }, [router]);

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth <= 899;
      setIsMobile(mobile);
      if (mobile) {
        setSidebarOpen(false);
      } else {
        setSidebarOpen(true);
      }
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  if (!mounted) return null;

  const toggleSidebar = () => setSidebarOpen((prev) => !prev);

  const mainMarginLeft = isMobile
    ? "0"
    : sidebarOpen
    ? "var(--sidebar-width)"
    : "var(--sidebar-collapsed-width)";

  return (
    <div className="app-container">
      {/* Mobile top bar */}
      {isMobile && (
        <div className="mobile-topbar">
          <div className="sidebar-logo" style={{ gap: "0.5rem" }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--rose-dusty)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
              <path d="M3 6h18" />
              <path d="M16 10a4 4 0 0 1-8 0" />
            </svg>
            <span className="logo-text">SalePop</span>
          </div>
          <button className="sidebar-toggle-btn" onClick={toggleSidebar} aria-label="Open menu">
            <Menu size={20} />
          </button>
        </div>
      )}

      {/* Sidebar overlay for mobile */}
      {isMobile && sidebarOpen && (
        <div className="sidebar-overlay visible" onClick={toggleSidebar} />
      )}

      <div className="app-main-wrapper">
        <Sidebar isOpen={sidebarOpen} isMobile={isMobile} onToggle={toggleSidebar} />
        <div
          className="app-content-area"
          style={{
            marginLeft: mainMarginLeft,
            transition: "margin-left 0.25s cubic-bezier(0.25, 0.8, 0.25, 1)",
            width: "100%",
            display: "flex",
            flexDirection: "column",
            minHeight: "100vh"
          }}
        >
          <main className="main-content">
            {children}
          </main>
          <Footer />
        </div>
      </div>
    </div>
  );
}
