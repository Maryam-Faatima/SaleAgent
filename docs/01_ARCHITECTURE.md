# SaleAgent — System Architecture & Workflow

## Overview
SaleAgent is an end-to-end automated deal tracking platform that continuously monitors online product prices, alerts users when target price thresholds are met, and organizes store promo/discount codes.

## High-Level Architecture

```
                                  +-----------------------+
                                  |     User Clients      |
                                  +-----------+-----------+
                                              |
                       +----------------------+----------------------+
                       |                                             |
                       v                                             v
        +------------------------------+              +------------------------------+
        |   Next.js 16 Web Application |              |  React Native Mobile App     |
        |   (Hosted on Vercel)         |              |  (Android APK / iOS)         |
        +--------------+---------------+              +--------------+---------------+
                       |                                             |
                       +----------------------+----------------------+
                                              | HTTPS REST API
                                              v
                              +-------------------------------+
                              |    FastAPI Backend Server     |
                              |    (Hosted on Render.com)     |
                              +---------------+---------------+
                                              |
                 +----------------------------+----------------------------+
                 |                                                         |
                 v                                                         v
  +------------------------------+                          +------------------------------+
  |    PostgreSQL Database       |                          |     Resend Email API         |
  |    (User & Product Records)  |                          |     (HTTPS Transactional)    |
  +------------------------------+                          +------------------------------+
```

## Core Workflows

### 1. User Registration & Authentication
- **Password Hashing**: Passwords are hashed using `passlib` with `bcrypt`.
- **JWT Authorization**: Requests use `Authorization: Bearer <token>` header.
- **Mobile Storage**: Mobile tokens are securely cached using `expo-secure-store`.

### 2. Price Tracking Engine
- **Tracking Request**: User provides a `url`, `title`, and optional `target_price`.
- **Alert Triggering**: When current product price falls to or below `target_price`, the system generates an alert.
- **Background Mailer**: `FastAPI`'s `BackgroundTasks` dispatches email alerts asynchronously.

### 3. Password Reset Sequence
1. User requests password reset by entering registered email on Web or Mobile.
2. Backend generates a signed JWT token containing the user's `email` (valid for 1 hour).
3. Email service dispatches an aesthetic HTML email via Resend HTTPS API containing the reset link (`https://sale-agent-chi.vercel.app/?reset_token=...`).
4. User clicks link, opens reset UI, and posts `token` + `new_password` to `POST /reset-password`.
