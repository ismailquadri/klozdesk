# Klozdesk — Platform System Architecture & Design, UX, Motion, Media & Copy Constitution

**Engineered by Sparkr Digitals** | **Domains:** `useklozdesk.com` (Marketing) · `app.useklozdesk.com` (Command Center) · `api.useklozdesk.com` (Webhook & Agent Mesh)

> [!IMPORTANT]
> **Vision & North Star**
> Klozdesk is not a form-based legacy CRM with an AI chatbot bolted on. It is an **autonomous, multi-agent revenue operating system** engineered for high-ticket consultative commerce across Africa (`₦500k – ₦500M+` deals) and built to scale globally from 10 tenants to 100,000+ enterprises without re-architecting.
>
> Every engineering, visual, motion, and copy decision blends:
> - **Apple (Human Interface Guidelines):** Tactile clarity, direct manipulation, progressive disclosure, deference to content, and spring-physics responsiveness.
> - **Google (Material Design 3 & Google AI):** Adaptive state choreography, accessible information hierarchy, sub-100ms feedback loops, and resilient offline/low-bandwidth graceful degradation.
> - **OpenAI (Agentic UX & Canvas):** Transparent reasoning traces (`Thought for 2s`), tool-call cards, human-in-the-loop approval gates, and zero-configuration conversational control.
> - **Stripe & Linear:** Precision typographic grids, tabular financial telemetry, idempotent webhook guarantees, and keyboard-first speed.
> - **Firecrawl Open-Scouts Design System:** Architectural `1px` structural grid framing (`CurvyRect`, `.inside-border`), `1:1` literal pixel sizing, and high-contrast monospace telemetry.

---

## PART I: Long-Horizon Platform System Architecture (Built for Scale & Ease of Use)

### 1. High-Level Distributed Architecture

Klozdesk separates **ultra-low-latency webhook ingestion (<50ms ACK)** from **stateful multi-agent reasoning**, **financial ledger reconciliation**, and **real-time operator UI synchronization**.

```mermaid
flowchart TB
    subgraph Edge["1. Global Edge & Omnichannel Ingestion Layer (Cloudflare / Vercel Edge)"]
        WA["Meta WhatsApp Cloud API\n(Text, Audio, Media, Presence)"]
        Pay["Paystack · Moniepoint · Flutterwave\n(Signed HMAC-SHA512 Webhooks)"]
        CAC["CAC Registry & Corporate DNS/DMARC\n(KYC Verification Providers)"]
        Voice["Nigerian +234 GSM SIP / Call Recording\n& Browser WebRTC Voice Notes"]
    end

    subgraph Gateway["2. Idempotent Webhook Gateway & Event Bus"]
        Verify["HMAC Signature & Replay Guard\n(Redis Idempotency Keys, 72h TTL)"]
        Outbox["Transactional Event Bus\n(BullMQ / Upstash Kafka / QStash)"]
    end

    subgraph AgentMesh["3. Stateful AI Teammate Orchestration Mesh (LangGraph / Vercel AI SDK)"]
        Router["Intent, Presence & SLA Router"]
        Tobi["Tobi Agent\n(3-Day Active-Presence Cadence)"]
        Zara["Zara Agent\n(Checkout Links & Ledger Recon)"]
        Koda["Koda Agent\n(CAC RC + Domain KYC Gatekeeper)"]
        Oga["Oga Agent\n(Pidgin/English Audio -> CRM + 8 AM Brief)"]
    end

    subgraph Memory["4. Multi-Tenant Living Deal Memory (Data Tier)"]
        PG[("PostgreSQL 16 (Row-Level Security)\nDeals, Contacts, Ledger, Audit Log")]
        Vec[("pgvector HNSW Index\nSemantic Memory of Calls, Voice Notes & PDFs")]
        Blob[("Encrypted Object Storage (S3/R2)\nVoice Notes, Brochures, Stamped POP Receipts")]
        Cache[("Redis Cluster\nWhatsApp Presence State, Rate Limits, Locks")]
    end

    subgraph Surfaces["5. Zero-Friction Operator Surfaces"]
        RepWA["Field Rep's Own WhatsApp\n(1-Tap Interactive Button Approvals)"]
        WebApp["Owner & Manager Web Command Center\n(Next.js 15 + Firecrawl Open-Scouts UI)"]
    end

    WA & Pay & CAC & Voice --> Verify --> Outbox --> Router
    Router --> Tobi & Zara & Koda & Oga
    Tobi & Zara & Koda & Oga <--> PG & Vec & Blob & Cache
    Tobi & Oga -->|Interactive Template| RepWA
    PG & Cache -->|SSE / WebSockets| WebApp
```

---

### 2. Core Architectural Pillars for Infinite Scalability

#### A. Webhook Idempotency, Backpressure & At-Least-Once Delivery
African payment gateways (Paystack, Moniepoint, NIBSS) and Meta WhatsApp Cloud API frequently burst or retry webhooks during network blips.
- **50ms Fast-Ack Pattern:** Webhook endpoints (`/api/webhooks/whatsapp`, `/api/webhooks/paystack`, `/api/webhooks/moniepoint`) never run LLM inference synchronously. They verify the cryptographic HMAC signature, write an idempotency key (`provider:event_id`) to Redis/Postgres, enqueue the job, and return `200 OK` in `<50ms`.
- **Per-Conversation Distributed Locks:** If a buyer sends 4 short WhatsApp messages and a 45-second voice note within 12 seconds, a Redis debounce window (`2.5s` sliding window per `tenant_id:contact_phone`) batches them into a single coherent context turn before invoking **Koda** or **Tobi**.

