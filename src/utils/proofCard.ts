import { AnalysisResult, LanguageMode } from '../types';

export function formatShareText(
  result: AnalysisResult,
  language: LanguageMode,
  scannedAtIso?: string
): string {
  const dateStr = (() => {
    try {
      return new Intl.DateTimeFormat('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      }).format(scannedAtIso ? new Date(scannedAtIso) : new Date());
    } catch {
      return new Date().toLocaleDateString('en-IN');
    }
  })();

  const scoreLine =
    result.safetyScore !== null
      ? `Safety Score: ${result.safetyScore}/100 (${result.verdictTitleEn} / ${result.verdictTitleHi})`
      : `Status: ${result.verdictTitleEn} / ${result.verdictTitleHi}`;

  const summary =
    language === 'hi'
      ? result.summaryHi
      : language === 'en'
        ? result.summaryEn
        : `${result.summaryEn}\n${result.summaryHi}`;

  const evidenceLines =
    result.evidenceBox.exactObservations.length > 0
      ? result.evidenceBox.exactObservations.slice(0, 5).map((e) => `• ${e}`).join('\n')
      : '• Visual details verified from attached photo';

  return [
    `🔍 PureRay AI — Purity Proof Report`,
    `📅 Date: ${dateStr}`,
    `📦 Item: ${result.itemDetected}`,
    `🛡️ ${scoreLine}`,
    ``,
    summary,
    ``,
    `📋 Evidence Observed (जाँच का सबूत):`,
    evidenceLines,
    ``,
    `📘 Reference: ${result.evidenceBox.guidelineSource}`,
    `☎️ Official FSSAI Helpline: 1800-11-2100`,
    ``,
    `⚠️ Note: Visual awareness screening only. Does not replace certified lab testing or medical advice.`,
  ].join('\n');
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
      if (lines.length >= maxLines) break;
    } else {
      current = test;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines;
}

export async function generateProofCardPngBlob(
  result: AnalysisResult,
  scannedAtIso?: string
): Promise<Blob | null> {
  const width = 960;
  const height = 1120;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const isSafe = result.verdict === 'SAFE';
  const isAlert = result.verdict === 'ALERT';
  const isUnclear = result.verdict === 'UNCLEAR_PHOTO';
  const accent = isSafe ? '#0F7A47' : isAlert ? '#C82828' : isUnclear ? '#475569' : '#B45309';
  const tint = isSafe ? '#EAF7F0' : isAlert ? '#FDF0F0' : isUnclear ? '#F1F5F9' : '#FEF7EA';

  // Outer card background
  ctx.fillStyle = '#F6F8F7';
  ctx.fillRect(0, 0, width, height);

  // Header band
  ctx.fillStyle = '#0D6E52';
  ctx.fillRect(0, 0, width, 136);

  // Custom PureRay AI emerald shield + pure leaf + subtle scanner ray logo
  ctx.save();
  ctx.translate(48, 28);
  ctx.scale(1.25, 1.25);

  const sGrad = ctx.createLinearGradient(8, 4, 56, 60);
  sGrad.addColorStop(0, '#17A67B');
  sGrad.addColorStop(1, '#074734');
  ctx.beginPath();
  ctx.moveTo(32, 4.5);
  ctx.lineTo(55.5, 13.5);
  ctx.lineTo(55.5, 30.5);
  ctx.bezierCurveTo(55.5, 45.1, 45.3, 55.8, 32, 60.5);
  ctx.bezierCurveTo(18.7, 55.8, 8.5, 45.1, 8.5, 30.5);
  ctx.lineTo(8.5, 13.5);
  ctx.closePath();
  ctx.fillStyle = sGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.88)';
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // Clip inner leaf + ray inside shield
  ctx.save();
  ctx.clip();

  // Pure white leaf
  ctx.beginPath();
  ctx.moveTo(44.5, 18.5);
  ctx.bezierCurveTo(34, 18.5, 23.5, 23.5, 20.5, 34.2);
  ctx.bezierCurveTo(19.7, 37, 19.6, 40, 20.6, 42.6);
  ctx.bezierCurveTo(24.4, 42.5, 29.2, 41.4, 33.4, 38.6);
  ctx.bezierCurveTo(40.5, 33.8, 44.2, 26.8, 44.5, 18.5);
  ctx.closePath();
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  // Leaf vein
  ctx.beginPath();
  ctx.moveTo(17.5, 45.5);
  ctx.quadraticCurveTo(28, 34, 39.2, 24.4);
  ctx.strokeStyle = '#0D6E52';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Subtle horizontal scanner ray glow + beam
  const rGlow = ctx.createLinearGradient(0, 31.5, 0, 41.5);
  rGlow.addColorStop(0, 'rgba(167,243,208,0.48)');
  rGlow.addColorStop(1, 'rgba(167,243,208,0)');
  ctx.fillStyle = rGlow;
  ctx.fillRect(9, 31.5, 46, 10);

  const bLine = ctx.createLinearGradient(9, 0, 55, 0);
  bLine.addColorStop(0, 'rgba(110,231,183,0)');
  bLine.addColorStop(0.25, 'rgba(209,250,229,0.9)');
  bLine.addColorStop(0.5, 'rgba(255,255,255,1)');
  bLine.addColorStop(0.75, 'rgba(209,250,229,0.9)');
  bLine.addColorStop(1, 'rgba(110,231,183,0)');
  ctx.fillStyle = bLine;
  ctx.fillRect(9, 30.2, 46, 2.6);

  ctx.restore();
  ctx.restore();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 40px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('PureRay AI', 142, 66);
  ctx.font = '500 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.fillText('Verified Visual Screening Proof Card', 142, 104);

  const dateText = (() => {
    try {
      return new Intl.DateTimeFormat('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }).format(scannedAtIso ? new Date(scannedAtIso) : new Date());
    } catch {
      return '';
    }
  })();
  ctx.textAlign = 'right';
  ctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(dateText, width - 56, 76);
  ctx.textAlign = 'left';

  // Score hero panel
  ctx.fillStyle = tint;
  ctx.fillRect(48, 172, width - 96, 196);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.strokeRect(48, 172, width - 96, 196);

  // Score circle
  const cx = 148;
  const cy = 270;
  ctx.beginPath();
  ctx.arc(cx, cy, 62, 0, Math.PI * 2);
  ctx.fillStyle = accent;
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.font = 'bold 44px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(result.safetyScore !== null ? String(result.safetyScore) : '?', cx, cy + 12);
  ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(result.safetyScore !== null ? '/ 100' : 'RETAKE', cx, cy + 38);
  ctx.textAlign = 'left';

  ctx.fillStyle = accent;
  ctx.font = 'bold 34px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`${result.verdictTitleEn} · ${result.verdictTitleHi}`, 240, 244);

  ctx.fillStyle = '#12201B';
  ctx.font = '600 26px "Plus Jakarta Sans", system-ui, sans-serif';
  const itemLines = wrapLines(ctx, result.itemDetected, width - 310, 2);
  itemLines.forEach((line, idx) => ctx.fillText(line, 240, 290 + idx * 34));

  // Summary block
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(48, 396, width - 96, 200);
  ctx.strokeStyle = '#DCE3DF';
  ctx.lineWidth = 2;
  ctx.strokeRect(48, 396, width - 96, 200);

  ctx.fillStyle = '#0D6E52';
  ctx.font = 'bold 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Summary / निष्कर्ष', 80, 438);
  ctx.fillStyle = '#1D2D27';
  ctx.font = '400 23px "Plus Jakarta Sans", system-ui, sans-serif';
  const sumLines = wrapLines(ctx, result.summaryEn, width - 160, 4);
  sumLines.forEach((line, idx) => ctx.fillText(line, 80, 476 + idx * 30));

  // Evidence block
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(48, 622, width - 96, 300);
  ctx.strokeStyle = '#DCE3DF';
  ctx.strokeRect(48, 622, width - 96, 300);

  ctx.fillStyle = '#0D6E52';
  ctx.font = 'bold 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Evidence Observed (जाँच का सबूत)', 80, 666);

  ctx.fillStyle = '#12201B';
  ctx.font = '500 21px "Plus Jakarta Sans", system-ui, sans-serif';
  const obs = result.evidenceBox.exactObservations.slice(0, 5);
  let y = 708;
  obs.forEach((entry) => {
    const lines = wrapLines(ctx, `• ${entry}`, width - 160, 2);
    lines.forEach((ln) => {
      if (y < 840) {
        ctx.fillText(ln, 80, y);
        y += 28;
      }
    });
  });

  ctx.fillStyle = '#51615B';
  ctx.font = '600 19px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`Guideline: ${result.evidenceBox.guidelineSource}`, 80, 890);

  // Footer Helpline & Legal disclaimer
  ctx.fillStyle = '#EAF7F0';
  ctx.fillRect(48, 948, width - 96, 62);
  ctx.fillStyle = '#0D6E52';
  ctx.font = 'bold 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Official FSSAI Consumer Helpline: 1800-11-2100  ·  foscos.fssai.gov.in', 80, 987);

  ctx.fillStyle = '#60706A';
  ctx.font = '400 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    'Disclaimer: Visual awareness screening only. Does not replace certified lab testing or medical advice.',
    48,
    1058
  );

  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/png'));
}
