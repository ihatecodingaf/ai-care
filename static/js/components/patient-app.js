/**
 * CareCompanion AI — Patient App (Mobile-style, phone-framed)
 * Includes: Home, Chat, Timeline, Treatment, Voice Call
 */

import { formatTime, formatDate, statusColor, statusLabel, safeJSON } from '../utils/helpers.js';
import { getPatientPhoto } from '../utils/medical-photos.js';
import { api } from '../api.js';

// Convenience wrapper: get medical photo for a check-in
function ciPhoto(patientId, ci) {
    return getPatientPhoto(patientId, ci.day_number, ci.status);
}

export function renderPatientApp(patient, messages, checkins, state, speech) {
    const container = document.createElement('div');
    container.className = 'min-h-screen flex items-center justify-center p-4 view-transition';

    const view = state.currentView;
    const pid = patient.id;
    const sc = statusColor(patient.status);
    const products = safeJSON(patient.prescribed_products) || [];

    // Phone frame with dynamic content
    container.innerHTML = `
        <div class="phone-frame relative">
            <div class="phone-notch"></div>

            <!-- Status bar (tap CareCompanion logo → home) -->
            <div class="absolute top-0 left-0 right-0 h-11 bg-navy-950 z-40 flex items-end justify-between px-4 pb-1">
                <a href="#/" class="flex items-center gap-1.5 pb-0.5 hover:opacity-70 transition-opacity cursor-pointer">
                    <div class="w-4 h-4 rounded bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center">
                        <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
                    </div>
                    <span class="text-[10px] text-slate-400 font-semibold tracking-wide">CareCompanion</span>
                </a>
                <div class="flex items-center gap-1 pb-0.5">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="#64748b"><path d="M1 9l2 2c4.97-4.97 13.03-4.97 18 0l2-2C16.93 2.93 7.08 2.93 1 9zm8 8l3 3 3-3c-1.65-1.66-4.34-1.66-6 0zm-4-4l2 2c2.76-2.76 7.24-2.76 10 0l2-2C15.14 9.14 8.87 9.14 5 13z"/></svg>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="#64748b"><path d="M15.67 4H14V2h-4v2H8.33C7.6 4 7 4.6 7 5.33v15.33C7 21.4 7.6 22 8.33 22h7.33c.74 0 1.34-.6 1.34-1.33V5.33C17 4.6 16.4 4 15.67 4z"/></svg>
                </div>
            </div>

            <!-- Main content area -->
            <div id="phone-body" class="phone-content bg-navy-900">
                <!-- Filled by view renderer -->
            </div>

            <!-- Bottom navigation -->
            <div class="absolute bottom-0 left-0 right-0 h-20 bg-navy-950/95 backdrop-blur-lg border-t border-surface-border flex items-start justify-around pt-2.5 z-40">
                <button data-nav="home" class="flex flex-col items-center gap-1 px-3 py-1 ${view === 'home' ? 'nav-active' : 'nav-inactive'} cursor-pointer">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
                    <span class="text-[10px] font-medium">Home</span>
                </button>
                <button data-nav="chat" class="flex flex-col items-center gap-1 px-3 py-1 ${view === 'chat' ? 'nav-active' : 'nav-inactive'} cursor-pointer">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                    <span class="text-[10px] font-medium">Chat</span>
                </button>
                <button data-nav="call" class="flex flex-col items-center gap-1 px-3 py-1 cursor-pointer ${view === 'call' ? 'nav-active' : 'nav-inactive'}">
                    <div class="w-11 h-11 -mt-5 rounded-full bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center shadow-lg shadow-brand-500/30">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="white"><path d="M20.01 15.38c-1.23 0-2.42-.2-3.53-.56a.977.977 0 0 0-1.01.24l-1.57 1.97c-2.83-1.35-5.48-3.9-6.89-6.83l1.95-1.66c.27-.28.35-.67.24-1.02-.37-1.11-.56-2.3-.56-3.53 0-.54-.45-.99-.99-.99H4.19C3.65 3 3 3.24 3 3.99 3 13.28 10.73 21 20.01 21c.71 0 .99-.63.99-1.18v-3.45c0-.54-.45-.99-.99-.99z"/></svg>
                    </div>
                    <span class="text-[10px] font-medium mt-0.5">Call</span>
                </button>
                <button data-nav="timeline" class="flex flex-col items-center gap-1 px-3 py-1 ${view === 'timeline' ? 'nav-active' : 'nav-inactive'} cursor-pointer">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                    <span class="text-[10px] font-medium">Timeline</span>
                </button>
                <button data-nav="treatment" class="flex flex-col items-center gap-1 px-3 py-1 ${view === 'treatment' ? 'nav-active' : 'nav-inactive'} cursor-pointer">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>
                    <span class="text-[10px] font-medium">Treatment</span>
                </button>
            </div>
        </div>

        <!-- Side info panel (for demo context) -->
        <div class="hidden lg:block ml-8 max-w-xs">
            <div class="bg-surface-card border border-surface-border rounded-2xl p-6">
                <div class="demo-badge inline-block px-2 py-0.5 rounded-full text-white font-semibold uppercase text-[9px] tracking-wider mb-3">Demo Mode</div>
                <h3 class="text-white font-semibold text-sm mb-1">Patient Experience</h3>
                <p class="text-slate-400 text-xs leading-relaxed mb-4">You're viewing the mobile app experience as <strong class="text-slate-300">${patient.name}</strong>.</p>
                <div class="space-y-2 text-xs">
                    <div class="flex justify-between"><span class="text-slate-500">Status</span><span class="${sc.text} font-medium">${statusLabel(patient.status)}</span></div>
                    <div class="flex justify-between"><span class="text-slate-500">Day</span><span class="text-slate-300">${patient.current_day}</span></div>
                    <div class="flex justify-between"><span class="text-slate-500">Adherence</span><span class="text-slate-300">${patient.adherence_percent}%</span></div>
                    <div class="flex justify-between"><span class="text-slate-500">Doctor</span><span class="text-slate-300">${patient.doctor_name}</span></div>
                </div>
                <div class="mt-4 pt-4 border-t border-surface-border">
                    <p class="text-[10px] text-slate-500 mb-2">Switch patient:</p>
                    <div class="flex gap-2">
                        ${['ritika', 'arjun', 'meera'].map(id => `
                            <a href="#/patient/${id}/home" class="px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all ${id === pid ? 'bg-brand-500/20 text-brand-400 border border-brand-500/30' : 'bg-navy-800 text-slate-400 hover:text-slate-300 border border-transparent'}">
                                ${id === 'ritika' ? 'Ritika' : id === 'arjun' ? 'Arjun' : 'Meera'}
                            </a>
                        `).join('')}
                    </div>
                </div>
                <a href="#/" class="block mt-4 text-center text-xs text-slate-500 hover:text-brand-400 transition-colors">
                    ← Back to login
                </a>
            </div>
        </div>
    `;

    // Render the active view into phone body
    const phoneBody = container.querySelector('#phone-body');
    switch (view) {
        case 'home': renderHome(phoneBody, patient, checkins, sc); break;
        case 'chat': renderChat(phoneBody, patient, messages); break;
        case 'timeline': renderTimeline(phoneBody, patient, checkins); break;
        case 'treatment': renderTreatment(phoneBody, patient, products); break;
        case 'call': renderVoiceCall(phoneBody, patient, speech); break;
        default: renderHome(phoneBody, patient, checkins, sc);
    }

    // Nav handlers
    container.querySelectorAll('[data-nav]').forEach(btn => {
        btn.addEventListener('click', () => {
            const nav = btn.dataset.nav;
            window.location.hash = `#/patient/${pid}/${nav}`;
        });
    });

    return container;
}


