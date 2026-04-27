/**
 * CareCompanion AI — Main Application Router
 * Hash-based SPA routing with smooth transitions.
 */

import { api } from './api.js';
import { renderLogin } from './components/login.js';
import { renderPatientApp } from './components/patient-app.js';
import { renderDoctorDashboard } from './components/doctor-dashboard.js';
import { renderVideoCall } from './components/video-call.js';
import { SpeechEngine } from './utils/speech.js';

export class App {
    constructor(rootEl) {
        this.root = rootEl;
        this.speech = new SpeechEngine();
        this.state = {
            role: null,
            currentPatientId: 'ritika',
            currentView: 'home',
            doctorView: 'overview',
            doctorPatientId: null,
        };
    }

    init() {
        this.speech.preload();
        window.addEventListener('hashchange', () => this.route());
        this.route();
    }

    route() {
        const hash = window.location.hash.slice(1) || '/';
        const parts = hash.split('/').filter(Boolean);

        if (parts[0] === 'video-call') {
            const patientId = parts[1] || 'ritika';
            this.renderVideoCall(patientId);
        } else if (parts[0] === 'patient') {
            this.state.role = 'patient';
            this.state.currentPatientId = parts[1] || 'ritika';
            this.state.currentView = parts[2] || 'home';
            this.renderPatient();
        } else if (parts[0] === 'doctor') {
            this.state.role = 'doctor';
            this.state.doctorView = parts[1] || 'overview';
            this.state.doctorPatientId = parts[2] || null;
            this.renderDoctor();
        } else {
            this.renderLogin();
        }
    }

    renderLogin() {
        this.root.innerHTML = '';
        this.root.appendChild(renderLogin());
    }

    async renderVideoCall(patientId) {
        this.root.innerHTML = '';
        try {
            const patient = await api.getPatient(patientId);
            const wrapper = document.createElement('div');
            wrapper.className = 'view-transition';
            renderVideoCall(wrapper, patient);
            this.root.appendChild(wrapper);
        } catch (e) {
            this.root.innerHTML = `<div class="text-red-400 p-8">Error loading call: ${e.message}</div>`;
        }
    }

    async renderPatient() {
        this.root.innerHTML = '<div class="flex items-center justify-center min-h-screen"><div class="text-brand-400 text-lg">Loading...</div></div>';
        try {
            const [patient, messages, checkins] = await Promise.all([
                api.getPatient(this.state.currentPatientId),
                api.getMessages(this.state.currentPatientId),
                api.getCheckins(this.state.currentPatientId),
            ]);
            this.root.innerHTML = '';
            this.root.appendChild(
                renderPatientApp(patient, messages, checkins, this.state, this.speech)
            );
        } catch (e) {
            this.root.innerHTML = `<div class="text-red-400 p-8">Error: ${e.message}</div>`;
        }
    }

    async renderDoctor() {
        this.root.innerHTML = '<div class="flex items-center justify-center min-h-screen"><div class="text-brand-400 text-lg">Loading...</div></div>';
        try {
            const [patients, stats, alerts] = await Promise.all([
                api.getPatients(),
                api.getDashboardStats(),
                api.getAllAlerts('all'),
            ]);

            let patientDetail = null, patientCheckins = null,
                patientAlerts = null, patientMessages = null, patientAdherence = null;

            if (this.state.doctorPatientId) {
                [patientDetail, patientCheckins, patientMessages, patientAdherence] = await Promise.all([
                    api.getPatient(this.state.doctorPatientId),
                    api.getCheckins(this.state.doctorPatientId),
                    api.getMessages(this.state.doctorPatientId),
                    api.getAdherence(this.state.doctorPatientId),
                ]);
                patientAlerts = alerts.filter(a => a.patient_id === this.state.doctorPatientId);
            }

            this.root.innerHTML = '';
            this.root.appendChild(
                renderDoctorDashboard(patients, stats, alerts, this.state, {
                    detail: patientDetail,
                    checkins: patientCheckins,
                    alerts: patientAlerts,
                    messages: patientMessages,
                    adherence: patientAdherence,
                })
            );
        } catch (e) {
            this.root.innerHTML = `<div class="text-red-400 p-8">Error: ${e.message}</div>`;
        }
    }
}
