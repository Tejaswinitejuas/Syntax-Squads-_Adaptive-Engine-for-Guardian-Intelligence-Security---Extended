# ============================================================
# services/threat_engine.py — Dynamic Threat Simulation
# Different filters → different data returned
# ============================================================

import random
import string
from datetime import datetime
from typing import Optional
from models.schemas import ThreatItem, ThreatFilter

# ── Static datasets ──────────────────────────────────────────

THREAT_TYPES = [
    "SQL Injection", "DDoS Attack", "Brute Force SSH", "Port Scan",
    "Ransomware", "Phishing Campaign", "Zero-Day Exploit", "Man-in-the-Middle",
    "XSS Attack", "Credential Stuffing", "DNS Tunneling", "APT Intrusion",
    "Botnet C2", "Data Exfiltration", "Privilege Escalation",
]

SEVERITIES_WEIGHTED = (
    ["critical"] * 2 +
    ["high"]     * 3 +
    ["medium"]   * 4 +
    ["low"]      * 3
)

STATUSES = ["active", "analyzing", "blocked", "mitigated"]

COUNTRIES = [
    "China", "Russia", "USA", "North Korea", "Brazil",
    "Nigeria", "Germany", "Ukraine", "Iran", "India",
]

TARGETS = [
    "web-server-01", "auth-api", "db-cluster-3",
    "mail-server", "vpn-gateway", "ci-pipeline", "admin-portal",
]

PORTS = [22, 80, 443, 3389, 8080, 3306, 1433, 53, 21, 25, 110, 8443]

# ── In-memory threat store (simulates a live DB) ─────────────
# Pre-populated so the dashboard always has data
_threat_store: list[dict] = []


def _random_ip() -> str:
    return ".".join(str(random.randint(1, 254)) for _ in range(4))

def _random_id(prefix="THR") -> str:
    suffix = "".join(random.choices(string.ascii_uppercase + string.digits, k=6))
    return f"{prefix}-{suffix}"

def _generate_one() -> dict:
    sev = random.choice(SEVERITIES_WEIGHTED)
    return {
        "id":         _random_id(),
        "type":       random.choice(THREAT_TYPES),
        "severity":   sev,
        "source_ip":  _random_ip(),
        "country":    random.choice(COUNTRIES),
        "target":     random.choice(TARGETS),
        "confidence": round(random.uniform(71, 99), 1),
        "status":     random.choice(["active", "analyzing"]) if sev == "critical"
                      else random.choice(STATUSES),
        "port":       random.choice(PORTS),
        "packets":    random.randint(1_000, 99_000),
        "timestamp":  datetime.utcnow().isoformat(),
    }

# Seed initial data
def _seed_store(n: int = 20):
    global _threat_store
    _threat_store = [_generate_one() for _ in range(n)]

_seed_store()


# ── Public API ───────────────────────────────────────────────

def get_threats(f: ThreatFilter) -> list[dict]:
    """
    Apply filters — each filter combination returns different results.
    severity=critical → only critical threats
    country=Russia    → only Russian-origin threats
    etc.
    """
    results = list(_threat_store)

    if f.severity:
        results = [t for t in results if t["severity"] == f.severity]
    if f.status:
        results = [t for t in results if t["status"] == f.status]
    if f.country:
        results = [t for t in results
                   if f.country.lower() in t["country"].lower()]
    if f.threat_type:
        results = [t for t in results
                   if f.threat_type.lower() in t["type"].lower()]

    return results[: f.limit]


def add_threat() -> dict:
    """Generate a brand-new threat and add to the store."""
    t = _generate_one()
    _threat_store.insert(0, t)
    if len(_threat_store) > 200:
        _threat_store.pop()
    return t


def block_threat(threat_id: str) -> dict:
    """Mark a threat as blocked. Returns updated threat."""
    for t in _threat_store:
        if t["id"] == threat_id:
            t["status"] = "blocked"
            return t
    raise ValueError(f"Threat {threat_id} not found")


