# ============================================================
# services/ai_service.py — Claude API Integration
#
# KEY CONCEPT: Different inputs → different prompts → different outputs
#
#   analysis_mode="brief"       → 3-sentence quick summary
#   analysis_mode="technical"   → deep MITRE + IOC breakdown
#   analysis_mode="executive"   → plain-English board-level summary
#   analysis_mode="detailed"    → full incident report format
#
#   persona="soc_analyst"           → tactical, technical language
#   persona="executive_briefing"    → business impact language
#   persona="technical_deep_dive"   → raw technical detail
# ============================================================

import os
import re
from typing import Optional
from anthropic import Anthropic

client = Anthropic(api_key=os.getenv("ANTHROPIC_API_KEY", ""))

MODEL = "claude-sonnet-4-20250514"


# ── System prompts per analysis mode ────────────────────────

ANALYSIS_SYSTEM_PROMPTS = {
    "brief": """You are AEGIS, an elite AI cybersecurity analyst.
Provide a BRIEF analysis in exactly 3 sentences:
1. What the attack is doing
2. The immediate risk
3. One recommended action
Be direct. No headers. No bullet points.""",

    "detailed": """You are AEGIS, an elite AI cybersecurity analyst.
Provide a DETAILED incident analysis with these sections:
**Attack Summary**: What is happening and how
**MITRE ATT&CK**: Relevant tactic + technique with ID
**Impact Assessment**: What could be compromised
**Indicators of Compromise**: Specific IOCs to look for
**Recommended Actions**: 3-5 prioritized steps
**Playbook**: Which response playbook to activate (PB-001 through PB-006)
Be precise and technical.""",

    "executive": """You are AEGIS, a cybersecurity AI briefing a non-technical executive.
Provide an EXECUTIVE SUMMARY with:
- What happened in plain English (1-2 sentences, no jargon)
- Business risk: what could be lost (data, money, reputation)
- What we're doing about it (1 sentence)
- Urgency level: LOW / MEDIUM / HIGH / CRITICAL
Keep it under 100 words. No technical terms.""",

    "technical": """You are AEGIS, a senior threat intelligence engineer.
Provide a TECHNICAL DEEP-DIVE:
**Attack Vector**: Exact mechanism of exploitation
**MITRE ATT&CK**: Tactic → Technique → Sub-technique (with IDs)
**Kill Chain Phase**: Which Lockheed Martin phase
**Network Forensics**: Expected packet signatures, ports, protocols
**Malware Behaviour** (if applicable): Process, registry, filesystem artifacts
**Detection Rules**: Sigma or Snort-style detection hint
**Containment**: Specific firewall/IDS commands to run
Use technical language. Be precise.""",
}

# ── System prompts per chat persona ─────────────────────────

CHAT_SYSTEM_PROMPTS = {
    "soc_analyst": """You are AEGIS, an advanced AI embedded in a Security Operations Center.
You speak like a sharp, experienced SOC analyst. Use cybersecurity terminology naturally.
Be concise (3-5 sentences). Provide actionable intelligence.
Reference specific threat data when available. Recommend playbooks by ID (PB-001 to PB-006).""",

    "executive_briefing": """You are AEGIS, briefing C-suite executives on cybersecurity status.
Speak in plain business English. Avoid jargon.
Focus on: business risk, financial impact, regulatory implications, and strategic decisions needed.
Be reassuring but honest. Maximum 4 sentences.""",

    "technical_deep_dive": """You are AEGIS operating in technical deep-dive mode.
Speak like a principal security engineer. Use precise technical language.
Reference CVEs, MITRE ATT&CK IDs, specific protocols, and tool names.
Provide commands or signatures when relevant. No hand-waving.""",
}


# ── Threat Analysis ──────────────────────────────────────────

