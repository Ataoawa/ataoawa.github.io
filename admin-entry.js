
(() => {
  "use strict";

  const SUPABASE_URL = "https://ienugnlfjayvvduljjhv.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_uEB5iAxxUL5oEfuygNFtng_mKgk2NkG";

  const entry = document.getElementById("adminEntry");
  const overlay = document.getElementById("adminLoginOverlay");
  const closeButton = document.getElementById("adminLoginClose");
  const form = document.getElementById("adminLoginForm");
  const emailInput = document.getElementById("adminEmail");
  const passwordInput = document.getElementById("adminPassword");
  const submitButton = document.getElementById("adminLoginSubmit");
  const errorText = document.getElementById("adminLoginError");

  if (!window.supabase || !window.supabase.createClient) {
    console.error("Supabase SDK 未加载。");
    return;
  }

  const client = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
  );

  function openLogin() {
    overlay.classList.add("open");
    overlay.setAttribute("aria-hidden", "false");
    errorText.textContent = "";

    window.setTimeout(() => emailInput.focus(), 250);
  }

  function closeLogin() {
    overlay.classList.remove("open");
    overlay.setAttribute("aria-hidden", "true");
    errorText.textContent = "";
    form.reset();
  }

  entry.addEventListener("click", openLogin);
  closeButton.addEventListener("click", closeLogin);

  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) {
      closeLogin();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && overlay.classList.contains("open")) {
      closeLogin();
    }
  });

  function showError(message) {
    errorText.textContent = message;
    form.classList.remove("shake");
    void form.offsetWidth;
    form.classList.add("shake");
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    if (!email || !password) {
      showError("请填写完整的登录信息。");
      return;
    }

    submitButton.disabled = true;
    submitButton.innerHTML = "正在验证…";
    errorText.textContent = "";

    try {
      const { data, error } = await client.auth.signInWithPassword({
        email,
        password
      });

      if (error) throw error;

      if (!data.session) {
        throw new Error("登录状态创建失败，请重试。");
      }

      const { data: isAdmin, error: checkError } =
        await client.rpc("is_site_admin");

      if (checkError) {
        throw checkError;
      }

      if (isAdmin !== true) {
        await client.auth.signOut();
        throw new Error("这个账号没有管理员权限。");
      }

      window.location.href = "admin.html";

    } catch (error) {
      console.error("管理员登录失败：", error);

      const message = error?.message || "";

      if (message.includes("Invalid login credentials")) {
        showError("邮箱或密码不正确。");
      } else if (message.includes("Email not confirmed")) {
        showError("邮箱尚未验证，请先完成邮箱验证。");
      } else if (
        message.includes("管理员权限") ||
        message.includes("is_site_admin")
      ) {
        showError(message.includes("管理员权限")
          ? message
          : "管理员权限验证失败，请稍后再试。");
      } else {
        showError("验证失败，请检查网络或稍后再试。");
      }

    } finally {
      submitButton.disabled = false;
      submitButton.innerHTML = '验证身份 <span>↗</span>';
    }
  });
})();
