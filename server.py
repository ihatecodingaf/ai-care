"""
CareCompanion AI — HTTP Server
Python stdlib server with JSON API + static file serving + Claude AI analysis.
Run: python3 server.py
"""

import http.server
import http.client
import json
import os
import ssl
import time
import mimetypes
from urllib.parse import urlparse, parse_qs
from database import (
    init_db, get_all_patients, get_patient, get_messages,
    get_checkins, get_alerts, get_patient_alerts, get_voice_script,
    get_adherence_log, get_dashboard_stats, update_alert, add_message,
    add_mobile_capture, get_daily_report,
)
from seed import seed

PORT = 3001
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STATIC_DIR = os.path.join(BASE_DIR, "static")
DB_PATH = os.path.join(BASE_DIR, "carecompanion.db")

# ─── Load env vars from .env.local ──────────────────────────────────────────
def load_env():
    for name in [".env.local", ".env", "../apps/doctor/.env.local"]:
        path = os.path.join(BASE_DIR, name)
        try:
            with open(path) as f:
                for line in f:
                    line = line.strip()
                    if line and not line.startswith("#") and "=" in line:
                        k, v = line.split("=", 1)
                        os.environ.setdefault(k.strip(), v.strip())
            print(f"✅ Loaded {name}")
            break
        except FileNotFoundError:
            continue

load_env()
ANTHROPIC_API_KEY = os.environ.get("ANTHROPIC_API_KEY", "")

# ─── In-memory check-in store (cross-request, resets on server restart) ─────
CHECKIN_STORE = []   # list of dicts, newest first

def store_checkin(ci):
    CHECKIN_STORE.insert(0, ci)

def get_all_checkins():
    return sorted(CHECKIN_STORE, key=lambda c: c["created_at"], reverse=True)

def get_patient_checkins(patient_id):
    return [c for c in get_all_checkins() if c["patient_id"] == patient_id]