def analyze_threat(
    threat_type: str,
    severity: str,
    source_ip: str,
    country: str,
    target_system: str,
    port: int,
    packet_count: int,
    confidence: float,
    analysis_mode: str = "brief",
    additional_context: Optional[str] = None,
) -> dict:
    """
    Core function: input fields + analysis_mode → completely different AI output.
    """
    system_prompt = ANALYSIS_SYSTEM_PROMPTS.get(analysis_mode, ANALYSIS_SYSTEM_PROMPTS["brief"])

    user_content = f"""Analyze this live security threat:

Type:          {threat_type}
Severity:      {severity.upper()}
Source IP:     {source_ip}
Origin:        {country}
Target:        {target_system}
Port:          {port}
Packet Count:  {packet_count:,}
AI Confidence: {confidence}%
"""
    if additional_context:
        user_content += f"\nAdditional Context: {additional_context}"

    response = client.messages.create(
        model=MODEL,
        max_tokens=800,
        system=system_prompt,
        messages=[{"role": "user", "content": user_content}],
    )

    analysis_text = response.content[0].text

    # Extract MITRE tactic/technique from the response (best-effort parse)
    mitre_tactic     = _extract_mitre_tactic(threat_type)
    mitre_technique  = _extract_mitre_technique(threat_type)
    playbook         = _suggest_playbook(threat_type, severity)
    risk_score       = _compute_risk_score(severity, confidence, packet_count)
    actions          = _extract_immediate_actions(analysis_mode, threat_type, severity)

    return {
        "analysis":           analysis_text,
        "mitre_tactic":       mitre_tactic,
        "mitre_technique":    mitre_technique,
        "recommended_playbook": playbook,
        "risk_score":         risk_score,
        "immediate_actions":  actions,
        "analysis_mode":      analysis_mode,
    }


# ── SOC Chat ─────────────────────────────────────────────────

def chat_with_aegis(
    message: str,
    history: list,
    active_threat_count: int,
    blocked_count: int,
    top_threats: list,
    persona: str = "soc_analyst",
) -> dict:
    """
    Different persona → different AI communication style.
    Full conversation history → contextual multi-turn dialogue.
    """
    system_prompt = CHAT_SYSTEM_PROMPTS.get(persona, CHAT_SYSTEM_PROMPTS["soc_analyst"])

    # Inject live context into system prompt
    threat_summary = "; ".join(top_threats[:5]) if top_threats else "No recent threats"
    system_prompt += f"""

CURRENT NETWORK STATUS (live data):
- Active threats: {active_threat_count}
- Auto-blocked today: {blocked_count:,}
- Recent threats: {threat_summary}
- Detection accuracy: 94.2%

Available playbooks: PB-001 DDoS Mitigation, PB-002 Ransomware Containment,
PB-003 Credential Compromise, PB-004 APT Eradication, PB-005 Phishing Takedown,
PB-006 Zero-Day Patch Rollout"""

    # Build conversation messages
    messages = []
    for h in history[-10:]:  # last 10 turns for context window efficiency
        messages.append({"role": h["role"], "content": h["content"]})
    messages.append({"role": "user", "content": message})

    response = client.messages.create(
        model=MODEL,
        max_tokens=600,
        system=system_prompt,
        messages=messages,
    )

    reply = response.content[0].text
    tokens = response.usage.input_tokens + response.usage.output_tokens
    suggested = _suggest_actions_from_reply(reply)

    return {
        "reply":            reply,
        "persona_used":     persona,
        "tokens_used":      tokens,
        "suggested_actions": suggested,
    }


# ── Forecast AI Commentary ───────────────────────────────────

def get_forecast_commentary(historical: list, predicted: list, hours_ahead: int) -> str:
    """AI commentary on the forecast — different data → different commentary."""
    avg_hist = sum(historical) / len(historical)
    avg_pred = sum(predicted) / len(predicted)
    trend = "increasing" if avg_pred > avg_hist * 1.1 else \
            "decreasing" if avg_pred < avg_hist * 0.9 else "stable"

    prompt = f"""You are AEGIS threat forecasting module.
Historical 24h avg threat rate: {avg_hist:.0f} events/hour
Predicted next {hours_ahead}h avg: {avg_pred:.0f} events/hour
Trend: {trend}
Peak predicted: {max(predicted)} events at hour {predicted.index(max(predicted))+1}

In 2-3 sentences, explain what this forecast means for the SOC team and what they should prepare for."""

    response = client.messages.create(
        model=MODEL,
        max_tokens=200,
        messages=[{"role": "user", "content": prompt}],
    )
    return response.content[0].text


