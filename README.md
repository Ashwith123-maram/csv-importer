# GrowEasy AI CSV Lead Importer

A full-stack monorepo web application designed to upload, preview, map, and import lead lists with arbitrary structure into a fixed CRM schema using LLMs (Gemini / OpenAI).

---

## Tech Stack
- **Frontend:** Next.js 15 (App Router), TypeScript, Tailwind CSS (v4), `lucide-react`, `papaparse`
- **Backend:** Node.js, Express, TypeScript, `@google/genai` (Gemini SDK), `openai` (OpenAI SDK), `jest` (testing)
- **Database:** Local JSON-based persistent file database (`/backend/data/imports.json`)

---

## Repository Structure
```
/frontend    → Next.js app (wizard user interface, client-side CSV parsing)
/backend     → Express API server (LLM semantic mapping service, JSON file DB)
/shared      → Shared TypeScript types (CRM schema, API types)
README.md    → Configuration and run instructions
```

---

## CRM Schema
Every imported lead is mapped to the following fields:
```
created_at, name, email, country_code, mobile_without_country_code, company,
city, state, country, lead_owner, crm_status, crm_note, data_source,
possession_time, description
```

---

## Core AI Extraction Rules
- **crm_status:** Must match exactly one of `GOOD_LEAD_FOLLOW_UP`, `DID_NOT_CONNECT`, `BAD_LEAD`, `SALE_DONE` (or leave blank).
- **data_source:** Must match exactly one of `leads_on_demand`, `meridian_tower`, `eden_park`, `varah_swamy`, `sarjapur_plots` (or leave blank).
- **created_at:** Normalized to a JS-parseable Date format.
- **crm_note:** Catch-all field. If a row has multiple emails or phone numbers, the first is stored in standard fields, and additional ones are appended to `crm_note`.
- **Skip Rule:** If a record contains **neither** a valid email address nor a phone number, it is skipped with the reason `"No email or mobile number found"`.
- **CSV Safety:** Carriage returns and newlines inside `crm_note` or `description` are escaped to `\n` to prevent format corruption on CSV exports.

---

## Setup & Local Running

### Prerequisites
Make sure you have [Node.js](https://nodejs.org/) (v18+ recommended) and npm installed.

### 1. Install Dependencies
In the root directory of the project, run:
```bash
# Install backend packages
cd backend
npm install

# Install frontend packages
cd ../frontend
npm install
```

### 2. Configure Environment Variables
Create a `.env` file in the `/backend` directory based on `.env.example`:
```env
PORT=5000
BATCH_SIZE=30

# Put either your Gemini API Key or OpenAI API Key here:
GEMINI_API_KEY=your_gemini_api_key_here
# OR
# OPENAI_API_KEY=your_openai_api_key_here
```
*Note: If both keys are present, the API will default to Gemini (`gemini-2.5-flash`).*

### 3. Run the Services Locally
Start the backend server:
```bash
cd backend
npm run dev
```
The backend API server will run at `http://localhost:5000`.

Start the frontend Next.js dev server:
```bash
cd ../frontend
npm run dev
```
The frontend UI will run at `http://localhost:3000`. Open this URL in your web browser.

---

## Running Unit Tests
A Jest test suite is provided to verify the batch splitting, CSV escaping, and lead skip-rules:
```bash
cd backend
npm run test
```

---

## Known Limitations & Future Improvements
1. **DB Storage:** While a local JSON database is highly portable and doesn't require native compilations on Windows, a production deployment should migrate to a cloud-hosted relational DB like PostgreSQL or SQLite via Prisma.
2. **Schema Customization:** The CRM schema is currently fixed. Support for custom user schema definitions would improve usability.
3. **Large File Virtualization:** The client-side table preview is currently capped at the first 50 rows. While the backend processes all rows, virtualizing the preview table using libraries like `@tanstack/react-virtual` would allow inspecting thousands of rows client-side without performance lag.

# GrowEasy AI Lead Importer

An intelligent, full-stack enterprise-grade CSV parser workspace designed to structurally reconcile messy, differently-structured lead spreadsheets (Facebook exports, Google Ads tables, real-estate CRM dumps) into standardized CRM configurations using LLM semantic translation layers.

## Technical Architecture Blueprint
* **Frontend**: Next.js (App Router), TypeScript, Tailwind CSS (Featuring custom Light/Dark themes and responsive layouts).
* **Backend**: Node.js, Express Router, TypeScript (Utilizing stream-optimized NDJSON batch streaming).
* **AI Integration Engine**: Google Gemini Native Platform SDK (`@google/genai`) with secure automatic fallbacks directly into OpenAI pipelines.

---

## 🛠️ Environment Configuration Rules

Create a workspace setup configuration file named `.env` inside the `/backend` directory:

```env
PORT=5000
BATCH_SIZE=30

# AI Model Keys (Configure at least one)
GEMINI_API_KEY=AIzaSyYourActualGeminiPlatformTokenHere
OPENAI_API_KEY=sk-proj-YourActualOpenAiPlatformTokenHere