# ─── Day-aware demo fallback analysis ────────────────────────────────────────
# Per-patient, per-day snapshots used when Claude API unavailable or images are SVG placeholders.
# Keyed by (patient_id, day). Closest day is selected when exact match not found.
_DEMO_DB = {
    "ritika": {
        1:  dict(e=3,s=2,c=0,p=0,bl=False,pct=5,res=0,new=0,track=True,
                 note="Day 1 baseline — normal acute post-CO2 reaction",
                 clin="Day 1: Normal immediate post-CO2 response. Grade 3 erythema and Grade 2 swelling are within expected range for Fractional CO2 at 70mJ. No blistering, no infection signs. Fusidic acid and wound care initiated. Strict sun avoidance counselled.",
                 pt="Your skin is reacting exactly as expected — the redness and swelling will calm down over the next few days!",
                 st="green",dr_note="Day 1 baseline. Normal acute CO2 reaction.",urgent=False),
        3:  dict(e=2,s=1,c=2,p=0,bl=False,pct=20,res=1,new=0,track=True,
                 note="Day 3 — acute phase, early crusting beginning",
                 clin="Day 3: Active crusting Grade 2 beginning on bilateral cheeks — expected for Fractional CO2. Erythema Grade 2, swelling reducing. No blistering, no infection signs. Regimen well-tolerated.",
                 pt="The crusty patches are completely normal and a sign your skin is healing — please don't pick them!",
                 st="green",dr_note="Day 3 acute phase. Crusting on track.",urgent=False),
        7:  dict(e=2,s=0,c=3,p=1,bl=False,pct=35,res=1,new=0,track=True,
                 note="Day 7 — active crusting phase, normal for CO2",
                 clin="Day 7: Active crusting Grade 3 on bilateral cheeks — within expected range for Fractional CO2. Erythema fading to Grade 2. Swelling fully resolved. Early peeling Grade 1 at crust edges. No blistering, no infection signs.",
                 pt="You're right on track — the crusty stage is completely normal and your skin will look much clearer once it clears!",
                 st="green",dr_note="Normal Day 7 acute phase. Continue regimen.",urgent=False),
        14: dict(e=1,s=0,c=1,p=2,bl=False,pct=75,res=3,new=0,track=True,
                 note="Day 14 recovery within expected CO2 laser timeline",
                 clin="Day 14: Excellent post-CO2 laser recovery. Erythema Grade 1 (mild), swelling resolved, crusting almost cleared. Active peeling Grade 2 = expected epidermal renewal. No blistering, no milia. Texture improvement visible — atrophic scar depth visibly reduced. SPF compliance confirmed. On track for Day 30 session assessment.",
                 pt="Your skin is healing beautifully — the peeling is completely normal and means new skin is forming!",
                 st="green",dr_note="Day 14 on schedule. Peeling normal. No adverse events.",urgent=False),
        30: dict(e=0,s=0,c=0,p=1,bl=False,pct=90,res=4,new=0,track=True,
                 note="Day 30 — near-complete recovery, texture improving",
                 clin="Day 30: Near-complete post-CO2 recovery. Erythema resolved, crusting cleared. Residual peeling Grade 1 (normal). Texture improvement 20–30% vs baseline — atrophic scar depth measurably reduced. Excellent candidate for Session 2 at Week 6.",
                 pt="Your skin looks amazing — the treatment is really working! Dr. Mehta will discuss your next session.",
                 st="green",dr_note="Day 30 — excellent outcome. Plan Session 2.",urgent=False),
    },
    "arjun": {
        1:  dict(e=2,s=1,c=0,p=0,bl=False,pct=5,res=0,new=0,track=True,
                 note="Day 1 post-Q-Switch — normal immediate response",
                 clin="Day 1: Expected immediate Q-Switch Nd:YAG response. Mild erythema Grade 2 at treatment sites. Target lesions showing early frosting — fades within hours. No blistering. SPF50+ compliance critical — sites highly photosensitive for next 7 days.",
                 pt="Your skin looks exactly as expected — the slight redness is normal and will settle quickly!",
                 st="green",dr_note="Day 1 normal Q-Switch. SPF critical.",urgent=False),
        3:  dict(e=2,s=1,c=0,p=0,bl=False,pct=10,res=0,new=0,track=True,
                 note="Day 3 — target lesions darkening (normal Q-Switch response)",
                 clin="Day 3: Expected Q-Switch darkening phase. Target pigmented lesions showing characteristic darkening (frosting → darkening over 72h is the normal Q-Switch response before peeling and lightening). Erythema Grade 2. No blistering. SPF compliance confirmed Days 1–3.",
                 pt="Everything is going as expected — the slight darkening of spots is actually the laser working correctly!",
                 st="green",dr_note="Normal Day 3 Q-Switch response. SPF confirmed.",urgent=False),
        7:  dict(e=2,s=1,c=0,p=1,bl=False,pct=30,res=1,new=1,track=False,
                 note="Day 7 — slower clearance; missed SPF doses (Days 2 & 5)",
                 clin="Day 7: Suboptimal post-Q-Switch recovery. Erythema Grade 2 — higher than expected Grade 0–1 at Day 7. Target lesions 30% lighter vs expected 40–50%. Concern: SPF skipped Days 2 & 5 — Q-Switch treated skin is highly photosensitive and missed SPF risks paradoxical darkening and permanent PIH. Urgent adherence counselling required.",
                 pt="Your skin is healing but Dr. Mehta has a note for you — she'll be in touch about your sun protection routine.",
                 st="yellow",dr_note="Day 7: Prolonged erythema + missed SPF — PIH risk elevated.",urgent=True),
        14: dict(e=1,s=0,c=0,p=0,bl=False,pct=55,res=2,new=0,track=True,
                 note="Day 14 — target lesions responding, improved SPF adherence",
                 clin="Day 14: Improving post-Q-Switch recovery. Erythema Grade 1 (mild). Target lesions 50–55% lighter — back on track following improved SPF adherence. No new PIH. Skin tone visibly more even on forehead. Prepare Session 2 assessment at Day 21.",
                 pt="Your skin is looking much better — Dr. Mehta is pleased with the progress!",
                 st="green",dr_note="Day 14 — good progress. Continue SPF counselling before Session 2.",urgent=False),
    },
    "meera": {
        1:  dict(e=2,s=2,c=1,p=0,bl=False,pct=0,res=0,new=0,track=True,
                 note="Day 1 baseline — conservative CO2 parameters confirmed safe",
                 clin="Day 1 post-procedure: Erythema Grade 2 and swelling Grade 2 — expected even with conservative 40mJ parameters. No blistering at baseline — confirms appropriate parameter selection. Patient instructed on wound care. PIH risk very high given melasma-prone Fitzpatrick IV skin.",
                 pt="The redness and swelling are completely normal for Day 1 — your skin will calm down over the next few days.",
                 st="yellow",dr_note="Day 1 baseline. Normal post-CO2. PIH counselling documented.",urgent=False),
        3:  dict(e=3,s=2,c=2,p=1,bl=True,pct=15,res=0,new=2,track=False,
                 note="ADVERSE EVENT — blistering at Day 3 in melasma-prone Fitzpatrick IV",
                 clin="Day 3 — URGENT CLINICAL REVIEW REQUIRED: Grade 3 erythema, Grade 2 swelling, Grade 2 crusting, and confirmed blistering. Blistering at Day 3 post-CO2 in melasma-prone Fitzpatrick IV skin is a significant adverse event even with conservative parameters. High PIH risk. Immediate physician review. Consider oral prednisolone 0.5mg/kg × 3 days. Do NOT proceed with Session 2.",
                 pt="Dr. Mehta will call you today — your skin needs some extra care right now and she wants to check on you.",
                 st="red",dr_note="URGENT: Blistering + severe erythema. Adverse event requiring immediate review.",urgent=True),
        7:  dict(e=1,s=0,c=2,p=1,bl=False,pct=50,res=2,new=0,track=True,
                 note="Day 7 — blistering resolved, cautious recovery on track",
                 clin="Day 7 follow-up: Significant improvement since Day 3 adverse event. Blistering resolved. Erythema Grade 1 (mild). Active crusting Grade 2. Mild peeling Grade 1 beginning. No infection signs. Prednisolone course completed with good response. Strict SPF essential — PIH risk remains very high.",
                 pt="Your skin is recovering well — we're keeping a close eye on you and things are looking much better!",
                 st="green",dr_note="Day 7 — blistering resolved. Continue PIH vigilance.",urgent=False),
    },
}

