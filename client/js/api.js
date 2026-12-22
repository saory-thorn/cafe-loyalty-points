(() => {
  const baseUrl = String(window.CAFE_API_BASE_URL || "").replace(/\/$/, "");

  const post = async (path, payload) => {
    if (!baseUrl) return { mode: "local-demo" };
    const response = await fetch(`${baseUrl}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (!response.ok) throw new Error(`The connected service returned ${response.status}. Please try again.`);
    return response.json();
  };

  window.CafeApi = {
    createOrder: (order) => post("/orders", order),
    redeemReward: (redemption) => post("/rewards/redeem", redemption)
  };
})();
