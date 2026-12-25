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

  const updateAccountNavigation = () => {
    if (!window.CafeAuth) return;
    let session;
    try {
      session = window.CafeAuth.getSession();
      if (session?.role === "customer" && window.CafeLoyalty) {
        const customer = window.CafeLoyalty.ensureCustomer(session.name, session.phone);
        window.CafeLoyalty.setActivePhone(customer.phone);
      }
    } catch (error) {
      reportError(error);
      return;
    }

    const actions = document.querySelector(".header-actions");
    const navigation = document.querySelector(".primary-nav");
    const login = actions?.querySelector(".header-login");
    const signup = actions?.querySelector(".header-signup");
    if (!actions || !navigation || !login || !signup) return;
    const existingAccountLink = navigation.querySelector("[data-account-link]");
    const existingLogout = actions.querySelector("[data-account-logout]");
    const existingAccountMenu = actions.querySelector("[data-account-menu]");
    if (existingAccountLink) existingAccountLink.remove();
    if (existingLogout) existingLogout.remove();
    if (existingAccountMenu) existingAccountMenu.remove();
    login.hidden = Boolean(session);
    signup.hidden = Boolean(session);
    if (!session) return;

    if (session.role === "customer") {
      const menu = document.createElement("details");
      menu.className = "account-menu";
      menu.dataset.accountMenu = "";

      const summary = document.createElement("summary");
      summary.setAttribute("aria-label", "Open account menu");
      const avatar = document.createElement("span");
      avatar.className = "account-avatar";
      const profileImage = localStorage.getItem(`cafeLoyaltyProfilePhoto:${session.phone.replace(/\D/g, "")}`);
      if (profileImage) {
        const image = document.createElement("img");
        image.src = profileImage;
        image.alt = "";
        avatar.append(image);
      } else {
        avatar.textContent = session.name.trim().charAt(0).toUpperCase() || "C";
      }
      summary.append(avatar);

      const panel = document.createElement("div");
      panel.className = "account-menu-panel";
      const identity = document.createElement("div");
      identity.className = "account-menu-identity";
      const accountName = document.createElement("strong");
      accountName.textContent = session.name;
      const accountEmail = document.createElement("span");
      accountEmail.textContent = session.email;
      identity.append(accountName, accountEmail);

      const profileLink = document.createElement("a");
      profileLink.className = "account-menu-link";
      profileLink.href = window.CafeAuth.profileUrl();
      profileLink.textContent = "My Profile";

      const logout = document.createElement("button");
      logout.className = "account-menu-logout";
      logout.dataset.accountLogout = "";
      logout.type = "button";
      logout.textContent = "Logout";
      logout.addEventListener("click", () => {
        window.CafeAuth.logout();
        window.location.replace(window.CafeAuth.homeUrl());
      });

      panel.append(identity, profileLink, logout);
      menu.append(summary, panel);
      const cartLink = actions.querySelector(".cart-link");
      const mobileToggle = actions.querySelector(".mobile-toggle");
      actions.insertBefore(menu, cartLink || mobileToggle);
      return;
    }

    const accountLink = document.createElement("a");
    accountLink.className = "account-nav-link";
    accountLink.dataset.accountLink = "";
    accountLink.textContent = session.role === "staff" ? "Staff Dashboard" : "Admin Dashboard";
    accountLink.href = window.CafeAuth.dashboardUrl(session.role);

    const logout = document.createElement("button");
    logout.className = "header-logout";
    logout.dataset.accountLogout = "";
    logout.type = "button";
    logout.textContent = "Logout";
    logout.addEventListener("click", () => {
      window.CafeAuth.logout();
      window.location.replace(window.CafeAuth.homeUrl());
    });

    navigation.append(accountLink);
    const cartLink = actions.querySelector(".cart-link");
    const mobileToggle = actions.querySelector(".mobile-toggle");
    actions.insertBefore(logout, cartLink || mobileToggle);
  };

  document.addEventListener("DOMContentLoaded", () => {
    updateCartBadges();
    updateAccountNavigation();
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