#### B. Multi-Tenant Isolation & NDPR Data Sovereignty
- **Strict Row-Level Security (RLS):** Every table in PostgreSQL enforces `tenant_id` via Postgres RLS policies (`current_setting('app.current_tenant_id')`). No query can ever leak deal or contact data across workspaces.
- **Immutable Financial & Compliance Audit Trail:** All **Zara** payment reconciliations and **Koda** CAC KYC verifications write to an append-only `audit_events` ledger table with SHA-256 payload hashes for NDPR (Nigeria Data Protection Regulation) and financial audit compliance.
- **PII & Credential Encryption:** Tenant API keys (Meta System User tokens, Paystack Secret Keys, Moniepoint Webhook Secrets) are encrypted at rest using envelope encryption (`AES-256-GCM`).

#### C. The "Living Deal Memory" Engine (Hybrid Relational + Vector Graph)
Instead of forcing reps to fill out 25 CRM fields, Klozdesk maintains a dual-layer memory for every deal:
1. **Structured Deterministic State (PostgreSQL + Optimistic Locking):**
   - `stage` (`INBOUND` → `KYC_VERIFIED` → `INSPECTION` → `QUOTE_SENT` → `DEPOSIT_PAID` → `CLOSED_WON`) with a `version` integer column to prevent lost updates when **Oga** updates a deal via voice note at the same moment a manager drags it on the Kanban board.
   - **Multi-Currency Minor-Unit Money (`BigInt` + ISO Currency):** All monetary columns store `amountMinorUnits` (`BigInt` in Kobo/Cents) + `currency` (`NGN`, `KES`, `GHS`, `USD`) + `fxRateSnapshot` so Lagos, Nairobi, and Accra teams operate natively without floating-point errors.
2. **Episodic Semantic Memory (`pgvector`):**
   - Every WhatsApp message, transcribed voice note, call summary, and uploaded property/solar PDF brochure is chunked and embedded with metadata filters (`tenant_id`, `deal_id`, `speaker`, `timestamp`).
   - When a manager asks **Oga**, *"Why is the Crestview ₦145M deal stalled?"*, Oga retrieves both the structured SQL row and the exact voice-note transcript from 6 days ago where Chief Bakare requested a 15kVA solar inverter addendum.

#### D. Meta WhatsApp 24-Hour Window, Template Lifecycle & Real Intent Signals
- **24-Hour Customer Service Window Router:** Meta Cloud API rejects free-form messages (`error 131047`) if >24 hours have passed since the buyer's last inbound message. **Tobi** automatically routes `<24h` nudges as free-form session messages and `>24h` (Day-3) check-ins through pre-approved Meta **`UTILITY` Templates** with dynamic variables.
- **Read-Receipt & Intent Signal Engine (No Fake Presence):** Because Meta Cloud API does not broadcast user "online/last seen" sockets, Tobi triggers Day-3 check-ins based on verified **intent signals**: `status: read` webhook receipts on prior quotes/brochures, tracked Paystack/brochure link clicks, or recent cross-channel (Instagram DM) activity.

#### E. RBAC, WhatsApp OTP Auth & the "Staff Handset Trap" Kill Switch
- **Passwordless WhatsApp OTP & Passkey Auth (`Better Auth`):** Field reps sign in via 1-tap WhatsApp OTP—no forgotten corporate emails.
- **Granular RBAC:** `OWNER / MD` (full revenue & 8 AM brief), `SALES_MANAGER` (team SLA & routing), `FIELD_REP` (assigned deals only—**bulk CSV/phone export blocked** to stop lead poaching), and `FINANCE_ADMIN` (**Zara** ledger only).
- **1-Click Rep Offboarding Kill Switch:** Immediately revokes a departing rep's session, halts WhatsApp forwarding, and bulk-reassigns all open buyer threads without losing a single chat history.

#### F. Resilient Fallbacks, Circuit Breakers, DLQs & AI Evals
- **CAC & KYC Circuit Breaker:** If Nigeria's CAC API times out, **Koda** degrades gracefully to `KYC Pending (Corporate Domain Verified)` and retries asynchronously via BullMQ—never blocking a hot lead.
- **Webhook Dead-Letter Queue (DLQ) + Manual Re-Query:** Failed Paystack/Moniepoint/M-Pesa webhooks land in a DLQ with a 1-click **"Verify by Transaction Reference"** fallback inside **Zara**.
- **Voice Mishearing Guardrail:** Every **Oga** CRM mutation attaches the playable audio clip and flags `>3×` value anomalies (e.g., `₦14.5M` vs `₦145M`) for 1-tap confirmation.
- **Golden Pidgin/Naira Eval Suite & OpenTelemetry:** CI runs a golden dataset of Lagos/Nairobi voice-note transcripts before prompt updates ship, with `trace_id` propagation across Edge → BullMQ → LLM → Postgres.

