/**
 * CareCompanion AI — Utility helpers
 */

/** Format ISO timestamp to readable time (e.g., "10:05 AM") */
export function formatTime(isoString) {
    const d = new Date(isoString);
    return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
}

/** Format ISO to date string (e.g., "Apr 5, 2026") */
export function formatDate(isoString) {
    const d = new Date(isoString);
    return d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' });
}

/** Format relative time (e.g., "2 hours ago") */
export function timeAgo(isoString) {
    const now = Date.now();
    const then = new Date(isoString).getTime();
    const diff = now - then;
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    return `${days}d ago`;
}

/** Get status color classes */
export function statusColor(status) {
    switch (status) {
        case 'green': return { bg: 'bg-emerald-500/20', text: 'text-emerald-400', dot: 'bg-emerald-400', badge: 'status-green' };
        case 'yellow': return { bg: 'bg-amber-500/20', text: 'text-amber-400', dot: 'bg-amber-400', badge: 'status-yellow' };
        case 'red': return { bg: 'bg-red-500/20', text: 'text-red-400', dot: 'bg-red-400', badge: 'status-red' };
        default: return { bg: 'bg-slate-500/20', text: 'text-slate-400', dot: 'bg-slate-400', badge: '' };
    }
}

/** Status label */
export function statusLabel(status) {
    switch (status) {
        case 'green': return 'On Track';
        case 'yellow': return 'Needs Attention';
        case 'red': return 'Urgent';
        default: return 'Unknown';
    }
}

/** Generate placeholder photo SVG */
export function photoPlaceholder(label, status = 'green') {
    const colors = {
        green: { bg: '#065f46', accent: '#6ee7b7' },
        yellow: { bg: '#78350f', accent: '#fcd34d' },
        red: { bg: '#7f1d1d', accent: '#fca5a5' },
    };
    const c = colors[status] || colors.green;
    const lines = label.split(' — ');
    const title = lines[0] || '';
    const subtitle = lines[1] || '';

    return `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200" viewBox="0 0 300 200">
        <rect width="300" height="200" fill="${c.bg}" rx="8"/>
        <rect x="10" y="10" width="280" height="180" fill="none" stroke="${c.accent}" stroke-width="1" stroke-dasharray="6 4" rx="6" opacity="0.3"/>
        <text x="150" y="85" text-anchor="middle" fill="${c.accent}" font-family="Inter,sans-serif" font-size="13" font-weight="600">${title}</text>
        <text x="150" y="110" text-anchor="middle" fill="${c.accent}" font-family="Inter,sans-serif" font-size="11" opacity="0.7">${subtitle}</text>
        <text x="150" y="145" text-anchor="middle" fill="${c.accent}" font-family="Inter,sans-serif" font-size="10" opacity="0.4">📷 Clinical photo placeholder</text>
    </svg>`;
}

/** Convert SVG string to data URI */
export function svgToDataUri(svgString) {
    return 'data:image/svg+xml,' + encodeURIComponent(svgString);
}

/** Create element with HTML */
export function el(html) {
    const div = document.createElement('div');
    div.innerHTML = html.trim();
    return div.firstChild;
}

/** Parse JSON safely */
export function safeJSON(str) {
    try { return JSON.parse(str); } catch { return str; }
}

/** Initials from name */
export function initials(name) {
    return name.split(' ').map(w => w[0]).join('').toUpperCase();
}

/** Adherence chart data from log */
export function buildAdherenceChart(log, totalDays) {
    const dayMap = {};
    for (const entry of log) {
        if (!dayMap[entry.day_number]) {
            dayMap[entry.day_number] = { total: 0, applied: 0 };
        }
        dayMap[entry.day_number].total++;
        if (entry.applied) dayMap[entry.day_number].applied++;
    }
    const data = [];
    for (let d = 1; d <= totalDays; d++) {
        const day = dayMap[d];
        data.push({
            day: d,
            percent: day ? Math.round((day.applied / day.total) * 100) : null,
        });
    }
    return data;
}
