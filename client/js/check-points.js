(() => {
  document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("points-lookup-form");
    if (!form) return;
    const phoneInput = document.getElementById("lookup-phone");
    const results = document.getElementById("points-results");
    const notFound = document.getElementById("points-not-found");
    const memberPhoto = document.getElementById("member-photo");
    const memberInitials = document.getElementById("member-avatar-initials");

    const renderCustomer = (customer) => {
      document.getElementById("member-name").textContent = customer.name;
      document.getElementById("member-phone").textContent = customer.phone;
      document.getElementById("member-cups").textContent = `${customer.totalCupsPurchased} cups`;
      document.getElementById("member-earned").textContent = `${customer.totalPointsEarned} pts`;
      document.getElementById("member-balance").textContent = String(customer.points);
      memberInitials.textContent = customer.name.trim().charAt(0).toUpperCase() || "C";
      const savedPhoto = localStorage.getItem(`cafeLoyaltyProfilePhoto:${window.CafeLoyalty.normalizePhone(customer.phone)}`);
      memberPhoto.hidden = !savedPhoto;
      memberInitials.hidden = Boolean(savedPhoto);
      if (savedPhoto) memberPhoto.src = savedPhoto;
      memberPhoto.alt = `${customer.name}'s profile photo`;
      const bakeryCount = Math.floor(customer.points / 100);
      const coffeeAway = Math.max(0, 200 - customer.points);
      document.getElementById("member-status").textContent = bakeryCount
        ? `You have enough points for ${bakeryCount} Free ${bakeryCount === 1 ? "Bakery" : "Bakery rewards"} (100 pts), and you're ${coffeeAway} pts away from 1 Free Coffee (200 pts).`
        : `Earn ${100 - customer.points} more points for 1 Free Bakery (100 pts), or ${coffeeAway} more for 1 Free Coffee (200 pts).`;
      document.getElementById("coffee-progress").textContent = `${Math.min(customer.points, 200)} / 200 pts`;
      document.getElementById("coffee-progress-bar").style.width = `${Math.min(100, Math.round(customer.points / 200 * 100))}%`;
      document.getElementById("coffee-progress-remaining").textContent = coffeeAway ? `${coffeeAway} pts to go` : "Free coffee unlocked";
      const history = document.getElementById("points-history");
      history.innerHTML = customer.transactions.slice(0, 5).map((transaction) => `
        <tr>
          <td>${new Date(`${transaction.date}T12:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</td>
          <td>${transaction.description}</td>
          <td>${transaction.quantity ? `${transaction.quantity} ${transaction.quantity === 1 ? "cup" : "cups"}` : "—"}</td>
          <td class="${transaction.points < 0 ? "negative-points" : "positive-points"}">${transaction.points > 0 ? "+" : ""}${transaction.points} pts</td>
        </tr>`).join("");
      results.hidden = false;
      notFound.hidden = true;
      window.CafeLoyalty.setActivePhone(customer.phone);
    };

    const lookup = async (phone) => {
      const digits = window.CafeLoyalty.normalizePhone(phone);
      if (digits.length < 7) {
        phoneInput.setCustomValidity("Enter a valid phone number.");
        form.reportValidity();
        return;
      }
      phoneInput.setCustomValidity("");
      const customer = window.CafeLoyalty.getCustomer(phone);
      results.hidden = !customer;
      notFound.hidden = Boolean(customer);
      if (customer) renderCustomer(customer);
    };

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      try {
        await lookup(phoneInput.value);
      } catch (error) {
        window.CafeUi.reportError(error);
      }
    });
    phoneInput.addEventListener("input", () => phoneInput.setCustomValidity(""));
    document.querySelectorAll("[data-demo-phone]").forEach((button) => button.addEventListener("click", () => {
      phoneInput.value = button.dataset.demoPhone;
      lookup(phoneInput.value).catch(window.CafeUi.reportError);
    }));
    const session = window.CafeAuth.getSession();
    phoneInput.value = session?.role === "customer"
      ? session.phone
      : window.CafeLoyalty.getActivePhone();
    lookup(phoneInput.value).catch(window.CafeUi.reportError);
  });
})();
