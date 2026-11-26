// Tab 1: 磁石の基本性質（実験A: 2本の磁石と磁界 / 実験B: つくもの・磁化 / 実験C: 磁石を割る）
window.MagnetLab = (function () {
  const U = window.LabUtils;
  let active = true;
  let subMode = "field"; // "field" | "materials" | "break"
  let time = 0;

  // ==================== 実験A: 2本の磁石と磁界 ====================
  const fieldCanvas = document.getElementById("canvas-magnet-field");
  const fCtx = fieldCanvas.getContext("2d");
  const badgeField = document.getElementById("mag-force-badge");

  const magW = 148;
  const magH = 44;
  const poleOffset = magW * 0.4;

  const stateA = {
    twoMagnets: true,
    showLines: true,
    showFilings: false,
    showGridCompass: false,
    showForces: true,
    magnets: [
      { id: "A", x: 270, y: 250, angle: 0, targetAngle: 0 },
      { id: "B", x: 560, y: 250, angle: 0, targetAngle: 0 },
    ],
    probe: { x: 420, y: 120, angle: 0 },
    dragTarget: null,
    dragOffset: { x: 0, y: 0 },
    lastSoundTime: 0,
    filings: [],
  };

  // 砂鉄のランダム位置を生成
  (function initFilings() {
    for (let i = 0; i < 650; i++) {
      stateA.filings.push({
        x: 24 + Math.random() * (fieldCanvas.width - 48),
        y: 24 + Math.random() * (fieldCanvas.height - 48),
        len: 7 + Math.random() * 5,
      });
    }
  })();

  function getActiveMagnets() {
    return stateA.twoMagnets ? stateA.magnets : [stateA.magnets[0]];
  }

  function getMagnetPoles(m) {
    const c = Math.cos(m.angle);
    const s = Math.sin(m.angle);
    return {
      nx: m.x - c * poleOffset,
      ny: m.y - s * poleOffset,
      sx: m.x + c * poleOffset,
      sy: m.y + s * poleOffset,
    };
  }

  function calcField(px, py) {
    let bx = 0;
    let by = 0;
    const mags = getActiveMagnets();
    for (const m of mags) {
      const p = getMagnetPoles(m);
      // N極 (+1): 湧き出し
      let dx = px - p.nx;
      let dy = py - p.ny;
      let r2 = dx * dx + dy * dy + 220;
      let inv = 1 / (r2 * Math.sqrt(r2));
      bx += dx * inv;
      by += dy * inv;

      // S極 (-1): 吸い込み
      dx = px - p.sx;
      dy = py - p.sy;
      r2 = dx * dx + dy * dy + 220;
      inv = 1 / (r2 * Math.sqrt(r2));
      bx -= dx * inv;
      by -= dy * inv;
    }
    return { bx, by, mag: Math.hypot(bx, by) };
  }

  function isInsideMagnet(px, py, m, pad = 2) {
    const dx = px - m.x;
    const dy = py - m.y;
    const c = Math.cos(-m.angle);
    const s = Math.sin(-m.angle);
    const lx = dx * c - dy * s;
    const ly = dx * s + dy * c;
    return Math.abs(lx) <= magW / 2 + pad && Math.abs(ly) <= magH / 2 + pad;
  }

  function calcMagnetInteraction() {
    if (!stateA.twoMagnets) return null;
    const m1 = stateA.magnets[0];
    const m2 = stateA.magnets[1];
    const p1 = getMagnetPoles(m1);
    const p2 = getMagnetPoles(m2);

    const pairs = [
      { q: +1, x1: p1.nx, y1: p1.ny, x2: p2.nx, y2: p2.ny, kind: "N-N" },
      { q: +1, x1: p1.sx, y1: p1.sy, x2: p2.sx, y2: p2.sy, kind: "S-S" },
      { q: -1, x1: p1.nx, y1: p1.ny, x2: p2.sx, y2: p2.sy, kind: "N-S" },
      { q: -1, x1: p1.sx, y1: p1.sy, x2: p2.nx, y2: p2.ny, kind: "S-N" },
    ];

    let fxOn2 = 0;
    let fyOn2 = 0;
    let closest = pairs[0];
    let minD = Infinity;

    for (const pair of pairs) {
      const dx = pair.x2 - pair.x1;
      const dy = pair.y2 - pair.y1;
      const d = Math.hypot(dx, dy);
      if (d < minD) {
        minD = d;
        closest = pair;
      }
      const denom = Math.pow(d * d + 500, 1.5);
      const scale = (pair.q * 1.4e6) / denom;
      fxOn2 += dx * scale;
      fyOn2 += dy * scale;
    }

    const forceMag = Math.hypot(fxOn2, fyOn2);
    const isAttract = closest.q < 0;
    return { fxOn2, fyOn2, forceMag, closest, minD, isAttract };
  }

  function drawFieldLines(ctx) {
    const mags = getActiveMagnets();
    const seedsPerMag = 10;
    const stepLen = 8;
    const maxSteps = 95;

    ctx.save();
    for (const m of mags) {
      const p = getMagnetPoles(m);
      for (let i = 0; i < seedsPerMag; i++) {
        const localA = ((i + 0.5) / seedsPerMag) * Math.PI * 2;
        const seedA = m.angle + localA;
        let x = p.nx + Math.cos(seedA) * 18;
        let y = p.ny + Math.sin(seedA) * 18;

        const pts = [{ x, y }];
        for (let s = 0; s < maxSteps; s++) {
          const f1 = calcField(x, y);
          if (f1.mag < 1e-9) break;
          const mx = x + (f1.bx / f1.mag) * (stepLen * 0.5);
          const my = y + (f1.by / f1.mag) * (stepLen * 0.5);
          const f2 = calcField(mx, my);
          if (f2.mag < 1e-9) break;
          x += (f2.bx / f2.mag) * stepLen;
          y += (f2.by / f2.mag) * stepLen;
          pts.push({ x, y });

          if (x < -30 || x > fieldCanvas.width + 30 || y < -30 || y > fieldCanvas.height + 30) {
            break;
          }
          // いずれかのS極に十分近づいたら終了
          let hitS = false;
          for (const mCheck of mags) {
            const pc = getMagnetPoles(mCheck);
            if (Math.hypot(x - pc.sx, y - pc.sy) < 16) {
              pts.push({ x: pc.sx, y: pc.sy });
              hitS = true;
              break;
            }
          }
          if (hitS) break;
        }

        if (pts.length < 4) continue;

        // 曲線描画
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let k = 1; k < pts.length; k++) {
          ctx.lineTo(pts[k].x, pts[k].y);
        }
        ctx.strokeStyle = "rgba(99, 102, 241, 0.32)";
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // N→S に流れるキラキラ粒子＆小矢印
        const spacing = 22;
        const phase = (time * 18) % spacing;
        for (let idx = Math.floor(phase); idx < pts.length - 2; idx += spacing) {
          if (idx < 1) continue;
          const pt = pts[idx];
          const nxt = pts[idx + 1];
          const ang = Math.atan2(nxt.y - pt.y, nxt.x - pt.x);
          ctx.save();
          ctx.translate(pt.x, pt.y);
          ctx.rotate(ang);
          ctx.fillStyle = "rgba(239, 68, 68, 0.72)";
          ctx.beginPath();
          ctx.moveTo(5, 0);
          ctx.lineTo(-3.5, -3.2);
          ctx.lineTo(-2, 0);
          ctx.lineTo(-3.5, 3.2);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
    }
    ctx.restore();
  }

  function drawFilings(ctx) {
    const mags = getActiveMagnets();
    ctx.save();
    ctx.lineCap = "round";
    for (const f of stateA.filings) {
      let inside = false;
      for (const m of mags) {
        if (isInsideMagnet(f.x, f.y, m, 5)) {
          inside = true;
          break;
        }
      }
      if (inside) continue;
      const field = calcField(f.x, f.y);
      const ang = Math.atan2(field.by, field.bx);
      const strength = Math.min(1, field.mag * 32000);
      const half = (f.len * (0.65 + strength * 0.5)) / 2;
      ctx.strokeStyle = `rgba(30, 41, 59, ${0.22 + strength * 0.68})`;
      ctx.lineWidth = 1.4 + strength * 1.1;
      ctx.beginPath();
      ctx.moveTo(f.x - Math.cos(ang) * half, f.y - Math.sin(ang) * half);
      ctx.lineTo(f.x + Math.cos(ang) * half, f.y + Math.sin(ang) * half);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawGridCompasses(ctx) {
    const mags = getActiveMagnets();
    const cols = 11;
    const rows = 7;
    const padX = 56;
    const padY = 48;
    const stepX = (fieldCanvas.width - padX * 2) / (cols - 1);
    const stepY = (fieldCanvas.height - padY * 2) / (rows - 1);

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = padX + c * stepX;
        const y = padY + r * stepY;
        let skip = false;
        for (const m of mags) {
          if (isInsideMagnet(x, y, m, 20)) {
            skip = true;
            break;
          }
        }
        if (skip) continue;
        const field = calcField(x, y);
        const ang = Math.atan2(field.by, field.bx);
        U.drawCompass(ctx, x, y, 14, ang, { showDirections: false, subtle: true });
      }
    }
  }

  function updateAndDrawField(dt) {
    const w = fieldCanvas.width;
    const h = fieldCanvas.height;
    U.drawLabGrid(fCtx, w, h);

    // 角度のなめらか補間
    for (const m of stateA.magnets) {
      m.angle = U.lerpAngle(m.angle, m.targetAngle, Math.min(1, dt * 12));
    }

    // 2本の磁石の相互作用とゆるやかな反発・引き寄せアニメーション
    const inter = calcMagnetInteraction();
    if (inter && stateA.twoMagnets) {
      const m1 = stateA.magnets[0];
      const m2 = stateA.magnets[1];

      // ドラッグ中でない磁石を少しだけ物理反応させる
      if (!stateA.dragTarget) {
        if (!inter.isAttract && inter.minD < 120) {
          const push = ((120 - inter.minD) / 120) * 140 * dt;
          const dx = m2.x - m1.x;
          const dy = m2.y - m1.y;
          const d = Math.hypot(dx, dy) || 1;
          m1.x = Math.max(95, Math.min(w - 95, m1.x - (dx / d) * push));
          m1.y = Math.max(60, Math.min(h - 60, m1.y - (dy / d) * push));
          m2.x = Math.max(95, Math.min(w - 95, m2.x + (dx / d) * push));
          m2.y = Math.max(60, Math.min(h - 60, m2.y + (dy / d) * push));
        }
      }

      if (inter.minD < 185) {
        if (inter.isAttract) {
          badgeField.textContent = `💞 ちがう極どうし（${inter.closest.kind}）なので強く「引き合って」いるよ！`;
        } else {
          badgeField.textContent = `💥 同じ極どうし（${inter.closest.kind}）なので「しりぞけ合って（反発）」いるよ！`;
        }
      } else {
        badgeField.textContent = "👆 磁石A・Bや探検方位磁針をドラッグして動かしてみよう！";
      }
    } else {
      badgeField.textContent = "✨ 磁力線はいつも N極（赤）→ S極（青）へ向かって出ているよ！";
    }

    // 砂鉄・磁力線・グリッド方位磁針
    if (stateA.showFilings) drawFilings(fCtx);
    if (stateA.showLines) drawFieldLines(fCtx);
    if (stateA.showGridCompass) drawGridCompasses(fCtx);

    // 力の矢印表示
    if (stateA.showForces && inter && inter.minD < 240) {
      const c = inter.closest;
      const mx = (c.x1 + c.x2) / 2;
      const my = (c.y1 + c.y2) / 2;
      const dx = c.x2 - c.x1;
      const dy = c.y2 - c.y1;
      const d = Math.hypot(dx, dy) || 1;
      const ux = dx / d;
      const uy = dy / d;
      const pulse = 1 + Math.sin(time * 7) * 0.12;
      const arrowLen = Math.min(48, Math.max(20, (240 - inter.minD) * 0.28)) * pulse;

      if (inter.isAttract) {
        // 内側へ引き合う矢印
        U.drawArrow(fCtx, c.x1 + ux * 14, c.y1 + uy * 14, c.x1 + ux * (14 + arrowLen), c.y1 + uy * (14 + arrowLen), "#10b981", 4, 11);
        U.drawArrow(fCtx, c.x2 - ux * 14, c.y2 - uy * 14, c.x2 - ux * (14 + arrowLen), c.y2 - uy * (14 + arrowLen), "#10b981", 4, 11);
        // バッジ
        fCtx.save();
        fCtx.fillStyle = "rgba(16, 185, 129, 0.92)";
        U.roundRectPath(fCtx, mx - 38, my - 28, 76, 22, 11);
        fCtx.fill();
        fCtx.fillStyle = "#fff";
        fCtx.font = "800 12px sans-serif";
        fCtx.textAlign = "center";
        fCtx.textBaseline = "middle";
        fCtx.fillText("引き合う！", mx, my - 17);
        fCtx.restore();
      } else {
        // 外側へ反発する矢印
        U.drawArrow(fCtx, c.x1 - ux * 8, c.y1 - uy * 8, c.x1 - ux * (8 + arrowLen), c.y1 - uy * (8 + arrowLen), "#f97316", 4, 11);
        U.drawArrow(fCtx, c.x2 + ux * 8, c.y2 + uy * 8, c.x2 + ux * (8 + arrowLen), c.y2 + uy * (8 + arrowLen), "#f97316", 4, 11);
        fCtx.save();
        fCtx.fillStyle = "rgba(249, 115, 22, 0.92)";
        U.roundRectPath(fCtx, mx - 46, my - 28, 92, 22, 11);
        fCtx.fill();
        fCtx.fillStyle = "#fff";
        fCtx.font = "800 12px sans-serif";
        fCtx.textAlign = "center";
        fCtx.textBaseline = "middle";
        fCtx.fillText("しりぞけ合う！", mx, my - 17);
        fCtx.restore();
      }
    }

    // 磁石描画
    for (const m of getActiveMagnets()) {
      U.drawBarMagnet(fCtx, m.x, m.y, magW, magH, m.angle, {
        label: stateA.twoMagnets ? m.id : "",
        highlight: stateA.dragTarget === m,
      });
    }

    // 探検・方位磁針（ドラッグ可能）
    const pField = calcField(stateA.probe.x, stateA.probe.y);
    const targetProbeA = Math.atan2(pField.by, pField.bx);
    stateA.probe.angle = U.lerpAngle(stateA.probe.angle, targetProbeA, Math.min(1, dt * 14));
    U.drawCompass(fCtx, stateA.probe.x, stateA.probe.y, 28, stateA.probe.angle, {
      showDirections: false,
      highlight: stateA.dragTarget === stateA.probe,
      label: "探検・方位磁針",
    });
  }

  // ポインター操作（実験A）
  fieldCanvas.addEventListener("pointerdown", (e) => {
    const pos = U.getCanvasPos(fieldCanvas, e);
    // まず探検方位磁針
    if (Math.hypot(pos.x - stateA.probe.x, pos.y - stateA.probe.y) <= 32) {
      stateA.dragTarget = stateA.probe;
      stateA.dragOffset = { x: pos.x - stateA.probe.x, y: pos.y - stateA.probe.y };
      fieldCanvas.setPointerCapture(e.pointerId);
      U.sfx.click();
      return;
    }
    const mags = getActiveMagnets();
    for (let i = mags.length - 1; i >= 0; i--) {
      if (isInsideMagnet(pos.x, pos.y, mags[i], 8)) {
        stateA.dragTarget = mags[i];
        stateA.dragOffset = { x: pos.x - mags[i].x, y: pos.y - mags[i].y };
        fieldCanvas.setPointerCapture(e.pointerId);
        U.sfx.click();
        return;
      }
    }
  });

  fieldCanvas.addEventListener("pointermove", (e) => {
    if (!stateA.dragTarget) return;
    const pos = U.getCanvasPos(fieldCanvas, e);
    const pad = stateA.dragTarget === stateA.probe ? 34 : 80;
    stateA.dragTarget.x = Math.max(pad, Math.min(fieldCanvas.width - pad, pos.x - stateA.dragOffset.x));
    stateA.dragTarget.y = Math.max(46, Math.min(fieldCanvas.height - 46, pos.y - stateA.dragOffset.y));

    // 反発・引き合いサウンド
    const now = performance.now();
    const inter = calcMagnetInteraction();
    if (inter && inter.minD < 95 && now - stateA.lastSoundTime > 700) {
      stateA.lastSoundTime = now;
      if (inter.isAttract) U.sfx.snap();
      else U.sfx.repel();
    }
  });

  fieldCanvas.addEventListener("pointerup", () => {
    stateA.dragTarget = null;
  });

  // UIボタン（実験A）
  document.getElementById("mag-show-lines").addEventListener("change", (e) => {
    stateA.showLines = e.target.checked;
    U.sfx.click();
  });
  document.getElementById("mag-show-filings").addEventListener("change", (e) => {
    stateA.showFilings = e.target.checked;
    U.sfx.click();
  });
  document.getElementById("mag-show-grid-compass").addEventListener("change", (e) => {
    stateA.showGridCompass = e.target.checked;
    U.sfx.click();
  });
  document.getElementById("mag-show-forces").addEventListener("change", (e) => {
    stateA.showForces = e.target.checked;
    U.sfx.click();
  });

  const btnCount1 = document.getElementById("mag-count-1");
  const btnCount2 = document.getElementById("mag-count-2");
  const magBControls = document.getElementById("mag-b-controls");

  function setMagnetCount(two) {
    stateA.twoMagnets = two;
    btnCount1.classList.toggle("active", !two);
    btnCount2.classList.toggle("active", two);
    magBControls.style.display = two ? "block" : "none";
    if (!two) {
      stateA.magnets[0].x = 420;
      stateA.magnets[0].y = 260;
    } else {
      stateA.magnets[0].x = 270;
      stateA.magnets[0].y = 250;
      stateA.magnets[1].x = 560;
      stateA.magnets[1].y = 250;
    }
    U.sfx.click();
  }
  btnCount1.addEventListener("click", () => setMagnetCount(false));
  btnCount2.addEventListener("click", () => setMagnetCount(true));

  document.getElementById("mag-a-rot-l").addEventListener("click", () => {
    stateA.magnets[0].targetAngle -= Math.PI / 4;
    U.sfx.click();
  });
  document.getElementById("mag-a-rot-r").addEventListener("click", () => {
    stateA.magnets[0].targetAngle += Math.PI / 4;
    U.sfx.click();
  });
  document.getElementById("mag-a-flip").addEventListener("click", () => {
    stateA.magnets[0].targetAngle += Math.PI;
    U.sfx.click();
  });
  document.getElementById("mag-b-rot-l").addEventListener("click", () => {
    stateA.magnets[1].targetAngle -= Math.PI / 4;
    U.sfx.click();
  });
  document.getElementById("mag-b-rot-r").addEventListener("click", () => {
    stateA.magnets[1].targetAngle += Math.PI / 4;
    U.sfx.click();
  });
  document.getElementById("mag-b-flip").addEventListener("click", () => {
    stateA.magnets[1].targetAngle += Math.PI;
    U.sfx.click();
  });

  document.querySelectorAll("[data-mag-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const p = btn.dataset.magPreset;
      setMagnetCount(true);
      const [m1, m2] = stateA.magnets;
      if (p === "attract") {
        m1.x = 300; m1.y = 250; m1.targetAngle = 0;
        m2.x = 530; m2.y = 250; m2.targetAngle = 0; // S と N が向き合う
      } else if (p === "repel-nn") {
        m1.x = 300; m1.y = 250; m1.targetAngle = Math.PI; // 右がN
        m2.x = 530; m2.y = 250; m2.targetAngle = 0;       // 左がN
      } else if (p === "parallel") {
        m1.x = 420; m1.y = 175; m1.targetAngle = 0;
        m2.x = 420; m2.y = 335; m2.targetAngle = Math.PI;
      } else {
        m1.x = 270; m1.y = 250; m1.targetAngle = 0;
        m2.x = 560; m2.y = 250; m2.targetAngle = 0;
        stateA.probe.x = 420; stateA.probe.y = 120;
      }
      U.sfx.click();
    });
  });

  // ==================== 実験B: つくもの・つかないもの＆磁化 ====================
  const matCanvas = document.getElementById("canvas-magnet-materials");
  const mCtx = matCanvas.getContext("2d");
  const badgeMat = document.getElementById("mat-status-badge");
  const checklistEl = document.getElementById("material-checklist");

  const fixedMag = { x: 420, y: 120, w: 220, h: 52 };

  function createItems() {
    return [
      { id: "nail", name: "鉄くぎ（鉄）", icon: "🔩", magnetic: true, canMagnetize: true, x: 140, y: 390, homeX: 140, homeY: 390, stuck: false, tested: false, color: "#64748b", note: "鉄なので強くつく！さらに磁化（じか）して磁石になるよ！" },
      { id: "clip", name: "クリップ（鉄）", icon: "📎", magnetic: true, x: 280, y: 390, homeX: 280, homeY: 390, stuck: false, stuckToNail: false, tested: false, color: "#475569", note: "鉄でできているからピタッとつく！磁化した鉄くぎにもつくよ！" },
      { id: "yen1", name: "1円玉（アルミ）", icon: "🪙", magnetic: false, x: 420, y: 390, homeX: 420, homeY: 390, stuck: false, tested: false, color: "#cbd5e1", note: "アルミニウムは金属だけど磁石につかない！超頻出！" },
      { id: "yen10", name: "10円玉（銅）", icon: "🟤", magnetic: false, x: 560, y: 390, homeX: 560, homeY: 390, stuck: false, tested: false, color: "#b45309", note: "銅（どう）も金属だけど磁石につかないよ！" },
      { id: "ruler", name: "定規（プラスチック）", icon: "📏", magnetic: false, x: 700, y: 390, homeX: 700, homeY: 390, stuck: false, tested: false, color: "#38bdf8", note: "プラスチックは磁石につかないよ。" },
    ];
  }

  let matItems = createItems();
  let matDrag = null;
  let matDragOffset = { x: 0, y: 0 };

  function renderChecklist() {
    checklistEl.innerHTML = matItems
      .map((it) => {
        const cls = !it.tested ? "" : it.magnetic ? "tested-yes" : "tested-no";
        const badge = !it.tested ? "まだ実験していない" : it.magnetic ? "⭕ 磁石につく！" : "❌ つかない";
        return `<div class="mat-row ${cls}"><span>${it.icon} ${it.name}</span><span class="mat-badge">${badge}</span></div>`;
      })
      .join("");
  }
  renderChecklist();

  function resetMaterials() {
    matItems = createItems();
    renderChecklist();
    badgeMat.textContent = "アイテムをドラッグして磁石に近づけよう！";
    U.sfx.click();
  }
  document.getElementById("mat-reset-btn").addEventListener("click", resetMaterials);

  function drawMaterialItem(ctx, it) {
    ctx.save();
    ctx.translate(it.x, it.y);

    // 影
    ctx.shadowColor = "rgba(15,23,42,0.18)";
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;

    if (it.id === "nail") {
      // 鉄くぎ
      ctx.fillStyle = "#64748b";
      ctx.fillRect(-14, -36, 28, 8); // 頭
      ctx.beginPath();
      ctx.moveTo(-6, -28);
      ctx.lineTo(6, -28);
      ctx.lineTo(4, 24);
      ctx.lineTo(0, 36);
      ctx.lineTo(-4, 24);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // 磁化されているときはN/Sバッジを表示！
      if (it.stuck) {
        const topIsS = it.stuckPole === "N"; // 磁石のN極についたら上がS、下がN
        ctx.shadowColor = "transparent";
        ctx.fillStyle = topIsS ? "#2563eb" : "#ef4444";
        ctx.beginPath();
        ctx.arc(0, -18, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.font = "900 11px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(topIsS ? "S" : "N", 0, -18);

        ctx.fillStyle = topIsS ? "#ef4444" : "#2563eb";
        ctx.beginPath();
        ctx.arc(0, 18, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.fillText(topIsS ? "N" : "S", 0, 18);

        // 磁化オーラ
        ctx.strokeStyle = "rgba(250, 204, 21, 0.8)";
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 3]);
        ctx.strokeRect(-18, -40, 36, 80);
        ctx.setLineDash([]);
      }
    } else if (it.id === "clip") {
      // ゼムクリップ
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(0, -14, 12, Math.PI, 0);
      ctx.lineTo(12, 16);
      ctx.arc(0, 16, 12, 0, Math.PI);
      ctx.lineTo(-12, -10);
      ctx.arc(0, -10, 7, Math.PI, 0);
      ctx.lineTo(7, 12);
      ctx.stroke();
    } else if (it.id === "yen1") {
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fillStyle = "#e2e8f0";
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "#94a3b8";
      ctx.stroke();
      ctx.fillStyle = "#475569";
      ctx.font = "900 18px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("1", 0, 1);
    } else if (it.id === "yen10") {
      ctx.beginPath();
      ctx.arc(0, 0, 27, 0, Math.PI * 2);
      ctx.fillStyle = "#b45309";
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "#78350f";
      ctx.stroke();
      ctx.fillStyle = "#fef3c7";
      ctx.font = "900 17px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("10", 0, 1);
    } else if (it.id === "ruler") {
      U.roundRectPath(ctx, -38, -14, 76, 28, 6);
      ctx.fillStyle = "#7dd3fc";
      ctx.fill();
      ctx.strokeStyle = "#0284c7";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.strokeStyle = "#0369a1";
      ctx.lineWidth = 1.4;
      for (let x = -30; x <= 30; x += 10) {
        ctx.beginPath();
        ctx.moveTo(x, -14);
        ctx.lineTo(x, -4);
        ctx.stroke();
      }
    }

    ctx.shadowColor = "transparent";
    ctx.fillStyle = "#1e293b";
    ctx.font = "700 12px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(it.name, 0, 52);
    ctx.restore();
  }

  function updateAndDrawMaterials(dt) {
    const w = matCanvas.width;
    const h = matCanvas.height;
    U.drawLabGrid(mCtx, w, h);

    // 実験トレイの枠
    mCtx.fillStyle = "rgba(226, 232, 240, 0.5)";
    U.roundRectPath(mCtx, 48, 325, w - 96, 130, 16);
    mCtx.fill();
    mCtx.strokeStyle = "#cbd5e1";
    mCtx.lineWidth = 2;
    mCtx.stroke();
    mCtx.fillStyle = "#64748b";
    mCtx.font = "700 12px sans-serif";
    mCtx.fillText("🧪 実験トレイ（ここにあるものを上の棒磁石に近づけてみよう！）", 68, 346);

    // 磁力エリアのふんわり表示
    const gradN = mCtx.createRadialGradient(fixedMag.x - 80, fixedMag.y, 10, fixedMag.x - 80, fixedMag.y, 110);
    gradN.addColorStop(0, "rgba(239, 68, 68, 0.18)");
    gradN.addColorStop(1, "rgba(239, 68, 68, 0)");
    mCtx.fillStyle = gradN;
    mCtx.beginPath();
    mCtx.arc(fixedMag.x - 80, fixedMag.y, 110, 0, Math.PI * 2);
    mCtx.fill();

    const gradS = mCtx.createRadialGradient(fixedMag.x + 80, fixedMag.y, 10, fixedMag.x + 80, fixedMag.y, 110);
    gradS.addColorStop(0, "rgba(37, 99, 235, 0.18)");
    gradS.addColorStop(1, "rgba(37, 99, 235, 0)");
    mCtx.fillStyle = gradS;
    mCtx.beginPath();
    mCtx.arc(fixedMag.x + 80, fixedMag.y, 110, 0, Math.PI * 2);
    mCtx.fill();

    // 固定棒磁石
    U.drawBarMagnet(mCtx, fixedMag.x, fixedMag.y, fixedMag.w, fixedMag.h, 0, {});

    const nail = matItems.find((i) => i.id === "nail");

    // 物理挙動（磁石についていないものはトレイへ戻す・磁力圏内なら吸い付ける）
    for (const it of matItems) {
      if (matDrag === it) continue;
      if (it.stuck) {
        if (it.stuckToNail && nail && nail.stuck) {
          it.x = U.lerp(it.x, nail.x, Math.min(1, dt * 14));
          it.y = U.lerp(it.y, nail.y + 56, Math.min(1, dt * 14));
        } else if (it.stuckToNail && (!nail || !nail.stuck)) {
          it.stuck = false;
          it.stuckToNail = false;
        } else {
          const targetX = it.stuckPole === "N" ? fixedMag.x - 78 : fixedMag.x + 78;
          const targetY = fixedMag.y + fixedMag.h / 2 + (it.id === "nail" ? 36 : 26);
          it.x = U.lerp(it.x, targetX, Math.min(1, dt * 14));
          it.y = U.lerp(it.y, targetY, Math.min(1, dt * 14));
        }
      } else {
        // 元の場所へ落下して戻る
        it.x = U.lerp(it.x, it.homeX, Math.min(1, dt * 7));
        it.y = U.lerp(it.y, it.homeY, Math.min(1, dt * 7));
      }
    }

    // 磁化の説明吹き出し
    if (nail && nail.stuck) {
      mCtx.save();
      mCtx.fillStyle = "rgba(254, 243, 199, 0.96)";
      mCtx.strokeStyle = "#f59e0b";
      mCtx.lineWidth = 2;
      U.roundRectPath(mCtx, nail.x + 34, nail.y - 26, 250, 56, 12);
      mCtx.fill();
      mCtx.stroke();
      mCtx.fillStyle = "#92400e";
      mCtx.font = "800 12px sans-serif";
      mCtx.fillText("✨ 鉄くぎが「磁化（じか）」したよ！", nail.x + 46, nail.y - 6);
      mCtx.font = "600 11px sans-serif";
      mCtx.fillText("クリップを鉄くぎの先っぽに近づけてみて！", nail.x + 46, nail.y + 14);
      mCtx.restore();
    }

    for (const it of matItems) {
      drawMaterialItem(mCtx, it);
    }
  }

  matCanvas.addEventListener("pointerdown", (e) => {
    const pos = U.getCanvasPos(matCanvas, e);
    for (let i = matItems.length - 1; i >= 0; i--) {
      const it = matItems[i];
      if (Math.hypot(pos.x - it.x, pos.y - it.y) <= 40) {
        matDrag = it;
        it.stuck = false;
        it.stuckToNail = false;
        matDragOffset = { x: pos.x - it.x, y: pos.y - it.y };
        matCanvas.setPointerCapture(e.pointerId);
        U.sfx.click();
        break;
      }
    }
  });

  matCanvas.addEventListener("pointermove", (e) => {
    if (!matDrag) return;
    const pos = U.getCanvasPos(matCanvas, e);
    matDrag.x = Math.max(40, Math.min(matCanvas.width - 40, pos.x - matDragOffset.x));
    matDrag.y = Math.max(40, Math.min(matCanvas.height - 40, pos.y - matDragOffset.y));
  });

  matCanvas.addEventListener("pointerup", () => {
    if (!matDrag) return;
    const it = matDrag;
    matDrag = null;

    const distN = Math.hypot(it.x - (fixedMag.x - 78), it.y - (fixedMag.y + 30));
    const distS = Math.hypot(it.x - (fixedMag.x + 78), it.y - (fixedMag.y + 30));
    const nearMag = Math.min(distN, distS) < 105;

    const nail = matItems.find((i) => i.id === "nail");
    const nearMagnetizedNail =
      it.id === "clip" &&
      nail &&
      nail.stuck &&
      Math.hypot(it.x - nail.x, it.y - (nail.y + 36)) < 70;

    if (nearMagnetizedNail) {
      it.stuck = true;
      it.stuckToNail = true;
      it.tested = true;
      badgeMat.textContent = "🎉 すごい！磁化した鉄くぎが磁石になって、クリップをくっつけたよ！";
      U.sfx.snap();
      renderChecklist();
      return;
    }

    if (nearMag) {
      it.tested = true;
      if (it.magnetic) {
        it.stuck = true;
        it.stuckPole = distN < distS ? "N" : "S";
        badgeMat.textContent = `⭕ ${it.name}：${it.note}`;
        U.sfx.snap();
      } else {
        it.stuck = false;
        badgeMat.textContent = `❌ ${it.name}：${it.note}`;
        U.sfx.repel();
      }
      renderChecklist();
    }
  });

  // ==================== 実験C: 磁石を割るとどうなる？ ====================
  const breakCanvas = document.getElementById("canvas-magnet-break");
  const bCtx = breakCanvas.getContext("2d");
  const badgeBreak = document.getElementById("break-status-badge");

  const stateC = {
    splits: 1, // 1, 2, 4
    showMicro: false,
    sepAnim: 0, // 0..1
  };

  function triggerSplit() {
    if (stateC.splits === 1) stateC.splits = 2;
    else if (stateC.splits === 2) stateC.splits = 4;
    else stateC.splits = 1;
    stateC.sepAnim = 0;
    U.sfx.crack();
    updateBreakBadge();
  }

  function updateBreakBadge() {
    if (stateC.splits === 1) {
      badgeBreak.textContent = "いまは 1本の棒磁石（N極とS極が 1ペア）";
    } else if (stateC.splits === 2) {
      badgeBreak.textContent = "✂️ 2つに割れた！どちらも「左がN・右がS」の磁石になったよ！（切り口どうしは引き合う）";
    } else {
      badgeBreak.textContent = "✂️ さらに4つに割れた！いくつに割っても全部「N極とS極のペア」になるよ！";
    }
  }

  document.getElementById("break-cut-btn").addEventListener("click", triggerSplit);
  document.getElementById("break-toggle-micro").addEventListener("click", (e) => {
    stateC.showMicro = !stateC.showMicro;
    e.target.classList.toggle("primary", stateC.showMicro);
    U.sfx.click();
  });
  document.getElementById("break-reset-btn").addEventListener("click", () => {
    stateC.splits = 1;
    stateC.sepAnim = 0;
    updateBreakBadge();
    U.sfx.click();
  });
  breakCanvas.addEventListener("pointerdown", triggerSplit);

  function updateAndDrawBreak(dt) {
    const w = breakCanvas.width;
    const h = breakCanvas.height;
    U.drawLabGrid(bCtx, w, h);

    stateC.sepAnim = Math.min(1, stateC.sepAnim + dt * 3.5);
    const ease = 1 - Math.pow(1 - stateC.sepAnim, 3);

    const totalMagW = 540;
    const count = stateC.splits;
    const pieceW = totalMagW / count;
    const gap = count === 1 ? 0 : (count === 2 ? 70 : 42) * ease;
    const fullRowW = count * pieceW + (count - 1) * gap;
    const startX = (w - fullRowW) / 2;
    const cy = 240;

    // 切り口どうしが引き合う矢印
    if (count > 1 && ease > 0.3) {
      for (let i = 0; i < count - 1; i++) {
        const rightEnd = startX + (i + 1) * pieceW + i * gap;
        const leftEnd = rightEnd + gap;
        const midX = (rightEnd + leftEnd) / 2;
        U.drawArrow(bCtx, rightEnd + 4, cy, midX - 3, cy, "#10b981", 3, 8);
        U.drawArrow(bCtx, leftEnd - 4, cy, midX + 3, cy, "#10b981", 3, 8);

        bCtx.fillStyle = "#059669";
        bCtx.font = "800 12px sans-serif";
        bCtx.textAlign = "center";
        bCtx.fillText("引き合う！", midX, cy - 42);
        bCtx.fillStyle = "#475569";
        bCtx.font = "700 11px sans-serif";
        bCtx.fillText("S ←→ N", midX, cy + 52);
      }
    }

    // 磁石ピース描画
    for (let i = 0; i < count; i++) {
      const px = startX + i * (pieceW + gap) + pieceW / 2;
      U.drawBarMagnet(bCtx, px, cy, pieceW, 68, 0, {
        showMicro: stateC.showMicro,
      });

      // 下に分かりやすい極ラベル
      bCtx.fillStyle = "#dc2626";
      bCtx.font = "900 14px sans-serif";
      bCtx.textAlign = "center";
      bCtx.fillText("N極", px - pieceW * 0.25, cy + 56);
      bCtx.fillStyle = "#2563eb";
      bCtx.fillText("S極", px + pieceW * 0.25, cy + 56);
    }

    // 切る位置の点線ガイド
    if (count < 4) {
      bCtx.save();
      bCtx.strokeStyle = "#f97316";
      bCtx.lineWidth = 2.5;
      bCtx.setLineDash([6, 6]);
      for (let i = 0; i < count; i++) {
        const px = startX + i * (pieceW + gap) + pieceW / 2;
        bCtx.beginPath();
        bCtx.moveTo(px, cy - 68);
        bCtx.lineTo(px, cy + 68);
        bCtx.stroke();
      }
      bCtx.restore();
      bCtx.fillStyle = "#ea580c";
      bCtx.font = "800 13px sans-serif";
      bCtx.textAlign = "center";
      bCtx.fillText("✂️ ここをクリックして割ってみよう！", w / 2, cy - 82);
    } else {
      bCtx.fillStyle = "#4f46e5";
      bCtx.font = "800 14px sans-serif";
      bCtx.textAlign = "center";
      bCtx.fillText("✨ クリックすると1本にもどるよ！", w / 2, cy - 82);
    }

    if (stateC.showMicro) {
      bCtx.fillStyle = "rgba(79, 70, 229, 0.9)";
      U.roundRectPath(bCtx, w / 2 - 220, 36, 440, 38, 12);
      bCtx.fill();
      bCtx.fillStyle = "#fff";
      bCtx.font = "800 13px sans-serif";
      bCtx.textAlign = "center";
      bCtx.textBaseline = "middle";
      bCtx.fillText("🔬 分子磁石（小さな磁石）がぜんぶ同じ向きに並んでいるよ！", w / 2, 55);
    }
  }

  // ==================== サブタブ切替 ====================
  document.querySelectorAll("[data-mag-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      subMode = btn.dataset.magMode;
      document.querySelectorAll("[data-mag-mode]").forEach((b) => b.classList.toggle("active", b === btn));
      document.querySelectorAll(".mag-panel").forEach((p) => p.classList.remove("active"));
      document.getElementById(`mag-mode-${subMode}`).classList.add("active");
      U.sfx.click();
    });
  });

  function update(dt) {
    if (!active) return;
    time += dt;
    if (subMode === "field") updateAndDrawField(dt);
    else if (subMode === "materials") updateAndDrawMaterials(dt);
    else if (subMode === "break") updateAndDrawBreak(dt);
  }

  return {
    setActive(v) {
      active = v;
    },
    update,
  };
})();
