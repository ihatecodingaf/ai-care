/**
 * CareCompanion AI — Web Speech API wrapper
 * Text-to-Speech + Speech-to-Text for voice calls.
 */

export class SpeechEngine {
    constructor() {
        this.synth = window.speechSynthesis;
        this.recognition = null;
        this.isSupported = 'speechSynthesis' in window;
        this.isRecognitionSupported = 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;
        this._voice = null;
    }

    /** Get the best female English voice */
    _getVoice() {
        if (this._voice) return this._voice;
        const voices = this.synth.getVoices();
        // Prefer Indian English female
        const priorities = [
            v => v.lang.includes('en-IN') && v.name.toLowerCase().includes('female'),
            v => v.lang.includes('en-IN'),
            v => v.lang.includes('en') && v.name.toLowerCase().includes('female'),
            v => v.lang.includes('en-GB') && v.name.toLowerCase().includes('female'),
            v => v.lang.includes('en') && (v.name.includes('Samantha') || v.name.includes('Karen') || v.name.includes('Moira') || v.name.includes('Fiona')),
            v => v.lang.startsWith('en'),
        ];
        for (const pred of priorities) {
            const match = voices.find(pred);
            if (match) { this._voice = match; return match; }
        }
        return voices[0] || null;
    }

    /** Speak text aloud. Returns a promise that resolves when done. */
    speak(text) {
        return new Promise((resolve, reject) => {
            if (!this.isSupported) { resolve(); return; }
            this.synth.cancel(); // Stop any ongoing speech
            const utterance = new SpeechSynthesisUtterance(text);
            const voice = this._getVoice();
            if (voice) utterance.voice = voice;
            utterance.rate = 0.92;
            utterance.pitch = 1.05;
            utterance.volume = 1.0;
            utterance.onend = () => resolve();
            utterance.onerror = (e) => {
                if (e.error === 'interrupted') resolve();
                else reject(e);
            };
            this.synth.speak(utterance);
        });
    }

    /** Listen for speech. Returns promise with transcript text. */
    listen(timeout = 8000) {
        return new Promise((resolve, reject) => {
            if (!this.isRecognitionSupported) {
                resolve('(Voice input not supported in this browser)');
                return;
            }
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            this.recognition = new SpeechRecognition();
            this.recognition.lang = 'en-IN';
            this.recognition.interimResults = false;
            this.recognition.maxAlternatives = 1;
            this.recognition.continuous = false;

            let resolved = false;
            const timer = setTimeout(() => {
                if (!resolved) {
                    resolved = true;
                    this.recognition.stop();
                    resolve('(No response detected)');
                }
            }, timeout);

            this.recognition.onresult = (event) => {
                if (!resolved) {
                    resolved = true;
                    clearTimeout(timer);
                    const transcript = event.results[0][0].transcript;
                    resolve(transcript);
                }
            };

            this.recognition.onerror = (event) => {
                if (!resolved) {
                    resolved = true;
                    clearTimeout(timer);
                    if (event.error === 'no-speech') {
                        resolve('(No speech detected)');
                    } else {
                        resolve('(Could not capture audio)');
                    }
                }
            };

            this.recognition.onend = () => {
                if (!resolved) {
                    resolved = true;
                    clearTimeout(timer);
                    resolve('(Listening ended)');
                }
            };

            this.recognition.start();
        });
    }

    /** Stop all speech and recognition */
    stop() {
        if (this.synth) this.synth.cancel();
        if (this.recognition) {
            try { this.recognition.stop(); } catch {}
        }
    }

    /** Pre-load voices (must call early, voices load async in some browsers) */
    preload() {
        if (this.isSupported) {
            this.synth.getVoices();
            // Chrome loads voices async
            if (this.synth.onvoiceschanged !== undefined) {
                this.synth.onvoiceschanged = () => { this._voice = null; };
            }
        }
    }
}
