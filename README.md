# MuleTrace India — Uncovering Coordinated Mule-Account Networks and Suspicious Money Trails

An AI-powered fintech cybersecurity prototype combining **Scikit-learn (Isolation Forest + Random Forest)**, **NetworkX graph analytics**, **React Flow**, **Recharts**, and **FastAPI** with SQLite audit persistence.

> **Responsible AI & Privacy Notice:** All transactions, masked account IDs (`MT-XXXX-...`), mock KYC records, and scam examples are **100% synthetic**. Risk scores are experimental investigation leads requiring human review — never automated guilt verdicts. Zero real Aadhaar, PAN, bank statements, or private messages are collected or displayed.

## Quick Start (Windows)

Double-click **`start.bat`**, or run manually:

### 1. Backend (FastAPI + ML + NetworkX)
```powershell
cd backend
python -m pip install -r requirements.txt
python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

### 2. Frontend (React + Vite + Tailwind)
```powershell
cd frontend
npm install
npm run dev
```
Open **http://localhost:5173**

## Demo Login Credentials (Mock Auth)
- **Analyst:** `analyst@muletrace.demo` / `Analyst@2027`
- **Admin:** `admin@muletrace.demo` / `Admin@2027`

## Key Modules
1. **Landing Page** — Animated network canvas, clearly labeled demo statistics, features, architecture, about & contact form.
2. **Dashboard Overview** — KPIs, fraud detection trends, channel activity, risk distribution pie chart, recent alerts, and held-out model comparison.
3. **Transaction Monitoring** — Search, risk/type/channel/date filters, sorting, pagination, expandable ML breakdowns, and CSV export.
4. **AI Fraud Detection Lab** — Interactive scorer running real Scikit-learn Isolation Forest + Random Forest + Graph Context + Rule Baseline with plain-English explanations.
5. **Mule Network Explorer** — Interactive React Flow + NetworkX directed graph across 4 coordinated mule clusters (`NET-MULE-01` .. `NET-MULE-04`) with clickable node inspector.
6. **Suspicious Money Trail Analysis** — Case selector with linked synthetic scam context and chronological hop timeline.
7. **Scam Call & Message Analyzer** — Classifies fake job, commission-for-transfer, phishing, impersonation, and suspicious UPI collect messages with safety guidance.
8. **KYC Risk Review** — Mock verification status, mismatch indicators, duplicate synthetic profile groups, and history (zero real PII).
9. **Alert Management & Audit Trail** — Status workflow (`New`, `Under Investigation`, `Reviewed`, `Escalated`, `Cleared`), analyst notes, provenance, and SQLite audit log.
10. **Reports & Export** — Daily, Weekly, Suspicious Accounts, Network Analysis, and Risk Distribution reports downloadable as **CSV** and **PDF**.
11. **Multilingual AI Assistant Chatbot** — Floating 9-language assistant (English, Hindi, Marathi, Tamil, Telugu, Bengali, Gujarati, Kannada, Spanish) with voice input, text-to-speech, live dashboard stats, and inline scam scanning.

## Cloud Deployment (GitHub Pages + Render)

### 1. Deploy Backend (FastAPI + ML + NetworkX) on Render
1. Go to [render.com](https://render.com) → **New → Blueprint** and connect this GitHub repo.
2. Render automatically reads `render.yaml` and deploys `backend/main.py`.
3. Copy your deployed backend URL (e.g. `https://muletrace-india-api.onrender.com`).

### 2. Deploy Frontend on GitHub Pages
1. On GitHub, go to **Settings → Pages → Source** and choose **GitHub Actions**.
2. Go to **Settings → Secrets and variables → Actions → New repository secret**:
   - Name: `VITE_API_BASE`
   - Value: `https://your-render-url.onrender.com/api`
3. Re-run the **Deploy Frontend to GitHub Pages** workflow (or push to `main`).
4. Your live site will be available at `https://sapanakhachane.github.io/muletrace-india/`.
