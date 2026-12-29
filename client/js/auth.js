(() => {
  const SESSION_KEY = "cafeLoyaltyDemoSession";
  const appRoot = new URL("../", document.currentScript.src);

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

  const register = (details) => window.CafeApi.post("/auth/register", details);

  const login = async (email, password, rememberMe = false) =>
    saveSession(await window.CafeApi.post("/auth/login", { email, password }), rememberMe);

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
    fetch("/auth/logout", { method: "POST", keepalive: true })
      .catch((error) => console.error("Server logout failed.", error));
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