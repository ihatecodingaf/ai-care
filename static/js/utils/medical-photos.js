/**
 * CareCompanion AI — Medical Photo Generator
 * Generates realistic-looking canvas-based dermatology analysis images.
 * Each photo looks like an AI-annotated clinical capture:
 *   - Skin tone background (varies by day/healing status)
 *   - AI bounding boxes around "affected areas"
 *   - Severity score overlays
 *   - Measurement annotations
 *   - Day label + analysis watermark
 */

const SKIN_TONES = {
    // Indian skin tones, slightly varying
    base: ['#C68642', '#C07840', '#B87040', '#C47842'],
    red:  ['#C06040', '#B85040', '#C05840', '#B85038'],
    heal: ['#C8905A', '#C88058', '#CA8A5C', '#C8885A'],
    clear:['#D4956A', '#D09068', '#D4926A', '#D29068'],
};

/**
 * Get skin color parameters for a given day + status
 */
function getSkinParams(day, status) {
    if (status === 'red' || day <= 1) {
        return { base: '#B85038', inflamed: '#D04020', normal: '#C07040', healing: '#C06840' };
    } else if (status === 'yellow' || day <= 5) {
        return { base: '#C07040', inflamed: '#C85030', normal: '#C87848', healing: '#C87848' };
    } else if (day <= 7) {
        return { base: '#C2784A', inflamed: '#C07048', normal: '#C88058', healing: '#CA8858' };
    } else {
        return { base: '#CA8858', inflamed: '#C87850', normal: '#D09068', healing: '#D29868' };
    }
}

/**
 * Draw a realistic skin texture background
 */