def make_demo_analysis(patient_id, day_number):
    """Return day-appropriate demo analysis for the given patient and day."""
    patient_data = _DEMO_DB.get(patient_id, _DEMO_DB["ritika"])
    days = sorted(patient_data.keys())
    closest = min(days, key=lambda d: abs(d - day_number))
    d = patient_data[closest]
    areas = ["bilateral cheeks"] if patient_id != "arjun" else ["forehead", "bilateral cheeks"]
    pih   = {"ritika": "low", "arjun": "moderate", "meera": "high"}.get(patient_id, "low")
    return {
        "healing_assessment": {"erythema": d["e"], "swelling": d["s"], "crusting": d["c"],
                                "peeling": d["p"], "blistering": d["bl"],
                                "infection_signs": False, "milia": 0},
        "recovery_stage": 2 if d["pct"] > 60 else 1,
        "affected_areas": areas,
        "pih_risk": pih,
        "texture_improvement": "moderate" if d["pct"] > 60 else ("early" if d["pct"] > 20 else "none"),
        "dryness": "mild" if d["e"] <= 1 else "moderate",
        "inflammation_level": "severe" if d["e"] >= 3 else ("moderate" if d["e"] == 2 else "mild"),
        "comparison": {"recovery_change_percent": d["pct"], "concerns_resolved": d["res"],
                       "new_concerns": d["new"], "is_on_track": d["track"], "recovery_note": d["note"]},
        "clinical_assessment": d["clin"],
        "patient_summary": d["pt"],
        "suggested_actions": [],
        "status": d["st"],
        "status_reasoning": d["dr_note"],
        "needs_doctor_attention": d["urgent"],
    }

