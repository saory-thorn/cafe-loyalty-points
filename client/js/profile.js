(() => {
  const PHOTO_KEY_PREFIX = "cafeLoyaltyProfilePhoto:";
  const normalizePhone = (phone) => String(phone || "").replace(/\D/g, "");
  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
  const photoKey = (phone) => `${PHOTO_KEY_PREFIX}${normalizePhone(phone)}`;

  document.addEventListener("DOMContentLoaded", () => {
    const session = window.ProtectedRoute(["customer"]);
    if (!session) return;

    const form = document.getElementById("profile-form");
    const feedback = document.getElementById("profile-feedback");
    const photo = document.getElementById("profile-photo");
    const initials = document.getElementById("profile-initials");
    const photoInput = document.getElementById("profile-photo-input");
    const ordersContainer = document.getElementById("profile-orders");
    let activeSession = session;
    let selectedPhoto = null;
    let removePhoto = false;

    const renderPhoto = (value) => {
      photo.hidden = !value;
      initials.hidden = Boolean(value);
      if (value) photo.src = value;
      document.getElementById("remove-profile-photo").disabled = !value && !selectedPhoto;
    };
    const showFeedback = (message, kind) => {
      feedback.textContent = message;
      feedback.dataset.kind = kind;
      feedback.hidden = false;
    };
    const loadOrders = () => {
      const saved = localStorage.getItem("cafeLoyaltyOrders");
      if (saved === null) return [];
      try {
        const orders = JSON.parse(saved);
        if (!Array.isArray(orders)) throw new TypeError("Order data must be a list.");
        return orders;
      } catch (error) {
        console.error("Could not read saved CaféLoyalty orders.", error);
        throw new Error("Saved order data is invalid. Clear this site's demo data and try again.");
      }
    };
    const renderOrders = () => {
      const memberOrders = loadOrders()
        .filter((order) => normalizePhone(order.customer?.phone) === normalizePhone(activeSession.phone))
        .sort((first, second) => new Date(second.createdAt) - new Date(first.createdAt));
      ordersContainer.innerHTML = memberOrders.length
        ? memberOrders.slice(0, 8).map((order) => `
          <article class="account-order">
            <div><strong>${escapeHtml(order.id)}</strong><span>${new Date(order.createdAt).toLocaleDateString()} · ${escapeHtml(order.status || "Pending")}</span><p>${order.items.map((item) => `${escapeHtml(item.name)} × ${Number(item.quantity)}`).join(", ")}</p></div>
            <strong>$${Number(order.total || 0).toFixed(2)}</strong>
          </article>`).join("")
        : '<p class="account-order-empty">You have no orders yet. <a href="menu.html">Explore the menu</a> to place your first order.</p>';
    };
    const renderSession = () => {
      document.getElementById("profile-display-name").textContent = activeSession.name;
      document.getElementById("profile-display-email").textContent = activeSession.email;
      document.getElementById("profile-name").value = activeSession.name;
      document.getElementById("profile-email").value = activeSession.email;
      document.getElementById("profile-phone").value = activeSession.phone;
      initials.textContent = activeSession.name.trim().charAt(0).toUpperCase() || "C";
      const member = window.CafeLoyalty.getCustomer(activeSession.phone);
      document.getElementById("profile-points").textContent = String(member?.points || 0);
      renderPhoto(localStorage.getItem(photoKey(activeSession.phone)));
      renderOrders();
    };

    try {
      renderSession();
    } catch (error) {
      window.CafeUi.reportError(error);
    }

    photoInput.addEventListener("change", () => {
      const file = photoInput.files?.[0];
      if (!file) return;
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 1.5 * 1024 * 1024) {
        photoInput.value = "";
        showFeedback("Choose a JPG, PNG, or WebP image smaller than 1.5 MB.", "error");
        return;
      }
      const reader = new FileReader();
      reader.addEventListener("load", () => {
        selectedPhoto = String(reader.result);
        removePhoto = false;
        renderPhoto(selectedPhoto);
        feedback.hidden = true;
      });
      reader.addEventListener("error", () => showFeedback("We couldn't read that photo. Please choose another.", "error"));
      reader.readAsDataURL(file);
    });

    document.getElementById("remove-profile-photo").addEventListener("click", () => {
      selectedPhoto = null;
      removePhoto = true;
      photoInput.value = "";
      renderPhoto("");
    });

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;

      const oldPhone = activeSession.phone;
      const profile = Object.fromEntries(new FormData(form));
      try {
        activeSession = window.CafeAuth.updateCustomerProfile(profile);
        const oldPhotoKey = photoKey(oldPhone);
        const newPhotoKey = photoKey(activeSession.phone);
        const savedPhoto = selectedPhoto || (removePhoto ? "" : localStorage.getItem(oldPhotoKey));
        if (oldPhotoKey !== newPhotoKey) localStorage.removeItem(oldPhotoKey);
        if (savedPhoto) localStorage.setItem(newPhotoKey, savedPhoto);
        else localStorage.removeItem(newPhotoKey);
        selectedPhoto = null;
        removePhoto = false;
        renderSession();
        showFeedback("Your profile details have been saved.", "success");
      } catch (error) {
        showFeedback(error.message || "Your profile could not be saved.", "error");
      }
    });
  });
})();
