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
      customer: "dashboards/customer.html"
    };
    const destination = destinations[role];
    if (!destination) throw new Error("This account has no dashboard destination.");
    return new URL(destination, appRoot).href;
  };
  const loginUrl = () => new URL("pages/login.html", appRoot).href;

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
    return { name: account.name, phone: account.phone, email: account.email, role: account.role };
  };

  const login = async (email, password, rememberMe = false) => {
    const normalizedEmail = email.trim().toLowerCase();
    const mockAccount = mockUsers.find((candidate) => candidate.email === normalizedEmail);
    if (mockAccount) {
      if (mockAccount.password !== password) throw new Error("The password is incorrect. Please try again.");
      return saveSession(mockAccount, rememberMe);
    }

    const account = readAccounts().find((candidate) => candidate.email.toLowerCase() === normalizedEmail);
    if (!account) throw new Error("No demo account matches that email. Sign up first.");
    const passwordHash = await hashPassword(password, account.salt);
    if (passwordHash !== account.passwordHash) throw new Error("The password is incorrect. Please try again.");
    return saveSession(account, rememberMe);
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

  window.CafeAuth = { register, login, getSession, updateSession, logout, dashboardUrl, loginUrl };
  window.ProtectedRoute = ProtectedRoute;
  window.RoleGuard = RoleGuard;
})();
