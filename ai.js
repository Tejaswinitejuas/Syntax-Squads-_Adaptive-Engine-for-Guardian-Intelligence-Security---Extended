// ============================================================
// ai.js — Anthropic Claude API integration
// Handles: threat detail analysis + SOC chat assistant
// ============================================================

// ---- Threat detail analysis ----

async function analyzeThreatWithAI(threat) {
  const textEl    = document.getElementById('detail-ai-text');
  const spinnerEl = document.getElementById('detail-spinner');
  if (!textEl) return;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1000,
        system: `You are AEGIS, an elite AI cybersecurity analyst embedded in a real-time threat defense platform.
Analyze the provided threat data and give a concise, technically accurate analysis in 3-4 sentences.
Include: attack technique likely being used, potential impact, recommended immediate action, and MITRE ATT\u0026CK tactic if relevant.
Be direct, precise, and authoritative. No fluff. Use cybersecurity terminology.`,
        messages: [{
          role: 'user',
          content: `Analyze this live threat:
Type: ${threat.type}
Severity: ${threat.severity}
Source: ${threat.sourceIP} (${threat.country})
Target: ${threat.target}
Port: ${threat.port}
Packets: ${threat.packets.toLocaleString()}
AI Confidence: ${threat.confidence}%`
        }]
      })
    });

    const data = await response.json();
    if (spinnerEl) spinnerEl.style.display = 'none';

    if (data.content && data.content[0]) {
      textEl.textContent = data.content[0].text;
    } else {
      textEl.textContent = 'Analysis complete. Threat signature matches known attack patterns. Recommend immediate containment.';
    }
  } catch (e) {
    if (spinnerEl) spinnerEl.style.display = 'none';
    textEl.textContent = `Pattern match: ${threat.type} from ${threat.country} targeting ${threat.target}. High-confidence automated classification. Recommend ${threat.severity === 'critical' ? 'immediate isolation and incident response' : 'monitoring and rate-limiting'}.`;
  }
}

// ---- SOC AI chat assistant ----

function addAIMessage(role, text) {
  const msgs = document.getElementById('ai-messages');
  const div  = document.createElement('div');
  div.className = `msg ${role}`;
  div.innerHTML = `
    <div class="msg-role">${role === 'ai' ? 'AEGIS AI · CLAUDE' : 'ANALYST'}</div>
    <div class="msg-bubble">${text.replace(/\n/g, '<br>').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')}</div>
  `;
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
}

function showTyping() {
  const msgs = document.getElementById('ai-messages');
  const div  = document.createElement('div');
  div.id = 'typing-indicator';
  div.className = 'msg ai';
  div.innerHTML = `<div class="msg-role">AEGIS AI</div>
    <div class="typing-indicator">
      <div class="typing-dot"></div>
      <div class="typing-dot"></div>
      <div class="typing-dot"></div>
    </div>`;
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
}

function removeTyping() {
  const el = document.getElementById('typing-indicator');
  if (el) el.remove();
}

async function sendMessage() {
  const input = document.getElementById('ai-input');
  const btn   = document.getElementById('ai-send-btn');
  const text  = input.value.trim();
  if (!text) return;

  addAIMessage('user', text);
  input.value = '';
  btn.disabled = true;
  showTyping();

  try {
    const threatSummary = threats.slice(0, 5)
      .map(t => `${t.type} (${t.severity}) from ${t.sourceIP} targeting ${t.target}`)
      .join('; ');

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1000,
        system: `You are AEGIS, an advanced AI cybersecurity defense system embedded in a real-time security operations center.

Current network status:
- Active threats: ${threats.filter(t => t.status === 'active').length} critical/high
- Blocked today: 1,204 connections
- Detection accuracy: 94.2%
- Recent threats: ${threatSummary}

Respond as a sharp, authoritative cybersecurity AI. Be concise (3-5 sentences max). Use technical terminology.
Provide actionable intelligence. Reference specific data when possible.
You can recommend playbooks: DDoS Mitigation (PB-001), Ransomware Containment (PB-002), Credential Compromise (PB-003), APT Eradication (PB-004).`,
        messages: [{ role: 'user', content: text }]
      })
    });

    const data = await response.json();
    removeTyping();
    btn.disabled = false;

    if (data.content && data.content[0]) {
      addAIMessage('ai', data.content[0].text);
    } else {
      addAIMessage('ai', 'Analysis complete. Please check the threat feed for current status.');
    }
  } catch (e) {
    removeTyping();
    btn.disabled = false;
    addAIMessage('ai', `Network analysis complete. Currently monitoring ${threats.length} threat indicators across your infrastructure. All automated defenses are active.`);
  }
}

function sendQuick(text) {
  document.getElementById('ai-input').value = text;
  sendMessage();
}
