"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, Bell, Tag, TrendingDown, ArrowRight, ShoppingBag, Smartphone } from "lucide-react";
import Link from "next/link";
import Auth from "../components/Auth";
import Footer from "../components/Footer";

function LandingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [showAuth, setShowAuth] = useState(false);
  const [authView, setAuthView] = useState("login");

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      router.push("/dashboard");
    } else {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    const view = searchParams.get("view");
    if (view === "login" || view === "signup" || view === "forgot") {
      setShowAuth(true);
      setAuthView(view);
    }
  }, [searchParams]);

  if (loading) return null;

  if (showAuth) {
    return <Auth initialView={authView} onBack={() => { setShowAuth(false); router.push("/"); }} />;
  }

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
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
          <Link
            href="/get-app"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.4rem",
              color: "rgba(255,255,255,0.85)",
              fontSize: "0.88rem",
              fontWeight: 600,
              textDecoration: "none",
              padding: "0.4rem 0.85rem",
              borderRadius: 8,
              border: "1px solid rgba(255,255,255,0.2)",
              transition: "background 0.2s ease, color 0.2s ease",
            }}
            onMouseEnter={e => { e.currentTarget.style.background = "rgba(255,255,255,0.12)"; }}
            onMouseLeave={e => { e.currentTarget.style.background = "transparent"; }}
          >
            <Smartphone size={15} /> Get the App
          </Link>
          <button className="btn-outline" onClick={() => { setShowAuth(true); setAuthView("login"); }} style={{ borderColor: "rgba(255,255,255,0.4)", color: "#fff", padding: "0.5rem 1.25rem" }}>
            Log In
          </button>
          <button className="btn-primary" onClick={() => { setShowAuth(true); setAuthView("signup"); }} style={{ padding: "0.5rem 1.25rem" }}>
            Sign Up
          </button>
        </div>
      </nav>

      {/* Hero */}
      <section className="landing-hero">
        <div className="landing-hero-grid">
          <div className="landing-hero-inner">
            <h1>Automated Price Tracking &amp; Deal Discovery</h1>
            <p>
              SalePop monitors product prices around the clock and alerts you the
              moment they drop below your target. Never miss a deal again.
            </p>
            <div className="landing-hero-ctas">
              <button className="btn-primary" onClick={() => { setShowAuth(true); setAuthView("signup"); }} style={{ fontSize: "1rem", padding: "0.85rem 2rem" }}>
                Get Started <ArrowRight size={18} />
              </button>
              <button className="btn-outline" onClick={() => { setShowAuth(true); setAuthView("login"); }} style={{ fontSize: "1rem", padding: "0.85rem 2rem", borderColor: "rgba(255,255,255,0.5)", color: "#fff" }}>
                Log In
              </button>
            </div>
          </div>

          {/* Interactive 3D Floating Deal Stage */}
          <div className="hero-3d-stage" aria-hidden="true">
            <div className="hero-3d-prism">
              <div className="prism-face p-front">
                <ShoppingBag size={36} color="#fff" />
                <span>SalePop</span>
              </div>
              <div className="prism-face p-back">
                <Tag size={32} color="#fff" />
              </div>
              <div className="prism-face p-right" />
              <div className="prism-face p-left" />
              <div className="prism-face p-top" />
              <div className="prism-face p-bottom" />
            </div>

            <div className="hero-3d-float-card card-3d float-one">
              <span className="float-pill">↓ 28% Drop</span>
              <strong>Silk Wedding Ensemble</strong>
              <span className="float-price">Rs 12,400</span>
            </div>

            <div className="hero-3d-float-card card-3d float-two">
              <span className="float-pill hit">Target Hit!</span>
              <strong>Minimalist Gold Watch</strong>
              <span className="float-price">Rs 3,499</span>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="landing-section">
        <h2>How It Works</h2>
        <p className="section-subtitle">Four simple steps to save money on every purchase.</p>
        <div className="steps-grid">
          <div className="step-card">
            <div className="step-icon"><Search size={24} /></div>
            <h3>Track a Product</h3>
            <p>Paste the URL of any product you want to monitor and set your ideal target price.</p>
          </div>
          <div className="step-card">
            <div className="step-icon"><TrendingDown size={24} /></div>
            <h3>We Monitor Prices</h3>
            <p>SalePop automatically scrapes and tracks the live price at regular intervals.</p>
          </div>
          <div className="step-card">
            <div className="step-icon"><Bell size={24} /></div>
            <h3>Get Notified Instantly</h3>
            <p>Receive an email alert the moment the price hits your target.</p>
          </div>
          <div className="step-card">
            <div className="step-icon"><ShoppingBag size={24} /></div>
            <h3>Save Money</h3>
            <p>Purchase at the perfect price and track your total savings over time.</p>
          </div>
        </div>
      </section>

      {/* Features */}
      <section style={{ background: "var(--bg-surface-alt)", padding: "clamp(2.5rem, 5vw, 4rem) clamp(1.5rem, 4vw, 4rem)" }}>
        <div style={{ maxWidth: 1100, margin: "0 auto" }}>
          <h2 style={{ textAlign: "center", fontSize: "clamp(1.5rem, 3vw, 2.25rem)", marginBottom: "0.75rem" }}>Key Features</h2>
          <p className="section-subtitle" style={{ textAlign: "center", color: "var(--text-secondary)", maxWidth: 560, margin: "0 auto 2.5rem auto" }}>Everything you need to shop smarter, built into one platform.</p>
          <div className="features-grid">
            <div className="feature-card">
              <TrendingDown size={28} color="var(--rose-dusty)" />
              <h3>Price Tracking</h3>
              <p>Monitor prices across stores with automated scraping and historical tracking data.</p>
            </div>
            <div className="feature-card">
              <Tag size={28} color="var(--rose-dusty)" />
              <h3>Discount Code Vault</h3>
              <p>Organize and copy promo codes instantly with a single click when you are ready to buy.</p>
            </div>
            <div className="feature-card">
              <Bell size={28} color="var(--rose-dusty)" />
              <h3>Instant Notifications</h3>
              <p>Email alerts the moment a price drops below your target.</p>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}

export default function LandingPage() {
  return (
    <Suspense fallback={null}>
      <LandingContent />
    </Suspense>
  );
}