# ─── Rich patient clinical context ───────────────────────────────────────────
PATIENT_CLINICAL_CONTEXT = {
    "ritika": """PATIENT: Ritika Sharma, 28F | Fitzpatrick Type III (medium-fair, moderate PIH risk)
CHIEF COMPLAINT: Moderate post-acne scarring — rolling + boxcar type, bilateral cheeks

ACNE HISTORY:
- Grade 2-3 inflammatory acne age 16-26 (10 years), predominantly papulopustular on cheeks/jawline
- Peak severity age 19-22: 10-15 active lesions at any time
- Treatments: Benzoyl peroxide 5% (partial), Adapalene 0.1% (partial), Azithromycin x3 courses (temporary)
- Isotretinoin 20mg/day x6 months in 2023 — achieved remission
- Post-isotretinoin 18 months acne-free; residual atrophic scarring (icepick + rolling, depth 0.4-1.2mm), mild PIH right cheek

LASER TX: Fractional CO2, 70mJ, 100 spots/cm2, 2-pass, bilateral cheeks — Session 1 of 2 (Session 2 at Week 6)
REGIMEN: Fusidic acid BID, Cetaphil 3x/day, SPF50+ every 3h, Doxycycline 100mg OD x5 days""",

    "arjun": """PATIENT: Arjun Patel, 34M | Fitzpatrick Type IV (tan-olive, HIGH PIH risk)
CHIEF COMPLAINT: Mixed facial pigmentation — melasma + post-acne PIH, forehead (70%) + bilateral cheeks (30%)

ACNE HISTORY:
- Grade 2 papulopustular acne age 18-31 (13 years), forehead + cheek distribution
- 8-12 active lesions at peak; persistent oily skin, comedonal component
- Treatments: Clindamycin 1% gel (partial), Adapalene 0.025% (partial), Azithromycin (temporary)
- Post-acne PIH on cheeks and forehead — never fully resolved, worsened with sun exposure
- Family history of melasma (mother); sun-triggered melasma superimposed on acne PIH from age 30
- Failed: Hydroquinone 4% x6 months (partial), Kojic acid x3 months (minimal)

LASER TX: Q-Switched Nd:YAG 1064nm, 1.2 J/cm2, 3mm spot, 2Hz — Session 1 of 3
WARNING: Patient admitted skipping SPF on Days 2 and 5 — HIGH PIH RISK from inadequate photoprotection
REGIMEN: Tretinoin 0.025% QHS, hydrating moisturizer BID, SPF50+ every 3h (critical), Vitamin C serum AM""",

    "meera": """PATIENT: Meera Kapoor, 42F | Fitzpatrick Type IV (medium-dark, VERY HIGH PIH risk, melasma-prone)
CHIEF COMPLAINT: Refractory melasma Grade 3 (confluent bilateral malar + chin) — 8-year history

SKIN HISTORY (no significant acne history):
- Melasma onset in pregnancy 2016 (2nd trimester), worsened on combined OCP 2018-2020
- Pattern: centrofacial bilateral symmetrical malar — classic UV-triggered, extremely treatment-resistant
- Skin is highly PIH-prone: any inflammation/laser trauma risks permanent post-inflammatory hyperpigmentation
- Failed: Hydroquinone 4% x18 months (partial), Tranexamic acid 250mg BD oral (moderate), IPL x2 (no response)

LASER TX: Conservative Fractional CO2 MODIFIED PARAMETERS: 40mJ (vs standard 70), 80 spots/cm2 (vs 100), single-pass — parameters reduced specifically for Fitzpatrick IV/melasma to minimise PIH risk — Session 1 of 2
WARNING: Any blistering = adverse event for this skin type; any added PIH = permanent in this patient
REGIMEN: Fusidic acid BID, Hydrocortisone 1% OD (reduce inflammation), Cetaphil gentle BID lukewarm water, SPF50+ every 2h"""
}

DAY_EXPECTATIONS = {
    "ritika": {
        1:  "Grade 2-3 erythema + Grade 1-2 swelling normal. Mild oozing normal. No blistering expected.",
        3:  "Grade 2 erythema + active swelling. Early crusting (Grade 1-2) beginning. No peeling yet. Normal acute phase.",
        7:  "Erythema fading to Grade 1-2. Active crusting Grade 2-3 (normal). Early peeling Grade 1. Swelling largely resolved.",
        14: "Erythema should be Grade 0-1. Active peeling Grade 2 = normal epidermal renewal. Crusting mostly cleared. Texture beginning to improve.",
        30: "Minimal erythema. Peeling complete. Texture improvement 20-30% visible. Scar depth partially reduced.",
    },
    "arjun": {
        1:  "Mild erythema Grade 1-2. Target lesions may show immediate frosting (fades within hours). No blistering expected.",
        3:  "Target lesions showing characteristic Q-Switch darkening (frosting to darkening over 72h) — NORMAL response. Erythema Grade 1-2.",
        7:  "Target lesions should show 30-50% lightening vs baseline. Erythema Grade 0-1. Any new darkening = PIH from missed SPF — urgent.",
        14: "Target lesions 50-70% lighter. Erythema resolved. Skin tone visibly more even.",
    },
    "meera": {
        1:  "Grade 1-2 erythema + Grade 1-2 swelling = normal Day 1 CO2 reaction even with conservative parameters. No blistering.",
        3:  "Grade 1-2 erythema. Grade 1 crusting beginning. Swelling subsiding. ADVERSE EVENT: any blistering at Day 3 is unexpected and clinically significant.",
        7:  "Erythema Grade 1. Crusting resolving. Mild peeling Grade 1-2. PIH risk still very high — strict SPF essential.",
    }
}

