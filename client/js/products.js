(() => {
  const menuImages = "stitch-menu/";
  // Products come from the database through /products-data.js
  const catalog = window.CAFE_PRODUCTS;
  if (!Array.isArray(catalog)) {
    throw new Error("Products not loaded. Start the server and open http://localhost:3000");
  }

  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);

  const formatPrice = (price) => `$${Number(price).toFixed(2)}`;

  const getPointsPerItem = (product) => {
    const savedRules = localStorage.getItem("cafeLoyaltyDashboardRules");
    if (savedRules === null) return Number(product.points) || 0;
    let rules;
    try {
      rules = JSON.parse(savedRules);
    } catch (error) {
      console.error("Could not read the saved CaféLoyalty points rules.", error);
      throw new Error("Saved points settings are invalid. Clear this site's demo data and try again.");
    }
    const ruleKey = {
      Coffee: "coffeePoints",
      Tea: "teaPoints",
      "Other Drinks": "teaPoints",
      Cake: "cakePoints",
      Bakery: "bakeryPoints"
    }[product.category];
    return ruleKey && Number.isFinite(Number(rules[ruleKey])) ? Number(rules[ruleKey]) : Number(product.points) || 0;
  };

  const getUnitPrice = (product, options = {}) => {
    let price = product.price;
    if (["Coffee", "Tea", "Other Drinks"].includes(product.category)) {
      price += { Small: 0, Medium: 0.30, Large: 0.60 }[options.size] ?? 0;
    } else if (product.id === "french-butter-croissant" && options.size === "Medium") {
      price += 0.50;
    } else if (product.category === "Cake" && options.portion === "Double") {
      price *= 2;
    }
    return Math.round(price * 100) / 100;
  };

  const createCard = (product, imageBase = "../assets/images/") => {
    const imageFolder = product.homeImage ? "stitch-home/" : menuImages;
    const imageName = product.homeImage || product.image;
    return `
      <article class="product-card">
        <div class="product-image-wrap">
          <img src="${imageBase}${imageFolder}${escapeHtml(imageName)}" alt="${escapeHtml(product.name)}" loading="lazy">
          ${product.badge ? `<span class="product-badge">${escapeHtml(product.badge)}</span>` : ""}
        </div>
        <div class="product-card-body">
          <div class="product-title-row">
            <h3>${escapeHtml(product.name)}</h3>
            <span class="price">${formatPrice(product.price)}</span>
          </div>
          <p>${escapeHtml(product.description)}</p>
          <div class="product-card-footer">
            <span class="points-badge">+${getPointsPerItem(product)} pts</span>
            <button class="button button-small button-outline add-to-cart" type="button" data-product-id="${escapeHtml(product.id)}" aria-label="Add ${escapeHtml(product.name)} to cart">
              <span aria-hidden="true">+</span> Add to Cart
            </button>
          </div>
        </div>
      </article>`;
  };

  window.CafeProducts = {
    products: catalog,
    categories: ["All", ...new Set(catalog.map((product) => product.category))],
    formatPrice,
    getUnitPrice,
    getPointsPerItem,
    createCard,
    getById: (id) => catalog.find((product) => product.id === id)
  };
})();
