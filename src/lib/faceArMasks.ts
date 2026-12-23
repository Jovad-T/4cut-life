import type { FaceAnchor, FaceArMaskId } from '../types/booth';

export interface FaceArMaskDef {
  id: FaceArMaskId;
  name: string;
  emoji: string;
  badge: string;
}

export const FACE_AR_MASKS: FaceArMaskDef[] = [
  { id: 'none', name: '없음', emoji: '🚫', badge: 'OFF' },
  { id: 'rudolph', name: '루돌프 코·뿔', emoji: '🦌', badge: 'X-MAS' },
  { id: 'santa', name: '산타 모자', emoji: '🎅', badge: 'X-MAS' },
  { id: 'cat', name: '냥냥 고양이', emoji: '🐱', badge: 'CUTE' },
  { id: 'bunny', name: '깡총 토끼', emoji: '🐰', badge: 'CUTE' },
  { id: 'kitty-ribbon', name: '키티 리본', emoji: '🎀', badge: 'SANRIO' },
  { id: 'heart-glasses', name: '하트 안경', emoji: '💖', badge: 'POP' },
  { id: 'hip-sunglasses', name: '힙 선글라스', emoji: '🕶️', badge: 'COOL' },
  { id: 'minion-goggles', name: '미니언 고글', emoji: '🥽', badge: 'FUN' },
  { id: 'crown', name: '반짝 왕관', emoji: '👑', badge: 'PARTY' },
];

export interface FaceCoordinateMapper {
  mapPoint: (nx: number, ny: number) => { x: number; y: number };
  scaleWidth: (normW: number) => number;
}

