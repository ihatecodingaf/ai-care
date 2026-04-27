/**
 * CareCompanion AI — Doctor Dashboard (Full Desktop Layout)
 * Enterprise-grade SaaS dashboard with sidebar, alerts, patient detail,
 * AI clinical analysis cards, and adherence charts.
 */

import { formatDate, timeAgo, statusColor, statusLabel, safeJSON, buildAdherenceChart } from '../utils/helpers.js';
import { getPatientPhoto } from '../utils/medical-photos.js';
import { api } from '../api.js';

/** Get captured-call photo from sessionStorage if it matches this patient */
function getCapturedCallPhoto(patientId) {
    try {
        const storedPatient = sessionStorage.getItem('lastCapturedPatient');
        const photo = sessionStorage.getItem('lastCapturedPhoto');
        const day   = sessionStorage.getItem('lastCapturedDay');
        const time  = sessionStorage.getItem('lastCapturedTime');
        if (storedPatient === patientId && photo) {
            return { photo, day: parseInt(day) || '?', time };
        }
    } catch {}
    return null;
}

export function renderDoctorDashboard(patients, stats, alerts, state, patientData) {
    const container = document.createElement('div');
    container.className = 'flex h-screen bg-navy-900 overflow-hidden view-transition';

    const view = state.doctorView;
    const activePatientId = state.doctorPatientId;

    const redAlerts = alerts.filter(a => a.severity === 'red' && !a.resolved);
    const yellowAlerts = alerts.filter(a => a.severity === 'yellow');

    container.innerHTML = `
        <!-- Sidebar -->
        <aside class="w-60 flex-shrink-0 bg-navy-850 border-r border-surface-border flex flex-col">
            <!-- Logo → clicking goes back to landing -->
            <a href="#/" class="block px-5 py-5 border-b border-surface-border hover:bg-surface-hover/50 transition-colors cursor-pointer">
                <div class="flex items-center gap-2.5">
                    <div class="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center flex-shrink-0">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
                    </div>
                    <div>
                        <span class="text-sm font-bold text-white">CareCompanion</span>
                        <span class="text-sm font-bold text-brand-400"> AI</span>
                        <div class="text-[9px] text-slate-500 uppercase tracking-wider">Doctor Dashboard</div>
                    </div>
                </div>
            </a>

            <!-- Doctor info -->
            <div class="px-4 py-3 border-b border-surface-border">
                <div class="flex items-center gap-2.5">
                    <div class="w-8 h-8 rounded-full bg-brand-500/20 flex items-center justify-center text-brand-400 text-xs font-bold">PM</div>
                    <div>
                        <p class="text-xs font-semibold text-white">Dr. Priya Mehta</p>
                        <p class="text-[10px] text-slate-500">Glow Skin Clinic, Mumbai</p>
                    </div>
                </div>
            </div>

            <!-- Nav -->
            <nav class="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
                <a href="#/doctor/overview" class="sidebar-item flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer transition-all ${view === 'overview' ? 'active' : ''}">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="${view === 'overview' ? '#4dcad4' : '#64748b'}" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
                    <span class="text-sm font-medium ${view === 'overview' ? 'text-brand-400' : 'text-slate-400'}">Overview</span>
                </a>
                <a href="#/doctor/alerts" class="sidebar-item flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer transition-all ${view === 'alerts' ? 'active' : ''}">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="${view === 'alerts' ? '#4dcad4' : '#64748b'}" stroke-width="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
                    <span class="text-sm font-medium ${view === 'alerts' ? 'text-brand-400' : 'text-slate-400'}">Alerts</span>
                    ${redAlerts.length > 0 ? `<span class="ml-auto bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full pulse-red">${redAlerts.length}</span>` : yellowAlerts.length > 0 ? `<span class="ml-auto bg-amber-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">${yellowAlerts.length}</span>` : ''}
                </a>
                <div class="pt-2 pb-1 px-3">
                    <p class="text-[10px] text-slate-600 uppercase tracking-wider font-semibold">Patients</p>
                </div>
                ${patients.map(p => {
                    const sc = statusColor(p.status);
                    const isActive = activePatientId === p.id;
                    return `
                        <a href="#/doctor/patient/${p.id}" class="sidebar-item flex items-center gap-2.5 px-3 py-2.5 rounded-xl cursor-pointer transition-all ${isActive ? 'active' : ''}">
                            <div class="w-2 h-2 rounded-full ${sc.dot} flex-shrink-0"></div>
                            <span class="text-sm font-medium ${isActive ? 'text-brand-400' : 'text-slate-400'} truncate">${p.name}</span>
                            <span class="ml-auto text-[10px] text-slate-500 flex-shrink-0">D${p.current_day}</span>
                        </a>
                    `;
                }).join('')}
            </nav>

            <!-- Bottom nav -->
            <div class="px-3 py-4 border-t border-surface-border">
                <a href="#/" class="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-500 hover:text-slate-300 transition-colors cursor-pointer">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
                    <span class="text-xs">Exit to Login</span>
                </a>
            </div>
        </aside>

        <!-- Main content -->
        <main class="flex-1 overflow-y-auto bg-navy-900" id="doctor-main">
            <!-- Filled by view -->
        </main>
    `;

    const main = container.querySelector('#doctor-main');

    if (view === 'overview') {
        renderOverview(main, patients, stats, alerts);
    } else if (view === 'alerts') {
        renderAlerts(main, alerts, patients);
    } else if (view === 'patient' && patientData.detail) {
        renderPatientDetail(main, patientData.detail, patientData.checkins, patientData.alerts || [], patientData.messages || [], patientData.adherence || []);
    } else {
        renderOverview(main, patients, stats, alerts);
    }

    return container;
}


