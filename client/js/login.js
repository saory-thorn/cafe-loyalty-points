(() => {
  document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("login-form");
    if (!form) return;
    const identifier = document.getElementById("login-identifier");
    const password = document.getElementById("login-password");
    const toggle = document.getElementById("toggle-password");
    const feedback = document.getElementById("login-feedback");
    const rememberMe = document.getElementById("remember-me");
    const forgotPassword = document.getElementById("forgot-password");

    toggle.addEventListener("click", () => {
      const showPassword = password.type === "password";
      password.type = showPassword ? "text" : "password";
      toggle.textContent = showPassword ? "Hide" : "Show";
      toggle.setAttribute("aria-label", `${showPassword ? "Hide" : "Show"} password`);
      toggle.setAttribute("aria-pressed", String(showPassword));
    });

    identifier.addEventListener("input", () => {
      feedback.hidden = true;
    });
    password.addEventListener("input", () => { feedback.hidden = true; });
    forgotPassword.addEventListener("click", (event) => {
      event.preventDefault();
      feedback.dataset.kind = "error";
      feedback.textContent = "Password reset is not available in this front-end demo. Please contact an administrator.";
      feedback.hidden = false;
    });
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;

      try {
        const account = await window.CafeAuth.login(identifier.value.trim(), password.value, rememberMe.checked);
        feedback.dataset.kind = "success";
        feedback.textContent = `Welcome back, ${account.name}. Opening your dashboard…`;
        feedback.hidden = false;
        password.value = "";
        window.location.href = window.CafeAuth.dashboardUrl(account.role);
      } catch (error) {
        feedback.dataset.kind = "error";
        feedback.textContent = error.message || "We couldn't sign you in. Check your details and try again.";
        feedback.hidden = false;
      }
    });
  });
})();