def is_real_image(img):
    """True only for real JPEG/PNG captures — rejects SVG demo photos and empty strings."""
    if not img or len(img) < 200:
        return False
    head = img[:30].lower()
    if 'svg' in head or 'xml' in head:
        return False
    return (img.startswith('data:image/jpeg') or
            img.startswith('data:image/png')  or
            img.startswith('data:image/webp') or
            not img.startswith('data:'))   # raw base64

# ─── Claude AI analysis ──────────────────────────────────────────────────────
def call_claude(images, patient_id, day_number):
    """Call Claude Vision API with full patient context to analyse post-laser recovery photos."""
    real_images = [img for img in (images or [])[:3] if is_real_image(img)]

    if not ANTHROPIC_API_KEY:
        print(f"⚠️  No ANTHROPIC_API_KEY — day-aware demo analysis for {patient_id} Day {day_number}")
        return make_demo_analysis(patient_id, day_number)

    if not real_images:
        print(f"⚠️  No real JPEG images (demo/SVG) — day-aware demo for {patient_id} Day {day_number}")
        return make_demo_analysis(patient_id, day_number)

    print(f"🔬 Sending {len(real_images)} real image(s) to Claude for {patient_id} Day {day_number}")

    clinical_ctx = PATIENT_CLINICAL_CONTEXT.get(patient_id, "Laser treatment patient.")
    day_expect   = DAY_EXPECTATIONS.get(patient_id, {}).get(
        day_number, f"Day {day_number} post-procedure — assess vs expected healing timeline.")

    content = []
    for img in real_images:
        b64 = img.split(",", 1)[-1] if "," in img else img
        mt  = ("image/png"  if img.startswith("data:image/png")  else
               "image/webp" if img.startswith("data:image/webp") else "image/jpeg")
        content.append({"type": "image", "source": {"type": "base64", "media_type": mt, "data": b64}})

    content.append({"type": "text", "text": f"""You are a clinical AI assistant for Dr. Priya Mehta, Dermatologist at Glow Skin Clinic.
Examine the {len(real_images)} skin photo(s) above carefully and provide a structured clinical assessment.

══════════ PATIENT CLINICAL CONTEXT ══════════
{clinical_ctx}

══════════ CURRENT CHECK-IN ══════════
Day post-procedure: {day_number}
Expected findings at Day {day_number}: {day_expect}

══════════ WHAT TO ASSESS ══════════
Grade each finding 0=none, 1=mild, 2=moderate, 3=severe:
- Erythema (redness/flushing)
- Swelling / edema
- Crusting / eschar
- Peeling / desquamation
- Blistering (yes/no — adverse event)
- Infection signs (yes/no — pus, cellulitis, spreading redness)
- Milia (yes/no — white keratin cysts)

Also assess healing trajectory vs Day {day_number} expectations, PIH risk signals, texture improvement, and any adherence concerns visible.

Return ONLY valid JSON — no markdown, no code fences, start with {{ end with }}:
{{
  "healing_assessment": {{"erythema": 1, "swelling": 0, "crusting": 1, "peeling": 2, "blistering": false, "infection_signs": false, "milia": 0}},
  "recovery_stage": 2,
  "affected_areas": ["bilateral cheeks"],
  "pih_risk": "low",
  "texture_improvement": "moderate",
  "dryness": "mild",
  "inflammation_level": "mild",
  "comparison": {{"recovery_change_percent": 65, "concerns_resolved": 2, "new_concerns": 0, "is_on_track": true, "recovery_note": "Day {day_number} healing within expected timeline"}},
  "clinical_assessment": "4-5 sentences for Dr. Mehta: describe visible findings from the photos objectively, compare to expected Day {day_number} trajectory for this specific patient, note deviations or concerns, and comment on acne/pigmentation history relevance.",
  "patient_summary": "One warm plain-English sentence for the patient — reassuring where appropriate, no jargon.",
  "suggested_actions": [{{"action": "specific action for the doctor", "priority": "high|medium|low", "category": "medication|wound_care|patient_education|treatment_plan|safety|adherence"}}],
  "status": "green",
  "status_reasoning": "brief reason",
  "needs_doctor_attention": false
}}

Status: green=on track | yellow=monitor, non-urgent | red=urgent clinical attention
needs_doctor_attention=true ONLY for: blistering, infection, adverse events, paradoxical darkening (PIH), missed SPF on Q-Switch skin, Grade 3 erythema past expected window, any same-day physician review needed."""})

    payload = json.dumps({
        "model": "claude-opus-4-5",
        "max_tokens": 2000,
        "messages": [{"role": "user", "content": content}],
    })

    try:
        ctx_ssl = ssl.create_default_context()
        conn    = http.client.HTTPSConnection("api.anthropic.com", context=ctx_ssl, timeout=45)
        conn.request("POST", "/v1/messages", body=payload, headers={
            "Content-Type":   "application/json",
            "x-api-key":      ANTHROPIC_API_KEY,
            "anthropic-version": "2023-06-01",
            "Content-Length": str(len(payload.encode())),
        })
        resp = conn.getresponse()
        raw  = resp.read().decode()
        conn.close()

        data = json.loads(raw)
        if "error" in data:
            print(f"❌ Claude error: {data['error']}")
            return DEMO_ANALYSIS.get(patient_id, DEMO_ANALYSIS["ritika"])

        text  = data["content"][0]["text"].strip()
        start = text.find("{")
        end   = text.rfind("}") + 1
        if start >= 0 and end > start:
            result = json.loads(text[start:end])
            print(f"✅ Claude analysis: status={result.get('status')}, needs_doc={result.get('needs_doctor_attention')}")
            return result
        print("⚠️  Could not parse JSON from Claude response")

    except Exception as e:
        print(f"❌ Claude exception: {e}")

    return DEMO_ANALYSIS.get(patient_id, DEMO_ANALYSIS["ritika"])


