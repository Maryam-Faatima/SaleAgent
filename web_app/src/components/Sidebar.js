import Link from "next/link";
import { usePathname } from "next/navigation";
import { api } from "../services/api";

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <div className="sidebar">
      <div className="sidebar-logo">SaleAgent</div>
      
      <nav style={{ flex: 1 }}>
        <Link 
          href="/dashboard" 
          className={`nav-link ${pathname === '/dashboard' ? 'active' : ''}`}
        >
          Overview
        </Link>
        <Link 
          href="/products" 
          className={`nav-link ${pathname === '/products' ? 'active' : ''}`}
        >
          Track Products
        </Link>
        <Link 
          href="/codes" 
          className={`nav-link ${pathname === '/codes' ? 'active' : ''}`}
        >
          Discount Codes
        </Link>
      </nav>

      <div>
        <button className="secondary" onClick={() => api.logout()}>
          Log Out
        </button>
      </div>
    </div>
  );
}
