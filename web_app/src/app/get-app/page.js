"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Smartphone,
  Download,
  CheckCircle,
  Terminal,
  Package,
  Wifi,
  Bell,
  ShoppingBag,
  Tag,
  ArrowLeft,
  ExternalLink,
  GitBranch,
  Cpu,
  MonitorSmartphone,
} from "lucide-react";
import Footer from "../../components/Footer";

const steps = [
  {
    number: "01",
    icon: GitBranch,
    title: "Clone the Repository",
    description: "Pull the source code from GitHub to your local machine.",
    code: `git clone https://github.com/Maryam-Faatima/SaleAgent.git
cd SaleAgent/mobile_app`,
  },
  {
    number: "02",
    icon: Package,
    title: "Install Dependencies",
    description: "Install all required Node.js packages with npm.",
    code: `npm install`,
  },
  {
    number: "03",
    icon: Cpu,
    title: "Install Expo Go on Your Phone",
    description:
      "Download the Expo Go app from the App Store (iOS) or Google Play (Android). It lets you run the app instantly — no build step needed.",
    links: [
      { label: "App Store (iOS)", href: "https://apps.apple.com/app/expo-go/id982107779" },
      { label: "Google Play (Android)", href: "https://play.google.com/store/apps/details?id=host.exp.exponent" },
    ],
  },
  {
    number: "04",
    icon: Terminal,
    title: "Start the Development Server",
    description: "Run the Expo development server. A QR code will appear in your terminal.",
    code: `npx expo start`,
  },
  {
    number: "05",
    icon: MonitorSmartphone,
    title: "Scan & Launch",
    description:
      "Open Expo Go on your phone, tap \"Scan QR Code\", and point it at the terminal QR code. The app will load instantly over your local network.",
  },
];

const features = [
  { icon: ShoppingBag, title: "Price Tracking", desc: "Monitor any product URL in real-time" },
  { icon: Bell, title: "Instant Alerts", desc: "Push notifications when prices drop" },
  { icon: Tag, title: "Promo Codes", desc: "Save and copy discount codes on the go" },
  { icon: Wifi, title: "Live Sync", desc: "Syncs with the web app instantly" },
];