# ─── HTTP Handler ─────────────────────────────────────────────────────────────
class APIHandler(http.server.BaseHTTPRequestHandler):

    def log_message(self, format, *args):
        pass  # suppress default logging

    def _json(self, data, status=200):
        body = json.dumps(data, default=str).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(body)

    def _static(self, path):
        if path in ("/", ""):
            path = "/index.html"
        file_path = os.path.normpath(os.path.join(STATIC_DIR, path.lstrip("/")))
        if not file_path.startswith(STATIC_DIR):
            self.send_error(403); return
        if os.path.isfile(file_path):
            mime, _ = mimetypes.guess_type(file_path)
            if file_path.endswith(".js"):
                mime = "application/javascript"
            self.send_response(200)
            self.send_header("Content-Type", mime or "application/octet-stream")
            self.send_header("Cache-Control", "no-cache")
            self.end_headers()
            with open(file_path, "rb") as f:
                self.wfile.write(f.read())
        else:
            # SPA fallback
            idx = os.path.join(STATIC_DIR, "index.html")
            if os.path.isfile(idx):
                self.send_response(200)
                self.send_header("Content-Type", "text/html")
                self.end_headers()
                with open(idx, "rb") as f:
                    self.wfile.write(f.read())
            else:
                self.send_error(404)

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path

        # ── All live check-ins (for doctor overview / auto-refresh) ──
        if path == "/api/check-ins":
            self._json(get_all_checkins())
            return

        # ── Patient-specific live check-ins ──
        if path.startswith("/api/check-ins/"):
            patient_id = path.split("/api/check-ins/", 1)[1]
            self._json(get_patient_checkins(patient_id))
            return

        # ── Existing API routes ──
        if path == "/api/patients":
            self._json(get_all_patients()); return
        if path.startswith("/api/patients/") and path.count("/") == 3:
            self._json(get_patient(path.split("/")[3]) or {"error": "not found"}); return
        if path.startswith("/api/patients/") and path.endswith("/messages"):
            self._json(get_messages(path.split("/")[3])); return
        if path.startswith("/api/patients/") and path.endswith("/checkins"):
            self._json(get_checkins(path.split("/")[3])); return
        if path.startswith("/api/patients/") and path.endswith("/alerts"):
            self._json(get_patient_alerts(path.split("/")[3])); return
        if path.startswith("/api/patients/") and path.endswith("/adherence"):
            self._json(get_adherence_log(path.split("/")[3])); return
        if path.startswith("/api/patients/") and "/voice-script/" in path:
            parts = path.split("/")
            self._json(get_voice_script(parts[3], int(parts[5])) or {"error": "not found"}); return
        if path == "/api/alerts":
            params = parse_qs(parsed.query)
            self._json(get_alerts(params.get("severity", ["all"])[0])); return
        if path == "/api/dashboard/stats":
            self._json(get_dashboard_stats()); return
        if path == "/api/mobile/daily-report":
            self._json(get_daily_report()); return

        self._static(path)

    def do_POST(self):
        parsed = urlparse(self.path)
        path = parsed.path
        length = int(self.headers.get("Content-Length", 0))
        body = json.loads(self.rfile.read(length)) if length > 0 else {}

        # ── Main endpoint: analyze skin photo with Claude AI ──
        if path == "/api/analyze-skin":
            images     = body.get("images", [])
            patient_id = body.get("patientId", "")
            day_number = body.get("dayNumber", 1)

            if not patient_id:
                self._json({"error": "patientId required"}, 400); return

            print(f"🔬 Analyzing Day {day_number} for {patient_id} ({len(images)} image(s))")
            analysis = call_claude(images, patient_id, day_number)

            checkin_id = f"live-{int(time.time()*1000)}"
            ci = {
                "id":         checkin_id,
                "patient_id": patient_id,
                "day_number": day_number,
                "status":     analysis.get("status", "green"),
                "created_at": __import__("datetime").datetime.now().isoformat(),
                "image":      images[0] if images else None,
                "all_images": images[:3] if images else [],
                "ai_analysis": analysis,
            }
            store_checkin(ci)
            print(f"✅ Stored {checkin_id} ({len(CHECKIN_STORE)} total)")

            self._json({"analysis": analysis, "checkInId": checkin_id})
            return

        # ── Clear all live check-ins (demo reset) ──
        if path == "/api/clear-checkins":
            CHECKIN_STORE.clear()
            print("🗑️  Check-in store cleared")
            self._json({"cleared": True, "remaining": 0})
            return

        # ── Existing endpoints ──
        if path.startswith("/api/alerts/") and path.endswith("/resolve"):
            alert_id = path.split("/")[3]
            update_alert(alert_id, body.get("action", "Approved"))
            self._json({"success": True}); return

        if path.startswith("/api/patients/") and path.endswith("/messages"):
            add_message(path.split("/")[3], body.get("sender","patient"),
                        body.get("content",""), body.get("message_type","text"),
                        body.get("photo_label"))
            self._json({"success": True}); return

        if path == "/api/mobile/capture":
            pid = body.get("patient_id")
            if not pid:
                self._json({"error": "patient_id required"}, 400); return
            result = add_mobile_capture(pid, body.get("day", 1), body.get("analysis", {}))
            self._json({"success": True, **result}); return

        self._json({"error": "Not found"}, 404)

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()


# ─── Main ─────────────────────────────────────────────────────────────────────
def main():
    if not os.path.exists(DB_PATH):
        print("🌱 Seeding database...")
        seed()
    else:
        print("🗄️  Database ready.")

    ai_status = "✅ Connected" if ANTHROPIC_API_KEY else "⚠️  Not set (demo mode)"
    print(f"""
╔══════════════════════════════════════════════════════════╗
║   🏥  CareCompanion AI — Demo Server                     ║
║   http://localhost:{PORT}                                  ║
║   Claude AI: {ai_status:<42}║
║   Patient:   http://localhost:{PORT}/#/patient             ║
║   Doctor:    http://localhost:{PORT}/#/doctor              ║
╚══════════════════════════════════════════════════════════╝
""")
    server = http.server.HTTPServer(("0.0.0.0", PORT), APIHandler)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n🛑 Server stopped.")
        server.server_close()


if __name__ == "__main__":
    main()
