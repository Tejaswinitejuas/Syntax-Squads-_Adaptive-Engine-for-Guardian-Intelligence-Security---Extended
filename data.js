// ============================================================
// data.js — Threat data, mock generators, and static datasets
// AEGIS — Adaptive Engine for Guardian Intelligence Security
// ============================================================

const THREAT_TYPES = [
  'SQL Injection', 'DDoS Attack', 'Brute Force SSH', 'Port Scan',
  'Ransomware', 'Phishing Campaign', 'Zero-Day Exploit', 'Man-in-the-Middle',
  'XSS Attack', 'Credential Stuffing', 'DNS Tunneling', 'APT Intrusion',
  'Botnet C2', 'Data Exfiltration', 'Privilege Escalation'
];

const SEVERITIES = ['critical', 'critical', 'high', 'high', 'medium', 'medium', 'low'];
const STATUSES   = ['active', 'analyzing', 'blocked', 'mitigated'];
const COUNTRIES  = ['CN', 'RU', 'US', 'KP', 'BR', 'NG', 'DE', 'UA', 'IR', 'IN'];
const TARGETS    = [
  'web-server-01', 'auth-api', 'db-cluster-3',
  'mail-server', 'vpn-gateway', 'ci-pipeline', 'admin-portal'
];

const LOG_MESSAGES = [
  ['INFO',  'IDS signature database updated — 4,821 new rules loaded'],
  ['ALERT', 'Suspicious lateral movement detected on subnet 10.0.2.0/24'],
  ['INFO',  'ML model retrained with 2,400 new threat samples'],
  ['WARN',  'Elevated traffic from autonomous system AS4134'],
  ['OK',    'Auto-block rule applied: 192.168.x.x range quarantined'],
  ['ALERT', 'Potential data exfiltration: 2.3GB upload to unknown endpoint'],
  ['INFO',  'Threat intelligence feed synchronized — CVE database current'],
  ['OK',    'DDoS scrubbing activated — absorbing 12 Gbps attack volume'],
  ['WARN',  'Failed login attempts exceed threshold on admin-portal'],
  ['INFO',  'Behavioral baseline recalculated for 247 network nodes'],
  ['ALERT', 'Zero-day signature match: exploit pattern CVE-2024-XXXX'],
  ['OK',    'Ransomware process tree terminated — 0 files encrypted'],
];

const TICKER_ITEMS = [
  { color: '#ff3b3b', text: 'CRITICAL: SQL Injection on auth-api from 185.220.101.47' },
  { color: '#ffb300', text: 'WARN: Brute force SSH — 2,400 attempts in 60s' },
  { color: '#00e5ff', text: 'INTEL: New CVE-2024-6387 signatures deployed' },
  { color: '#00e676', text: 'AUTO-BLOCK: 47 IPs quarantined — botnet pattern detected' },
  { color: '#9c6bff', text: 'ML MODEL: Anomaly confidence threshold updated to 94.2%' },
  { color: '#ff7700', text: 'HIGH: Data exfiltration attempt — db-cluster-3 → external' },
  { color: '#00e5ff', text: 'SYSTEM: Threat DB synced — 2.1M IOCs loaded' },
  { color: '#00e676', text: 'RESPONSE: DDoS mitigation active — absorbing 8.4Gbps' },
];

const PLAYBOOKS = [
  { id: 'PB-001', name: 'DDoS Mitigation',             desc: 'Rate-limit + traffic scrubbing + null-route propagation for volumetric attacks', icon: '🌊', severity: 'high',     time: '45s',    auto: true  },
  { id: 'PB-002', name: 'Ransomware Containment',       desc: 'Isolate affected endpoints, snapshot backups, kill malicious processes',          icon: '🔒', severity: 'critical', time: '12s',    auto: true  },
  { id: 'PB-003', name: 'Credential Compromise Response',desc: 'Force password resets, revoke sessions, enable step-up auth',                   icon: '🔑', severity: 'high',     time: '30s',    auto: false },
  { id: 'PB-004', name: 'APT Eradication',              desc: 'Hunt persistent footholds, clean implants, patch pivot paths',                   icon: '🎯', severity: 'critical', time: 'Manual', auto: false },
  { id: 'PB-005', name: 'Phishing Takedown',            desc: 'Block sender domains, quarantine emails, alert affected users',                  icon: '📧', severity: 'medium',   time: '60s',    auto: true  },
  { id: 'PB-006', name: 'Zero-Day Patch Rollout',       desc: 'Emergency virtual patching via WAF rules pending vendor fix',                    icon: '⚡', severity: 'critical', time: '90s',    auto: false },
];

const CVE_DATA = [
  { id: 'CVE-2024-3094',  desc: 'XZ Utils backdoor — SSH auth bypass',             cvss: 10.0, status: 'PATCHED'   },
  { id: 'CVE-2024-21762', desc: 'FortiOS SSL VPN path traversal RCE',              cvss: 9.6,  status: 'ACTIVE'    },
  { id: 'CVE-2024-1709',  desc: 'ConnectWise ScreenConnect auth bypass',           cvss: 10.0, status: 'PATCHED'   },
  { id: 'CVE-2023-44487', desc: 'HTTP/2 Rapid Reset DDoS amplification',           cvss: 7.5,  status: 'MITIGATED' },
  { id: 'CVE-2024-6387',  desc: 'OpenSSH regreSSHion RCE as root',                 cvss: 8.1,  status: 'ACTIVE'    },
];

const ACTORS = [
  { name: 'Midnight Blizzard', origin: 'RU', type: 'Nation-State',   targets: 'Gov/Defense',    ttps: 'Spearphishing, OAuth abuse',     active: true  },
  { name: 'Lazarus Group',     origin: 'KP', type: 'Nation-State',   targets: 'Finance/Crypto', ttps: 'Supply chain, zero-days',        active: true  },
  { name: 'LockBit 3.0',       origin: '??', type: 'Ransomware',     targets: 'Enterprise',     ttps: 'RaaS, double extortion',         active: false },
  { name: 'APT41',             origin: 'CN', type: 'Dual-Purpose',   targets: 'Tech/Healthcare', ttps: 'Living-off-the-land, LOTL',    active: true  },
];

// ---- Utility helpers ----

function randomIP() {
  return `${randInt(1,254)}.${randInt(0,255)}.${randInt(0,255)}.${randInt(1,254)}`;
}

function randomItem(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randInt(a, b) {
  return Math.floor(Math.random() * (b - a + 1)) + a;
}

// ---- Threat generator ----

function generateThreat() {
  const sev = randomItem(SEVERITIES);
  return {
    id:        'THR-' + Math.random().toString(36).substr(2, 6).toUpperCase(),
    type:      randomItem(THREAT_TYPES),
    severity:  sev,
    sourceIP:  randomIP(),
    country:   randomItem(COUNTRIES),
    target:    randomItem(TARGETS),
    confidence: randInt(71, 99),
    status:    sev === 'critical' ? randomItem(['active', 'analyzing']) : randomItem(STATUSES),
    timestamp: new Date(),
    packets:   randInt(1000, 99000),
    port:      randomItem([22, 80, 443, 3389, 8080, 3306, 1433, 53]),
  };
}

// ---- Live threat store ----

let threats = Array.from({ length: 12 }, generateThreat);