// ─── OVERVIEW ─────────────────────────────────────────────────────────

function renderOverview(el, patients, stats, alerts) {
    const activeAlerts = alerts.filter(a => !a.resolved);
    el.innerHTML = `
        <div class="p-8">
            <!-- Header -->
            <div class="mb-8">
                <h1 class="text-2xl font-bold text-white">Good morning, Dr. Mehta 👋</h1>
                <p class="text-slate-400 mt-1">${new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
            </div>

            <!-- Stats row -->
            <div class="grid grid-cols-4 gap-5 mb-8">
                ${[
                    { label: 'Total Patients', value: stats.total_patients, icon: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z', color: 'brand' },
                    { label: 'Active Alerts', value: activeAlerts.length, icon: 'M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0', color: activeAlerts.length > 0 ? 'red' : 'brand' },
                    { label: 'Check-ins Today', value: stats.checkins_today, icon: 'M9 12l2 2 4-4m6 2a9 9 0 1 1-18 0 9 9 0 0 1 18 0', color: 'brand' },
                    { label: 'Avg Adherence', value: `${stats.avg_adherence}%`, icon: 'M13 10V3L4 14h7v7l9-11h-7z', color: 'brand' },
                ].map(s => `
                    <div class="bg-surface-card border border-surface-border rounded-2xl p-5">
                        <div class="flex items-center justify-between mb-4">
                            <p class="text-xs font-medium text-slate-400 uppercase tracking-wider">${s.label}</p>
                            <div class="w-9 h-9 rounded-xl ${s.color === 'red' ? 'bg-red-500/15' : 'bg-brand-500/15'} flex items-center justify-center">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="${s.color === 'red' ? '#ef4444' : '#4dcad4'}" stroke-width="2" stroke-linecap="round">${s.icon.split('M').filter(Boolean).map(d => `<path d="M${d}"/>`).join('')}</svg>
                            </div>
                        </div>
                        <p class="text-3xl font-bold text-white">${s.value}</p>
                        ${s.color === 'red' && activeAlerts.length > 0 ? `<p class="text-xs text-red-400 mt-1">${stats.red_alerts} critical · ${stats.yellow_alerts} warning</p>` : ''}
                    </div>
                `).join('')}
            </div>

            <!-- Active alerts banner -->
            ${activeAlerts.length > 0 ? `
                <div class="bg-red-500/10 border border-red-500/30 rounded-2xl p-5 mb-8 flex items-center gap-4">
                    <div class="w-10 h-10 rounded-xl bg-red-500/20 flex items-center justify-center flex-shrink-0 pulse-red">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2"><path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
                    </div>
                    <div class="flex-1 min-w-0">
                        <p class="text-sm font-semibold text-red-300">${activeAlerts.filter(a => a.severity === 'red').length} Critical Alert${activeAlerts.filter(a => a.severity === 'red').length !== 1 ? 's' : ''} Require Immediate Attention</p>
                        <p class="text-xs text-red-400/70 mt-0.5">${activeAlerts.map(a => a.patient_name).join(', ')} — Review and approve AI-suggested actions</p>
                    </div>
                    <a href="#/doctor/alerts" class="flex-shrink-0 bg-red-500 hover:bg-red-400 text-white text-sm font-semibold px-4 py-2 rounded-xl transition-colors cursor-pointer">View Alerts</a>
                </div>
            ` : ''}

            <!-- Patient table -->
            <div class="bg-surface-card border border-surface-border rounded-2xl overflow-hidden">
                <div class="px-6 py-4 border-b border-surface-border flex items-center justify-between">
                    <h2 class="text-base font-semibold text-white">All Patients</h2>
                    <span class="text-xs text-slate-500">${patients.length} patient${patients.length !== 1 ? 's' : ''}</span>
                </div>
                <table class="w-full">
                    <thead>
                        <tr class="border-b border-surface-border">
                            <th class="text-left px-6 py-3 text-[11px] text-slate-500 uppercase tracking-wider font-medium">Patient</th>
                            <th class="text-left px-4 py-3 text-[11px] text-slate-500 uppercase tracking-wider font-medium">Treatment</th>
                            <th class="text-center px-4 py-3 text-[11px] text-slate-500 uppercase tracking-wider font-medium">Day</th>
                            <th class="text-center px-4 py-3 text-[11px] text-slate-500 uppercase tracking-wider font-medium">Status</th>
                            <th class="text-center px-4 py-3 text-[11px] text-slate-500 uppercase tracking-wider font-medium">Adherence</th>
                            <th class="text-center px-4 py-3 text-[11px] text-slate-500 uppercase tracking-wider font-medium">Last Check-in</th>
                            <th class="px-4 py-3"></th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-surface-border/50">
                        ${patients.map(p => {
                            const sc = statusColor(p.status);
                            return `
                                <tr class="hover:bg-surface-hover/50 transition-colors">
                                    <td class="px-6 py-4">
                                        <div class="flex items-center gap-3">
                                            <div class="w-9 h-9 rounded-full ${sc.bg} flex items-center justify-center text-xs font-bold ${sc.text}">
                                                ${p.name.split(' ').map(n => n[0]).join('')}
                                            </div>
                                            <div>
                                                <p class="text-sm font-medium text-white">${p.name}</p>
                                                <p class="text-[11px] text-slate-500">${p.age}${p.gender === 'Female' ? 'F' : 'M'}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td class="px-4 py-4">
                                        <p class="text-xs text-slate-300 max-w-[180px] leading-relaxed">${p.treatment_name}</p>
                                    </td>
                                    <td class="px-4 py-4 text-center">
                                        <span class="text-sm font-semibold text-white">${p.current_day}</span>
                                    </td>
                                    <td class="px-4 py-4 text-center">
                                        <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${sc.badge}">
                                            <span class="w-1.5 h-1.5 rounded-full ${sc.dot}"></span>
                                            ${statusLabel(p.status)}
                                        </span>
                                    </td>
                                    <td class="px-4 py-4 text-center">
                                        <div class="inline-flex items-center gap-2">
                                            <div class="w-16 h-1.5 bg-navy-800 rounded-full overflow-hidden">
                                                <div class="h-full rounded-full ${p.adherence_percent >= 90 ? 'bg-emerald-400' : p.adherence_percent >= 70 ? 'bg-amber-400' : 'bg-red-400'}" style="width:${p.adherence_percent}%"></div>
                                            </div>
                                            <span class="text-xs text-slate-300">${p.adherence_percent}%</span>
                                        </div>
                                    </td>
                                    <td class="px-4 py-4 text-center">
                                        <span class="text-xs text-slate-400">Day ${p.current_day}</span>
                                    </td>
                                    <td class="px-4 py-4 text-right">
                                        <a href="#/doctor/patient/${p.id}" class="text-xs font-medium text-brand-400 hover:text-brand-300 transition-colors cursor-pointer">View →</a>
                                    </td>
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}


