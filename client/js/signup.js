(() => {
  document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("signup-form");
    if (!form) return;
    const phone = document.getElementById("signup-phone");
    const password = document.getElementById("signup-password");
    const confirmPassword = document.getElementById("signup-confirm-password");
    const feedback = document.getElementById("signup-feedback");

    const validatePhone = () => {
      const digits = phone.value.replace(/\D/g, "").length;
      phone.setCustomValidity(digits >= 7 && digits <= 15 ? "" : "Enter a valid phone number.");
    };
    const validatePasswords = () => {
      confirmPassword.setCustomValidity(
        confirmPassword.value === password.value ? "" : "Passwords do not match."
      );
    };

    phone.addEventListener("input", () => {
      phone.setCustomValidity("");
      feedback.hidden = true;
    });
    password.addEventListener("input", () => {
      validatePasswords();
      feedback.hidden = true;
    });
    confirmPassword.addEventListener("input", () => {
      validatePasswords();
      feedback.hidden = true;
    });

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      validatePhone();
      validatePasswords();
      if (!form.reportValidity()) return;

      try {
        const account = await window.CafeAuth.register({
          name: document.getElementById("signup-name").value,
          phone: phone.value,
          email: document.getElementById("signup-email").value,
          password: password.value
        });
        feedback.dataset.kind = "success";
        feedback.textContent = `Welcome to CaféLoyalty, ${account.name}.`;
        feedback.hidden = false;
        form.reset();
        window.location.replace(window.CafeAuth.dashboardUrl(account.role));
      } catch (error) {
        feedback.dataset.kind = "error";
        feedback.textContent = error.message || "We couldn't create your account. Please try again.";
        feedback.hidden = false;
      }
    });
  });
})();