// ─── HOME ─────────────────────────────────────────────────────────────

function renderHome(el, patient, checkins, sc) {
    const daysLeft = (patient.next_checkin_day || 30) - patient.current_day;
    const progressPercent = Math.min(100, Math.round((patient.current_day / 30) * 100));
    const circumference = 2 * Math.PI * 52;
    const offset = circumference - (progressPercent / 100) * circumference;

    el.innerHTML = `
        <div class="px-5 pt-2 pb-6 space-y-5">
            <!-- Greeting -->
            <div class="flex items-center gap-3">
                <div class="w-11 h-11 rounded-full bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
                </div>
                <div>
                    <h1 class="text-lg font-semibold text-white">Hi ${patient.name.split(' ')[0]}!</h1>
                    <p class="text-xs text-slate-400">Nurse Aisha is here for you</p>
                </div>
            </div>

            <!-- Status Card -->
            <div class="bg-surface-card border border-surface-border rounded-2xl p-5 relative overflow-hidden">
                <div class="absolute top-0 right-0 w-24 h-24 bg-brand-500/5 rounded-full -translate-y-1/2 translate-x-1/2"></div>
                <div class="flex items-center gap-5">
                    <!-- Progress Ring -->
                    <div class="relative flex-shrink-0">
                        <svg width="120" height="120" viewBox="0 0 120 120">
                            <circle cx="60" cy="60" r="52" fill="none" stroke="#1E3048" stroke-width="8"/>
                            <circle cx="60" cy="60" r="52" fill="none" stroke="${patient.status === 'red' ? '#ef4444' : patient.status === 'yellow' ? '#f59e0b' : '#10b981'}" stroke-width="8" stroke-linecap="round"
                                stroke-dasharray="${circumference}" stroke-dashoffset="${offset}" class="progress-ring-circle"/>
                        </svg>
                        <div class="absolute inset-0 flex flex-col items-center justify-center">
                            <span class="text-2xl font-bold text-white">Day ${patient.current_day}</span>
                            <span class="text-[10px] text-slate-400">of 30</span>
                        </div>
                    </div>
                    <div class="flex-1 min-w-0">
                        <div class="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${sc.badge} mb-2">
                            ${statusLabel(patient.status)}
                        </div>
                        <h2 class="text-sm font-medium text-white truncate">${patient.treatment_name}</h2>
                        <p class="text-xs text-slate-400 mt-1">${patient.doctor_name} · ${patient.clinic_name}</p>
                    </div>
                </div>
            </div>

            <!-- Quick Stats -->
            <div class="grid grid-cols-3 gap-3">
                <div class="bg-surface-card border border-surface-border rounded-xl p-3 text-center">
                    <div class="text-xl font-bold text-brand-400">${patient.adherence_percent}%</div>
                    <div class="text-[10px] text-slate-400 mt-0.5">Adherence</div>
                </div>
                <div class="bg-surface-card border border-surface-border rounded-xl p-3 text-center">
                    <div class="text-xl font-bold text-white">${checkins.length}</div>
                    <div class="text-[10px] text-slate-400 mt-0.5">Check-ins</div>
                </div>
                <div class="bg-surface-card border border-surface-border rounded-xl p-3 text-center">
                    <div class="text-xl font-bold text-white">${daysLeft > 0 ? daysLeft : 0}</div>
                    <div class="text-[10px] text-slate-400 mt-0.5">Days to Next</div>
                </div>
            </div>

            <!-- Next Check-in -->
            <div class="bg-brand-500/10 border border-brand-500/20 rounded-xl p-4 flex items-center gap-3">
                <div class="w-10 h-10 rounded-full bg-brand-500/20 flex items-center justify-center flex-shrink-0">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#4dcad4" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                </div>
                <div>
                    <p class="text-sm font-medium text-white">Next check-in: Day ${patient.next_checkin_day || 30}</p>
                    <p class="text-xs text-brand-300/70">${daysLeft > 0 ? `In ${daysLeft} days` : 'Due today'}</p>
                </div>
            </div>

            <!-- Progress Photos Preview -->
            <div>
                <h3 class="text-sm font-semibold text-white mb-3">Progress Photos</h3>
                <div class="flex gap-3 overflow-x-auto pb-2">
                    ${checkins.map(ci => `
                        <div class="flex-shrink-0 w-28">
                            <div class="w-28 h-20 rounded-lg overflow-hidden mb-1.5">
                                <img src="${ciPhoto(patient.id, ci)}" class="w-full h-full object-cover" alt="Day ${ci.day_number}"/>
                            </div>
                            <div class="flex items-center gap-1">
                                <span class="w-1.5 h-1.5 rounded-full ${statusColor(ci.status).dot}"></span>
                                <span class="text-[10px] text-slate-400">Day ${ci.day_number}</span>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>

            <!-- Call Nurse Aisha CTA -->
            <button onclick="window.location.hash='#/patient/${patient.id}/call'" class="w-full bg-gradient-to-r from-brand-500 to-brand-600 hover:from-brand-400 hover:to-brand-500 text-white font-semibold py-3.5 rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-brand-500/20 cursor-pointer">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M20.01 15.38c-1.23 0-2.42-.2-3.53-.56a.977.977 0 0 0-1.01.24l-1.57 1.97c-2.83-1.35-5.48-3.9-6.89-6.83l1.95-1.66c.27-.28.35-.67.24-1.02-.37-1.11-.56-2.3-.56-3.53 0-.54-.45-.99-.99-.99H4.19C3.65 3 3 3.24 3 3.99 3 13.28 10.73 21 20.01 21c.71 0 .99-.63.99-1.18v-3.45c0-.54-.45-.99-.99-.99z"/></svg>
                Call Nurse Aisha
            </button>
        </div>
    `;
}


// ─── CHAT ─────────────────────────────────────────────────────────────

function renderChat(el, patient, messages) {
    el.innerHTML = `
        <!-- Chat Header -->
        <div class="sticky top-0 bg-navy-950/95 backdrop-blur-lg z-30 px-4 py-3 border-b border-surface-border flex items-center gap-3">
            <div class="w-9 h-9 rounded-full bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center flex-shrink-0">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
            </div>
            <div class="flex-1 min-w-0">
                <h2 class="text-sm font-semibold text-white">Nurse Aisha</h2>
                <p class="text-[10px] text-emerald-400">Online</p>
            </div>
            <button onclick="window.location.hash='#/patient/${patient.id}/call'" class="w-8 h-8 rounded-full bg-surface-card flex items-center justify-center cursor-pointer hover:bg-surface-hover transition-colors">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="#4dcad4"><path d="M20.01 15.38c-1.23 0-2.42-.2-3.53-.56a.977.977 0 0 0-1.01.24l-1.57 1.97c-2.83-1.35-5.48-3.9-6.89-6.83l1.95-1.66c.27-.28.35-.67.24-1.02-.37-1.11-.56-2.3-.56-3.53 0-.54-.45-.99-.99-.99H4.19C3.65 3 3 3.24 3 3.99 3 13.28 10.73 21 20.01 21c.71 0 .99-.63.99-1.18v-3.45c0-.54-.45-.99-.99-.99z"/></svg>
            </button>
        </div>

        <!-- Messages -->
        <div id="chat-messages" class="px-4 py-3 space-y-3 pb-4" style="min-height: calc(100% - 120px);">
            ${renderMessages(messages, patient)}
        </div>

        <!-- Typing indicator (hidden by default) -->
        <div id="typing-indicator" class="hidden px-4 pb-3">
            <div class="flex items-center gap-2">
                <div class="w-6 h-6 rounded-full bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center flex-shrink-0">
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
                </div>
                <div class="msg-nurse px-3 py-2 flex items-center gap-1.5">
                    <div class="typing-dot"></div>
                    <div class="typing-dot"></div>
                    <div class="typing-dot"></div>
                </div>
            </div>
        </div>

        <!-- Input Bar -->
        <div class="sticky bottom-20 bg-navy-950/95 backdrop-blur-lg border-t border-surface-border px-3 py-2.5 flex items-center gap-2">
            <button class="w-8 h-8 rounded-full bg-surface-card flex items-center justify-center flex-shrink-0 cursor-pointer hover:bg-surface-hover transition-colors">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
            </button>
            <div class="flex-1 bg-surface-card border border-surface-border rounded-full px-4 py-2 text-sm text-slate-400 flex items-center">
                Type a message...
            </div>
            <button class="w-8 h-8 rounded-full bg-brand-500 flex items-center justify-center flex-shrink-0 cursor-pointer hover:bg-brand-400 transition-colors">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="white"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>
            </button>
        </div>
    `;

    // Auto-scroll to bottom
    setTimeout(() => {
        const msgContainer = el.querySelector('#chat-messages');
        if (msgContainer) msgContainer.scrollIntoView({ block: 'end', behavior: 'smooth' });
    }, 100);
}

function renderMessages(messages, patient) {
    let lastDate = '';
    return messages.map((msg, i) => {
        const isNurse = msg.sender === 'nurse';
        const time = formatTime(msg.timestamp);
        const date = formatDate(msg.timestamp);
        let dateSep = '';
        if (date !== lastDate) {
            lastDate = date;
            dateSep = `<div class="text-center py-2"><span class="text-[10px] bg-surface-card text-slate-500 px-3 py-1 rounded-full">${date}</span></div>`;
        }

        const isPhoto = msg.message_type === 'photo';
        // Extract day number from photo label (e.g. "day-7" → 7)
        const photoDay = isPhoto && msg.photo_label
            ? parseInt(msg.photo_label.replace('day-', '')) || patient.current_day
            : patient.current_day;
        const photoSvg = isPhoto ? getPatientPhoto(patient.id, photoDay, patient.status) : '';

        if (isNurse) {
            return `${dateSep}
                <div class="flex items-end gap-2 max-w-[85%]">
                    <div class="w-6 h-6 rounded-full bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center flex-shrink-0 mb-4">
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
                    </div>
                    <div>
                        <div class="msg-nurse px-3.5 py-2.5 text-[13px] text-slate-200 leading-relaxed">${msg.content}</div>
                        <div class="flex items-center gap-1 mt-1 ml-1">
                            <span class="text-[10px] text-slate-600">${time}</span>
                        </div>
                    </div>
                </div>`;
        } else {
            return `${dateSep}
                <div class="flex items-end gap-2 max-w-[85%] ml-auto flex-row-reverse">
                    <div></div>
                    <div class="text-right">
                        ${isPhoto ? `
                            <div class="msg-patient p-1.5 rounded-2xl inline-block">
                                <img src="${photoSvg}" class="rounded-xl w-48 h-32 object-cover" alt="Photo"/>
                            </div>
                        ` : `
                            <div class="msg-patient px-3.5 py-2.5 text-[13px] text-white leading-relaxed inline-block text-left">${msg.content}</div>
                        `}
                        <div class="flex items-center gap-1 mt-1 mr-1 justify-end">
                            <span class="text-[10px] text-slate-600">${time}</span>
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#4dcad4" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                        </div>
                    </div>
                </div>`;
        }
    }).join('');
}


// ─── TIMELINE ─────────────────────────────────────────────────────────

function renderTimeline(el, patient, checkins) {
    el.innerHTML = `
        <div class="px-5 pt-2 pb-6">
            <h2 class="text-lg font-semibold text-white mb-1">Progress Timeline</h2>
            <p class="text-xs text-slate-400 mb-5">${patient.treatment_name}</p>

            <!-- Photo Comparison -->
            ${checkins.length >= 2 ? `
                <div class="bg-surface-card border border-surface-border rounded-xl p-4 mb-5">
                    <h3 class="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Day 1 vs Day ${checkins[checkins.length-1].day_number}</h3>
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <img src="${ciPhoto(patient.id, checkins[0])}" class="w-full h-28 object-cover rounded-lg" alt="Day 1"/>
                            <p class="text-[10px] text-slate-500 mt-1 text-center">Day 1</p>
                        </div>
                        <div>
                            <img src="${ciPhoto(patient.id, checkins[checkins.length-1])}" class="w-full h-28 object-cover rounded-lg" alt="Latest"/>
                            <p class="text-[10px] text-slate-500 mt-1 text-center">Day ${checkins[checkins.length-1].day_number}</p>
                        </div>
                    </div>
                </div>
            ` : ''}

            <!-- Timeline -->
            <div class="relative">
                <div class="absolute left-[19px] top-0 bottom-0 w-0.5 bg-surface-border"></div>
                <div class="space-y-4">
                    ${checkins.map((ci, idx) => {
                        const ciSc = statusColor(ci.status);
                        const isLast = idx === checkins.length - 1;
                        return `
                            <div class="relative flex gap-4">
                                <div class="relative z-10 flex-shrink-0">
                                    <div class="w-10 h-10 rounded-full ${ciSc.bg} border-2 ${ci.status === 'red' ? 'border-red-500 pulse-red' : ci.status === 'yellow' ? 'border-amber-500' : 'border-emerald-500'} flex items-center justify-center">
                                        <span class="text-xs font-bold ${ciSc.text}">${ci.day_number}</span>
                                    </div>
                                </div>
                                <div class="flex-1 bg-surface-card border border-surface-border rounded-xl p-3.5 ${isLast ? 'ring-1 ring-brand-500/30' : ''}">
                                    <div class="flex items-center justify-between mb-2">
                                        <span class="text-xs font-semibold text-white">Day ${ci.day_number}</span>
                                        <span class="text-[10px] ${ciSc.badge} px-2 py-0.5 rounded-full font-medium">${statusLabel(ci.status)}</span>
                                    </div>
                                    <p class="text-xs text-slate-400 leading-relaxed mb-2">${ci.symptoms_reported || ''}</p>
                                    <div class="w-full h-16 rounded-lg overflow-hidden">
                                        <img src="${ciPhoto(patient.id, ci)}" class="w-full h-full object-cover" alt="Day ${ci.day_number}"/>
                                    </div>
                                    <p class="text-[10px] text-slate-500 mt-2">${formatDate(ci.checkin_date)}</p>
                                </div>
                            </div>
                        `;
                    }).join('')}

                    <!-- Future check-ins (greyed out) -->
                    ${[patient.next_checkin_day, 30].filter((d, i, a) => d > patient.current_day && a.indexOf(d) === i).map(day => `
                        <div class="relative flex gap-4 opacity-40">
                            <div class="relative z-10 flex-shrink-0">
                                <div class="w-10 h-10 rounded-full bg-slate-800 border-2 border-slate-700 flex items-center justify-center">
                                    <span class="text-xs font-bold text-slate-500">${day}</span>
                                </div>
                            </div>
                            <div class="flex-1 bg-surface-card/50 border border-surface-border/50 rounded-xl p-3.5 border-dashed">
                                <span class="text-xs text-slate-500">Day ${day} — Upcoming</span>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        </div>
    `;
}


// ─── TREATMENT ────────────────────────────────────────────────────────

function renderTreatment(el, patient, products) {
    el.innerHTML = `
        <div class="px-5 pt-2 pb-6 space-y-5">
            <div>
                <h2 class="text-lg font-semibold text-white mb-1">My Treatment</h2>
                <p class="text-xs text-slate-400">Your prescribed care plan</p>
            </div>

            <!-- Treatment Info -->
            <div class="bg-surface-card border border-surface-border rounded-xl p-4">
                <h3 class="text-sm font-semibold text-white mb-1">${patient.treatment_name}</h3>
                <p class="text-xs text-slate-400 leading-relaxed mt-2">${patient.treatment_description || ''}</p>
                <div class="mt-3 pt-3 border-t border-surface-border flex items-center gap-3">
                    <div class="w-8 h-8 rounded-full bg-brand-500/15 flex items-center justify-center">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#4dcad4" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                    </div>
                    <div>
                        <p class="text-sm font-medium text-white">${patient.doctor_name}</p>
                        <p class="text-[11px] text-slate-400">${patient.specialty || 'Dermatologist'} · ${patient.clinic_name}</p>
                    </div>
                </div>
            </div>

            <!-- Prescribed Products -->
            <div>
                <h3 class="text-sm font-semibold text-white mb-3">Prescribed Products</h3>
                <div class="space-y-2.5">
                    ${products.map((p, i) => `
                        <div class="bg-surface-card border border-surface-border rounded-xl p-3.5 flex items-start gap-3">
                            <div class="w-8 h-8 rounded-lg bg-brand-500/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#4dcad4" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/></svg>
                            </div>
                            <div class="flex-1 min-w-0">
                                <p class="text-sm font-medium text-white">${p.name}</p>
                                <p class="text-[11px] text-brand-400 mt-0.5">${p.frequency}</p>
                                ${p.notes ? `<p class="text-[11px] text-slate-500 mt-1">${p.notes}</p>` : ''}
                            </div>
                            <div class="w-6 h-6 rounded-full bg-emerald-500/20 flex items-center justify-center flex-shrink-0">
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#6ee7b7" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>

            <!-- Adherence -->
            <div class="bg-surface-card border border-surface-border rounded-xl p-4">
                <div class="flex items-center justify-between mb-2">
                    <span class="text-sm font-semibold text-white">Adherence Score</span>
                    <span class="text-lg font-bold text-brand-400">${patient.adherence_percent}%</span>
                </div>
                <div class="w-full h-2 bg-navy-800 rounded-full overflow-hidden">
                    <div class="h-full rounded-full bg-gradient-to-r from-brand-500 to-brand-400 transition-all duration-1000" style="width: ${patient.adherence_percent}%"></div>
                </div>
                <p class="text-[10px] text-slate-500 mt-2">Based on ${patient.current_day} days of self-reported product usage</p>
            </div>
        </div>
    `;
}


// ─── VOICE CALL ───────────────────────────────────────────────────────

function renderVoiceCall(el, patient, speech) {
    let callState = 'idle'; // idle | ringing | active | ended
    let callTimer = 0;
    let timerInterval = null;
    let callAborted = false;

    el.innerHTML = `
        <div id="call-screen" class="h-full flex flex-col items-center justify-center px-6 text-center relative" style="min-height: 700px;">
            <!-- Background rings -->
            <div class="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div id="ring-1" class="hidden absolute w-32 h-32 rounded-full border-2 border-brand-500/30 voice-ring"></div>
                <div id="ring-2" class="hidden absolute w-32 h-32 rounded-full border-2 border-brand-500/20 voice-ring" style="animation-delay: 0.5s;"></div>
                <div id="ring-3" class="hidden absolute w-32 h-32 rounded-full border-2 border-brand-500/10 voice-ring" style="animation-delay: 1s;"></div>
            </div>

            <!-- Avatar -->
            <div class="relative z-10 mb-6">
                <div id="avatar-ring" class="w-28 h-28 rounded-full bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center shadow-2xl shadow-brand-500/30">
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.5">
                        <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>
                    </svg>
                </div>
                <div id="online-dot" class="absolute bottom-1 right-1 w-5 h-5 rounded-full bg-emerald-400 border-3 border-navy-900"></div>
            </div>

            <h2 class="text-xl font-semibold text-white relative z-10">Nurse Aisha</h2>
            <p id="call-status" class="text-sm text-slate-400 mt-1 relative z-10">Tap to start check-in call</p>
            <p id="call-timer" class="text-2xl font-light text-white mt-3 relative z-10 hidden">00:00</p>

            <!-- Transcript area -->
            <div id="call-transcript" class="mt-6 w-full max-h-48 overflow-y-auto space-y-2 relative z-10 hidden"></div>

            <!-- Listening indicator -->
            <div id="listening-indicator" class="hidden mt-4 relative z-10">
                <div class="flex items-center gap-2 bg-surface-card/80 px-4 py-2 rounded-full">
                    <div class="w-2.5 h-2.5 rounded-full bg-red-400 animate-pulse"></div>
                    <span class="text-xs text-slate-300">Listening...</span>
                </div>
            </div>

            <!-- Controls -->
            <div class="mt-auto mb-8 flex items-center gap-6 relative z-10">
                <button id="btn-mute" class="hidden w-14 h-14 rounded-full bg-surface-card border border-surface-border flex items-center justify-center cursor-pointer hover:bg-surface-hover transition-colors">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/></svg>
                </button>

                <button id="btn-call" class="w-16 h-16 rounded-full bg-emerald-500 hover:bg-emerald-400 flex items-center justify-center cursor-pointer shadow-lg shadow-emerald-500/30 transition-colors">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="white"><path d="M20.01 15.38c-1.23 0-2.42-.2-3.53-.56a.977.977 0 0 0-1.01.24l-1.57 1.97c-2.83-1.35-5.48-3.9-6.89-6.83l1.95-1.66c.27-.28.35-.67.24-1.02-.37-1.11-.56-2.3-.56-3.53 0-.54-.45-.99-.99-.99H4.19C3.65 3 3 3.24 3 3.99 3 13.28 10.73 21 20.01 21c.71 0 .99-.63.99-1.18v-3.45c0-.54-.45-.99-.99-.99z"/></svg>
                </button>

                <button id="btn-speaker" class="hidden w-14 h-14 rounded-full bg-surface-card border border-surface-border flex items-center justify-center cursor-pointer hover:bg-surface-hover transition-colors">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
                </button>
            </div>
        </div>
    `;

    const btnCall = el.querySelector('#btn-call');
    const callStatus = el.querySelector('#call-status');
    const callTimerEl = el.querySelector('#call-timer');
    const transcript = el.querySelector('#call-transcript');
    const listeningInd = el.querySelector('#listening-indicator');
    const rings = [el.querySelector('#ring-1'), el.querySelector('#ring-2'), el.querySelector('#ring-3')];
    const btnMute = el.querySelector('#btn-mute');
    const btnSpeaker = el.querySelector('#btn-speaker');

    function updateTimer() {
        callTimer++;
        const m = String(Math.floor(callTimer / 60)).padStart(2, '0');
        const s = String(callTimer % 60).padStart(2, '0');
        callTimerEl.textContent = `${m}:${s}`;
    }

    function addTranscriptLine(speaker, text) {
        const line = document.createElement('div');
        line.className = speaker === 'aisha'
            ? 'text-left bg-surface-card/60 rounded-lg px-3 py-2 text-xs text-brand-300'
            : 'text-right bg-brand-500/10 rounded-lg px-3 py-2 text-xs text-slate-300';
        line.innerHTML = `<span class="font-semibold ${speaker === 'aisha' ? 'text-brand-400' : 'text-slate-400'}">${speaker === 'aisha' ? 'Nurse Aisha' : 'You'}:</span> ${text}`;
        transcript.appendChild(line);
        transcript.scrollTop = transcript.scrollHeight;
    }

    async function startCall() {
        callAborted = false;

        // Ringing phase
        callState = 'ringing';
        callStatus.textContent = 'Connecting...';
        rings.forEach(r => r.classList.remove('hidden'));

        if (!speech.isSupported) {
            callStatus.textContent = 'Voice calls work best in Chrome';
            callStatus.classList.add('text-amber-400');
            return;
        }

        await new Promise(r => setTimeout(r, 1500));
        if (callAborted) return;

        // Active
        callState = 'active';
        callStatus.textContent = 'Call in progress';
        callTimerEl.classList.remove('hidden');
        transcript.classList.remove('hidden');
        btnMute.classList.remove('hidden');
        btnSpeaker.classList.remove('hidden');
        btnCall.className = 'w-16 h-16 rounded-full bg-red-500 hover:bg-red-400 flex items-center justify-center cursor-pointer shadow-lg shadow-red-500/30 transition-colors';
        btnCall.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="white"><path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>';

        timerInterval = setInterval(updateTimer, 1000);

        // Fetch script
        try {
            const scriptData = await api.getVoiceScript(patient.id, patient.current_day);
            const lines = scriptData.script;

            for (const line of lines) {
                if (callAborted) break;

                // Aisha speaks
                addTranscriptLine('aisha', line.text);
                await speech.speak(line.text);
                if (callAborted) break;

                if (line.wait) {
                    // Listen for patient response
                    listeningInd.classList.remove('hidden');
                    const response = await speech.listen(7000);
                    listeningInd.classList.add('hidden');
                    if (callAborted) break;
                    if (response && !response.startsWith('(')) {
                        addTranscriptLine('patient', response);
                    } else {
                        addTranscriptLine('patient', '...');
                    }
                    await new Promise(r => setTimeout(r, 500));
                }
            }
        } catch (e) {
            addTranscriptLine('aisha', '(Script not available for this check-in day)');
        }

        if (!callAborted) {
            endCall();
        }
    }

    function endCall() {
        callAborted = true;
        callState = 'ended';
        speech.stop();
        if (timerInterval) clearInterval(timerInterval);
        rings.forEach(r => r.classList.add('hidden'));
        callStatus.textContent = 'Call ended';
        listeningInd.classList.add('hidden');
        btnCall.className = 'w-16 h-16 rounded-full bg-emerald-500 hover:bg-emerald-400 flex items-center justify-center cursor-pointer shadow-lg shadow-emerald-500/30 transition-colors';
        btnCall.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="white"><path d="M20.01 15.38c-1.23 0-2.42-.2-3.53-.56a.977.977 0 0 0-1.01.24l-1.57 1.97c-2.83-1.35-5.48-3.9-6.89-6.83l1.95-1.66c.27-.28.35-.67.24-1.02-.37-1.11-.56-2.3-.56-3.53 0-.54-.45-.99-.99-.99H4.19C3.65 3 3 3.24 3 3.99 3 13.28 10.73 21 20.01 21c.71 0 .99-.63.99-1.18v-3.45c0-.54-.45-.99-.99-.99z"/></svg>';
    }

    btnCall.addEventListener('click', () => {
        if (callState === 'idle' || callState === 'ended') {
            callState = 'idle';
            callTimer = 0;
            callTimerEl.textContent = '00:00';
            transcript.innerHTML = '';
            startCall();
        } else if (callState === 'active' || callState === 'ringing') {
            endCall();
        }
    });
}
