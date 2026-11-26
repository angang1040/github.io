// 共通ユーティリティ（音・描画ヘルパー・数学・座標変換）
window.LabUtils = (function () {
  let audioCtx = null;
  let soundEnabled = true;

  function setSoundEnabled(v) {
    soundEnabled = !!v;
  }

  function isSoundEnabled() {
    return soundEnabled;
  }

  function playTone(freq, duration = 0.1, type = "sine", gainVal = 0.08) {
    if (!soundEnabled) return;
    try {
      if (!audioCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        audioCtx = new Ctx();
      }
      if (audioCtx.state === "suspended") audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(gainVal, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch (_) {
      // オーディオ制限時は無視
    }
  }

  const sfx = {
    click() {
      playTone(540, 0.055, "triangle", 0.06);
    },
    snap() {
      playTone(320, 0.06, "sine", 0.08);
      setTimeout(() => playTone(640, 0.09, "triangle", 0.07), 40);
    },
    repel() {
      playTone(220, 0.12, "sawtooth", 0.04);
    },
    crack() {
      playTone(420, 0.05, "square", 0.05);
      setTimeout(() => playTone(180, 0.12, "triangle", 0.07), 35);
    },
    powerOn() {
      playTone(440, 0.08, "sine", 0.07);
      setTimeout(() => playTone(660, 0.12, "sine", 0.07), 65);
    },
    powerOff() {
      playTone(440, 0.08, "sine", 0.06);
      setTimeout(() => playTone(290, 0.12, "sine", 0.06), 65);
    },
    correct() {
      playTone(523.25, 0.1, "sine", 0.08);
      setTimeout(() => playTone(659.25, 0.1, "sine", 0.08), 85);
      setTimeout(() => playTone(783.99, 0.18, "sine", 0.09), 170);
    },
    wrong() {
      playTone(260, 0.14, "sawtooth", 0.05);
      setTimeout(() => playTone(210, 0.2, "sawtooth", 0.05), 110);
    },
  };

  function getCanvasPos(canvas, evt) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (evt.clientX - rect.left) * scaleX,
      y: (evt.clientY - rect.top) * scaleY,
    };
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpAngle(current, target, t) {
    let diff = target - current;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return current + diff * t;
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  // 棒磁石を描画（angle=0 のとき左がN、右がS）
  function drawBarMagnet(ctx, x, y, w, h, angle, opts = {}) {
    const {
      label = "",
      highlight = false,
      nOnLeft = true,
      alpha = 1,
      showMicro = false,
    } = opts;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(angle);

    // 影
    ctx.shadowColor = highlight ? "rgba(79,70,229,0.35)" : "rgba(15,23,42,0.22)";
    ctx.shadowBlur = highlight ? 18 : 12;
    ctx.shadowOffsetY = 4;

    const hw = w / 2;
    const hh = h / 2;
    const r = Math.min(9, h * 0.22);

    // クリップで角丸
    roundRectPath(ctx, -hw, -hh, w, h, r);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.shadowColor = "transparent";

    ctx.save();
    roundRectPath(ctx, -hw, -hh, w, h, r);
    ctx.clip();

    const leftGrad = ctx.createLinearGradient(0, -hh, 0, hh);
    const rightGrad = ctx.createLinearGradient(0, -hh, 0, hh);

    if (nOnLeft) {
      leftGrad.addColorStop(0, "#f87171");
      leftGrad.addColorStop(0.5, "#ef4444");
      leftGrad.addColorStop(1, "#b91c1c");
      rightGrad.addColorStop(0, "#60a5fa");
      rightGrad.addColorStop(0.5, "#2563eb");
      rightGrad.addColorStop(1, "#1d4ed8");
    } else {
      leftGrad.addColorStop(0, "#60a5fa");
      leftGrad.addColorStop(0.5, "#2563eb");
      leftGrad.addColorStop(1, "#1d4ed8");
      rightGrad.addColorStop(0, "#f87171");
      rightGrad.addColorStop(0.5, "#ef4444");
      rightGrad.addColorStop(1, "#b91c1c");
    }

    ctx.fillStyle = leftGrad;
    ctx.fillRect(-hw, -hh, hw, h);
    ctx.fillStyle = rightGrad;
    ctx.fillRect(0, -hh, hw, h);

    // 上部ハイライト光沢
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    ctx.fillRect(-hw, -hh, w, h * 0.28);

    // 中央の区切り線
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -hh);
    ctx.lineTo(0, hh);
    ctx.stroke();

    // 分子磁石モード（割る実験用）
    if (showMicro) {
      const cols = Math.max(2, Math.floor(w / 26));
      const rows = 2;
      const cw = (w - 14) / cols;
      const ch = (h - 10) / rows;
      for (let rIdx = 0; rIdx < rows; rIdx++) {
        for (let cIdx = 0; cIdx < cols; cIdx++) {
          const mx = -hw + 7 + cw * (cIdx + 0.5);
          const my = -hh + 5 + ch * (rIdx + 0.5);
          const mw = Math.min(18, cw - 5);
          const mh = Math.min(11, ch - 4);
          ctx.fillStyle = "rgba(255,255,255,0.88)";
          roundRectPath(ctx, mx - mw / 2, my - mh / 2, mw, mh, 3);
          ctx.fill();
          ctx.fillStyle = nOnLeft ? "#ef4444" : "#2563eb";
          ctx.fillRect(mx - mw / 2 + 1, my - mh / 2 + 1, mw / 2 - 1, mh - 2);
          ctx.fillStyle = nOnLeft ? "#2563eb" : "#ef4444";
          ctx.fillRect(mx, my - mh / 2 + 1, mw / 2 - 1, mh - 2);
        }
      }
    }

    ctx.restore();

    // 外枠
    roundRectPath(ctx, -hw, -hh, w, h, r);
    ctx.lineWidth = highlight ? 3 : 2;
    ctx.strokeStyle = highlight ? "#facc15" : "rgba(15,23,42,0.35)";
    ctx.stroke();

    // N / S ラベル（回転しても読みやすく正立表示）
    if (!showMicro) {
      ctx.fillStyle = "#ffffff";
      ctx.font = `900 ${Math.max(13, Math.min(22, h * 0.52))}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      ctx.save();
      ctx.translate(-hw * 0.54, 0);
      ctx.rotate(-angle);
      ctx.fillText(nOnLeft ? "N" : "S", 0, 1);
      ctx.restore();

      ctx.save();
      ctx.translate(hw * 0.54, 0);
      ctx.rotate(-angle);
      ctx.fillText(nOnLeft ? "S" : "N", 0, 1);
      ctx.restore();
    }

    ctx.restore();

    // 磁石名バッジ（A/Bなど：回転しても常に正立で上に表示）
    if (label) {
      ctx.save();
      ctx.globalAlpha = alpha;
      const badgeY = y - Math.max(h / 2, Math.abs(Math.sin(angle)) * (w / 2)) - 14;
      ctx.fillStyle = "rgba(15,23,42,0.78)";
      roundRectPath(ctx, x - 13, badgeY - 9, 26, 18, 6);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.font = "800 11px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, x, badgeY);
      ctx.restore();
    }
  }

  // 方位磁針を描画（needleAngle=0 が右(+x), -Math.PI/2 が上(北)）
  function drawCompass(ctx, x, y, radius, needleAngle, opts = {}) {
    const {
      showDirections = true,
      highlight = false,
      label = "",
      subtle = false,
    } = opts;

    ctx.save();
    ctx.translate(x, y);

    if (!subtle) {
      ctx.shadowColor = highlight ? "rgba(79,70,229,0.35)" : "rgba(15,23,42,0.18)";
      ctx.shadowBlur = highlight ? 14 : 8;
      ctx.shadowOffsetY = 2;
    }

    // 外枠
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fillStyle = subtle ? "rgba(255,255,255,0.88)" : "#ffffff";
    ctx.fill();
    ctx.shadowColor = "transparent";

    ctx.lineWidth = highlight ? 3 : subtle ? 1.4 : 2.5;
    ctx.strokeStyle = highlight ? "#4f46e5" : subtle ? "#94a3b8" : "#334155";
    ctx.stroke();

    // 目盛り
    if (!subtle && radius >= 24) {
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 1;
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        const r1 = radius - 3;
        const r2 = i % 3 === 0 ? radius - 8 : radius - 5;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
        ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
        ctx.stroke();
      }
    }

    // 東西南北の文字
    if (showDirections && radius >= 26) {
      const f = Math.max(9, Math.round(radius * 0.25));
      ctx.font = `800 ${f}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const d = radius - f * 0.9;
      ctx.fillStyle = "#dc2626";
      ctx.fillText("北", 0, -d);
      ctx.fillStyle = "#64748b";
      ctx.fillText("南", 0, d);
      ctx.fillText("東", d, 0);
      ctx.fillText("西", -d, 0);
    }

    // 針（赤＝N極が needleAngle の向き）
    ctx.save();
    ctx.rotate(needleAngle);
    const len = radius * (subtle ? 0.78 : 0.72);
    const wid = Math.max(3, radius * 0.18);

    // N極（赤）
    ctx.beginPath();
    ctx.moveTo(len, 0);
    ctx.lineTo(0, -wid);
    ctx.lineTo(0, wid);
    ctx.closePath();
    ctx.fillStyle = "#ef4444";
    ctx.fill();

    // S極（白/薄青）
    ctx.beginPath();
    ctx.moveTo(-len, 0);
    ctx.lineTo(0, -wid);
    ctx.lineTo(0, wid);
    ctx.closePath();
    ctx.fillStyle = "#cbd5e1";
    ctx.fill();
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 0.8;
    ctx.stroke();

    // 中心ピン
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(2, radius * 0.1), 0, Math.PI * 2);
    ctx.fillStyle = "#1e293b";
    ctx.fill();
    ctx.restore();

    if (label) {
      ctx.fillStyle = "rgba(15,23,42,0.78)";
      ctx.font = "700 11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(label, 0, radius + 14);
    }

    ctx.restore();
  }

  // 矢印描画
  function drawArrow(ctx, x1, y1, x2, y2, color, width = 3, headSize = 10) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 2) return;
    const angle = Math.atan2(dy, dx);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2 - Math.cos(angle) * headSize * 0.7, y2 - Math.sin(angle) * headSize * 0.7);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(
      x2 - headSize * Math.cos(angle - Math.PI / 6),
      y2 - headSize * Math.sin(angle - Math.PI / 6)
    );
    ctx.lineTo(
      x2 - headSize * Math.cos(angle + Math.PI / 6),
      y2 - headSize * Math.sin(angle + Math.PI / 6)
    );
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 乾電池を描画（plusOnRight=true なら右が＋極）
  function drawBattery(ctx, x, y, w, h, plusOnRight = true) {
    ctx.save();
    ctx.translate(x, y);
    const hw = w / 2;
    const hh = h / 2;
    const dir = plusOnRight ? 1 : -1;

    // プラス突起
    ctx.fillStyle = "#94a3b8";
    const nubW = 7;
    const nubH = h * 0.42;
    ctx.fillRect(dir > 0 ? hw - 1 : -hw - nubW + 1, -nubH / 2, nubW, nubH);

    // 本体
    roundRectPath(ctx, -hw, -hh, w, h, 5);
    const grad = ctx.createLinearGradient(0, -hh, 0, hh);
    grad.addColorStop(0, "#1e293b");
    grad.addColorStop(0.35, "#334155");
    grad.addColorStop(1, "#0f172a");
    ctx.fillStyle = grad;
    ctx.fill();

    // プラス側の金色帯
    ctx.save();
    roundRectPath(ctx, -hw, -hh, w, h, 5);
    ctx.clip();
    const goldGrad = ctx.createLinearGradient(0, -hh, 0, hh);
    goldGrad.addColorStop(0, "#fde68a");
    goldGrad.addColorStop(0.5, "#f59e0b");
    goldGrad.addColorStop(1, "#b45309");
    ctx.fillStyle = goldGrad;
    if (plusOnRight) {
      ctx.fillRect(hw - w * 0.34, -hh, w * 0.34, h);
    } else {
      ctx.fillRect(-hw, -hh, w * 0.34, h);
    }
    ctx.restore();

    roundRectPath(ctx, -hw, -hh, w, h, 5);
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // ＋・－記号
    ctx.font = "900 14px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#78350f";
    ctx.fillText("＋", dir * (hw - w * 0.17), 1);
    ctx.fillStyle = "#f8fafc";
    ctx.fillText("－", -dir * (hw - w * 0.22), 1);

    ctx.restore();
  }

  // 背景グリッド（理科室ノート風）
  function drawLabGrid(ctx, w, h) {
    ctx.fillStyle = "#f8fbff";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
    ctx.lineWidth = 1;
    const step = 30;
    ctx.beginPath();
    for (let x = step; x < w; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = step; y < h; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();
  }

  return {
    sfx,
    setSoundEnabled,
    isSoundEnabled,
    getCanvasPos,
    lerp,
    lerpAngle,
    roundRectPath,
    drawBarMagnet,
    drawCompass,
    drawArrow,
    drawBattery,
    drawLabGrid,
  };
})();
