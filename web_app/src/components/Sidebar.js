import Link from "next/link";
import { usePathname } from "next/navigation";
import { api } from "../services/api";

export default function Sidebar({ isOpen = true }) {
  const pathname = usePathname();
  const sidebarClass = isOpen ? "sidebar" : "sidebar closed";

  return (
    <aside className={sidebarClass}>
      <div className="sidebar-logo">SaleAgent</div>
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
