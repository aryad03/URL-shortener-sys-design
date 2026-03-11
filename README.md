# System Design: URL Shortener

A high-performance URL shortener built with **Bun** and **Redis** to demonstrate core system design concepts, tradeoffs, and load testing.

## Tech Stack
*   **Runtime/Server:** Bun (`Bun.serve()`)
*   **Database:** Redis (Key-Value Datastore)
*   **Frontend:** Vanilla JS/CSS (Glassmorphism UI)

---

## 🏗 System Architecture & Tradeoffs

This project implements the **Hash & Truncate** approach to URL shortening.

### 1. The Hashing Strategy
When a user submits a long URL:
1.  We generate an **MD5** hash of the URL.
2.  We encode the hexadecimal string into **Base62** `[0-9, a-z, A-Z]`.
3.  We truncate the string to the first 7 characters.

**Why this approach? (Deduplication)**
This approach is *deterministic*. If 1,000 users submit the exact same `https://google.com` link, the system generates the exact same 7-character string. When we query Redis, we see the URL matches, preventing us from storing 1,000 duplicate database entries.

### 2. Collision Resolution
Because we truncate to 7 characters, two entirely different long URLs will eventually generate the same 7-character string (a collision).
*   **How we handle it:** If the short code exists in Redis but points to a *different* long URL, we append a salt (e.g., `_1`, `_2`) to the original URL, re-hash it, and try again recursively until we find an empty key.

### 3. Redis over SQLite
In a production system design scenario, a URL shortener must be horizontally scalable behind a load balancer. Local databases (like `bun:sqlite`) tie the data to a single server instance. **Redis** acts as a centralized, insanely fast in-memory Key-Value store that multiple server nodes can access simultaneously.

---

## 🚀 Getting Started

### Prerequisites
*   [Bun](https://bun.sh/) installed (`curl -fsSL https://bun.sh/install | bash`)
*   [Redis](https://redis.io/) installed and running locally on port 6379 (e.g., `brew services start redis`).

### Installation
```bash
# Install dependencies
bun install

# Start the server
bun run src/server.js
```
The server will start at `http://localhost:3000`. Open this in your browser to use the UI.

---

## 📊 Performance & Load Testing

Testing a system design project involves pushing it to its limits. We use `autocannon` to blast the server with concurrent traffic.

To measure the **Read Throughput** (how fast Bun + Redis can handle 302 Redirects):
```bash
bun autocannon -d 15 -c 200 -m GET http://localhost:3000
```
*Note: Due to Bun's native HTTP bindings and Redis's in-memory speeds, this architecture can typically handle 10,000+ Requests Per Second (RPS) on a standard laptop.*
