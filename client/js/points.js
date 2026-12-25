(() => {
  const CUSTOMER_STORAGE_KEY = "cafeLoyaltyCustomers";
  const ACTIVE_PHONE_KEY = "cafeLoyaltyActivePhone";
  const DEMO_PHONE = "(503) 555-0148";

  const seedCustomers = () => ({
    "5035550148": {
      phone: DEMO_PHONE,
      name: "Maya Lin",
      points: 140,
      totalPointsEarned: 240,
      totalCupsPurchased: 14,
      transactions: [
        { date: "2026-12-18", description: "Caramel Oat Latte + Vanilla Cold Brew", quantity: 2, points: 20, type: "purchase" },
        { date: "2026-12-15", description: "Redeemed: 1 Free Bakery", quantity: 0, points: -100, type: "redemption" },
        { date: "2026-12-12", description: "Matcha Oat Latte (Large)", quantity: 1, points: 10, type: "purchase" },
        { date: "2026-12-09", description: "Honey Cappuccino + Dark Cocoa Mocha", quantity: 2, points: 20, type: "purchase" },
        { date: "2026-12-04", description: "Iced Macchiato", quantity: 1, points: 10, type: "purchase" }
      ]
    },
    "5035550182": {
      phone: "(503) 555-0182",
      name: "Daniel Brooks",
      points: 180,
      totalPointsEarned: 180,
      totalCupsPurchased: 18,
      transactions: [
        { date: "2026-12-17", description: "Vanilla Cold Brew", quantity: 1, points: 10, type: "purchase" },
        { date: "2026-12-13", description: "Caramel Oat Latte", quantity: 1, points: 10, type: "purchase" }
      ]
    }
  });

  const normalizePhone = (phone) => String(phone || "").replace(/\D/g, "");

  const readCustomers = () => {
    const saved = localStorage.getItem(CUSTOMER_STORAGE_KEY);
    if (saved === null) {
      const seeded = seedCustomers();
      localStorage.setItem(CUSTOMER_STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    try {
      return JSON.parse(saved);
    } catch (error) {
      console.error("Could not read saved CaféLoyalty customer data.", error);
      throw new Error("Saved customer data is invalid. Clear this site's demo data and try again.");
    }
  };

  const saveCustomers = (customers) => localStorage.setItem(CUSTOMER_STORAGE_KEY, JSON.stringify(customers));

  const getCustomer = (phone) => {
    const key = normalizePhone(phone);
    return key ? readCustomers()[key] || null : null;
  };

  const ensureCustomer = (name, phone) => {
    const { customers, customer, key } = getOrCreateCustomer(name, phone);
    customers[key] = customer;
    saveCustomers(customers);
    return customer;
  };

  const updateCustomerProfile = (oldPhone, changes) => {
    const customers = readCustomers();
    const oldKey = normalizePhone(oldPhone);
    const newKey = normalizePhone(changes.phone);
    if (newKey.length < 7 || newKey.length > 15) throw new Error("Enter a valid phone number.");
    if (newKey !== oldKey && customers[newKey]) {
      throw new Error("That phone number is already linked to another member.");
    }

    const customer = customers[oldKey] || {
      phone: oldPhone,
      name: changes.name,
      points: 0,
      totalPointsEarned: 0,
      totalCupsPurchased: 0,
      transactions: []
    };
    customer.name = changes.name;
    customer.phone = changes.phone;
    if (newKey !== oldKey) delete customers[oldKey];
    customers[newKey] = customer;
    saveCustomers(customers);
    if (normalizePhone(localStorage.getItem(ACTIVE_PHONE_KEY)) === oldKey) {
      localStorage.setItem(ACTIVE_PHONE_KEY, customer.phone);
    }
    return customer;
  };

  const getOrCreateCustomer = (name, phone) => {
    const key = normalizePhone(phone);
    if (key.length < 7) throw new Error("Enter a valid phone number to earn points.");
    const customers = readCustomers();
    const customer = customers[key] || {
      phone: String(phone).trim(),
      name: String(name || "CaféLoyalty Member").trim(),
      points: 0,
      totalPointsEarned: 0,
      totalCupsPurchased: 0,
      transactions: []
    };
    if (name && String(name).trim()) customer.name = String(name).trim();
    customer.phone = customer.phone || String(phone).trim();
    customers[key] = customer;
    return { customers, customer, key };
  };

  const addTransaction = (customer, transaction) => {
    customer.transactions.unshift({
      date: new Date().toISOString().slice(0, 10),
      ...transaction
    });
  };

  const recordPurchase = ({ name, phone, items, orderId }) => {
    const { customers, customer, key } = getOrCreateCustomer(name, phone);
    const points = items.reduce((total, item) => {
      const product = window.CafeProducts.getById(item.productId);
      if (!product) throw new Error(`Unknown product in order: ${item.productId}`);
      return total + window.CafeProducts.getPointsPerItem(product) * item.quantity;
    }, 0);
    if (points <= 0) throw new Error("This order does not contain any points-eligible items.");
    const cups = items.reduce((total, item) => {
      const product = window.CafeProducts.getById(item.productId);
      return total + (["Coffee", "Tea", "Other Drinks"].includes(product.category) ? item.quantity : 0);
    }, 0);
    customer.points += points;
    customer.totalPointsEarned += points;
    customer.totalCupsPurchased += cups;
    addTransaction(customer, {
      description: `Order ${orderId}`,
      quantity: cups,
      points,
      type: "purchase"
    });
    customers[key] = customer;
    saveCustomers(customers);
    localStorage.setItem(ACTIVE_PHONE_KEY, customer.phone);
    return customer;
  };

  const redeemReward = (phone, reward) => {
    const key = normalizePhone(phone);
    const customers = readCustomers();
    const customer = customers[key];
    if (!customer) throw new Error("Look up a member before redeeming a reward.");
    if (customer.points < reward.points) return { success: false, customer };
    customer.points -= reward.points;
    addTransaction(customer, {
      description: `Redeemed: ${reward.name}`,
      quantity: 0,
      points: -reward.points,
      type: "redemption"
    });
    customers[key] = customer;
    saveCustomers(customers);
    localStorage.setItem(ACTIVE_PHONE_KEY, customer.phone);
    return { success: true, customer };
  };

  window.CafeLoyalty = {
    DEMO_PHONE,
    normalizePhone,
    getCustomer,
    ensureCustomer,
    updateCustomerProfile,
    recordPurchase,
    redeemReward,
    getActivePhone: () => localStorage.getItem(ACTIVE_PHONE_KEY) || DEMO_PHONE,
    setActivePhone: (phone) => localStorage.setItem(ACTIVE_PHONE_KEY, String(phone).trim())
  };
})();