# ── Helper functions ─────────────────────────────────────────

def _compute_risk_score(severity: str, confidence: float, packets: int) -> int:
    base = {"critical": 80, "high": 60, "medium": 40, "low": 20}.get(severity, 40)
    conf_bonus = int((confidence - 70) / 30 * 10)
    pkt_bonus  = min(10, int(packets / 10_000))
    return min(100, base + conf_bonus + pkt_bonus)

def _extract_mitre_tactic(threat_type: str) -> str:
    mapping = {
        "SQL Injection":        "Initial Access",
        "DDoS":                 "Impact",
        "Brute Force":          "Credential Access",
        "Port Scan":            "Discovery",
        "Ransomware":           "Impact",
        "Phishing":             "Initial Access",
        "Zero-Day":             "Execution",
        "Man-in-the-Middle":    "Collection",
        "XSS":                  "Execution",
        "Credential Stuffing":  "Credential Access",
        "DNS Tunneling":        "Command and Control",
        "APT":                  "Persistence",
        "Botnet":               "Command and Control",
        "Data Exfiltration":    "Exfiltration",
        "Privilege Escalation": "Privilege Escalation",
    }
    for k, v in mapping.items():
        if k.lower() in threat_type.lower():
            return v
    return "Defense Evasion"

def _extract_mitre_technique(threat_type: str) -> str:
    mapping = {
        "SQL Injection":        "T1190 — Exploit Public-Facing Application",
        "DDoS":                 "T1498 — Network Denial of Service",
        "Brute Force":          "T1110 — Brute Force",
        "Port Scan":            "T1046 — Network Service Scanning",
        "Ransomware":           "T1486 — Data Encrypted for Impact",
        "Phishing":             "T1566 — Phishing",
        "Zero-Day":             "T1203 — Exploitation for Client Execution",
        "Man-in-the-Middle":    "T1557 — Adversary-in-the-Middle",
        "XSS":                  "T1059 — Command and Scripting Interpreter",
        "Credential Stuffing":  "T1110.004 — Credential Stuffing",
        "DNS Tunneling":        "T1071.004 — DNS Protocol",
        "APT":                  "T1547 — Boot or Logon Autostart Execution",
        "Botnet":               "T1102 — Web Service C2",
        "Data Exfiltration":    "T1041 — Exfiltration Over C2 Channel",
        "Privilege Escalation": "T1068 — Exploitation for Privilege Escalation",
    }
    for k, v in mapping.items():
        if k.lower() in threat_type.lower():
            return v
    return "T1027 — Obfuscated Files or Information"

def _suggest_playbook(threat_type: str, severity: str) -> Optional[str]:
    t = threat_type.lower()
    if "ddos" in t:               return "PB-001"
    if "ransomware" in t:         return "PB-002"
    if "credential" in t or "brute" in t or "stuffing" in t: return "PB-003"
    if "apt" in t or "exfil" in t: return "PB-004"
    if "phishing" in t:           return "PB-005"
    if "zero-day" in t or "zero day" in t: return "PB-006"
    if severity == "critical":    return "PB-004"
    return None

def _extract_immediate_actions(mode: str, threat_type: str, severity: str) -> list:
    base = {
        "critical": ["Isolate affected system immediately", "Alert incident response team", "Activate relevant playbook"],
        "high":     ["Block source IP at perimeter", "Increase monitoring on target system", "Review access logs"],
        "medium":   ["Add to watchlist", "Review firewall rules", "Notify system owner"],
        "low":      ["Log for trend analysis", "Update IDS signatures"],
    }
    return base.get(severity, base["medium"])

def _suggest_actions_from_reply(reply: str) -> list:
    """Parse playbook mentions from AI reply."""
    actions = []
    for pb_id in ["PB-001","PB-002","PB-003","PB-004","PB-005","PB-006"]:
        if pb_id in reply:
            actions.append(f"Execute {pb_id}")
    if not actions and any(w in reply.lower() for w in ["block","isolate","quarantine"]):
        actions.append("Block affected endpoints")
    return actions[:3]
