import Link from "next/link";
import { Mail, Globe, Code, Heart } from "lucide-react";

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="app-footer">
      <div className="footer-content">
        {/* Brand & Tagline */}
        <div className="footer-brand">
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.6rem" }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--rose-dusty)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
              <path d="M3 6h18" />
              <path d="M16 10a4 4 0 0 1-8 0" />
            </svg>
            <h3 style={{ margin: 0, fontSize: "1.35rem", color: "var(--rose-dusty)", fontFamily: "var(--font-heading)" }}>
              SalePop
            </h3>
          </div>
          <p className="footer-tagline">
            "Building the tools I wish existed — one full-stack idea at a time."
          </p>
          <div className="footer-author" style={{ fontSize: "0.85rem", color: "rgba(255, 255, 255, 0.8)", fontWeight: 600, marginTop: "0.5rem" }}>
            Created by <span style={{ color: "#ffffff" }}>Maryam Fatima</span>
          </div>
        </div>

        {/* Quick Links */}
        <div className="footer-section">
          <h4>Navigation</h4>
          <ul className="footer-links">
            <li><Link href="/dashboard">Dashboard</Link></li>
            <li><Link href="/products">Tracked Products</Link></li>
            <li><Link href="/codes">Discount Codes</Link></li>
            <li><Link href="/notifications">Notifications</Link></li>
            <li><Link href="/profile">Profile &amp; Settings</Link></li>
            <li><Link href="/get-app">Get the App</Link></li>
          </ul>
        </div>

        <div className="footer-section">
          <h4>Legal &amp; Support</h4>
          <ul className="footer-links">
            <li><a href="#privacy">Privacy Policy</a></li>
            <li><a href="#terms">Terms of Service</a></li>
            <li><a href="#support">Support Center</a></li>
          </ul>
        </div>

        {/* Contact & Socials */}
        <div className="footer-section contact-section">
          <h4>Connect &amp; Contact</h4>
          <div className="footer-contact-links">
            <a
              href="mailto:maryam.faatim4@gmail.com"
              className="contact-link-pill"
              title="Email Maryam Fatima"
            >
              <Mail size={18} />
              <span>maryam.faatim4@gmail.com</span>
            </a>

            <div className="social-icon-row">
              <a
                href="https://www.linkedin.com/in/maryam-fatima-6637312b0/"
                target="_blank"
                rel="noopener noreferrer"
                className="social-icon-btn"
                aria-label="LinkedIn Profile"
                title="LinkedIn"
              >
                <Globe size={20} />
              </a>

              <a
                href="https://github.com/Maryam-Faatima"
                target="_blank"
                rel="noopener noreferrer"
                className="social-icon-btn"
                aria-label="GitHub Profile"
                title="GitHub"
              >
                <Code size={20} />
              </a>
            </div>
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <p style={{ margin: 0 }}>
          © {currentYear} SalePop by Maryam Fatima. All rights reserved. Crafted for smart deal tracking.
        </p>
      </div>
    </footer>
  );
}
