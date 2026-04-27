"""
CareCompanion AI — Seed Script
Populates SQLite with 3 dummy patients, full chat histories,
check-in data, alerts, voice scripts, and adherence logs.
All data is medically accurate for post-laser skin treatment.
"""

import json
from datetime import datetime, timedelta
from database import init_db, get_db

# ─── Base dates (IST) ───────────────────────────────────────────────────
# Treatment start dates so current_day aligns properly
NOW = datetime.now()
RITIKA_START = NOW - timedelta(days=14)   # Day 14 today
ARJUN_START = NOW - timedelta(days=7)     # Day 7 today
MEERA_START = NOW - timedelta(days=3)     # Day 3 today

def ts(base, day, hour=10, minute=0):
    """Generate IST timestamp for a given day offset."""
    dt = base + timedelta(days=day, hours=hour-10, minutes=minute)
    return dt.strftime("%Y-%m-%dT%H:%M:%S+05:30")


def seed():
    init_db()
    with get_db() as conn:
        # Clear existing data
        for table in ['adherence_log', 'voice_scripts', 'alerts', 'messages', 'checkins', 'patients', 'doctors']:
            conn.execute(f"DELETE FROM {table}")

        # ─── Doctor ─────────────────────────────────────────────────
        conn.execute("""
            INSERT INTO doctors VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            'dr-mehta', 'Dr. Priya Mehta', 'Dermatologist',
            'Glow Skin Clinic', 'Mumbai',
            None, '+91 98765 43210', 'dr.mehta@glowskin.in'
        ))

        # ─── Patient 1: Ritika Sharma (Green — On Track) ───────────
        conn.execute("""
            INSERT INTO patients VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            'ritika', 'Ritika Sharma', 28, 'Female',
            '+91 99887 76655', 'ritika.sharma@email.com', None,
            'dr-mehta',
            'Fractional CO2 Laser — Acne Scars',
            'Fractional CO2 laser resurfacing for moderate acne scarring on both cheeks. 2 sessions planned, 6 weeks apart.',
            RITIKA_START.strftime("%Y-%m-%d"), 14,
            'green', 94.0, 30,
            json.dumps([
                {"name": "Fusidic acid cream", "frequency": "Twice daily", "notes": "Apply thin layer on treated area"},
                {"name": "Cetaphil Moisturizer", "frequency": "3x daily", "notes": "Keep skin hydrated"},
                {"name": "SPF 50+ Sunscreen", "frequency": "Every 3 hours", "notes": "Reapply when outdoors"},
                {"name": "Oral antibiotic (Doxycycline 100mg)", "frequency": "Once daily", "notes": "With food, for 5 days"}
            ])
        ))

        # Ritika's check-ins
        checkins_ritika = [
            {
                'id': 'ritika-d1', 'day': 1,
                'status': 'green',
                'symptoms': 'Mild redness, slight tingling sensation. No blistering.',
                'photo_label': 'Day 1 — Mild redness, expected post-treatment',
                'photo_desc': 'Uniform mild erythema across both cheeks. Grid pattern from fractional laser visible. No vesicles.',
                'ai_analysis': 'Day 1 post-fractional CO2. Presentation is within normal parameters. Mild erythema and tingling are expected. No signs of thermal injury or adverse reaction.',
                'ai_actions': 'No action required. Continue prescribed regimen. Next check-in: Day 3.',
                'notes': 'Patient reported applying fusidic acid as directed. Sunscreen applied.'
            },
            {
                'id': 'ritika-d3', 'day': 3,
                'status': 'green',
                'symptoms': 'Redness reducing. Mild tightness. No pain.',
                'photo_label': 'Day 3 — Redness subsiding, early peeling',
                'photo_desc': 'Erythema reducing from Day 1. Early desquamation beginning at treatment margins. Healing trajectory normal.',
                'ai_analysis': 'Day 3 post-fractional CO2. Redness is reducing as expected. Early peeling beginning — normal healing progression. Patient adherent to all prescribed products.',
                'ai_actions': 'No action required. Advise patient not to pick at peeling skin. Next check-in: Day 7.',
                'notes': 'Good adherence. Patient following all instructions.'
            },
            {
                'id': 'ritika-d7', 'day': 7,
                'status': 'green',
                'symptoms': 'Active peeling. Skin feels tight but no pain. New pink skin visible.',
                'photo_label': 'Day 7 — Active peeling, new skin emerging',
                'photo_desc': 'Active desquamation phase. Old epidermis shedding. New pink epithelium visible underneath. Acne scar texture visibly smoother.',
                'ai_analysis': 'Day 7 post-fractional CO2. Active peeling phase is on schedule. New epithelium looks healthy. Acne scar depth appears reduced compared to baseline. Excellent healing trajectory.',
                'ai_actions': 'No action required. Reinforce: do not pick at peeling skin. Ensure sunscreen compliance every 3 hours. Next check-in: Day 14.',
                'notes': 'Patient using sunscreen regularly. Not picking at skin. 96% adherence this week.'
            },
            {
                'id': 'ritika-d14', 'day': 14,
                'status': 'green',
                'symptoms': 'Peeling complete. Skin smooth and even. Very happy with results.',
                'photo_label': 'Day 14 — Peeling complete, significant improvement',
                'photo_desc': 'Peeling complete. New epithelium fully formed. Visible reduction in acne scar depth and texture irregularity. Skin tone evening out. Excellent result for first session.',
                'ai_analysis': 'Day 14 post-fractional CO2. Peeling phase complete. Skin has healed well with significant visible improvement in acne scar texture. Patient adherence at 94% — excellent. Ready for normal skincare transition (gentle products only). Second session can be planned for 6 weeks post-treatment.',
                'ai_actions': 'Recommend transitioning to gentle daily skincare. Continue SPF 50+ indefinitely. Schedule follow-up for second session planning. Next check-in: Day 30.',
                'notes': 'Outstanding recovery. Patient very satisfied. Candidate for second session.'
            }
        ]

        for ci in checkins_ritika:
            conn.execute("""
                INSERT INTO checkins VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?)
            """, (
                ci['id'], 'ritika', ci['day'],
                ts(RITIKA_START, ci['day']),
                ci['status'], ci['symptoms'],
                ci['photo_label'], ci['photo_desc'],
                ci['ai_analysis'], ci['ai_actions'],
                None, None, ci['notes']
            ))

        # Ritika's messages — Day 1
        ritika_msgs = [
            ('nurse', "Hi Ritika! I'm Nurse Aisha, your recovery companion from CareCompanion AI. Dr. Mehta has enrolled you for post-treatment monitoring after your fractional CO2 laser session today. I'll be checking in with you at regular intervals to make sure everything heals perfectly. 💙", 'text', ts(RITIKA_START, 0, 14, 0)),
            ('nurse', "Let's start with your Day 1 check-in. How is your skin feeling right now? Any burning or tingling?", 'text', ts(RITIKA_START, 1, 10, 0)),
            ('patient', "Hi! Yes there's some mild redness and a bit of tingling but nothing too bad", 'text', ts(RITIKA_START, 1, 10, 5)),
            ('nurse', "That's completely normal for Day 1! Mild redness and tingling are expected and will start subsiding over the next couple of days.", 'text', ts(RITIKA_START, 1, 10, 6)),
            ('nurse', "Have you applied the fusidic acid cream that Dr. Mehta prescribed?", 'text', ts(RITIKA_START, 1, 10, 6)),
            ('patient', "Yes I applied it this morning", 'text', ts(RITIKA_START, 1, 10, 8)),
            ('nurse', "Great job! And are you keeping your face away from direct sunlight?", 'text', ts(RITIKA_START, 1, 10, 9)),
            ('patient', "Yes I've been staying indoors mostly and applied sunscreen", 'text', ts(RITIKA_START, 1, 10, 12)),
            ('nurse', "Perfect! You're doing everything right. Could you send me a photo of the treated area? I'll compare it with your baseline.", 'text', ts(RITIKA_START, 1, 10, 13)),
            ('patient', "[Photo: Day 1 skin condition]", 'photo', ts(RITIKA_START, 1, 10, 18)),
            ('nurse', "Thank you! Everything looks exactly as expected for Day 1. Mild, uniform redness — this is your skin healing. Keep up with the prescribed routine. Your next check-in will be on Day 3. Take care! 💙", 'text', ts(RITIKA_START, 1, 10, 20)),

            # Day 3
            ('nurse', "Hi Ritika! Day 3 check-in time. How's your skin today? Has the redness reduced?", 'text', ts(RITIKA_START, 3, 10, 0)),
            ('patient', "Hi Nurse Aisha! Yes the redness has gone down a lot. Skin feels a bit tight though", 'text', ts(RITIKA_START, 3, 10, 7)),
            ('nurse', "Wonderful! Tightness is normal — it means new skin is forming underneath. Are you applying the prescribed cream regularly?", 'text', ts(RITIKA_START, 3, 10, 8)),
            ('patient', "Yes twice a day as Dr Mehta said. Also using the moisturizer", 'text', ts(RITIKA_START, 3, 10, 11)),
            ('nurse', "Excellent adherence! Have you used any new products on your face? Only use what Dr. Mehta prescribed for now.", 'text', ts(RITIKA_START, 3, 10, 12)),
            ('patient', "No just the prescribed ones. Here's today's photo", 'text', ts(RITIKA_START, 3, 10, 14)),
            ('patient', "[Photo: Day 3 skin condition]", 'photo', ts(RITIKA_START, 3, 10, 15)),
            ('nurse', "Looking great! Redness has reduced significantly from Day 1. I can see early peeling starting — that's completely normal. Please don't pick at any peeling skin, let it shed naturally. Next check-in: Day 7! 💙", 'text', ts(RITIKA_START, 3, 10, 17)),

            # Day 7
            ('nurse', "Hi Ritika! Day 7 — one week post-treatment! How's the peeling going?", 'text', ts(RITIKA_START, 7, 10, 0)),
            ('patient', "There's a lot of peeling happening! I can see new pink skin underneath. It looks so much better already!", 'text', ts(RITIKA_START, 7, 10, 4)),
            ('nurse', "That's amazing progress! The peeling means old damaged skin is shedding and fresh, healthy skin is coming through. Are you using sunscreen every 3 hours?", 'text', ts(RITIKA_START, 7, 10, 5)),
            ('patient', "Yes! I set reminders for it. Here's today's photo", 'text', ts(RITIKA_START, 7, 10, 8)),
            ('patient', "[Photo: Day 7 skin condition]", 'photo', ts(RITIKA_START, 7, 10, 9)),
            ('nurse', "Incredible improvement, Ritika! Your acne scars are visibly smoother compared to Day 1. Your dedication to the routine is really paying off — 96% adherence this week! Remember: no picking at the peeling skin. See you at Day 14! 💙", 'text', ts(RITIKA_START, 7, 10, 11)),

            # Day 14
            ('nurse', "Hi Ritika! 🎉 Day 14 — two weeks post-treatment! This is a big milestone. How are you feeling?", 'text', ts(RITIKA_START, 14, 10, 0)),
            ('patient', "I'm so happy! The peeling is completely done and my skin looks so much smoother. The acne scars are way less visible!", 'text', ts(RITIKA_START, 14, 10, 3)),
            ('nurse', "That's wonderful to hear! Your recovery has been textbook perfect. Any new redness or irritation?", 'text', ts(RITIKA_START, 14, 10, 4)),
            ('patient', "No nothing at all! Skin feels great. Can I start using my regular skincare products now?", 'text', ts(RITIKA_START, 14, 10, 7)),
            ('nurse', "You can start transitioning to gentle skincare products now — but still no harsh exfoliants, retinol, or AHAs for at least another 2 weeks. Keep using SPF 50+ sunscreen — this is important long-term. Please send a photo for our final comparison!", 'text', ts(RITIKA_START, 14, 10, 8)),
            ('patient', "[Photo: Day 14 skin condition]", 'photo', ts(RITIKA_START, 14, 10, 12)),
            ('nurse', "Look at that progress! Day 1 vs Day 14 — remarkable improvement. Your adherence has been 94% throughout, which is excellent. Dr. Mehta will review your progress and discuss scheduling your second session. Your next check-in is Day 30. Keep up the great work! 💙", 'text', ts(RITIKA_START, 14, 10, 14)),
        ]

        for i, (sender, content, mtype, tstamp) in enumerate(ritika_msgs):
            photo_label = None
            if mtype == 'photo':
                day_guess = 1
                if 'Day 3' in content: day_guess = 3
                elif 'Day 7' in content: day_guess = 7
                elif 'Day 14' in content: day_guess = 14
                photo_label = f"day-{day_guess}"
            conn.execute("""
                INSERT INTO messages (patient_id, sender, content, message_type, timestamp, is_read, photo_label)
                VALUES (?, ?, ?, ?, ?, 1, ?)
            """, ('ritika', sender, content, mtype, tstamp, photo_label))


        # ─── Patient 2: Arjun Patel (Yellow Flag) ──────────────────
        conn.execute("""
            INSERT INTO patients VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            'arjun', 'Arjun Patel', 34, 'Male',
            '+91 98765 11223', 'arjun.patel@email.com', None,
            'dr-mehta',
            'Q-Switch Laser — Pigmentation',
            'Q-switched Nd:YAG laser for facial pigmentation (melasma-adjacent hyperpigmentation on forehead and cheeks). 3 sessions planned.',
            ARJUN_START.strftime("%Y-%m-%d"), 7,
            'yellow', 71.0, 14,
            json.dumps([
                {"name": "Tretinoin 0.025% cream", "frequency": "Once daily (night)", "notes": "Pea-sized amount on treated area"},
                {"name": "Hydrating moisturizer", "frequency": "Twice daily", "notes": "Fragrance-free only"},
                {"name": "SPF 50+ Sunscreen", "frequency": "Every 3 hours", "notes": "Critical — treated skin is photosensitive"},
                {"name": "Vitamin C serum", "frequency": "Morning", "notes": "After moisturizer, before sunscreen"}
            ])
        ))

        checkins_arjun = [
            {
                'id': 'arjun-d1', 'day': 1,
                'status': 'green',
                'symptoms': 'Mild redness and warmth. Slight darkening of pigmented spots — expected.',
                'photo_label': 'Day 1 — Mild redness, spots appear darker (expected)',
                'photo_desc': 'Post-Q-switch presentation normal. Target lesions appear darker due to micro-crusting. Surrounding skin shows mild erythema.',
                'ai_analysis': 'Day 1 post-Q-switch Nd:YAG. Darkening of treated pigmentation spots is expected (micro-crusting). Mild erythema within normal range. No adverse signs.',
                'ai_actions': 'No action required. Continue prescribed regimen. Next check-in: Day 3.',
                'notes': 'Normal post-treatment presentation.'
            },
            {
                'id': 'arjun-d3', 'day': 3,
                'status': 'green',
                'symptoms': 'Dark spots starting to flake. Mild itching. No pain.',
                'photo_label': 'Day 3 — Micro-crusts flaking, healing normally',
                'photo_desc': 'Micro-crusts from Q-switch beginning to shed. Underlying skin appears lighter. Normal healing trajectory.',
                'ai_analysis': 'Day 3 post-Q-switch. Micro-crust shedding on schedule. Underlying skin shows early lightening response. Patient compliant with regimen.',
                'ai_actions': 'No action required. Advise patient not to scratch itching areas. Next check-in: Day 7.',
                'notes': 'Healing normally. Patient compliant.'
            },
            {
                'id': 'arjun-d5', 'day': 5,
                'status': 'yellow',
                'symptoms': 'Applied non-prescribed fairness cream. Some new unevenness.',
                'photo_label': 'Day 5 — Non-prescribed product used, uneven healing',
                'photo_desc': 'Uneven skin tone noted. Patient reports using Fair & Lovely on treated area. Chemical irritation risk on barrier-compromised skin.',
                'ai_analysis': 'ALERT: Patient applied non-prescribed fairness cream (likely contains hydroquinone/mercury compounds) on Q-switch lasered skin at Day 5. Post-laser skin is photosensitive and barrier-compromised. Risk: post-inflammatory hyperpigmentation (PIH), chemical irritation, delayed healing.',
                'ai_actions': json.dumps([
                    "Send message reinforcing prescribed-only topical use",
                    "Monitor for PIH development at Day 14 check-in",
                    "Consider adding SPF50+ recommendation if not already prescribed",
                    "Advise immediate discontinuation of non-prescribed product"
                ]),
                'notes': 'Patient mentioned using Fair & Lovely casually in chat. Flagged immediately.'
            },
            {
                'id': 'arjun-d7', 'day': 7,
                'status': 'yellow',
                'symptoms': 'Slight uneven tone visible. Recovering after stopping non-prescribed cream.',
                'photo_label': 'Day 7 — Uneven tone, recovering from non-prescribed product',
                'photo_desc': 'Some uneven pigmentation visible, likely early PIH from chemical irritation. Patient has stopped non-prescribed product per doctor instructions.',
                'ai_analysis': 'Day 7 post-Q-switch. Some uneven pigmentation developing, consistent with early PIH from chemical irritation caused by non-prescribed fairness cream. Patient has discontinued the product. Monitoring required at Day 14 to assess PIH progression.',
                'ai_actions': 'Continue monitoring. If PIH worsens, consider: hydroquinone-free brightening serum, enhanced SPF protocol. Review at Day 14.',
                'notes': 'Patient compliant since Day 5 intervention. Stopped Fair & Lovely.'
            }
        ]

        for ci in checkins_arjun:
            conn.execute("""
                INSERT INTO checkins VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                ci['id'], 'arjun', ci['day'],
                ts(ARJUN_START, ci['day']),
                ci['status'], ci['symptoms'],
                1 if ci['status'] == 'green' else 0,
                ci['photo_label'], ci['photo_desc'],
                ci['ai_analysis'], ci['ai_actions'],
                None, None, ci['notes']
            ))

        # Arjun's messages
        arjun_msgs = [
            ('nurse', "Hi Arjun! I'm Nurse Aisha from CareCompanion AI. Dr. Mehta has set up post-treatment monitoring for your Q-switch laser session. I'll check in regularly to track your progress. Let's get started! 💙", 'text', ts(ARJUN_START, 0, 14, 0)),

            # Day 1
            ('nurse', "Good morning Arjun! Day 1 check-in. How's your skin feeling after the laser session?", 'text', ts(ARJUN_START, 1, 10, 0)),
            ('patient', "Some redness and the spots look darker actually. Is that normal?", 'text', ts(ARJUN_START, 1, 10, 8)),
            ('nurse', "Yes, completely normal! After Q-switch laser, the treated pigment spots darken temporarily — this is called micro-crusting and means the laser targeted the melanin correctly. They'll start to flake off in a few days.", 'text', ts(ARJUN_START, 1, 10, 9)),
            ('nurse', "Have you started using the prescribed tretinoin cream at night?", 'text', ts(ARJUN_START, 1, 10, 10)),
            ('patient', "Yes applied it last night. And the moisturizer this morning", 'text', ts(ARJUN_START, 1, 10, 14)),
            ('nurse', "Perfect. Please send a photo of the treated area.", 'text', ts(ARJUN_START, 1, 10, 15)),
            ('patient', "[Photo: Day 1 skin condition]", 'photo', ts(ARJUN_START, 1, 10, 20)),
            ('nurse', "Looks exactly as expected! The darker spots will shed over the next few days. Remember: sunscreen every 3 hours is critical — your skin is extra sensitive to sun right now. Next check-in: Day 3! 💙", 'text', ts(ARJUN_START, 1, 10, 22)),

            # Day 3
            ('nurse', "Hi Arjun! Day 3 — how are the spots looking?", 'text', ts(ARJUN_START, 3, 10, 0)),
            ('patient', "The dark spots are starting to flake off which is cool. But there's some itching", 'text', ts(ARJUN_START, 3, 10, 6)),
            ('nurse', "That's perfect progress! The flaking means the treated pigment is shedding. For the itching — please don't scratch. You can gently pat the area or apply moisturizer for relief. Photo please?", 'text', ts(ARJUN_START, 3, 10, 7)),
            ('patient', "[Photo: Day 3 skin condition]", 'photo', ts(ARJUN_START, 3, 10, 12)),
            ('nurse', "Great healing! The micro-crusts are shedding nicely and I can see lighter skin underneath. Keep it up! Day 7 next. 💙", 'text', ts(ARJUN_START, 3, 10, 14)),

            # Day 5 — the incident
            ('patient', "Hey Nurse Aisha, I used some Fair & Lovely cream today. Should be fine right? Just want to speed up the lightening", 'text', ts(ARJUN_START, 5, 18, 30)),
            ('nurse', "⚠️ Arjun, please only use the cream prescribed by your doctor right now. Using any other product — especially fairness creams — on treated skin can be risky. These products often contain chemicals that can cause post-inflammatory hyperpigmentation on barrier-compromised skin. Please stop using it immediately. I'm letting your doctor know.", 'text', ts(ARJUN_START, 5, 18, 32)),
            ('patient', "Oh okay sorry I didn't know. I'll stop using it", 'text', ts(ARJUN_START, 5, 18, 35)),
            ('nurse', "No worries — that's exactly why I'm here! Dr. Mehta will review and may send you additional instructions. For now, stick strictly to your prescribed products only. 💙", 'text', ts(ARJUN_START, 5, 18, 37)),
            # Doctor's message relayed
            ('nurse', "📋 Message from Dr. Mehta: \"Arjun, please only use what I prescribed. The fairness cream has chemicals that can cause PIH (dark patches) on lasered skin. Stop it completely and continue with only the prescribed routine. We'll monitor closely at your Day 7 and Day 14 check-ins.\"", 'text', ts(ARJUN_START, 5, 20, 0)),
            ('patient', "Understood doctor. Won't use anything else. Sorry about that", 'text', ts(ARJUN_START, 5, 20, 10)),

            # Day 7
            ('nurse', "Hi Arjun! Day 7 check-in. How's everything looking after stopping the other cream?", 'text', ts(ARJUN_START, 7, 10, 0)),
            ('patient', "There's some uneven patches but overall better. I've been strictly using only prescribed products since Day 5", 'text', ts(ARJUN_START, 7, 10, 8)),
            ('nurse', "Good to hear you've been compliant. The slight unevenness is likely a mild reaction from the non-prescribed cream, and we're monitoring it. Please send today's photo.", 'text', ts(ARJUN_START, 7, 10, 9)),
            ('patient', "[Photo: Day 7 skin condition]", 'photo', ts(ARJUN_START, 7, 10, 15)),
            ('nurse', "I can see some uneven tone, but the overall healing is on track. Dr. Mehta is monitoring the situation. The most important thing now is strict adherence to prescribed products only. We'll do a thorough assessment at Day 14. Keep going! 💙", 'text', ts(ARJUN_START, 7, 10, 17)),
        ]

        for sender, content, mtype, tstamp in arjun_msgs:
            photo_label = None
            if mtype == 'photo':
                for d in [1, 3, 5, 7]:
                    if f'Day {d}' in content:
                        photo_label = f"day-{d}"
                        break
            conn.execute("""
                INSERT INTO messages (patient_id, sender, content, message_type, timestamp, is_read, photo_label)
                VALUES (?, ?, ?, ?, ?, 1, ?)
            """, ('arjun', sender, content, mtype, tstamp, photo_label))


        # ─── Patient 3: Meera Kapoor (Red Alert) ───────────────────
        conn.execute("""
            INSERT INTO patients VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            'meera', 'Meera Kapoor', 42, 'Female',
            '+91 97654 33221', 'meera.kapoor@email.com', None,
            'dr-mehta',
            'Fractional CO2 Laser — Melasma',
            'Fractional CO2 laser for refractory melasma on bilateral cheeks. Conservative parameters used given melasma-prone skin.',
            MEERA_START.strftime("%Y-%m-%d"), 3,
            'red', 85.0, 7,
            json.dumps([
                {"name": "Fusidic acid cream", "frequency": "Twice daily", "notes": "Thin layer on treated area"},
                {"name": "Hydrocortisone 1% cream", "frequency": "Once daily", "notes": "For inflammation if needed"},
                {"name": "Cetaphil Gentle Cleanser", "frequency": "Twice daily", "notes": "Lukewarm water only"},
                {"name": "SPF 50+ Sunscreen", "frequency": "Every 2 hours", "notes": "Extra vigilance — melasma worsens with sun"}
            ])
        ))

        checkins_meera = [
            {
                'id': 'meera-d1', 'day': 1,
                'status': 'green',
                'symptoms': 'Mild redness and tingling. Some warmth in treated area. Normal.',
                'photo_label': 'Day 1 — Mild redness, normal post-treatment',
                'photo_desc': 'Mild erythema on bilateral cheeks. Melasma patches show expected post-laser darkening. No vesicles or concerning signs.',
                'ai_analysis': 'Day 1 post-fractional CO2 for melasma. Mild erythema and darkening of melasma patches — expected. Conservative parameters appear well-tolerated. No adverse signs.',
                'ai_actions': 'No action required. Continue prescribed regimen. Note: melasma-prone skin requires extra vigilance for rebound hyperpigmentation. Next check-in: Day 3.',
                'notes': 'Normal post-treatment. Patient compliant with all medications.'
            },
            {
                'id': 'meera-d3', 'day': 3,
                'status': 'red',
                'symptoms': 'Blistering on left cheek. Severe burning sensation. "Bahut jalan ho rahi hai, ek jagah pe phool gaya hai"',
                'photo_label': 'Day 3 — ⚠️ BLISTERING on left cheek — URGENT',
                'photo_desc': 'Vesicle formation on left cheek (approx 1.5cm diameter). Surrounding erythema intense. Right cheek healing normally. Asymmetric presentation suggests localized thermal injury or contact reaction.',
                'ai_analysis': 'Day 3 post-fractional CO2 for melasma. Patient presents vesicle formation on left cheek with acute burning. Likely thermal injury — could indicate over-aggressive treatment parameters on melasma-prone skin, or contact dermatitis from topical application. Melasma skin is more reactive; blistering at Day 3 is not expected in normal healing. Asymmetric presentation (left cheek only) may suggest localized over-treatment or focal contact reaction.',
                'ai_actions': json.dumps([
                    "Immediate patient callback — reassure and assess verbally",
                    "In-person review within 24 hours",
                    "Hold ALL current topical applications until examined",
                    "Consider: topical steroid (mometasone 0.1%) for inflammation + antibiotic prophylaxis if vesicles are open",
                    "Document for potential parameter adjustment in future sessions"
                ]),
                'notes': 'RED ALERT triggered. Patient distressed. Immediate escalation to Dr. Mehta.'
            }
        ]

        for ci in checkins_meera:
            conn.execute("""
                INSERT INTO checkins VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                ci['id'], 'meera', ci['day'],
                ts(MEERA_START, ci['day']),
                ci['status'], ci['symptoms'],
                1,
                ci['photo_label'], ci['photo_desc'],
                ci['ai_analysis'], ci['ai_actions'],
                None,
                'Called patient, scheduled emergency follow-up' if ci['status'] == 'red' else None,
                ci['notes']
            ))

        # Meera's messages
        meera_msgs = [
            ('nurse', "Hi Meera! I'm Nurse Aisha from CareCompanion AI. Dr. Mehta has enrolled you for post-treatment monitoring after your fractional CO2 laser session for melasma. I'll be checking in regularly to track your recovery. 💙", 'text', ts(MEERA_START, 0, 14, 0)),

            # Day 1
            ('nurse', "Good morning Meera! Day 1 check-in. How is your skin feeling after yesterday's treatment?", 'text', ts(MEERA_START, 1, 10, 0)),
            ('patient', "There's redness and some tingling. The area where I have melasma looks darker", 'text', ts(MEERA_START, 1, 10, 10)),
            ('nurse', "That's completely normal! The melasma patches often look darker immediately after laser treatment — this is expected and temporary. The tingling should ease over the next 24 hours.", 'text', ts(MEERA_START, 1, 10, 11)),
            ('nurse', "Have you applied the fusidic acid cream as prescribed?", 'text', ts(MEERA_START, 1, 10, 12)),
            ('patient', "Yes applied it this morning. Also using the gentle cleanser", 'text', ts(MEERA_START, 1, 10, 16)),
            ('nurse', "Perfect! Remember, sunscreen every 2 hours is especially important for melasma — sun exposure can trigger rebound darkening. Can you send a photo?", 'text', ts(MEERA_START, 1, 10, 17)),
            ('patient', "[Photo: Day 1 skin condition]", 'photo', ts(MEERA_START, 1, 10, 22)),
            ('nurse', "Everything looks as expected for Day 1. Your skin is responding normally to the treatment. Next check-in: Day 3. Take care! 💙", 'text', ts(MEERA_START, 1, 10, 24)),

            # Day 3 — RED ALERT
            ('nurse', "Hi Meera! Day 3 check-in. How are you feeling today?", 'text', ts(MEERA_START, 3, 10, 0)),
            ('patient', "Nurse Aisha, I'm very worried. There's a blister on my left cheek and it's burning a lot. Bahut jalan ho rahi hai, ek jagah pe phool gaya hai", 'text', ts(MEERA_START, 3, 10, 5)),
            ('nurse', "I understand your concern, Meera. Can you please send me a photo of the area right away?", 'text', ts(MEERA_START, 3, 10, 6)),
            ('patient', "[Photo: Day 3 — Blistering on left cheek]", 'photo', ts(MEERA_START, 3, 10, 8)),
            ('nurse', "🔴 Meera, I'm sending these photos and your report to Dr. Mehta right now. She will call you shortly. In the meantime, please:\n\n• Do NOT apply any cream on the blistered area\n• Do NOT touch or press the blister\n• Keep the area clean and dry\n• Stay indoors away from sunlight\n\nDr. Mehta will guide you on the next steps. I know this is worrying, but you're in good hands. 💙", 'text', ts(MEERA_START, 3, 10, 9)),
            ('patient', "Okay I won't touch it. Please tell doctor to call me soon, I'm scared", 'text', ts(MEERA_START, 3, 10, 11)),
            ('nurse', "Dr. Mehta has been notified with high priority and will call you very shortly. You did the right thing by reporting this immediately — early detection makes a big difference. Stay calm, we're taking care of this. 💙", 'text', ts(MEERA_START, 3, 10, 12)),
            ('nurse', "📋 Update: Dr. Mehta has reviewed your photos and report. She will call you within the next 30 minutes and has asked you to come in for an in-person review tomorrow. Please continue to avoid applying anything on the affected area until she examines it.", 'text', ts(MEERA_START, 3, 11, 0)),
            ('patient', "Thank you Nurse Aisha. I feel better knowing doctor is looking at it. Will wait for her call", 'text', ts(MEERA_START, 3, 11, 5)),
        ]

        for sender, content, mtype, tstamp in meera_msgs:
            photo_label = None
            if mtype == 'photo':
                if 'Day 1' in content: photo_label = 'day-1'
                elif 'Day 3' in content: photo_label = 'day-3'
            conn.execute("""
                INSERT INTO messages (patient_id, sender, content, message_type, timestamp, is_read, photo_label)
                VALUES (?, ?, ?, ?, ?, 1, ?)
            """, ('meera', sender, content, mtype, tstamp, photo_label))


        # ─── Alerts ────────────────────────────────────────────────
        # Arjun — Yellow
        conn.execute("""
            INSERT INTO alerts VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            'alert-arjun-d5', 'arjun', 'yellow',
            'Non-prescribed product used on treated skin',
            'Patient applied non-prescribed fairness cream (likely contains hydroquinone/mercury compounds) on Q-switch lasered skin at Day 5. Post-laser skin is photosensitive and barrier-compromised. Risk: post-inflammatory hyperpigmentation (PIH), chemical irritation, delayed healing.',
            json.dumps([
                "Send message reinforcing prescribed-only topical use",
                "Monitor for PIH development at Day 14 check-in",
                "Consider adding SPF50+ recommendation if not already prescribed",
                "Advise immediate discontinuation of non-prescribed product"
            ]),
            'Arjun Patel, 34M. Q-Switch Laser for pigmentation, Day 5. 71% adherence.',
            'Day 5 — Non-prescribed product used, uneven healing',
            ts(ARJUN_START, 5, 18, 32),
            1,  # resolved
            'Sent message to patient reinforcing prescribed-only use. Will monitor at Day 14.',
            'Arjun, please only use the cream prescribed by your doctor right now. Using any other product on treated skin can be risky. I\'m letting your doctor know.'
        ))

        # Meera — Red
        conn.execute("""
            INSERT INTO alerts VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            'alert-meera-d3', 'meera', 'red',
            'Blistering detected — possible thermal injury',
            'Day 3 post-fractional CO2 for melasma. Patient presents vesicle formation on left cheek with acute burning. Likely thermal injury — could indicate over-aggressive treatment parameters on melasma-prone skin, or contact dermatitis from topical application. Melasma skin is more reactive; blistering at Day 3 is not expected in normal healing. Asymmetric presentation (left cheek only) may suggest localized over-treatment or focal contact reaction.',
            json.dumps([
                "Immediate patient callback — reassure and assess verbally",
                "In-person review within 24 hours",
                "Hold ALL current topical applications until examined",
                "Consider: topical steroid (mometasone 0.1%) for inflammation + antibiotic prophylaxis if vesicles are open",
                "Document for potential parameter adjustment in future sessions"
            ]),
            'Meera Kapoor, 42F. Fractional CO2 Laser for melasma, Day 3. Patient\'s exact words: "bahut jalan ho rahi hai, ek jagah pe phool gaya hai"',
            'Day 3 — Blistering on left cheek — URGENT',
            ts(MEERA_START, 3, 10, 9),
            0,  # NOT resolved
            None,
            'Meera, I\'m sending these photos and your report to Dr. Mehta right now. She will call you shortly. Please don\'t apply any cream and avoid touching the area.'
        ))


        # ─── Voice Scripts ─────────────────────────────────────────
        # Ritika Day 14
        conn.execute("""
            INSERT INTO voice_scripts (patient_id, day_number, script_json)
            VALUES (?, ?, ?)
        """, ('ritika', 14, json.dumps([
            {"speaker": "aisha", "text": "Hi Ritika! This is Nurse Aisha from CareCompanion. It's your Day 14 check-in. How are you feeling today?", "wait": True},
            {"speaker": "aisha", "text": "That's wonderful to hear! Your skin should be looking much better at this stage. Have you noticed any new redness, dryness, or irritation?", "wait": True},
            {"speaker": "aisha", "text": "Great progress. You can start reintroducing your normal routine gradually — just continue to avoid harsh actives for now. How has your sunscreen routine been?", "wait": True},
            {"speaker": "aisha", "text": "Excellent, Ritika. Your recovery is right on track — 94% adherence is outstanding. Is there anything else you would like me to pass along to Dr. Mehta?", "wait": True},
            {"speaker": "aisha", "text": "Wonderful! Your next check-in will be on Day 30. Keep up the fantastic work, and don't hesitate to reach out if anything changes. Take care!", "wait": False}
        ])))

        # Arjun Day 7
        conn.execute("""
            INSERT INTO voice_scripts (patient_id, day_number, script_json)
            VALUES (?, ?, ?)
        """, ('arjun', 7, json.dumps([
            {"speaker": "aisha", "text": "Hi Arjun! This is Nurse Aisha from CareCompanion. How is your skin feeling on Day 7?", "wait": True},
            {"speaker": "aisha", "text": "I see some uneven patchy areas noted from your last check-in — we are keeping a close eye on that. Have you been using only the prescribed products these past two days?", "wait": True},
            {"speaker": "aisha", "text": "That is really important to maintain. How frequently are you applying your sunscreen?", "wait": True},
            {"speaker": "aisha", "text": "Good. Dr. Mehta will do a full clinical review at Day 14 and compare your progress since Day 3. Stay consistent with the routine.", "wait": True},
            {"speaker": "aisha", "text": "Thank you, Arjun. Sticking strictly to the prescribed products is the most important thing right now. Dr. Mehta will be in touch. Take care!", "wait": False}
        ])))

        # Meera Day 3
        conn.execute("""
            INSERT INTO voice_scripts (patient_id, day_number, script_json)
            VALUES (?, ?, ?)
        """, ('meera', 3, json.dumps([
            {"speaker": "aisha", "text": "Hi Meera! This is Nurse Aisha from CareCompanion. It's your Day 3 check-in. How is your skin feeling today?", "wait": True},
            {"speaker": "aisha", "text": "I am concerned to hear that. Blistering and a burning sensation at Day 3 is something we need to address right away. Can you describe where exactly it is and how large the area feels?", "wait": True},
            {"speaker": "aisha", "text": "Meera, I am escalating this to Dr. Mehta right now as high priority. She will call you very shortly. Please do not apply any cream and avoid touching or pressing on the blister.", "wait": True},
            {"speaker": "aisha", "text": "You did exactly the right thing by telling us immediately — early detection makes a significant difference. Dr. Mehta will take excellent care of you. Please message us if anything changes.", "wait": True},
            {"speaker": "aisha", "text": "Take care, Meera. Dr. Mehta's call will come through shortly. We are here for you.", "wait": False}
        ])))


        # ─── Adherence Logs ────────────────────────────────────────
        products_ritika = ["Fusidic acid cream", "Cetaphil Moisturizer", "SPF 50+ Sunscreen", "Doxycycline 100mg"]
        for day in range(1, 15):
            for prod in products_ritika:
                applied = 1 if not (day == 4 and prod == "Doxycycline 100mg") else 0  # One miss
                conn.execute("""
                    INSERT INTO adherence_log (patient_id, day_number, product_name, applied, logged_at)
                    VALUES (?, ?, ?, ?, ?)
                """, ('ritika', day, prod, applied, ts(RITIKA_START, day, 20, 0)))

        products_arjun = ["Tretinoin 0.025%", "Hydrating moisturizer", "SPF 50+ Sunscreen", "Vitamin C serum"]
        for day in range(1, 8):
            for prod in products_arjun:
                # Lower adherence — missed several
                applied = 0 if (day in [2, 4, 6] and prod == "SPF 50+ Sunscreen") or (day == 5 and prod == "Tretinoin 0.025%") else 1
                conn.execute("""
                    INSERT INTO adherence_log (patient_id, day_number, product_name, applied, logged_at)
                    VALUES (?, ?, ?, ?, ?)
                """, ('arjun', day, prod, applied, ts(ARJUN_START, day, 20, 0)))

        products_meera = ["Fusidic acid cream", "Hydrocortisone 1%", "Cetaphil Gentle Cleanser", "SPF 50+ Sunscreen"]
        for day in range(1, 4):
            for prod in products_meera:
                conn.execute("""
                    INSERT INTO adherence_log (patient_id, day_number, product_name, applied, logged_at)
                    VALUES (?, ?, ?, ?, ?)
                """, ('meera', day, prod, 1, ts(MEERA_START, day, 20, 0)))

    print("✅ Database seeded successfully!")
    print("   → 1 doctor (Dr. Priya Mehta)")
    print("   → 3 patients (Ritika ✅, Arjun ⚠️, Meera 🔴)")
    print("   → Full chat histories, check-ins, alerts, voice scripts, adherence logs")


if __name__ == "__main__":
    seed()