function drawSkinBackground(ctx, w, h, colors) {
    // Base skin gradient
    const grad = ctx.createRadialGradient(w * 0.45, h * 0.42, 10, w * 0.45, h * 0.42, h * 0.65);
    grad.addColorStop(0, colors.normal);
    grad.addColorStop(0.4, colors.base);
    grad.addColorStop(0.85, colors.inflamed);
    grad.addColorStop(1, '#6B3020');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle skin texture (noise-like spots)
    ctx.globalAlpha = 0.04;
    for (let i = 0; i < 120; i++) {
        ctx.fillStyle = Math.random() > 0.5 ? '#ffffff' : '#000000';
        const x = Math.random() * w;
        const y = Math.random() * h;
        const r = Math.random() * 3 + 0.5;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha = 1;
}

/**
 * Draw pore texture detail
 */
function drawPoreDetail(ctx, w, h) {
    ctx.globalAlpha = 0.06;
    for (let i = 0; i < 60; i++) {
        const x = Math.random() * w;
        const y = Math.random() * h;
        ctx.strokeStyle = '#5a2010';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.arc(x, y, 1.5, 0, Math.PI * 2);
        ctx.stroke();
    }
    ctx.globalAlpha = 1;
}

/**
 * Draw inflammation/redness zones
 */
function drawInflammationZones(ctx, w, h, day, status) {
    const intensity = status === 'red' ? 0.55 : status === 'yellow' ? 0.3 : Math.max(0, 0.18 - day * 0.012);
    if (intensity <= 0) return;

    // Main inflammation zone
    const zones = [
        { x: w * 0.38, y: h * 0.35, rx: w * 0.22, ry: h * 0.2 },
        { x: w * 0.62, y: h * 0.55, rx: w * 0.14, ry: h * 0.13 },
    ];
    if (status === 'red') {
        zones.push({ x: w * 0.28, y: h * 0.65, rx: w * 0.1, ry: h * 0.09 });
    }

    for (const z of zones) {
        const grad = ctx.createRadialGradient(z.x, z.y, 2, z.x, z.y, z.rx);
        grad.addColorStop(0, `rgba(210, 40, 20, ${intensity})`);
        grad.addColorStop(0.5, `rgba(190, 30, 10, ${intensity * 0.6})`);
        grad.addColorStop(1, 'rgba(180, 20, 0, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(z.x, z.y, z.rx, z.ry, 0, 0, Math.PI * 2);
        ctx.fill();
    }
}

/**
 * Draw peeling texture (Day 5-9)
 */
function drawPeelingTexture(ctx, w, h, day) {
    if (day < 5 || day > 10) return;
    const intensity = day <= 7 ? (day - 4) / 3 : (10 - day) / 3;
    ctx.globalAlpha = intensity * 0.4;
    for (let i = 0; i < 18; i++) {
        const x = w * 0.2 + Math.random() * w * 0.6;
        const y = h * 0.15 + Math.random() * h * 0.7;
        const size = 8 + Math.random() * 14;
        ctx.fillStyle = `hsl(28, 40%, ${75 + Math.random() * 15}%)`;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + size * 0.7, y - size * 0.3);
        ctx.lineTo(x + size, y + size * 0.2);
        ctx.lineTo(x + size * 0.3, y + size * 0.8);
        ctx.closePath();
        ctx.fill();
    }
    ctx.globalAlpha = 1;
}

/**
 * Draw AI bounding boxes with labels
 */
function drawAIAnnotations(ctx, w, h, day, status) {
    const annotations = [];

    if (status === 'red') {
        annotations.push({
            x: w * 0.18, y: h * 0.28, width: w * 0.38, height: h * 0.38,
            color: '#ef4444', label: 'Vesicle Formation', score: '94%', severity: 'CRITICAL'
        });
        annotations.push({
            x: w * 0.55, y: h * 0.45, width: w * 0.26, height: h * 0.22,
            color: '#f97316', label: 'Erythema Zone', score: '87%', severity: 'HIGH'
        });
    } else if (status === 'yellow') {
        annotations.push({
            x: w * 0.22, y: h * 0.3, width: w * 0.35, height: h * 0.28,
            color: '#f59e0b', label: 'Uneven Pigmentation', score: '81%', severity: 'MODERATE'
        });
        annotations.push({
            x: w * 0.58, y: h * 0.5, width: w * 0.22, height: h * 0.2,
            color: '#f59e0b', label: 'PIH Risk Zone', score: '73%', severity: 'WATCH'
        });
    } else if (day <= 3) {
        annotations.push({
            x: w * 0.2, y: h * 0.25, width: w * 0.55, height: h * 0.45,
            color: '#f97316', label: 'Erythema — Healing', score: '92%', severity: 'NORMAL'
        });
    } else if (day <= 7) {
        annotations.push({
            x: w * 0.25, y: h * 0.3, width: w * 0.45, height: h * 0.38,
            color: '#10b981', label: 'Desquamation Zone', score: '96%', severity: 'HEALING'
        });
        annotations.push({
            x: w * 0.55, y: h * 0.55, width: w * 0.2, height: h * 0.18,
            color: '#10b981', label: 'New Epithelium', score: '88%', severity: 'GOOD'
        });
    } else {
        annotations.push({
            x: w * 0.2, y: h * 0.2, width: w * 0.58, height: h * 0.55,
            color: '#10b981', label: 'Healed Tissue', score: '98%', severity: 'EXCELLENT'
        });
    }

    for (const ann of annotations) {
        // Box
        ctx.strokeStyle = ann.color;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 3]);
        ctx.globalAlpha = 0.85;
        ctx.strokeRect(ann.x, ann.y, ann.width, ann.height);
        ctx.setLineDash([]);

        // Corner accents
        const cornerLen = 8;
        ctx.lineWidth = 2.5;
        ctx.globalAlpha = 1;
        [
            [ann.x, ann.y],
            [ann.x + ann.width, ann.y],
            [ann.x, ann.y + ann.height],
            [ann.x + ann.width, ann.y + ann.height]
        ].forEach(([cx, cy], i) => {
            const dx = i % 2 === 1 ? -cornerLen : cornerLen;
            const dy = i >= 2 ? -cornerLen : cornerLen;
            ctx.beginPath();
            ctx.strokeStyle = ann.color;
            ctx.moveTo(cx + dx, cy);
            ctx.lineTo(cx, cy);
            ctx.lineTo(cx, cy + dy);
            ctx.stroke();
        });

        // Label background
        const labelText = `${ann.label}  ${ann.score}`;
        ctx.font = 'bold 9px monospace';
        const tw = ctx.measureText(labelText).width;
        const lx = Math.min(ann.x, w - tw - 10);
        const ly = ann.y - 16;

        ctx.fillStyle = ann.color;
        ctx.globalAlpha = 0.9;
        ctx.fillRect(lx, Math.max(2, ly), tw + 8, 14);
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#ffffff';
        ctx.fillText(labelText, lx + 4, Math.max(13, ly + 10));
    }

    ctx.globalAlpha = 1;
}

/**
 * Draw scan grid overlay
 */
function drawScanOverlay(ctx, w, h) {
    ctx.globalAlpha = 0.06;
    ctx.strokeStyle = '#4dcad4';
    ctx.lineWidth = 0.5;
    const gridSize = 24;
    for (let x = 0; x <= w; x += gridSize) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y <= h; y += gridSize) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    ctx.globalAlpha = 1;
}

