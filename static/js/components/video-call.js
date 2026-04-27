/**
 * CareCompanion AI — Video Call Component
 * Full-screen video call with Nurse Aisha photo avatar,
 * patient camera feed (PiP), silent background multi-frame capture.
 */

import { api } from '../api.js';
import { SpeechEngine } from '../utils/speech.js';
import { generateMedicalPhoto } from '../utils/medical-photos.js';

const speech = new SpeechEngine();
speech.preload();

// ── Speaking animation (photo-based — glow ring only) ─────────────────

function setSpeaking(frameEl, speaking) {
    if (!frameEl) return;
    if (speaking) {
        frameEl.style.boxShadow = '0 0 0 3px rgba(59,130,246,0.7), 0 0 28px rgba(59,130,246,0.35)';
        frameEl.style.borderColor = 'rgba(59,130,246,0.9)';
    } else {
        frameEl.style.boxShadow = '0 0 0 0 transparent';
        frameEl.style.borderColor = 'rgba(59,130,246,0.3)';
    }
}

// ── Main render ───────────────────────────────────────────────────────

export function renderVideoCall(container, patient) {
    let cameraStream = null;
    let callState = 'idle'; // idle | connecting | active | ended
    let callTimer = 0;
    let timerInterval = null;
    let capturedPhotoDataUrl = null;
    let callAborted = false;
    let captureFrameBuffer = []; // holds silently captured frames

    container.innerHTML = `
        <div id="vc-root" class="min-h-screen bg-navy-950 flex flex-col items-center justify-center relative overflow-hidden"
             style="background: linear-gradient(160deg, #0d1520 0%, #141d2e 50%, #0d1520 100%)">

            <!-- Subtle ambient rings -->
            <div class="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden">
                <div class="w-[700px] h-[700px] rounded-full border border-brand-600/8 absolute animate-ping" style="animation-duration:5s"></div>
                <div class="w-[500px] h-[500px] rounded-full border border-brand-500/10 absolute animate-ping" style="animation-duration:4s;animation-delay:1.2s"></div>
                <div class="w-[340px] h-[340px] rounded-full border border-brand-400/12 absolute animate-ping" style="animation-duration:3.5s;animation-delay:0.8s"></div>
            </div>

            <!-- Top bar -->
            <div class="absolute top-0 left-0 right-0 h-14 bg-navy-950/90 backdrop-blur flex items-center justify-between px-6 z-30 border-b border-surface-border">
                <a href="#/" class="flex items-center gap-2.5 hover:opacity-80 transition-opacity cursor-pointer">
                    <div class="w-7 h-7 rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
                    </div>
                    <span class="text-sm font-semibold text-white">CareCompanion AI</span>
                    <span class="demo-badge px-2 py-0.5 rounded-full text-white text-[9px] font-bold uppercase tracking-wider">Video Call</span>
                </a>
                <div class="flex items-center gap-4">
                    <div id="call-timer-display" class="text-sm font-mono text-white hidden">00:00</div>
                    <div id="recording-indicator" class="hidden flex items-center gap-1.5">
                        <div class="w-2 h-2 rounded-full bg-red-500 animate-pulse"></div>
                        <span class="text-xs text-red-400 font-medium">Recording</span>
                    </div>
                    <a href="#/" class="text-xs text-slate-500 hover:text-slate-300 transition-colors">← Exit</a>
                </div>
            </div>

            <!-- Main call area -->
            <div class="relative z-10 flex flex-col items-center mt-6">

                <!-- Avatar area -->
                <div id="avatar-container" class="relative flex items-center justify-center mb-6">
                    <!-- Speak rings -->
                    <div id="speak-ring-1" class="hidden absolute w-72 h-72 rounded-full border-2 border-brand-400/30 voice-ring"></div>
                    <div id="speak-ring-2" class="hidden absolute w-72 h-72 rounded-full border border-brand-400/20 voice-ring" style="animation-delay:0.6s"></div>

                    <!-- Nurse Aisha photo frame -->
                    <div id="aisha-frame"
                         class="w-56 h-56 rounded-full overflow-hidden border-2 shadow-2xl transition-all duration-300 relative flex-shrink-0"
                         style="border-color:rgba(59,130,246,0.3); box-shadow: 0 20px 60px rgba(0,0,0,0.5)">
                        <img src="/nurse-aisha.png"
                             class="w-full h-full object-cover"
                             style="object-position: center 10%"
                             alt="Nurse Aisha"/>
                        <!-- Subtle gradient overlay at bottom for name badge -->
                        <div class="absolute bottom-0 left-0 right-0 h-14 bg-gradient-to-t from-black/60 to-transparent flex items-end justify-center pb-2">
                            <span class="text-[10px] text-white/90 font-semibold tracking-wider uppercase">Nurse Aisha</span>
                        </div>
                    </div>

                    <!-- Status badges -->
                    <div id="listening-badge" class="hidden absolute -bottom-3 left-1/2 -translate-x-1/2 bg-red-500/90 backdrop-blur text-white text-[10px] font-bold px-3 py-1 rounded-full whitespace-nowrap shadow-lg">
                        🎤 Listening...
                    </div>
                    <div id="speaking-badge" class="hidden absolute -bottom-3 left-1/2 -translate-x-1/2 bg-brand-600/90 backdrop-blur text-white text-[10px] font-bold px-3 py-1 rounded-full whitespace-nowrap shadow-lg">
                        💬 Speaking...
                    </div>
                </div>

                <p id="call-status-text" class="text-slate-400 text-sm mt-1">AI Agent Nurse · Post-Care Specialist</p>

                <!-- Transcript -->
                <div id="call-transcript" class="hidden mt-5 w-full max-w-md max-h-40 overflow-y-auto space-y-2 px-2">
                </div>

                <!-- Capture notification (shown briefly after silent capture) -->
                <div id="capture-flash" class="hidden mt-3 bg-brand-900/50 border border-brand-500/30 rounded-xl px-5 py-3 flex items-center gap-3 max-w-sm">
                    <div id="capture-analyzing" class="flex items-center gap-2">
                        <div class="w-4 h-4 rounded-full border-2 border-brand-400 border-t-transparent animate-spin flex-shrink-0"></div>
                        <p class="text-xs text-brand-300 font-medium">Analyzing frames...</p>
                    </div>
                    <div id="capture-done" class="hidden flex items-center gap-3 w-full">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" stroke-width="2.5" class="flex-shrink-0"><polyline points="20 6 9 17 4 12"/></svg>
                        <div class="flex-1">
                            <p class="text-xs font-semibold text-brand-300">Best frame selected</p>
                            <p class="text-[10px] text-slate-400">3 frames analyzed · Sent to Dr. Mehta</p>
                        </div>
                        <div id="captured-thumb" class="w-12 h-10 rounded-lg overflow-hidden flex-shrink-0 border border-brand-500/30"></div>
                    </div>
                </div>
            </div>

            <!-- Patient camera PiP (bottom-right) -->
            <div id="pip-container" class="hidden absolute bottom-24 right-6 z-20">
                <div class="relative">
                    <video id="patient-video" autoplay muted playsinline
                           class="w-36 h-28 rounded-2xl object-cover border-2 border-surface-border shadow-xl bg-navy-900"></video>
                    <div class="absolute top-2 left-2 flex items-center gap-1 bg-black/60 backdrop-blur px-2 py-0.5 rounded-full">
                        <div class="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse"></div>
                        <span class="text-[9px] text-white font-medium">${patient.name.split(' ')[0]}</span>
                    </div>
                    <canvas id="capture-canvas" class="hidden" width="640" height="480"></canvas>
                </div>
            </div>

            <!-- Controls -->
            <div class="absolute bottom-8 left-0 right-0 flex items-center justify-center gap-6 z-20">
                <button id="btn-mute" class="hidden w-14 h-14 rounded-full bg-surface-card border border-surface-border flex items-center justify-center cursor-pointer hover:bg-surface-hover transition-colors">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>
                </button>

                <button id="btn-main-call"
                    class="w-20 h-20 rounded-full bg-emerald-500 hover:bg-emerald-400 flex items-center justify-center cursor-pointer shadow-2xl shadow-emerald-500/30 transition-all">
                    <svg width="30" height="30" viewBox="0 0 24 24" fill="white"><path d="M20.01 15.38c-1.23 0-2.42-.2-3.53-.56a.977.977 0 0 0-1.01.24l-1.57 1.97c-2.83-1.35-5.48-3.9-6.89-6.83l1.95-1.66c.27-.28.35-.67.24-1.02-.37-1.11-.56-2.3-.56-3.53 0-.54-.45-.99-.99-.99H4.19C3.65 3 3 3.24 3 3.99 3 13.28 10.73 21 20.01 21c.71 0 .99-.63.99-1.18v-3.45c0-.54-.45-.99-.99-.99z"/></svg>
                </button>

                <button id="btn-video" class="hidden w-14 h-14 rounded-full bg-surface-card border border-surface-border flex items-center justify-center cursor-pointer hover:bg-surface-hover transition-colors">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>
                </button>
            </div>

            <!-- Post-call overlay -->
            <div id="post-call-overlay" class="hidden absolute inset-0 bg-navy-950/96 z-40 flex flex-col items-center justify-center p-8"
                 style="backdrop-filter: blur(8px)">
                <div class="w-16 h-16 rounded-full bg-emerald-500/15 flex items-center justify-center mb-5 border border-emerald-500/30">
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#6ee7b7" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                </div>
                <h2 class="text-2xl font-bold text-white mb-2">Check-in Complete</h2>
                <p class="text-slate-400 text-center mb-8 max-w-sm text-sm leading-relaxed">Nurse Aisha has completed the check-in. Your responses and clinical photo have been sent to Dr. Mehta for review.</p>

                <div id="post-call-photo-section" class="hidden mb-8 w-full max-w-sm">
                    <p class="text-xs text-slate-500 uppercase tracking-wider font-semibold mb-3">Captured During Call</p>
                    <div class="bg-surface-card border border-surface-border rounded-2xl overflow-hidden">
                        <img id="post-call-photo" class="w-full object-cover" style="height:180px" alt="Captured photo"/>
                        <div class="px-4 py-3 flex items-center gap-2">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                            <span class="text-xs text-brand-300 font-medium">Sent to Dr. Mehta's dashboard</span>
                        </div>
                    </div>
                </div>

                <div class="flex gap-4">
                    <a href="#/doctor/overview"
                       class="bg-gradient-to-r from-brand-600 to-brand-700 hover:from-brand-500 hover:to-brand-600 text-white font-semibold px-6 py-3 rounded-xl transition-all shadow-lg shadow-brand-600/20 cursor-pointer text-sm">
                        View Doctor Dashboard →
                    </a>
                    <a href="#/"
                       class="px-6 py-3 rounded-xl border border-surface-border bg-surface-card hover:bg-surface-hover text-slate-300 text-sm font-medium transition-all cursor-pointer">
                        Back to Home
                    </a>
                </div>
            </div>
        </div>
    `;

    // ── DOM refs ──────────────────────────────────────────────────────
    const btnCall         = container.querySelector('#btn-main-call');
    const btnMute         = container.querySelector('#btn-mute');
    const btnVideo        = container.querySelector('#btn-video');
    const callStatusText  = container.querySelector('#call-status-text');
    const callTimerDisplay= container.querySelector('#call-timer-display');
    const transcript      = container.querySelector('#call-transcript');
    const listeningBadge  = container.querySelector('#listening-badge');
    const speakingBadge   = container.querySelector('#speaking-badge');
    const speakRing1      = container.querySelector('#speak-ring-1');
    const speakRing2      = container.querySelector('#speak-ring-2');
    const pipContainer    = container.querySelector('#pip-container');
    const videoEl         = container.querySelector('#patient-video');
    const captureCanvas   = container.querySelector('#capture-canvas');
    const recordingIndicator = container.querySelector('#recording-indicator');
    const captureFlash    = container.querySelector('#capture-flash');
    const captureAnalyzing= container.querySelector('#capture-analyzing');
    const captureDone     = container.querySelector('#capture-done');
    const capturedThumb   = container.querySelector('#captured-thumb');
    const postCallOverlay = container.querySelector('#post-call-overlay');
    const postCallPhotoSection = container.querySelector('#post-call-photo-section');
    const postCallPhoto   = container.querySelector('#post-call-photo');
    const aishaFrame      = container.querySelector('#aisha-frame');

    // ── Speaking state ────────────────────────────────────────────────
    function setAishaSpeaking(active) {
        setSpeaking(aishaFrame, active);
        speakRing1.classList.toggle('hidden', !active);
        speakRing2.classList.toggle('hidden', !active);
        speakingBadge.classList.toggle('hidden', !active);
        if (!active) listeningBadge.classList.add('hidden');
    }

    // ── Timer ─────────────────────────────────────────────────────────
    function updateTimer() {
        callTimer++;
        const m = String(Math.floor(callTimer / 60)).padStart(2, '0');
        const s = String(callTimer % 60).padStart(2, '0');
        callTimerDisplay.textContent = `${m}:${s}`;
    }

    // ── Transcript ────────────────────────────────────────────────────
    function addLine(speaker, text) {
        const div = document.createElement('div');
        div.className = speaker === 'aisha'
            ? 'text-left bg-surface-card/80 rounded-xl px-3 py-2.5 text-xs text-brand-200 border border-brand-500/20'
            : 'text-right bg-brand-500/10 rounded-xl px-3 py-2.5 text-xs text-slate-200';
        div.innerHTML = `<span class="font-semibold ${speaker === 'aisha' ? 'text-brand-400' : 'text-slate-400'} text-[11px]">${speaker === 'aisha' ? 'Nurse Aisha' : patient.name.split(' ')[0]}</span>  ${text}`;
        transcript.appendChild(div);
        transcript.scrollTop = transcript.scrollHeight;
    }

    // ── Silent background frame capture ──────────────────────────────
    function silentCaptureFrame() {
        // Silently grab a frame from camera (no UI change)
        if (cameraStream && videoEl.readyState >= 2) {
            try {
                const ctx = captureCanvas.getContext('2d');
                ctx.drawImage(videoEl, 0, 0, captureCanvas.width, captureCanvas.height);
                const frame = captureCanvas.toDataURL('image/jpeg', 0.85);
                captureFrameBuffer.push(frame);
            } catch (_) {}
        }
    }

    // ── Process captured frames → best one with AI overlay ───────────
    function processCaptures() {
        const day = patient.current_day;
        const status = patient.status;

        // Show analyzing state
        captureFlash.classList.remove('hidden');
        captureAnalyzing.classList.remove('hidden');
        captureDone.classList.add('hidden');
        recordingIndicator.classList.remove('hidden');

        const produce = (rawFrame) => {
            if (rawFrame) {
                // Overlay AI analysis on the captured frame
                const overlayCanvas = document.createElement('canvas');
                overlayCanvas.width = 400;
                overlayCanvas.height = 280;
                const octx = overlayCanvas.getContext('2d');
                const img = new Image();
                img.onload = () => {
                    octx.drawImage(img, 0, 0, 400, 280);
                    overlayMedicalAnalysis(octx, 400, 280, day, status);
                    finishCapture(overlayCanvas.toDataURL('image/png'));
                };
                img.onerror = () => {
                    finishCapture(generateMedicalPhoto(day, status, 400, 280, true));
                };
                img.src = rawFrame;
            } else {
                finishCapture(generateMedicalPhoto(day, status, 400, 280, true));
            }
        };

        // Simulate AI analyzing 3 frames (1.2s), then pick "best"
        setTimeout(() => {
            const bestFrame = captureFrameBuffer.length > 0
                ? captureFrameBuffer[Math.floor(captureFrameBuffer.length / 2)] // middle frame = most stable
                : null;
            produce(bestFrame);
        }, 1200);
    }

    function overlayMedicalAnalysis(ctx, w, h, day, status) {
        // HUD top bar
        ctx.fillStyle = 'rgba(13,21,32,0.78)';
        ctx.fillRect(0, 0, w, 26);
        ctx.fillStyle = '#93c5fd';
        ctx.font = 'bold 8px monospace';
        ctx.fillText(`CARECOMPANION AI  ·  DAY ${day} · CLINICAL CAPTURE`, 8, 17);

        // Scan lines
        ctx.globalAlpha = 0.05;
        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 0.5;
        for (let y = 0; y <= h; y += 18) {
            ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
        }
        ctx.globalAlpha = 1;

        // AI detection bounding box
        const col = status === 'red' ? '#ef4444' : status === 'yellow' ? '#f59e0b' : '#10b981';
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 3]);
        ctx.strokeRect(w * 0.18, h * 0.12, w * 0.64, h * 0.72);
        ctx.setLineDash([]);

        // Corner brackets
        [[w*0.18, h*0.12], [w*0.82, h*0.12], [w*0.18, h*0.84], [w*0.82, h*0.84]].forEach(([cx, cy], i) => {
            ctx.strokeStyle = col;
            ctx.lineWidth = 2.5;
            const dx = i % 2 === 0 ? 10 : -10;
            const dy = i < 2 ? 10 : -10;
            ctx.beginPath();
            ctx.moveTo(cx + dx, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + dy);
            ctx.stroke();
        });

        // Status label
        ctx.font = 'bold 8px monospace';
        const tag = status === 'red' ? 'REVIEW REQUIRED' : status === 'yellow' ? 'MONITOR CLOSELY' : 'HEALING ON TRACK';
        const tw = ctx.measureText(tag).width + 10;
        ctx.fillStyle = col;
        ctx.fillRect(w*0.18, h*0.12 - 14, tw, 13);
        ctx.fillStyle = '#fff';
        ctx.fillText(tag, w*0.18 + 5, h*0.12 - 3);

        // Bottom bar
        ctx.fillStyle = 'rgba(13,21,32,0.82)';
        ctx.fillRect(0, h - 22, w, 22);
        ctx.fillStyle = '#93c5fd';
        ctx.font = 'bold 7px monospace';
        ctx.fillText('AI CLINICAL CAPTURE  ·  SENT TO DR. MEHTA  ·  CARECOMPANION AI', 8, h - 7);
    }

    function finishCapture(photoUrl) {
        capturedPhotoDataUrl = photoUrl;

        // Store for doctor dashboard pickup
        try {
            sessionStorage.setItem('lastCapturedPhoto', photoUrl);
            sessionStorage.setItem('lastCapturedPatient', patient.id);
            sessionStorage.setItem('lastCapturedDay', patient.current_day);
            sessionStorage.setItem('lastCapturedTime', new Date().toISOString());
        } catch {}

        // Show "best frame selected" state
        captureAnalyzing.classList.add('hidden');
        captureDone.classList.remove('hidden');
        if (photoUrl) {
            const img = document.createElement('img');
            img.src = photoUrl;
            img.className = 'w-full h-full object-cover';
            capturedThumb.appendChild(img);
        }

        // Brief white flash (barely perceptible, as if a camera shutter fired)
        const flash = document.createElement('div');
        flash.style.cssText = 'position:fixed;inset:0;background:rgba(255,255,255,0.08);z-index:999;pointer-events:none;transition:opacity 0.3s';
        document.body.appendChild(flash);
        setTimeout(() => { flash.style.opacity = '0'; }, 100);
        setTimeout(() => flash.remove(), 400);
    }

    // ── Camera ────────────────────────────────────────────────────────
    async function startCamera() {
        try {
            cameraStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
            videoEl.srcObject = cameraStream;
            pipContainer.classList.remove('hidden');
        } catch (_) {
            pipContainer.classList.remove('hidden');
            videoEl.classList.add('bg-navy-800');
        }
    }

    function stopCamera() {
        if (cameraStream) {
            cameraStream.getTracks().forEach(t => t.stop());
            cameraStream = null;
        }
    }

    // ── Call flow ─────────────────────────────────────────────────────
    async function startCall() {
        callAborted = false;
        callState = 'connecting';
        callStatusText.textContent = 'Connecting...';
        btnCall.className = 'w-20 h-20 rounded-full bg-red-500 hover:bg-red-400 flex items-center justify-center cursor-pointer shadow-2xl shadow-red-500/30 transition-all';
        btnCall.innerHTML = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
        btnMute.classList.remove('hidden');
        btnVideo.classList.remove('hidden');
        callTimerDisplay.classList.remove('hidden');
        transcript.classList.remove('hidden');

        await startCamera();

        await new Promise(r => setTimeout(r, 1000));
        if (callAborted) return;

        callState = 'active';
        callStatusText.textContent = 'Video Call in Progress';
        timerInterval = setInterval(updateTimer, 1000);

        // Fetch voice script
        let scriptLines = [];
        try {
            const sd = await api.getVoiceScript(patient.id, patient.current_day);
            scriptLines = sd.script;
        } catch {
            // English fallback scripts
            scriptLines = [
                { speaker: 'aisha', text: `Hi ${patient.name.split(' ')[0]}! This is Nurse Aisha from CareCompanion. It's your Day ${patient.current_day} check-in. How are you feeling today?`, wait: true },
                { speaker: 'aisha', text: 'Thank you for sharing that. How is the treated area looking and feeling? Any redness, dryness, or discomfort?', wait: true },
                { speaker: 'aisha', text: 'Got it. Have you been applying sunscreen and following the prescribed care routine?', wait: true },
                { speaker: 'aisha', text: `That's helpful. I'm noting everything down for Dr. Mehta. Any other concerns you would like me to pass along?`, wait: true },
                { speaker: 'aisha', text: `You're doing great${patient.name.split(' ')[0]}. I'll send a full update to Dr. Mehta. Take care and we'll check in again soon!`, wait: false }
            ];
        }

        // Schedule 3 silent background captures at ~30%, 55%, 75% of call
        const totalLines = scriptLines.length;
        const capturePoints = new Set([
            Math.floor(totalLines * 0.3),
            Math.floor(totalLines * 0.55),
            Math.floor(totalLines * 0.75),
        ]);

        for (let i = 0; i < scriptLines.length; i++) {
            if (callAborted) break;
            const line = scriptLines[i];

            setAishaSpeaking(true);
            speakingBadge.classList.remove('hidden');
            addLine('aisha', line.text);

            await speech.speak(line.text);
            if (callAborted) break;

            setAishaSpeaking(false);

            // Silent background capture (no UI change during this)
            if (capturePoints.has(i)) {
                silentCaptureFrame();
            }

            if (line.wait) {
                listeningBadge.classList.remove('hidden');
                const response = await speech.listen(7000);
                listeningBadge.classList.add('hidden');
                if (callAborted) break;
                if (response && !response.startsWith('(')) {
                    addLine('patient', response);
                } else {
                    addLine('patient', '...');
                }
                await new Promise(r => setTimeout(r, 300));
            }
        }

        if (!callAborted) {
            // Process all captured frames → pick best
            processCaptures();
            await new Promise(r => setTimeout(r, 2200)); // let analysis animation play
            endCall();
        }
    }

    function endCall() {
        callAborted = true;
        callState = 'ended';
        speech.stop();
        if (timerInterval) clearInterval(timerInterval);
        stopCamera();
        setAishaSpeaking(false);
        speakingBadge.classList.add('hidden');
        listeningBadge.classList.add('hidden');

        if (capturedPhotoDataUrl) {
            postCallPhoto.src = capturedPhotoDataUrl;
            postCallPhotoSection.classList.remove('hidden');
        }
        postCallOverlay.classList.remove('hidden');
    }

    // ── Button listeners ──────────────────────────────────────────────
    btnCall.addEventListener('click', () => {
        if (callState === 'idle') {
            startCall();
        } else if (callState === 'active' || callState === 'connecting') {
            callAborted = true;
            if (!capturedPhotoDataUrl && captureFrameBuffer.length > 0) {
                processCaptures();
                setTimeout(endCall, 1800);
            } else {
                endCall();
            }
        }
    });
}
