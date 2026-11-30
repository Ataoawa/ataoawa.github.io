(() => {
  "use strict";

  const SUPABASE_URL = "https://ienugnlfjayvvduljjhv.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_uEB5iAxxUL5oEfuygNFtng_mKgk2NkG";
  const ADMIN_DISPLAY_NAME = "Ataoawa";

  const $ = (id) => document.getElementById(id);
  const els = {
    displayName: $("adminDisplayName"),
    pendingCount: $("pendingCount"),
    publishedCount: $("publishedCount"),
    totalCount: $("totalCount"),
    pendingTabCount: $("pendingTabCount"),
    publishedTabCount: $("publishedTabCount"),
    pendingTab: $("pendingTab"),
    publishedTab: $("publishedTab"),
    mailList: $("mailList"),
    mailDetail: $("mailDetail"),
    refresh: $("refreshButton"),
    logout: $("logoutButton"),
    deleteOverlay: $("deleteOverlay"),
    cancelDelete: $("cancelDelete"),
    confirmDelete: $("confirmDelete"),
    toast: $("adminToast")
  };

  if (!window.supabase?.createClient) {
    document.body.innerHTML = '<main style="padding:40px;font-family:sans-serif;color:#345">Supabase SDK 加载失败，请刷新页面或检查网络。</main>';
    return;
  }

  const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
  let pendingLetters = [];
  let publishedLetters = [];
  let currentTab = "pending";
  let selectedId = null;
  let deleteTargetId = null;
  let toastTimer = null;

  els.displayName.textContent = ADMIN_DISPLAY_NAME;

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char]);
  }

  function formatDate(value) {
    if (!value) return "时间未知";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "时间未知";
    return date.toLocaleString("zh-CN", {
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hour12: false
    });
  }

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove("show"), 2800);
  }

  function activeLetters() {
    return currentTab === "pending" ? pendingLetters : publishedLetters;
  }

  function setTab(tab) {
    currentTab = tab;
    selectedId = null;
    els.pendingTab.classList.toggle("active", tab === "pending");
    els.publishedTab.classList.toggle("active", tab === "published");
    els.pendingTab.setAttribute("aria-selected", String(tab === "pending"));
    els.publishedTab.setAttribute("aria-selected", String(tab === "published"));
    renderList();
    renderDetail(null);
  }

  async function verifyAdmin() {
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) throw sessionError;
    if (!sessionData.session) {
      window.location.replace("index.html");
      return false;
    }

    const { data: isAdmin, error } = await supabase.rpc("is_site_admin");
    if (error || isAdmin !== true) {
      await supabase.auth.signOut();
      window.location.replace("index.html");
      return false;
    }
    return true;
  }

  async function loadLetters() {
    els.refresh.disabled = true;
    els.mailList.innerHTML = '<div class="mail-loading">正在整理信件……</div>';

    try {
      const [pendingResult, publishedResult] = await Promise.all([
        supabase.from("questions")
          .select("id, question, created_at")
          .is("answer", null)
          .eq("is_published", false)
          .order("created_at", { ascending: true }),
        supabase.from("questions")
          .select("id, question, answer, created_at, answered_at")
          .eq("is_published", true)
          .not("answer", "is", null)
          .order("answered_at", { ascending: false })
      ]);

      if (pendingResult.error) throw pendingResult.error;
      if (publishedResult.error) throw publishedResult.error;

      pendingLetters = pendingResult.data || [];
      publishedLetters = publishedResult.data || [];

      els.pendingCount.textContent = pendingLetters.length;
      els.publishedCount.textContent = publishedLetters.length;
      els.totalCount.textContent = pendingLetters.length + publishedLetters.length;
      els.pendingTabCount.textContent = pendingLetters.length;
      els.publishedTabCount.textContent = publishedLetters.length;

      const stillExists = activeLetters().some((letter) => letter.id === selectedId);
      if (!stillExists) selectedId = null;
      renderList();
      renderDetail(activeLetters().find((letter) => letter.id === selectedId) || null);
    } catch (error) {
      console.error("读取信件失败：", error);
      els.mailList.innerHTML = '<div class="mail-empty">信件读取失败。<br>请检查网络或刷新重试。</div>';
      showToast("读取信件失败：" + (error.message || "未知错误"));
    } finally {
      els.refresh.disabled = false;
    }
  }

  function renderList() {
    const letters = activeLetters();
    if (!letters.length) {
      els.mailList.innerHTML = `<div class="mail-empty">${currentTab === "pending" ? "目前没有等待回复的信件。<br>今天的信箱很安静呢。 ✿" : "还没有公开的信件。<br>等第一封被认真回应的话吧。 ♡"}</div>`;
      return;
    }

    els.mailList.innerHTML = letters.map((letter) => `
      <button class="mail-item ${letter.id === selectedId ? "selected" : ""}" type="button" data-id="${escapeHTML(letter.id)}">
        <span class="mail-item-top"><span>${formatDate(letter.created_at)}</span><span>${currentTab === "pending" ? "待回复" : "已公开"}</span></span>
        <span class="mail-item-preview">${escapeHTML(letter.question)}</span>
      </button>
    `).join("");

    els.mailList.querySelectorAll(".mail-item").forEach((button) => {
      button.addEventListener("click", () => {
        selectedId = button.dataset.id;
        renderList();
        renderDetail(activeLetters().find((letter) => letter.id === selectedId) || null);
      });
    });
  }

  function renderDetail(letter) {
    if (!letter) {
      els.mailDetail.innerHTML = `
        <div class="detail-placeholder">
          <span>✉</span><h3>选择一封信吧。</h3>
          <p>每一封信，都值得被认真读完。</p>
        </div>`;
      return;
    }

    const isPending = currentTab === "pending";
    els.mailDetail.innerHTML = `
      <p class="detail-date">收到于 ${formatDate(letter.created_at)}</p>
      <p class="detail-label">VISITOR'S LETTER</p>
      <div class="letter-content">${escapeHTML(letter.question)}</div>
      ${isPending ? `
        <label class="detail-label" for="replyInput">YOUR REPLY</label>
        <textarea class="reply-textarea" id="replyInput" maxlength="4000" placeholder="认真想一想，再写下你的回应吧……"></textarea>
        <div class="detail-actions">
          <button class="action-button primary" id="publishReplyButton" type="button">回复并公开 ↗</button>
          <button class="action-button danger" id="deleteLetterButton" type="button">删除信件</button>
        </div>
      ` : `
        <p class="detail-label">YOUR REPLY · ${formatDate(letter.answered_at)}</p>
        <textarea class="reply-textarea" id="replyInput" maxlength="4000">${escapeHTML(letter.answer || "")}</textarea>
        <div class="detail-actions">
          <button class="action-button primary" id="saveReplyButton" type="button">保存修改</button>
          <button class="action-button danger" id="deleteLetterButton" type="button">删除信件</button>
        </div>
      `}
    `;

    const deleteButton = $("deleteLetterButton");
    deleteButton?.addEventListener("click", () => openDeleteDialog(letter.id));

    if (isPending) {
      $("publishReplyButton")?.addEventListener("click", () => saveReply(letter.id, true));
    } else {
      $("saveReplyButton")?.addEventListener("click", () => saveReply(letter.id, false));
    }
  }

  async function saveReply(id, publish) {
    const textarea = $("replyInput");
    const answer = textarea?.value.trim() || "";
    if (!answer) {
      showToast("先写下一点回应吧。");
      textarea?.focus();
      return;
    }
    if (answer.length > 4000) {
      showToast("回复不能超过 4000 个字符。");
      return;
    }

    const button = publish ? $("publishReplyButton") : $("saveReplyButton");
    if (button) {
      button.disabled = true;
      button.textContent = publish ? "正在回复……" : "正在保存……";
    }

    try {
      const update = {
        answer,
        answered_at: publish ? new Date().toISOString() : (publishedLetters.find((item) => item.id === id)?.answered_at || new Date().toISOString()),
        is_published: true
      };
      const { error } = await supabase.from("questions").update(update).eq("id", id);
      if (error) throw error;

      showToast(publish ? "回复已保存，并成功公开啦。♡" : "回复修改已保存。");
      await loadLetters();
      if (publish) setTab("published");
      selectedId = id;
      renderList();
      renderDetail(activeLetters().find((item) => item.id === id) || null);
    } catch (error) {
      console.error("保存回复失败：", error);
      showToast("保存失败：" + (error.message || "请稍后重试"));
      if (button) {
        button.disabled = false;
        button.textContent = publish ? "回复并公开 ↗" : "保存修改";
      }
    }
  }

  function openDeleteDialog(id) {
    deleteTargetId = id;
    els.deleteOverlay.classList.add("open");
    els.deleteOverlay.setAttribute("aria-hidden", "false");
    els.confirmDelete.focus();
  }

  function closeDeleteDialog() {
    deleteTargetId = null;
    els.deleteOverlay.classList.remove("open");
    els.deleteOverlay.setAttribute("aria-hidden", "true");
  }

  async function deleteLetter() {
    if (!deleteTargetId) return;
    const id = deleteTargetId;
    els.confirmDelete.disabled = true;
    els.confirmDelete.textContent = "正在删除…";

    try {
      const { error } = await supabase.from("questions").delete().eq("id", id);
      if (error) throw error;
      closeDeleteDialog();
      showToast("这封信已经删除。");
      selectedId = null;
      await loadLetters();
    } catch (error) {
      console.error("删除信件失败：", error);
      showToast("删除失败：" + (error.message || "请稍后重试"));
    } finally {
      els.confirmDelete.disabled = false;
      els.confirmDelete.textContent = "确认删除";
    }
  }

  els.pendingTab.addEventListener("click", () => setTab("pending"));
  els.publishedTab.addEventListener("click", () => setTab("published"));
  els.refresh.addEventListener("click", loadLetters);
  els.cancelDelete.addEventListener("click", closeDeleteDialog);
  els.confirmDelete.addEventListener("click", deleteLetter);
  els.deleteOverlay.addEventListener("click", (event) => {
    if (event.target === els.deleteOverlay) closeDeleteDialog();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && els.deleteOverlay.classList.contains("open")) closeDeleteDialog();
  });

  els.logout.addEventListener("click", async () => {
    els.logout.disabled = true;
    els.logout.textContent = "正在退出…";
    const { error } = await supabase.auth.signOut();
    if (error) {
      showToast("退出失败：" + error.message);
      els.logout.disabled = false;
      els.logout.textContent = "退出登录";
      return;
    }
    window.location.replace("index.html");
  });

  (async () => {
    try {
      const allowed = await verifyAdmin();
      if (allowed) await loadLetters();
    } catch (error) {
      console.error("管理员身份验证失败：", error);
      showToast("身份验证失败，请重新登录。");
      await supabase.auth.signOut();
      window.location.replace("index.html");
    }
  })();
})();
