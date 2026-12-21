(() => {
  const updateCartBadges = () => {
    const count = window.CafeCart.getCount();
    document.querySelectorAll("[data-cart-count]").forEach((badge) => {
      badge.textContent = String(count);
      badge.hidden = count === 0;
    });
  };

  const showToast = (message, kind = "success") => {
    let toast = document.querySelector(".toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.className = "toast";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      document.body.append(toast);
    }
    toast.textContent = message;
    toast.dataset.kind = kind;
    toast.classList.add("is-visible");
    window.clearTimeout(showToast.timeoutId);
    showToast.timeoutId = window.setTimeout(() => toast.classList.remove("is-visible"), 2800);
  };

  const reportError = (error) => {
    console.error(error);
    showToast(error.message || "Something went wrong. Please try again.", "error");
  };

  document.addEventListener("DOMContentLoaded", () => {
    updateCartBadges();
    window.addEventListener("cafe:cartchange", updateCartBadges);
    document.querySelectorAll(".mobile-toggle").forEach((button) => {
      button.addEventListener("click", () => {
        const nav = document.getElementById(button.getAttribute("aria-controls"));
        const isOpen = button.getAttribute("aria-expanded") === "true";
        button.setAttribute("aria-expanded", String(!isOpen));
        nav.classList.toggle("is-open", !isOpen);
      });
    });
    document.addEventListener("click", (event) => {
      const button = event.target.closest(".add-to-cart");
      if (!button) return;
      try {
        window.CafeCart.addItem(button.dataset.productId);
        showToast(`${window.CafeProducts.getById(button.dataset.productId).name} added to your order.`);
      } catch (error) {
        reportError(error);
      }
    });
  });

  window.CafeUi = { showToast, reportError };
})();