// ─── ALERTS ───────────────────────────────────────────────────────────

function renderAlerts(el, alerts, patients) {
    let filterSeverity = 'all';

    const renderList = (severity) => {
        const filtered = severity === 'all' ? alerts : alerts.filter(a => a.severity === severity);
        return filtered.map(a => renderAlertCard(a)).join('');
    };

    el.innerHTML = `
        <div class="p-8">
            <div class="mb-8">
                <h1 class="text-2xl font-bold text-white">Alerts</h1>
                <p class="text-slate-400 mt-1">AI-flagged issues requiring your review</p>
            </div>

            <!-- Filter tabs -->
            <div class="flex items-center gap-2 mb-6">
                ${['all', 'red', 'yellow'].map(s => `
                    <button data-filter="${s}" class="filter-btn px-4 py-2 rounded-xl text-sm font-medium transition-all cursor-pointer ${s === 'all' ? 'bg-brand-500/20 text-brand-400 border border-brand-500/30' : s === 'red' ? 'bg-surface-card text-slate-400 border border-surface-border hover:border-red-500/30' : 'bg-surface-card text-slate-400 border border-surface-border hover:border-amber-500/30'}">
                        ${s === 'all' ? `All (${alerts.length})` : s === 'red' ? `🔴 Critical (${alerts.filter(a => a.severity === 'red').length})` : `⚠️ Warning (${alerts.filter(a => a.severity === 'yellow').length})`}
                    </button>
                `).join('')}
            </div>

            <div id="alerts-list" class="space-y-5">
                ${renderList('all')}
            </div>
        </div>
    `;

    el.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const f = btn.dataset.filter;
            el.querySelectorAll('.filter-btn').forEach(b => {
                b.className = 'filter-btn px-4 py-2 rounded-xl text-sm font-medium transition-all cursor-pointer bg-surface-card text-slate-400 border border-surface-border';
            });
            btn.className = 'filter-btn px-4 py-2 rounded-xl text-sm font-medium transition-all cursor-pointer bg-brand-500/20 text-brand-400 border border-brand-500/30';
            el.querySelector('#alerts-list').innerHTML = renderList(f);
            attachAlertActions(el);
        });
    });

    attachAlertActions(el);
}

