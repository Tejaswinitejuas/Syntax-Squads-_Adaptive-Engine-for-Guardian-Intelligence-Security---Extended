# AEGIS — Adaptive Engine for Guardian Intelligence Security Extended

> AI-Driven Cyber Defense Dashboard powered by Claude (Anthropic)

![AEGIS Banner](https://img.shields.io/badge/AEGIS-Cyber%20Defense-00e5ff?style=for-the-badge&logo=shield&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-green?style=for-the-badge)
![Claude](https://img.shields.io/badge/Powered%20by-Claude%20AI-9c6bff?style=for-the-badge)

## Overview

AEGIS is a real-time AI-powered cybersecurity operations dashboard that uses Claude (Anthropic) for intelligent threat analysis, automated response recommendations, and predictive forecasting. Built for the **Syntax Squads** hackathon under the theme: *AI-Driven Cyber Defense for the Next Digital Era*.

## Features

### 🛡️ Dashboard
- Live KPI cards: threats detected, auto-blocked, mean time to detect
- Animated global threat map with attack arc visualizations
- Real-time threat feed with severity indicators
- Attack vector bar chart & severity trend line chart
- Live system log terminal (color-coded INFO / WARN / ALERT / OK)
- Scrolling ticker with live threat events

### ⚠️ Threats View
- Full threat intelligence table with severity, source IP, target, AI confidence
- One-click BLOCK action per threat
- Threat category doughnut chart
- Top attacker geographies ranked by volume

### 🔗 Network View
- Animated network topology canvas
- Nodes: servers, endpoints, firewalls, databases, routers, cloud
- Anomalous nodes highlighted with pulsing red rings
- Live packet flow animation across edges

### ⚡ Response Center
- Automated response playbooks (DDoS, Ransomware, Credential Compromise, APT, Phishing, Zero-Day)
- One-click playbook execution with AI confirmation
- Active operation status with progress bar

### 🔍 Intel Feed
- CVE Vulnerability Tracker with CVSS scores
- Threat Actor Profiles (nation-state, ransomware groups)
- Predictive ML threat forecast chart (historical + 24h projection)

### 🤖 AEGIS AI (Claude-powered)
- Real-time AI chat panel powered by `claude-sonnet-4-20250514`
- Threat detail modal: click any threat → AI analyzes it live (MITRE ATT&CK referenced)
- Quick-action buttons: Analyze threat, Attack patterns, DDoS playbook, Forecast threats
- Full network context sent with every query for situational awareness

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Vanilla HTML5 / CSS3 / JavaScript (ES2020+) |
| Charts | Chart.js 4.4.1 |
| AI Backend | Anthropic Claude API (`claude-sonnet-4-20250514`) |
| Fonts | Share Tech Mono · Rajdhani · Exo 2 (Google Fonts) |
| Canvas | HTML5 Canvas API (threat map + network topology) |
| Hosting | Static — no server required |

## Project Structure

```
aegis/
├── index.html          # Main application (single-file frontend)
├── css/
│   └── styles.css      # Extracted stylesheet
├── js/
│   ├── data.js         # Threat data, mock generators, constants
│   ├── charts.js       # Chart.js initializations & renderers
│   ├── network.js      # Network topology canvas animation
│   ├── threatmap.js    # Global threat map canvas
│   ├── ai.js           # Anthropic API integration (chat + threat analysis)
│   ├── ui.js           # Navigation, views, playbooks, CVE, actors
│   └── main.js         # App init, intervals, live stat updates
└── README.md
```

## Quick Start

### Option 1 — Open directly (no server needed)
```bash
git clone https://github.com/TejaswiniTejas/Syntax-Squads-Adaptive-Engine-for-Guardian-Intelligence-Security-Extended
cd Syntax-Squads-Adaptive-Engine-for-Guardian-Intelligence-Security-Extended
open index.html
# or: python3 -m http.server 8080
```

### Option 2 — Live Server (VS Code)
1. Install the **Live Server** extension in VS Code
2. Right-click `index.html` → **Open with Live Server**

## Configuration

The Anthropic API key is handled by the platform proxy — **no API key is required in the source code**. If deploying independently:

1. Create a `.env` file (for a Node.js wrapper) or replace the fetch headers:
```js
headers: {
  'Content-Type': 'application/json',
  'x-api-key': 'YOUR_ANTHROPIC_API_KEY',
  'anthropic-version': '2023-06-01'
}
```

> ⚠️ Never commit API keys to version control. Use environment variables or a backend proxy.

## AI Capabilities

### Threat Analysis (Per-Incident)
When you click any threat in the feed or table, AEGIS calls Claude with:
- Threat type, severity, source IP & country
- Target system, port, packet count
- AI confidence score

Claude returns a 3–4 sentence MITRE ATT&CK–referenced analysis with recommended immediate action.

### Conversational SOC Assistant
The right-panel chat sends Claude:
- Current active threat count
- Live threat summary (top 5 incidents)
- Block/detection statistics

Claude responds as an authoritative cybersecurity AI with actionable intelligence in 3–5 sentences.

## Hackathon Theme Alignment

| Theme Requirement | AEGIS Implementation |
|------------------|---------------------|
| AI threat detection | ML confidence scoring + Claude real-time analysis |
| Automated response | One-click playbooks with AI-guided execution |
| Predictive cybersecurity | 24h ML forecast chart in Intel Feed |
| Innovative approach | Live animated network topology + global threat map |

## Screenshots

> Dashboard → Threats → Network → Response → Intel Feed + AI Chat

*(Add screenshots here after deployment)*

## Team

**Syntax Squads** — Hackathon Project

## License

MIT License — see [LICENSE](LICENSE) for details.
