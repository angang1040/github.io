// メインコントローラー（タブ切替・60fpsアニメーションループ・サウンド設定）
(function () {
  const U = window.LabUtils;
  const tabs = document.querySelectorAll(".nav-tab");
  const sections = document.querySelectorAll(".lab-section");
  const soundToggle = document.getElementById("sound-toggle");

  let activeTab = "magnet";

  function switchTab(tabName) {
    activeTab = tabName;
    tabs.forEach((btn) => {
      const isMatch = btn.dataset.tab === tabName;
      btn.classList.toggle("active", isMatch);
      btn.setAttribute("aria-selected", String(isMatch));
    });
    sections.forEach((sec) => {
      sec.classList.toggle("active", sec.id === `tab-${tabName}`);
    });

    window.MagnetLab.setActive(tabName === "magnet");
    window.CurrentLab.setActive(tabName === "current");
    window.ElectromagnetLab.setActive(tabName === "electromagnet");
    if (tabName === "quiz") {
      window.QuizLab.refresh();
    }
    U.sfx.click();
  }

  tabs.forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  soundToggle.addEventListener("click", () => {
    const next = !U.isSoundEnabled();
    U.setSoundEnabled(next);
    soundToggle.setAttribute("aria-pressed", String(next));
    soundToggle.querySelector(".sound-icon").textContent = next ? "🔊" : "🔇";
    soundToggle.querySelector(".sound-label").textContent = next ? "音 ON" : "音 OFF";
    if (next) U.sfx.click();
  });

  // メインアニメーションループ
  let lastTs = performance.now();
  function frame(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    if (activeTab === "magnet") {
      window.MagnetLab.update(dt);
    } else if (activeTab === "current") {
      window.CurrentLab.update(dt);
    } else if (activeTab === "electromagnet") {
      window.ElectromagnetLab.update(dt);
    }

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();
