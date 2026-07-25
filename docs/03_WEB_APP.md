# SaleAgent — Web Application (Next.js)

## Overview
The web application is built using **Next.js 16 (React 19)** with modern CSS custom variables for the soft pastel theme.

## Key Components & Structure

- `src/app/page.js` — Main dashboard entry point. Handles authentication state, tab switching, and modal states.
- `src/app/globals.css` — Global CSS variables defining the luxury soft pastel palette (`#faf5f8`, `#e599d1`, `#c39bd3`, `#4a3e47`).
- `src/components/Auth.js` — Login, Sign Up, and Forgot Password views.
- `src/components/Sidebar.js` — Responsive sidebar navigation with auto-collapse functionality on window resize.
- `src/services/api.js` — API client module supporting automatic environment detection (`localhost:8000` vs production Render URL).

## Development Execution
```bash
cd d:\SaleAgent\web_app
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.
