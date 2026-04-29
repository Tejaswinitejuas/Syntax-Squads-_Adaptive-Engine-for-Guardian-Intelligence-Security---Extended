# ============================================================
# models/schemas.py — All Pydantic request & response models
# Every API endpoint has typed input → typed output
# ============================================================

from pydantic import BaseModel, Field, EmailStr
from typing import Optional, List, Literal
from datetime import datetime
import uuid


# ── Auth ────────────────────────────────────────────────────

class UserRegister(BaseModel):
    username: str = Field(..., min_length=3, max_length=30)
    email: str = Field(..., description="User email")
    password: str = Field(..., min_length=6)
    role: Literal["analyst", "admin", "viewer"] = "analyst"

class UserLogin(BaseModel):
    username: str
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    username: str
    role: str
    expires_in: int   # seconds


# ── Threat Analysis ─────────────────────────────────────────

class ThreatAnalysisInput(BaseModel):
    """
    Different inputs → different AI analysis outputs.
    Every field changes what Claude returns.
    """
    threat_type: str = Field(..., description="e.g. SQL Injection, DDoS, Ransomware")
    severity: Literal["critical", "high", "medium", "low"]
    source_ip: str
    country: str
    target_system: str
    port: int
    packet_count: int
    confidence: float = Field(..., ge=0, le=100)
    # Optional context — changes depth of analysis
    additional_context: Optional[str] = None
    # Analysis mode — changes the format of AI response
    analysis_mode: Literal["brief", "detailed", "executive", "technical"] = "brief"

class ThreatAnalysisOutput(BaseModel):
    threat_id: str
    analysis: str
    mitre_tactic: str
    mitre_technique: str
    recommended_playbook: Optional[str]
    risk_score: int          # 0-100, computed by backend
    immediate_actions: List[str]
    analysis_mode: str
    generated_at: str


# ── Chat / SOC Assistant ────────────────────────────────────

class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str

class ChatInput(BaseModel):
    """
    Full conversation history + live network context.
    Context fields change how AI responds.
    """
    message: str
    history: List[ChatMessage] = []
    # Network context — injected into system prompt
    active_threat_count: int = 0
    blocked_count: int = 0
    top_threats: List[str] = []
    # Persona changes AI tone
    persona: Literal["soc_analyst", "executive_briefing", "technical_deep_dive"] = "soc_analyst"

class ChatOutput(BaseModel):
    reply: str
    persona_used: str
    tokens_used: int
    suggested_actions: List[str]


# ── Threat Data (simulation) ────────────────────────────────

class ThreatFilter(BaseModel):
    severity: Optional[Literal["critical", "high", "medium", "low"]] = None
    status: Optional[Literal["active", "analyzing", "blocked", "mitigated"]] = None
    country: Optional[str] = None
    threat_type: Optional[str] = None
    limit: int = Field(default=20, ge=1, le=100)

class ThreatItem(BaseModel):
    id: str
    type: str
    severity: str
    source_ip: str
    country: str
    target: str
    confidence: float
    status: str
    port: int
    packets: int
    timestamp: str

class ThreatListOutput(BaseModel):
    threats: List[ThreatItem]
    total: int
    filters_applied: dict
    generated_at: str


# ── Block Threat ────────────────────────────────────────────

class BlockThreatInput(BaseModel):
    threat_id: str
    reason: Optional[str] = "Manual block by analyst"

class BlockThreatOutput(BaseModel):
    threat_id: str
    status: str
    message: str
    blocked_at: str


# ── Playbook Execution ──────────────────────────────────────

class PlaybookRunInput(BaseModel):
    playbook_id: str
    target_threat_id: Optional[str] = None
    analyst_note: Optional[str] = None

class PlaybookRunOutput(BaseModel):
    operation_id: str
    playbook_id: str
    playbook_name: str
    status: str
    steps: List[str]
    eta_seconds: int
    started_at: str


# ── Dashboard Stats ─────────────────────────────────────────

class DashboardStats(BaseModel):
    threats_detected_24h: int
    auto_blocked_24h: int
    active_threats: int
    critical_threats: int
    mean_time_to_detect_ms: float
    block_rate_percent: float
    ai_accuracy_percent: float
    events_per_second: int
    top_attack_vectors: dict
    threat_level: Literal["normal", "elevated", "critical"]
    generated_at: str


# ── Forecast ────────────────────────────────────────────────

class ForecastInput(BaseModel):
    hours_ahead: int = Field(default=24, ge=1, le=72)
    include_ai_commentary: bool = True

class ForecastOutput(BaseModel):
    historical: List[int]
    predicted: List[int]
    labels: List[str]
    ai_commentary: Optional[str]
    peak_predicted_hour: int
    confidence_band: str
