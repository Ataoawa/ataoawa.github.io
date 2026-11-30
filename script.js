(() => {
  const dateEl = document.getElementById("dateText");
  const timeEl = document.getElementById("timeText");
  const yearEl = document.getElementById("yearText");
  const timeBlock = document.getElementById("timeBlock");
  const hero = document.querySelector(".hero");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const updateClock = () => {
    const now = new Date();
    const weekdays = ["可怜星期日", "苦难星期一", "漫长星期二", "一般的星期三", "疯狂！星期四！", "爽爽爽！星期五！", "爽玩星期六"];
    dateEl.textContent = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日  ${weekdays[now.getDay()]}`;
    timeEl.textContent = now.toLocaleTimeString("zh-CN", { hour12: false });
    yearEl.textContent = now.getFullYear();
  };
  updateClock();
  setInterval(updateClock, 1000);

  if (!reduceMotion && hero && timeBlock) {
    let frame = null;
    hero.addEventListener("pointermove", (event) => {
      if (event.pointerType === "touch") return;
      const rect = hero.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      if (frame) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const pieces = timeBlock.querySelectorAll("[data-depth]");
        pieces.forEach((piece) => {
          const depth = Number(piece.dataset.depth || 1);
          piece.style.transform = `translate3d(${x * depth * -13}px, ${y * depth * -9}px, 0)`;
        });
        timeBlock.style.transform = `translate3d(calc(-50% + ${x * -5}px), ${y * -3}px, 0)`;
      });
    });
    hero.addEventListener("pointerleave", () => {
      timeBlock.querySelectorAll("[data-depth]").forEach((piece) => {
        piece.style.transform = "translate3d(0,0,0)";
      });
      timeBlock.style.transform = "translateX(-50%)";
    });
  }
})();
