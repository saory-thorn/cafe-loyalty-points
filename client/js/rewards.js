(() => {
  const defaultRewards = [
    { id: "free-bakery", name: "1 Free Bakery", points: 100, image: "image_2.png", description: "Redeem for any French Butter Croissant, Cinnamon Brioche Roll, or Toasted Almond Danish.", category: "Free Item Rewards" },
    { id: "free-coffee", name: "1 Free Coffee", points: 200, image: "image_3.png", description: "Any handcrafted hot or iced coffee—Americano, Caramel Oat Latte, Cold Brew, or Macchiato.", category: "Free Item Rewards" },
    { id: "free-cake", name: "1 Free Cake", points: 250, image: "image_4.png", description: "Enjoy a slice of Burnt Basque Cheesecake, Dark Chocolate Truffle Cake, or Matcha Tiramisu.", category: "Free Item Rewards" },
    { id: "size-upgrade", name: "Free Size Upgrade", points: 40, image: "", description: "Upgrade any Small or Medium coffee to Large, or add oat milk free.", category: "Quick Perks & Discounts" },
    { id: "one-dollar-off", name: "$1.00 Off Any Order", points: 80, image: "", description: "Apply an instant $1.00 discount to any coffee, cake, or bakery order at checkout.", category: "Quick Perks & Discounts" },
    { id: "bean-bag-discount", name: "25% Off Whole Bean Bag", points: 300, image: "", description: "Take home our house-roasted single-origin beans for 25% off.", category: "Quick Perks & Discounts" }
  ];
  const savedRewards = localStorage.getItem("cafeLoyaltyDashboardRewards");
  let rewards = defaultRewards;
  if (savedRewards !== null) {
    try {
      const parsed = JSON.parse(savedRewards);
      if (!Array.isArray(parsed)) throw new TypeError("Reward data must be a list.");
      rewards = parsed;
    } catch (error) {
      console.error("Could not read the saved CaféLoyalty rewards.", error);
      throw new Error("Saved reward data is invalid. Clear this site's demo data and try again.");
    }
  }

  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);

  document.addEventListener("DOMContentLoaded", () => {
    const cards = document.getElementById("reward-cards");
    if (!cards) return;
    const quickCards = document.getElementById("quick-reward-cards");
    const memberName = document.getElementById("rewards-member-name");
    const balance = document.getElementById("rewards-balance");
    const progressText = document.getElementById("rewards-progress-text");
    const progressBar = document.getElementById("rewards-progress-bar");
    const progressRemaining = document.getElementById("rewards-progress-remaining");
    const memberPhoto = document.getElementById("rewards-member-photo");
    const memberInitials = document.getElementById("rewards-member-initials");
    const notice = document.getElementById("redemption-notice");
    const session = window.CafeAuth.getSession();
    let activePhone = session?.role === "customer"
      ? session.phone
      : window.CafeLoyalty.getActivePhone();

    const render = () => {
      let customer = window.CafeLoyalty.getCustomer(activePhone);
      if (!customer) {
        if (session?.role === "customer") {
          customer = window.CafeLoyalty.ensureCustomer(session.name, session.phone);
        } else {
          activePhone = window.CafeLoyalty.DEMO_PHONE;
          customer = window.CafeLoyalty.getCustomer(activePhone);
        }
      }
      memberName.textContent = customer.name;
      balance.textContent = String(customer.points);
      const coffeeProgress = Math.min(100, Math.round(customer.points / 200 * 100));
      progressText.textContent = `Next Free Coffee: ${Math.min(customer.points, 200)} / 200 pts`;
      progressBar.style.width = `${coffeeProgress}%`;
      progressRemaining.textContent = customer.points >= 200
        ? "Free coffee unlocked"
        : `${200 - customer.points} pts needed`;
      memberInitials.textContent = customer.name.trim().charAt(0).toUpperCase() || "C";
      const savedPhoto = localStorage.getItem(`cafeLoyaltyProfilePhoto:${window.CafeLoyalty.normalizePhone(customer.phone)}`);
      memberPhoto.hidden = !savedPhoto;
      memberInitials.hidden = Boolean(savedPhoto);
      memberPhoto.alt = `${customer.name}'s profile photo`;
      if (savedPhoto) memberPhoto.src = savedPhoto;
      const renderCards = (group) => group.map((reward) => {
        const eligible = customer.points >= reward.points;
        const remaining = Math.max(0, reward.points - customer.points);
        const image = reward.image
          ? `<img src="../assets/images/stitch-rewards/${escapeHtml(reward.image)}" alt="" loading="lazy">`
          : `<div class="reward-icon" aria-hidden="true">${reward.id === "size-upgrade" ? "↗" : reward.id === "one-dollar-off" ? "$" : "☕"}</div>`;
        return `
          <article class="reward-card ${eligible ? "is-eligible" : ""}">
            ${image}
            <div class="reward-card-body">
              <span class="eyebrow">${Number(reward.points)} pts</span>
              <h3>${escapeHtml(reward.name)}</h3>
              <p>${escapeHtml(reward.description)}</p>
              <div class="reward-progress">
                <span>${customer.points} / ${reward.points} pts</span>
                <div class="progress-track"><span style="width:${Math.min(100, Math.round(customer.points / reward.points * 100))}%"></span></div>
                <strong>${eligible ? "Ready to Redeem" : `${remaining} pts needed`}</strong>
              </div>
              <button class="button ${eligible ? "button-primary" : "button-disabled"} redeem-button" type="button" data-reward-id="${escapeHtml(reward.id)}" ${eligible ? "" : "disabled"}>
                Redeem Reward
              </button>
            </div>
          </article>`;
      }).join("");
      cards.innerHTML = renderCards(rewards.filter((reward) => reward.category === "Free Item Rewards"));
      quickCards.innerHTML = renderCards(rewards.filter((reward) => reward.category === "Quick Perks & Discounts"));
    };

    const redeemReward = async (event) => {
      const button = event.target.closest(".redeem-button");
      if (!button || button.disabled) return;
      const reward = rewards.find((item) => item.id === button.dataset.rewardId);
      if (!reward) {
        window.CafeUi.showToast("That reward is no longer available.", "error");
        return;
      }
      try {
        await window.CafeApi.redeemReward({ phone: activePhone, rewardId: reward.id });
        const result = window.CafeLoyalty.redeemReward(activePhone, reward);
        if (!result.success) {
          window.CafeUi.showToast("You need more points to redeem this reward.", "error");
          return;
        }
        activePhone = result.customer.phone;
        notice.hidden = false;
        document.getElementById("redemption-code").textContent = `CAFE-${reward.points}PTS`;
        document.getElementById("redemption-message").textContent = `${reward.name} redeemed for ${reward.points} points. Your new balance is ${result.customer.points} pts.`;
        render();
        window.CafeUi.showToast("Reward redeemed successfully.");
      } catch (error) {
        window.CafeUi.reportError(error);
      }
    };
    cards.addEventListener("click", redeemReward);
    quickCards.addEventListener("click", redeemReward);

    render();
  });
})();
