(() => {
  const request = async (path, options) => {
    const response = await fetch(path, options);
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Request failed");
    return data;
  };
  const post = (path, payload) => request(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  window.CafeApi = {
    post,
    createOrder: (order) => post("/orders", order),
    redeemReward: (redemption) => post("/rewards/redeem", redemption)
  };

  // Copy the logged-in customer's points from the database into the page data
  const syncPoints = async () => {
    const response = await fetch("/auth/me");
    if (!response.ok) return; // not logged in
    const me = await response.json();
    if (me.role !== "customer" || !window.CafeLoyalty) return;

    const key = window.CafeLoyalty.normalizePhone(me.phone);
    window.CafeLoyalty.getCustomer(key); // creates the saved list on a first visit
    const customers = JSON.parse(localStorage.getItem("cafeLoyaltyCustomers") || "{}");
    const old = customers[key];
    const samePhone = window.CafeLoyalty.getActivePhone() === me.phone;
    if (old && old.points === me.points && samePhone) return;

    customers[key] = {
      totalPointsEarned: me.points,
      totalCupsPurchased: 0,
      transactions: [],
      ...old,
      name: me.name,
      phone: me.phone,
      points: me.points
    };
    localStorage.setItem("cafeLoyaltyCustomers", JSON.stringify(customers));
    window.CafeLoyalty.setActivePhone(me.phone);
    window.location.reload();
  };
  syncPoints().catch((error) => console.error("Could not load points.", error));
})();