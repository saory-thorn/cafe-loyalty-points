(() => {
  const menuImages = "stitch-menu/";
  const products = [
    { id: "caramel-oat-latte", name: "Caramel Oat Latte", category: "Coffee", price: 1.85, points: 10, badge: "House Favorite", description: "Double-shot espresso, steamed oat milk, and house-made toasted caramel.", image: "image_1.png", homeImage: "image_2.png" },
    { id: "vanilla-cold-brew", name: "Vanilla Cold Brew", category: "Coffee", price: 1.75, points: 10, description: "18-hour slow-steeped single-origin cold brew with Madagascar vanilla cream.", image: "image_2.png", homeImage: "image_3.png" },
    { id: "dark-cocoa-mocha", name: "Dark Cocoa Mocha", category: "Coffee", price: 1.90, points: 10, description: "Rich 70% dark chocolate melted into bold espresso with velvety microfoam.", image: "image_3.png", homeImage: "image_5.png" },
    { id: "honey-cappuccino", name: "Honey Cappuccino", category: "Coffee", price: 1.65, points: 10, description: "Velvety microfoam, wildflower honey, and a warm dusting of cinnamon.", image: "image_4.png" },
    { id: "classic-americano", name: "Classic Americano", category: "Coffee", price: 1.50, points: 10, description: "Freshly pulled double-origin espresso over hot filtered water.", image: "image_5.png" },
    { id: "iced-macchiato", name: "Iced Macchiato", category: "Coffee", price: 1.95, points: 10, badge: "Best Seller", description: "Layered chilled milk, rich espresso shots, and golden caramel drizzle.", image: "image_6.png" },
    { id: "espresso-tonic", name: "Espresso Tonic", category: "Other Drinks", price: 2.00, points: 10, description: "Bright Ethiopian espresso over sparkling botanical tonic and blood orange.", image: "image_7.png" },
    { id: "matcha-oat-latte", name: "Matcha Oat Latte", category: "Other Drinks", price: 2.50, points: 10, badge: "Seasonal", description: "First-harvest Uji matcha whisked to order and poured over chilled oat milk.", image: "image_8.png", homeImage: "image_4.png" },
    { id: "honey-yuzu-sparkler", name: "Honey Yuzu Sparkler", category: "Other Drinks", price: 2.10, points: 10, description: "Bright yuzu citrus marmalade and wildflower honey over crisp sparkling water.", image: "image_9.png" },
    { id: "spiced-chai-latte", name: "Spiced Chai Latte", category: "Other Drinks", price: 1.80, points: 10, description: "Assam black tea steeped with cardamom, ginger, and silky steamed milk.", image: "image_10.png" },
    { id: "burnt-basque-cheesecake", name: "Burnt Basque Cheesecake", category: "Cake", price: 2.20, points: 10, badge: "Chef's Pick", description: "Creamy caramelized cheesecake baked fresh with Madagascar vanilla bean.", image: "image_11.png" },
    { id: "dark-chocolate-truffle-cake", name: "Dark Chocolate Truffle Cake", category: "Cake", price: 3.00, points: 10, description: "Three-layer 70% dark cocoa sponge with silky espresso chocolate ganache.", image: "image_12.png" },
    { id: "matcha-tiramisu-cake", name: "Matcha Tiramisu Cake", category: "Cake", price: 2.60, points: 10, description: "Mascarpone cream layered over matcha-soaked sponge and Uji matcha dust.", image: "image_13.png" },
    { id: "french-butter-croissant", name: "French Butter Croissant", category: "Bakery", price: 0.75, points: 5, description: "Flaky laminated pastry baked each morning. Small $0.75 / Medium $1.25.", image: "image_14.png" },
    { id: "cinnamon-brioche-roll", name: "Cinnamon Brioche Roll", category: "Bakery", price: 1.10, points: 5, description: "Soft brioche swirled with brown sugar, cinnamon, and vanilla bean glaze.", image: "image_15.png" },
    { id: "toasted-almond-danish", name: "Toasted Almond Danish", category: "Bakery", price: 1.35, points: 5, description: "Crisp puff pastry filled with almond frangipane and toasted almonds.", image: "image_16.png" },
    { id: "chocolate-chip-cookie", name: "Chocolate Chip Cookie", category: "Bakery", price: 0.50, points: 5, description: "Golden butter cookie baked fresh with dark chocolate chunks.", image: "image_17.png" }
  ];
  const savedCatalog = localStorage.getItem("cafeLoyaltyDashboardProducts");
  let catalog = products.map((product) => ({ ...product, available: true }));
  if (savedCatalog !== null) {
    try {
      const parsed = JSON.parse(savedCatalog);
      if (!Array.isArray(parsed)) throw new TypeError("Product catalog must be a list.");
      catalog = parsed;
    } catch (error) {
      console.error("Could not read the saved CaféLoyalty product catalog.", error);
      throw new Error("Saved product data is invalid. Clear this site's demo data and try again.");
    }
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
