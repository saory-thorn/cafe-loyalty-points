(() => {
  const TAX_RATE = 0.08;

  document.addEventListener("DOMContentLoaded", () => {
    const list = document.getElementById("cart-items");
    if (!list) return;
    const summaryCount = document.getElementById("summary-count");
    const subtotalNode = document.getElementById("summary-subtotal");
    const taxNode = document.getElementById("summary-tax");
    const totalNode = document.getElementById("summary-total");
    const pointsNode = document.getElementById("summary-points");
    const checkoutButton = document.getElementById("checkout-button");
    const emptyState = document.getElementById("cart-empty-state");
    const form = document.getElementById("checkout-form");
    const confirmation = document.getElementById("order-confirmation");
    const nameInput = document.getElementById("customer-name");
    const phoneInput = document.getElementById("customer-phone");
    const emailInput = document.getElementById("customer-email");
    const pickupLocationInput = document.getElementById("pickup-location");
    const locations = {
      "sen-sok": {
        name: "CaféLoyalty — Sen Sok",
        address: "371 Street, Sen Sok, Phnom Penh"
      }
    };
    const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);

    const session = window.CafeAuth.getSession();
    if (session?.role === "customer") {
      nameInput.value = session.name;
      phoneInput.value = session.phone;
      emailInput.value = session.email;
    } else {
      const savedPhone = window.CafeLoyalty.getActivePhone();
      if (savedPhone) phoneInput.value = savedPhone;
    }
    phoneInput.addEventListener("input", () => phoneInput.setCustomValidity(""));

    const optionsMarkup = (item) => {
      const product = item.product;
      const controls = [];
      if (["Coffee", "Tea", "Other Drinks"].includes(product.category)) {
        controls.push(`
          <label class="inline-option">Size
            <select data-line-id="${item.lineId}" data-option="size">
              ${["Small", "Medium", "Large"].map((size) => `<option ${item.options.size === size ? "selected" : ""}>${size}</option>`).join("")}
            </select>
          </label>
          <label class="inline-option">Sugar
            <select data-line-id="${item.lineId}" data-option="sugar">
              ${["Regular", "Less Sweet", "Unsweetened"].map((sugar) => `<option ${item.options.sugar === sugar ? "selected" : ""}>${sugar}</option>`).join("")}
            </select>
          </label>
          <label class="inline-option">Ice / Temp
            <select data-line-id="${item.lineId}" data-option="ice">
              ${["Regular Ice", "Less Ice", "No Ice / Hot"].map((ice) => `<option ${item.options.ice === ice ? "selected" : ""}>${ice}</option>`).join("")}
            </select>
          </label>`);
      } else if (product.id === "french-butter-croissant") {
        controls.push(`<label class="inline-option">Size
          <select data-line-id="${item.lineId}" data-option="size">
            ${["Small", "Medium"].map((size) => `<option ${item.options.size === size ? "selected" : ""}>${size}</option>`).join("")}
          </select>
        </label>`);
      } else if (product.category === "Cake") {
        controls.push(`<label class="inline-option">Portion
          <select data-line-id="${item.lineId}" data-option="portion">
            <option value="Single" ${item.options.portion !== "Double" ? "selected" : ""}>Single Slice</option>
            <option value="Double" ${item.options.portion === "Double" ? "selected" : ""}>Double Portion</option>
          </select>
        </label>`);
      }
      return controls.length ? `<div class="cart-options">${controls.join("")}</div>` : "";
    };

    const render = () => {
      const items = window.CafeCart.getItems();
      const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
      const tax = Math.round(subtotal * TAX_RATE * 100) / 100;
      const points = items.reduce((sum, item) => sum + window.CafeProducts.getPointsPerItem(item.product) * item.quantity, 0);
      const quantity = items.reduce((sum, item) => sum + item.quantity, 0);
      emptyState.hidden = items.length > 0;
      list.innerHTML = items.map((item) => `
        <article class="cart-line">
          <img src="../assets/images/stitch-menu/${item.product.image}" alt="${escapeHtml(item.product.name)}" loading="lazy">
          <div class="cart-line-content">
            <div class="cart-line-heading">
              <div>
                <h3>${escapeHtml(item.product.name)}</h3>
                <span class="points-badge">+${window.CafeProducts.getPointsPerItem(item.product)} pts each</span>
              </div>
              <strong class="price">${window.CafeProducts.formatPrice(item.lineTotal)}</strong>
            </div>
            <p>${escapeHtml(item.product.description)}</p>
            ${optionsMarkup(item)}
            <div class="cart-line-actions">
              <div class="quantity-control" aria-label="Quantity for ${escapeHtml(item.product.name)}">
                <button type="button" data-quantity="-1" data-line-id="${item.lineId}" aria-label="Decrease quantity">−</button>
                <span>${item.quantity}</span>
                <button type="button" data-quantity="1" data-line-id="${item.lineId}" aria-label="Increase quantity">+</button>
              </div>
              <button type="button" class="text-button remove-item" data-line-id="${item.lineId}">Remove</button>
            </div>
          </div>
        </article>`).join("");
      summaryCount.textContent = `${quantity} ${quantity === 1 ? "item" : "items"}`;
      subtotalNode.textContent = window.CafeProducts.formatPrice(subtotal);
      taxNode.textContent = window.CafeProducts.formatPrice(tax);
      totalNode.textContent = window.CafeProducts.formatPrice(subtotal + tax);
      pointsNode.textContent = `+${points} pts`;
      checkoutButton.disabled = items.length === 0;
    };

    list.addEventListener("click", (event) => {
      const quantityButton = event.target.closest("[data-quantity]");
      const removeButton = event.target.closest(".remove-item");
      try {
        if (quantityButton) window.CafeCart.updateQuantity(quantityButton.dataset.lineId, Number(quantityButton.dataset.quantity));
        if (removeButton) window.CafeCart.removeItem(removeButton.dataset.lineId);
      } catch (error) {
        window.CafeUi.reportError(error);
      }
    });
    list.addEventListener("change", (event) => {
      const select = event.target.closest("[data-option]");
      if (!select) return;
      try {
        window.CafeCart.updateOptions(select.dataset.lineId, { [select.dataset.option]: select.value });
      } catch (error) {
        window.CafeUi.reportError(error);
      }
    });
    window.addEventListener("cafe:cartchange", render);

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const phone = phoneInput.value.trim();
      const phoneLength = window.CafeLoyalty.normalizePhone(phone).length;
      if (phoneLength < 7 || phoneLength > 15) {
        phoneInput.setCustomValidity("Enter a valid phone number.");
        form.reportValidity();
        return;
      }
      phoneInput.setCustomValidity("");
      const items = window.CafeCart.getItems();
      if (!items.length) return;
      const orderId = `CL-${Date.now().toString().slice(-7)}`;
      const pickupLocation = locations[pickupLocationInput.value];
      if (!pickupLocation) return;
      const order = {
        id: orderId,
        status: "Pending",
        pickupLocation,
        customer: {
          name: document.getElementById("customer-name").value.trim(),
          phone,
          email: document.getElementById("customer-email").value.trim()
        },
        items: items.map(({ product, quantity: itemQuantity, options, unitPrice }) => ({
          productId: product.id,
          name: product.name,
          quantity: itemQuantity,
          options,
          unitPrice
        })),
        subtotal: Number(subtotalNode.textContent.replace("$", "")),
        tax: Number(taxNode.textContent.replace("$", "")),
        total: Number(totalNode.textContent.replace("$", "")),
        createdAt: new Date().toISOString()
      };
      checkoutButton.disabled = true;
      checkoutButton.textContent = "Placing Order…";
      try {
        const qrCode = window.qrcode(0, "M");
        qrCode.addData(`CafeLoyalty demo order ${orderId}\nTotal: $${order.total.toFixed(2)}`);
        qrCode.make();
        const qrMarkup = qrCode.createSvgTag({ cellSize: 5, margin: 4, scalable: true });
        await window.CafeApi.createOrder(order);
        const savedOrders = JSON.parse(localStorage.getItem("cafeLoyaltyOrders") || "[]");
        savedOrders.unshift(order);
        localStorage.setItem("cafeLoyaltyOrders", JSON.stringify(savedOrders));
        const customer = window.CafeLoyalty.recordPurchase({
          name: order.customer.name,
          phone,
          items: order.items,
          orderId
        });
        window.CafeCart.clear();
        document.getElementById("confirmation-order-id").textContent = orderId;
        document.getElementById("confirmation-location").textContent = pickupLocation.address;
        document.getElementById("confirmation-order-total").textContent = window.CafeProducts.formatPrice(order.total);
        document.getElementById("confirmation-points").textContent = `+${order.items.reduce((sum, item) => sum + window.CafeProducts.getPointsPerItem(window.CafeProducts.getById(item.productId)) * item.quantity, 0)} points added to ${customer.name}'s balance.`;
        const qrContainer = document.getElementById("order-qr-code");
        qrContainer.innerHTML = qrMarkup;
        qrContainer.setAttribute("aria-label", `QR code for order ${orderId}, total ${window.CafeProducts.formatPrice(order.total)}`);
        confirmation.hidden = false;
        confirmation.scrollIntoView({ behavior: "smooth", block: "center" });
        window.CafeUi.showToast("Your demo order was saved on this device.");
      } catch (error) {
        window.CafeUi.reportError(error);
      } finally {
        checkoutButton.textContent = "Place Demo Order";
        render();
      }
    });

    render();
  });
})();