function drawBlush(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color = 'rgba(255, 99, 146, 0.42)'
) {
  const grad = ctx.createRadialGradient(x, y, radius * 0.1, x, y, radius);
  grad.addColorStop(0, color);
  grad.addColorStop(1, 'rgba(255, 99, 146, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawRedBow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  fill = '#e11d48',
  stroke = '#ffffff'
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = Math.max(1.6, size * 0.09);

  ctx.beginPath();
  ctx.ellipse(-size * 0.54, 0, size * 0.52, size * 0.36, -0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(size * 0.54, 0, size * 0.52, size * 0.36, 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, size * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawHeartPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number
) {
  ctx.beginPath();
  ctx.moveTo(cx, cy + size * 0.42);
  ctx.bezierCurveTo(
    cx - size * 0.72,
    cy - size * 0.04,
    cx - size * 0.62,
    cy - size * 0.68,
    cx,
    cy - size * 0.26
  );
  ctx.bezierCurveTo(
    cx + size * 0.62,
    cy - size * 0.68,
    cx + size * 0.72,
    cy - size * 0.04,
    cx,
    cy + size * 0.42
  );
  ctx.closePath();
}

/**
 * Draws the chosen Face AR Mask onto all detected faces in the target canvas.
 * Works identically for live video capture AND cropped 4-cut frame slots.
 */
export function drawFaceArMasks(
  ctx: CanvasRenderingContext2D,
  anchors: FaceAnchor[],
  maskId: FaceArMaskId,
  mapper: FaceCoordinateMapper
) {
  if (maskId === 'none' || !anchors.length) return;

  for (const face of anchors) {
    const fw = mapper.scaleWidth(face.faceWidth);
    const eyeDist = mapper.scaleWidth(face.eyeDist);
    if (fw < 14) continue;

    const nose = mapper.mapPoint(face.nose.x, face.nose.y);
    const eyeCenter = mapper.mapPoint(face.eyeCenter.x, face.eyeCenter.y);
    const forehead = mapper.mapPoint(face.forehead.x, face.forehead.y);
    const leftCheek = mapper.mapPoint(face.leftCheek.x, face.leftCheek.y);
    const rightCheek = mapper.mapPoint(face.rightCheek.x, face.rightCheek.y);
    const mouth = mapper.mapPoint(face.mouthCenter.x, face.mouthCenter.y);

    ctx.save();

    if (maskId === 'rudolph') {
      // Soft winter rosy cheeks
      drawBlush(ctx, leftCheek.x, leftCheek.y, fw * 0.19);
      drawBlush(ctx, rightCheek.x, rightCheek.y, fw * 0.19);

      // Rudolph Antlers anchored above forehead
      ctx.save();
      ctx.translate(forehead.x, forehead.y);
      ctx.rotate(face.roll);
      ctx.strokeStyle = '#7c4a21';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      for (const dir of [-1, 1]) {
        const baseX = dir * fw * 0.24;
        const baseY = -fw * 0.06;

        // Outer soft highlight outline
        ctx.strokeStyle = '#4a2810';
        ctx.lineWidth = Math.max(5, fw * 0.088);
        ctx.beginPath();
        ctx.moveTo(baseX, baseY);
        ctx.quadraticCurveTo(dir * fw * 0.44, -fw * 0.34, dir * fw * 0.56, -fw * 0.64);
        ctx.moveTo(dir * fw * 0.36, -fw * 0.26);
        ctx.lineTo(dir * fw * 0.22, -fw * 0.56);
        ctx.moveTo(dir * fw * 0.46, -fw * 0.42);
        ctx.lineTo(dir * fw * 0.68, -fw * 0.46);
        ctx.stroke();

        ctx.strokeStyle = '#9a5b2c';
        ctx.lineWidth = Math.max(3, fw * 0.056);
        ctx.stroke();

        // Cute deer ear beneath antler
        ctx.fillStyle = '#9a5b2c';
        ctx.strokeStyle = '#4a2810';
        ctx.lineWidth = Math.max(1.5, fw * 0.018);
        ctx.beginPath();
        ctx.ellipse(dir * fw * 0.44, fw * 0.03, fw * 0.16, fw * 0.09, dir * -0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f8b4c4';
        ctx.beginPath();
        ctx.ellipse(dir * fw * 0.44, fw * 0.04, fw * 0.09, fw * 0.045, dir * -0.45, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Glowing Red Rudolph Nose right on nose tip!
      const noseR = Math.max(6, fw * 0.145);
      const glow = ctx.createRadialGradient(nose.x, nose.y, noseR * 0.3, nose.x, nose.y, noseR * 1.9);
      glow.addColorStop(0, 'rgba(255, 45, 85, 0.55)');
      glow.addColorStop(1, 'rgba(255, 45, 85, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(nose.x, nose.y, noseR * 1.9, 0, Math.PI * 2);
      ctx.fill();

      const noseGrad = ctx.createRadialGradient(
        nose.x - noseR * 0.28,
        nose.y - noseR * 0.28,
        noseR * 0.12,
        nose.x,
        nose.y,
        noseR
      );
      noseGrad.addColorStop(0, '#ff6b81');
      noseGrad.addColorStop(0.55, '#e11d48');
      noseGrad.addColorStop(1, '#9f1239');
      ctx.fillStyle = noseGrad;
      ctx.beginPath();
      ctx.arc(nose.x, nose.y, noseR, 0, Math.PI * 2);
      ctx.fill();

      // Glossy specular reflection dot
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.beginPath();
      ctx.ellipse(nose.x - noseR * 0.3, nose.y - noseR * 0.28, noseR * 0.26, noseR * 0.18, -0.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (maskId === 'santa') {
      drawBlush(ctx, leftCheek.x, leftCheek.y, fw * 0.17);
      drawBlush(ctx, rightCheek.x, rightCheek.y, fw * 0.17);

      // Fluffy Santa Hat above forehead
      ctx.save();
      ctx.translate(forehead.x, forehead.y);
      ctx.rotate(face.roll);

      // Red conical cap flopping playfully to right
      ctx.fillStyle = '#dc2626';
      ctx.strokeStyle = '#991b1b';
      ctx.lineWidth = Math.max(1.5, fw * 0.02);
      ctx.beginPath();
      ctx.moveTo(-fw * 0.56, fw * 0.02);
      ctx.quadraticCurveTo(-fw * 0.18, -fw * 0.96, fw * 0.34, -fw * 0.62);
      ctx.quadraticCurveTo(fw * 0.64, -fw * 0.42, fw * 0.72, -fw * 0.18);
      ctx.quadraticCurveTo(fw * 0.44, -fw * 0.18, fw * 0.54, fw * 0.02);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // White fluffy trim band
      ctx.fillStyle = '#ffffff';
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.arc(i * fw * 0.16, fw * 0.02, fw * 0.135, 0, Math.PI * 2);
        ctx.fill();
      }
      // White pom-pom at hat tip
      ctx.beginPath();
      ctx.arc(fw * 0.72, -fw * 0.14, fw * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Cute fluffy white Santa mustache between nose & mouth
      ctx.save();
      ctx.translate((nose.x + mouth.x) / 2, nose.y * 0.58 + mouth.y * 0.42);
      ctx.rotate(face.roll);
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.strokeStyle = 'rgba(203,213,225,0.8)';
      ctx.lineWidth = Math.max(1.2, fw * 0.014);
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(dir * fw * 0.22, -fw * 0.12, dir * fw * 0.38, fw * 0.04);
        ctx.quadraticCurveTo(dir * fw * 0.22, fw * 0.16, 0, fw * 0.06);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    } else if (maskId === 'cat' || maskId === 'kitty-ribbon') {
      const isKitty = maskId === 'kitty-ribbon';
      drawBlush(ctx, leftCheek.x, leftCheek.y, fw * 0.15, 'rgba(255, 130, 175, 0.36)');
      drawBlush(ctx, rightCheek.x, rightCheek.y, fw * 0.15, 'rgba(255, 130, 175, 0.36)');

      // Cat ears above forehead
      ctx.save();
      ctx.translate(forehead.x, forehead.y);
      ctx.rotate(face.roll);
      for (const dir of [-1, 1]) {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = isKitty ? '#27272a' : '#f472b6';
        ctx.lineWidth = Math.max(2, fw * 0.025);
        ctx.beginPath();
        ctx.moveTo(dir * fw * 0.14, -fw * 0.06);
        ctx.lineTo(dir * fw * 0.46, -fw * 0.48);
        ctx.lineTo(dir * fw * 0.56, fw * 0.04);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Inner pink ear
        ctx.fillStyle = '#ffb3d1';
        ctx.beginPath();
        ctx.moveTo(dir * fw * 0.22, -fw * 0.08);
        ctx.lineTo(dir * fw * 0.43, -fw * 0.35);
        ctx.lineTo(dir * fw * 0.48, -fw * 0.02);
        ctx.closePath();
        ctx.fill();
      }
      if (isKitty) {
        drawRedBow(ctx, fw * 0.38, -fw * 0.24, fw * 0.24, '#e11d48', '#27272a');
      }
      ctx.restore();

      // Cute nose + whiskers
      ctx.save();
      ctx.translate(nose.x, nose.y);
      ctx.rotate(face.roll);
      if (isKitty) {
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#27272a';
        ctx.lineWidth = Math.max(1.5, fw * 0.02);
        ctx.beginPath();
        ctx.ellipse(0, 0, fw * 0.095, fw * 0.065, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = '#ff6b9d';
        ctx.beginPath();
        ctx.moveTo(-fw * 0.08, -fw * 0.04);
        ctx.lineTo(fw * 0.08, -fw * 0.04);
        ctx.lineTo(0, fw * 0.06);
        ctx.closePath();
        ctx.fill();
      }

      // 3 crisp whiskers on each side
      ctx.strokeStyle = isKitty ? '#27272a' : 'rgba(255,255,255,0.92)';
      ctx.lineWidth = Math.max(1.6, fw * 0.018);
      ctx.lineCap = 'round';
      for (const dir of [-1, 1]) {
        for (const angle of [-0.18, 0.02, 0.22]) {
          ctx.beginPath();
          ctx.moveTo(dir * fw * 0.24, fw * 0.02 + angle * fw * 0.22);
          ctx.lineTo(dir * fw * 0.62, fw * 0.02 + angle * fw * 0.56);
          ctx.stroke();
        }
      }
      ctx.restore();
    } else if (maskId === 'bunny') {
      drawBlush(ctx, leftCheek.x, leftCheek.y, fw * 0.17);
      drawBlush(ctx, rightCheek.x, rightCheek.y, fw * 0.17);

      // Tall fluffy bunny ears
      ctx.save();
      ctx.translate(forehead.x, forehead.y);
      ctx.rotate(face.roll);
      for (const dir of [-1, 1]) {
        ctx.save();
        ctx.translate(dir * fw * 0.26, -fw * 0.12);
        ctx.rotate(dir * 0.16);
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#f9a8d4';
        ctx.lineWidth = Math.max(2, fw * 0.024);
        ctx.beginPath();
        ctx.ellipse(0, -fw * 0.34, fw * 0.14, fw * 0.38, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ffc2dd';
        ctx.beginPath();
        ctx.ellipse(0, -fw * 0.32, fw * 0.075, fw * 0.25, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      // Tiny pink bunny nose
      ctx.fillStyle = '#ff6b9d';
      ctx.beginPath();
      ctx.ellipse(nose.x, nose.y, fw * 0.075, fw * 0.055, face.roll, 0, Math.PI * 2);
      ctx.fill();
    } else if (maskId === 'heart-glasses') {
      ctx.save();
      ctx.translate(eyeCenter.x, eyeCenter.y);
      ctx.rotate(face.roll);

      const lensSize = eyeDist * 0.78;
      const offset = eyeDist * 0.52;

      // Bridge
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(2.5, eyeDist * 0.07);
      ctx.beginPath();
      ctx.moveTo(-offset * 0.38, -lensSize * 0.05);
      ctx.quadraticCurveTo(0, -lensSize * 0.22, offset * 0.38, -lensSize * 0.05);
      ctx.stroke();

      for (const dir of [-1, 1]) {
        const lx = dir * offset;
        drawHeartPath(ctx, lx, lensSize * 0.06, lensSize);
        ctx.fillStyle = 'rgba(255, 45, 130, 0.58)';
        ctx.fill();
        ctx.lineWidth = Math.max(2.5, eyeDist * 0.08);
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();

        // Glossy lens highlight
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.beginPath();
        ctx.ellipse(lx - lensSize * 0.18, -lensSize * 0.14, lensSize * 0.14, lensSize * 0.07, -0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (maskId === 'hip-sunglasses') {
      ctx.save();
      ctx.translate(eyeCenter.x, eyeCenter.y);
      ctx.rotate(face.roll);

      const lensW = eyeDist * 0.86;
      const lensH = eyeDist * 0.54;
      const offset = eyeDist * 0.54;

      // Top frame bar
      ctx.fillStyle = '#09090b';
      ctx.fillRect(-offset - lensW * 0.52, -lensH * 0.52, (offset + lensW * 0.52) * 2, lensH * 0.22);

      for (const dir of [-1, 1]) {
        const lx = dir * offset - lensW / 2;
        const ly = -lensH * 0.45;
        ctx.beginPath();
        ctx.roundRect(lx, ly, lensW, lensH, [6, 6, lensH * 0.42, lensH * 0.42]);
        const grad = ctx.createLinearGradient(lx, ly, lx + lensW, ly + lensH);
        grad.addColorStop(0, 'rgba(15, 23, 42, 0.94)');
        grad.addColorStop(1, 'rgba(30, 41, 59, 0.86)');
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.lineWidth = Math.max(2, eyeDist * 0.055);
        ctx.strokeStyle = '#18181b';
        ctx.stroke();

        // Diagonal glossy glare stripe
        ctx.save();
        ctx.clip();
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.beginPath();
        ctx.moveTo(lx + lensW * 0.15, ly);
        ctx.lineTo(lx + lensW * 0.42, ly);
        ctx.lineTo(lx + lensW * 0.18, ly + lensH);
        ctx.lineTo(lx - lensW * 0.05, ly + lensH);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    } else if (maskId === 'minion-goggles') {
      ctx.save();
      ctx.translate(eyeCenter.x, eyeCenter.y);
      ctx.rotate(face.roll);

      const r = eyeDist * 0.48;
      // Strap
      ctx.fillStyle = '#18181b';
      ctx.fillRect(-fw * 0.56, -r * 0.26, fw * 1.12, r * 0.52);

      for (const dir of [-1, 1]) {
        const gx = dir * eyeDist * 0.5;
        // Transparent glass inside so real eyes shine through!
        ctx.beginPath();
        ctx.arc(gx, 0, r * 0.86, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(186, 230, 253, 0.24)';
        ctx.fill();

        // Metallic silver rim
        ctx.beginPath();
        ctx.arc(gx, 0, r * 0.86, 0, Math.PI * 2);
        ctx.lineWidth = Math.max(4, r * 0.28);
        ctx.strokeStyle = '#cbd5e1';
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(gx, 0, r, 0, Math.PI * 2);
        ctx.lineWidth = Math.max(1.5, r * 0.08);
        ctx.strokeStyle = '#475569';
        ctx.stroke();
      }
      ctx.restore();
    } else if (maskId === 'crown') {
      drawBlush(ctx, leftCheek.x, leftCheek.y, fw * 0.16, 'rgba(255, 130, 175, 0.34)');
      drawBlush(ctx, rightCheek.x, rightCheek.y, fw * 0.16, 'rgba(255, 130, 175, 0.34)');

      ctx.save();
      ctx.translate(forehead.x, forehead.y - fw * 0.08);
      ctx.rotate(face.roll);

      const cw = fw * 0.72;
      const ch = fw * 0.44;
      const grad = ctx.createLinearGradient(0, -ch, 0, 0);
      grad.addColorStop(0, '#fef08a');
      grad.addColorStop(0.5, '#facc15');
      grad.addColorStop(1, '#d97706');

      ctx.fillStyle = grad;
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = Math.max(1.8, fw * 0.022);
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-cw * 0.46, 0);
      ctx.lineTo(-cw * 0.54, -ch * 0.82);
      ctx.lineTo(-cw * 0.22, -ch * 0.42);
      ctx.lineTo(0, -ch);
      ctx.lineTo(cw * 0.22, -ch * 0.42);
      ctx.lineTo(cw * 0.54, -ch * 0.82);
      ctx.lineTo(cw * 0.46, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Jewels on crown
      const gems = [
        { x: 0, y: -ch * 0.32, r: fw * 0.05, c: '#ec4899' },
        { x: -cw * 0.26, y: -ch * 0.22, r: fw * 0.038, c: '#22d3ee' },
        { x: cw * 0.26, y: -ch * 0.22, r: fw * 0.038, c: '#22d3ee' },
      ];
      for (const g of gems) {
        ctx.fillStyle = g.c;
        ctx.beginPath();
        ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1, fw * 0.01);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();
  }
}
