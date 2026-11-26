// Tab 4: 中学受験 電気と磁力 10問ビジュアルクイズ
window.QuizLab = (function () {
  const U = window.LabUtils;
  const canvas = document.getElementById("canvas-quiz");
  const ctx = canvas.getContext("2d");

  const categoryEl = document.getElementById("quiz-category");
  const counterEl = document.getElementById("quiz-counter");
  const scoreEl = document.getElementById("quiz-score");
  const progressBarEl = document.getElementById("quiz-progress-bar");
  const questionEl = document.getElementById("quiz-question");
  const choicesEl = document.getElementById("quiz-choices");
  const feedbackEl = document.getElementById("quiz-feedback");
  const feedbackHeaderEl = document.getElementById("feedback-header");
  const feedbackTextEl = document.getElementById("feedback-text");
  const nextBtn = document.getElementById("quiz-next-btn");
  const quizBodyEl = document.getElementById("quiz-body");
  const quizResultEl = document.getElementById("quiz-result");
  const resultMedalEl = document.getElementById("result-medal");
  const resultTitleEl = document.getElementById("result-title");
  const resultScoreEl = document.getElementById("result-score-big");
  const resultCommentEl = document.getElementById("result-comment");
  const rankTextEl = document.getElementById("rank-text");

  const questions = [
    {
      category: "磁石の性質",
      question: "1本の棒磁石をまん中からパキッと2つに割りました。左側の磁石の「切り口」は何極になるでしょう？",
      choices: ["N極になる", "S極になる", "極はなくなる", "N極とS極の両方になる"],
      answer: 1,
      explain: "棒磁石を割っても、それぞれのピースが「左がN極・右がS極」の完全な磁石になります！だから左側の磁石の切り口（右端）はS極になります。",
      draw(c) {
        U.drawLabGrid(c, 560, 230);
        U.drawBarMagnet(c, 185, 115, 150, 52, 0, {});
        U.drawBarMagnet(c, 375, 115, 150, 52, 0, {});
        // 切り口を隠す「？」カバー
        c.fillStyle = "#facc15";
        U.roundRectPath(c, 210, 86, 54, 58, 8);
        c.fill();
        c.strokeStyle = "#b45309";
        c.lineWidth = 2.5;
        c.stroke();
        c.fillStyle = "#78350f";
        c.font = "900 26px sans-serif";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText("？", 237, 115);

        c.fillStyle = "#1e293b";
        c.font = "800 13px sans-serif";
        c.fillText("ここは何極？", 237, 168);
        c.fillText("✂️ パキッと2つに割った！", 280, 42);
      },
    },
    {
      category: "磁石の性質",
      question: "次の中で、磁石に「くっつく」ものはどれでしょう？",
      choices: ["1円玉（アルミニウム）", "10円玉（銅）", "ゼムクリップ（鉄）", "プラスチック定規"],
      answer: 2,
      explain: "磁石につくのは鉄（てつ）などです！1円玉（アルミ）や10円玉（銅）は金属ですが、磁石にはつきません。中学受験の定番ひっかけ問題です！",
      draw(c) {
        U.drawLabGrid(c, 560, 230);
        U.drawBarMagnet(c, 280, 70, 180, 44, 0, {});
        const labels = ["1円玉\n(アルミ)", "10円玉\n(銅)", "クリップ\n(鉄)", "定規\n(プラ)"];
        const colors = ["#cbd5e1", "#b45309", "#475569", "#38bdf8"];
        labels.forEach((lbl, i) => {
          const x = 100 + i * 120;
          c.fillStyle = colors[i];
          c.beginPath();
          c.arc(x, 162, 24, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = "#1e293b";
          c.font = "800 12px sans-serif";
          c.textAlign = "center";
          lbl.split("\n").forEach((line, li) => c.fillText(line, x, 202 + li * 15));
        });
      },
    },
    {
      category: "磁石の性質",
      question: "棒磁石のまわりに方位磁針を置きました。図の「？」の位置では、方位磁針の赤い針（N極）はどちらを向くでしょう？",
      choices: ["右（S極の方）を向く", "左（N極の方）を向く", "上を向く", "下を向く"],
      answer: 0,
      explain: "磁力線は「N極 → S極」へ向かって出ています。棒磁石の真上では左（N極）から右（S極）へ向かうので、方位磁針のN極（赤）は右を向きます！",
      draw(c) {
        U.drawLabGrid(c, 560, 230);
        U.drawBarMagnet(c, 280, 155, 200, 48, 0, {});
        // 磁力線ガイド（薄く）
        c.strokeStyle = "rgba(99,102,241,0.35)";
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(200, 130);
        c.bezierCurveTo(180, 45, 380, 45, 360, 130);
        c.stroke();

        // ？の方位磁針
        c.fillStyle = "#fff";
        c.strokeStyle = "#4f46e5";
        c.lineWidth = 3;
        c.beginPath();
        c.arc(280, 74, 28, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.fillStyle = "#4f46e5";
        c.font = "900 22px sans-serif";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText("？", 280, 75);
      },
    },
    {
      category: "電流がつくる磁界",
      question: "南北に張った導線の「真下」に方位磁針を置き、南→北へ電流を流しました。赤い針（N極）はどちらへ振れるでしょう？",
      choices: ["西（左）へ振れる", "東（右）へ振れる", "真南を向く", "まったく動かない"],
      answer: 0,
      explain: "右ねじの法則！右手の親指を北（上）へ向けると、導線の「下側」では4本の指が西（左）を向きます。だから赤い針は西へ振れます！",
      draw(c) {
        U.drawLabGrid(c, 560, 230);
        // 方位磁針が下、導線が上
        U.drawCompass(c, 280, 120, 56, -Math.PI / 2, { showDirections: true });
        c.strokeStyle = "#d97706";
        c.lineWidth = 9;
        c.beginPath();
        c.moveTo(280, 24);
        c.lineTo(280, 212);
        c.stroke();
        U.drawArrow(c, 245, 165, 245, 70, "#f59e0b", 4, 11);
        c.fillStyle = "#b45309";
        c.font = "800 13px sans-serif";
        c.textAlign = "right";
        c.fillText("電流（南→北）", 232, 120);
        c.fillStyle = "#1e40af";
        c.textAlign = "left";
        c.fillText("方位磁針は「導線の下」", 352, 120);
      },
    },
    {
      category: "電流がつくる磁界",
      question: "さきほどと同じように南→北へ電流を流し、こんどは方位磁針を導線の「真上」に置きました。赤い針はどちらへ振れるでしょう？",
      choices: ["西（左）へ振れる", "東（右）へ振れる", "変わらない", "クルクル回り続ける"],
      answer: 1,
      explain: "導線の「下」と「上」では、ぐるっと回る磁界の向きがまったく逆になります！下では西だったので、上では東（右）へ振れます。",
      draw(c) {
        U.drawLabGrid(c, 560, 230);
        // 導線が下、方位磁針が上
        c.strokeStyle = "#d97706";
        c.lineWidth = 9;
        c.beginPath();
        c.moveTo(280, 24);
        c.lineTo(280, 212);
        c.stroke();
        U.drawCompass(c, 280, 120, 56, -Math.PI / 2, { showDirections: true });
        U.drawArrow(c, 200, 165, 200, 70, "#f59e0b", 4, 11);
        c.fillStyle = "#b45309";
        c.font = "800 13px sans-serif";
        c.textAlign = "right";
        c.fillText("電流（南→北）", 188, 120);
        c.fillStyle = "#b45309";
        c.textAlign = "left";
        c.fillText("方位磁針は「導線の上」", 352, 120);
      },
    },
    {
      category: "電流がつくる磁界",
      question: "南北の導線の下に方位磁針を置き、電流をどんどん強くしていきました。方位磁針の振れ角はどうなるでしょう？",
      choices: ["90°より大きくなる", "ぴったり90°で止まる", "90°に近づくが90°にはならない", "45°で止まる"],
      answer: 2,
      explain: "超重要問題！どんなに電流を強くしても、北向きにはたらく「地球の磁力」が消えないため、針の振れ角は90°に近づきますがぴったり90°にはなりません！",
      draw(c) {
        U.drawLabGrid(c, 560, 230);
        U.drawCompass(c, 260, 125, 58, -Math.PI * 0.85, { showDirections: true });
        U.drawArrow(c, 260, 125, 260, 55, "#2563eb", 3.5, 9);
        U.drawArrow(c, 260, 125, 165, 125, "#ef4444", 3.5, 9);
        c.fillStyle = "#2563eb";
        c.font = "800 12px sans-serif";
        c.textAlign = "left";
        c.fillText("地球の磁力（北）", 270, 58);
        c.fillStyle = "#ef4444";
        c.fillText("強い電流の磁界", 345, 115);
        c.fillStyle = "#334155";
        c.fillText("振れ角は90°になる？", 345, 140);
      },
    },
    {
      category: "電磁石の仕組み",
      question: "電磁石の磁力を「強くする」方法として、まちがっているものはどれでしょう？",
      choices: [
        "乾電池を2個「直列」につなぐ",
        "乾電池を2個「並列」につなぐ",
        "コイルの巻き数を増やす",
        "コイルの中に鉄しんを入れる",
      ],
      answer: 1,
      explain: "乾電池を「並列」につないでも、流れる電流の大きさは1個のときと同じなので、電磁石は強くなりません（電池が長持ちするだけです）！",
      draw(c) {
        U.drawLabGrid(c, 560, 230);
        c.fillStyle = "#1e293b";
        c.font = "800 13px sans-serif";
        c.textAlign = "center";
        c.fillText("直列つなぎ", 155, 42);
        U.drawBattery(c, 115, 110, 68, 28, true);
        U.drawBattery(c, 195, 110, 68, 28, true);

        c.fillText("並列つなぎ", 410, 42);
        U.drawBattery(c, 410, 88, 72, 26, true);
        U.drawBattery(c, 410, 134, 72, 26, true);
        c.strokeStyle = "#92400e";
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(355, 88); c.lineTo(355, 134);
        c.moveTo(465, 88); c.lineTo(465, 134);
        c.stroke();
      },
    },
    {
      category: "電磁石の仕組み",
      question: "電磁石のコイルの中に「アルミニウムの棒」を入れると、鉄しんを入れたときと比べてどうなるでしょう？",
      choices: ["鉄しんと同じくらい強くなる", "鉄しんよりさらに強くなる", "しんを入れないときと同じ（弱いまま）", "N極とS極が逆になる"],
      answer: 2,
      explain: "アルミニウムや銅は磁石につかない金属なので、コイルの中に入れても磁化されず、しんを入れない（空気の）ときと同じ弱いままです！",
      draw(c) {
        U.drawLabGrid(c, 560, 230);
        // コイルとアルミ棒
        U.roundRectPath(c, 150, 92, 260, 44, 10);
        c.fillStyle = "#e2e8f0";
        c.fill();
        c.strokeStyle = "#64748b";
        c.lineWidth = 2;
        c.stroke();
        for (let i = 0; i < 8; i++) {
          const x = 195 + i * 24;
          c.strokeStyle = "#d97706";
          c.lineWidth = 5;
          c.beginPath();
          c.moveTo(x, 82);
          c.lineTo(x + 6, 146);
          c.stroke();
        }
        c.fillStyle = "#334155";
        c.font = "900 14px sans-serif";
        c.textAlign = "center";
        c.fillText("アルミ棒を入れたコイル", 280, 184);
      },
    },
    {
      category: "電磁石の仕組み",
      question: "図のように、コイルの手前側を電流が「下から上（⬆️）」へ流れています。N極になるのはどちらの端でしょう？",
      choices: ["左の端がN極", "右の端がN極", "両方ともN極", "極はできない"],
      answer: 0,
      explain: "右手の法則（コイル版）！右手の4本の指をコイルの手前側で上向き（⬆️）に合わせると、親指は「左」を指します。だから左の端がN極です！",
      draw(c) {
        U.drawLabGrid(c, 560, 230);
        U.roundRectPath(c, 140, 88, 280, 50, 10);
        c.fillStyle = "#64748b";
        c.fill();
        for (let i = 0; i < 9; i++) {
          const x = 185 + i * 24;
          c.strokeStyle = "#d97706";
          c.lineWidth = 5;
          c.beginPath();
          c.moveTo(x, 78);
          c.lineTo(x + 4, 148);
          c.stroke();
        }
        U.drawArrow(c, 280, 144, 280, 80, "#fef08a", 6, 13);
        U.drawArrow(c, 280, 144, 280, 80, "#ea580c", 3, 10);
        c.fillStyle = "#1e293b";
        c.font = "900 15px sans-serif";
        c.textAlign = "center";
        c.fillText("左（？）", 110, 118);
        c.fillText("右（？）", 450, 118);
        c.fillStyle = "#b45309";
        c.font = "800 13px sans-serif";
        c.fillText("手前の電流は「上向き ⬆️」", 280, 182);
      },
    },
    {
      category: "電磁石の仕組み",
      question: "電磁石の「電池の向き」と「コイルの巻き方向」の『両方とも』逆にしました。N極とS極はどうなるでしょう？",
      choices: ["N極とS極が入れかわる", "元のまま変わらない", "磁力が2倍になる", "磁力が消える"],
      answer: 1,
      explain: "どちらか一方だけ逆にすると極が入れかわりますが、両方とも同時に逆にすると「逆の逆」になって、コイルの手前を流れる電流の向きが元に戻るので、極は変わりません！",
      draw(c) {
        U.drawLabGrid(c, 560, 230);
        U.drawBattery(c, 160, 95, 90, 34, false);
        c.fillStyle = "#dc2626";
        c.font = "900 14px sans-serif";
        c.textAlign = "center";
        c.fillText("① 電池を反転！", 160, 148);

        c.fillStyle = "#4f46e5";
        c.font = "900 24px sans-serif";
        c.fillText("＋", 280, 112);

        U.roundRectPath(c, 330, 78, 140, 36, 8);
        c.fillStyle = "#64748b";
        c.fill();
        for (let i = 0; i < 5; i++) {
          const x = 355 + i * 22;
          c.strokeStyle = "#d97706";
          c.lineWidth = 4.5;
          c.beginPath();
          c.moveTo(x + 8, 70);
          c.lineTo(x, 122);
          c.stroke();
        }
        c.fillStyle = "#dc2626";
        c.font = "900 14px sans-serif";
        c.fillText("② 巻き方も反転！", 400, 148);
      },
    },
  ];

  let currentIdx = 0;
  let score = 0;
  let answered = false;

  function renderQuestion() {
    const q = questions[currentIdx];
    answered = false;
    categoryEl.textContent = q.category;
    counterEl.textContent = `第 ${currentIdx + 1} 問 / 全 ${questions.length} 問`;
    scoreEl.textContent = String(score);
    progressBarEl.style.width = `${((currentIdx + 1) / questions.length) * 100}%`;
    questionEl.textContent = q.question;

    q.draw(ctx);

    const keys = ["ア", "イ", "ウ", "エ"];
    choicesEl.innerHTML = "";
    q.choices.forEach((choice, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "choice-btn";
      btn.innerHTML = `<span class="choice-key">${keys[idx]}</span><span>${choice}</span>`;
      btn.addEventListener("click", () => handleAnswer(idx, btn));
      choicesEl.appendChild(btn);
    });

    feedbackEl.classList.add("hidden");
    feedbackEl.classList.remove("is-correct", "is-wrong");
  }

  function handleAnswer(idx, clickedBtn) {
    if (answered) return;
    answered = true;
    const q = questions[currentIdx];
    const isCorrect = idx === q.answer;

    const allBtns = choicesEl.querySelectorAll(".choice-btn");
    allBtns.forEach((b, i) => {
      b.disabled = true;
      if (i === q.answer) b.classList.add("correct");
      else if (i === idx && !isCorrect) b.classList.add("wrong");
    });

    if (isCorrect) {
      score++;
      scoreEl.textContent = String(score);
      feedbackHeaderEl.textContent = "🎉 せいかい！！すごい！";
      feedbackEl.classList.add("is-correct");
      U.sfx.correct();
    } else {
      feedbackHeaderEl.textContent = "💡 おしい！ここでしっかりおぼえよう";
      feedbackEl.classList.add("is-wrong");
      U.sfx.wrong();
    }

    feedbackTextEl.textContent = q.explain;
    nextBtn.textContent =
      currentIdx === questions.length - 1 ? "結果を見る 🏆" : "つぎの問題へ ➡️";
    feedbackEl.classList.remove("hidden");
  }

  function showResult() {
    quizBodyEl.classList.add("hidden");
    quizResultEl.classList.remove("hidden");
    resultScoreEl.textContent = `${questions.length} 問中 ${score} 問 せいかい！`;

    let medal = "🥉";
    let rank = "じしゃくチャレンジャー";
    let comment = "よくがんばったね！まちがえたところをラボでもう一度動かして確かめてみよう！";

    if (score === questions.length) {
      medal = "👑";
      rank = "中学受験マグネット博士！";
      comment = "パーフェクト！！磁石・右ねじの法則・電磁石、ぜんぶバッチリ理解できているよ！";
    } else if (score >= 8) {
      medal = "🏆";
      rank = "でんじしゃくマスター";
      comment = "すばらしい成績！あとちょっとで満点だよ！中学受験の本番でも自信をもってね！";
    } else if (score >= 5) {
      medal = "🥈";
      rank = "じしゃく探検隊";
      comment = "半分以上せいかい！右ねじの法則や電池のつなぎ方をラボで復習するとさらに強くなるよ！";
    }

    resultMedalEl.textContent = medal;
    resultTitleEl.textContent = `ランク認定：${rank}`;
    resultCommentEl.textContent = comment;
    rankTextEl.textContent = rank;
    U.sfx.correct();
  }

  nextBtn.addEventListener("click", () => {
    U.sfx.click();
    if (currentIdx < questions.length - 1) {
      currentIdx++;
      renderQuestion();
    } else {
      showResult();
    }
  });

  document.getElementById("quiz-retry-btn").addEventListener("click", () => {
    currentIdx = 0;
    score = 0;
    quizResultEl.classList.add("hidden");
    quizBodyEl.classList.remove("hidden");
    renderQuestion();
    U.sfx.click();
  });

  renderQuestion();

  return {
    refresh() {
      if (!quizResultEl.classList.contains("hidden")) return;
      questions[currentIdx].draw(ctx);
    },
  };
})();
