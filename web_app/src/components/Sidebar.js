import Link from "next/link";
import { usePathname } from "next/navigation";
import { api } from "../services/api";

export default function Sidebar({ isOpen = true, onToggle }) {
  const pathname = usePathname();
  const sidebarClass = isOpen ? "sidebar" : "sidebar closed";

  return (
    <aside className={sidebarClass}>
      <div className="sidebar-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "3rem" }}>
        <div className="sidebar-logo" style={{ margin: 0, textAlign: "left" }}>SaleAgent</div>
        <button 
          className="close-sidebar-btn" 
          onClick={onToggle}
          style={{
            background: "none",
            border: "none",
            fontSize: "1.5rem",
            color: "var(--text-muted)",
            cursor: "pointer",
            width: "auto",
            padding: "0 0.5rem",
            boxShadow: "none"
          }}
          aria-label="Close sidebar"
        >
          ✕
        </button>
      </div>
      <nav style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        <Link href="/dashboard" className={`nav-link ${pathname === '/dashboard' ? 'active' : ''}`}>
          Overview
        </Link>
        <Link href="/products" className={`nav-link ${pathname === '/products' ? 'active' : ''}`}>
          Tracked Products
        </Link>
        <Link href="/track" className={`nav-link ${pathname === '/track' ? 'active' : ''}`}>
          Track New
        </Link>
        <Link href="/codes" className={`nav-link ${pathname === '/codes' ? 'active' : ''}`}>
          Discount Codes
        </Link>
      </nav>
      <div>
        <button className="secondary" onClick={() => api.logout()}>Log Out</button>
      </div>
    </aside>
  );
}
