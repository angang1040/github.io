// Tab 3: 電磁石の仕組み（3D螺旋コイル・電流アニメーション・クリップ物理・4方位磁針・実験きろく）
window.ElectromagnetLab = (function () {
  const U = window.LabUtils;
  const canvas = document.getElementById("canvas-electromagnet");
  const ctx = canvas.getContext("2d");

  const powerBtn = document.getElementById("em-power-btn");
  const powerLabel = document.getElementById("em-power-label");
  const statusBadge = document.getElementById("em-status-badge");
  const clipCountEl = document.getElementById("em-clip-count");
  const polesTextEl = document.getElementById("em-poles-text");
  const explainTextEl = document.getElementById("em-explain-text");
  const logListEl = document.getElementById("em-log-list");

  let active = false;
  let time = 0;

  const state = {
    powerOn: true,
    batteryMode: "1",       // "1" | "2-series" | "3-series" | "2-parallel"
    turns: 100,             // 50 | 100 | 200
    core: "iron",           // "iron" | "air" | "aluminum" | "copper"
    batteryPlusRight: true, // true: 右が＋極(コイル内を右→左へ), false: 左が＋極(左→右へ)
    windingSign: 1,         // +1 or -1
    showField: true,
    showHand: true,
    logs: [],
  };

  // コイル幾何情報
  const coil = {
    cx: 420,
    cy: 235,
    w: 248,
    ry: 42,
  };

  // 周囲の4つの方位磁針
  const compasses = [
    { x: 168, y: 235, angle: -Math.PI / 2, pos: "左" },
    { x: 672, y: 235, angle: -Math.PI / 2, pos: "右" },
    { x: 420, y: 332, angle: -Math.PI / 2, pos: "下" },
  ];

  // クリップ36個の物理状態
  const MAX_CLIPS = 36;
  const clips = [];
  for (let i = 0; i < MAX_CLIPS; i++) {
    const row = Math.floor(i / 18);
    const col = i % 18;
    const homeX = 195 + col * 26 + (row % 2) * 10 + (Math.random() - 0.5) * 8;
    const homeY = 418 + row * 17 + (Math.random() - 0.5) * 5;
    const side = i % 2 === 0 ? -1 : 1; // 左極か右極へ吸い付く
    const chainIdx = Math.floor(i / 2); // 0..17
    const colOffset = (chainIdx % 3 - 1) * 15;
    const rowDepth = Math.floor(chainIdx / 3);
    clips.push({
      x: homeX,
      y: homeY,
      vx: 0,
      vy: 0,
      homeX,
      homeY,
      angle: (Math.random() - 0.5) * 0.9,
      homeAngle: (Math.random() - 0.5) * 1.4,
      side,
      attachX: coil.cx + side * (coil.w / 2 + 12) + colOffset * 0.8,
      attachY: coil.cy + 30 + rowDepth * 22 + (chainIdx % 3) * 4,
      attached: false,
    });
  }

  function getPhysics() {
    let currentFactor = 1.0;
    let batLabel = "電池1個";
    if (state.batteryMode === "2-series") {
      currentFactor = 1.9;
      batLabel = "電池2個(直列)";
    } else if (state.batteryMode === "3-series") {
      currentFactor = 2.75;
      batLabel = "電池3個(直列)";
    } else if (state.batteryMode === "2-parallel") {
      currentFactor = 1.0;
      batLabel = "電池2個(並列)";
    }

    const turnsFactor = state.turns === 50 ? 0.5 : state.turns === 200 ? 2.0 : 1.0;
    const isIron = state.core === "iron";
    const coreFactor = isIron ? 8.0 : 1.0;
    const coreLabel =
      state.core === "iron"
        ? "鉄しん"
        : state.core === "air"
        ? "しん無し"
        : state.core === "aluminum"
        ? "アルミ棒"
        : "銅棒";

    // travel: +1 = Left→Right, -1 = Right→Left
    const travel = state.batteryPlusRight ? -1 : 1;
    // 手前側を電流が上向きに流れるか（厳密な右手系計算）
    const frontCurrentUp = state.windingSign * travel < 0;
    const leftIsN = frontCurrentUp;

    const targetClips = state.powerOn
      ? Math.min(MAX_CLIPS, Math.max(0, Math.round(currentFactor * turnsFactor * coreFactor)))
      : 0;

    const strength = state.powerOn ? (currentFactor * turnsFactor * (isIron ? 1.0 : 0.16)) : 0;

    return {
      currentFactor,
      turnsFactor,
      isIron,
      batLabel,
      coreLabel,
      travel,
      frontCurrentUp,
      leftIsN,
      targetClips,
      strength,
    };
  }

  function updateUI() {
    const p = getPhysics();
    powerBtn.classList.toggle("on", state.powerOn);
    powerLabel.textContent = state.powerOn
      ? "スイッチ ON（電流が流れている）"
      : "スイッチ OFF（電流が止まっている）";

    clipCountEl.textContent = `${p.targetClips} 個`;

    if (!state.powerOn) {
      polesTextEl.textContent = "磁力なし（OFF）";
      statusBadge.textContent = "スイッチOFF！電流が止まると磁力が消えてクリップが落ちるよ！";
      explainTextEl.innerHTML =
        "電磁石は<strong>電流を流しているときだけ</strong>磁石になるよ（永久磁石との大きなちがい！）。";
    } else {
      polesTextEl.textContent = p.leftIsN ? "左が N極 ・ 右が S極" : "左が S極 ・ 右が N極";
      const frontArrowTxt = p.frontCurrentUp ? "下から上（⬆️）" : "上から下（⬇️）";
      const thumbTxt = p.leftIsN ? "左（N極）" : "右（N極）";
      explainTextEl.innerHTML =
        `コイルの手前を電流が<strong>${frontArrowTxt}</strong>に流れているよ。` +
        `右手の4本の指を合わせると親指は<strong>${thumbTxt}</strong>を向くよ！` +
        (state.batteryMode === "2-parallel"
          ? "<br>💡 <strong>並列つなぎ</strong>は電池2個でも電流の大きさは1個分と同じだから強さは変わらないよ！"
          : !p.isIron
          ? `<br>💡 <strong>${p.coreLabel}</strong>は磁石につかないので、電磁石は強くならないよ！`
          : "");
      statusBadge.textContent = `⚡ ${p.batLabel}・${state.turns}回・${p.coreLabel} → クリップ ${p.targetClips}個 つり上げ！`;
    }
  }

  function renderLogs() {
    if (state.logs.length === 0) {
      logListEl.innerHTML =
        '<div class="log-empty">条件を変えて「この結果をきろく」を押すと、クリップの数をグラフで比べられるよ！</div>';
      return;
    }
    logListEl.innerHTML = state.logs
      .map((item) => {
        const pct = Math.min(100, Math.round((item.clips / MAX_CLIPS) * 100));
        return `
          <div class="log-item">
            <span>${item.label}</span>
            <div class="log-bar-track">
              <div class="log-bar-fill" style="width: ${pct}%"></div>
            </div>
            <span class="log-val">${item.clips} 個</span>
          </div>`;
      })
      .join("");
  }

  function drawBatteryArea(p) {
    const topY = 66;
    const xLeft = coil.cx - coil.w / 2;
    const xRight = coil.cx + coil.w / 2;

    // 導線（電池からコイル両端へ）
    ctx.save();
    ctx.strokeStyle = "#92400e";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // 左リード線
    ctx.beginPath();
    ctx.moveTo(xLeft, coil.cy - coil.ry);
    ctx.lineTo(xLeft, topY);
    ctx.lineTo(310, topY);
    ctx.stroke();

    // 右リード線
    ctx.beginPath();
    ctx.moveTo(xRight, coil.cy - coil.ry);
    ctx.lineTo(xRight, topY);
    ctx.lineTo(530, topY);
    ctx.stroke();

    // スイッチ（左上角付近）
    const swX = xLeft;
    const swY = 128;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(swX - 10, swY - 22, 20, 44);
    ctx.fillStyle = "#334155";
    ctx.beginPath();
    ctx.arc(swX, swY - 18, 5, 0, Math.PI * 2);
    ctx.arc(swX, swY + 18, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = state.powerOn ? "#10b981" : "#ef4444";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(swX, swY + 18);
    if (state.powerOn) {
      ctx.lineTo(swX, swY - 18);
    } else {
      ctx.lineTo(swX - 20, swY - 12);
    }
    ctx.stroke();
    ctx.fillStyle = state.powerOn ? "#059669" : "#dc2626";
    ctx.font = "800 11px sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(state.powerOn ? "スイッチON" : "スイッチOFF", swX - 16, swY + 3);

    // 電池の描画（直列 / 並列を正確に図示！）
    const plusRight = state.batteryPlusRight;
    if (state.batteryMode === "2-parallel") {
      // 並列つなぎ：上下2段に並べて両端をまとめる
      const y1 = topY - 18;
      const y2 = topY + 18;
      ctx.strokeStyle = "#92400e";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(310, topY);
      ctx.lineTo(345, topY);
      ctx.moveTo(345, y1);
      ctx.lineTo(345, y2);
      ctx.moveTo(345, y1);
      ctx.lineTo(495, y1);
      ctx.moveTo(345, y2);
      ctx.lineTo(495, y2);
      ctx.moveTo(495, y1);
      ctx.lineTo(495, y2);
      ctx.moveTo(495, topY);
      ctx.lineTo(530, topY);
      ctx.stroke();
      U.drawBattery(ctx, 420, y1, 74, 24, plusRight);
      U.drawBattery(ctx, 420, y2, 74, 24, plusRight);
    } else {
      const count = state.batteryMode === "3-series" ? 3 : state.batteryMode === "2-series" ? 2 : 1;
      ctx.strokeStyle = "#92400e";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(310, topY);
      ctx.lineTo(530, topY);
      ctx.stroke();

      const bw = count === 3 ? 62 : 76;
      const gap = 8;
      const totalW = count * bw + (count - 1) * gap;
      const startX = 420 - totalW / 2 + bw / 2;
      for (let i = 0; i < count; i++) {
        U.drawBattery(ctx, startX + i * (bw + gap), topY, bw, 28, plusRight);
      }
    }

    // 電流の向き（＋極から出ていく矢印：カードに被らないよう内側配置）
    if (state.powerOn) {
      const outX = plusRight ? xRight - 18 : xLeft + 18;
      U.drawArrow(ctx, outX, 95, outX, 145, "#f59e0b", 4, 10);
      ctx.fillStyle = "#b45309";
      ctx.font = "800 11px sans-serif";
      ctx.textAlign = plusRight ? "right" : "left";
      ctx.fillText("電流 (＋→－)", plusRight ? outX - 10 : outX + 10, 122);
    }

    ctx.restore();
  }

  // 電磁石の磁力線（ONのとき）
  function drawElectromagnetField(p) {
    if (!state.powerOn || !state.showField) return;
    const xL = coil.cx - coil.w / 2 - 14;
    const xR = coil.cx + coil.w / 2 + 14;
    const cy = coil.cy;
    const loops = p.isIron ? [68, 105, 145] : [64];
    const alphaBase = Math.min(0.65, 0.25 + p.strength * 0.16);

    ctx.save();
    for (const h of loops) {
      for (const sign of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(xL, cy);
        ctx.bezierCurveTo(xL - 90, cy + sign * h * 1.15, xR + 90, cy + sign * h * 1.15, xR, cy);
        ctx.strokeStyle = `rgba(99, 102, 241, ${alphaBase})`;
        ctx.lineWidth = p.isIron ? 2 : 1.4;
        ctx.stroke();

        // 動くN→Sの矢印（t=0..1, leftIsN なら左→右、そうでなければ右→左）
        const speed = 0.28 + p.currentFactor * 0.12;
        for (let k = 0; k < 2; k++) {
          let t = (time * speed + k * 0.5) % 1;
          if (!p.leftIsN) t = 1 - t;
          const u = 1 - t;
          // 3次ベジェ曲線上の点と接線
          const p0x = xL, p0y = cy;
          const p1x = xL - 90, p1y = cy + sign * h * 1.15;
          const p2x = xR + 90, p2y = cy + sign * h * 1.15;
          const p3x = xR, p3y = cy;

          const px = u * u * u * p0x + 3 * u * u * t * p1x + 3 * u * t * t * p2x + t * t * t * p3x;
          const py = u * u * u * p0y + 3 * u * u * t * p1y + 3 * u * t * t * p2y + t * t * t * p3y;

          let tx = 3 * u * u * (p1x - p0x) + 6 * u * t * (p2x - p1x) + 3 * t * t * (p3x - p2x);
          let ty = 3 * u * u * (p1y - p0y) + 6 * u * t * (p2y - p1y) + 3 * t * t * (p3y - p2y);
          if (!p.leftIsN) {
            tx = -tx;
            ty = -ty;
          }
          const ang = Math.atan2(ty, tx);

          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(ang);
          ctx.fillStyle = "rgba(239, 68, 68, 0.85)";
          ctx.beginPath();
          ctx.moveTo(6, 0);
          ctx.lineTo(-4, -4);
          ctx.lineTo(-2, 0);
          ctx.lineTo(-4, 4);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
    }
    ctx.restore();
  }

  // 3D螺旋コイル（背面 → 芯 → 前面 の順に描く！）
  function drawCoilAndCore(p) {
    const visualTurns = state.turns === 50 ? 6 : state.turns === 100 ? 10 : 16;
    const xStart = coil.cx - coil.w / 2;
    const xEnd = coil.cx + coil.w / 2;
    const samples = visualTurns * 28;

    function getHelixPt(u) {
      const phase = u * visualTurns * Math.PI * 2;
      return {
        x: xStart + u * (xEnd - xStart),
        y: coil.cy - coil.ry * Math.cos(phase),
        z: state.windingSign * Math.sin(phase),
      };
    }

    function drawHelixLayer(wantFront) {
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineWidth = state.turns === 200 ? 4.5 : 6;
      ctx.strokeStyle = wantFront ? "#d97706" : "#78350f";

      let drawing = false;
      for (let i = 0; i <= samples; i++) {
        const u = i / samples;
        const pt = getHelixPt(u);
        const match = wantFront ? pt.z >= 0 : pt.z < 0;
        if (match) {
          if (!drawing) {
            ctx.beginPath();
            ctx.moveTo(pt.x, pt.y);
            drawing = true;
          } else {
            ctx.lineTo(pt.x, pt.y);
          }
        } else if (drawing) {
          ctx.stroke();
          drawing = false;
        }
      }
      if (drawing) ctx.stroke();

      // 前面のハイライト線
      if (wantFront) {
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = "#fde68a";
        drawing = false;
        for (let i = 0; i <= samples; i++) {
          const pt = getHelixPt(i / samples);
          if (pt.z >= 0.1) {
            if (!drawing) {
              ctx.beginPath();
              ctx.moveTo(pt.x, pt.y);
              drawing = true;
            } else {
              ctx.lineTo(pt.x, pt.y);
            }
          } else if (drawing) {
            ctx.stroke();
            drawing = false;
          }
        }
        if (drawing) ctx.stroke();
      }
      ctx.restore();
    }

    // 1. コイル背面を描く
    drawHelixLayer(false);

    // 2. コイルの中のしん（鉄・アルミ・銅・空気）
    const coreW = coil.w + 54;
    const coreH = 54;
    const coreX = coil.cx - coreW / 2;
    const coreY = coil.cy - coreH / 2;

    if (state.core === "air") {
      // 透明ストロー（空気のみ）
      ctx.save();
      U.roundRectPath(ctx, coreX + 18, coreY + 4, coreW - 36, coreH - 8, 10);
      ctx.fillStyle = "rgba(226, 232, 240, 0.35)";
      ctx.fill();
      ctx.strokeStyle = "#94a3b8";
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#64748b";
      ctx.font = "800 13px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("空気（しん無し）", coil.cx, coil.cy);
      ctx.restore();
    } else {
      ctx.save();
      const grad = ctx.createLinearGradient(0, coreY, 0, coreY + coreH);
      if (state.core === "iron") {
        grad.addColorStop(0, "#94a3b8");
        grad.addColorStop(0.45, "#64748b");
        grad.addColorStop(1, "#334155");
      } else if (state.core === "aluminum") {
        grad.addColorStop(0, "#f8fafc");
        grad.addColorStop(0.5, "#cbd5e1");
        grad.addColorStop(1, "#94a3b8");
      } else {
        grad.addColorStop(0, "#fdba74");
        grad.addColorStop(0.5, "#c2410c");
        grad.addColorStop(1, "#7c2d12");
      }
      U.roundRectPath(ctx, coreX, coreY, coreW, coreH, 10);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = "rgba(15,23,42,0.45)";
      ctx.lineWidth = 2;
      ctx.stroke();

      // ONのとき、鉄しんが磁化している光沢オーラ
      if (state.powerOn && state.core === "iron") {
        const leftColor = p.leftIsN ? "rgba(239,68,68,0.45)" : "rgba(37,99,235,0.45)";
        const rightColor = p.leftIsN ? "rgba(37,99,235,0.45)" : "rgba(239,68,68,0.45)";
        const gMag = ctx.createLinearGradient(coreX, 0, coreX + coreW, 0);
        gMag.addColorStop(0, leftColor);
        gMag.addColorStop(0.5, "rgba(255,255,255,0)");
        gMag.addColorStop(1, rightColor);
        U.roundRectPath(ctx, coreX, coreY, coreW, coreH, 10);
        ctx.fillStyle = gMag;
        ctx.fill();
      }
      ctx.restore();
    }

    // 3. コイル前面を描く
    drawHelixLayer(true);

    // 4. 前面を流れるキラキラ電流ドット（実際に物理方向へ動く！）
    if (state.powerOn) {
      const dotCount = visualTurns * 2;
      const speed = (0.14 + p.currentFactor * 0.08) * p.travel;
      for (let i = 0; i < dotCount; i++) {
        let u = (i / dotCount + time * speed) % 1;
        if (u < 0) u += 1;
        const pt = getHelixPt(u);
        if (pt.z < 0) continue; // 前面のみ表示

        ctx.save();
        ctx.fillStyle = "#fef08a";
        ctx.strokeStyle = "#b45309";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // コイル手前の電流方向をわかりやすく示す大きな矢印
      const arrowY1 = p.frontCurrentUp ? coil.cy + 26 : coil.cy - 26;
      const arrowY2 = p.frontCurrentUp ? coil.cy - 26 : coil.cy + 26;
      U.drawArrow(ctx, coil.cx, arrowY1, coil.cx, arrowY2, "#fef08a", 6, 13);
      U.drawArrow(ctx, coil.cx, arrowY1, coil.cx, arrowY2, "#ea580c", 3, 10);

      // 左右のN極・S極バッジ
      const leftPole = p.leftIsN ? "N" : "S";
      const rightPole = p.leftIsN ? "S" : "N";
      const drawPoleBadge = (x, pole) => {
        ctx.save();
        ctx.fillStyle = pole === "N" ? "#ef4444" : "#2563eb";
        ctx.shadowColor = "rgba(0,0,0,0.22)";
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(x, coil.cy, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowColor = "transparent";
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = "#fff";
        ctx.font = "900 18px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(pole, x, coil.cy + 1);
        ctx.restore();
      };
      drawPoleBadge(coreX + 12, leftPole);
      drawPoleBadge(coreX + coreW - 12, rightPole);
    }

    // 右手ルールカード（右上）
    if (state.showHand) {
      ctx.save();
      U.roundRectPath(ctx, 608, 22, 214, 114, 14);
      ctx.fillStyle = "rgba(255, 251, 235, 0.96)";
      ctx.fill();
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = "#92400e";
      ctx.font = "900 13px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("👍 右手の法則（コイル版）", 620, 44);

      ctx.fillStyle = "#451a03";
      ctx.font = "700 11.5px sans-serif";
      if (state.powerOn) {
        ctx.fillText(`4本の指：手前を${p.frontCurrentUp ? "上へ ⬆️" : "下へ ⬇️"}`, 620, 70);
        ctx.fillStyle = "#dc2626";
        ctx.font = "900 12.5px sans-serif";
        ctx.fillText(`親指の向き：${p.leftIsN ? "⬅️ 左が N極！" : "右が N極！ ➡️"}`, 620, 96);
        ctx.fillStyle = "#78350f";
        ctx.font = "700 11px sans-serif";
        ctx.fillText(`巻き数：${state.turns}回 / ${p.coreLabel}`, 620, 120);
      } else {
        ctx.fillText("スイッチがOFFなので", 620, 74);
        ctx.fillText("N極もS極もできていないよ！", 620, 96);
      }
      ctx.restore();
    }
  }

  function updateAndDrawCompasses(dt, p) {
    const nX = p.leftIsN ? coil.cx - coil.w / 2 - 14 : coil.cx + coil.w / 2 + 14;
    const sX = p.leftIsN ? coil.cx + coil.w / 2 + 14 : coil.cx - coil.w / 2 - 14;
    const py = coil.cy;

    for (const c of compasses) {
      let targetAngle = -Math.PI / 2; // 地球の磁力（北＝上）
      if (state.powerOn) {
        // N極から湧き出し・S極へ吸い込み
        let dx = c.x - nX;
        let dy = c.y - py;
        let r2 = dx * dx + dy * dy + 400;
        let inv = 1 / (r2 * Math.sqrt(r2));
        let bx = dx * inv;
        let by = dy * inv;

        dx = c.x - sX;
        dy = c.y - py;
        r2 = dx * dx + dy * dy + 400;
        inv = 1 / (r2 * Math.sqrt(r2));
        bx -= dx * inv;
        by -= dy * inv;

        const scale = p.strength * 2.6e6;
        bx *= scale;
        by = by * scale - 0.35; // 弱い地磁気を加味
        targetAngle = Math.atan2(by, bx);
      }
      c.angle = U.lerpAngle(c.angle, targetAngle, Math.min(1, dt * 10));
      U.drawCompass(ctx, c.x, c.y, 26, c.angle, {
        showDirections: false,
        label: `方位磁針(${c.pos})`,
      });
    }
  }

  function drawClip(ctx, x, y, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(0, -6, 4.5, Math.PI, 0);
    ctx.lineTo(4.5, 7);
    ctx.arc(0, 7, 4.5, 0, Math.PI);
    ctx.lineTo(-4.5, -4);
    ctx.arc(0, -4, 2.5, Math.PI, 0);
    ctx.lineTo(2.5, 5);
    ctx.stroke();
    ctx.restore();
  }

  function updateAndDrawClips(dt, p) {
    // クリップトレイ（下部ステータスバッジと重ならない位置に配置）
    ctx.save();
    U.roundRectPath(ctx, 160, 388, 520, 68, 16);
    ctx.fillStyle = "rgba(226, 232, 240, 0.72)";
    ctx.fill();
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#64748b";
    ctx.font = "700 11px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("📎 鉄クリップのトレイ", 176, 406);
    ctx.restore();

    for (let i = 0; i < clips.length; i++) {
      const cl = clips[i];
      const shouldAttach = i < p.targetClips;
      if (shouldAttach) {
        cl.attached = true;
        const sway = Math.sin(time * 4 + i * 0.7) * 1.5;
        cl.x = U.lerp(cl.x, cl.attachX + sway, Math.min(1, dt * 8));
        cl.y = U.lerp(cl.y, cl.attachY, Math.min(1, dt * 8));
        cl.angle = U.lerp(cl.angle, sway * 0.05, Math.min(1, dt * 10));
        cl.vy = 0;
      } else {
        cl.attached = false;
        // 重力でトレイへ落下
        if (cl.y < cl.homeY - 2) {
          cl.vy += 980 * dt;
          cl.y += cl.vy * dt;
          cl.x = U.lerp(cl.x, cl.homeX, Math.min(1, dt * 4));
          if (cl.y >= cl.homeY) {
            cl.y = cl.homeY;
            cl.vy = -cl.vy * 0.25;
            if (Math.abs(cl.vy) < 25) cl.vy = 0;
          }
        } else {
          cl.x = U.lerp(cl.x, cl.homeX, Math.min(1, dt * 8));
          cl.y = U.lerp(cl.y, cl.homeY, Math.min(1, dt * 8));
        }
        cl.angle = U.lerp(cl.angle, cl.homeAngle, Math.min(1, dt * 6));
      }
      drawClip(ctx, cl.x, cl.y, cl.angle);
    }
  }

  function update(dt) {
    if (!active) return;
    time += dt;
    const p = getPhysics();

    U.drawLabGrid(ctx, canvas.width, canvas.height);
    drawElectromagnetField(p);
    drawBatteryArea(p);
    updateAndDrawCompasses(dt, p);
    drawCoilAndCore(p);
    updateAndDrawClips(dt, p);
  }

  // イベントハンドラ
  powerBtn.addEventListener("click", () => {
    state.powerOn = !state.powerOn;
    updateUI();
    if (state.powerOn) U.sfx.powerOn();
    else U.sfx.powerOff();
  });

  document.querySelectorAll("[data-em-bat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.batteryMode = btn.dataset.emBat;
      document.querySelectorAll("[data-em-bat]").forEach((b) => b.classList.toggle("active", b === btn));
      updateUI();
      U.sfx.click();
    });
  });

  document.querySelectorAll("[data-em-turns]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.turns = Number(btn.dataset.emTurns);
      document.querySelectorAll("[data-em-turns]").forEach((b) => b.classList.toggle("active", b === btn));
      updateUI();
      U.sfx.click();
    });
  });

  document.querySelectorAll("[data-em-core]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.core = btn.dataset.emCore;
      document.querySelectorAll("[data-em-core]").forEach((b) => b.classList.toggle("active", b === btn));
      updateUI();
      U.sfx.click();
    });
  });

  document.getElementById("em-flip-battery").addEventListener("click", () => {
    state.batteryPlusRight = !state.batteryPlusRight;
    updateUI();
    U.sfx.click();
  });

  document.getElementById("em-flip-winding").addEventListener("click", () => {
    state.windingSign *= -1;
    updateUI();
    U.sfx.click();
  });

  document.getElementById("em-show-field").addEventListener("change", (e) => {
    state.showField = e.target.checked;
    U.sfx.click();
  });
  document.getElementById("em-show-hand").addEventListener("change", (e) => {
    state.showHand = e.target.checked;
    U.sfx.click();
  });

  document.getElementById("em-record-btn").addEventListener("click", () => {
    const p = getPhysics();
    const label = `${state.powerOn ? "" : "[OFF] "}${p.batLabel}・${state.turns}回・${p.coreLabel}`;
    state.logs.unshift({ label, clips: p.targetClips });
    if (state.logs.length > 6) state.logs.pop();
    renderLogs();
    U.sfx.snap();
  });

  document.getElementById("em-clear-log-btn").addEventListener("click", () => {
    state.logs = [];
    renderLogs();
    U.sfx.click();
  });

  updateUI();

  return {
    setActive(v) {
      active = v;
    },
    update,
  };
})();
