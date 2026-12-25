(() => {
  const ACCOUNTS_KEY = "cafeLoyaltyDemoAccounts";
  const SESSION_KEY = "cafeLoyaltyDemoSession";
  const appRoot = new URL("../", document.currentScript.src);
  const mockUsers = [
    { name: "Alex Morgan", phone: "(503) 555-0100", email: "admin@loyalcafe.com", password: "Admin123!", role: "management" },
    { name: "Jordan Lee", phone: "(503) 555-0110", email: "staff@loyalcafe.com", password: "Staff123!", role: "staff" }
  ];

  const dashboardUrl = (role) => {
    const destinations = {
      management: "management/dashboard/",
      staff: "staff/dashboard/",
      customer: "index.html"
    };
    const destination = destinations[role];
    if (!destination) throw new Error("This account has no dashboard destination.");
    return new URL(destination, appRoot).href;
  };
  const profileUrl = () => new URL("pages/profile.html", appRoot).href;
  const loginUrl = () => new URL("pages/login.html", appRoot).href;
  const homeUrl = () => new URL("index.html", appRoot).href;

  const saveSession = (account, rememberMe) => {
    const session = {
      name: account.name,
      phone: account.phone,
      email: account.email,
      role: account.role,
      signedInAt: new Date().toISOString()
    };
    const storage = rememberMe ? localStorage : sessionStorage;
    const otherStorage = rememberMe ? sessionStorage : localStorage;
    otherStorage.removeItem(SESSION_KEY);
    storage.setItem(SESSION_KEY, JSON.stringify(session));
    return session;
  };

  const readAccounts = () => {
    const saved = localStorage.getItem(ACCOUNTS_KEY);
    if (saved === null) return [];
    try {
      const accounts = JSON.parse(saved);
      if (!Array.isArray(accounts)) throw new TypeError("Account data must be a list.");
      return accounts;
    } catch (error) {
      console.error("Could not read the saved CaféLoyalty demo accounts.", error);
      throw new Error("Saved account data is invalid. Clear this site's demo data and try again.");
    }
  };

  const hashPassword = async (password, salt) => {
    if (!window.crypto?.subtle) {
      throw new Error("Secure password hashing is unavailable in this browser. Open the site over localhost or HTTPS.");
    }
    const encoded = new TextEncoder().encode(`${salt}:${password}`);
    const digest = await window.crypto.subtle.digest("SHA-256", encoded);
    return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  };

  const createSalt = () => {
    if (!window.crypto?.getRandomValues) {
      throw new Error("Secure account creation is unavailable in this browser.");
    }
    const bytes = window.crypto.getRandomValues(new Uint8Array(16));
    return [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  };

  const register = async ({ name, phone, email, password }) => {
    const accounts = readAccounts();
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPhone = phone.replace(/\D/g, "");
    const duplicateEmail = mockUsers.some((account) => account.email === normalizedEmail) ||
      accounts.some((account) => account.email.toLowerCase() === normalizedEmail);
    const duplicatePhone = accounts.some((account) => account.phone.replace(/\D/g, "") === normalizedPhone);
    if (duplicateEmail || duplicatePhone) {
      throw new Error("An account already uses that email or phone number.");
    }

    const salt = createSalt();
    const account = {
      name: name.trim(),
      phone: phone.trim(),
      email: normalizedEmail,
      role: "customer",
      salt,
      passwordHash: await hashPassword(password, salt),
      createdAt: new Date().toISOString()
    };
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify([...accounts, account]));
    const session = saveSession(account, true);
    if (window.CafeLoyalty) {
      window.CafeLoyalty.ensureCustomer(account.name, account.phone);
      window.CafeLoyalty.setActivePhone(account.phone);
    }
    return session;
  };

  const upsertManagedAccount = async ({ name, phone, email, password, role }) => {
    const session = getSession();
    if (!session || session.role !== "management") {
      throw new Error("Only an administrator can assign staff or administrator accounts.");
    }
    if (!["staff", "management"].includes(role)) {
      throw new Error("Choose a valid staff or administrator role.");
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (mockUsers.some((account) => account.email === normalizedEmail)) {
      throw new Error("That email belongs to a protected demo account.");
    }

    const accounts = readAccounts();
    const existing = accounts.find((account) => account.email.toLowerCase() === normalizedEmail);
    if (existing) {
      existing.name = name.trim();
      existing.phone = phone.trim();
      existing.role = role;
      if (password) {
        existing.salt = createSalt();
        existing.passwordHash = await hashPassword(password, existing.salt);
      }
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
      return existing;
    }
    if (!password) throw new Error("Set a temporary password to create this account.");

    const salt = createSalt();
    const account = {
      name: name.trim(),
      phone: phone.trim(),
      email: normalizedEmail,
      role,
      salt,
      passwordHash: await hashPassword(password, salt),
      createdAt: new Date().toISOString()
    };
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify([...accounts, account]));
    return account;
  };

  const login = async (email, password, rememberMe = false) => {
    const normalizedEmail = email.trim().toLowerCase();
    const mockAccount = mockUsers.find((candidate) => candidate.email === normalizedEmail);
    if (mockAccount) {
      if (mockAccount.password !== password) throw new Error("The password is incorrect. Please try again.");
      const session = saveSession(mockAccount, rememberMe);
      if (session.role === "customer" && window.CafeLoyalty) {
        window.CafeLoyalty.ensureCustomer(session.name, session.phone);
        window.CafeLoyalty.setActivePhone(session.phone);
      }
      return session;
    }

    const account = readAccounts().find((candidate) => candidate.email.toLowerCase() === normalizedEmail);
    if (!account) throw new Error("No demo account matches that email. Sign up first.");
    const passwordHash = await hashPassword(password, account.salt);
    if (passwordHash !== account.passwordHash) throw new Error("The password is incorrect. Please try again.");
    const session = saveSession(account, rememberMe);
    if (session.role === "customer" && window.CafeLoyalty) {
      window.CafeLoyalty.ensureCustomer(session.name, session.phone);
      window.CafeLoyalty.setActivePhone(session.phone);
    }
    return session;
  };

  const getSession = () => {
    const saved = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
    if (!saved) return null;
    try {
      const session = JSON.parse(saved);
      if (!session || !["management", "staff", "customer"].includes(session.role)) {
        throw new TypeError("Session has an unknown role.");
      }
      return session;
    } catch (error) {
      console.error("Could not read the saved CaféLoyalty demo session.", error);
      throw new Error("Saved session data is invalid. Log out and try again.");
    }
  };

  const updateSession = (changes) => {
    const current = getSession();
    if (!current) throw new Error("Sign in before updating your profile.");
    const updated = { ...current, ...changes };
    const storage = localStorage.getItem(SESSION_KEY) ? localStorage : sessionStorage;
    storage.setItem(SESSION_KEY, JSON.stringify(updated));
    return updated;
  };

  const updateCustomerProfile = ({ name, phone, email }) => {
    const current = getSession();
    if (!current || current.role !== "customer") {
      throw new Error("Sign in as a customer to update your profile.");
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPhone = phone.replace(/\D/g, "");
    if (normalizedPhone.length < 7 || normalizedPhone.length > 15) {
      throw new Error("Enter a valid phone number.");
    }

    const accounts = readAccounts();
    const accountIndex = accounts.findIndex((account) => account.email.toLowerCase() === current.email);
    if (accountIndex === -1) throw new Error("Your customer account could not be found.");
    const duplicateEmail = mockUsers.some((account) => account.email === normalizedEmail) ||
      accounts.some((account, index) => index !== accountIndex && account.email.toLowerCase() === normalizedEmail);
    const duplicatePhone = mockUsers.some((account) => account.phone.replace(/\D/g, "") === normalizedPhone) ||
      accounts.some((account, index) => index !== accountIndex && account.phone.replace(/\D/g, "") === normalizedPhone);
    if (duplicateEmail || duplicatePhone) {
      throw new Error("That email or phone number is already linked to another account.");
    }

    let updatedOrders = null;
    const savedOrders = localStorage.getItem("cafeLoyaltyOrders");
    if (savedOrders !== null) {
      try {
        const orders = JSON.parse(savedOrders);
        if (!Array.isArray(orders)) throw new TypeError("Order data must be a list.");
        const previousPhone = current.phone.replace(/\D/g, "");
        updatedOrders = orders.map((order) => {
          if (String(order.customer?.phone || "").replace(/\D/g, "") !== previousPhone) return order;
          return {
            ...order,
            customer: { ...order.customer, name: name.trim(), phone: phone.trim(), email: normalizedEmail }
          };
        });
      } catch (error) {
        console.error("Could not read saved CaféLoyalty orders.", error);
        throw new Error("Saved order data is invalid. Clear this site's demo data and try again.");
      }
    }

    const updatedAccount = {
      ...accounts[accountIndex],
      name: name.trim(),
      phone: phone.trim(),
      email: normalizedEmail
    };
    if (window.CafeLoyalty) {
      window.CafeLoyalty.updateCustomerProfile(current.phone, updatedAccount);
    }
    if (updatedOrders) localStorage.setItem("cafeLoyaltyOrders", JSON.stringify(updatedOrders));
    accounts[accountIndex] = updatedAccount;
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
    return updateSession({ name: updatedAccount.name, phone: updatedAccount.phone, email: normalizedEmail });
  };

  const logout = () => {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
  };

  const ProtectedRoute = (allowedRoles = []) => {
    const session = getSession();
    if (!session) {
      window.location.replace(loginUrl());
      return null;
    }
    if (allowedRoles.length && !allowedRoles.includes(session.role)) {
      window.location.replace(dashboardUrl(session.role));
      return null;
    }
    return session;
  };

  const RoleGuard = (requiredRole, requestedView, allowedViews) => {
    const session = ProtectedRoute();
    if (!session) return false;
    if (session.role !== requiredRole) {
      window.location.replace(dashboardUrl(session.role));
      return false;
    }
    if (!allowedViews.includes(requestedView)) {
      window.location.replace(`${window.location.pathname}?view=overview`);
      return false;
    }
    return true;
  };

  window.CafeAuth = {
    register, login, upsertManagedAccount, getSession, updateSession, updateCustomerProfile, logout,
    dashboardUrl, profileUrl, loginUrl, homeUrl
  };
  window.ProtectedRoute = ProtectedRoute;
  window.RoleGuard = RoleGuard;
})();
