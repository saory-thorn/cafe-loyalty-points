(() => {
  "use strict";

  const ACCOUNTS_KEY = "cafeLoyalty.accounts.v2";
  const SESSION_KEY = "cafeLoyalty.session.v2";
  const RETURN_ROUTE_KEY = "cafeLoyalty.returnRoute.v2";
  const REDEMPTION_KEY = "cafeLoyalty.lastRedemption.v2";
  const DEMO_USERS = [
    { id: "demo-admin", name: "CaféLoyalty Admin", email: "admin@cafeloyalty.com", password: "Admin123!", role: "admin" },
    { id: "demo-staff", name: "CaféLoyalty Staff", email: "staff@cafeloyalty.com", password: "Staff123!", role: "staff" }
  ];
  const REWARDS = [
    { name: "Espresso", category: "Coffee", description: "A bold, balanced shot with a smooth crema.", points: 100, image: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=800&q=85" },
    { name: "Americano", category: "Coffee", description: "Rich espresso softened with hot water.", points: 120, image: "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=800&q=85" },
    { name: "Cappuccino", category: "Coffee", description: "Espresso topped with velvety steamed milk and foam.", points: 150, image: "https://images.unsplash.com/photo-1570968915860-54d5c301fa9f?auto=format&fit=crop&w=800&q=85" },
    { name: "Café Latte", category: "Coffee", description: "A mellow espresso and silky steamed milk classic.", points: 180, image: "https://images.unsplash.com/photo-1561882468-9110e03e0f78?auto=format&fit=crop&w=800&q=85" },
    { name: "Mocha", category: "Coffee", description: "Espresso, chocolate, and creamy steamed milk.", points: 190, image: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=800&q=85" },
    { name: "Caramel Macchiato", category: "Coffee", description: "Espresso and steamed milk finished with caramel.", points: 220, image: "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=800&q=85" },
    { name: "Iced Matcha Latte", category: "Other Drinks", description: "Earthy matcha whisked smooth over cold milk.", points: 190, image: "https://images.unsplash.com/photo-1515823064-d6e0c04616a7?auto=format&fit=crop&w=800&q=85" },
    { name: "Strawberry Smoothie", category: "Other Drinks", description: "A cool, fruity blend of strawberries and yogurt.", points: 180, image: "https://images.unsplash.com/photo-1553530666-ba11a7da3888?auto=format&fit=crop&w=800&q=85" },
    { name: "Chocolate Milk", category: "Other Drinks", description: "Creamy chilled milk with a generous cocoa finish.", points: 130, image: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=800&q=85" },
    { name: "Iced Lemon Tea", category: "Other Drinks", description: "Refreshing black tea brightened with fresh lemon.", points: 140, image: "https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=800&q=85" },
    { name: "Chocolate Chip Cookie", category: "Cookies and Bakery", description: "A golden-baked cookie filled with chocolate chips.", points: 80, image: "https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&w=800&q=85" },
    { name: "Butter Cookie", category: "Cookies and Bakery", description: "A crisp, buttery biscuit with a delicate crumb.", points: 90, image: "https://images.unsplash.com/photo-1558961363-fa8fdf82db35?auto=format&fit=crop&w=800&q=85" },
    { name: "Croissant", category: "Cookies and Bakery", description: "Flaky, golden layers baked fresh for your break.", points: 150, image: "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=800&q=85" },
    { name: "Chocolate Muffin", category: "Cookies and Bakery", description: "A soft chocolate muffin with a rich cocoa center.", points: 160, image: "https://images.unsplash.com/photo-1607958996333-41aef7caefaa?auto=format&fit=crop&w=800&q=85" },
    { name: "Cheesecake", category: "Cookies and Bakery", description: "Silky, creamy cheesecake with a buttery crumb base.", points: 200, image: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=85" }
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
    if (customer.points < reward.points) {
      throw new Error(`You need ${reward.points - customer.points} more points to redeem this reward.`);
    }
    redemptionPending = true;
    document.querySelectorAll("[data-redeem]").forEach((item) => { item.disabled = true; });
    const description = reward.name;
    const date = new Date().toISOString();
    const previousPoints = customer.points;
    const previousHistoryLength = customer.history.length;
    customer.points -= reward.points;
    customer.history.push({ id: crypto.randomUUID(), description, points: -reward.points, date });
    let saved = false;
    let completed = false;
    try {
      saveCustomer(customer);
      saved = true;
      const receipt = { product: description, image: reward.image, points: reward.points, remaining: customer.points, date };
      sessionStorage.setItem(REDEMPTION_KEY, JSON.stringify(receipt));
      updateCustomerViews();
      renderRedemptionSuccess();
      document.querySelector("[data-redemption-dialog]").setAttribute("aria-label", "Reward redemption successful");
      completed = true;
    } catch (error) {
      if (!saved) {
        customer.points = previousPoints;
        customer.history.length = previousHistoryLength;
      }
      throw error;
    } finally {
      redemptionPending = false;
      if (!completed) document.querySelectorAll("[data-redeem]").forEach((item) => { item.disabled = false; });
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
        <p class="reward-message" data-reward-message role="status" hidden></p>
        <div class="reward-footer"><strong>${reward.points} pts</strong><button class="button button-primary" data-redeem="${reward.points}" data-reward="${escapeText(reward.name)}" type="button">Redeem</button></div>
      </article>`).join("")}</div></section>`).join("");
  };

  const renderRedemptionPrompt = (reward, points, target = document.querySelector("[data-redemption-success]")) => {
    if (!target) return;
    target.innerHTML = `<div class="redemption-card redemption-confirm-card"><button class="redemption-close" type="button" data-cancel-redemption aria-label="Cancel reward redemption">×</button><span class="eyebrow">One last step</span><h1>Redeem this reward?</h1><p>Confirm to use your points for this treat.</p><img class="redemption-photo" src="${reward.image}" alt="${escapeText(reward.name)}"><h2>${escapeText(reward.name)}</h2><dl class="redemption-details"><div><dt>Points to use</dt><dd>${reward.points} pts</dd></div><div><dt>Points after redemption</dt><dd>${points - reward.points} pts</dd></div></dl><div class="redemption-actions"><button class="button button-outline" type="button" data-cancel-redemption>Back</button><button class="button button-primary" type="button" data-confirm-redemption>Confirm</button></div></div>`;
  };

  const renderRedemptionSuccess = (target = document.querySelector("[data-redemption-success]")) => {
    if (!target) return;
    const receipt = JSON.parse(sessionStorage.getItem(REDEMPTION_KEY) || "null");
    if (!receipt) return;
    target.innerHTML = `<div class="redemption-card"><button class="redemption-close" type="button" data-close-redemption aria-label="Close redemption confirmation">×</button><span class="success-mark" aria-hidden="true">✓</span><span class="eyebrow">A little something, just for you</span><h1>Congratulations!</h1><p>Your reward has been successfully redeemed.</p><img class="redemption-photo" src="${receipt.image}" alt="${escapeText(receipt.product)}"><h2>${escapeText(receipt.product)}</h2><dl class="redemption-details"><div><dt>Points used</dt><dd>${Number(receipt.points)} pts</dd></div><div><dt>Remaining points</dt><dd>${Number(receipt.remaining)} pts</dd></div><div><dt>Redemption date</dt><dd>${new Date(receipt.date).toLocaleString("en", { dateStyle: "medium", timeStyle: "short" })}</dd></div></dl></div>`;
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
      document.querySelectorAll("[data-redeem]").forEach((button) => { button.disabled = false; });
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
    const views = role === "admin"
      ? [["overview", "Overview", "⌂"], ["customers", "Customers", "♙"], ["points", "Add points", "＋"], ["redeem", "Redeem rewards", "♡"], ["loyalty", "Loyalty program", "✦"], ["users", "User Management", "♧"], ["staff", "Staff access", "♙"], ["reports", "Reports", "▥"], ["settings", "Settings", "⚙"]]
      : [["overview", "Overview", "⌂"], ["customers", "Customers", "♙"], ["points", "Add points", "＋"], ["redeem", "Redeem rewards", "♡"], ["history", "Points history", "▤"]];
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
    const memberRows = (accounts) => accounts.map((account) => {
      const earned = (account.history || []).reduce((sum, entry) => entry.points > 0 ? sum + entry.points : sum, 0);
      return `<tr data-member-row data-search="${escapeText(`${account.name} ${account.email} ${account.phone} ${account.membershipId}`).toLowerCase()}"><td><strong>${escapeText(account.name)}</strong><small>${escapeText(account.email)}</small></td><td>${escapeText(account.membershipId)}</td><td>${escapeText(account.phone)}</td><td>${account.points} pts</td><td>${memberLevel(earned)}</td></tr>`;
    }).join("");
    const transactionRows = (transactions) => transactions.map((entry) => `<tr><td>${formatDate(entry.date)}</td><td><strong>${escapeText(entry.name)}</strong><small>${escapeText(entry.phone)}</small></td><td>${escapeText(entry.description)}</td><td>${entry.points < 0 ? "Redeemed" : "Earned"}</td><td class="${entry.points < 0 ? "points-negative" : "points-positive"}">${entry.points > 0 ? "+" : ""}${entry.points} pts</td></tr>`).join("");
    const memberTable = (accounts) => `<div class="workspace-toolbar"><div><h2>Customer memberships</h2><p>${accounts.length} registered member${accounts.length === 1 ? "" : "s"}</p></div><input class="workspace-input" type="search" data-member-filter placeholder="Search members" aria-label="Search members"></div><span class="workspace-empty" data-filter-empty hidden>No matching members found.</span>${makeTable(["Member", "Membership ID", "Phone", "Balance", "Level"], memberRows(accounts))}`;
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
        role === "admin" ? '<a class="button button-primary" href="?view=customers">View members</a><a class="button button-outline" href="?view=reports">View reports</a>' : '<a class="button button-primary" href="?view=points">＋ Add points</a><a class="button button-outline" href="?view=customers">Find a member</a>')}${stats}
        <div class="workspace-grid"><section class="workspace-card"><div class="workspace-card-heading"><div><h2>Points activity</h2><p>Points earned over the last seven days</p></div><span class="workspace-eyebrow">Last 7 days</span></div><div class="workspace-bars" role="img" aria-label="Points earned during the last seven days">${dayTotals.map((item) => `<div class="workspace-bar-column" title="${item.label}: ${item.total} points"><div class="workspace-bar" style="height:${Math.max(4, item.total / maxTotal * 100)}%"></div><span>${item.total}</span></div>`).join("")}</div><div class="workspace-axis">${dayTotals.map((item) => `<span>${item.label}</span>`).join("")}</div></section>
        <section class="workspace-card"><div class="workspace-card-heading"><div><h2>Top members</h2><p>By available points</p></div><a class="text-link" href="?view=customers">All members →</a></div><ol class="workspace-rank-list">${ranked.map((account, index) => `<li><span class="workspace-rank-number">${index + 1}</span><span><strong>${escapeText(account.name)}</strong><small>${escapeText(account.phone)}</small></span><b>${account.points} pts</b></li>`).join("") || "<li>No members yet.</li>"}</ol></section></div>
        <section class="workspace-card"><div class="workspace-card-heading"><div><h2>Recent point activity</h2><p>Latest earned points and reward redemptions</p></div><a class="text-link" href="?view=${role === "staff" ? "history" : "reports"}">View all →</a></div>${makeTable(["Date", "Member", "Activity", "Type", "Points"], transactionRows(transactions.slice(0, 6)), "No points activity yet.")}</section>`;
    };
    const renderView = (view) => {
      const accounts = readAccounts().filter((account) => account.role === "customer");
      const transactions = getTransactions(accounts);
      if (view === "overview") return overview(accounts, transactions);
      if (view === "customers") return `${makeWelcome("Customers", "Review each member's profile, membership level, and current loyalty balance.")}${memberTable(accounts)}`;
      if (role === "admin" && view === "loyalty") return `${makeWelcome("Loyalty program", "A simple points program focused on customer recognition.")}${createStats([["Espresso", "100 pts", "Coffee reward", "☕"], ["Chocolate chip cookie", "80 pts", "Bakery reward", "✦"], ["Cappuccino", "150 pts", "Coffee reward", "☕"], ["Cheesecake", "200 pts", "Bakery reward", "♡"]])}<section class="workspace-card"><div class="workspace-card-heading"><div><h2>Program overview</h2><p>Customers can view their own balance, history, and available rewards from the public website.</p></div></div><p class="workspace-note">Reward prices are managed in the shared product catalogue. Redemptions are recorded against each member's balance.</p></section>`;
      if (role === "admin" && view === "users") return teamManagement();
      if (role === "admin" && view === "staff") {
        const team = listTeamAccounts();
        return `${makeWelcome("Staff access", "Role-based access for daily loyalty program operations.")}${createStats([["Admin accounts", team.filter((entry) => entry.role === "admin").length, "Management access", "♙"], ["Staff accounts", team.filter((entry) => entry.role === "staff").length, "Points operations", "♧"], ["Customer dashboards", "None", "Customers use the public website", "◎"], ["Data storage", "Local", "Browser demonstration", "▤"]])}<section class="workspace-card"><div class="workspace-card-heading"><div><h2>Workspace roles</h2><p>Admin and Staff use separate workspaces.</p></div></div>${makeTable(["Role", "Access"], '<tr><td><strong>Admin</strong><small>Management account</small></td><td>Overview, memberships, program summary, user management, and reports</td></tr><tr><td><strong>Staff</strong><small>Operations account</small></td><td>Member lookup, add points, and redeem rewards</td></tr>')}</section>`;
      }
      if (role === "admin" && view === "reports") return `${makeWelcome("Reports", "A summary of customer loyalty activity and member balances.")}${createStats([["Total members", accounts.length, "Registered accounts", "♙"], ["Points earned", `${transactions.filter((entry) => entry.points > 0).reduce((sum, entry) => sum + entry.points, 0)} pts`, "Lifetime points issued", "＋"], ["Points redeemed", `${Math.abs(transactions.filter((entry) => entry.points < 0).reduce((sum, entry) => sum + entry.points, 0))} pts`, "Lifetime points used", "♡"], ["Outstanding", `${accounts.reduce((sum, account) => sum + account.points, 0)} pts`, "Current member balances", "✦"]])}<section class="workspace-card"><div class="workspace-card-heading"><div><h2>All point activity</h2><p>Every member transaction recorded in this browser</p></div></div>${makeTable(["Date", "Member", "Activity", "Type", "Points"], transactionRows(transactions), "No activity has been recorded yet.")}</section>`;
      if (role === "admin" && view === "settings") return `${makeWelcome("Settings", "Review the current demonstration setup.")}<section class="workspace-card"><div class="workspace-card-heading"><div><h2>Browser demo</h2><p>Membership data is stored locally in this browser.</p></div></div><p><strong>Signed in as:</strong> ${escapeText(user?.email || "Admin")}</p><p><strong>Role:</strong> Administrator</p><p class="workspace-note">This front-end demonstration does not connect to a production server or shared database.</p></section>`;
      if (["admin", "staff"].includes(role) && view === "points") return `${makeWelcome("Add points", "Look up a member and record points for a qualifying visit.")}<div class="workspace-grid"><section class="workspace-card"><div class="workspace-card-heading"><div><h2>Member lookup</h2><p>Search using the member's registered phone number.</p></div></div><form class="workspace-form" data-dashboard-form="lookup"><label class="workspace-field">Phone number<input name="phone" type="tel" required placeholder="Enter a phone number"></label><button class="button button-primary" type="submit">Find member</button></form><div class="workspace-note" data-lookup-result hidden></div></section><section class="workspace-card"><div class="workspace-card-heading"><div><h2>Points reminder</h2><p>Keep member activity clear and accurate.</p></div></div><p class="workspace-note">Each point update is attached to the member's account and appears in their history.</p></section></div><section class="workspace-card"><div class="workspace-card-heading"><div><h2>Record points</h2><p>Add points to a registered member.</p></div></div><form class="workspace-form" data-dashboard-form="points-add"><label class="workspace-field">Phone number<input name="phone" type="tel" required placeholder="Member phone number"></label><label class="workspace-field">Points earned<input name="points" type="number" min="1" max="10000" step="1" required placeholder="e.g. 10"></label><label class="workspace-field">Activity description<input name="description" required maxlength="100" placeholder="Qualifying visit"></label><button class="button button-primary" type="submit">Add points</button><p class="workspace-message" data-form-message hidden></p></form></section>`;
      if (["admin", "staff"].includes(role) && view === "redeem") {
        const options = [...new Set(REWARDS.map((reward) => reward.category))].map((category) => `<optgroup label="${escapeText(category)}">${REWARDS.filter((reward) => reward.category === category).map((reward) => `<option value="${escapeText(reward.name)}">${escapeText(reward.name)} · ${reward.points} pts</option>`).join("")}</optgroup>`).join("");
        return `${makeWelcome("Redeem rewards", "Confirm the customer's balance before redeeming a café product.")}<section class="workspace-card"><div class="workspace-card-heading"><div><h2>Member reward redemption</h2><p>Successful redemptions are recorded in points history.</p></div></div><form class="workspace-form" data-dashboard-form="redeem"><label class="workspace-field">Phone number<input name="phone" type="tel" required placeholder="Member phone number"></label><label class="workspace-field">Reward<select name="reward">${options}</select></label><button class="button button-primary" type="submit">Redeem reward</button><p class="workspace-message" data-form-message hidden></p></form></section>`;
      }
      if (role === "staff" && view === "history") return `${makeWelcome("Points history", "Review points earned and rewards redeemed across all customer accounts.")}<section class="workspace-card"><div class="workspace-card-heading"><div><h2>Member transactions</h2><p>${transactions.length} recorded activities</p></div></div>${makeTable(["Date", "Member", "Activity", "Type", "Points"], transactionRows(transactions), "No points activity yet.")}</section>`;
      return "";
    };
    const render = () => {
      const requested = new URLSearchParams(window.location.search).get("view") || "overview";
      const view = viewNames[requested] ? requested : "overview";
      if (requested !== view) window.history.replaceState(null, "", `${window.location.pathname}?view=overview`);
      activeView = view;
      document.title = `${viewNames[view]} — CaféLoyalty`;
      document.getElementById("dashboard-heading").textContent = viewNames[view];
      document.getElementById("dashboard-nav").innerHTML = views.map(([key, label, icon]) =>
        `<a href="?view=${key}" ${key === view ? 'aria-current="page"' : ""}><span class="workspace-nav-icon" aria-hidden="true">${icon}</span>${label}</a>`).join("");
      content.innerHTML = renderView(view);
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
    content.addEventListener("click", (event) => {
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
      const form = event.target.closest("[data-dashboard-form]");
      if (!form) return;
      event.preventDefault();
      try {
        const values = Object.fromEntries(new FormData(form).entries());
        const phone = normalizePhone(String(values.phone || ""));
        if (phone.length < 7 || phone.length > 15) throw new Error("Enter a valid member phone number.");
        const accounts = readAccounts();
        const index = accounts.findIndex((account) => account.role === "customer" && normalizePhone(account.phone) === phone);
        if (index < 0) {
          if (form.dataset.dashboardForm === "lookup") {
            const result = form.parentElement.querySelector("[data-lookup-result]");
            result.textContent = "No member account was found for that number.";
            result.hidden = false;
            return;
          }
          throw new Error("No member account was found for that number.");
        }
        const account = accounts[index];
        if (form.dataset.dashboardForm === "lookup") {
          const result = form.parentElement.querySelector("[data-lookup-result]");
          result.textContent = `${account.name} · ${account.points} points · ${account.membershipId}`;
          result.hidden = false;
          return;
        }
        if (form.dataset.dashboardForm === "points-add") {
          const points = Number(values.points);
          if (!Number.isInteger(points) || points < 1 || points > 10000) throw new Error("Enter a whole number between 1 and 10,000 points.");
          account.points += points;
          account.history.push({ description: String(values.description).trim(), points, date: new Date().toISOString() });
        } else if (form.dataset.dashboardForm === "redeem") {
          const reward = REWARDS.find((entry) => entry.name === values.reward);
          if (!reward) throw new Error("Choose a valid reward.");
          const cost = reward.points;
          if (account.points < cost) throw new Error(`This member needs ${cost - account.points} more points.`);
          account.points -= cost;
          account.history.push({ id: crypto.randomUUID(), description: reward.name, points: -cost, date: new Date().toISOString() });
        }
        accounts[index] = account;
        saveAccounts(accounts);
        render();
        toast(form.dataset.dashboardForm === "redeem" ? "Reward redeemed successfully." : `${values.points} points added to ${account.name}'s account.`);
      } catch (error) {
        const message = form.querySelector("[data-form-message]");
        if (message) {
          message.textContent = error.message;
          message.dataset.kind = "error";
          message.hidden = false;
        }
        toast(error.message, "error");
      }
    });
    try {
      render();
    } catch (error) {
      toast(error.message, "error");
    }
  };

  document.addEventListener("DOMContentLoaded", () => {
    if (document.body.dataset.dashboardRole) initDashboard();
    else initSite();
  });
})();