function renderAlertCard(alert) {
    const sc = statusColor(alert.severity);
    const actions = safeJSON(alert.suggested_actions) || [];
    const isResolved = !!alert.resolved;

    return `
        <div class="bg-surface-card border ${alert.severity === 'red' && !isResolved ? 'border-red-500/40' : 'border-surface-border'} rounded-2xl overflow-hidden ${alert.severity === 'red' && !isResolved ? 'shadow-lg shadow-red-500/10' : ''}">
            <!-- Alert Header -->
            <div class="px-6 py-4 border-b border-surface-border flex items-center gap-4">
                <div class="w-10 h-10 rounded-xl ${sc.bg} flex items-center justify-center flex-shrink-0 ${alert.severity === 'red' && !isResolved ? 'pulse-red' : ''}">
                    ${alert.severity === 'red' ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="${sc.text.replace('text-', '#').replace('red-400', 'ef4444')}" stroke-width="2"><path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>`
                    : `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2"><path d="M12 9v2m0 4h.01"/><circle cx="12" cy="12" r="10"/></svg>`}
                </div>
                <div class="flex-1 min-w-0">
                    <div class="flex items-center gap-2 flex-wrap">
                        <h3 class="text-sm font-semibold text-white">${alert.patient_name}</h3>
                        <span class="text-[11px] ${sc.badge} px-2 py-0.5 rounded-full font-medium">${alert.severity === 'red' ? '🔴 CRITICAL' : '⚠️ WARNING'}</span>
                        ${isResolved ? '<span class="text-[11px] bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full font-medium">✓ Resolved</span>' : ''}
                    </div>
                    <p class="text-xs text-slate-400 mt-0.5">${alert.title}</p>
                </div>
                <div class="text-right flex-shrink-0">
                    <p class="text-xs text-slate-500">${timeAgo(alert.created_at)}</p>
                    <a href="#/doctor/patient/${alert.patient_id}" class="text-[11px] text-brand-400 hover:text-brand-300 transition-colors">View patient →</a>
                </div>
            </div>

            <!-- AI Case Summary -->
            <div class="px-6 py-5">
                ${renderAICaseSummary(alert, actions, isResolved)}
            </div>
        </div>
    `;
}

function renderAICaseSummary(alert, actions, isResolved) {
    const day = alert.current_day || parseInt((alert.photo_label || '').match(/\d+/)?.[0]) || 1;
    const photoSvg = getPatientPhoto(alert.patient_id, day, alert.severity);
    const photoLabel = alert.photo_label || `Day ${day} · AI Capture`;

    return `
        <div class="space-y-4">
            <!-- Context + Photo row -->
            <div class="flex gap-4">
                <div class="flex-1 space-y-3">
                    <div>
                        <p class="text-[10px] text-slate-500 uppercase tracking-wider font-semibold mb-1">Patient Context</p>
                        <p class="text-xs text-slate-300 leading-relaxed">${alert.patient_context || ''}</p>
                    </div>
                    ${alert.patient_context && alert.patient_context.includes('"') ? `
                        <div class="bg-navy-800/60 border border-surface-border/50 rounded-lg px-3 py-2">
                            <p class="text-[10px] text-slate-500 mb-1">Patient's exact words</p>
                            <p class="text-xs text-amber-300/90 italic">${alert.patient_context.match(/"([^"]+)"/)?.[1] || ''}</p>
                        </div>
                    ` : ''}
                </div>
                <!-- Photo evidence -->
                <div class="flex-shrink-0 w-28">
                    <p class="text-[10px] text-slate-500 uppercase tracking-wider font-semibold mb-1.5">Photo Evidence</p>
                    <img src="${photoSvg}" class="w-28 h-20 object-cover rounded-lg border border-surface-border" alt="Photo"/>
                    <p class="text-[9px] text-slate-600 mt-1 text-center leading-tight">${photoLabel}</p>
                </div>
            </div>

            <!-- AI Analysis box -->
            <div class="bg-navy-800/80 border border-brand-500/20 rounded-xl p-4">
                <div class="flex items-center gap-2 mb-2">
                    <div class="w-5 h-5 rounded bg-brand-500/20 flex items-center justify-center flex-shrink-0">
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#4dcad4" stroke-width="2.5"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
                    </div>
                    <p class="text-[10px] text-brand-400 font-semibold uppercase tracking-wider">AI Clinical Analysis</p>
                </div>
                <p class="text-xs text-slate-300 leading-relaxed">${alert.ai_analysis}</p>
            </div>

            <!-- Suggested Actions -->
            <div>
                <p class="text-[10px] text-slate-500 uppercase tracking-wider font-semibold mb-2">Suggested Actions</p>
                <div class="space-y-1.5">
                    ${actions.map((action, i) => `
                        <div class="flex items-start gap-2.5 bg-navy-800/50 border border-surface-border/50 rounded-lg px-3 py-2">
                            <span class="w-5 h-5 rounded-full bg-brand-500/20 text-brand-400 text-[10px] font-bold flex items-center justify-center flex-shrink-0 mt-0.5">${i + 1}</span>
                            <p class="text-xs text-slate-300 leading-relaxed">${action}</p>
                        </div>
                    `).join('')}
                </div>
            </div>

            <!-- Instructions given to patient -->
            ${alert.instructions_given_to_patient ? `
                <div class="bg-emerald-500/5 border border-emerald-500/20 rounded-lg px-4 py-3">
                    <p class="text-[10px] text-emerald-500 font-semibold uppercase tracking-wider mb-1">Already communicated to patient</p>
                    <p class="text-xs text-emerald-300/80 leading-relaxed italic">"${alert.instructions_given_to_patient}"</p>
                </div>
            ` : ''}

            <!-- Doctor action buttons -->
            ${!isResolved ? `
                <div class="flex items-center gap-3 pt-1 flex-wrap">
                    <button data-alert-id="${alert.id}" data-action="approve" class="alert-action-btn flex-1 bg-gradient-to-r from-brand-500 to-brand-600 hover:from-brand-400 hover:to-brand-500 text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-brand-500/20">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                        Approve Suggested Actions
                    </button>
                    <button data-alert-id="${alert.id}" data-action="modify" class="alert-action-btn px-4 py-2.5 rounded-xl border border-surface-border bg-surface-card hover:bg-surface-hover text-slate-300 text-sm font-medium transition-all flex items-center gap-2 cursor-pointer">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                        Modify
                    </button>
                    <button data-alert-id="${alert.id}" data-action="call" class="alert-action-btn px-4 py-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-sm font-medium transition-all flex items-center gap-2 cursor-pointer">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M20.01 15.38c-1.23 0-2.42-.2-3.53-.56a.977.977 0 0 0-1.01.24l-1.57 1.97c-2.83-1.35-5.48-3.9-6.89-6.83l1.95-1.66c.27-.28.35-.67.24-1.02-.37-1.11-.56-2.3-.56-3.53 0-.54-.45-.99-.99-.99H4.19C3.65 3 3 3.24 3 3.99 3 13.28 10.73 21 20.01 21c.71 0 .99-.63.99-1.18v-3.45c0-.54-.45-.99-.99-.99z"/></svg>
                        Call Patient
                    </button>
                </div>
            ` : `
                <div class="flex items-center gap-2 pt-1">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#6ee7b7" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>
                    <p class="text-xs text-emerald-400">Action taken: ${alert.doctor_action || 'Resolved'}</p>
                </div>
            `}
        </div>
    `;
}

function attachAlertActions(el) {
    el.querySelectorAll('.alert-action-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            const alertId = btn.dataset.alertId;
            const action = btn.dataset.action;

            if (action === 'call') {
                const toast = showToast(el, '📞 Initiating call to patient...', 'info');
                return;
            }

            if (action === 'approve' || action === 'modify') {
                const label = action === 'approve' ? 'Approved suggested actions' : 'Modified and sent custom instructions';
                btn.disabled = true;
                btn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="animate-spin"><path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" opacity="0.2"/><path d="M21 12a9 9 0 0 1-9 9"/></svg> Processing...';
                try {
                    await api.resolveAlert(alertId, label);
                    showToast(el, `✓ Action recorded: ${label}`, 'success');
                    setTimeout(() => window.location.reload(), 1500);
                } catch (e) {
                    showToast(el, 'Error saving action. Please try again.', 'error');
                    btn.disabled = false;
                }
            }
        });
    });
}


// ─── PATIENT DETAIL ───────────────────────────────────────────────────

function renderPatientDetail(el, patient, checkins, patientAlerts, messages, adherence) {
    const sc = statusColor(patient.status);
    const adherenceChart = buildAdherenceChart(adherence, patient.current_day);
    const products = safeJSON(patient.prescribed_products) || [];

    el.innerHTML = `
        <div class="p-8 max-w-6xl mx-auto">
            <!-- Patient header -->
            <div class="flex items-start gap-5 mb-8">
                <div class="w-14 h-14 rounded-2xl ${sc.bg} flex items-center justify-center text-xl font-bold ${sc.text}">
                    ${patient.name.split(' ').map(n => n[0]).join('')}
                </div>
                <div class="flex-1 min-w-0">
                    <div class="flex items-center gap-3 flex-wrap">
                        <h1 class="text-2xl font-bold text-white">${patient.name}</h1>
                        <span class="text-xs ${sc.badge} px-2.5 py-1 rounded-full font-semibold">${statusLabel(patient.status)}</span>
                        ${patientAlerts.some(a => !a.resolved && a.severity === 'red') ? '<span class="text-xs bg-red-500/20 text-red-400 px-2.5 py-1 rounded-full font-semibold pulse-red animate-none">⚠ Urgent Alert</span>' : ''}
                    </div>
                    <p class="text-slate-400 text-sm mt-1">${patient.age}${patient.gender === 'Female' ? 'F' : 'M'} · ${patient.treatment_name} · Day ${patient.current_day} of 30</p>
                    <p class="text-xs text-slate-500 mt-0.5">${patient.doctor_name} · ${patient.clinic_name} · Started ${formatDate(patient.treatment_start_date)}</p>
                </div>
                <div class="flex items-center gap-3 flex-shrink-0">
                    <div class="text-right">
                        <p class="text-2xl font-bold text-white">${patient.adherence_percent}%</p>
                        <p class="text-xs text-slate-500">Adherence</p>
                    </div>
                </div>
            </div>

            <!-- Captured call photo banner (from sessionStorage) -->
            ${(() => {
                const cap = getCapturedCallPhoto(patient.id);
                if (!cap) return '';
                return `
                <div class="mb-6 bg-purple-500/10 border border-purple-500/30 rounded-2xl overflow-hidden">
                    <div class="px-5 py-3 border-b border-purple-500/20 flex items-center gap-3">
                        <div class="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center flex-shrink-0">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#a78bfa" stroke-width="2"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>
                        </div>
                        <div class="flex-1">
                            <p class="text-sm font-semibold text-purple-300">📷 New: Photo Captured from Video Call</p>
                            <p class="text-xs text-purple-400/70">Day ${cap.day} · Captured ${cap.time ? new Date(cap.time).toLocaleTimeString('en-IN', {hour:'2-digit',minute:'2-digit'}) : 'recently'} · Auto-captured by Nurse Aisha</p>
                        </div>
                        <span class="text-[10px] bg-purple-500/20 text-purple-300 border border-purple-500/30 px-2 py-0.5 rounded-full font-semibold">NEW</span>
                    </div>
                    <div class="p-5 flex gap-5 items-start">
                        <img src="${cap.photo}" class="w-52 h-36 object-cover rounded-xl border border-purple-500/20 flex-shrink-0" alt="Captured"/>
                        <div class="flex-1">
                            <p class="text-xs text-slate-500 uppercase tracking-wider font-semibold mb-2">AI Analysis</p>
                            <div class="bg-navy-800/80 border border-brand-500/20 rounded-xl p-3 mb-3">
                                <p class="text-xs text-slate-300 leading-relaxed">Photo auto-captured during Nurse Aisha's Day ${cap.day} video check-in. AI analysis overlay applied. Image sent to doctor dashboard for review.</p>
                            </div>
                            <div class="flex items-center gap-2">
                                <div class="w-2 h-2 rounded-full bg-purple-400"></div>
                                <span class="text-xs text-purple-300 font-medium">Captured via live video call — awaiting doctor review</span>
                            </div>
                        </div>
                    </div>
                </div>`;
            })()}

            <!-- Alert cards (if any) -->
            ${patientAlerts.length > 0 ? `
                <div class="mb-8 space-y-4">
                    <h2 class="text-base font-semibold text-white">Escalation History</h2>
                    ${patientAlerts.map(a => {
                        const actions = safeJSON(a.suggested_actions) || [];
                        return `<div class="border ${a.severity === 'red' ? 'border-red-500/40' : 'border-amber-500/30'} bg-surface-card rounded-2xl overflow-hidden">
                            <div class="px-5 py-3 border-b border-surface-border flex items-center justify-between">
                                <span class="text-sm font-semibold text-white">${a.title}</span>
                                <div class="flex items-center gap-2">
                                    <span class="text-[11px] ${statusColor(a.severity).badge} px-2 py-0.5 rounded-full font-medium">${a.severity.toUpperCase()}</span>
                                    ${a.resolved ? '<span class="text-[11px] bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full">Resolved</span>' : ''}
                                    <span class="text-[11px] text-slate-500">${timeAgo(a.created_at)}</span>
                                </div>
                            </div>
                            <div class="px-5 py-4">${renderAICaseSummary(a, actions, !!a.resolved)}</div>
                        </div>`;
                    }).join('')}
                </div>
            ` : ''}

            <!-- Two column layout -->
            <div class="grid grid-cols-5 gap-6">
                <!-- Left: Photo timeline + adherence chart -->
                <div class="col-span-3 space-y-6">
                    <!-- Photo Timeline -->
                    <div class="bg-surface-card border border-surface-border rounded-2xl overflow-hidden">
                        <div class="px-5 py-4 border-b border-surface-border">
                            <h2 class="text-sm font-semibold text-white">Photo Timeline</h2>
                        </div>
                        <div class="p-5">
                            <!-- Scrollable photos -->
                            <div class="flex gap-4 overflow-x-auto pb-2">
                                ${checkins.map(ci => {
                                    const ciSc = statusColor(ci.status);
                                    return `
                                        <div class="flex-shrink-0 w-36">
                                            <div class="relative">
                                                <img src="${getPatientPhoto(patient.id, ci.day_number, ci.status)}" class="w-36 h-24 object-cover rounded-xl border border-surface-border" alt="Day ${ci.day_number}"/>
                                                <span class="absolute top-2 left-2 bg-navy-900/80 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">D${ci.day_number}</span>
                                                <span class="absolute top-2 right-2 w-3 h-3 rounded-full ${ciSc.dot} border border-navy-900"></span>
                                            </div>
                                            <p class="text-[10px] text-slate-500 mt-1.5 leading-tight">${ci.photo_label ? ci.photo_label.split(' — ')[1] || '' : ''}</p>
                                        </div>
                                    `;
                                }).join('')}
                            </div>

                            <!-- Day 1 vs Latest comparison -->
                            ${checkins.length >= 2 ? `
                                <div class="mt-4 pt-4 border-t border-surface-border">
                                    <p class="text-[10px] text-slate-500 uppercase tracking-wider font-semibold mb-3">Day 1 vs Day ${checkins[checkins.length - 1].day_number}</p>
                                    <div class="grid grid-cols-2 gap-3">
                                        <div>
                                            <img src="${getPatientPhoto(patient.id, checkins[0].day_number, checkins[0].status)}" class="w-full h-32 object-cover rounded-xl border border-surface-border" alt="Day 1"/>
                                            <p class="text-[10px] text-slate-500 mt-1">Day 1 (Baseline)</p>
                                        </div>
                                        <div>
                                            <img src="${getPatientPhoto(patient.id, checkins[checkins.length-1].day_number, checkins[checkins.length-1].status)}" class="w-full h-32 object-cover rounded-xl border border-surface-border" alt="Latest"/>
                                            <p class="text-[10px] text-slate-500 mt-1">Day ${checkins[checkins.length-1].day_number} (Latest)</p>
                                        </div>
                                    </div>
                                </div>
                            ` : ''}
                        </div>
                    </div>

                    <!-- Adherence Chart -->
                    <div class="bg-surface-card border border-surface-border rounded-2xl overflow-hidden">
                        <div class="px-5 py-4 border-b border-surface-border flex items-center justify-between">
                            <h2 class="text-sm font-semibold text-white">Daily Adherence</h2>
                            <span class="text-xs text-brand-400 font-semibold">${patient.adherence_percent}% avg</span>
                        </div>
                        <div class="p-5">
                            ${renderAdherenceChart(adherenceChart, patient.current_day)}
                        </div>
                    </div>
                </div>

                <!-- Right: Check-in log + prescribed products -->
                <div class="col-span-2 space-y-6">
                    <!-- Check-in log -->
                    <div class="bg-surface-card border border-surface-border rounded-2xl overflow-hidden">
                        <div class="px-5 py-4 border-b border-surface-border">
                            <h2 class="text-sm font-semibold text-white">Check-in Log</h2>
                        </div>
                        <div class="divide-y divide-surface-border/50">
                            ${checkins.slice().reverse().map(ci => {
                                const ciSc = statusColor(ci.status);
                                return `
                                    <div class="px-5 py-4">
                                        <div class="flex items-center justify-between mb-2">
                                            <div class="flex items-center gap-2">
                                                <span class="w-2 h-2 rounded-full ${ciSc.dot}"></span>
                                                <span class="text-sm font-semibold text-white">Day ${ci.day_number}</span>
                                            </div>
                                            <span class="text-[10px] ${ciSc.badge} px-1.5 py-0.5 rounded-full">${statusLabel(ci.status)}</span>
                                        </div>
                                        <p class="text-xs text-slate-400 leading-relaxed mb-2">${ci.symptoms_reported || ''}</p>
                                        <div class="bg-navy-800/60 rounded-lg px-3 py-2">
                                            <p class="text-[10px] text-brand-400 font-semibold mb-0.5">AI Note</p>
                                            <p class="text-[11px] text-slate-400 leading-relaxed">${(ci.ai_analysis || '').substring(0, 140)}${(ci.ai_analysis || '').length > 140 ? '...' : ''}</p>
                                        </div>
                                        <p class="text-[10px] text-slate-600 mt-2">${formatDate(ci.checkin_date)}</p>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    </div>

                    <!-- Prescribed Products -->
                    <div class="bg-surface-card border border-surface-border rounded-2xl overflow-hidden">
                        <div class="px-5 py-4 border-b border-surface-border">
                            <h2 class="text-sm font-semibold text-white">Prescribed Products</h2>
                        </div>
                        <div class="divide-y divide-surface-border/50">
                            ${products.map(p => `
                                <div class="px-5 py-3">
                                    <p class="text-xs font-medium text-white">${p.name}</p>
                                    <p class="text-[11px] text-brand-400 mt-0.5">${p.frequency}</p>
                                    ${p.notes ? `<p class="text-[11px] text-slate-500 mt-0.5">${p.notes}</p>` : ''}
                                </div>
                            `).join('')}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;

    attachAlertActions(el);
}

function renderAdherenceChart(data, totalDays) {
    const validData = data.filter(d => d.percent !== null);
    if (validData.length === 0) return '<p class="text-xs text-slate-500">No adherence data yet</p>';

    const maxH = 80;
    const barW = Math.max(16, Math.floor(280 / Math.max(validData.length, 1)));

    return `
        <div class="flex items-end gap-1.5" style="height: ${maxH + 30}px;">
            ${validData.map(d => {
                const h = Math.max(4, Math.round((d.percent / 100) * maxH));
                const color = d.percent >= 90 ? '#10b981' : d.percent >= 70 ? '#f59e0b' : '#ef4444';
                return `
                    <div class="flex flex-col items-center gap-1 flex-1" title="Day ${d.day}: ${d.percent}%">
                        <span class="text-[9px] text-slate-500">${d.percent}%</span>
                        <div class="w-full rounded-t-sm chart-bar" style="height: ${h}px; background: ${color}; animation-delay: ${d.day * 50}ms;"></div>
                        <span class="text-[8px] text-slate-600">D${d.day}</span>
                    </div>
                `;
            }).join('')}
        </div>
        <div class="flex items-center gap-4 mt-3">
            <div class="flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-sm bg-emerald-500"></span><span class="text-[10px] text-slate-500">≥90%</span></div>
            <div class="flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-sm bg-amber-500"></span><span class="text-[10px] text-slate-500">≥70%</span></div>
            <div class="flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-sm bg-red-500"></span><span class="text-[10px] text-slate-500"><70%</span></div>
        </div>
    `;
}

// ─── TOAST ────────────────────────────────────────────────────────────

function showToast(el, message, type = 'info') {
    const colors = { success: 'bg-emerald-500', error: 'bg-red-500', info: 'bg-brand-500' };
    const toast = document.createElement('div');
    toast.className = `fixed bottom-6 right-6 ${colors[type]} text-white text-sm font-medium px-4 py-3 rounded-xl shadow-xl z-50 view-transition`;
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}
