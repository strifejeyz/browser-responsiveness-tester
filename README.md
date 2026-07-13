# Browser Responsiveness Tester

A premium, open-source, web-based tool built with **React, Vite, and Node.js (Express)** to test and preview websites across multiple device viewports simultaneously. 

It features an integrated **CORS & CSP Bypass Proxy** that enables seamless testing of third-party websites without iframe embedding restrictions.

![Browser Responsiveness Tester Preview](preview.jpg)

---

## Key Features

- **Multi-Device Grid View**: Test responsiveness across multiple device viewports simultaneously.
- **Custom Resizable Viewport**: Drag-to-resize viewport with horizontal and vertical rulers/ticks.
- **Device Profile Snapping**: Instantly snap the custom viewport dimensions to standard device presets.
- **User-Agent Spoofing**: Automatically spoof device User-Agents when fetching pages to force actual mobile layout responses.
- **CORS & CSP Header Stripping**: Custom Node.js Express proxy strips `X-Frame-Options`, `Content-Security-Policy`, and other framing restrictions.
- **CORS Asset Fix**: Automatically rewrites HTML script and stylesheet tags to resolve assets through the proxy, preventing console script loading blocks.
- **URL Persistence**: Remembers the last URL loaded using `localStorage` so it remains active on page refresh.
- **Rich Aesthetics**: Premium dark mode UI styled with custom HSL variables and smooth transition effects.

---

## Device Presets (2026 Standards)

- **Phones**: 
  - iPhone 15 Pro Max (430 × 932)
  - iPhone SE (320 × 568)
  - Samsung Galaxy S24 Ultra (412 × 915)
  - Google Pixel 9 Pro (412 × 960)
- **Tablets & Folds**:
  - Galaxy Z Fold 6 (Open) (802 × 932)
  - iPad Pro 12.9 (1024 × 1366)
  - iPad Air (820 × 1180)
- **Computers**:
  - MacBook Air (1280 × 800)
  - Desktop FHD (1920 × 1080)
  - Desktop 4K (2560 × 1440)

---

## Local Setup & Installation

### Prerequisites
Make sure you have [Node.js](https://nodejs.org) (v18+) installed.

### 1. Clone the repository
```bash
git clone https://github.com/strifejeyz/browser-responsiveness-tester.git
cd browser-responsiveness-tester
```

### 2. Install dependencies
```bash
npm install
```

### 3. Run the application

You need to run both the **Frontend (Vite)** and the **CORS Proxy (Express)**:

- **Start CORS Proxy Server** (Backend - Port 3001):
  ```bash
  npm run proxy
  ```
- **Start Development Server** (Frontend - Port 5173):
  ```bash
  npm run dev
  ```

Open your browser and navigate to **`http://localhost:5173`** to start testing.