def get_stats() -> dict:
    """
    Compute live stats from current threat store.
    Recalculates every call → reflects real state.
    """
    active    = [t for t in _threat_store if t["status"] == "active"]
    blocked   = [t for t in _threat_store if t["status"] == "blocked"]
    critical  = [t for t in _threat_store if t["severity"] == "critical"]

    # Attack vector distribution
    vector_counts: dict[str, int] = {}
    for t in _threat_store:
        key = t["type"].split()[0]  # first word e.g. "SQL", "DDoS"
        vector_counts[key] = vector_counts.get(key, 0) + 1

    top_vectors = dict(
        sorted(vector_counts.items(), key=lambda x: x[1], reverse=True)[:7]
    )

    block_rate = (len(blocked) / len(_threat_store) * 100) if _threat_store else 0
    crit_count = len(critical)

    if crit_count > 5:
        threat_level = "critical"
    elif crit_count > 1:
        threat_level = "elevated"
    else:
        threat_level = "normal"

    return {
        "threats_detected_24h":  len(_threat_store),
        "auto_blocked_24h":      len(blocked) + random.randint(900, 1300),
        "active_threats":        len(active),
        "critical_threats":      crit_count,
        "mean_time_to_detect_ms": round(random.uniform(600, 1200), 1),
        "block_rate_percent":    round(block_rate, 1),
        "ai_accuracy_percent":   round(random.uniform(92, 97), 1),
        "events_per_second":     random.randint(2_000, 4_000),
        "top_attack_vectors":    top_vectors,
        "threat_level":          threat_level,
        "generated_at":          datetime.utcnow().isoformat(),
    }


def get_forecast(hours_ahead: int) -> dict:
    """
    Different hours_ahead → different forecast arrays.
    Returns historical (24h) + predicted (hours_ahead).
    """
    historical = [random.randint(5, 40) for _ in range(24)]

    # Trend: slightly rising
    last = historical[-1]
    predicted = []
    for i in range(hours_ahead):
        last = max(0, round(last + random.uniform(-5, 6) + i * 0.1))
        predicted.append(last)

    # Labels
    h_labels = [f"-{24-i}h" for i in range(24)]
    p_labels = [f"+{i+1}h" for i in range(hours_ahead)]

    peak_hour = predicted.index(max(predicted))

    return {
        "historical":       historical,
        "predicted":        predicted,
        "labels":           h_labels + p_labels,
        "peak_predicted_hour": peak_hour,
        "confidence_band":  "±15%",
    }


# ── Playbook registry ────────────────────────────────────────

PLAYBOOKS = {
    "PB-001": {"name": "DDoS Mitigation",              "eta": 45,  "steps": [
        "Activate traffic scrubbing pipeline",
        "Apply rate-limiting rules at edge",
        "Null-route top 50 attacking IPs",
        "Notify upstream ISP for BGP blackhole",
        "Monitor scrubbing effectiveness",
    ]},
    "PB-002": {"name": "Ransomware Containment",       "eta": 12,  "steps": [
        "Isolate infected endpoint from network",
        "Kill malicious process tree",
        "Snapshot clean backup volumes",
        "Scan neighbouring nodes for lateral spread",
        "Initiate IR ticket and notify CISO",
    ]},
    "PB-003": {"name": "Credential Compromise",        "eta": 30,  "steps": [
        "Force password reset for affected accounts",
        "Revoke all active sessions and OAuth tokens",
        "Enable step-up MFA on all admin accounts",
        "Audit access logs for 48h pre-compromise",
        "Notify affected users via secure channel",
    ]},
    "PB-004": {"name": "APT Eradication",              "eta": 300, "steps": [
        "Hunt for persistence mechanisms (registry, cron, services)",
        "Identify and sever C2 channels",
        "Remove implants and backdoors",
        "Patch all exploited pivot paths",
        "Conduct full forensic imaging",
        "Rebuild compromised systems from golden image",
    ]},
    "PB-005": {"name": "Phishing Takedown",            "eta": 60,  "steps": [
        "Block sender domains at email gateway",
        "Quarantine all received phishing emails",
        "Alert affected users with remediation steps",
        "Submit malicious URLs to blocklist providers",
        "Report to relevant abuse contacts",
    ]},
    "PB-006": {"name": "Zero-Day Patch Rollout",       "eta": 90,  "steps": [
        "Deploy virtual patch via WAF rule",
        "Identify all exposed asset instances",
        "Apply vendor emergency patch where available",
        "Monitor for exploit attempts post-patch",
        "File CVE tracking ticket",
    ]},
}

def run_playbook(playbook_id: str) -> dict:
    pb = PLAYBOOKS.get(playbook_id)
    if not pb:
        raise ValueError(f"Playbook {playbook_id} not found")
    return pb
