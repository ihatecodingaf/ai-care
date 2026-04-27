/**
 * CareCompanion AI — Landing Page
 * Three clear entry points:
 *  1. Patient Video Call  (primary CTA)
 *  2. Patient App (browse chat / timeline)
 *  3. Doctor Dashboard
 */

export function renderLogin() {
    const container = document.createElement('div');
    container.className = 'min-h-screen flex flex-col items-center justify-center p-6 view-transition';
    container.style.background = 'radial-gradient(ellipse at 50% 0%, rgba(37,99,235,0.10) 0%, transparent 65%)';

    container.innerHTML = `
        <!-- Logo -->
        <div class="text-center mb-10">
            <div class="inline-flex items-center gap-3 mb-4">
                <div class="w-14 h-14 rounded-2xl bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center shadow-lg shadow-brand-500/30">
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round">
                        <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>
                    </svg>
                </div>
                <div class="text-left">
                    <h1 class="text-3xl font-bold text-white tracking-tight">
                        CareCompanion<span class="text-brand-400"> AI</span>
                    </h1>
                    <p class="text-sm text-slate-400 font-medium">Post-Care Recovery Platform</p>
                </div>
            </div>
            <p class="text-slate-400 text-sm max-w-lg mx-auto leading-relaxed">
                Meet your <strong class="text-slate-300">AI Agent Nurse</strong> — conducting check-in calls, capturing clinical photos, and escalating to your doctor with AI-powered analysis. Closing the care gap after every consultation.
            </p>
        </div>

        <!-- Primary CTA — Video Call -->
        <div class="w-full max-w-2xl mb-6">
            <div id="video-call-panel" class="relative overflow-hidden rounded-2xl border border-brand-500/40 bg-gradient-to-br from-navy-800 to-surface-card cursor-pointer group hover:border-brand-500/70 transition-all duration-300 hover:shadow-2xl hover:shadow-brand-500/15">
                <!-- Animated glow -->
                <div class="absolute inset-0 bg-gradient-to-r from-brand-500/0 via-brand-500/5 to-brand-500/0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

                <div class="relative flex items-center gap-6 p-7">
                    <!-- Nurse Aisha photo preview -->
                    <div class="relative flex-shrink-0">
                        <div class="w-20 h-20 rounded-full overflow-hidden border-2 border-brand-500/40 shadow-xl shadow-brand-500/20">
                            <img src="/nurse-aisha.png" class="w-full h-full object-cover" style="object-position: center 8%" alt="Nurse Aisha"/>
                        </div>
                        <!-- Live indicator -->
                        <div class="absolute -top-1 -right-1 flex items-center gap-1 bg-red-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full shadow">
                            <div class="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></div>
                            LIVE
                        </div>
                    </div>

                    <div class="flex-1 min-w-0">
                        <div class="flex items-center gap-2 mb-1">
                            <h2 class="text-xl font-bold text-white">Start Patient Video Call</h2>
                            <span class="text-[10px] bg-brand-500/20 text-brand-300 border border-brand-500/30 px-2 py-0.5 rounded-full font-semibold">NEW</span>
                        </div>
                        <p class="text-sm text-slate-400 leading-relaxed">
                            Talk to <strong class="text-slate-300">Nurse Aisha</strong>, our AI Agent Nurse. She conducts a voice check-in, <strong class="text-slate-300">silently captures and analyzes skin photos</strong> in the background, and sends a clinical AI report to the doctor.
                        </p>
                        <div class="flex items-center gap-4 mt-3">
                            <div class="flex items-center gap-1.5 text-xs text-brand-400">
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>
                                Video + Voice
                            </div>
                            <div class="flex items-center gap-1.5 text-xs text-brand-400">
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
                                Auto photo capture
                            </div>
                            <div class="flex items-center gap-1.5 text-xs text-brand-400">
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
                                AI analysis sent to doctor
                            </div>
                        </div>
                    </div>

                    <div class="flex-shrink-0 flex items-center gap-2">
                        <div class="w-12 h-12 rounded-full bg-brand-500 group-hover:bg-brand-400 transition-colors flex items-center justify-center shadow-lg shadow-brand-500/30">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="white"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Patient selector (shown after clicking video call) -->
            <div id="video-patient-select" class="hidden mt-3 bg-surface-card border border-surface-border rounded-2xl p-4">
                <p class="text-xs text-slate-400 font-medium mb-3">Select which patient to experience the call as:</p>
                <div class="grid grid-cols-3 gap-3">
                    ${[
                        { id: 'ritika', name: 'Ritika Sharma', day: 14, status: 'green', dot: 'bg-emerald-400', hover: 'hover:border-emerald-500/50', initials: 'RS', ring: 'bg-emerald-500/20 text-emerald-400' },
                        { id: 'arjun',  name: 'Arjun Patel',   day: 7,  status: 'yellow', dot: 'bg-amber-400',   hover: 'hover:border-amber-500/50',   initials: 'AP', ring: 'bg-amber-500/20 text-amber-400' },
                        { id: 'meera',  name: 'Meera Kapoor',  day: 3,  status: 'red',    dot: 'bg-red-400',    hover: 'hover:border-red-500/50',     initials: 'MK', ring: 'bg-red-500/20 text-red-400' },
                    ].map(p => `
                        <button data-video-patient="${p.id}"
                            class="vc-patient-btn rounded-xl border border-surface-border bg-navy-900 ${p.hover} p-3 text-left transition-all cursor-pointer">
                            <div class="flex items-center gap-2 mb-2">
                                <div class="w-7 h-7 rounded-full ${p.ring} flex items-center justify-center text-xs font-bold flex-shrink-0">${p.initials}</div>
                                <span class="text-white font-medium text-xs leading-tight">${p.name}</span>
                            </div>
                            <div class="flex items-center gap-1.5">
                                <span class="w-2 h-2 rounded-full ${p.dot} ${p.status === 'red' ? 'pulse-red' : ''}"></span>
                                <span class="text-[10px] text-slate-400">Day ${p.day}</span>
                            </div>
                        </button>
                    `).join('')}
                </div>
            </div>
        </div>

        <!-- Secondary cards -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-2xl">

            <!-- Patient App -->
            <button id="btn-patient-app"
                class="group relative overflow-hidden rounded-2xl border border-surface-border bg-surface-card hover:bg-surface-hover transition-all duration-300 p-6 text-left hover:border-brand-500/30 hover:shadow-lg hover:shadow-brand-500/8 cursor-pointer">
                <div class="w-10 h-10 rounded-xl bg-brand-500/15 flex items-center justify-center mb-4">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#4dcad4" stroke-width="2">
                        <rect x="5" y="2" width="14" height="20" rx="2"/>
                        <line x1="12" y1="18" x2="12.01" y2="18"/>
                    </svg>
                </div>
                <h3 class="text-base font-semibold text-white mb-1">Patient App</h3>
                <p class="text-xs text-slate-400 leading-relaxed">Browse the mobile chat experience, progress timeline and treatment plan — without a live call.</p>
                <div class="mt-3 flex items-center gap-1.5 text-brand-400 text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                    Open App <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
                </div>
            </button>

            <!-- Doctor Dashboard -->
            <button id="btn-doctor"
                class="group relative overflow-hidden rounded-2xl border border-surface-border bg-surface-card hover:bg-surface-hover transition-all duration-300 p-6 text-left hover:border-brand-500/30 hover:shadow-lg hover:shadow-brand-500/8 cursor-pointer">
                <!-- Red alert badge -->
                <div class="absolute top-4 right-4 flex items-center gap-1 bg-red-500/20 border border-red-500/30 px-2 py-0.5 rounded-full">
                    <div class="w-1.5 h-1.5 rounded-full bg-red-400 pulse-red"></div>
                    <span class="text-[10px] text-red-400 font-semibold">1 Alert</span>
                </div>
                <div class="w-10 h-10 rounded-xl bg-brand-500/15 flex items-center justify-center mb-4">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#4dcad4" stroke-width="2">
                        <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
                        <rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
                    </svg>
                </div>
                <h3 class="text-base font-semibold text-white mb-1">Doctor Dashboard</h3>
                <p class="text-xs text-slate-400 leading-relaxed">Review AI clinical analyses, manage escalation alerts, and see captured call photos — as Dr. Priya Mehta.</p>
                <div class="mt-3 flex items-center gap-1.5 text-brand-400 text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                    Open Dashboard <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
                </div>
            </button>
        </div>

        <!-- Patient app selector -->
        <div id="patient-app-select" class="hidden mt-4 w-full max-w-2xl bg-surface-card border border-surface-border rounded-2xl p-4">
            <p class="text-xs text-slate-400 font-medium mb-3">Select a patient to browse their app experience:</p>
            <div class="grid grid-cols-3 gap-3">
                ${[
                    { id: 'ritika', name: 'Ritika Sharma', day: 14, label: 'On Track ✅',    dot: 'bg-emerald-400', hover: 'hover:border-emerald-500/50', initials: 'RS', ring: 'bg-emerald-500/20 text-emerald-400' },
                    { id: 'arjun',  name: 'Arjun Patel',   day: 7,  label: 'Watch ⚠️',       dot: 'bg-amber-400',   hover: 'hover:border-amber-500/50',   initials: 'AP', ring: 'bg-amber-500/20 text-amber-400' },
                    { id: 'meera',  name: 'Meera Kapoor',  day: 3,  label: 'Urgent 🔴',      dot: 'bg-red-400',    hover: 'hover:border-red-500/50',     initials: 'MK', ring: 'bg-red-500/20 text-red-400' },
                ].map(p => `
                    <button data-app-patient="${p.id}"
                        class="app-patient-btn rounded-xl border border-surface-border bg-navy-900 ${p.hover} p-3 text-left transition-all cursor-pointer">
                        <div class="flex items-center gap-2 mb-2">
                            <div class="w-7 h-7 rounded-full ${p.ring} flex items-center justify-center text-xs font-bold flex-shrink-0">${p.initials}</div>
                            <span class="text-white font-medium text-xs">${p.name}</span>
                        </div>
                        <span class="text-[10px] text-slate-400">${p.label} · Day ${p.day}</span>
                    </button>
                `).join('')}
            </div>
        </div>

        <p class="mt-8 text-xs text-slate-600 text-center">
            CareCompanion AI v1.0 — Demo Build &nbsp;·&nbsp; All patient data is fictional &nbsp;·&nbsp;
            <span class="text-slate-500">Use Chrome for full voice &amp; video features</span>
        </p>
    `;

    // ── Video call panel ─────────────────────────────────────────────
    container.querySelector('#video-call-panel').addEventListener('click', () => {
        const sel = container.querySelector('#video-patient-select');
        sel.classList.toggle('hidden');
        sel.classList.add('view-transition');
        // Close app selector if open
        container.querySelector('#patient-app-select').classList.add('hidden');
    });

    container.querySelectorAll('.vc-patient-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            window.location.hash = `#/video-call/${btn.dataset.videoPatient}`;
        });
    });

    // ── Patient app ──────────────────────────────────────────────────
    container.querySelector('#btn-patient-app').addEventListener('click', () => {
        const sel = container.querySelector('#patient-app-select');
        sel.classList.toggle('hidden');
        sel.classList.add('view-transition');
        container.querySelector('#video-patient-select').classList.add('hidden');
    });

    container.querySelectorAll('.app-patient-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            window.location.hash = `#/patient/${btn.dataset.appPatient}/home`;
        });
    });

    // ── Doctor dashboard ─────────────────────────────────────────────
    container.querySelector('#btn-doctor').addEventListener('click', () => {
        window.location.hash = '#/doctor/overview';
    });

    return container;
}
