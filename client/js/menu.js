(() => {
  document.addEventListener("DOMContentLoaded", () => {
    const container = document.getElementById("menu-products");
    if (!container) return;
    const search = document.getElementById("menu-search");
    const resultCount = document.getElementById("menu-result-count");
    const emptyState = document.getElementById("menu-empty-state");
    const showAllButton = document.getElementById("show-all-items");
    const filters = [...document.querySelectorAll(".filter-button")];
    let activeCategory = "All";

    const render = () => {
      const query = search.value.trim().toLowerCase();
      const filtered = window.CafeProducts.products.filter((product) => {
        if (product.available === false) return false;
        const matchesCategory = activeCategory === "All" || product.category === activeCategory;
        const matchesQuery = `${product.name} ${product.description} ${product.category}`.toLowerCase().includes(query);
        return matchesCategory && matchesQuery;
      });
      container.innerHTML = filtered.map((product) => window.CafeProducts.createCard(product)).join("");
      resultCount.textContent = `Showing ${filtered.length} ${filtered.length === 1 ? "item" : "items"}`;
      emptyState.hidden = filtered.length !== 0;
    };

    filters.forEach((button) => button.addEventListener("click", () => {
      activeCategory = button.dataset.category;
      filters.forEach((filter) => {
        const active = filter === button;
        filter.classList.toggle("is-active", active);
        filter.setAttribute("aria-pressed", String(active));
      });
      render();
    }));
    search.addEventListener("input", render);
    showAllButton.addEventListener("click", () => {
      search.value = "";
      filters.find((button) => button.dataset.category === "All").click();
    });
    render();
  });
})();