/**
 * Draw HUD elements (day label, timestamp, analysis badge)
 */
function drawHUD(ctx, w, h, day, status, capturedFromCall = false) {
    // Top bar
    ctx.fillStyle = 'rgba(6, 15, 26, 0.82)';
    ctx.fillRect(0, 0, w, 26);

    ctx.fillStyle = '#4dcad4';
    ctx.font = 'bold 10px monospace';
    ctx.fillText(`CARECOMPANION AI  ·  DAY ${day} ANALYSIS`, 8, 17);

    // Status badge (top right)
    const badgeColor = status === 'red' ? '#ef4444' : status === 'yellow' ? '#f59e0b' : '#10b981';
    const badgeText = status === 'red' ? '⬤ ALERT' : status === 'yellow' ? '⬤ WATCH' : '⬤ HEALING';
    ctx.font = 'bold 9px monospace';
    const bw = ctx.measureText(badgeText).width + 10;
    ctx.fillStyle = badgeColor;
    ctx.fillRect(w - bw - 4, 5, bw, 16);
    ctx.fillStyle = '#fff';
    ctx.fillText(badgeText, w - bw, 16);

    // Bottom bar
    ctx.fillStyle = 'rgba(6, 15, 26, 0.82)';
    ctx.fillRect(0, h - 28, w, 28);

    ctx.font = '8px monospace';
    ctx.fillStyle = '#4dcad4';
    const now = new Date();
    ctx.fillText(
        `${now.toLocaleDateString('en-IN')} ${now.toLocaleTimeString('en-IN', {hour:'2-digit',minute:'2-digit'})} IST`,
        8, h - 14
    );

    if (capturedFromCall) {
        ctx.fillStyle = '#a78bfa';
        ctx.font = 'bold 8px monospace';
        ctx.fillText('📷 CAPTURED: VIDEO CALL', 8, h - 5);
    }

    // Cross-hair center marker
    ctx.globalAlpha = 0.3;
    ctx.strokeStyle = '#4dcad4';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(w / 2 - 18, h / 2);
    ctx.lineTo(w / 2 + 18, h / 2);
    ctx.moveTo(w / 2, h / 2 - 18);
    ctx.lineTo(w / 2, h / 2 + 18);
    ctx.stroke();
    ctx.globalAlpha = 1;
}

/**
 * Main function: generate medical analysis photo as a data URL
 * @param {number} day - Day number
 * @param {string} status - 'green', 'yellow', 'red'
 * @param {number} w - Width
 * @param {number} h - Height
 * @param {boolean} capturedFromCall - Show "captured from video call" badge
 */
export function generateMedicalPhoto(day, status, w = 400, h = 280, capturedFromCall = false) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');

    const colors = getSkinParams(day, status);

    // Draw layers
    drawSkinBackground(ctx, w, h, colors);
    drawPoreDetail(ctx, w, h);
    drawInflammationZones(ctx, w, h, day, status);
    drawPeelingTexture(ctx, w, h, day);
    drawScanOverlay(ctx, w, h);
    drawAIAnnotations(ctx, w, h, day, status);
    drawHUD(ctx, w, h, day, status, capturedFromCall);

    return canvas.toDataURL('image/png');
}

/**
 * Pre-generate all patient photos and cache them
 */
export function buildPhotoLibrary() {
    return {
        ritika: {
            1:  generateMedicalPhoto(1, 'green', 400, 280),
            3:  generateMedicalPhoto(3, 'green', 400, 280),
            7:  generateMedicalPhoto(7, 'green', 400, 280),
            14: generateMedicalPhoto(14, 'green', 400, 280),
        },
        arjun: {
            1:  generateMedicalPhoto(1, 'green', 400, 280),
            3:  generateMedicalPhoto(3, 'green', 400, 280),
            5:  generateMedicalPhoto(5, 'yellow', 400, 280),
            7:  generateMedicalPhoto(7, 'yellow', 400, 280),
        },
        meera: {
            1:  generateMedicalPhoto(1, 'green', 400, 280),
            3:  generateMedicalPhoto(3, 'red', 400, 280),
        },
    };
}

/**
 * Get photo for a given patient + day (uses cached library if available)
 */
const _cache = {};
export function getPatientPhoto(patientId, day, status) {
    const key = `${patientId}-${day}-${status}`;
    if (!_cache[key]) {
        _cache[key] = generateMedicalPhoto(day, status, 400, 280);
    }
    return _cache[key];
}
