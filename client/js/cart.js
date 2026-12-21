(() => {
  const STORAGE_KEY = "cafeLoyaltyCart";

  const readCart = () => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return [];
    try {
      const cart = JSON.parse(saved);
      if (!Array.isArray(cart)) throw new TypeError("Cart data must be a list.");
      return cart;
    } catch (error) {
      console.error("Could not read the saved CaféLoyalty cart.", error);
      throw new Error("Saved cart data is invalid. Clear this site's demo data and try again.");
    }
  };

  const notifyChange = () => window.dispatchEvent(new CustomEvent("cafe:cartchange"));

  const saveCart = (cart) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    notifyChange();
  };

  const defaultOptions = (product) => {
    if (["Coffee", "Tea", "Other Drinks"].includes(product.category)) {
      return { size: "Medium", sugar: "Regular", ice: "Regular Ice" };
    }
    if (product.id === "french-butter-croissant") return { size: "Small" };
    if (product.category === "Cake") return { portion: "Single" };
    return {};
  };

  const sameOptions = (left = {}, right = {}) =>
    Object.keys({ ...left, ...right }).every((key) => left[key] === right[key]);

  const addItem = (productId) => {
    const product = window.CafeProducts.getById(productId);
    if (!product) throw new Error("That menu item could not be found.");
    if (product.available === false) throw new Error("That menu item is currently unavailable.");
    const cart = readCart();
    const options = defaultOptions(product);
    const existing = cart.find((item) => item.productId === productId && sameOptions(item.options, options));
    if (existing) existing.quantity += 1;
    else cart.push({ lineId: `${productId}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, productId, quantity: 1, options });
    saveCart(cart);
  };

  const updateQuantity = (lineId, delta) => {
    const cart = readCart();
    const item = cart.find((entry) => entry.lineId === lineId);
    if (!item) return;
    item.quantity = Math.max(1, item.quantity + delta);
    saveCart(cart);
  };

  const removeItem = (lineId) => saveCart(readCart().filter((item) => item.lineId !== lineId));

  const updateOptions = (lineId, patch) => {
    const cart = readCart();
    const item = cart.find((entry) => entry.lineId === lineId);
    if (!item) return;
    item.options = { ...item.options, ...patch };
    saveCart(cart);
  };

  const getItems = () => readCart().map((item) => {
    const product = window.CafeProducts.getById(item.productId);
    if (!product) throw new Error(`The cart contains an unknown product: ${item.productId}`);
    return {
      ...item,
      product,
      unitPrice: window.CafeProducts.getUnitPrice(product, item.options),
      lineTotal: window.CafeProducts.getUnitPrice(product, item.options) * item.quantity
    };
  });

  window.CafeCart = {
    addItem,
    updateQuantity,
    removeItem,
    updateOptions,
    getItems,
    getCount: () => readCart().reduce((total, item) => total + item.quantity, 0),
    getSubtotal: () => getItems().reduce((total, item) => total + item.lineTotal, 0),
    clear: () => saveCart([])
  };
})();