#### G. Zero-Marginal-Cost Open-Source Stack & Free-vs-Paid Margin Architecture
Our core engineering principle is **delivering maximum free value at near-$0 marginal cost to Sparkr Digitals**, reserving paid USD APIs strictly for Pro/Enterprise or prepaid credit wallet usage:

| Capability | Free / Open-Source / Zero-Cost Engine ($0 Marginal Cost) | Paid / Usage-Based Upgrade (Pro, Enterprise & Credit Wallet) |
| :--- | :--- | :--- |
| **Auth & Multi-Tenancy** | **Better Auth / Auth.js** + Postgres RLS (replaces Clerk/Auth0 per-MAU fees) | Enterprise SSO / SAML |
| **Database, Vector & Cache** | **PostgreSQL 16 + `pgvector` + Valkey/Redis + BullMQ** (self-hosted Docker/Coolify) | Managed High-Availability Read Replicas |
| **WhatsApp Sandbox & Bridge** | **Evolution API / WAHA** strictly on **Sparkr-owned disposable 10-Min Sandbox numbers** + **Meta Cloud API Free Service Window** (unlimited free 24h customer-care replies) | **Official Meta WhatsApp Cloud API** (verified Business Partner green-tick & paid `UTILITY` / `MARKETING` outbound templates) |
| **Voice Transcription (Oga)** | **Compressed Browser Opus (`<80KB/min`) + Silero VAD + self-hosted Faster-Whisper on VPS** *(never heavy WASM weights in mobile browsers)* | **Deepgram Nova-2 / OpenAI Transcribe** (ultra-noisy GSM calls & multi-speaker diarization) |
| **LLM & Rule Routing** | **100% Deterministic Rules** (Regex, `libphonenumber-js`, `node:dns` DMARC, webhook HMAC) + **Ollama/vLLM (Qwen 2.5 / Llama 3.1)** | **Frontier Cloud LLMs** (Claude / GPT-4o / Gemini Pro) for 8 AM CEO Briefs & complex deal synthesis |
| **KYC & Lead Filter (Koda)** | **Native Node `dns.resolveMx/Txt`** (SPF/DMARC) + **OSS `disposable-email-domains`** + **30-day Postgres CAC Cache** | Live **Dojah / Prembly / Smile ID** BVN, NIN & real-time CAC Director checks |
| **Payments & Receipts (Zara)** | **Paystack / Moniepoint / Flutterwave / M-Pesa Webhooks** (merchant pays tx fee) + **`pdf-lib` / `@react-pdf/renderer`** | Automated multi-branch ERP / QuickBooks / Xero sync |
| **Storage, Email & Observability** | **MinIO / Cloudflare R2** (10GB free), **React Email + SMTP**, **Langfuse (OSS)**, **PostHog (OSS)** | High-retention compliance archiving (7-year NDPR vault) |

- **Double-Entry Credit Metering:** Tracks `ai_credits`, `voice_minutes`, and `meta_conversations` in Postgres with hard circuit breakers so free-tier abuse never incurs runaway USD API bills.

#### H. Deterministic AI Guardrails & Prompt-Injection Defense
AI teammates never mutate financial or stage records via raw unconstrained text generation:
- **Structured Tool Outputs (Zod Schema Enforcement):** Every agent turn outputs a strict typed JSON schema (`stageTransition`, `extractedMinorUnits`, `currency`, `confidenceScore`, `citations`, `requiresHumanApproval`).
- **Untrusted Buyer Input Sandboxing (Prompt-Injection Defense):** Inbound WhatsApp messages from buyers are wrapped in delimited untrusted data blocks and **never** have direct tool-execution permissions on `InvoiceLedger` or `Deal.stage` transitions (`DEPOSIT_PAID` / `CLOSED_WON` can only be triggered by cryptographically verified Paystack/Moniepoint/M-Pesa HMAC webhooks or authenticated internal staff).
- **PII Redaction & Media Sanitization:** BVN/NIN numbers and bank account tokens are masked before external cloud LLM calls, and uploaded PDFs/audio files pass MIME and size validation before parsing.

#### I. Canonical Entity-Relationship Diagram (ERD) & Core Data Model

