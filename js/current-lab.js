// Tab 2: 電流がつくる磁界（右ねじの法則・導線の上と下・地磁気との合成）
window.CurrentLab = (function () {
  const U = window.LabUtils;
  const canvas = document.getElementById("canvas-current");
  const ctx = canvas.getContext("2d");

  const statusBadge = document.getElementById("cur-status-badge");
  const angleTextEl = document.getElementById("cur-angle-text");
  const ruleExplainEl = document.getElementById("cur-rule-explain");

  let active = false;
  let time = 0;

  const state = {
    batteries: 1,       // 0, 1, 2, 3
    currentDir: "north", // "north" (南→北) | "south" (北→南)
    compassPos: "below", // "below" (導線の下) | "above" (導線の上)
    showVectors: true,
    showRightHand: true,
    needleAngle: -Math.PI / 2, // -PI/2 = 北(上)
  };

  // 物理計算：右ねじの法則（右手系 x=東, y=北, z=上 で B ∝ I × r）
  // 南→北 (I = +y): 下(r=-z) → 西(-x), 上(r=+z) → 東(+x)
  // 北→南 (I = -y): 下(r=-z) → 東(+x), 上(r=+z) → 西(-x)
  function getMagneticResult() {
    const earthB = 1.0; // 北向き（画面上方向: -y）
    const currentB = state.batteries * 0.85; // 電池数に比例して磁界が強くなる

    // eastSign: +1 が東(右), -1 が西(左)
    let eastSign = 0;
    if (state.currentDir === "north") {
      eastSign = state.compassPos === "below" ? -1 : +1;
    } else {
      eastSign = state.compassPos === "below" ? +1 : -1;
    }

    const bx = eastSign * currentB; // +x=東, -x=西
    const by = -earthB;             // -y=北 (Canvas上向き)

    const targetAngle = Math.atan2(by, bx); // -PI/2 が真北
    const deflectRad = Math.atan2(currentB, earthB);
    const deflectDeg = Math.round((deflectRad * 180) / Math.PI);

    return {
      earthB,
      currentB,
      eastSign,
      targetAngle,
      deflectDeg,
      deflectDirText: eastSign < 0 ? "西（左）" : "東（右）",
    };
  }

  function updateReadout() {
    const res = getMagneticResult();
    if (state.batteries === 0) {
      angleTextEl.textContent = "真北（振れ 0°）";
      statusBadge.textContent = "スイッチOFF：電流が流れていないので、地球の磁力で北を向いているよ";
      ruleExplainEl.innerHTML =
        "電池を <strong>1個〜3個</strong> に切り替えて電流を流してみよう！";
    } else {
      angleTextEl.textContent = `${res.deflectDirText}に 約 ${res.deflectDeg}°`;
      const curLabel = state.currentDir === "north" ? "南→北（上向き）" : "北→南（下向き）";
      const posLabel = state.compassPos === "below" ? "導線の下" : "導線の上";
      statusBadge.textContent = `電流 ${curLabel}・${posLabel} → 赤い針（N極）は「${res.deflectDirText}」に ${res.deflectDeg}° 振れたよ！`;
      ruleExplainEl.innerHTML =
        `右手の親指を電流の向き（<strong>${state.currentDir === "north" ? "北" : "南"}</strong>）に合わせると、` +
        `<strong>${posLabel}</strong>では4本の指が<strong>${res.deflectDirText}</strong>を向くよ！` +
        (state.batteries === 3
          ? "<br>※ 電流を強くしても地球の磁力があるので、振れ角は <strong>90° にはならない</strong>よ！"
          : "");
    }
  }

  function drawTopView(res) {
    const leftW = 505;
    const h = canvas.height;

    // パネル見出し
    ctx.fillStyle = "#1e3a8a";
    U.roundRectPath(ctx, 16, 14, 240, 30, 10);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = "800 13px sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("🗺️ 真上から見た図（上が北）", 28, 29);

    // 方位マーク（右上）
    const nx = 468;
    const ny = 48;
    ctx.save();
    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(nx, ny - 18);
    ctx.lineTo(nx, ny + 18);
    ctx.moveTo(nx - 14, ny);
    ctx.lineTo(nx + 14, ny);
    ctx.stroke();
    ctx.fillStyle = "#dc2626";
    ctx.font = "900 13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("北", nx, ny - 26);
    ctx.restore();

    const wireX = 245;
    const compassY = 250;
    const compassR = 76;

    // 回路の導線（右側へ回って電池へつながる）
    const circuitRightX = 430;
    const topY = 82;
    const botY = 418;

    function drawCircuitWire(mainSegmentOnly, translucent = false) {
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      if (!mainSegmentOnly) {
        // 帰りの導線（右側のループ）
        ctx.strokeStyle = "#92400e";
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(wireX, topY);
        ctx.lineTo(circuitRightX, topY);
        ctx.lineTo(circuitRightX, botY);
        ctx.lineTo(wireX, botY);
        ctx.stroke();
      } else {
        // 方位磁針を通過する南北の導線
        ctx.globalAlpha = translucent ? 0.82 : 1;
        if (translucent) {
          ctx.shadowColor = "rgba(15,23,42,0.3)";
          ctx.shadowBlur = 8;
          ctx.shadowOffsetX = 4;
        }
        ctx.strokeStyle = "#b45309";
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(wireX, topY);
        ctx.lineTo(wireX, botY);
        ctx.stroke();
        ctx.strokeStyle = "#f59e0b";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(wireX, topY);
        ctx.lineTo(wireX, botY);
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawCurrentPulses() {
      if (state.batteries === 0) return;
      const speed = 55 + state.batteries * 35;
      const dir = state.currentDir === "north" ? -1 : 1; // -1=上(北), +1=下(南)
      const len = botY - topY;
      const count = 8;
      ctx.save();
      for (let i = 0; i < count; i++) {
        let p = ((i / count) * len + time * speed) % len;
        const y = dir < 0 ? botY - p : topY + p;

        // 発光する電流の矢印ドット
        ctx.fillStyle = "#fef08a";
        ctx.beginPath();
        ctx.arc(wireX, y, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#d97706";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // 向きを示す小三角
        ctx.fillStyle = "#b45309";
        ctx.beginPath();
        if (dir < 0) {
          ctx.moveTo(wireX, y - 4);
          ctx.lineTo(wireX - 3.5, y + 3);
          ctx.lineTo(wireX + 3.5, y + 3);
        } else {
          ctx.moveTo(wireX, y + 4);
          ctx.lineTo(wireX - 3.5, y - 3);
          ctx.lineTo(wireX + 3.5, y - 3);
        }
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // 帰りの導線を描画
    drawCircuitWire(false);

    // 電池パック（右側の導線上）
    const batCount = Math.max(1, state.batteries);
    const plusAtBottom = state.currentDir === "north";
    // 電流が南→北(上)に流れるなら、左の南北導線の下側へ＋極から送り出す！
    // 右の導線から下を通って左の導線へ入るので、右の電池は下が＋極！
    ctx.save();
    for (let i = 0; i < state.batteries; i++) {
      const by = compassY - ((state.batteries - 1) * 58) / 2 + i * 58;
      ctx.save();
      ctx.translate(circuitRightX, by);
      ctx.rotate(plusAtBottom ? Math.PI / 2 : -Math.PI / 2);
      U.drawBattery(ctx, 0, 0, 50, 26, true);
      ctx.restore();
    }
    if (state.batteries === 0) {
      // スイッチOFF表示
      ctx.fillStyle = "#f1f5f9";
      ctx.strokeStyle = "#64748b";
      ctx.lineWidth = 2;
      U.roundRectPath(ctx, circuitRightX - 30, compassY - 22, 60, 44, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#475569";
      ctx.font = "900 13px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("OFF", circuitRightX, compassY);
    }
    ctx.restore();

    // 導線と方位磁針の前後関係（ここが超重要！）
    if (state.compassPos === "above") {
      // 方位磁針が「導線の上」 → 導線を先に描き、上に方位磁針を描く
      drawCircuitWire(true, false);
      drawCurrentPulses();
      U.drawCompass(ctx, wireX, compassY, compassR, state.needleAngle, {
        showDirections: true,
      });
    } else {
      // 方位磁針が「導線の下」 → 方位磁針を先に描き、上に導線を描く
      U.drawCompass(ctx, wireX, compassY, compassR, state.needleAngle, {
        showDirections: true,
      });
      drawCircuitWire(true, true);
      drawCurrentPulses();
    }

    // 電流の向きラベル（大きく分かりやすく）
    if (state.batteries > 0) {
      const arrowY1 = state.currentDir === "north" ? 148 : 96;
      const arrowY2 = state.currentDir === "north" ? 96 : 148;
      U.drawArrow(ctx, wireX - 30, arrowY1, wireX - 30, arrowY2, "#f59e0b", 5, 13);
      ctx.fillStyle = "#b45309";
      ctx.font = "900 13px sans-serif";
      ctx.textAlign = "right";
      ctx.fillText("電流の向き", wireX - 42, 118);
      ctx.font = "700 11px sans-serif";
      ctx.fillText(state.currentDir === "north" ? "(南→北)" : "(北→南)", wireX - 42, 135);
    }

    // 力の合成ベクトル表示（地磁気＋電流磁界＝合成）
    if (state.showVectors) {
      const vecScale = 52;
      const earthLen = res.earthB * vecScale;
      const curLen = res.currentB * vecScale;
      const curDx = res.eastSign * curLen;

      // 地球の磁力（北向き・青）
      U.drawArrow(ctx, wireX, compassY, wireX, compassY - earthLen, "#2563eb", 3.5, 10);

      if (state.batteries > 0) {
        // 電流の磁界（東または西・赤）
        U.drawArrow(ctx, wireX, compassY, wireX + curDx, compassY, "#ef4444", 3.5, 10);

        // 平行四辺形の点線
        ctx.save();
        ctx.strokeStyle = "rgba(139, 92, 246, 0.55)";
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(wireX, compassY - earthLen);
        ctx.lineTo(wireX + curDx, compassY - earthLen);
        ctx.lineTo(wireX + curDx, compassY);
        ctx.stroke();
        ctx.restore();

        // 合成磁界（紫）
        U.drawArrow(ctx, wireX, compassY, wireX + curDx, compassY - earthLen, "#7c3aed", 4, 11);
      }

      // 凡例ボックス（左下）
      ctx.save();
      ctx.fillStyle = "rgba(255,255,255,0.92)";
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 1.5;
      U.roundRectPath(ctx, 16, h - 110, 210, 62, 10);
      ctx.fill();
      ctx.stroke();
      ctx.font = "700 11px sans-serif";
      ctx.textAlign = "left";
      ctx.fillStyle = "#2563eb";
      ctx.fillText("━━▶ 地球の磁力（いつも北）", 26, h - 92);
      ctx.fillStyle = "#ef4444";
      ctx.fillText("━━▶ 電流がつくる磁界", 26, h - 74);
      ctx.fillStyle = "#7c3aed";
      ctx.fillText("━━▶ 合わせた向き（針が向く）", 26, h - 56);
      ctx.restore();
    }

    // 上下位置のバッジ
    ctx.save();
    ctx.fillStyle = state.compassPos === "below" ? "#eff6ff" : "#fef3c7";
    ctx.strokeStyle = state.compassPos === "below" ? "#3b82f6" : "#f59e0b";
    ctx.lineWidth = 2;
    U.roundRectPath(ctx, 20, 210, 132, 74, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#1e293b";
    ctx.font = "800 12px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("いまの位置", 86, 232);
    ctx.fillStyle = state.compassPos === "below" ? "#1d4ed8" : "#b45309";
    ctx.font = "900 15px sans-serif";
    ctx.fillText(state.compassPos === "below" ? "導線の下" : "導線の上", 86, 256);
    ctx.restore();

    // 区切り線
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(leftW, 12);
    ctx.lineTo(leftW, h - 12);
    ctx.stroke();
  }

  // 右パネル：南から北を見た断面図（同心円の磁界＆右ねじの法則）
  function drawCrossSectionView(res) {
    const panelX = 520;
    const panelW = canvas.width - panelX - 16;
    const cx = panelX + panelW / 2;
    const cy = 248;

    // 見出し
    ctx.fillStyle = "#7c3aed";
    U.roundRectPath(ctx, panelX, 14, panelW, 30, 10);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = "800 13px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("👁️ 南から北を見た断面（右ねじの法則）", cx, 29);

    // 東西ラベル
    ctx.fillStyle = "#64748b";
    ctx.font = "800 13px sans-serif";
    ctx.fillText("← 西（左）", panelX + 46, cy);
    ctx.fillText("東（右） →", panelX + panelW - 46, cy);

    // 電流が流れているときの同心円磁界アニメーション
    // 南→北(奥へ ⊗) = 時計回り (+1), 北→南(手前へ ⊙) = 反時計回り (-1)
    const rotSign = state.currentDir === "north" ? +1 : -1;

    if (state.batteries > 0) {
      const radii = [48, 82, 114];
      const speed = (0.7 + state.batteries * 0.45) * rotSign;

      radii.forEach((r, idx) => {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(239, 68, 68, ${0.65 - idx * 0.16})`;
        ctx.lineWidth = 2.4 - idx * 0.4;
        ctx.setLineDash([10, 6]);
        ctx.lineDashOffset = -time * 32 * rotSign;
        ctx.stroke();
        ctx.setLineDash([]);

        // 円周上を回る矢印ヘッド（4個）
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 2 + time * speed;
          const ax = cx + Math.cos(a) * r;
          const ay = cy + Math.sin(a) * r;
          const tangent = a + (rotSign > 0 ? Math.PI / 2 : -Math.PI / 2);

          ctx.save();
          ctx.translate(ax, ay);
          ctx.rotate(tangent);
          ctx.fillStyle = "#ef4444";
          ctx.beginPath();
          ctx.moveTo(8, 0);
          ctx.lineTo(-5, -5);
          ctx.lineTo(-2, 0);
          ctx.lineTo(-5, 5);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      });
    } else {
      ctx.fillStyle = "#94a3b8";
      ctx.font = "700 13px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("電流が0なので磁界はできていないよ", cx, cy - 88);
    }

    // 中心の導線断面
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 22, 0, Math.PI * 2);
    ctx.fillStyle = "#f59e0b";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#92400e";
    ctx.stroke();

    if (state.batteries > 0) {
      ctx.strokeStyle = "#ffffff";
      ctx.fillStyle = "#ffffff";
      ctx.lineWidth = 3;
      if (state.currentDir === "north") {
        // 奥へ進む記号 ⊗
        ctx.beginPath();
        ctx.moveTo(cx - 9, cy - 9);
        ctx.lineTo(cx + 9, cy + 9);
        ctx.moveTo(cx + 9, cy - 9);
        ctx.lineTo(cx - 9, cy + 9);
        ctx.stroke();
      } else {
        // 手前へ来る記号 ⊙
        ctx.beginPath();
        ctx.arc(cx, cy, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // 上と下に方位磁針インジケーターを描画（現在選んでいる方を強調！）
    const topY = cy - 84;
    const botY = cy + 84;

    function drawSideIndicator(y, isAbove) {
      const selected = (isAbove && state.compassPos === "above") || (!isAbove && state.compassPos === "below");
      const dirSign = state.currentDir === "north" ? (isAbove ? +1 : -1) : (isAbove ? -1 : +1);

      ctx.save();
      U.roundRectPath(ctx, cx - 78, y - 22, 156, 44, 12);
      ctx.fillStyle = selected ? "rgba(238, 242, 255, 0.96)" : "rgba(255, 255, 255, 0.72)";
      ctx.fill();
      ctx.lineWidth = selected ? 2.5 : 1.2;
      ctx.strokeStyle = selected ? "#4f46e5" : "#cbd5e1";
      ctx.stroke();

      ctx.fillStyle = selected ? "#312e81" : "#64748b";
      ctx.font = "800 11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(isAbove ? "導線の上" : "導線の下", cx, y - 9);

      if (state.batteries > 0) {
        const arrowX1 = cx - dirSign * 44;
        const arrowX2 = cx + dirSign * 14;
        U.drawArrow(ctx, arrowX1, y + 9, arrowX2, y + 9, selected ? "#ef4444" : "#94a3b8", 3.5, 9);
        ctx.fillStyle = selected ? "#dc2626" : "#64748b";
        ctx.font = "800 11px sans-serif";
        ctx.fillText(dirSign > 0 ? "東向き" : "西向き", cx + dirSign * 46, y + 12);
      } else {
        ctx.fillStyle = "#94a3b8";
        ctx.font = "700 11px sans-serif";
        ctx.fillText("磁界なし", cx, y + 10);
      }
      ctx.restore();
    }

    drawSideIndicator(topY, true);
    drawSideIndicator(botY, false);

    // 右ねじの法則ガイドカード（下部）
    if (state.showRightHand) {
      ctx.save();
      U.roundRectPath(ctx, panelX, 396, panelW, 104, 14);
      ctx.fillStyle = "#fffbeb";
      ctx.fill();
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = "#92400e";
      ctx.font = "900 13px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("👍 右手（右ねじ）の法則", panelX + 14, 418);

      ctx.fillStyle = "#451a03";
      ctx.font = "700 12px sans-serif";
      const thumbTxt =
        state.currentDir === "north"
          ? "親指：画面の奥へ（南→北） ⊗"
          : "親指：画面の手前へ（北→南） ⊙";
      const fingerTxt =
        state.currentDir === "north"
          ? "4本の指：時計回り（上が東・下が西）"
          : "4本の指：反時計回り（上が西・下が東）";

      ctx.fillText(thumbTxt, panelX + 14, 444);
      ctx.fillText(fingerTxt, panelX + 14, 466);
      ctx.fillStyle = "#b45309";
      ctx.font = "700 11px sans-serif";
      ctx.fillText("※ 上と下では必ず「逆向き」になるよ！", panelX + 14, 488);
      ctx.restore();
    }
  }

  function update(dt) {
    if (!active) return;
    time += dt;
    const res = getMagneticResult();
    state.needleAngle = U.lerpAngle(state.needleAngle, res.targetAngle, Math.min(1, dt * 9));

    U.drawLabGrid(ctx, canvas.width, canvas.height);
    drawTopView(res);
    drawCrossSectionView(res);
  }

  // コントロールのイベント設定
  document.querySelectorAll("[data-cur-bat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.batteries = Number(btn.dataset.curBat);
      document.querySelectorAll("[data-cur-bat]").forEach((b) => b.classList.toggle("active", b === btn));
      updateReadout();
      if (state.batteries > 0) U.sfx.powerOn();
      else U.sfx.powerOff();
    });
  });

  document.querySelectorAll("[data-cur-dir]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.currentDir = btn.dataset.curDir;
      document.querySelectorAll("[data-cur-dir]").forEach((b) => b.classList.toggle("active", b === btn));
      updateReadout();
      U.sfx.click();
    });
  });

  document.querySelectorAll("[data-cur-pos]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.compassPos = btn.dataset.curPos;
      document.querySelectorAll("[data-cur-pos]").forEach((b) => b.classList.toggle("active", b === btn));
      updateReadout();
      U.sfx.click();
    });
  });

  document.getElementById("cur-show-vectors").addEventListener("change", (e) => {
    state.showVectors = e.target.checked;
    U.sfx.click();
  });
  document.getElementById("cur-show-righthand").addEventListener("change", (e) => {
    state.showRightHand = e.target.checked;
    U.sfx.click();
  });

  updateReadout();

  return {
    setActive(v) {
      active = v;
    },
    update,
  };
})();
