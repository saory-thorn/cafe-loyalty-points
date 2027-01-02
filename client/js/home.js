(() => {
  document.addEventListener("DOMContentLoaded", () => {
    const container = document.getElementById("featured-products");
    if (!container) return;
    const featuredIds = ["caramel-oat-latte", "vanilla-cold-brew", "matcha-oat-latte", "dark-cocoa-mocha"];
    container.innerHTML = featuredIds
      .map((id) => window.CafeProducts.getById(id))
      .filter((product) => product && product.available !== false)
      .map((product) => window.CafeProducts.createCard(product, "assets/images/"))
      .join("");
  });
})();
