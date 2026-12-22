import type {
  DecorationState,
  FrameLayoutDef,
  FrameTheme,
} from '../types/booth';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawBowRibbon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  fillColor: string,
  strokeColor = '#ffffff'
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = fillColor;
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = Math.max(1.5, size * 0.08);

  // Left loop
  ctx.beginPath();
  ctx.ellipse(-size * 0.52, 0, size * 0.5, size * 0.36, -0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Right loop
  ctx.beginPath();
  ctx.ellipse(size * 0.52, 0, size * 0.5, size * 0.36, 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Center knot
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawCloud(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color = 'rgba(255,255,255,0.88)'
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(-size * 0.45, size * 0.08, size * 0.34, 0, Math.PI * 2);
  ctx.arc(-size * 0.1, -size * 0.12, size * 0.42, 0, Math.PI * 2);
  ctx.arc(size * 0.34, -size * 0.02, size * 0.36, 0, Math.PI * 2);
  ctx.arc(size * 0.56, size * 0.14, size * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFluffyMascotHead(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  variant: 'bear' | 'bunny' | 'cat'
) {
  ctx.save();
  ctx.translate(cx, cy);

  const outline = '#6b4f4b';
  const lw = Math.max(1.8, r * 0.09);
  ctx.lineWidth = lw;
  ctx.strokeStyle = outline;

  // Ears
  if (variant === 'bear') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-r * 0.72, -r * 0.68, r * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(r * 0.72, -r * 0.68, r * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (variant === 'bunny') {
    ctx.fillStyle = '#fff5d6';
    ctx.beginPath();
    ctx.ellipse(-r * 0.38, -r * 1.12, r * 0.24, r * 0.62, -0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(r * 0.38, -r * 1.12, r * 0.24, r * 0.62, 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = '#e0f2fe';
    // Pointed cat ears
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * r * 0.28, -r * 0.78);
      ctx.lineTo(dir * r * 0.85, -r * 1.18);
      ctx.lineTo(dir * r * 0.88, -r * 0.42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Head circle
  ctx.fillStyle = variant === 'bunny' ? '#fff8e1' : '#ffffff';
  ctx.beginPath();
  ctx.ellipse(0, 0, r, r * 0.88, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Blue forehead patch for cat variant
  if (variant === 'cat') {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, r - lw * 0.5, r * 0.88 - lw * 0.5, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = '#7dd3fc';
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.62, r * 1.1, r * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Rosy cheeks
  ctx.fillStyle = 'rgba(255, 138, 165, 0.55)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.52, r * 0.18, r * 0.19, r * 0.11, 0, 0, Math.PI * 2);
  ctx.ellipse(r * 0.52, r * 0.18, r * 0.19, r * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes
  ctx.fillStyle = outline;
  ctx.beginPath();
  ctx.arc(-r * 0.32, -r * 0.04, r * 0.09, 0, Math.PI * 2);
  ctx.arc(r * 0.32, -r * 0.04, r * 0.09, 0, Math.PI * 2);
  ctx.fill();

  // Eye sparkles
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-r * 0.35, -r * 0.07, r * 0.032, 0, Math.PI * 2);
  ctx.arc(r * 0.29, -r * 0.07, r * 0.032, 0, Math.PI * 2);
  ctx.fill();

  // Tiny "w" mouth
  ctx.strokeStyle = outline;
  ctx.lineWidth = Math.max(1.4, r * 0.07);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-r * 0.09, r * 0.14, r * 0.09, 0.15, Math.PI - 0.1);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(r * 0.09, r * 0.14, r * 0.09, 0.1, Math.PI - 0.15);
  ctx.stroke();

  ctx.restore();
}

function drawKittyBadge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  const lw = Math.max(1.8, r * 0.085);
  ctx.strokeStyle = '#27272a';
  ctx.lineWidth = lw;
  ctx.fillStyle = '#ffffff';

  // Cat ears
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(dir * r * 0.28, -r * 0.72);
    ctx.lineTo(dir * r * 0.85, -r * 1.08);
    ctx.lineTo(dir * r * 0.94, -r * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Wide oval cat head
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.12, r * 0.82, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Signature red bow on ear
  drawBowRibbon(ctx, r * 0.62, -r * 0.62, r * 0.44, '#e11d48', '#27272a');

  // Eyes
  ctx.fillStyle = '#18181b';
  ctx.beginPath();
  ctx.ellipse(-r * 0.46, r * 0.06, r * 0.08, r * 0.11, 0, 0, Math.PI * 2);
  ctx.ellipse(r * 0.46, r * 0.06, r * 0.08, r * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();

  // Yellow oval nose
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.18, r * 0.12, r * 0.08, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Whiskers
  ctx.strokeStyle = '#27272a';
  ctx.lineWidth = Math.max(1.3, r * 0.06);
  for (const dir of [-1, 1]) {
    for (const dy of [-0.08, 0.08, 0.24]) {
      ctx.beginPath();
      ctx.moveTo(dir * r * 0.86, r * dy);
      ctx.lineTo(dir * r * 1.24, r * (dy + (dy - 0.08) * 0.35));
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawMinionGoggles(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  strapWidth: number
) {
  ctx.save();
  ctx.translate(cx, cy);

  // Dark goggle strap across the frame
  ctx.fillStyle = '#18181b';
  ctx.fillRect(-strapWidth / 2, -r * 0.34, strapWidth, r * 0.68);

  // Two silver goggles
  for (const dir of [-1, 1]) {
    const gx = dir * r * 0.86;
    // Outer metallic ring
    ctx.beginPath();
    ctx.arc(gx, 0, r * 0.92, 0, Math.PI * 2);
    ctx.fillStyle = '#cbd5e1';
    ctx.fill();
    ctx.lineWidth = Math.max(2, r * 0.14);
    ctx.strokeStyle = '#64748b';
    ctx.stroke();

    // Inner eye white
    ctx.beginPath();
    ctx.arc(gx, 0, r * 0.64, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    // Brown iris + black pupil
    ctx.beginPath();
    ctx.arc(gx - dir * r * 0.06, 0, r * 0.28, 0, Math.PI * 2);
    ctx.fillStyle = '#78350f';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(gx - dir * r * 0.06, 0, r * 0.14, 0, Math.PI * 2);
    ctx.fillStyle = '#09090b';
    ctx.fill();
    // Eye highlight
    ctx.beginPath();
    ctx.arc(gx - dir * r * 0.14, -r * 0.1, r * 0.07, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  }

  ctx.restore();
}

function drawFireworkBurst(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.5, radius * 0.05);
  ctx.lineCap = 'round';

  const rays = 14;
  for (let i = 0; i < rays; i++) {
    const angle = (i / rays) * Math.PI * 2;
    const inner = radius * 0.22;
    const outer = i % 2 === 0 ? radius : radius * 0.72;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
    ctx.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(Math.cos(angle) * (outer + radius * 0.1), Math.sin(angle) * (outer + radius * 0.1), radius * 0.055, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawKuromiEarHood(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#181024';
  ctx.strokeStyle = '#c084fc';
  ctx.lineWidth = Math.max(1.8, r * 0.08);

  // Pointed jester ears
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(dir * r * 0.15, -r * 0.3);
    ctx.quadraticCurveTo(dir * r * 0.9, -r * 1.15, dir * r * 1.18, -r * 0.85);
    ctx.quadraticCurveTo(dir * r * 0.95, -r * 0.3, dir * r * 0.55, r * 0.25);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Lavender pom-pom tip
    ctx.beginPath();
    ctx.arc(dir * r * 1.2, -r * 0.84, r * 0.18, 0, Math.PI * 2);
    ctx.fillStyle = '#e879f9';
    ctx.fill();
    ctx.fillStyle = '#181024';
  }

  // Hood dome
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.65, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hot-pink skull-heart center mark
  ctx.fillStyle = '#f472b6';
  ctx.beginPath();
  ctx.arc(0, -r * 0.04, r * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#181024';
  ctx.beginPath();
  ctx.arc(-r * 0.08, -r * 0.04, r * 0.05, 0, Math.PI * 2);
  ctx.arc(r * 0.08, -r * 0.04, r * 0.05, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawCinnamoPuppyBadge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = Math.max(1.8, r * 0.08);

  // Big floppy ears
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(dir * r * 1.12, r * 0.06, r * 0.62, r * 0.32, dir * 0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Round white head
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.82, r * 0.68, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Sky-blue eyes & pink cheeks
  ctx.fillStyle = '#0284c7';
  ctx.beginPath();
  ctx.arc(-r * 0.3, r * 0.02, r * 0.085, 0, Math.PI * 2);
  ctx.arc(r * 0.3, r * 0.02, r * 0.085, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(251, 113, 133, 0.45)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.48, r * 0.16, r * 0.15, r * 0.09, 0, 0, Math.PI * 2);
  ctx.ellipse(r * 0.48, r * 0.16, r * 0.15, r * 0.09, 0, 0, Math.PI * 2);
  ctx.fill();

  // Blue ribbon on ear
  drawBowRibbon(ctx, -r * 0.72, -r * 0.42, r * 0.32, '#38bdf8', '#ffffff');
  ctx.restore();
}

export function drawThemeBackgroundLayer(
  ctx: CanvasRenderingContext2D,
  theme: FrameTheme,
  width: number,
  height: number
) {
  ctx.save();

  switch (theme.pattern) {
    case 'gradient':
    case 'neon':
    case 'fest-night': {
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, theme.bgPrimary);
      grad.addColorStop(1, theme.bgSecondary);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
      break;
    }

    case 'chiikawa': {
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, '#fff9eb');
      grad.addColorStop(0.55, '#fff0f5');
      grad.addColorStop(1, '#e8f7ff');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Soft pastel polka dots
      const gap = Math.round(width * 0.085);
      const colors = ['rgba(255,182,193,0.28)', 'rgba(186,230,253,0.34)', 'rgba(253,230,138,0.34)'];
      let cIdx = 0;
      for (let y = gap * 0.4; y < height; y += gap) {
        for (let x = gap * 0.4; x < width; x += gap) {
          ctx.fillStyle = colors[cIdx++ % colors.length];
          ctx.beginPath();
          ctx.arc(x + ((Math.floor(y / gap) % 2) * gap) / 2, y, Math.max(4, width * 0.012), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }

    case 'kitty': {
      ctx.fillStyle = '#fff5f7';
      ctx.fillRect(0, 0, width, height);
      // Red/pink gingham check stripes
      const cell = Math.round(width * 0.055);
      ctx.fillStyle = 'rgba(255, 182, 198, 0.32)';
      for (let x = 0; x < width; x += cell * 2) {
        ctx.fillRect(x, 0, cell, height);
      }
      for (let y = 0; y < height; y += cell * 2) {
        ctx.fillRect(0, y, width, cell);
      }
      break;
    }

    case 'melody': {
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, '#ffe4f1');
      grad.addColorStop(1, '#ffc4e1');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Scalloped white lace border along edges
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      const r = Math.max(8, width * 0.022);
      for (let x = r; x < width; x += r * 1.8) {
        ctx.beginPath();
        ctx.arc(x, 0, r, 0, Math.PI);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x, height, r, Math.PI, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'cinnamo': {
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, '#cfefff');
      grad.addColorStop(0.5, '#e6f7ff');
      grad.addColorStop(1, '#bae6fd');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Background clouds
      drawCloud(ctx, width * 0.14, height * 0.04, width * 0.12);
      drawCloud(ctx, width * 0.86, height * 0.05, width * 0.13);
      drawCloud(ctx, width * 0.12, height * 0.94, width * 0.15);
      drawCloud(ctx, width * 0.88, height * 0.93, width * 0.15);
      break;
    }

    case 'kuromi': {
      ctx.fillStyle = '#170d26';
      ctx.fillRect(0, 0, width, height);
      // Gothic lavender checker
      const cell = Math.round(width * 0.072);
      ctx.fillStyle = 'rgba(139, 92, 246, 0.16)';
      for (let y = 0; y < height; y += cell) {
        for (let x = 0; x < width; x += cell) {
          if ((Math.floor(x / cell) + Math.floor(y / cell)) % 2 === 0) {
            ctx.fillRect(x, y, cell, cell);
          }
        }
      }
      break;
    }

    case 'minions': {
      // Bright minion yellow body
      ctx.fillStyle = '#ffe135';
      ctx.fillRect(0, 0, width, height);

      // Classic blue denim overalls footer area
      const denimTop = width > height * 1.4 ? height * 0.74 : height * 0.84;
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(0, denimTop, width, height - denimTop);

      // Denim overall straps along left/right edges
      ctx.fillStyle = '#1e40af';
      const strapW = width * 0.045;
      ctx.fillRect(0, height * 0.72, strapW, height * 0.15);
      ctx.fillRect(width - strapW, height * 0.72, strapW, height * 0.15);

      // Yellow overall stitch line
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = Math.max(2, width * 0.004);
      ctx.setLineDash([width * 0.018, width * 0.012]);
      ctx.beginPath();
      ctx.moveTo(0, denimTop + height * 0.008);
      ctx.lineTo(width, denimTop + height * 0.008);
      ctx.stroke();
      ctx.setLineDash([]);

      // Overall buttons
      for (const bx of [width * 0.08, width * 0.92]) {
        ctx.beginPath();
        ctx.arc(bx, denimTop + height * 0.028, width * 0.022, 0, Math.PI * 2);
        ctx.fillStyle = '#0f172a';
        ctx.fill();
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = Math.max(1.5, width * 0.004);
        ctx.stroke();
      }
      break;
    }

    case 'fest-day': {
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, '#e0f2fe');
      grad.addColorStop(0.55, '#fffbeb');
      grad.addColorStop(1, '#fce7f3');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Colorful confetti speckles
      const confettiColors = ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#ec4899', '#8b5cf6'];
      for (let i = 0; i < 42; i++) {
        const cx = ((i * 197) % 100) / 100 * width;
        const cy = ((i * 313) % 100) / 100 * height;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate((i * 0.7) % Math.PI);
        ctx.fillStyle = confettiColors[i % confettiColors.length];
        ctx.globalAlpha = 0.35;
        ctx.fillRect(-width * 0.01, -width * 0.004, width * 0.02, width * 0.008);
        ctx.restore();
      }
      break;
    }

    case 'fest-varsity': {
      ctx.fillStyle = '#143d2c';
      ctx.fillRect(0, 0, width, height);

      // Double varsity trim border (cream + gold)
      const inset1 = width * 0.016;
      const inset2 = width * 0.03;
      ctx.strokeStyle = '#faf3e0';
      ctx.lineWidth = Math.max(3, width * 0.008);
      drawRoundedRect(ctx, inset1, inset1, width - inset1 * 2, height - inset1 * 2, 16);
      ctx.stroke();

      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = Math.max(2, width * 0.004);
      drawRoundedRect(ctx, inset2, inset2, width - inset2 * 2, height - inset2 * 2, 12);
      ctx.stroke();
      break;
    }

    case 'fest-chalk': {
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, '#1e3f32');
      grad.addColorStop(1, '#152d24');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Chalk dashed outer margin
      const m = width * 0.025;
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = Math.max(2, width * 0.004);
      ctx.setLineDash([width * 0.02, width * 0.015]);
      drawRoundedRect(ctx, m, m, width - m * 2, height - m * 2, 14);
      ctx.stroke();
      ctx.setLineDash([]);

      // Wooden chalk tray at very bottom
      ctx.fillStyle = '#854d0e';
      ctx.fillRect(0, height - height * 0.014, width, height * 0.014);
      break;
    }

    default: {
      ctx.fillStyle = theme.bgPrimary;
      ctx.fillRect(0, 0, width, height);
      break;
    }
  }

  // Classic pattern overlays
  if (theme.pattern === 'dots') {
    ctx.fillStyle = theme.bgSecondary;
    const gap = Math.round(width * 0.055);
    const radius = Math.max(4, Math.round(width * 0.011));
    for (let y = gap / 2; y < height; y += gap) {
      for (let x = gap / 2; x < width; x += gap) {
        const offsetX = Math.floor(y / gap) % 2 === 0 ? 0 : gap / 2;
        ctx.beginPath();
        ctx.arc(x + offsetX, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (theme.pattern === 'checker') {
    const cell = Math.round(width * 0.065);
    ctx.fillStyle = theme.bgSecondary;
    for (let y = 0; y < height; y += cell) {
      for (let x = 0; x < width; x += cell) {
        if ((Math.floor(x / cell) + Math.floor(y / cell)) % 2 === 0) {
          ctx.fillRect(x, y, cell, cell);
        }
      }
    }
  } else if (theme.pattern === 'y2k') {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#f8fafc');
    grad.addColorStop(0.5, '#cbd5e1');
    grad.addColorStop(1, '#e2e8f0');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = 'rgba(79, 70, 229, 0.16)';
    ctx.lineWidth = Math.max(1, width * 0.002);
    const step = Math.round(width * 0.055);
    for (let x = 0; x <= width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y <= height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  } else if (theme.pattern === 'film') {
    ctx.fillStyle = '#080706';
    const holeW = Math.round(width * 0.028);
    const holeH = Math.round(width * 0.042);
    const stepY = Math.round(width * 0.072);
    const padX = Math.round(width * 0.012);
    for (let y = 18; y < height - 18; y += stepY) {
      drawRoundedRect(ctx, padX, y, holeW, holeH, 4);
      ctx.fill();
      drawRoundedRect(ctx, width - padX - holeW, y, holeW, holeH, 4);
      ctx.fill();
    }
  } else if (theme.pattern === 'hearts') {
    ctx.font = `${Math.round(width * 0.036)}px sans-serif`;
    ctx.fillStyle = 'rgba(255, 77, 141, 0.22)';
    const step = Math.round(width * 0.12);
    for (let y = step * 0.5; y < height; y += step) {
      for (let x = step * 0.35; x < width; x += step) {
        ctx.fillText('♥', x + (Math.floor(y / step) % 2 ? step * 0.45 : 0), y);
      }
    }
  } else if (theme.pattern === 'stars' || theme.pattern === 'fest-night') {
    ctx.font = `${Math.round(width * 0.03)}px sans-serif`;
    ctx.fillStyle = 'rgba(254, 240, 138, 0.28)';
    const step = Math.round(width * 0.13);
    for (let y = step * 0.5; y < height; y += step) {
      for (let x = step * 0.35; x < width; x += step) {
        const offset = Math.floor(y / step) % 2 ? step * 0.5 : 0;
        ctx.fillText((Math.floor(x + y) % 2 === 0 ? '✦' : '★'), x + offset, y);
      }
    }
  } else if (theme.pattern === 'neon') {
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.45)';
    ctx.lineWidth = Math.max(3, width * 0.006);
    const inset = Math.round(width * 0.02);
    drawRoundedRect(ctx, inset, inset, width - inset * 2, height - inset * 2, 22);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draws cute character/festival corner illustrations that sit gracefully
 * over the frame margins (after photos are drawn, before user stickers).
 */
export function drawThemeForegroundLayer(
  ctx: CanvasRenderingContext2D,
  layout: FrameLayoutDef,
  theme: FrameTheme,
  scale: number
) {
  const width = Math.round(layout.width * scale);
  const height = Math.round(layout.height * scale);
  const isStrip = layout.id === 'strip-1x4';
  const unit = Math.min(width, height) * 0.068;

  ctx.save();

  if (theme.pattern === 'chiikawa') {
    // 3 cute fluffy mascot heads peeking around the footer & top corner
    drawFluffyMascotHead(ctx, width * 0.14, height * 0.925, unit * 0.62, 'bear');
    drawFluffyMascotHead(ctx, width * 0.86, height * 0.925, unit * 0.62, 'cat');
    drawFluffyMascotHead(ctx, width * 0.87, height * 0.045, unit * 0.46, 'bunny');

    // Cute sparkles & flowers
    ctx.font = `${Math.round(unit * 0.55)}px sans-serif`;
    ctx.fillStyle = '#ff8fab';
    ctx.fillText('✿', width * 0.05, height * 0.045);
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('✦', width * 0.13, height * 0.036);
    ctx.fillText('✦', width * 0.9, height * 0.855);
  } else if (theme.pattern === 'kitty') {
    drawKittyBadge(ctx, width * 0.14, height * 0.925, unit * 0.56);
    drawBowRibbon(ctx, width * 0.88, height * 0.042, unit * 0.58, '#e11d48', '#ffffff');
    drawBowRibbon(ctx, width * 0.87, height * 0.92, unit * 0.54, '#e11d48', '#ffffff');
    ctx.font = `${Math.round(unit * 0.55)}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
    ctx.fillText('🍎', width * 0.04, height * 0.048);
  } else if (theme.pattern === 'melody') {
    drawBowRibbon(ctx, width * 0.13, height * 0.042, unit * 0.54, '#ff4d94', '#ffffff');
    drawBowRibbon(ctx, width * 0.87, height * 0.925, unit * 0.56, '#ff4d94', '#ffffff');
    drawFluffyMascotHead(ctx, width * 0.14, height * 0.925, unit * 0.54, 'bunny');
    ctx.font = `${Math.round(unit * 0.55)}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
    ctx.fillText('🍓', width * 0.86, height * 0.048);
    ctx.fillText('💕', width * 0.04, height * 0.845);
  } else if (theme.pattern === 'cinnamo') {
    drawCinnamoPuppyBadge(ctx, width * 0.16, height * 0.925, unit * 0.56);
    drawCinnamoPuppyBadge(ctx, width * 0.84, height * 0.925, unit * 0.48);
    drawBowRibbon(ctx, width * 0.5, height * 0.03, unit * 0.48, '#38bdf8', '#ffffff');
  } else if (theme.pattern === 'kuromi') {
    drawKuromiEarHood(ctx, width * 0.15, height * 0.925, unit * 0.58);
    drawKuromiEarHood(ctx, width * 0.85, height * 0.925, unit * 0.58);
    ctx.font = `900 ${Math.round(unit * 0.52)}px sans-serif`;
    ctx.fillStyle = '#f472b6';
    ctx.fillText('♥', width * 0.05, height * 0.045);
    ctx.fillStyle = '#c084fc';
    ctx.fillText('★', width * 0.9, height * 0.045);
  } else if (theme.pattern === 'minions') {
    // Iconic silver goggles centered at top header!
    drawMinionGoggles(ctx, width / 2, height * 0.025, unit * 0.42, width);
    ctx.font = `${Math.round(unit * 0.6)}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
    ctx.fillText('🍌', width * 0.06, height * 0.945);
    ctx.fillText('🍌', width * 0.86, height * 0.945);
  } else if (theme.pattern === 'fest-day') {
    // Festive colorful triangular bunting garland across top!
    const flags = isStrip ? 8 : 12;
    const flagColors = ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#ec4899', '#8b5cf6'];
    const segW = width / flags;
    const stringY = height * 0.012;

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = Math.max(1.5, scale * 3);
    ctx.beginPath();
    ctx.moveTo(0, stringY);
    ctx.quadraticCurveTo(width / 2, stringY + unit * 0.34, width, stringY);
    ctx.stroke();

    for (let i = 0; i < flags; i++) {
      const x1 = i * segW + segW * 0.08;
      const x2 = (i + 1) * segW - segW * 0.08;
      const xm = (x1 + x2) / 2;
      const t = (i + 0.5) / flags;
      const curveY = stringY + 4 * t * (1 - t) * (unit * 0.34);
      ctx.fillStyle = flagColors[i % flagColors.length];
      ctx.beginPath();
      ctx.moveTo(x1, curveY);
      ctx.lineTo(x2, curveY);
      ctx.lineTo(xm, curveY + unit * 0.52);
      ctx.closePath();
      ctx.fill();
    }

    ctx.font = `${Math.round(unit * 0.62)}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
    ctx.fillText('🎈', width * 0.05, height * 0.94);
    ctx.fillText('🎉', width * 0.86, height * 0.94);
  } else if (theme.pattern === 'fest-night') {
    // Colorful fireworks in corners!
    drawFireworkBurst(ctx, width * 0.12, height * 0.04, unit * 0.55, '#fbbf24');
    drawFireworkBurst(ctx, width * 0.88, height * 0.04, unit * 0.55, '#f472b6');
    drawFireworkBurst(ctx, width * 0.13, height * 0.92, unit * 0.64, '#22d3ee');
    drawFireworkBurst(ctx, width * 0.87, height * 0.92, unit * 0.64, '#a78bfa');
  } else if (theme.pattern === 'fest-varsity') {
    // Top collegiate ribbon header
    ctx.fillStyle = '#f59e0b';
    ctx.font = `900 ${Math.round(unit * 0.36)}px "Outfit", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★  EST. 2026  ·  CAMPUS EDITION  ★', width / 2, height * 0.024);

    // Shield badges at bottom corners
    for (const bx of [width * 0.11, width * 0.89]) {
      ctx.fillStyle = '#f59e0b';
      ctx.font = `${Math.round(unit * 0.52)}px sans-serif`;
      ctx.fillText('★', bx, height * 0.92);
    }
  } else if (theme.pattern === 'fest-chalk') {
    // Chalk doodles around borders
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = `700 ${Math.round(unit * 0.44)}px "Gaegu", sans-serif`;
    ctx.fillText('♡ ♫ ☆', width * 0.05, height * 0.032);
    ctx.textAlign = 'right';
    ctx.fillText('✎ SCHOOL DAY', width * 0.95, height * 0.032);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fde68a';
    ctx.fillText('★ BEST FRIENDS', width * 0.05, height * 0.96);
  }

  ctx.restore();
}

/**
 * Renders the selected Brand Logo & Caption & Date in the footer zone.
 */
export function drawBrandFooter(
  ctx: CanvasRenderingContext2D,
  layout: FrameLayoutDef,
  theme: FrameTheme,
  decoration: DecorationState,
  dateLabel: string,
  scale: number,
  customLogoImage?: HTMLImageElement | null
) {
  const width = Math.round(layout.width * scale);
  const isStrip = layout.id === 'strip-1x4';
  const caption = (decoration.caption || '4CUT LIFE').trim();
  const cx = (layout.footerX ?? layout.width / 2) * scale;
  const maxZoneW = (layout.footerMaxWidth ?? layout.width * 0.72) * scale;
  const fScale = layout.footerScale ?? (isStrip ? 0.76 : 1);
  const cy = layout.captionY * scale;
  const dy = layout.dateY * scale;
  const baseFont = 52 * fScale * scale;

  const fitFontSize = (
    text: string,
    startSize: number,
    weightAndFamily: string,
    maxW: number
  ) => {
    let size = Math.round(startSize);
    const minSize = Math.max(12, Math.round(16 * scale));
    ctx.font = `${weightAndFamily.replace('{SIZE}', String(size))}`;
    while (ctx.measureText(text).width > maxW && size > minSize) {
      size = Math.max(minSize, size - Math.max(2, Math.round(2 * scale)));
      ctx.font = `${weightAndFamily.replace('{SIZE}', String(size))}`;
    }
    return size;
  };

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  switch (decoration.brandLogoId) {
    case 'custom-image': {
      if (customLogoImage && customLogoImage.naturalWidth > 0) {
        const useCircle = decoration.customLogoCircleBadge;
        const mode = decoration.customLogoLayoutMode || 'emblem-text';

        const drawEmblem = (ex: number, ey: number, boxSize: number) => {
          ctx.save();
          if (useCircle) {
            const radius = boxSize / 2;
            ctx.beginPath();
            ctx.arc(ex, ey, radius, 0, Math.PI * 2);
            ctx.fillStyle = '#ffffff';
            ctx.fill();
            ctx.save();
            ctx.beginPath();
            ctx.arc(ex, ey, radius * 0.92, 0, Math.PI * 2);
            ctx.clip();
            const innerMax = boxSize * 0.84;
            const ratio = Math.min(
              innerMax / customLogoImage.naturalWidth,
              innerMax / customLogoImage.naturalHeight
            );
            const dw = customLogoImage.naturalWidth * ratio;
            const dh = customLogoImage.naturalHeight * ratio;
            ctx.drawImage(customLogoImage, ex - dw / 2, ey - dh / 2, dw, dh);
            ctx.restore();
            ctx.beginPath();
            ctx.arc(ex, ey, radius, 0, Math.PI * 2);
            ctx.strokeStyle = theme.accent;
            ctx.lineWidth = Math.max(1.8, 3 * scale);
            ctx.stroke();
          } else {
            const ratio = Math.min(
              boxSize / customLogoImage.naturalWidth,
              boxSize / customLogoImage.naturalHeight
            );
            const dw = customLogoImage.naturalWidth * ratio;
            const dh = customLogoImage.naturalHeight * ratio;
            ctx.drawImage(customLogoImage, ex - dw / 2, ey - dh / 2, dw, dh);
          }
          ctx.restore();
        };

        if (mode === 'emblem-text' && caption.length > 0) {
          const isNarrowSidebar = layout.id === 'diary-sidebar';
          if (isNarrowSidebar) {
            // Stack emblem neatly above school name in sidebar layout!
            const emblemSize = 96 * scale;
            drawEmblem(cx, cy - emblemSize * 0.62, emblemSize);
            fitFontSize(caption, baseFont * 0.88, '900 {SIZE}px "Noto Sans KR", "Outfit", sans-serif', maxZoneW);
            ctx.fillStyle = theme.textColor;
            ctx.fillText(caption, cx, cy + emblemSize * 0.34);
          } else {
            const emblemSize = Math.round(82 * fScale * scale);
            const gap = Math.round(18 * fScale * scale);
            const maxTextW = Math.max(60 * scale, maxZoneW - emblemSize - gap);

            fitFontSize(caption, baseFont * 0.92, '900 {SIZE}px "Noto Sans KR", "Outfit", sans-serif', maxTextW);
            const textW = ctx.measureText(caption).width;
            const totalW = emblemSize + gap + textW;
            const startX = cx - totalW / 2;

            drawEmblem(startX + emblemSize / 2, cy, emblemSize);

            ctx.fillStyle = theme.textColor;
            ctx.textAlign = 'left';
            ctx.fillText(caption, startX + emblemSize + gap, cy + 1 * scale);
            ctx.textAlign = 'center';
          }
        } else if (useCircle) {
          const emblemSize = Math.round(112 * fScale * scale);
          drawEmblem(cx, cy, emblemSize);
        } else {
          const maxH = Math.round(108 * fScale * scale);
          const maxW = maxZoneW * 0.88;
          const ratio = Math.min(
            maxW / customLogoImage.naturalWidth,
            maxH / customLogoImage.naturalHeight
          );
          const drawW = customLogoImage.naturalWidth * ratio;
          const drawH = customLogoImage.naturalHeight * ratio;
          ctx.drawImage(customLogoImage, cx - drawW / 2, cy - drawH / 2, drawW, drawH);
        }
      } else {
        fitFontSize(caption, baseFont, '900 {SIZE}px "Outfit", "Noto Sans KR", sans-serif', maxZoneW);
        ctx.fillStyle = theme.textColor;
        ctx.fillText(caption, cx, cy);
      }
      break;
    }

    case '4cut-classic': {
      const iconSize = baseFont * 0.82;
      const gap = baseFont * 0.3;
      fitFontSize(caption, baseFont, '900 {SIZE}px "Outfit", "Noto Sans KR", sans-serif', maxZoneW - iconSize - gap);
      const textW = ctx.measureText(caption).width;
      const totalW = iconSize + gap + textW;
      const startX = cx - totalW / 2;

      const cell = iconSize * 0.43;
      const pad = iconSize * 0.14;
      ctx.fillStyle = theme.accent;
      drawRoundedRect(ctx, startX, cy - iconSize / 2, cell, cell, 3 * scale);
      ctx.fill();
      drawRoundedRect(ctx, startX + cell + pad, cy - iconSize / 2, cell, cell, 3 * scale);
      ctx.fill();
      drawRoundedRect(ctx, startX, cy - iconSize / 2 + cell + pad, cell, cell, 3 * scale);
      ctx.fill();
      drawRoundedRect(ctx, startX + cell + pad, cy - iconSize / 2 + cell + pad, cell, cell, 3 * scale);
      ctx.fill();

      ctx.fillStyle = theme.textColor;
      ctx.textAlign = 'left';
      ctx.fillText(caption, startX + iconSize + gap, cy + 1 * scale);
      ctx.textAlign = 'center';
      break;
    }

    case 'life4cut-style': {
      fitFontSize(caption, baseFont * 0.88, '900 {SIZE}px "Noto Sans KR", "Outfit", sans-serif', maxZoneW - baseFont * 0.8);
      const textW = ctx.measureText(caption).width;
      const boxW = Math.min(maxZoneW, textW + baseFont * 1.1);
      const boxH = baseFont * 1.32;
      drawRoundedRect(ctx, cx - boxW / 2, cy - boxH / 2, boxW, boxH, boxH / 2);
      ctx.strokeStyle = theme.textColor;
      ctx.lineWidth = Math.max(2, 3.5 * scale);
      ctx.stroke();

      ctx.fillStyle = theme.textColor;
      ctx.fillText(caption, cx, cy + 1 * scale);
      break;
    }

    case 'photoism-style': {
      const spaced = caption.toUpperCase().split('').join(' ');
      fitFontSize(spaced, baseFont * 0.72, '800 {SIZE}px "Outfit", "Noto Sans KR", sans-serif', maxZoneW);
      ctx.fillStyle = theme.textColor;
      ctx.fillText(spaced, cx, cy - baseFont * 0.24);

      const barW = Math.min(maxZoneW * 0.62, baseFont * 5.2);
      const barH = baseFont * 0.36;
      const startX = cx - barW / 2;
      const barY = cy + baseFont * 0.18;
      ctx.fillStyle = theme.textColor;
      const pattern = [2, 1, 3, 1, 1, 2, 4, 1, 2, 1, 3, 2, 1, 2, 1, 3, 1, 2];
      let x = startX;
      const unitW = barW / 44;
      pattern.forEach((p, idx) => {
        if (idx % 2 === 0) {
          ctx.fillRect(x, barY, p * unitW, barH);
        }
        x += p * unitW * 1.3;
      });
      break;
    }

    case 'harufilm-style': {
      fitFontSize(caption, baseFont * 1.05, '700 italic {SIZE}px "Outfit", "Noto Sans KR", sans-serif', maxZoneW);
      ctx.fillStyle = theme.textColor;
      ctx.fillText(caption, cx, cy);
      const lineW = Math.min(maxZoneW * 0.5, baseFont * 2.2);
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = Math.max(2, 3 * scale);
      ctx.beginPath();
      ctx.moveTo(cx - lineW / 2, cy + baseFont * 0.56);
      ctx.lineTo(cx + lineW / 2, cy + baseFont * 0.56);
      ctx.stroke();
      break;
    }

    case 'street-pop': {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.035);
      const label = `★ ${caption.toUpperCase()} ★`;
      fitFontSize(label, baseFont * 0.85, '900 {SIZE}px "Outfit", "Noto Sans KR", sans-serif', maxZoneW - baseFont * 0.5);
      const tw = ctx.measureText(label).width;
      const bw = Math.min(maxZoneW, tw + baseFont * 0.85);
      const bh = baseFont * 1.3;
      ctx.fillStyle = theme.accent;
      drawRoundedRect(ctx, -bw / 2, -bh / 2, bw, bh, 10 * scale);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(label, 0, 2 * scale);
      ctx.restore();
      break;
    }

    case 'school-fest': {
      const label = `✦ ${caption} ✦`;
      fitFontSize(label, baseFont * 0.82, '900 {SIZE}px "Noto Sans KR", "Outfit", sans-serif', maxZoneW - baseFont * 0.5);
      const tw = ctx.measureText(label).width;
      const bw = Math.min(maxZoneW, tw + baseFont * 0.9);
      const bh = baseFont * 1.32;
      ctx.fillStyle = theme.accent;
      drawRoundedRect(ctx, cx - bw / 2, cy - bh / 2, bw, bh, bh / 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(2, 3 * scale);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(label, cx, cy + 1 * scale);
      break;
    }

    case 'cute-cloud': {
      fitFontSize(caption, baseFont * 1.12, '700 {SIZE}px "Gaegu", "Noto Sans KR", cursive', maxZoneW - baseFont * 0.5);
      const tw = ctx.measureText(caption).width;
      const bw = Math.min(maxZoneW, tw + baseFont * 0.9);
      const bh = baseFont * 1.3;
      ctx.fillStyle = 'rgba(255,255,255,0.82)';
      drawRoundedRect(ctx, cx - bw / 2, cy - bh / 2, bw, bh, bh / 2);
      ctx.fill();
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = Math.max(2, 3 * scale);
      ctx.stroke();
      ctx.fillStyle = theme.textColor;
      ctx.fillText(caption, cx, cy + 2 * scale);
      break;
    }

    case 'sweet-ribbon': {
      drawBowRibbon(ctx, cx, cy - baseFont * 0.62, baseFont * 0.56, theme.accent, '#ffffff');
      fitFontSize(caption, baseFont * 0.84, '900 {SIZE}px "Outfit", "Noto Sans KR", sans-serif', maxZoneW);
      ctx.fillStyle = theme.textColor;
      ctx.fillText(caption, cx, cy + baseFont * 0.24);
      break;
    }

    case 'banana-pop': {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(0.025);
      fitFontSize(caption, baseFont * 0.88, '900 {SIZE}px "Outfit", "Noto Sans KR", sans-serif', maxZoneW - baseFont * 0.5);
      const tw = ctx.measureText(caption).width;
      const bw = Math.min(maxZoneW, tw + baseFont * 0.9);
      const bh = baseFont * 1.28;
      ctx.fillStyle = '#fde047';
      drawRoundedRect(ctx, -bw / 2, -bh / 2, bw, bh, 14 * scale);
      ctx.fill();
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = Math.max(2.5, 4 * scale);
      ctx.stroke();
      ctx.fillStyle = '#111827';
      ctx.fillText(caption, 0, 2 * scale);
      ctx.restore();
      break;
    }

    case 'none':
    default: {
      fitFontSize(caption, baseFont, '900 {SIZE}px "Outfit", "Noto Sans KR", sans-serif', maxZoneW);
      ctx.fillStyle = theme.textColor;
      ctx.fillText(caption, cx, cy);
      break;
    }
  }

  // Date stamp
  if (decoration.showDate) {
    const dateFontSize = Math.round(27 * fScale * scale);
    ctx.font = `700 ${dateFontSize}px "Outfit", "Noto Sans KR", sans-serif`;
    ctx.fillStyle = theme.subTextColor;
    ctx.fillText(dateLabel, cx, dy);
  }

  ctx.restore();
}
