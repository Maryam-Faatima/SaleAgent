"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Sidebar from "../../components/Sidebar";

export default function AppLayout({ children }) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/");
    } else {
      setMounted(true);
    }
  }, [router]);

  // Automatically close sidebar on smaller screen sizes
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth <= 992) {
        setSidebarOpen(false);
      } else {
        setSidebarOpen(true);
      }
    };
    handleResize(); // Initial check
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  if (!mounted) return null;

  const toggleSidebar = () => setSidebarOpen(!sidebarOpen);

  return (
    <div className="app-container">
      <button className="sidebar-toggle" onClick={toggleSidebar} aria-label="Toggle navigation">
        ☰
      </button>
      <Sidebar isOpen={sidebarOpen} />
      <main 
        className="main-content" 
        style={{ 
          paddingLeft: sidebarOpen ? "calc(var(--sidebar-width) + 2rem)" : "2rem",
          paddingRight: "2rem"
        }}
      >
        {children}
      </main>
    </div>
  );
}
