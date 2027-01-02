(() => {
  "use strict";

  const ACCOUNTS_KEY = "cafeLoyalty.accounts.v2";
  const SESSION_KEY = "cafeLoyalty.session.v2";
  const RETURN_ROUTE_KEY = "cafeLoyalty.returnRoute.v2";
  const REDEMPTION_KEY = "cafeLoyalty.lastRedemption.v2";
  const REDEMPTIONS_KEY = "cafeLoyalty.redemptions.v1";
  const REWARDS_KEY = "cafeLoyalty.rewards.v1";
  const REDEMPTION_VALIDITY_MS = 7 * 24 * 60 * 60 * 1000;
  const DEMO_USERS = [
    { id: "demo-admin", name: "CaféLoyalty Admin", email: "admin@cafeloyalty.com", password: "Admin123!", role: "admin" },
    { id: "demo-staff", name: "CaféLoyalty Staff", email: "staff@cafeloyalty.com", password: "Staff123!", role: "staff" }
  ];
  const DEMO_CUSTOMERS = [
    {
      id: "demo-customer-sokry", name: "Sokry Ren", email: "sokry.ren@example.com", phone: "012846431",
      membershipId: "CL-ACZDNP", role: "customer", points: 80, photo: "", gender: "", birthday: "", address: "",
      preferences: { rewards: true, activity: true }, active: true,
      createdAt: "2026-12-01T00:00:00.000Z",
      history: [{ id: "demo-customer-welcome-points", description: "Welcome points", points: 80, date: "2026-12-01T00:00:00.000Z" }]
    }
  ];
  let REWARDS = [
    { name: "Espresso", category: "Coffee", description: "A bold, balanced shot with a smooth crema.", points: 50, image: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=800&q=85" },
    { name: "Americano", category: "Coffee", description: "Rich espresso softened with hot water.", points: 60, image: "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=800&q=85" },
    { name: "Cappuccino", category: "Coffee", description: "Espresso topped with velvety steamed milk and foam.", points: 80, image: "https://images.unsplash.com/photo-1570968915860-54d5c301fa9f?auto=format&fit=crop&w=800&q=85" },
    { name: "Café Latte", category: "Coffee", description: "A mellow espresso and silky steamed milk classic.", points: 70, image: "https://images.unsplash.com/photo-1561882468-9110e03e0f78?auto=format&fit=crop&w=800&q=85" },
    { name: "Mocha", category: "Coffee", description: "Espresso, chocolate, and creamy steamed milk.", points: 90, image: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=800&q=85" },
    { name: "Caramel Macchiato", category: "Coffee", description: "Espresso and steamed milk finished with caramel.", points: 100, image: "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=800&q=85" },
    { name: "Iced Matcha Latte", category: "Other Drinks", description: "Earthy matcha whisked smooth over cold milk.", points: 50, image: "https://images.unsplash.com/photo-1515823064-d6e0c04616a7?auto=format&fit=crop&w=800&q=85" },
    { name: "Strawberry Smoothie", category: "Other Drinks", description: "A cool, fruity blend of strawberries and yogurt.", points: 60, image: "https://images.unsplash.com/photo-1553530666-ba11a7da3888?auto=format&fit=crop&w=800&q=85" },
    { name: "Chocolate Milk", category: "Other Drinks", description: "Creamy chilled milk with a generous cocoa finish.", points: 70, image: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=800&q=85" },
    { name: "Iced Lemon Tea", category: "Other Drinks", description: "Refreshing black tea brightened with fresh lemon.", points: 80, image: "https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=800&q=85" },
    { name: "Chocolate Chip Cookie", category: "Cookies and Bakery", description: "A golden-baked cookie filled with chocolate chips.", points: 50, image: "https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&w=800&q=85" },
    { name: "Butter Cookie", category: "Cookies and Bakery", description: "A crisp, buttery biscuit with a delicate crumb.", points: 60, image: "https://images.unsplash.com/photo-1558961363-fa8fdf82db35?auto=format&fit=crop&w=800&q=85" },
    { name: "Croissant", category: "Cookies and Bakery", description: "Flaky, golden layers baked fresh for your break.", points: 100, image: "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=800&q=85" },
    { name: "Chocolate Muffin", category: "Cookies and Bakery", description: "A soft chocolate muffin with a rich cocoa center.", points: 120, image: "https://images.unsplash.com/photo-1607958996333-41aef7caefaa?auto=format&fit=crop&w=800&q=85" },
    { name: "Cheesecake", category: "Cookies and Bakery", description: "Silky, creamy cheesecake with a buttery crumb base.", points: 150, image: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=85" }
  ];
  const ROUTES = new Set(["home", "about", "login", "signup", "profile", "points", "history", "rewards", "settings"]);
  const MEMBER_ROUTES = new Set(["profile", "points", "history", "rewards", "settings"]);
  let pendingPhoto = "";
  let photoChanged = false;
  let toastTimer;
  let redemptionPending = false;
  let pendingReward = null;

  const readAccounts = () => {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    const accounts = JSON.parse(raw);
    if (!Array.isArray(accounts)) throw new Error("Saved member data is invalid.");
    return accounts;
  };
  const saveAccounts = (accounts) => localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  const readRedemptions = () => {
    const raw = localStorage.getItem(REDEMPTIONS_KEY);
    if (!raw) return [];
    const redemptions = JSON.parse(raw);
    if (!Array.isArray(redemptions) || redemptions.some((entry) => !entry || typeof entry.id !== "string")) {
      throw new Error("Saved redemption data is invalid.");
    }
    return redemptions;
  };
  const saveRedemptions = (redemptions) => localStorage.setItem(REDEMPTIONS_KEY, JSON.stringify(redemptions));
  const loadRewards = () => {
    const raw = localStorage.getItem(REWARDS_KEY);
    if (!raw) {
      localStorage.setItem(REWARDS_KEY, JSON.stringify(REWARDS));
      return;
    }
    const rewards = JSON.parse(raw);
    if (!Array.isArray(rewards) || rewards.some((reward) => !reward
      || typeof reward.name !== "string" || typeof reward.category !== "string"
      || typeof reward.description !== "string" || typeof reward.image !== "string"
      || !Number.isInteger(reward.points) || reward.points < 1)) {
      throw new Error("Saved reward catalogue is invalid.");
    }
    REWARDS = REWARDS.map((canonicalReward) => {
      const savedReward = rewards.find((reward) => reward.name === canonicalReward.name);
      return savedReward ? { ...savedReward, points: canonicalReward.points } : canonicalReward;
    });
    const savedCanonicalRewards = JSON.stringify(REWARDS);
    if (JSON.stringify(rewards) !== savedCanonicalRewards) {
      localStorage.setItem(REWARDS_KEY, savedCanonicalRewards);
    }
  };
  const initializeDemoData = () => {
    loadRewards();
    const accounts = readAccounts();
    let accountsChanged = false;
    DEMO_CUSTOMERS.forEach((demoCustomer) => {
      const phone = normalizePhone(demoCustomer.phone);
      if (accounts.some((account) => account.id === demoCustomer.id || normalizePhone(account.phone || "") === phone)) return;
      accounts.push(JSON.parse(JSON.stringify(demoCustomer)));
      accountsChanged = true;
    });
    if (accountsChanged) saveAccounts(accounts);
    if (localStorage.getItem(REDEMPTIONS_KEY) === null) {
      const migratedRedemptions = accounts.flatMap((account) => (account.history || [])
        .filter((entry) => entry.redemptionCode)
        .map((entry) => {
          const reward = REWARDS.find((item) => item.name === entry.description);
          const createdAt = entry.date;
          return {
            id: entry.redemptionId || entry.redemptionCode,
            redemptionCode: entry.redemptionCode,
            customerId: account.id,
            customerName: account.name,
            customerPhone: account.phone,
            membershipId: account.membershipId,
            rewardName: entry.description,
            image: reward?.image || "",
            points: Math.abs(entry.points),
            remainingPoints: account.points,
            createdAt,
            expiresAt: new Date(new Date(createdAt).getTime() + REDEMPTION_VALIDITY_MS).toISOString(),
            status: "Pending",
            method: "customer"
          };
        }));
      saveRedemptions(migratedRedemptions);
    } else {
      readRedemptions();
    }
  };
  const expirePendingRedemptions = () => {
    const redemptions = readRedemptions();
    let changed = false;
    const now = Date.now();
    redemptions.forEach((redemption) => {
      if (redemption.status !== "Pending") return;
      const expiresAt = Date.parse(redemption.expiresAt);
      if (!Number.isFinite(expiresAt)) throw new Error(`Redemption ${redemption.id} has an invalid expiry date.`);
      if (expiresAt <= now) {
        redemption.status = "Expired";
        changed = true;
      }
    });
    if (changed) saveRedemptions(redemptions);
    return redemptions;
  };
  const createRedemptionId = (existingRedemptions) => {
    let id;
    do {
      const token = crypto.randomUUID().replace(/-/g, "").slice(0, 16).toUpperCase();
      id = `CL-${token.match(/.{4}/g).join("-")}`;
    } while (existingRedemptions.some((entry) => entry.id === id));
    return id;
  };
  const saveRedemptionWithPoints = (customerId, reward, method) => {
    const accounts = readAccounts();
    const accountIndex = accounts.findIndex((account) => account.id === customerId && account.role === "customer");
    if (accountIndex < 0) throw new Error("This customer account could not be found.");
    const account = accounts[accountIndex];
    if (account.active === false) throw new Error("This customer account is inactive.");
    if (account.points < reward.points) throw new Error(`This customer needs ${reward.points - account.points} more points.`);
    const redemptions = expirePendingRedemptions();
    const id = createRedemptionId(redemptions);
    const createdAt = new Date().toISOString();
    const redemption = {
      id,
      redemptionCode: id,
      customerId: account.id,
      customerName: account.name,
      customerPhone: account.phone,
      membershipId: account.membershipId,
      rewardName: reward.name,
      image: reward.image,
      points: reward.points,
      remainingPoints: account.points - reward.points,
      createdAt,
      expiresAt: new Date(Date.now() + REDEMPTION_VALIDITY_MS).toISOString(),
      status: "Pending",
      method
    };
    const previousAccounts = JSON.parse(JSON.stringify(accounts));
    account.points -= reward.points;
    account.history.push({
      id: crypto.randomUUID(),
      redemptionId: id,
      redemptionCode: id,
      description: reward.name,
      points: -reward.points,
      date: createdAt
    });
    redemptions.push(redemption);
    try {
      saveAccounts(accounts);
      saveRedemptions(redemptions);
    } catch (error) {
      try {
        saveAccounts(previousAccounts);
      } catch (rollbackError) {
        throw new Error(`Could not save the redemption, and the points rollback failed: ${rollbackError.message}`);
      }
      throw error;
    }
    return redemption;
  };
  const readSession = () => {
    const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw);
    if (!session || !["customer", "admin", "staff"].includes(session.role)) {
      throw new Error("Saved sign-in data is invalid. Please log in again.");
    }
    return session;
  };
  const writeSession = (session) => {
    const storage = session.remember ? localStorage : sessionStorage;
    const otherStorage = session.remember ? sessionStorage : localStorage;
    otherStorage.removeItem(SESSION_KEY);
    storage.setItem(SESSION_KEY, JSON.stringify(session));
  };
  const normalizePhone = (phone) => phone.replace(/\D/g, "");
  const redemptionStatusLabel = (status) => status === "Pending" ? "Pending Collection" : status;
  const escapeText = (value) => String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
  })[character]);
  const toast = (message, kind = "success") => {
    const region = document.querySelector(".toast-region");
    if (!region) return;
    region.replaceChildren();
    const item = document.createElement("div");
    item.className = "toast";
    item.dataset.kind = kind;
    item.textContent = message;
    region.append(item);
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => item.remove(), 3400);
  };
  const feedback = (form, message, kind = "error") => {
    const output = form.querySelector(".form-feedback");
    if (!output) return;
    output.textContent = message;
    output.dataset.kind = kind;
    output.hidden = !message;
  };
  const clearFeedback = (form) => feedback(form, "");
  const initials = (name) => name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] || "").join("").toUpperCase() || "C";
  const paintAvatar = (element, account) => {
    element.replaceChildren();
    if (account?.photo) {
      const image = document.createElement("img");
      image.src = account.photo;
      image.alt = "";
      element.append(image);
      element.setAttribute("role", "img");
      element.setAttribute("aria-label", `${account.name}'s profile picture`);
    } else {
      element.textContent = initials(account?.name || "Customer");
      element.removeAttribute("role");
      element.removeAttribute("aria-label");
    }
  };
  const memberLevel = (earned) => earned >= 1500 ? "Gold Member" : earned >= 500 ? "Silver Member" : "Bronze Member";
  const memberId = () => `CL-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  const createHash = async (password, salt) => {
    if (!window.crypto?.subtle) throw new Error("Password protection is unavailable. Open the site using localhost or HTTPS.");
    const digest = await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${salt}:${password}`));
    return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  };
  const getCurrentCustomer = () => {
    const session = readSession();
    if (!session || session.role !== "customer") return null;
    return readAccounts().find((account) => account.id === session.accountId && account.role === "customer" && account.active !== false) || null;
  };
  const setText = (selector, value) => document.querySelectorAll(selector).forEach((element) => { element.textContent = value; });
  const saveCustomer = (customer) => {
    const accounts = readAccounts();
    const index = accounts.findIndex((account) => account.id === customer.id);
    if (index < 0) throw new Error("Your member account could not be found.");
    accounts[index] = customer;
    saveAccounts(accounts);
  };

  const updateHeader = () => {
    const session = readSession();
    const accountMenu = document.querySelector("[data-account-menu]");
    const guestActions = document.querySelectorAll("[data-guest-action]");
    const customer = session?.role === "customer" ? getCurrentCustomer() : null;
    guestActions.forEach((action) => { action.hidden = Boolean(customer); });
    if (!accountMenu) return;
    accountMenu.hidden = !customer;
    if (customer) {
      document.querySelectorAll("[data-avatar]").forEach((avatar) => paintAvatar(avatar, customer));
      setText("[data-account-name]", customer.name);
      setText("[data-dropdown-name]", customer.name);
      setText("[data-dropdown-email]", customer.email);
    }
  };

  const updateCustomerViews = () => {
    const customer = getCurrentCustomer();
    updateRewardsView(customer);
    if (!customer) return;
    const earned = customer.history.reduce((sum, entry) => entry.points > 0 ? sum + entry.points : sum, 0);
    const redeemed = customer.history.reduce((sum, entry) => entry.points < 0 ? sum - entry.points : sum, 0);
    const level = memberLevel(earned);
    document.querySelectorAll("[data-avatar]").forEach((avatar) => paintAvatar(avatar, customer));
    setText("[data-profile-name]", customer.name);
    setText("[data-profile-email]", customer.email);
    setText("[data-profile-phone]", customer.phone);
    setText("[data-membership-id]", customer.membershipId);
    setText("[data-membership-level], [data-level-value]", level);
    setText("[data-points-balance]", String(customer.points));
    setText("[data-earned-total]", `${earned} pts`);
    setText("[data-redeemed-total]", `${redeemed} pts`);
    setText("[data-member-since]", new Date(customer.createdAt).toLocaleDateString(undefined, { month: "short", year: "numeric" }));
    setText("[data-profile-gender]", customer.gender || "Not provided");
    setText("[data-profile-birthday]", customer.birthday || "Not provided");
    setText("[data-profile-address]", customer.address || "Not provided");
    const currentStep = customer.points % 100;
    setText("[data-progress-label]", `${currentStep} / 100 pts`);
    document.querySelectorAll("[data-progress-bar]").forEach((element) => { element.style.width = `${currentStep}%`; });
    setText("[data-progress-remaining]", `${100 - currentStep} points to go`);
    setText("[data-member-message]", "Points are personal to your member account.");
    renderHistory(customer);
    renderRedemptionHistory(customer);
    document.querySelectorAll("[data-preference]").forEach((input) => {
      input.checked = Boolean(customer.preferences?.[input.dataset.preference]);
    });
    updateHeader();
  };

  const renderHistory = (customer) => {
    const body = document.querySelector("[data-history-rows]");
    const empty = document.querySelector("[data-history-empty]");
    if (!body || !empty) return;
    const entries = [...customer.history].sort((a, b) => new Date(b.date) - new Date(a.date));
    body.innerHTML = entries.map((entry) => `<tr><td>${escapeText(entry.description)}</td><td>${new Date(entry.date).toLocaleDateString()}</td><td>${entry.points < 0 ? "Redeemed" : "Earned"}</td><td class="${entry.points < 0 ? "points-negative" : "points-positive"}">${entry.points > 0 ? "+" : ""}${entry.points} pts</td></tr>`).join("");
    body.hidden = entries.length === 0;
    empty.hidden = entries.length > 0;
  };

  const renderRedemptionHistory = (customer) => {
    const bodies = document.querySelectorAll("[data-redemption-history-rows]");
    const emptyStates = document.querySelectorAll("[data-redemption-history-empty]");
    if (!bodies.length || !emptyStates.length) return;
    const entries = expirePendingRedemptions()
      .filter((redemption) => redemption.customerId === customer.id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const rows = entries.map((entry) => `<tr><td>${escapeText(entry.rewardName)}</td><td>${entry.points} pts</td><td>${new Date(entry.createdAt).toLocaleDateString()}</td><td><span class="redemption-status" data-status="${escapeText(entry.status.toLowerCase())}">${escapeText(redemptionStatusLabel(entry.status))}</span></td><td><button class="button button-outline" type="button" data-show-redemption-qr="${escapeText(entry.id)}">View QR</button></td></tr>`).join("");
    const downloadAllButton = document.querySelector("[data-download-all-redemption-qrs]");
    if (downloadAllButton) downloadAllButton.hidden = entries.length === 0;
    bodies.forEach((body) => {
      body.innerHTML = rows;
      body.hidden = entries.length === 0;
    });
    emptyStates.forEach((empty) => { empty.hidden = entries.length > 0; });
  };

  const navigate = () => {
    const requested = window.location.hash.slice(1) || "home";
    let route = ROUTES.has(requested) ? requested : "home";
    const session = readSession();
    const customer = session?.role === "customer"
      ? readAccounts().find((account) => account.id === session.accountId && account.role === "customer" && account.active !== false)
      : null;
    if (MEMBER_ROUTES.has(route) && !customer) {
      sessionStorage.setItem(RETURN_ROUTE_KEY, route);
      route = "login";
      if (window.location.hash !== "#login") window.history.replaceState(null, "", "#login");
    }
    if (["login", "signup"].includes(route) && customer) {
      route = "home";
      sessionStorage.removeItem(RETURN_ROUTE_KEY);
      if (window.location.hash !== "#home") window.history.replaceState(null, "", "#home");
    }
    if (!MEMBER_ROUTES.has(requested) && !["login", "signup"].includes(requested)) {
      sessionStorage.removeItem(RETURN_ROUTE_KEY);
    }
    document.querySelectorAll("[data-view]").forEach((view) => { view.hidden = view.dataset.view !== route; });
    document.querySelectorAll("[data-nav]").forEach((link) => {
      const selected = link.dataset.nav === route;
      link.toggleAttribute("aria-current", selected);
      if (selected) link.setAttribute("aria-current", "page");
    });
    document.querySelector(".primary-nav").classList.remove("is-open");
    document.querySelector(".mobile-toggle").setAttribute("aria-expanded", "false");
    const accountMenu = document.querySelector("[data-account-menu]");
    if (accountMenu) accountMenu.open = false;
    if (customer) updateCustomerViews();
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const handleLogin = async (form) => {
    const email = form.elements.email.value.trim().toLowerCase();
    const password = form.elements.password.value;
    const demo = DEMO_USERS.find((user) => user.email === email);
    if (demo) {
      const savedDemo = readAccounts().find((account) => account.id === demo.id);
      if (savedDemo?.active === false) throw new Error("This account is deactivated. Contact an administrator for help.");
      if (demo.password !== password) throw new Error("The password is incorrect.");
      const session = { accountId: demo.id, role: demo.role, remember: form.elements.remember.checked };
      writeSession(session);
      sessionStorage.removeItem(RETURN_ROUTE_KEY);
      window.location.href = demo.role === "admin" ? "management/dashboard/index.html" : "staff/dashboard/index.html";
      return;
    }
    const account = readAccounts().find((candidate) => candidate.email.toLowerCase() === email);
    if (!account) throw new Error("We couldn't find an account with that email. You can create one for free.");
    if (account.active === false) throw new Error("This account is deactivated. Contact an administrator for help.");
    const hash = await createHash(password, account.passwordSalt);
    if (hash !== account.passwordHash) throw new Error("The password is incorrect.");
    writeSession({ accountId: account.id, role: account.role, remember: form.elements.remember.checked });
    if (account.role === "admin" || account.role === "staff") {
      window.location.href = account.role === "admin" ? "management/dashboard/index.html" : "staff/dashboard/index.html";
      return;
    }
    updateCustomerViews();
    const destination = sessionStorage.getItem(RETURN_ROUTE_KEY);
    sessionStorage.removeItem(RETURN_ROUTE_KEY);
    window.location.hash = MEMBER_ROUTES.has(destination) ? `#${destination}` : "#home";
    toast(`Welcome back, ${account.name.split(" ")[0]}!`);
  };

  const handleSignup = async (form) => {
    const values = Object.fromEntries(new FormData(form).entries());
    if (values.password !== values.confirmPassword) throw new Error("Your passwords do not match.");
    if (values.password.length < 8) throw new Error("Choose a password with at least 8 characters.");
    const accounts = readAccounts();
    const email = String(values.email).trim().toLowerCase();
    const phone = String(values.phone).trim();
    if (DEMO_USERS.some((user) => user.email === email) || accounts.some((account) => account.email.toLowerCase() === email)) {
      throw new Error("An account with that email already exists.");
    }
    const digits = normalizePhone(phone);
    if (digits.length < 7 || digits.length > 15) throw new Error("Enter a valid phone number.");
    if (accounts.some((account) => normalizePhone(account.phone) === digits)) throw new Error("That phone number is already linked to an account.");
    const passwordSalt = crypto.randomUUID();
    const customer = {
      id: crypto.randomUUID(), membershipId: memberId(), role: "customer",
      name: String(values.name).trim(), email, phone, passwordSalt,
      passwordHash: await createHash(String(values.password), passwordSalt),
      points: 0, photo: "", gender: "", birthday: "", address: "",
      preferences: { rewards: true, activity: true }, history: [], createdAt: new Date().toISOString()
    };
    saveAccounts([...accounts, customer]);
    writeSession({ accountId: customer.id, role: "customer", remember: true });
    form.reset();
    updateCustomerViews();
    const destination = sessionStorage.getItem(RETURN_ROUTE_KEY);
    sessionStorage.removeItem(RETURN_ROUTE_KEY);
    window.location.hash = MEMBER_ROUTES.has(destination) ? `#${destination}` : "#home";
    toast("Your account is ready. Welcome to CaféLoyalty!");
  };

  const openEditDialog = () => {
    const customer = getCurrentCustomer();
    if (!customer) return;
    const form = document.getElementById("profile-form");
    for (const name of ["name", "email", "phone", "gender", "birthday", "address"]) form.elements[name].value = customer[name] || "";
    pendingPhoto = customer.photo || "";
    photoChanged = false;
    paintAvatar(document.querySelector("[data-preview-avatar]"), { name: customer.name, photo: pendingPhoto });
    clearFeedback(form);
    document.getElementById("edit-profile-dialog").showModal();
  };

  const previewPhoto = (file) => new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/") || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      reject(new Error("Choose a JPG, PNG, or WebP image."));
      return;
    }
    if (file.size > 1.5 * 1024 * 1024) {
      reject(new Error("Choose an image smaller than 1.5 MB."));
      return;
    }
    const reader = new FileReader();
    reader.addEventListener("load", () => {
      if (typeof reader.result !== "string") reject(new Error("The selected image could not be read."));
      else resolve(reader.result);
    }, { once: true });
    reader.addEventListener("error", () => reject(new Error("The selected image could not be read.")), { once: true });
    reader.readAsDataURL(file);
  });

  const saveProfile = (form) => {
    const customer = getCurrentCustomer();
    if (!customer) throw new Error("Sign in to update your profile.");
    const values = Object.fromEntries(new FormData(form).entries());
    const accounts = readAccounts();
    const email = String(values.email).trim().toLowerCase();
    const phone = String(values.phone).trim();
    const digits = normalizePhone(phone);
    if (digits.length < 7 || digits.length > 15) throw new Error("Enter a valid phone number.");
    if (DEMO_USERS.some((user) => user.email === email)) throw new Error("That email address is reserved for a staff account.");
    if (values.birthday && new Date(`${values.birthday}T00:00:00`) > new Date()) throw new Error("Date of birth cannot be in the future.");
    if (accounts.some((account) => account.id !== customer.id && account.email.toLowerCase() === email)) throw new Error("That email address is already in use.");
    if (accounts.some((account) => account.id !== customer.id && normalizePhone(account.phone) === digits)) throw new Error("That phone number is already in use.");
    const updated = {
      ...customer, name: String(values.name).trim(), email, phone,
      gender: String(values.gender), birthday: String(values.birthday), address: String(values.address).trim(),
      photo: photoChanged ? pendingPhoto : customer.photo
    };
    const index = accounts.findIndex((account) => account.id === customer.id);
    accounts[index] = updated;
    saveAccounts(accounts);
    form.reset();
    document.getElementById("edit-profile-dialog").close();
    updateCustomerViews();
    toast("Your profile has been updated.");
  };

  const requestRewardRedemption = (button) => {
    if (redemptionPending || button.disabled) return;
    const customer = getCurrentCustomer();
    const reward = REWARDS.find((item) => item.name === button.dataset.reward);
    if (!customer) {
      const loginUrl = document.body.dataset.page ? "../index.html#login" : "#login";
      if (document.body.dataset.page === "rewards") sessionStorage.setItem(RETURN_ROUTE_KEY, "rewards");
      window.location.href = loginUrl;
      return;
    }
    if (!reward) throw new Error("This reward is not available.");
    if (customer.points < reward.points) {
      const needed = reward.points - customer.points;
      const message = button.closest(".reward-tile")?.querySelector("[data-reward-message]");
      if (message) {
        message.innerHTML = `Not enough points to redeem this reward. You need <strong>${needed} more points</strong>. <a href="${document.body.dataset.page ? "check-points.html" : "pages/check-points.html"}">View My Points</a>`;
        message.hidden = false;
      }
      return;
    }
    pendingReward = reward;
    renderRedemptionPrompt(reward, customer.points);
    const dialog = document.querySelector("[data-redemption-dialog]");
    dialog.setAttribute("aria-label", "Confirm reward redemption");
    dialog.showModal();
  };

  const confirmRewardRedemption = () => {
    if (redemptionPending || !pendingReward) return;
    const reward = pendingReward;
    const customer = getCurrentCustomer();
    if (!customer) throw new Error("Sign in to redeem a reward.");
    redemptionPending = true;
    document.querySelectorAll("[data-redeem]").forEach((item) => { item.disabled = true; });
    let completed = false;
    try {
      const redemption = saveRedemptionWithPoints(customer.id, reward, "customer");
      updateCustomerViews();
      renderRedemptionSuccess(redemption);
      document.querySelector("[data-redemption-dialog]").setAttribute("aria-label", "Reward redemption successful");
      completed = true;
    } finally {
      redemptionPending = false;
      if (!completed) updateRewardsView(getCurrentCustomer());
    }
  };

  const renderRewardCards = () => {
    const grid = document.querySelector("[data-reward-grid]");
    if (!grid) return;
    const categories = [...new Set(REWARDS.map((reward) => reward.category))];
    grid.innerHTML = categories.map((category) => `<section class="reward-category"><div class="section-heading"><h2>${escapeText(category)}</h2><span class="eyebrow">${REWARDS.filter((reward) => reward.category === category).length} rewards</span></div><div class="reward-grid">${REWARDS.filter((reward) => reward.category === category).map((reward) => `
      <article class="reward-tile">
        <img class="reward-photo" src="${reward.image}" alt="${escapeText(reward.name)}" loading="lazy">
        <span class="eyebrow">${escapeText(reward.category)}</span>
        <h3>${escapeText(reward.name)}</h3>
        <p>${escapeText(reward.description)}</p>
        <p class="reward-eligibility" data-reward-eligibility data-state="unknown">Sign in to check eligibility.</p>
        <p class="reward-message" data-reward-message role="status" hidden></p>
        <div class="reward-footer"><strong>${reward.points} pts</strong><button class="button button-primary" data-redeem="${reward.points}" data-reward="${escapeText(reward.name)}" type="button">Redeem</button></div>
      </article>`).join("")}</div></section>`).join("");
  };

  const updateRewardsView = (customer) => {
    if (!document.querySelector("[data-reward-grid]")) return;
    setText("[data-rewards-balance]", customer ? String(customer.points) : "—");
    setText("[data-rewards-balance-message]", customer
      ? "Choose a reward below to see how many points will remain."
      : "Sign in to see your balance and check which rewards you can redeem.");
    document.querySelectorAll("[data-rewards-sign-in]").forEach((link) => { link.hidden = Boolean(customer); });
    document.querySelectorAll("[data-reward-eligibility]").forEach((status) => {
      const tile = status.closest(".reward-tile");
      const button = tile?.querySelector("[data-redeem]");
      if (!button) return;
      if (!customer) {
        status.dataset.state = "unknown";
        status.textContent = "Sign in to check eligibility.";
        button.disabled = false;
        return;
      }
      const pointsNeeded = Number(button.dataset.redeem);
      const difference = customer.points - pointsNeeded;
      const canRedeem = difference >= 0;
      status.dataset.state = canRedeem ? "available" : "unavailable";
      status.textContent = canRedeem
        ? `You can redeem this reward. ${difference} points will remain.`
        : `You need ${Math.abs(difference)} more points to redeem.`;
      button.disabled = !canRedeem;
    });
  };

  const renderRedemptionPrompt = (reward, points, target = document.querySelector("[data-redemption-success]")) => {
    if (!target) return;
    target.innerHTML = `<div class="redemption-card redemption-confirm-card"><button class="redemption-close" type="button" data-cancel-redemption aria-label="Cancel reward redemption">×</button><span class="eyebrow">One last step</span><h1>Redeem this reward?</h1><p>Confirm to use your points for this treat.</p><img class="redemption-photo" src="${reward.image}" alt="${escapeText(reward.name)}"><h2>${escapeText(reward.name)}</h2><dl class="redemption-details"><div><dt>Points to use</dt><dd>${reward.points} pts</dd></div><div><dt>Points after redemption</dt><dd>${points - reward.points} pts</dd></div></dl><div class="redemption-actions"><button class="button button-outline" type="button" data-cancel-redemption>Back</button><button class="button button-primary" type="button" data-confirm-redemption>Confirm</button></div></div>`;
  };

  const renderRedemptionSuccess = (redemption, isNewRedemption = true, target = document.querySelector("[data-redemption-success]")) => {
    if (!target || !redemption) return;
    target.innerHTML = `
      <div class="redemption-card">
        <button class="redemption-close" type="button" data-close-redemption aria-label="Close redemption details">×</button>
        ${isNewRedemption ? '<span class="success-mark" aria-hidden="true"><svg viewBox="0 0 24 24" role="presentation"><path d="M5 12.5 9.2 16.7 19 7" /></svg></span><span class="eyebrow">A little something, just for you</span><h1>Congratulations!</h1><p>Your reward is ready to collect.</p>' : '<span class="eyebrow">Your redemption</span><h1>Reward details</h1>'}
        <img class="redemption-photo" src="${escapeText(redemption.image)}" alt="${escapeText(redemption.rewardName)}">
        <h2>${escapeText(redemption.rewardName)}</h2>
        <div class="redemption-qr-panel">
          <div data-redemption-qr role="img" aria-label="Redemption QR code"></div>
          <p data-redemption-qr-message>Preparing your QR code…</p>
        </div>
        <dl class="redemption-details">
          <div><dt>Points required</dt><dd>${Number(redemption.points)} pts</dd></div>
          <div><dt>Remaining points</dt><dd>${Number(redemption.remainingPoints)} pts</dd></div>
          <div><dt>Redemption date</dt><dd>${new Date(redemption.createdAt).toLocaleString("en", { dateStyle: "medium", timeStyle: "short" })}</dd></div>
          <div class="redemption-status-cell"><dt>Status</dt><dd><span class="redemption-status" data-status="${escapeText(redemption.status.toLowerCase())}">${escapeText(redemptionStatusLabel(redemption.status))}</span></dd></div>
          <div><dt>Expires</dt><dd>${new Date(redemption.expiresAt).toLocaleDateString()}</dd></div>
        </dl>
        <div class="redemption-download-actions">
          <button class="button button-primary" type="button" data-download-full-receipt hidden>Download</button>
        </div>
      </div>
    `.trim();
    const qrContainer = target.querySelector("[data-redemption-qr]");
    const message = target.querySelector("[data-redemption-qr-message]");
    const receiptButton = target.querySelector("[data-download-full-receipt]");
    if (typeof window.QRCode !== "function") {
      message.textContent = "QR code unavailable. Please reload and try again.";
      return;
    }
    try {
      createRedemptionQr(qrContainer, redemption.id);
      const hasPngSource = Boolean(qrContainer.querySelector("canvas"));
      if (hasPngSource) receiptButton.hidden = false;
      if (redemption.status === "Pending" && hasPngSource) {
        message.textContent = "Scan this QR code to collect your reward.";
      } else if (redemption.status !== "Pending") {
        message.textContent = redemption.status === "Used"
          ? "This reward has already been redeemed."
          : "This redemption has expired.";
      } else {
        message.textContent = "QR download is not supported by this browser.";
      }
    } catch (error) {
      message.textContent = "Could not create your QR code. Please try again.";
      toast(`Could not generate the redemption QR code: ${error.message}`, "error");
    }
  };

  const createRedemptionQr = (container, redemptionId) => new window.QRCode(container, {
    text: redemptionId,
    width: 512,
    height: 512,
    colorDark: "#4B2E24",
    colorLight: "#FFFFFF",
    correctLevel: window.QRCode.CorrectLevel.M
  });
  const safeFilePart = (value) => String(value).replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "Reward";
  const downloadCanvasAsPng = (canvas, filename) => {
    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/png");
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
  };
  const downloadFullReceipt = async (button) => {
    const card = button.closest(".redemption-card");
    if (!card) throw new Error("The redemption receipt could not be found.");
    if (typeof window.html2canvas !== "function") throw new Error("Receipt download is unavailable. Please try again later.");
    const canvas = await window.html2canvas(card, {
      scale: 3,
      backgroundColor: "#FFFFFF",
      useCORS: true,
      allowTaint: false,
      onclone: (clonedDocument) => {
        const style = clonedDocument.createElement("style");
        style.textContent = ".redemption-card, .redemption-card * { animation:none !important; transition:none !important; opacity:1 !important; } .redemption-card { width:560px !important; transform:none !important; box-sizing:border-box !important; border:0 !important; border-radius:0 !important; box-shadow:none !important; } .redemption-details { grid-template-columns:repeat(3, minmax(0,1fr)) !important; } .redemption-details div { text-align:center !important; } .redemption-status-cell, .redemption-status-cell dd { width:100% !important; display:grid !important; place-items:center !important; } .redemption-status[data-status=\"pending\"] { width:auto !important; min-width:0 !important; height:auto !important; display:inline !important; box-sizing:border-box !important; padding:0 !important; border:0 !important; border-radius:0 !important; color:#4B2E24 !important; background:transparent !important; font-size:12px !important; line-height:18px !important; white-space:nowrap !important; }";
        clonedDocument.head.append(style);
        const rewardName = clonedDocument.querySelector(".redemption-card h2");
        const qrPanel = clonedDocument.querySelector(".redemption-qr-panel");
        if (rewardName) rewardName.style.marginBottom = "18px";
        if (qrPanel) qrPanel.style.marginTop = "14px";
      },
      ignoreElements: (element) => element.matches("[data-close-redemption], .redemption-download-actions")
    });
    const rewardName = safeFilePart(card.querySelector("h2")?.textContent || "Reward");
    downloadCanvasAsPng(canvas, `CafeLoyalty-${rewardName}-Receipt.png`);
  };
  const downloadAllRedemptionQrs = () => {
    const customer = getCurrentCustomer();
    if (!customer) throw new Error("Sign in to download your saved reward QR codes.");
    if (typeof window.QRCode !== "function") throw new Error("The QR code library is unavailable. Please try again later.");
    const entries = expirePendingRedemptions().filter((entry) => entry.customerId === customer.id);
    if (!entries.length) throw new Error("You do not have any saved reward QR codes yet.");
    const files = entries.map((entry) => {
      const container = document.createElement("div");
      createRedemptionQr(container, entry.id);
      const canvas = container.querySelector("canvas");
      if (!canvas) throw new Error(`Could not prepare the QR code for ${entry.rewardName}.`);
      const rewardName = safeFilePart(entry.rewardName);
      const redemptionId = safeFilePart(entry.id);
      return { canvas, filename: `CafeLoyalty-${rewardName}-${redemptionId}-QR.png` };
    });
    files.forEach(({ canvas, filename }) => downloadCanvasAsPng(canvas, filename));
    toast(`${files.length} QR code PNG${files.length === 1 ? "" : "s"} downloading. Allow multiple downloads if your browser asks.`);
  };

  const updatePassword = async (form) => {
    const customer = getCurrentCustomer();
    if (!customer) throw new Error("Sign in to change your password.");
    const values = Object.fromEntries(new FormData(form).entries());
    const currentHash = await createHash(String(values.currentPassword), customer.passwordSalt);
    if (currentHash !== customer.passwordHash) throw new Error("Your current password is incorrect.");
    if (String(values.newPassword).length < 8) throw new Error("Your new password must contain at least 8 characters.");
    if (values.newPassword !== values.confirmPassword) throw new Error("Your new passwords do not match.");
    customer.passwordSalt = crypto.randomUUID();
    customer.passwordHash = await createHash(String(values.newPassword), customer.passwordSalt);
    saveCustomer(customer);
    form.reset();
    toast("Your password has been changed.");
  };

  const initSite = () => {
    setText("[data-year]", String(new Date().getFullYear()));
    renderRewardCards();
    document.querySelectorAll("form").forEach((form) => form.addEventListener("input", () => clearFeedback(form)));
    document.querySelector(".mobile-toggle")?.addEventListener("click", (event) => {
      const button = event.currentTarget;
      const nav = document.querySelector(".primary-nav");
      const open = button.getAttribute("aria-expanded") === "true";
      button.setAttribute("aria-expanded", String(!open));
      nav?.classList.toggle("is-open", !open);
    });
    document.querySelectorAll(".primary-nav a").forEach((link) => link.addEventListener("click", () => {
      document.querySelector(".primary-nav")?.classList.remove("is-open");
      document.querySelector(".mobile-toggle")?.setAttribute("aria-expanded", "false");
    }));
    document.querySelector("[data-account-menu] summary")?.addEventListener("click", (event) => {
      const menu = event.currentTarget.parentElement;
      event.preventDefault();
      document.querySelector(".primary-nav")?.classList.remove("is-open");
      document.querySelector(".mobile-toggle")?.setAttribute("aria-expanded", "false");
      menu.open = !menu.open;
    });
    document.addEventListener("click", (event) => {
      const menu = document.querySelector("[data-account-menu]");
      if (menu?.open && !menu.contains(event.target)) menu.open = false;
      const redeemButton = event.target.closest("[data-redeem]");
      if (redeemButton) {
        try { requestRewardRedemption(redeemButton); }
        catch (error) { toast(error.message, "error"); }
      }
      const redemptionQrButton = event.target.closest("[data-show-redemption-qr]");
      if (redemptionQrButton) {
        try {
          const customer = getCurrentCustomer();
          const redemption = expirePendingRedemptions().find((entry) =>
            entry.id === redemptionQrButton.dataset.showRedemptionQr && entry.customerId === customer?.id);
          if (!redemption) throw new Error("This redemption could not be found in your account.");
          renderRedemptionSuccess(redemption, false);
          const dialog = document.querySelector("[data-redemption-dialog]");
          dialog.setAttribute("aria-label", "Redemption details");
          dialog.showModal();
        } catch (error) {
          toast(error.message, "error");
        }
      }
      const downloadReceiptButton = event.target.closest("[data-download-full-receipt]");
      if (downloadReceiptButton) {
        downloadFullReceipt(downloadReceiptButton).catch((error) => {
          toast(`Could not download the receipt: ${error.message}`, "error");
        });
      }
      if (event.target.closest("[data-download-all-redemption-qrs]")) {
        try { downloadAllRedemptionQrs(); }
        catch (error) { toast(error.message, "error"); }
      }
      if (event.target.closest("[data-close-redemption]")) {
        document.querySelector("[data-redemption-dialog]")?.close();
      }
      if (event.target.closest("[data-cancel-redemption]")) {
        document.querySelector("[data-redemption-dialog]")?.close();
      }
      if (event.target.closest("[data-confirm-redemption]")) {
        try { confirmRewardRedemption(); }
        catch (error) { toast(error.message, "error"); }
      }
    });
    document.querySelectorAll("[data-logout]").forEach((button) => button.addEventListener("click", () => {
      localStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(RETURN_ROUTE_KEY);
      sessionStorage.removeItem(REDEMPTION_KEY);
      updateHeader();
      window.location.href = document.body.dataset.page ? "../index.html#home" : "#home";
    }));
    document.querySelector("#login-form")?.addEventListener("submit", async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      try { await handleLogin(form); }
      catch (error) { feedback(form, error.message); toast(error.message, "error"); }
    });
    document.querySelector("#signup-form")?.addEventListener("submit", async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      try { await handleSignup(form); }
      catch (error) { feedback(form, error.message); toast(error.message, "error"); }
    });
    document.querySelector("[data-edit-profile]")?.addEventListener("click", openEditDialog);
    const editDialog = document.getElementById("edit-profile-dialog");
    const profileForm = document.getElementById("profile-form");
    profileForm?.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!profileForm.reportValidity()) return;
      try { saveProfile(profileForm); }
      catch (error) { feedback(profileForm, error.message); toast(error.message, "error"); }
    });
    const closeDialog = () => editDialog?.close();
    document.querySelectorAll("[data-close-dialog], [data-cancel-edit]").forEach((button) => button.addEventListener("click", closeDialog));
    editDialog?.addEventListener("click", (event) => { if (event.target === editDialog) closeDialog(); });
    document.querySelector("#profile-photo-input")?.addEventListener("change", async (event) => {
      const [file] = event.currentTarget.files;
      if (!file) return;
      try {
        pendingPhoto = await previewPhoto(file);
        photoChanged = true;
        paintAvatar(document.querySelector("[data-preview-avatar]"), { name: profileForm.elements.name.value, photo: pendingPhoto });
        clearFeedback(profileForm);
      } catch (error) {
        feedback(profileForm, error.message);
        toast(error.message, "error");
        event.currentTarget.value = "";
      }
    });
    profileForm?.elements.name?.addEventListener("input", () => {
      if (photoChanged && pendingPhoto) paintAvatar(document.querySelector("[data-preview-avatar]"), { name: profileForm.elements.name.value, photo: pendingPhoto });
    });
    document.querySelector("[data-remove-photo]")?.addEventListener("click", () => {
      pendingPhoto = "";
      photoChanged = true;
      paintAvatar(document.querySelector("[data-preview-avatar]"), { name: profileForm.elements.name.value });
      document.querySelector("#profile-photo-input").value = "";
    });
    document.querySelector("#password-form")?.addEventListener("submit", async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      if (!form.reportValidity()) return;
      try {
        await updatePassword(form);
        feedback(form, "Password updated successfully.", "success");
      } catch (error) {
        feedback(form, error.message);
        toast(error.message, "error");
      }
    });
    document.querySelector("[data-save-preferences]")?.addEventListener("click", () => {
      try {
        const customer = getCurrentCustomer();
        if (!customer) throw new Error("Sign in to update preferences.");
        customer.preferences = Object.fromEntries([...document.querySelectorAll("[data-preference]")].map((input) => [input.dataset.preference, input.checked]));
        saveCustomer(customer);
        toast("Notification preferences saved.");
      } catch (error) {
        toast(error.message, "error");
      }
    });
    const redemptionDialog = document.querySelector("[data-redemption-dialog]");
    redemptionDialog?.addEventListener("close", () => {
      pendingReward = null;
      sessionStorage.removeItem(REDEMPTION_KEY);
      redemptionDialog.setAttribute("aria-label", "Reward redemption");
      updateRewardsView(getCurrentCustomer());
    });
    redemptionDialog?.addEventListener("click", (event) => {
      if (event.target === redemptionDialog) redemptionDialog.close();
    });
    window.addEventListener("hashchange", navigate);
    try {
      updateHeader();
      updateCustomerViews();
      if (document.querySelector("[data-view]")) navigate();
      const customer = getCurrentCustomer();
      if (customer && document.body.dataset.page === "points") {
        updateCustomerViews();
      }
    } catch (error) {
      toast(error.message, "error");
    }
  };

  const initDashboard = () => {
    const role = document.body.dataset.dashboardRole;
    const session = readSession();
    const savedAccount = readAccounts().find((candidate) => candidate.id === session?.accountId);
    const account = savedAccount || DEMO_USERS.find((candidate) => candidate.id === session?.accountId);
    if (!session || session.role !== role || account?.role !== role || account?.active === false) {
      window.location.replace("../../index.html#login");
      return;
    }
    const user = account;
    document.querySelector("[data-dashboard-user]").textContent = user?.name || (role === "admin" ? "Administrator" : "Staff member");
    document.querySelector("[data-dashboard-role-label]").textContent = role === "admin" ? "Administrator" : "Staff";
    document.getElementById("dashboard-avatar").textContent = initials(user?.name || role);
    document.querySelector("[data-dashboard-date]").textContent = new Intl.DateTimeFormat("en", {
      weekday: "long", month: "long", day: "numeric"
    }).format(new Date());
    document.querySelector("[data-dashboard-logout]").addEventListener("click", () => {
      localStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(SESSION_KEY);
      window.location.replace("../../index.html#home");
    });
    const sidebar = document.getElementById("workspace-sidebar");
    const overlay = document.getElementById("dashboard-overlay");
    const menuToggle = document.getElementById("dashboard-menu-toggle");
    const content = document.getElementById("dashboard-content");
    let pendingAssistedRedemption = null;
    let qrScanner = null;
    const views = role === "admin"
      ? [["overview", "Overview", "⌂"], ["customers", "Customers", "♙"], ["redeem", "Redeem rewards", "♡"], ["loyalty", "Loyalty program", "✦"], ["users", "User Management", "♧"], ["staff", "Staff access", "♙"], ["reports", "Reports", "▥"], ["settings", "Settings", "⚙"]]
      : [["overview", "Overview", "⌂"], ["customers", "Customers", "♙"], ["redeem", "Redeem rewards", "♡"], ["scanner", "QR scanner", "▦"], ["history", "Points history", "▤"]];
    const viewNames = Object.fromEntries(views.map(([key, label]) => [key, label]));
    let activeView = "";
    const getTransactions = (accounts) => accounts.flatMap((account) => (account.history || []).map((entry) => ({
      ...entry, name: account.name, phone: account.phone, membershipId: account.membershipId
    }))).sort((a, b) => new Date(b.date) - new Date(a.date));
    const formatDate = (value) => {
      const date = new Date(value);
      return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
    };
    const createStats = (items) => `<section class="workspace-stats">${items.map(([label, value, note, icon]) => `
      <article class="workspace-stat"><span class="workspace-stat-label">${label}</span><strong class="workspace-stat-value">${value}</strong><span class="workspace-stat-note">${note}</span><span class="workspace-stat-icon" aria-hidden="true">${icon}</span></article>`).join("")}</section>`;
    const makeWelcome = (title, subtitle, actions = "") => `<div class="workspace-welcome"><div><span class="workspace-eyebrow">CaféLoyalty · ${role}</span><h2>${title}</h2><p>${subtitle}</p></div>${actions ? `<div class="workspace-actions">${actions}</div>` : ""}</div>`;
    const makeTable = (headers, rows, emptyText = "No records yet.") => `<div class="workspace-table-wrap"><table class="workspace-table"><thead><tr>${headers.map((header) => `<th>${header}</th>`).join("")}</tr></thead><tbody>${rows || `<tr><td class="workspace-empty" colspan="${headers.length}">${emptyText}</td></tr>`}</tbody></table></div>`;
    const renderAssistedMemberResult = (account) => {
      const earned = (account.history || []).reduce((sum, entry) => entry.points > 0 ? sum + entry.points : sum, 0);
      const options = REWARDS.map((reward) => `<option value="${escapeText(reward.name)}" ${account.points < reward.points ? "disabled" : ""}>${escapeText(reward.name)} · ${reward.points} pts${account.points < reward.points ? " · Not enough points" : ""}</option>`).join("");
      const hasAvailableReward = REWARDS.some((reward) => account.points >= reward.points);
      return `<article class="workspace-member-result"><div class="workspace-member-result-heading"><div><span class="workspace-eyebrow">Customer found</span><h3>${escapeText(account.name)}</h3></div><button class="button button-primary" type="button" data-add-customer-points="${escapeText(account.id)}">Add Points</button></div><dl class="workspace-member-facts"><div><dt>Phone</dt><dd>${escapeText(account.phone)}</dd></div><div><dt>Membership ID</dt><dd>${escapeText(account.membershipId)}</dd></div><div><dt>Points balance</dt><dd>${account.points} pts</dd></div><div><dt>Membership level</dt><dd>${memberLevel(earned)}</dd></div></dl><p class="workspace-note">Searching only displays customer details. Points change only after you confirm an Add Points or redemption request.</p><form class="workspace-form" data-assisted-redemption-form data-customer-id="${escapeText(account.id)}"><label class="workspace-field">Available reward<select name="reward" required ${hasAvailableReward ? "" : "disabled"}><option value="">Choose a reward</option>${options}</select></label><label class="workspace-consent"><input type="checkbox" name="customerAgreed" required><span>I confirm the customer has agreed to redeem this reward.</span></label><button class="button button-primary" type="submit" ${hasAvailableReward ? "" : "disabled"}>Review redemption</button><p class="workspace-message" data-assist-message hidden></p></form></article>`;
    };
    const renderRedemptionVerification = (redemption, errorMessage = "") => {
      const result = content.querySelector("[data-redemption-lookup-result]");
      if (!result) return;
      result.hidden = false;
      if (!redemption) {
        result.innerHTML = `<p class="workspace-message" data-kind="error">${escapeText(errorMessage || "No redemption matches this ID.")}</p>`;
        return;
      }
      const statusMessage = redemption.status === "Used"
        ? "This reward has already been redeemed."
        : redemption.status === "Expired"
          ? "This redemption has expired."
          : "This redemption is valid and waiting to be collected.";
      const statusLabel = redemptionStatusLabel(redemption.status);
      result.innerHTML = `<div class="workspace-card-heading"><div><span class="workspace-eyebrow">Redemption record</span><h2>${escapeText(redemption.rewardName)}</h2></div><span class="workspace-status ${redemption.status === "Used" ? "is-used" : redemption.status === "Expired" ? "is-expired" : ""}" data-status="${escapeText(redemption.status.toLowerCase())}">${escapeText(statusLabel)}</span></div><dl class="workspace-member-facts"><div><dt>Customer</dt><dd>${escapeText(redemption.customerName)}</dd></div><div><dt>Phone</dt><dd>${escapeText(redemption.customerPhone)}</dd></div><div><dt>Membership ID</dt><dd>${escapeText(redemption.membershipId)}</dd></div><div><dt>Points used</dt><dd>${redemption.points} pts</dd></div><div><dt>Redemption ID</dt><dd>${escapeText(redemption.id)}</dd></div><div><dt>Redeemed</dt><dd>${new Date(redemption.createdAt).toLocaleString()}</dd></div><div><dt>Current status</dt><dd><span class="workspace-status ${redemption.status === "Used" ? "is-used" : redemption.status === "Expired" ? "is-expired" : ""}" data-status="${escapeText(redemption.status.toLowerCase())}">${escapeText(statusLabel)}</span></dd></div></dl><p class="workspace-note">${statusMessage}</p>${redemption.status === "Pending" ? `<button class="button button-primary" type="button" data-mark-redemption-used="${escapeText(redemption.id)}">Confirm reward collected</button>` : ""}`;
    };
    const memberRows = (accounts) => accounts.map((account) => {
      const earned = (account.history || []).reduce((sum, entry) => entry.points > 0 ? sum + entry.points : sum, 0);
      return `<tr data-member-row data-search="${escapeText(`${account.name} ${account.email} ${account.phone} ${account.membershipId}`).toLowerCase()}"><td><strong>${escapeText(account.name)}</strong><small>${escapeText(account.email)}</small></td><td>${escapeText(account.membershipId)}</td><td>${escapeText(account.phone)}</td><td>${account.points} pts</td><td>${memberLevel(earned)}</td><td class="workspace-customer-actions"><button class="button button-primary" type="button" data-add-customer-points="${escapeText(account.id)}">Add Points</button></td></tr>`;
    }).join("");
    const transactionRows = (transactions) => transactions.map((entry) => `<tr><td>${formatDate(entry.date)}</td><td><strong>${escapeText(entry.name)}</strong><small>${escapeText(entry.phone)}</small></td><td>${escapeText(entry.description)}${entry.redemptionCode ? `<small>Redemption code: ${escapeText(entry.redemptionCode)}</small>` : ""}</td><td>${entry.points < 0 ? "Redeemed" : "Earned"}</td><td class="${entry.points < 0 ? "points-negative" : "points-positive"}">${entry.points > 0 ? "+" : ""}${entry.points} pts</td></tr>`).join("");
    const customerPointsDialog = () => `<dialog class="workspace-add-points-dialog" data-add-points-dialog aria-labelledby="add-points-title"><form class="workspace-add-points-card" data-customer-points-form><header class="workspace-add-points-heading"><div><span class="workspace-eyebrow">Customer points</span><h2 id="add-points-title">Add Points</h2><p>Earn 10 points for every cup purchased.</p></div><button class="workspace-add-points-close" type="button" data-close-add-points aria-label="Close Add Points dialog">×</button></header><input type="hidden" name="customerId"><dl class="workspace-add-points-info"><div><dt>Customer name</dt><dd data-points-customer-name></dd></div><div><dt>Membership ID</dt><dd data-points-membership-id></dd></div><div><dt>Phone number</dt><dd data-points-phone></dd></div><div><dt>Current points balance</dt><dd data-points-current-balance></dd></div></dl><label class="workspace-field">Number of cups purchased<input name="cups" type="number" min="1" step="1" inputmode="numeric" required></label><div class="workspace-points-preview" aria-live="polite"><div><span>Points earned</span><strong data-points-earned>—</strong></div><div><span>Current balance</span><strong data-points-current>—</strong></div><div><span>New total</span><strong data-points-new-total>—</strong></div></div><p class="workspace-add-points-summary" data-points-confirmation></p><p class="workspace-message" data-add-points-message role="status" hidden></p><div class="workspace-add-points-actions"><button class="button button-outline" type="button" data-cancel-add-points>Cancel</button><button class="button button-primary" type="submit" data-confirm-add-points>Confirm Add Points</button></div></form></dialog>`;
    const memberTable = (accounts) => `<div class="workspace-toolbar"><div><h2>Customer memberships</h2><p>${accounts.length} registered member${accounts.length === 1 ? "" : "s"}</p></div><input class="workspace-input" type="search" data-member-filter placeholder="Search members" aria-label="Search members"></div><span class="workspace-empty" data-filter-empty hidden>No matching members found.</span>${makeTable(["Member", "Membership ID", "Phone", "Balance", "Level", "Actions"], memberRows(accounts))}`;
    const listTeamAccounts = () => {
      const saved = readAccounts();
      return [
        ...DEMO_USERS.map((entry) => ({ ...entry, ...saved.find((account) => account.id === entry.id), active: saved.find((account) => account.id === entry.id)?.active !== false, builtIn: true, phone: "—" })),
        ...saved.filter((entry) => (entry.role === "admin" || entry.role === "staff") && !DEMO_USERS.some((demo) => demo.id === entry.id))
      ];
    };
    const renderTeamRows = () => listTeamAccounts().map((entry) => `<tr data-team-row data-user-id="${escapeText(entry.id)}" data-search="${escapeText(`${entry.name} ${entry.email} ${entry.phone || ""} ${entry.role}`).toLowerCase()}" data-role="${escapeText(entry.role)}"><td><strong>${escapeText(entry.name)}</strong><small>${escapeText(entry.email)}</small></td><td>${escapeText(entry.phone || "—")}</td><td><span class="workspace-role-badge">${entry.role === "admin" ? "Admin" : "Staff"}</span></td><td><span class="workspace-status ${entry.active === false ? "is-inactive" : ""}">${entry.active === false ? "Inactive" : "Active"}</span></td><td class="workspace-user-actions">${entry.builtIn ? '<small>Demo account</small>' : `<button class="button button-outline" type="button" data-edit-user="${escapeText(entry.id)}">Edit</button>`}<button class="button button-outline" type="button" data-toggle-user="${escapeText(entry.id)}">${entry.active === false ? "Activate" : "Deactivate"}</button></td></tr>`).join("");
    const teamManagement = () => `${makeWelcome("User Management", "Create and maintain staff and administrator accounts. Only administrators can change team access.", '<button class="button button-primary" type="button" data-add-user>Add New User</button>')}<section class="workspace-card"><form class="workspace-user-form" data-user-form hidden><input type="hidden" name="userId"><label class="workspace-field">Full Name<input name="name" autocomplete="name" minlength="2" required></label><label class="workspace-field">Email Address<input name="email" type="email" autocomplete="email" required></label><label class="workspace-field">Password<input name="password" type="password" autocomplete="new-password" minlength="8" required></label><label class="workspace-field">Confirm Password<input name="confirmPassword" type="password" autocomplete="new-password" minlength="8" required></label><label class="workspace-field">Phone Number<input name="phone" type="tel" autocomplete="tel" required></label><label class="workspace-field">Profile Image <span class="optional">(optional)</span><input name="photo" type="file" accept="image/png,image/jpeg,image/webp"></label><label class="workspace-field">Assign Role<select name="role" required><option value="staff">Staff</option><option value="admin">Admin</option></select></label><div class="workspace-form-actions"><button class="button button-primary" type="submit" data-user-submit>Add user</button><button class="button button-outline" type="button" data-cancel-user>Cancel</button></div><p class="workspace-message" data-user-message role="status" hidden></p></form><div class="workspace-toolbar"><div><h2>Team accounts</h2><p>Registered staff and administrators</p></div><div class="workspace-team-filters"><input class="workspace-input" type="search" data-team-search placeholder="Search users" aria-label="Search users"><select class="workspace-select" data-team-role aria-label="Filter users by role"><option value="all">All roles</option><option value="staff">Staff</option><option value="admin">Admin</option></select></div></div><span class="workspace-empty" data-team-empty hidden>No matching users found.</span><div class="workspace-table-wrap"><table class="workspace-table"><thead><tr><th>User</th><th>Phone</th><th>Role</th><th>Status</th><th>Actions</th></tr></thead><tbody data-team-rows>${renderTeamRows() || '<tr><td class="workspace-empty" colspan="5">No team accounts yet.</td></tr>'}</tbody></table></div></section>`;
    const overview = (accounts, transactions) => {
      const earned = transactions.reduce((sum, entry) => entry.points > 0 ? sum + entry.points : sum, 0);
      const redeemed = transactions.filter((entry) => entry.points < 0).length;
      const outstanding = accounts.reduce((sum, account) => sum + account.points, 0);
      const stats = createStats([
        ["Members", accounts.length, "Customer accounts", "♙"],
        ["Points outstanding", `${outstanding} pts`, "Available balances", "✦"],
        ["Points earned", `${earned} pts`, "Lifetime activity", "＋"],
        ["Rewards redeemed", redeemed, "Recorded redemptions", "♡"]
      ]);
      const dayTotals = Array.from({ length: 7 }, (_, index) => {
        const date = new Date();
        date.setHours(0, 0, 0, 0);
        date.setDate(date.getDate() - (6 - index));
        const total = transactions.filter((entry) => {
          const transactionDate = new Date(entry.date);
          return transactionDate.toDateString() === date.toDateString() && entry.points > 0;
        }).reduce((sum, entry) => sum + entry.points, 0);
        return { label: date.toLocaleDateString("en", { weekday: "short" }), total };
      });
      const maxTotal = Math.max(...dayTotals.map((item) => item.total), 1);
      const ranked = [...accounts].sort((a, b) => b.points - a.points).slice(0, 5);
      return `${makeWelcome(`Good day, ${escapeText(user?.name || "CaféLoyalty team")}!`, role === "admin" ? "Here is an overview of your customer loyalty program." : "Look up members and keep their loyalty records up to date.",
        role === "admin" ? '<a class="button button-primary" href="?view=customers">View members</a><a class="button button-outline" href="?view=reports">View reports</a>' : '<a class="button button-primary" href="?view=customers">＋ Add points</a><a class="button button-outline" href="?view=customers">Find a member</a>')}${stats}
        <div class="workspace-grid"><section class="workspace-card"><div class="workspace-card-heading"><div><h2>Points activity</h2><p>Points earned over the last seven days</p></div><span class="workspace-eyebrow">Last 7 days</span></div><div class="workspace-bars" role="img" aria-label="Points earned during the last seven days">${dayTotals.map((item) => `<div class="workspace-bar-column" title="${item.label}: ${item.total} points"><div class="workspace-bar" style="height:${Math.max(4, item.total / maxTotal * 100)}%"></div><span>${item.total}</span></div>`).join("")}</div><div class="workspace-axis">${dayTotals.map((item) => `<span>${item.label}</span>`).join("")}</div></section>
        <section class="workspace-card"><div class="workspace-card-heading"><div><h2>Top members</h2><p>By available points</p></div><a class="text-link" href="?view=customers">All members →</a></div><ol class="workspace-rank-list">${ranked.map((account, index) => `<li><span class="workspace-rank-number">${index + 1}</span><span><strong>${escapeText(account.name)}</strong><small>${escapeText(account.phone)}</small></span><b>${account.points} pts</b></li>`).join("") || "<li>No members yet.</li>"}</ol></section></div>
        <section class="workspace-card"><div class="workspace-card-heading"><div><h2>Recent point activity</h2><p>Latest earned points and reward redemptions</p></div><a class="text-link" href="?view=${role === "staff" ? "history" : "reports"}">View all →</a></div>${makeTable(["Date", "Member", "Activity", "Type", "Points"], transactionRows(transactions.slice(0, 6)), "No points activity yet.")}</section>`;
    };
    const renderView = (view) => {
      const accounts = readAccounts().filter((account) => account.role === "customer");
      const transactions = getTransactions(accounts);
      if (view === "overview") return overview(accounts, transactions);
      if (view === "customers") return `${makeWelcome("Customers", "Review each member's profile, membership level, and current loyalty balance.")}${memberTable(accounts)}`;
      if (role === "admin" && view === "loyalty") return `${makeWelcome("Loyalty program", "A simple points program focused on customer recognition.")}${createStats([["Espresso", "50 pts", "Coffee reward", "☕"], ["Chocolate chip cookie", "50 pts", "Bakery reward", "✦"], ["Latte", "70 pts", "Coffee reward", "☕"], ["Cheesecake", "150 pts", "Bakery reward", "♡"]])}<section class="workspace-card"><div class="workspace-card-heading"><div><h2>Program overview</h2><p>Customers can view their own balance, history, and available rewards from the public website.</p></div></div><p class="workspace-note">Reward prices are managed in the shared product catalogue. Redemptions are recorded against each member's balance.</p></section>`;
      if (role === "admin" && view === "users") return teamManagement();
      if (role === "admin" && view === "staff") {
        const team = listTeamAccounts();
        return `${makeWelcome("Staff access", "Role-based access for daily loyalty program operations.")}${createStats([["Admin accounts", team.filter((entry) => entry.role === "admin").length, "Management access", "♙"], ["Staff accounts", team.filter((entry) => entry.role === "staff").length, "Points operations", "♧"], ["Customer dashboards", "None", "Customers use the public website", "◎"], ["Data storage", "Local", "Browser demonstration", "▤"]])}<section class="workspace-card"><div class="workspace-card-heading"><div><h2>Workspace roles</h2><p>Admin and Staff use separate workspaces.</p></div></div>${makeTable(["Role", "Access"], '<tr><td><strong>Admin</strong><small>Management account</small></td><td>Overview, memberships, program summary, user management, and reports</td></tr><tr><td><strong>Staff</strong><small>Operations account</small></td><td>Customer management, add points, and redeem rewards</td></tr>')}</section>`;
      }
      if (role === "admin" && view === "reports") return `${makeWelcome("Reports", "A summary of customer loyalty activity and member balances.")}${createStats([["Total members", accounts.length, "Registered accounts", "♙"], ["Points earned", `${transactions.filter((entry) => entry.points > 0).reduce((sum, entry) => sum + entry.points, 0)} pts`, "Lifetime points issued", "＋"], ["Points redeemed", `${Math.abs(transactions.filter((entry) => entry.points < 0).reduce((sum, entry) => sum + entry.points, 0))} pts`, "Lifetime points used", "♡"], ["Outstanding", `${accounts.reduce((sum, account) => sum + account.points, 0)} pts`, "Current member balances", "✦"]])}<section class="workspace-card"><div class="workspace-card-heading"><div><h2>All point activity</h2><p>Every member transaction recorded in this browser</p></div></div>${makeTable(["Date", "Member", "Activity", "Type", "Points"], transactionRows(transactions), "No activity has been recorded yet.")}</section>`;
      if (role === "admin" && view === "settings") return `${makeWelcome("Settings", "Review the current demonstration setup.")}<section class="workspace-card"><div class="workspace-card-heading"><div><h2>Browser demo</h2><p>Membership data is stored locally in this browser.</p></div></div><p><strong>Signed in as:</strong> ${escapeText(user?.email || "Admin")}</p><p><strong>Role:</strong> Administrator</p><p class="workspace-note">This front-end demonstration does not connect to a production server or shared database.</p></section>`;
      if (["admin", "staff"].includes(role) && view === "redeem") {
        return `${makeWelcome("Staff-assisted redemption", "Find a customer by phone, review their balance, and only redeem after they agree.")}<section class="workspace-card"><div class="workspace-card-heading"><div><h2>Customer search</h2><p>Search by the phone number registered to the member account.</p></div></div><form class="workspace-form" data-member-search-form><label class="workspace-field">Customer phone number<input name="phone" type="tel" autocomplete="tel" required placeholder="e.g. 012846431"></label><button class="button button-primary" type="submit">Search customer</button></form><p class="workspace-message" data-member-search-message role="status" hidden></p><div data-member-search-result hidden></div></section><dialog class="redemption-dialog workspace-redemption-dialog" data-assisted-redemption-dialog aria-label="Confirm staff-assisted redemption"><div data-assisted-redemption-confirmation></div></dialog>`;
      }
      if (role === "staff" && view === "scanner") return `${makeWelcome("Redemption QR scanner", "Scan a customer's QR code or enter the redemption ID to verify collection.")}<div class="workspace-scanner-grid"><section class="workspace-card"><div class="workspace-card-heading"><div><h2>Camera scanner</h2><p>Camera access requires a secure browser context such as HTTPS or localhost.</p></div></div><div id="redemption-qr-reader" class="workspace-qr-reader"></div><div class="workspace-scanner-actions"><button class="button button-primary" type="button" data-start-redemption-scanner>Start camera</button><button class="button button-outline" type="button" data-stop-redemption-scanner hidden>Stop camera</button></div><p class="workspace-message" data-camera-message role="status">You can verify a redemption by ID if camera scanning is unavailable.</p></section><section class="workspace-card"><div class="workspace-card-heading"><div><h2>Manual redemption ID</h2><p>Enter the ID shown in the customer's profile or redemption receipt.</p></div></div><form class="workspace-form" data-redemption-lookup-form><label class="workspace-field">Redemption ID<input name="redemptionId" required autocomplete="off" placeholder="CL-1234-ABCD-5678-EF90"></label><button class="button button-primary" type="submit">Verify redemption</button></form><div class="workspace-verification-result" data-redemption-lookup-result aria-live="polite" hidden></div></section></div>`;
      if (role === "staff" && view === "history") return `${makeWelcome("Points history", "Review points earned and rewards redeemed across all customer accounts.")}<section class="workspace-card"><div class="workspace-card-heading"><div><h2>Member transactions</h2><p>${transactions.length} recorded activities</p></div></div>${makeTable(["Date", "Member", "Activity", "Type", "Points"], transactionRows(transactions), "No points activity yet.")}</section>`;
      return "";
    };
    const updateAddPointsPreview = (form) => {
      const cupsInput = form.elements.cups;
      const rawCups = cupsInput.value.trim();
      const cups = Number(rawCups);
      const currentPoints = Number(form.dataset.currentPoints);
      const validCups = rawCups !== "" && Number.isSafeInteger(cups) && cups > 0;
      const pointsEarned = validCups ? cups * 10 : 0;
      const newTotal = currentPoints + pointsEarned;
      const validTotal = validCups && Number.isSafeInteger(pointsEarned) && Number.isSafeInteger(currentPoints) && Number.isSafeInteger(newTotal);
      const validationMessage = rawCups && !validCups
        ? "Enter a positive whole number of cups."
        : rawCups && validCups && !validTotal
          ? "The new points balance would be too large."
          : "";

      cupsInput.setCustomValidity(validationMessage);
      form.querySelector("[data-points-earned]").textContent = validTotal ? `${pointsEarned} pts` : "—";
      form.querySelector("[data-points-current]").textContent = `${currentPoints} pts`;
      form.querySelector("[data-points-new-total]").textContent = validTotal ? `${newTotal} pts` : "—";
      form.querySelector("[data-points-confirmation]").textContent = validTotal
        ? `Confirm adding ${pointsEarned} points for ${cups} cup${cups === 1 ? "" : "s"} to ${form.dataset.customerName}.`
        : "Enter a positive whole number of cups to continue.";
      form.querySelector("[data-confirm-add-points]").disabled = !validTotal;
      form.querySelector("[data-add-points-message]").hidden = true;
    };
    const verifyRedemptionId = (value) => {
      const redemptionId = String(value).trim().toUpperCase();
      const redemption = expirePendingRedemptions().find((entry) => entry.id.toUpperCase() === redemptionId);
      renderRedemptionVerification(redemption);
    };
    const markRedemptionUsed = (redemptionId) => {
      const redemptions = expirePendingRedemptions();
      const redemption = redemptions.find((entry) => entry.id === redemptionId);
      if (!redemption) throw new Error("No redemption matches this ID.");
      if (redemption.status === "Used") {
        renderRedemptionVerification(redemption);
        toast("This reward has already been redeemed.", "error");
        return;
      }
      if (redemption.status === "Expired") {
        renderRedemptionVerification(redemption);
        toast("This redemption has expired.", "error");
        return;
      }
      redemption.status = "Used";
      redemption.usedAt = new Date().toISOString();
      saveRedemptions(redemptions);
      renderRedemptionVerification(redemption);
      toast("Reward collection confirmed. The redemption is now marked Used.");
    };
    const stopQrScanner = async () => {
      if (!qrScanner) return;
      const scanner = qrScanner;
      qrScanner = null;
      await scanner.stop();
      scanner.clear();
      content.querySelector("[data-start-redemption-scanner]")?.removeAttribute("hidden");
      content.querySelector("[data-stop-redemption-scanner]")?.setAttribute("hidden", "");
    };
    const startQrScanner = async () => {
      if (!window.isSecureContext) throw new Error("Camera scanning requires HTTPS or localhost. Use manual redemption ID entry instead.");
      if (!window.Html5Qrcode) throw new Error("The QR scanner library did not load. Use manual redemption ID entry instead.");
      const reader = content.querySelector("#redemption-qr-reader");
      if (!reader) throw new Error("The QR scanner is not available on this page.");
      qrScanner = new window.Html5Qrcode(reader.id);
      await qrScanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          const input = content.querySelector('[data-redemption-lookup-form] [name="redemptionId"]');
          if (input) input.value = decodedText;
          stopQrScanner()
            .then(() => verifyRedemptionId(decodedText))
            .catch((error) => toast(error.message, "error"));
        },
        () => {}
      );
      content.querySelector("[data-start-redemption-scanner]")?.setAttribute("hidden", "");
      content.querySelector("[data-stop-redemption-scanner]")?.removeAttribute("hidden");
      const cameraMessage = content.querySelector("[data-camera-message]");
      if (cameraMessage) cameraMessage.textContent = "Camera active. Point it at a CaféLoyalty redemption QR code.";
    };
    const render = () => {
      const requested = new URLSearchParams(window.location.search).get("view") || "overview";
      const view = viewNames[requested] ? requested : requested === "points" ? "customers" : "overview";
      if (requested !== view) window.history.replaceState(null, "", `${window.location.pathname}?view=${view}`);
      if (activeView === "scanner" && view !== "scanner" && qrScanner) {
        stopQrScanner().catch((error) => toast(error.message, "error"));
      }
      activeView = view;
      document.title = `${viewNames[view]} — CaféLoyalty`;
      document.getElementById("dashboard-heading").textContent = viewNames[view];
      document.getElementById("dashboard-nav").innerHTML = views.map(([key, label, icon]) =>
        `<a href="?view=${key}" ${key === view ? 'aria-current="page"' : ""}><span class="workspace-nav-icon" aria-hidden="true">${icon}</span>${label}</a>`).join("");
      const canAddPoints = ["admin", "staff"].includes(role) && ["customers", "redeem"].includes(view);
      content.innerHTML = `${renderView(view)}${canAddPoints ? customerPointsDialog() : ""}`;
      content.querySelector("[data-assisted-redemption-dialog]")?.addEventListener("close", () => {
        pendingAssistedRedemption = null;
      });
    };
    const closeSidebar = () => {
      sidebar.classList.remove("is-open");
      overlay.classList.remove("is-open");
      menuToggle.setAttribute("aria-expanded", "false");
    };
    menuToggle.addEventListener("click", () => {
      const open = menuToggle.getAttribute("aria-expanded") === "true";
      sidebar.classList.toggle("is-open", !open);
      overlay.classList.toggle("is-open", !open);
      menuToggle.setAttribute("aria-expanded", String(!open));
    });
    overlay.addEventListener("click", closeSidebar);
    document.getElementById("dashboard-nav").addEventListener("click", (event) => {
      if (event.target.closest("a")) closeSidebar();
    });
    content.addEventListener("click", async (event) => {
      const addCustomerPointsButton = event.target.closest("[data-add-customer-points]");
      if (addCustomerPointsButton) {
        try {
          if (!["admin", "staff"].includes(role)) throw new Error("You do not have permission to add customer points.");
          const customerId = addCustomerPointsButton.dataset.addCustomerPoints;
          const customer = readAccounts().find((entry) =>
            entry.id === customerId && entry.role === "customer" && entry.active !== false);
          if (!customer) throw new Error("This customer account is no longer available.");
          const dialog = content.querySelector("[data-add-points-dialog]");
          const form = content.querySelector("[data-customer-points-form]");
          if (!dialog || !form) throw new Error("The Add Points form is unavailable.");
          form.reset();
          form.elements.customerId.value = customer.id;
          form.elements.cups.value = "1";
          form.dataset.currentPoints = String(customer.points);
          form.dataset.customerName = customer.name;
          form.dataset.returnToMemberSearch = String(Boolean(addCustomerPointsButton.closest("[data-member-search-result]")));
          form.querySelector("[data-points-customer-name]").textContent = customer.name;
          form.querySelector("[data-points-membership-id]").textContent = customer.membershipId;
          form.querySelector("[data-points-phone]").textContent = customer.phone;
          form.querySelector("[data-points-current-balance]").textContent = `${customer.points} pts`;
          form.querySelector("[data-add-points-message]").hidden = true;
          updateAddPointsPreview(form);
          dialog.showModal();
          form.elements.cups.focus();
        } catch (error) {
          toast(error.message, "error");
        }
        return;
      }
      if (event.target.closest("[data-close-add-points], [data-cancel-add-points]")) {
        content.querySelector("[data-add-points-dialog]")?.close();
        return;
      }
      if (event.target.closest("[data-confirm-assisted-redemption]")) {
        try {
          const pending = pendingAssistedRedemption;
          if (!pending) throw new Error("Review the customer redemption again before confirming.");
          const redemption = saveRedemptionWithPoints(pending.customerId, pending.reward, "staff");
          pendingAssistedRedemption = null;
          content.querySelector("[data-assisted-redemption-dialog]")?.close();
          render();
          toast(`Redemption recorded for ${redemption.customerName}. ID: ${redemption.id}`);
        } catch (error) {
          toast(error.message, "error");
        }
        return;
      }
      if (event.target.closest("[data-cancel-assisted-redemption]")) {
        pendingAssistedRedemption = null;
        content.querySelector("[data-assisted-redemption-dialog]")?.close();
        return;
      }
      const markUsedButton = event.target.closest("[data-mark-redemption-used]");
      if (markUsedButton) {
        try { markRedemptionUsed(markUsedButton.dataset.markRedemptionUsed); }
        catch (error) { toast(error.message, "error"); }
        return;
      }
      if (event.target.closest("[data-start-redemption-scanner]")) {
        try { await startQrScanner(); }
        catch (error) {
          const cameraMessage = content.querySelector("[data-camera-message]");
          if (cameraMessage) cameraMessage.textContent = error.message;
          toast(error.message, "error");
        }
        return;
      }
      if (event.target.closest("[data-stop-redemption-scanner]")) {
        try { await stopQrScanner(); }
        catch (error) { toast(error.message, "error"); }
        return;
      }
      const addButton = event.target.closest("[data-add-user]");
      if (addButton) {
        const form = content.querySelector("[data-user-form]");
        form.reset();
        form.elements.userId.value = "";
        form.elements.password.required = true;
        form.elements.confirmPassword.required = true;
        content.querySelector("[data-user-submit]").textContent = "Add user";
        content.querySelector("[data-user-message]").hidden = true;
        form.hidden = false;
        form.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
      if (event.target.closest("[data-cancel-user]")) {
        const form = content.querySelector("[data-user-form]");
        form.reset();
        form.hidden = true;
      }
      const edit = event.target.closest("[data-edit-user]");
      if (edit) {
        const target = readAccounts().find((entry) => entry.id === edit.dataset.editUser);
        const form = content.querySelector("[data-user-form]");
        if (!target || target.role === "customer") return;
        form.reset();
        form.elements.userId.value = target.id;
        form.elements.name.value = target.name;
        form.elements.email.value = target.email;
        form.elements.phone.value = target.phone;
        form.elements.role.value = target.role;
        form.elements.password.required = false;
        form.elements.confirmPassword.required = false;
        content.querySelector("[data-user-submit]").textContent = "Save changes";
        content.querySelector("[data-user-message]").hidden = true;
        form.hidden = false;
        form.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
      const toggle = event.target.closest("[data-toggle-user]");
      if (toggle) {
        if (role !== "admin") {
          toast("Only administrators can change team account access.", "error");
          return;
        }
        const accounts = readAccounts();
        const target = accounts.find((entry) => entry.id === toggle.dataset.toggleUser)
          || DEMO_USERS.find((entry) => entry.id === toggle.dataset.toggleUser);
        if (!target || target.id === session.accountId) {
          toast("You cannot deactivate the account currently in use.", "error");
          return;
        }
        target.active = target.active === false;
        const existingIndex = accounts.findIndex((entry) => entry.id === target.id);
        const savedTarget = { id: target.id, name: target.name, email: target.email, role: target.role, active: target.active };
        if (existingIndex < 0) accounts.push(savedTarget);
        else accounts[existingIndex] = { ...accounts[existingIndex], active: target.active };
        saveAccounts(accounts);
        render();
        toast(`${target.name}'s account is ${target.active ? "active" : "deactivated"}.`);
      }
    });
    content.addEventListener("input", (event) => {
      if (!event.target.matches("[data-member-filter]")) return;
      const query = event.target.value.trim().toLowerCase();
      const rows = [...content.querySelectorAll("[data-member-row]")];
      let visible = 0;
      rows.forEach((row) => {
        const match = row.dataset.search.includes(query);
        row.hidden = !match;
        if (match) visible += 1;
      });
      const empty = content.querySelector("[data-filter-empty]");
      if (empty) empty.hidden = visible > 0;
    });
    content.addEventListener("input", (event) => {
      if (!event.target.matches('[data-customer-points-form] [name="cups"]')) return;
      updateAddPointsPreview(event.target.form);
    });
    const filterTeam = () => {
      const query = content.querySelector("[data-team-search]")?.value.trim().toLowerCase() || "";
      const roleFilter = content.querySelector("[data-team-role]")?.value || "all";
      const rows = [...content.querySelectorAll("[data-team-row]")];
      let visible = 0;
      rows.forEach((row) => {
        const matches = row.dataset.search.includes(query) && (roleFilter === "all" || row.dataset.role === roleFilter);
        row.hidden = !matches;
        if (matches) visible += 1;
      });
      const empty = content.querySelector("[data-team-empty]");
      if (empty) empty.hidden = visible > 0;
    };
    content.addEventListener("input", (event) => {
      if (event.target.matches("[data-team-search]")) filterTeam();
    });
    content.addEventListener("change", (event) => {
      if (event.target.matches("[data-team-role]")) filterTeam();
    });
    content.addEventListener("submit", async (event) => {
      const addPointsForm = event.target.closest("[data-customer-points-form]");
      if (addPointsForm) {
        event.preventDefault();
        if (!["admin", "staff"].includes(role)) {
          toast("You do not have permission to add customer points.", "error");
          return;
        }
        if (!addPointsForm.reportValidity()) return;
        try {
          const cups = Number(addPointsForm.elements.cups.value);
          if (!Number.isSafeInteger(cups) || cups < 1) throw new Error("Enter a positive whole number of cups.");
          const pointsEarned = cups * 10;
          if (!Number.isSafeInteger(pointsEarned)) throw new Error("The points amount is too large.");
          const accounts = readAccounts();
          const index = accounts.findIndex((entry) =>
            entry.id === addPointsForm.elements.customerId.value
            && entry.role === "customer" && entry.active !== false);
          if (index < 0) throw new Error("This customer account is no longer available.");
          const customer = accounts[index];
          if (!Number.isSafeInteger(customer.points) || customer.points < 0) {
            throw new Error("This customer's current points balance is invalid.");
          }
          if (customer.points !== Number(addPointsForm.dataset.currentPoints)) {
            addPointsForm.dataset.currentPoints = String(customer.points);
            addPointsForm.querySelector("[data-points-current-balance]").textContent = `${customer.points} pts`;
            updateAddPointsPreview(addPointsForm);
            const message = addPointsForm.querySelector("[data-add-points-message]");
            message.textContent = "The balance changed. Review the updated total and confirm again.";
            message.dataset.kind = "error";
            message.hidden = false;
            return;
          }
          const newTotal = customer.points + pointsEarned;
          if (!Number.isSafeInteger(newTotal)) throw new Error("The new points balance would be too large.");
          const returnToMemberSearch = addPointsForm.dataset.returnToMemberSearch === "true";
          const date = new Date().toISOString();
          customer.points = newTotal;
          customer.history = Array.isArray(customer.history) ? customer.history : [];
          customer.history.push({
            id: crypto.randomUUID(),
            description: `${cups} cup${cups === 1 ? "" : "s"} purchased`,
            points: pointsEarned,
            date
          });
          accounts[index] = customer;
          saveAccounts(accounts);
          content.querySelector("[data-add-points-dialog]")?.close();
          if (returnToMemberSearch) {
            const result = content.querySelector("[data-member-search-result]");
            if (result) {
              result.innerHTML = renderAssistedMemberResult(customer);
              result.hidden = false;
            }
          } else {
            render();
          }
          toast(`Added ${pointsEarned} points for ${cups} cup${cups === 1 ? "" : "s"} to ${customer.name}'s account.`);
        } catch (error) {
          const message = addPointsForm.querySelector("[data-add-points-message]");
          message.textContent = error.message;
          message.dataset.kind = "error";
          message.hidden = false;
          toast(error.message, "error");
        }
        return;
      }
      const memberSearchForm = event.target.closest("[data-member-search-form]");
      if (memberSearchForm) {
        event.preventDefault();
        const result = content.querySelector("[data-member-search-result]");
        const message = content.querySelector("[data-member-search-message]");
        try {
          const phone = normalizePhone(memberSearchForm.elements.phone.value);
          if (phone.length < 7 || phone.length > 15) throw new Error("Enter a valid member phone number.");
          const account = readAccounts().find((entry) =>
            entry.role === "customer" && normalizePhone(entry.phone) === phone && entry.active !== false);
          if (!account) throw new Error("No active customer account was found for that phone number.");
          result.innerHTML = renderAssistedMemberResult(account);
          result.hidden = false;
          message.hidden = true;
        } catch (error) {
          result.hidden = true;
          message.textContent = error.message;
          message.dataset.kind = "error";
          message.hidden = false;
        }
        return;
      }
      const assistedRedemptionForm = event.target.closest("[data-assisted-redemption-form]");
      if (assistedRedemptionForm) {
        event.preventDefault();
        if (!assistedRedemptionForm.reportValidity()) return;
        try {
          const customerId = assistedRedemptionForm.dataset.customerId;
          const reward = REWARDS.find((entry) => entry.name === assistedRedemptionForm.elements.reward.value);
          const account = readAccounts().find((entry) => entry.id === customerId && entry.role === "customer");
          if (!account || account.active === false) throw new Error("This customer account is no longer available.");
          if (!reward) throw new Error("Choose an available reward.");
          if (!assistedRedemptionForm.elements.customerAgreed.checked) {
            throw new Error("Confirm that the customer has agreed before continuing.");
          }
          if (account.points < reward.points) throw new Error(`This customer needs ${reward.points - account.points} more points.`);
          pendingAssistedRedemption = { customerId, reward };
          const dialog = content.querySelector("[data-assisted-redemption-dialog]");
          const confirmation = content.querySelector("[data-assisted-redemption-confirmation]");
          confirmation.innerHTML = `<div class="redemption-card redemption-confirm-card"><button class="redemption-close" type="button" data-cancel-assisted-redemption aria-label="Cancel redemption">×</button><span class="eyebrow">Customer agreement confirmed</span><h1>Confirm redemption?</h1><p>Confirm that ${escapeText(account.name)} agrees to redeem this reward.</p><img class="redemption-photo" src="${reward.image}" alt="${escapeText(reward.name)}"><h2>${escapeText(reward.name)}</h2><dl class="redemption-details"><div><dt>Points to deduct</dt><dd>${reward.points} pts</dd></div><div><dt>Balance after redemption</dt><dd>${account.points - reward.points} pts</dd></div></dl><div class="redemption-actions"><button class="button button-outline" type="button" data-cancel-assisted-redemption>Cancel</button><button class="button button-primary" type="button" data-confirm-assisted-redemption>Confirm redemption</button></div></div>`;
          dialog.setAttribute("aria-label", "Confirm staff-assisted redemption");
          dialog.showModal();
        } catch (error) {
          const message = assistedRedemptionForm.querySelector("[data-assist-message]");
          if (message) {
            message.textContent = error.message;
            message.dataset.kind = "error";
            message.hidden = false;
          }
          toast(error.message, "error");
        }
        return;
      }
      const redemptionLookupForm = event.target.closest("[data-redemption-lookup-form]");
      if (redemptionLookupForm) {
        event.preventDefault();
        try {
          verifyRedemptionId(redemptionLookupForm.elements.redemptionId.value);
        } catch (error) {
          renderRedemptionVerification(null, error.message);
        }
        return;
      }
      const userForm = event.target.closest("[data-user-form]");
      if (userForm) {
        event.preventDefault();
        if (role !== "admin") {
          toast("Only administrators can create or manage team accounts.", "error");
          return;
        }
        if (!userForm.reportValidity()) return;
        try {
          const values = Object.fromEntries(new FormData(userForm).entries());
          const name = String(values.name).trim();
          const email = String(values.email).trim().toLowerCase();
          const phone = String(values.phone).trim();
          const normalizedPhone = normalizePhone(phone);
          const userId = String(values.userId);
          const accounts = readAccounts();
          const original = userId ? accounts.find((entry) => entry.id === userId && entry.role !== "customer") : null;
          const duplicateEmail = DEMO_USERS.some((entry) => entry.email.toLowerCase() === email)
            || accounts.some((entry) => entry.id !== userId && entry.email.toLowerCase() === email);
          if (!name || name.length < 2) throw new Error("Enter the user's full name.");
          if (duplicateEmail) throw new Error("An account with that email address already exists.");
          if (normalizedPhone.length < 7 || normalizedPhone.length > 15) throw new Error("Enter a valid phone number.");
          if (!["admin", "staff"].includes(String(values.role))) throw new Error("Choose Staff or Admin as the role.");
          const password = String(values.password || "");
          if (!original && password.length < 8) throw new Error("Choose a password with at least 8 characters.");
          if (password && password !== values.confirmPassword) throw new Error("The passwords do not match.");
          if (password && password.length < 8) throw new Error("Choose a password with at least 8 characters.");
          if (original?.id === session.accountId && values.role !== "admin") throw new Error("You cannot remove your own administrator access.");
          const [photoFile] = userForm.elements.photo.files;
          const photo = photoFile ? await previewPhoto(photoFile) : original?.photo || "";
          const updated = {
            ...(original || {}),
            id: original?.id || crypto.randomUUID(),
            name, email, phone, role: String(values.role), active: original?.active !== false,
            photo, createdAt: original?.createdAt || new Date().toISOString()
          };
          if (password) {
            updated.passwordSalt = crypto.randomUUID();
            updated.passwordHash = await createHash(password, updated.passwordSalt);
          }
          if (original) accounts[accounts.findIndex((entry) => entry.id === original.id)] = updated;
          else accounts.push(updated);
          saveAccounts(accounts);
          userForm.reset();
          userForm.hidden = true;
          render();
          toast(original ? `${name}'s account has been updated.` : `${name} was added as ${updated.role === "admin" ? "an Admin" : "Staff"}.`);
        } catch (error) {
          const message = userForm.querySelector("[data-user-message]");
          message.textContent = error.message;
          message.dataset.kind = "error";
          message.hidden = false;
          toast(error.message, "error");
        }
        return;
      }
    });
    try {
      render();
    } catch (error) {
      toast(error.message, "error");
    }
  };

  document.addEventListener("DOMContentLoaded", () => {
    try {
      initializeDemoData();
      if (document.body.dataset.dashboardRole) initDashboard();
      else initSite();
    } catch (error) {
      toast(error.message, "error");
    }
  });
})();