export default function GetAppPage() {
  const [copiedIdx, setCopiedIdx] = useState(null);

  const handleCopy = (text, idx) => {
    navigator.clipboard.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 2000);
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", background: "var(--bg-base)" }}>
      {/* Nav */}
      <nav className="landing-nav">
        <div className="sidebar-logo">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: "var(--rose-dusty)" }}>
            <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
            <path d="M3 6h18" />
            <path d="M16 10a4 4 0 0 1-8 0" />
          </svg>
          <span style={{ color: "#fff" }}>SalePop</span>
        </div>
        <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
          <Link href="/" className="btn-outline" style={{ borderColor: "rgba(255,255,255,0.4)", color: "#fff", padding: "0.5rem 1.25rem", display: "inline-flex", alignItems: "center", gap: "0.4rem", fontSize: "0.9rem" }}>
            <ArrowLeft size={16} /> Back to Home
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="get-app-hero">
        <div className="get-app-hero-inner">
          <div className="get-app-hero-text">
            <div className="get-app-badge">
              <Smartphone size={16} />
              <span>React Native · Expo · iOS &amp; Android</span>
            </div>
            <h1>SalePop Mobile App</h1>
            <p>
              Track prices, receive push notifications, and manage your promo codes —
              all from your phone. The SalePop mobile app is built with React Native
              and Expo, syncing seamlessly with the web platform.
            </p>
            <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", marginTop: "1.5rem" }}>
              <a
                href="https://github.com/Maryam-Faatima/SaleAgent"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary"
                style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem" }}
              >
                <Download size={18} /> View on GitHub
              </a>
              <a
                href="https://expo.dev/@maryam-faatima/mobile_app"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-outline"
                style={{ borderColor: "rgba(255,255,255,0.5)", color: "#fff", display: "inline-flex", alignItems: "center", gap: "0.5rem" }}
              >
                <ExternalLink size={18} /> Expo Project Page
              </a>
            </div>
          </div>
          <div className="get-app-hero-visual">
            <div className="phone-frame">
              <div className="phone-notch" />
              <div className="phone-screen">
                {/* Simulated app screen */}
                <div className="sim-topbar">
                  <span style={{ fontWeight: 700, fontSize: "0.95rem", color: "var(--rose-dusty)" }}>SalePop</span>
                  <Bell size={16} style={{ color: "rgba(255,255,255,0.6)" }} />
                </div>
                <div className="sim-section-label">Dashboard</div>
                <div className="sim-stat-row">
                  <div className="sim-stat"><span className="sim-stat-num">6</span><span className="sim-stat-lbl">Tracked</span></div>
                  <div className="sim-stat"><span className="sim-stat-num">3</span><span className="sim-stat-lbl">Alerts</span></div>
                  <div className="sim-stat"><span className="sim-stat-num">12</span><span className="sim-stat-lbl">Codes</span></div>
                </div>
                <div className="sim-card">
                  <div className="sim-card-title">Nike Air Max 90</div>
                  <div className="sim-price-row">
                    <span className="sim-price-old">$149.99</span>
                    <span className="sim-price-new">$89.99</span>
                    <span className="sim-drop">–40%</span>
                  </div>
                  <div className="sim-progress">
                    <div className="sim-progress-fill" style={{ width: "80%" }} />
                  </div>
                </div>
                <div className="sim-card" style={{ opacity: 0.7 }}>
                  <div className="sim-card-title">Sony WH-1000XM5</div>
                  <div className="sim-price-row">
                    <span className="sim-price-old">$349.00</span>
                    <span className="sim-price-new">$269.00</span>
                    <span className="sim-drop">–23%</span>
                  </div>
                  <div className="sim-progress">
                    <div className="sim-progress-fill" style={{ width: "55%" }} />
                  </div>
                </div>
                <div className="sim-notif">
                  <Bell size={12} style={{ color: "var(--rose-dusty)", flexShrink: 0 }} />
                  <span>Price dropped on Nike Air Max!</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Strip */}
      <section style={{ background: "var(--bg-surface)", padding: "3rem clamp(1.5rem, 5vw, 5rem)" }}>
        <div style={{ maxWidth: 1100, margin: "0 auto" }}>
          <h2 style={{ textAlign: "center", marginBottom: "2rem", fontSize: "clamp(1.4rem, 2.5vw, 2rem)" }}>
            Everything in your pocket
          </h2>
          <div className="get-app-features-grid">
            {features.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="get-app-feature-card">
                <div className="get-app-feature-icon">
                  <Icon size={22} />
                </div>
                <h3>{title}</h3>
                <p>{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Installation Steps */}
      <section style={{ padding: "4rem clamp(1.5rem, 5vw, 5rem)", background: "var(--bg-base)" }}>
        <div style={{ maxWidth: 820, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: "3rem" }}>
            <h2 style={{ fontSize: "clamp(1.5rem, 3vw, 2.25rem)", marginBottom: "0.75rem" }}>
              Installation Guide
            </h2>
            <p style={{ color: "var(--text-secondary)", fontSize: "1rem", maxWidth: 540, margin: "0 auto" }}>
              Get the SalePop mobile app running on your device in under 5 minutes.
              No app store account required — just Expo Go.
            </p>
          </div>

          <div className="steps-timeline">
            {steps.map((step, idx) => {
              const Icon = step.icon;
              return (
                <div key={step.number} className="timeline-step">
                  <div className="timeline-step-left">
                    <div className="timeline-icon-wrap">
                      <Icon size={20} />
                    </div>
                    {idx < steps.length - 1 && <div className="timeline-connector" />}
                  </div>
                  <div className="timeline-step-body">
                    <div className="timeline-step-num">{step.number}</div>
                    <h3 className="timeline-step-title">{step.title}</h3>
                    <p className="timeline-step-desc">{step.description}</p>

                    {step.code && (
                      <div className="code-block-wrapper">
                        <pre className="code-block">{step.code}</pre>
                        <button
                          className="code-copy-btn"
                          onClick={() => handleCopy(step.code, idx)}
                          title="Copy to clipboard"
                        >
                          {copiedIdx === idx ? (
                            <><CheckCircle size={14} /> Copied!</>
                          ) : (
                            "Copy"
                          )}
                        </button>
                      </div>
                    )}

                    {step.links && (
                      <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", marginTop: "0.75rem" }}>
                        {step.links.map((l) => (
                          <a
                            key={l.label}
                            href={l.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-primary"
                            style={{ fontSize: "0.85rem", padding: "0.5rem 1rem", display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
                          >
                            <Download size={14} /> {l.label}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Requirements box */}
          <div className="requirements-box">
            <h3 style={{ marginBottom: "1rem" }}>Prerequisites</h3>
            <ul className="requirements-list">
              <li><CheckCircle size={16} /> <span><strong>Node.js</strong> v18 or later — <a href="https://nodejs.org" target="_blank" rel="noopener noreferrer">nodejs.org</a></span></li>
              <li><CheckCircle size={16} /> <span><strong>npm</strong> v9+ (bundled with Node.js)</span></li>
              <li><CheckCircle size={16} /> <span><strong>Expo Go</strong> app on your iOS or Android phone</span></li>
              <li><CheckCircle size={16} /> <span>Your phone and computer on the <strong>same Wi-Fi network</strong></span></li>
              <li><CheckCircle size={16} /> <span>A <strong>SalePop account</strong> — <Link href="/?view=signup" style={{ color: "var(--rose-dusty)", fontWeight: 600 }}>create one free</Link></span></li>
            </ul>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section style={{ background: "linear-gradient(135deg, var(--purple-deep-2) 0%, var(--purple-deep) 60%, var(--mauve) 100%)", padding: "4rem clamp(1.5rem, 5vw, 5rem)", textAlign: "center" }}>
        <h2 style={{ color: "#fff", fontSize: "clamp(1.5rem, 3vw, 2.25rem)", marginBottom: "1rem" }}>
          Ready to save smarter?
        </h2>
        <p style={{ color: "rgba(255,255,255,0.75)", maxWidth: 500, margin: "0 auto 2rem auto", fontSize: "1rem" }}>
          Create a free account on the web, then install the mobile app to track prices wherever you are.
        </p>
        <div style={{ display: "flex", gap: "1rem", justifyContent: "center", flexWrap: "wrap" }}>
          <Link href="/?view=signup" className="btn-primary" style={{ fontSize: "1rem", padding: "0.85rem 2rem" }}>
            Create Free Account
          </Link>
          <a
            href="https://github.com/Maryam-Faatima/SaleAgent"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-outline"
            style={{ borderColor: "rgba(255,255,255,0.5)", color: "#fff", fontSize: "1rem", padding: "0.85rem 2rem", display: "inline-flex", alignItems: "center", gap: "0.5rem" }}
          >
            <GitBranch size={18} /> GitHub Repo
          </a>
        </div>
      </section>

      <Footer />
    </div>
  );
}
