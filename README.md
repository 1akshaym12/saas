# TradeSync SaaS Platform

> **High-speed, automated trade execution infrastructure for Trading Advisors, SEBI Registered RAs, and Professional Scalpers.**

---

## 📌 Problem

Significant time delays in social media signal sharing lead to **"slippage"**, where customers miss the entry price, resulting in losses even when the advisor is in profit.

## 💡 Solution

A high-speed, automated execution infrastructure that **mirrors the master trader's actions directly into client accounts**, eliminating slippage entirely.

---

## 🏗️ Project Structure

```
tradesync-saas/
├── manual/                  # Manual Mirroring System (Manual Entry → Auto Execution)
│   ├── config/
│   │   └── tiers.json       # Tier pricing & capacity configuration
│   ├── admin/
│   │   └── dashboard.js     # Master Admin Panel
│   ├── client-portal/
│   │   └── portal.js        # Subscriber-facing portal (EOD P&L, subscription mgmt)
│   ├── execution/
│   │   └── mirror-engine.js # Core mirror execution engine
│   ├── monitoring/
│   │   └── live-dashboard.js# Live P&L, order tracking, CSV export
│   ├── notifications/
│   │   └── triggers.js      # Email trade trigger notifications
│   ├── broker-integration/
│   │   └── broker-api.js    # 🔲 EMPTY — Broker API integration (to be implemented)
│   └── billing/
│       └── subscription.js  # Subscription & billing management
│
├── algo/                    # Algorithmic Trading System (Auto Rule → Auto Execution)
│   ├── config/
│   │   └── tiers.json       # Tier pricing & capacity configuration
│   ├── admin/
│   │   └── dashboard.js     # Master Admin Panel
│   ├── client-portal/
│   │   └── portal.js        # Subscriber-facing portal (EOD P&L, subscription mgmt)
│   ├── engine/
│   │   └── algo-engine.js   # Core algorithmic trading engine
│   ├── strategies/
│   │   ├── simple.js        # Simple strategy template
│   │   ├── medium.js        # Medium strategy template
│   │   └── complex.js       # Complex strategy template
│   ├── monitoring/
│   │   └── live-dashboard.js# Live P&L, order tracking, CSV export
│   ├── notifications/
│   │   └── triggers.js      # Email trade trigger notifications
│   ├── broker-integration/
│   │   └── broker-api.js    # 🔲 EMPTY — Broker API integration (to be implemented)
│   └── billing/
│       └── subscription.js  # Subscription & billing management
│
└── shared/                  # Shared architecture (identical for all deployments)
    ├── auth/
    │   └── auth.js          # Authentication & JWT session management
    ├── database/
    │   └── db.js            # Database models & connection
    ├── branding/
    │   └── white-label.js   # White-label website & domain management
    ├── security/
    │   └── credentials.js   # Encrypted credential handling (minimum access)
    └── utils/
        └── csv-generator.js # CSV document generation for trade records
```

---

## 📊 Pricing Models

### A. Manual Mirroring System
- **Setup Cost:** ₹50,000
- Tier 1 → Up to 20 seats @ ₹1,000/head (Min: ₹20,000/mo)
- Tier 2 → Up to 50 seats @ ₹800/head (Min: ₹40,000/mo)
- Tier 3 → Up to 75 seats @ ₹700/head (Min: ₹45,500/mo, flex from 65)
- Tier 4 → 100+ seats @ ₹600/head (Min: ₹51,000/mo, flex from 85)

### B. Algorithmic Trading System
- **Setup Cost:** ₹65,000 (Simple) / ₹85,000 (Medium) / ₹1,15,000 (Complex)
- Per-head pricing varies by strategy type and tier (see `algo/config/tiers.json`)

### C. Hybrid & Customization Add-ons
- Hybrid (Algo + Manual Override): +₹10,000 setup, +₹50/head/mo
- Extra Rule Integration: 65% OFF base fee

---

## 🔐 Key Principles

1. **100% IP Protection** — Black-box system, blind execution for clients
2. **Enterprise-Grade Infrastructure** — Dedicated low-latency financial servers
3. **Zero Commission** — 100% of subscription revenue goes to the advisor
4. **SaaS Partnership** — We handle all tech maintenance, uptime, and updates

---

## 📝 Status

- `broker-integration/broker-api.js` files are **intentionally left empty** in both `manual/` and `algo/` folders — to be implemented per broker.