```mermaid
erDiagram
    TENANT ||--o{ MEMBERSHIP : "has staff"
    TENANT ||--o{ CONTACT : "owns"
    TENANT ||--o{ DEAL : "manages"
    TENANT ||--o{ KNOWLEDGE_CHUNK : "grounds RAG"
    TENANT ||--o{ CREDIT_LEDGER : "meters quota"
    USER ||--o{ MEMBERSHIP : "belongs to"
    CONTACT ||--|| CONTACT_PII_VAULT : "DEK crypto-shredded PII"
    CONTACT ||--o{ CONTACT_IDENTITY : "cross-channel WA/IG/Email"
    CONTACT ||--o{ DEAL : "associated with"
    CONTACT ||--o{ KYC_VERIFICATION : "verified by Koda"
    DEAL ||--o{ CONVERSATION_MSG : "logs omnichannel"
    DEAL ||--o{ VOICE_DEBRIEF : "parsed by Oga"
    DEAL ||--o{ FOLLOWUP_CADENCE : "scheduled by Tobi"
    DEAL ||--o{ INVOICE_LEDGER : "reconciled by Zara"
    INVOICE_LEDGER ||--o{ PAYMENT_ALLOCATION : "milestone/split NIBSS tx"
    DEAL ||--o{ AUDIT_EVENT : "immutable anonymized trail"

    TENANT {
        uuid id PK
        string slug "e.g. crestview-homes"
        string default_currency "NGN | KES | GHS | USD"
        jsonb meta_waba_config
        jsonb payment_webhook_keys
    }
    MEMBERSHIP {
        uuid id PK
        uuid tenant_id FK
        uuid user_id FK
        string role "OWNER | MANAGER | FIELD_REP | FINANCE"
        boolean is_active "Offboarding Kill Switch"
    }
    CONTACT_IDENTITY {
        uuid id PK
        uuid tenant_id FK
        uuid contact_id FK
        string channel "WHATSAPP | INSTAGRAM | EMAIL | GSM"
        string external_id "E.164 phone / IG_SCOPED_ID"
    }
    DEAL {
        uuid id PK
        uuid tenant_id FK
        uuid contact_id FK
        uuid assigned_rep_id FK
        string title
        string stage "INBOUND..CLOSED_WON"
        bigint amount_minor_units "Kobo / Cents"
        string currency "NGN | KES | GHS | USD"
        int version "Optimistic Concurrency Lock"
    }
    KYC_VERIFICATION {
        uuid id PK
        uuid contact_id FK
        string cac_rc_number "e.g. RC-1849201"
        string cac_status "VERIFIED | PENDING_RETRY | UNVERIFIED"
        boolean dmarc_spf_pass
        int authority_score "0-100"
    }
    INVOICE_LEDGER {
        uuid id PK
        uuid deal_id FK
        string invoice_number "e.g. KLZ-2026-089"
        string provider "PAYSTACK | MONIEPOINT | FLUTTERWAVE | MPESA | POP_OCR"
        string virtual_account "Wema 0248192841 (expires_at)"
        bigint expected_minor_units
        bigint paid_minor_units "Supports split NIBSS transfers"
        string status "PENDING | PARTIALLY_PAID | SETTLED | DLQ_MANUAL_CHECK"
        string webhook_ref UK
    }
```

#### J. Grounded Brochure & Price-List RAG Pipeline ("Zero-Price-Hallucination" Rule)
When a tenant uploads a property brochure, solar load-sizing chart, or vehicle price sheet:
1. **Extraction & Table Preservation:** `pdf-parse` / `pdfjs-dist` extracts text while preserving markdown pricing tables (`Unit Type | Initial Deposit | 12-Month Milestone Price`).
2. **Hybrid Indexing (`pgvector` + Postgres Full-Text Search `tsvector`):** Queries combine exact keyword/number matching (`"4-Bed Ikate"`, `"20kVA"`) with semantic vector similarity (`HNSW` index).
3. **Hard Grounding Constraint:** If a buyer asks for a price or discount not present in `KNOWLEDGE_CHUNK`, **Zara/Tobi** is prohibited from guessing—instead replying that it has pinged the assigned rep for a custom quote.

#### K. Fixed-Cost Hybrid Deployment Topology (Vercel + PgBouncer/Tunnel + Self-Hosted Coolify VPS)
To keep monthly infrastructure burn predictable (`~$20–$40/mo` flat) **without exhausting Postgres connections from Vercel serverless cold starts**:

```mermaid
flowchart LR
    subgraph Vercel["Vercel Edge & Serverless (app.useklozdesk.com)"]
        NextUI["Next.js 15 App Router UI\n(Firecrawl Open-Scouts Design System)"]
        EdgeWH["Fast-Ack Webhook Ingestion\n(/api/webhooks/* <50ms ACK)"]
    end

    subgraph Mesh["Encrypted WireGuard / Cloudflare Tunnel + PgBouncer Pooling"]
        Pool["PgBouncer Transaction Pooler\n(Prevents Serverless Max-Conn Exhaustion)"]
        QHTTP["HTTP Queue Dispatch / Valkey Proxy"]
    end

    subgraph VPS["Fixed-Cost Coolify / Dokploy VPS (Hetzner EU / Lagos Peered)"]
        PGVec[("PostgreSQL 16 + pgvector")]
        Valkey[("Valkey / Redis + BullMQ Workers")]
        Evo["Evolution API / WAHA\n(Sparkr Sandbox Numbers ONLY)"]
        Whisper["Faster-Whisper + Silero VAD\n(Self-Hosted Audio Engine)"]
        Ollama["Ollama / vLLM (Qwen 2.5)\n(Zero-Marginal-Cost Structured JSON)"]
    end

    NextUI <--> Pool <--> PGVec
    EdgeWH --> QHTTP --> Valkey
    Valkey <--> Evo & Whisper & Ollama & PGVec
```

#### L. Canonical API & Real-Time Event Contract

