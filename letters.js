
(() => {
  "use strict";

  // ==========================================
  // Ataoawa Letters · Supabase Edition
  // ==========================================

  const SUPABASE_URL = "https://ienugnlfjayvvduljjhv.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_uEB5iAxxUL5oEfuygNFtng_mKgk2NkG";

  const form = document.getElementById("letterForm");
  const textarea = document.getElementById("letterMessage");
  const count = document.getElementById("charCount");
  const overlay = document.getElementById("sendOverlay");
  const flyingEnvelope = document.getElementById("flyingEnvelope");
  const success = document.getElementById("sendSuccess");
  const modal = document.getElementById("letterModal");
  const toast = document.getElementById("toast");
  const notesGrid = document.getElementById("notesGrid");
  const sendButton = form.querySelector('button[type="submit"]');

  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  document.getElementById("yearText").textContent =
    new Date().getFullYear();

  // Supabase SDK must be loaded before this file.
  if (!window.supabase || !window.supabase.createClient) {
    showToast("信箱服务暂时无法连接，请稍后再试。");
    console.error("Supabase SDK 未加载。");
    return;
  }

  const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
  );

  // ==========================================
  // Basic UI
  // ==========================================

  textarea.addEventListener("input", () => {
    count.textContent = textarea.value.length;
  });

  let toastTimer = null;

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");

    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toast.classList.remove("show");
    }, 2800);
  }

  function formatDate(value) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "";
    }

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}.${month}.${day}`;
  }

  // ==========================================
  // Cute particles
  // ==========================================

  function burst(x, y, amount = 9) {
    const faces = [
      "(๑˃̵ᴗ˂̵)و",
      "(｡･ω･｡)",
      "(～￣▽￣)～",
      "✧",
      "♡",
      "✿",
      "(≧▽≦)",
      "☆"
    ];

    for (let i = 0; i < amount; i++) {
      const particle = document.createElement("span");

      particle.className = "particle";
      particle.textContent =
        faces[Math.floor(Math.random() * faces.length)];

      particle.style.left = `${x}px`;
      particle.style.top = `${y}px`;

      particle.style.setProperty(
        "--dx",
        `${Math.round((Math.random() - 0.5) * 190)}px`
      );

      particle.style.setProperty(
        "--dy",
        `${Math.round(-35 - Math.random() * 125)}px`
      );

      particle.style.setProperty(
        "--rot",
        `${Math.round((Math.random() - 0.5) * 70)}deg`
      );

      document.body.appendChild(particle);

      particle.addEventListener(
        "animationend",
        () => particle.remove(),
        { once: true }
      );
    }
  }

  // ==========================================
  // Letter modal
  // ==========================================

  function openLetter(card, event) {
    const note = card.querySelector(".sticky-note");
    const rect = note.getBoundingClientRect();

    const x = event.clientX || rect.left + rect.width / 2;
    const y = event.clientY || rect.top + rect.height / 2;

    burst(x, y, reduceMotion ? 3 : 11);

    document.getElementById("modalMessage").textContent =
      card.dataset.message || "";

    document.getElementById("modalReply").textContent =
      card.dataset.reply || "";

    document.getElementById("modalDate").textContent =
      card.dataset.date || "";

    window.setTimeout(
      () => modal.classList.add("open"),
      reduceMotion ? 0 : 160
    );

    modal.setAttribute("aria-hidden", "false");
  }

  function closeModal() {
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
  }

  document.getElementById("closeModal").addEventListener(
    "click",
    closeModal
  );

  modal.addEventListener("click", (event) => {
    if (event.target === modal) {
      closeModal();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeModal();
    }
  });

  // Event delegation: works for both existing and newly loaded cards.
  notesGrid.addEventListener("click", (event) => {
    const note = event.target.closest(".sticky-note");

    if (!note) return;

    const card = note.closest(".note-card");

    if (card) {
      openLetter(card, event);
    }
  });

  // ==========================================
  // Mouse-follow effect
  // ==========================================

  if (
    window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
    !reduceMotion
  ) {
    let pointerX = 0;
    let pointerY = 0;

    window.addEventListener("pointermove", (event) => {
      pointerX = event.clientX / window.innerWidth - 0.5;
      pointerY = event.clientY / window.innerHeight - 0.5;
    });

    function animateCards() {
      document.querySelectorAll(".note-card").forEach((card, index) => {
        if (card.dataset.pointerReady === "true") return;

        card.dataset.pointerReady = "true";

        let currentX = 0;
        let currentY = 0;

        const strength = 5 + (index % 3) * 2;

        function animate() {
          const targetX = pointerX * strength;
          const targetY = pointerY * strength;

          currentX += (targetX - currentX) * 0.045;
          currentY += (targetY - currentY) * 0.045;

          card.style.transform =
            `translate3d(${currentX}px, ${currentY}px, 0)`;

          requestAnimationFrame(animate);
        }

        requestAnimationFrame(animate);
      });
    }

    animateCards();

    const observer = new MutationObserver(() => {
      animateCards();
    });

    observer.observe(notesGrid, {
      childList: true
    });
  }

  // ==========================================
  // Public letter wall
  // ==========================================

  function createLetterCard(letter, index) {
    const card = document.createElement("article");
    card.className = "note-card";

    card.dataset.message = letter.question;
    card.dataset.reply = letter.answer;
    card.dataset.date = formatDate(letter.created_at);

    const isBlue = index % 2 === 0;

    const note = document.createElement("button");
    note.type = "button";
    note.className = `sticky-note ${isBlue ? "blue-note" : "lavender-note"}`;

    if (index % 3 === 2) {
      note.classList.add("note-tilt-left");
    }

    note.setAttribute("aria-label", "展开一封匿名信");

    const tape = document.createElement("span");
    tape.className = "tape";

    const label = document.createElement("span");
    label.className = "note-label";
    label.textContent = "一封匿名来信";

    const labelIcon = document.createElement("i");
    labelIcon.textContent = ["✧", "♡", "✿"][index % 3];
    label.appendChild(labelIcon);

    const message = document.createElement("span");
    message.className = "note-message";
    message.textContent = letter.question;

    const date = document.createElement("span");
    date.className = "note-date";
    date.textContent = formatDate(letter.created_at);

    note.append(tape, label, message, date);

    const reply = document.createElement("div");
    reply.className =
      `reply-peek ${isBlue ? "lavender-reply" : "blue-reply"}`;

    const replyLabel = document.createElement("span");
    replyLabel.textContent = "↳ Ataoawa 的回复";

    const replyText = document.createElement("p");
    replyText.textContent =
      letter.answer.length > 55
        ? `${letter.answer.slice(0, 55)}……`
        : letter.answer;

    reply.append(replyLabel, replyText);

    const sparkle = document.createElement("span");
    sparkle.className = "card-sparkle";
    sparkle.textContent = index % 2 === 0 ? "✦" : "✧";

    card.append(note, reply, sparkle);

    return card;
  }

  async function loadPublishedLetters() {
    notesGrid.replaceChildren();

    const { data, error } = await supabaseClient
      .from("questions")
      .select("id, question, answer, created_at")
      .eq("is_published", true)
      .not("answer", "is", null)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("读取公开信件失败：", error);
      showToast("暂时无法读取信件墙，请稍后再试。");
      return;
    }

    if (!data || data.length === 0) {
      const empty = document.createElement("p");
      empty.textContent =
        "这里暂时还没有公开信件。也许第一张便利贴，会来自你呢？♡";

      empty.style.gridColumn = "1 / -1";
      empty.style.textAlign = "center";
      empty.style.padding = "45px 15px";
      empty.style.color = "#7890a7";
      empty.style.fontSize = "13px";

      notesGrid.appendChild(empty);
      return;
    }

    data.forEach((letter, index) => {
      notesGrid.appendChild(createLetterCard(letter, index));
    });
  }

  // Reading public letters does not create an anonymous account.
  loadPublishedLetters();

  // ==========================================
  // Anonymous authentication
  // ==========================================

  async function ensureAnonymousSession() {
    const { data, error } = await supabaseClient.auth.getSession();

    if (error) {
      throw error;
    }

    if (data.session) {
      return data.session;
    }

    const { data: signInData, error: signInError } =
      await supabaseClient.auth.signInAnonymously();

    if (signInError) {
      throw signInError;
    }

    if (!signInData.session) {
      throw new Error("匿名身份创建失败，请稍后再试。");
    }

    return signInData.session;
  }

  // ==========================================
  // Real submission
  // ==========================================

  function playSendAnimation() {
    overlay.classList.remove("open");
    overlay.setAttribute("aria-hidden", "false");

    success.classList.remove("show");

    flyingEnvelope.style.animation = "none";
    void flyingEnvelope.offsetWidth;
    flyingEnvelope.style.animation = "";

    overlay.classList.add("open");

    if (reduceMotion) {
      flyingEnvelope.style.opacity = "0";
      success.classList.add("show");
    } else {
      window.setTimeout(() => {
        success.classList.add("show");
      }, 2100);
    }
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const message = textarea.value.trim();

    if (!message) {
      showToast("先写下一点内容吧 (｡･ω･｡)");
      textarea.focus();
      return;
    }

    if (message.length > 2000) {
      showToast("信件内容不能超过 2000 个字。");
      return;
    }

    sendButton.disabled = true;
    sendButton.textContent = "正在寄出…";

    try {
      // 1. Create an anonymous identity only when the visitor sends a letter.
      await ensureAnonymousSession();

      // 2. Save the letter to Supabase.
      // Do not request returned rows: unpublished letters are intentionally
      // invisible to ordinary visitors under the current SELECT RLS policy.
      const { error } = await supabaseClient
        .from("questions")
        .insert({
          question: message,
          answer: null,
          answered_at: null,
          is_published: false
        });

      if (error) {
        throw error;
      }

      // 3. Only play the success animation after the database confirms insert.
      playSendAnimation();

      // Refresh the public wall in case the visitor later browses it.
      loadPublishedLetters();

    } catch (error) {
      console.error("寄出信件失败：", error);

      const messageText =
        error && error.message
          ? error.message
          : "暂时无法寄出，请稍后再试。";

      showToast(`寄出失败：${messageText}`);

      sendButton.disabled = false;
      sendButton.innerHTML = '把信寄出去 <span>↗</span>';
    }
  });

  // ==========================================
  // Success actions
  // ==========================================

  document.getElementById("writeAgain").addEventListener("click", () => {
    overlay.classList.remove("open");
    overlay.setAttribute("aria-hidden", "true");

    textarea.value = "";
    count.textContent = "0";

    sendButton.disabled = false;
    sendButton.innerHTML = '把信寄出去 <span>↗</span>';

    window.setTimeout(() => {
      textarea.focus();

      document.getElementById("writePanel").scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "center"
      });
    }, 260);
  });

  document.getElementById("browseLetters").addEventListener("click", () => {
    overlay.classList.remove("open");
    overlay.setAttribute("aria-hidden", "true");

    document.getElementById("letterWall").scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start"
    });

    burst(
      window.innerWidth / 2,
      window.innerHeight * 0.72,
      7
    );
  });

})();
