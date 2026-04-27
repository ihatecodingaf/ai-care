/**
 * CareCompanion AI — API Client
 * Typed fetch helpers for all backend endpoints.
 */

const BASE = '/api';

async function get(path) {
    const res = await fetch(`${BASE}${path}`);
    if (!res.ok) throw new Error(`API error: ${res.status}`);
    return res.json();
}

async function post(path, body) {
    const res = await fetch(`${BASE}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`API error: ${res.status}`);
    return res.json();
}

export const api = {
    // Patients
    getPatients: () => get('/patients'),
    getPatient: (id) => get(`/patients/${id}`),
    getMessages: (id) => get(`/patients/${id}/messages`),
    getCheckins: (id) => get(`/patients/${id}/checkins`),
    getAlerts: (id) => get(`/patients/${id}/alerts`),
    getAdherence: (id) => get(`/patients/${id}/adherence`),
    getVoiceScript: (id, day) => get(`/patients/${id}/voice-script/${day}`),

    // Dashboard
    getDashboardStats: () => get('/dashboard/stats'),
    getAllAlerts: (severity) => get(`/alerts?severity=${severity || 'all'}`),

    // Actions
    resolveAlert: (id, action) => post(`/alerts/${id}/resolve`, { action }),
    sendMessage: (patientId, sender, content, type = 'text') =>
        post(`/patients/${patientId}/messages`, { sender, content, message_type: type }),
};