| Endpoint / Stream | Method | Auth / Security | Purpose |
| :--- | :--- | :--- | :--- |
| `/api/deals` | `GET, POST, PATCH` | Session + RLS + `version` check | Fetch pipeline, create deal, or transition Kanban stages |
| `/api/teammates/tobi` | `POST` | Session + Rep RBAC | Trigger read-receipt/intent check-in, approve/edit/snooze Day-3 template nudge |
| `/api/teammates/zara` | `POST` | Session / HMAC-SHA512 | Generate Paystack/Moniepoint/M-Pesa link & virtual account, handle split/partial settlements, or parse direct POP screenshots |
| `/api/teammates/koda` | `POST` | Session / Internal Worker | Run CAC `RC-xxxxxxx` lookup, native DNS/DMARC domain check & tire-kicker scoring |
| `/api/teammates/oga` | `POST` | Session + Audio Upload | Transcribe compressed Opus English/Pidgin voice note & extract structured JSON deal mutation |
| `/api/events/stream` | `GET (SSE)` | Session + Tenant Scope | Real-time push stream (`deal.updated`, `invoice.settled`, `tobi.nudge_ready`, `oga.debrief_parsed`) |

#### M. Stress-Test Hardening & Resolved Edge-Case Blindspots
1. **NIBSS Daily Cap & Milestone Split-Payment Handling (`Zara`):** Nigerian bank apps cap single transfers (`₦5M–₦10M`). A `₦43.5M` 30% deposit frequently arrives as multiple partial transfers across days or directly into corporate GTB/Zenith accounts. `INVOICE_LEDGER` tracks `expected_minor_units` vs. `paid_minor_units` (`PARTIALLY_PAID` state) via `PAYMENT_ALLOCATION`, paired with **POP Screenshot Vision OCR** fallback flagged for finance confirmation.
2. **WhatsApp Ban Safety Boundary:** Customer primary business numbers (`+234 803...`) **never** connect via unofficial Evolution API/Baileys sockets (ban risk). Unofficial bridges are strictly confined to Sparkr-owned disposable sandbox numbers for the 10-minute trial; production customer numbers use **Official Meta Cloud API** (leveraging Meta's free unlimited 24h customer-care service replies).
3. **NDPR Right-to-Erasure vs. Immutable Audit Logs (Crypto-Shredding):** Contact PII lives in `CONTACT_PII_VAULT` encrypted with a per-contact DEK (`Data Encryption Key`). Fulfilling an NDPR deletion request destroys the DEK—permanently rendering PII unrecoverable while keeping anonymized financial/audit ledger rows intact.
4. **Cross-Channel Identity Resolution & Tenant Isolation:** A composite key `(tenant_id, channel, external_id)` in `CONTACT_IDENTITY` merges Instagram DMs, WhatsApp `wa_id`, email, and GSM numbers under one tenant without cross-tenant collision when two competing businesses talk to the same Lagos buyer.
5. **Mobile Data & RAM Protection (No Client-Side 800MB WASM):** Instead of forcing mid-range Android devices (`Tecno/Infinix`) in Lagos 3G traffic to download `150MB–800MB` browser Whisper models, field browsers record ultra-light compressed Opus (`<80KB/min`) into an IndexedDB offline buffer and offload transcription to VPS `Faster-Whisper`.
6. **Codebase Reconciliation Guardrail:** Before building in `/Users/quadri/.gemini/antigravity/scratch/klozdesk`, install Tailwind CSS (matching `package.json`'s Next 15.2 + React 19 baseline) and refactor legacy teammate assignments in `src/lib/agents-architecture.ts` (`Klosdesk` + old Zara/Koda roles → `Klozdesk` + sharpened Tobi/Zara/Koda/Oga roles).

---

### 3. Designing for Extreme Ease of Use ("Zero-Manual-CRM")

| Persona | Primary Device & Environment | Klozdesk Ease-of-Use Architecture |
| :--- | :--- | :--- |
| **Field Sales Rep** (*Damilola*) | Smartphone on 3G/4G in Lagos or Nairobi traffic between site inspections | **"WhatsApp-as-the-UI" + 1-Tap Web Studio:** Reps never fill forms. They forward or record a 60-second voice note to **Oga**, and tap **[Approve & Send]** on **Tobi's** follow-up cards. |
| **Sales Manager / Founder** (*Chief / MD*) | MacBook / iPad + WhatsApp at 8:00 AM | **8:00 AM Executive Brief + Scannable Command Center:** Wakes up to an actionable Naira pipeline digest; opens the web dashboard to see `Closed-Won`, `Committed`, and `At-Risk` in `<1.5 seconds`. |
| **Finance / Operations** | Desktop Browser | **Zero-POP-Chasing Ledger:** **Zara** matches NIBSS/Paystack/Moniepoint webhooks to deal stages automatically—no cross-checking PDF bank screenshots. |

---

## PART II: Design Principles (Apple, Google, OpenAI & Firecrawl Open-Scouts)

### 1. Visual Architecture & Spatial Grid (`firecrawl/open-scouts`)
We adopt the **Firecrawl Open-Scouts Design System** (`DESIGN_SYSTEM.md`) combined with Apple's typographic clarity and Linear's information density:

- **Architectural Blueprint Framing (`CurvyRect` & `.inside-border`):**
  - The interface is built on an exposed `1px` structural grid (`border-border-faint`) with precision corner intersection markers (`CurvyRect`) and maximum container width `1112px` (`max-w-[1112px] mx-auto`).
  - Rather than floating drop-shadow cards scattered on empty space, cells share contiguous `1px` borders—creating a calm, engineered "mission control" aesthetic.
- **Literal `1:1` Pixel Sizing Discipline:**
  - Every spacing, radius, and dimension token maps `1:1` to literal pixels (`p-24` = `24px`, `gap-16` = `16px`, `h-36` = `36px`, `h-40` = `40px`, `rounded-6` = `6px`, `rounded-8` = `8px`, `border-1` = `1px`).
  - Eliminates fractional sub-pixel blur on Retina and standard displays.

### 2. Color System & Semantic Hierarchy (Firecrawl Tokens Harmonized with Klozdesk Brand)
While Firecrawl uses `heat-100` (`#FA5D19`) as its primary brand orange, Klozdesk preserves the structural Open-Scouts color architecture while mapping **Klozdesk Indigo/Amethyst (`#6E3FF3` / `#9061FF`)** as primary brand identity and reserving `heat-100` strictly for **urgent alerts & SLA escalation**:

| Token / Variable | Hex / Value | Semantic Role in Klozdesk |
| :--- | :--- | :--- |
| `background-base` | `#F9F9F9` (Light) / `#0A0A0B` (Dark) | Primary canvas background—warm, low-glare neutral paper/ink |
| `background-lighter` | `#FFFFFF` (Light) / `#121316` (Dark) | Elevated interactive cards, Kanban deal tiles, active agent workspaces |
| `accent-amethyst` | `#9061FF` (`#6E3FF3`) | **Primary Klozdesk Brand CTA & Oga/Koda AI Reasoning** (Intelligence, voice synthesis, KYC authority) |
| `heat-100` | `#FA5D19` | Urgent SLA breaches, at-risk stale deals & flame telemetry accents *(never primary CTA clutter)* |
| `accent-forest` | `#42C366` (`#25D366`) | **Tobi WhatsApp Read/Intent Triggers & Verified Settlement** (Active intent, CAC Active, NIBSS Settled) |
| `accent-bluetron` | `#2A6DFB` (`#0284C7`) | **Zara Payment Gateways & Corporate Domain Verification** (Paystack/Moniepoint links, DMARC pass) |
| `accent-honey` | `#ECB730` | Cooling windows, partial NIBSS deposits (`PARTIALLY_PAID`), pending human approval gates |
| `accent-crimson` | `#EB3424` | Deflected tire-kickers, failed KYC checks, overdue SLA breaches |
| `border-faint` / `muted` | `rgba(0,0,0,0.07)` / `rgba(0,0,0,0.12)` | Exposed architectural grid hairlines and card dividers |

### 3. Typography & Open-Source Font Stack (`next/font/google`)
- **Primary UI Sans (`Inter` / `Plus Jakarta Sans` — OSS drop-in for `SuisseIntl`):** Eliminates commercial `SuisseIntl` font-licensing exposure while maintaining identical high x-height, tight negative tracking (`title-h1` `60px/-0.3px` through `title-h5` `24px/-0.24px`), and crisp `450` weight labels (`label-large` `16px` to `label-x-small` `12px`).
- **Engineering & Financial Monospace (`Geist Mono` / `Roboto Mono`):**
  - All multi-currency amounts (`₦145,000,000`, `KES 4,200,000`), CAC numbers (`RC-1849201`), webhook references (`#PSTK-9941820`), audio timestamps (`0:58`), and latency readouts (`1.8s`) MUST use `font-mono` with `font-variant-numeric: tabular-nums`.
  - Numbers never jitter horizontally when counting up or filtering tables.

### 4. Responsive Breakpoints (`390px` Field Mobile → `1200px` Command Center) & WCAG AA Accessibility
- **Breakpoint Choreography (`firecrawl/open-scouts`):**
  - `xs (390px)` / `sm-max (<575px)` **(Field Rep Mobile Mode):** Architectural grid collapses to a single column; minimum tap target height is `h-40` (`40px`); **Oga's** *"Send Voice Note"* button and **Tobi's** *"1-Tap Approve"* bar pin to the thumb-friendly bottom zone.
  - `md (768px)` / `lg (996px)` **(Tablet / On-Site Inspection Mode):** 2-column split view for reviewing brochures alongside live deal memory.
  - `xl (1200px+)` **(Executive Command Center):** Full `1112px` architectural grid with 6-stage Kanban and side-by-side AI reasoning traces.
- **Accessibility & Keyboard-First Speed:**
  - All text tokens maintain `>= 4.5:1` contrast (WCAG AA); status badges always pair color with an explicit icon or text label (`✓ Settled`, `⏸ Cooling`, `✕ Deflected`) so color-blind users never rely on hue alone.
  - Streaming AI states (`<Reasoning />`, `<Tool />`, toast confirmations) use `aria-live="polite"` regions, and keyboard operators can jump across teammates and deals using shortcuts.

---

## PART III: Content, Media (Illustrations, Icons, Images) Principles

### 1. Functional Illustrations ("UI-as-Illustration")
Learned from **Stripe, Linear, and OpenAI**:
- **Never use generic corporate stock vector clip-art** (no cartoon people shaking hands or floating lightbulbs).
- **Every illustration is a live, inspectable micro-interface:**
  - When illustrating **Tobi**, show the actual 3-day timeline bar (`Day 1` → `Day 2` → `Day 3 Client Online`) and the green WhatsApp message bubble with double-blue read ticks (`✓✓`).
  - When illustrating **Zara**, show the actual `₦43,500,000.00` invoice card, Wema virtual account number, and NIBSS instant settlement badge.
  - When illustrating **Koda**, show the actual `RC-1849201` CAC verification shield and DMARC domain pass badge.
  - When illustrating **Oga**, show the actual playable audio waveform (`ılılıllıılıl 0:58`) paired with the extracted JSON/CRM diff.
- **ASCII & Procedural Accents (`Flame` / `DotPattern`):** Use lightweight procedural ASCII/SVG data-flow beams (`components/shared/effects/flame`) to represent background AI processing without heavy video payloads.

### 2. Iconography System
- **1px / 1.5px Geometric Stroke Precision:** All utility icons use a consistent `16px × 16px` (`w-16 h-16`) or `20px × 20px` (`w-20 h-20`) pixel grid with `1.75px` rounded strokes.
- **Semantic Status Dots over Cluttered Icons:** For real-time presence (WhatsApp online, webhook listening, CAC active), prefer a `6px` or `8px` glowing status dot (`w-8 h-8 rounded-full bg-accent-forest`) over complex multi-path icons.
- **Authentic Ecosystem Marks:** Always display official, sharp vector SVGs for local infrastructure partners (**Meta Business Partner**, **NDPR Compliant**, **Paystack**, **Moniepoint**) to anchor institutional trust.

### 3. Photography & Avatar Authenticity
- **Authentic African Executive & Field Context:** All human portraits represent real Nigerian and African sales leaders, executives, and field closers in modern Lagos, Abuja, and Nairobi commercial contexts—never generic Western stock photography.
- **Distinct Teammate Visual Signatures:** Each AI Teammate (**Tobi**, **Zara**, **Koda**, **Oga**) has a consistent avatar portrait paired with a signature status ring color (`Forest Green` for Tobi, `Bluetron Blue` for Zara, `Amethyst Purple` for Koda, `Honey/Heat Amber` for Oga) so operators recognize which teammate acted in `<100ms` of peripheral scanning.

---

## PART IV: Animation & Transition Choreography

Learned from **Apple iOS/macOS Fluid Interfaces, Google Material Motion, and OpenAI Streaming UX**:

### 1. Purposeful Motion (Choreography, Not Decoration)
Motion in Klozdesk exists strictly to explain **causality** (where data came from and where it went):
- **Voice-to-CRM Causality (Oga):** When an audio voice note finishes transcribing, the extracted entities (`₦145,000,000`, `Deposit Paid`, `15kVA Solar Backup`) highlight in the transcript and animate into their target CRM fields with a `45ms` stagger (`animate-fade-up`).
- **Webhook-to-Ledger Causality (Zara):** When a Paystack/Moniepoint payment settles, the invoice status pill morphs from `Pending` to `Settled ✓` while the deal card smoothly transitions across the Kanban column.

### 2. Timing, Easing & Physics Tokens (`firecrawl/open-scouts`)
- **Primary Easing Curve:** `cubic-bezier(0.25, 0.1, 0.25, 1)` (fast initial response with a smooth, zero-overshoot deceleration).
- **Duration Scale (`n × 50ms`):**
  - **Micro-interactions (hover, button press, toggle):** `duration-3` (`150ms`) to `duration-4` (`200ms`) + `animate-button-press` (`scale(0.98)` on active press).
  - **Drawer, modal & tab transitions:** `duration-5` (`250ms`) to `duration-6` (`300ms`).
  - **AI Reasoning & Extraction Staggers:** `45ms–90ms` per item reveal with `Shimmer` skeleton placeholders while streaming.
- **Accessibility & Performance Guardrails:**
  - Always respect `prefers-reduced-motion: reduce` (collapsing spatial translations into instant opacity crossfades).
  - Animate only compositor-friendly properties (`transform`, `opacity`) at a locked `60fps`/`120fps`.

---

## PART V: User Experience (UX), Empty/Offline States & Usability Principles

### 1. OpenAI Principle: Transparent AI Reasoning & Human Control
Users distrust "black-box" AI that silently alters their CRM pipeline.
- **Show the Receipt (`Citation-Backed Mutations`):** Every field updated by **Oga** or **Koda** links back to the exact source snippet (e.g., *"Updated from Damilola's 0:58 voice note at 2:14 PM"* or *"Verified against CAC RC-1849201"*).
- **Collapsible Reasoning Trace (`<Reasoning />`):** Show a concise, reassuring trace (`Thought for 1.8s · Checked CAC Registry & DMARC records`) that expands on click for power users but stays compact by default.
- **1-Tap Reversible Actions:** Every automated pipeline change includes a 1-click **[Undo]** or **[Edit]** affordance.

### 2. Apple Principle: Progressive Disclosure & Direct Manipulation
- **3-Second Executive Comprehension:** The top of every screen answers *"What requires my attention right now?"* in 3 numbers or fewer (`Closed-Won ₦120M`, `Committed ₦430M`, `At-Risk ₦140M`).
- **Zero Modal Maze:** Inspecting a deal, approving **Tobi's** WhatsApp check-in, or generating **Zara's** Paystack link happens inline in a single slide-over or split-pane workspace—never 4 nested popups deep.

### 3. Google Principle: Offline-First Queueing, Empty States & Error Recovery
- **Day-0 Empty States with 1-Click Sample Sandbox:** An empty workspace never shows a dead blank table. It presents an interactive **"10-Minute Sandbox Checklist"** (*1. Test Oga with a sample Lagos voice note · 2. Verify a CAC lead with Koda · 3. Simulate a Paystack webhook with Zara*).
- **Offline / 3G Drop-Off Queueing (`IndexedDB` / `localStorage` Draft Buffer):** If a rep records a 60-second voice note on Third Mainland Bridge and loses mobile data mid-upload, the audio blob and transcript draft persist locally with a calm badge (`Saved offline · Will sync to Oga automatically when connection returns`).
- **Actionable Error Recovery:** When an external service fails, the error banner always provides the immediate fallback action:
  - *CAC Registry Timeout:* `"CAC API took >4s. Lead marked 'Domain Verified (DMARC Pass)' and queued for background CAC retry. [Route to Closer Anyway]"`
  - *Meta 24h Window Expired:* `"Last buyer reply was 74h ago. Switched from free-form text to approved Meta Utility Template 'polite_quote_checkin_v2'."`
  - *Webhook Delay:* `"Awaiting automatic bank webhook. Have a reference code? [Verify Paystack Ref Manually]"`

---

## PART VI: Copywriting & Microcopy Principles

Learned from **Apple Product Copy, Stripe Developer Docs, and High-Trust Nigerian Enterprise Sales**:

### 1. Concrete Local Specificity Over Generic SaaS Jargon
Never write vague Western SaaS filler (*"Synergize your omnichannel GTM workflows"*). Speak the exact daily reality of an African sales floor:

| ❌ Generic Western SaaS Copy (Forbidden) | ✅ Klozdesk Concrete Copy (Required) |
| :--- | :--- |
| *"Automate customer engagement touchpoints"* | *"Tobi triggers a polite Day-3 WhatsApp check-in the moment Chief Bakare opens your quote or shows live WhatsApp activity."* |
| *"Streamline billing & payment collection"* | *"Zara generates a Paystack link & Wema virtual account, tracks split NIBSS deposits, and reconciles your ledger in 1.8s."* |
| *"Enrich inbound MQLs with firmographics"* | *"Koda verifies CAC registration (`RC-1849201`) and corporate email domains to filter out tire-kickers."* |
| *"AI-powered meeting transcription"* | *"Send Oga a 1-minute voice note from Third Mainland Bridge traffic; your Naira pipeline updates itself."* |

### 2. Cultural Intelligence (Executive Respect + Pidgin Comprehension)
- **Outbound Client Copy (Tobi & Zara):** Always respectful, executive, and culturally fluent for high-ticket Nigerian/African buyers (e.g., proper honorifics like *Chief*, *Engr.*, *Dr.*, *Alhaji*; clear milestone deposit breakdowns; zero pushy American cold-call slang).
- **Inbound Rep Comprehension (Oga):** Fluent in code-switched English, Nigerian Pidgin (*"Oga abeg update Crestview..."*), local landmarks (*Ikoyi, Lekki Phase 1, Victoria Island, Maitama, Westlands*), and Naira shorthand (*"145m"*, *"43.5m deposit"*).

### 3. Action-Verb Microcopy & Telemetry Labels
- Buttons name the **exact outcome**, not a generic verb:
  - Use **`Approve & Send on WhatsApp`** instead of `Submit`.
  - Use **`Generate Paystack & Virtual Account`** instead of `Create`.
  - Use **`Verify CAC & Domain KYC`** instead of `Run`.
  - Use **`Sync Voice Debrief to Pipeline`** instead of `Save`.

---

## PART VII: Immediate Build Execution Plan (`/Users/quadri/.gemini/antigravity/scratch/klozdesk`)

With this architecture and design constitution locked, we will now execute the build in [`/Users/quadri/.gemini/antigravity/scratch/klozdesk`](file:///Users/quadri/.gemini/antigravity/scratch/klozdesk):

1. **Commit this Constitution to the Repository:** Save as `ARCHITECTURE_AND_DESIGN_SYSTEM.md` alongside `DESIGN_SYSTEM.md` in the project root.
2. **Install the Firecrawl Open-Scouts Design System Core:**
   - Configure `colors.json`, `tailwind.config.ts` (1:1 pixel scale), `styles/design-system/*`, `CurvyRect`, `HeatButton`, `SlateButton`, `shadcn/*`, and `ai-elements/*`.
3. **Build the Living Deal Memory Store & API Layer (`/api/deals`, `/api/teammates/{tobi,zara,koda,oga}`):**
   - Idempotent webhook simulation, Kobo-accurate Naira ledger, CAC/DMARC verifier, presence-gated WhatsApp cadence engine, and English/Pidgin voice-note-to-CRM parser.
4. **Build All 7 Interactive Application Views (`/`, `/pipeline`, `/teammates/tobi`, `/teammates/zara`, `/teammates/koda`, `/teammates/oga`, `/settings`)** adhering strictly to the Design, Media, Motion, UX, and Copy Constitution above.
5. **Verify, Link from `useklozdesk.com`, Push to GitHub & Deploy to Vercel.**
