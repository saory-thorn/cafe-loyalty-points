(() => {
  const KEYS = {
    products: "cafeLoyaltyDashboardProducts",
    orders: "cafeLoyaltyOrders",
    customers: "cafeLoyaltyCustomers",
    rewards: "cafeLoyaltyDashboardRewards",
    staff: "cafeLoyaltyDemoStaff",
    rules: "cafeLoyaltyDashboardRules"
  };
  const role = document.body.dataset.dashboardRole;
  const views = {
    management: [
      ["overview", "Overview", "⌂"], ["products", "Products", "▦"], ["orders", "Orders", "▤"],
      ["customers", "Customers", "♙"], ["loyalty", "Loyalty program", "✦"], ["staff", "Staff management", "♧"],
      ["reports", "Reports", "▥"], ["settings", "Settings", "⚙"]
    ],
    staff: [
      ["overview", "Overview", "⌂"], ["orders", "Orders", "▤"], ["customers", "Customers", "♙"],
      ["points", "Add points", "＋"], ["redeem", "Redeem rewards", "♡"], ["history", "Order history", "▤"]
    ],
    customer: [
      ["overview", "My overview", "⌂"], ["orders", "My orders", "▤"], ["points", "My points", "✦"],
      ["rewards", "Rewards", "♡"], ["profile", "My profile", "♙"]
    ]
  };
  const roleViews = views[role] || [];
  const headings = Object.fromEntries(roleViews.map(([key, label]) => [key, label]));
  const view = new URLSearchParams(location.search).get("view") || "overview";
  const session = window.ProtectedRoute();
  if (!session) return;
  if (session.role === "customer") {
    window.location.replace(window.CafeAuth.homeUrl());
    return;
  }
  if (!window.RoleGuard(role, view, roleViews.map(([key]) => key))) return;
  const content = document.getElementById("dashboard-content");
  let editingProductId = "";
  let editingStaffId = "";
  let editingRewardId = "";
  let toastTimer;

  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
  const money = (value) => `$${Number(value || 0).toFixed(2)}`;
  const dateLabel = (value) => new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(value));
  const get = (key, fallback) => {
    const saved = localStorage.getItem(key);
    if (saved === null) return fallback;
    try {
      return JSON.parse(saved);
    } catch (error) {
      console.error(`Could not read saved CaféLoyalty data (${key}).`, error);
      throw new Error("Saved dashboard data is invalid. Clear this site's demo data and try again.");
    }
  };
  const set = (key, value) => localStorage.setItem(key, JSON.stringify(value));
  const notify = (message, kind = "success") => {
    const toast = document.getElementById("dashboard-toast");
    toast.textContent = message;
    toast.dataset.kind = kind;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2800);
  };
  const slug = (value) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const phoneKey = (phone) => String(phone || "").replace(/\D/g, "");
  const currentCustomer = () => {
    const customers = get(KEYS.customers, {});
    return customers[phoneKey(session.phone)] || {
      name: session.name, phone: session.phone, points: 0, totalPointsEarned: 0,
      totalCupsPurchased: 0, transactions: []
    };
  };
  const customers = () => {
    if (window.CafeLoyalty) {
      window.CafeLoyalty.getCustomer("5035550148");
      window.CafeLoyalty.getCustomer("5035550182");
    }
    return Object.values(get(KEYS.customers, {}));
  };
  const products = () => get(KEYS.products, window.CafeProducts.products.map((item) => ({ ...item, available: true })));
  const rules = () => get(KEYS.rules, { coffeePoints: 10, teaPoints: 10, bakeryPoints: 5, cakePoints: 10 });
  const rewards = () => get(KEYS.rewards, [
    { id: "free-bakery", name: "1 Free Bakery", points: 100, description: "Redeem for any French Butter Croissant, Cinnamon Brioche Roll, or Toasted Almond Danish.", image: "image_2.png", category: "Free Item Rewards" },
    { id: "free-coffee", name: "1 Free Coffee", points: 200, description: "Any handcrafted hot or iced coffee—Americano, Caramel Oat Latte, Cold Brew, or Macchiato.", image: "image_3.png", category: "Free Item Rewards" },
    { id: "free-cake", name: "1 Free Cake", points: 250, description: "Enjoy a slice of Burnt Basque Cheesecake, Dark Chocolate Truffle Cake, or Matcha Tiramisu.", image: "image_4.png", category: "Free Item Rewards" },
    { id: "size-upgrade", name: "Free Size Upgrade", points: 40, description: "Upgrade any Small or Medium coffee to Large, or add oat milk free.", image: "", category: "Quick Perks & Discounts" },
    { id: "one-dollar-off", name: "$1.00 Off Any Order", points: 80, description: "Apply an instant $1.00 discount to any coffee, cake, or bakery order at checkout.", image: "", category: "Quick Perks & Discounts" },
    { id: "bean-bag-discount", name: "25% Off Whole Bean Bag", points: 300, description: "Take home our house-roasted single-origin beans for 25% off.", image: "", category: "Quick Perks & Discounts" }
  ]);
  const seedOrders = () => {
    const members = customers();
    const productList = products();
    const picks = [
      { customer: members[0], product: productList[0], quantity: 2, status: "Completed", hours: 2 },
      { customer: members[1], product: productList[5], quantity: 1, status: "Preparing", hours: 1 },
      { customer: members[0], product: productList[13], quantity: 2, status: "Pending", hours: 0.5 },
      { customer: members[1], product: productList[7], quantity: 1, status: "Ready", hours: 4 },
      { customer: members[0], product: productList[2], quantity: 1, status: "Completed", hours: 22 },
      { customer: members[1], product: productList[14], quantity: 2, status: "Completed", hours: 28 }
    ];
    return picks.map((item, index) => {
      const subtotal = item.product.price * item.quantity;
      return {
        id: `CL-DEMO-${String(1001 + index)}`,
        customer: { name: item.customer.name, phone: item.customer.phone, email: "" },
        items: [{ productId: item.product.id, name: item.product.name, quantity: item.quantity, unitPrice: item.product.price }],
        subtotal, tax: Math.round(subtotal * 8) / 100, total: Math.round(subtotal * 1.08 * 100) / 100,
        status: item.status,
        createdAt: new Date(Date.now() - item.hours * 3600000).toISOString()
      };
    });
  };
  const orders = () => get(KEYS.orders, seedOrders());
  const staff = () => get(KEYS.staff, [
    { id: "staff-jordan", name: "Jordan Lee", email: "staff@cafeloyalty.com", phone: "(503) 555-0110", role: "Admin Staff", active: true },
    { id: "staff-riley", name: "Riley Chen", email: "riley@cafeloyalty.com", phone: "(503) 555-0111", role: "Admin Staff", active: true }
  ]);
  const orderStatus = (status) => `<span class="status-pill status-${slug(status)}">${escapeHtml(status)}</span>`;
  const stats = (items) => `<section class="stats-grid">${items.map(([label, value, note, icon]) => `
    <article class="stat-card"><span class="stat-label">${escapeHtml(label)}</span><strong class="stat-value">${escapeHtml(value)}</strong>
    <small class="stat-note">${escapeHtml(note)}</small><span class="stat-icon" aria-hidden="true">${icon}</span></article>`).join("")}</section>`;
  const toolbar = (title, description, controls = "") => `<div class="dashboard-toolbar"><div><h2>${title}</h2><p>${description}</p></div><div class="toolbar-controls">${controls}</div></div>`;
  const table = (headers, rows, empty = "Nothing to show yet.") => `<div class="dash-card table-wrap"><table class="dash-table"><thead><tr>${headers.map((header) => `<th>${header}</th>`).join("")}</tr></thead><tbody>${rows || `<tr><td class="empty-table" colspan="${headers.length}">${empty}</td></tr>`}</tbody></table></div>`;
  const customerByPhone = (phone) => customers().find((customer) => phoneKey(customer.phone) === phoneKey(phone));
  const orderRows = (list, actions = false) => list.map((order) => `<tr>
    <td><strong>${escapeHtml(order.id)}</strong><small>${dateLabel(order.createdAt)}</small></td>
    <td><strong>${escapeHtml(order.customer.name)}</strong><small>${escapeHtml(order.customer.phone)}</small></td>
    <td>${escapeHtml(order.items.map((item) => `${item.name} × ${item.quantity}`).join(", "))}</td>
    <td>${money(order.total)}</td><td>${orderStatus(order.status || "Pending")}</td>
    <td><div class="row-actions"><button class="table-action" type="button" data-order-details="${escapeHtml(order.id)}">Details</button>${actions && ["Pending", "Preparing", "Ready"].includes(order.status) ? `<button class="table-action" type="button" data-order-next="${escapeHtml(order.id)}">${order.status === "Pending" ? "Prepare" : order.status === "Preparing" ? "Mark ready" : "Complete"}</button>` : ""}</div></td>
    </tr>`).join("");
  const memberRows = (list) => list.map((member) => `<tr>
    <td><strong>${escapeHtml(member.name)}</strong></td><td>${escapeHtml(member.phone)}</td>
    <td><strong>${Number(member.points || 0)} pts</strong></td><td>${Number(member.totalCupsPurchased || 0)}</td>
    <td>${dateLabel(member.transactions?.[0]?.date || Date.now())}</td>
    <td><button class="table-action" type="button" data-customer-history="${escapeHtml(phoneKey(member.phone))}">History</button></td>
    </tr>`).join("");
  const transactions = (list) => list.flatMap((member) => (member.transactions || []).map((transaction) => ({ ...transaction, name: member.name, phone: member.phone })))
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const transactionRows = (list) => list.map((item) => `<tr><td>${dateLabel(item.date)}</td><td><strong>${escapeHtml(item.name)}</strong><small>${escapeHtml(item.phone)}</small></td><td>${escapeHtml(item.description)}</td><td>${item.type === "redemption" ? "Redeemed" : "Earned"}</td><td>${item.points > 0 ? "+" : ""}${item.points} pts</td></tr>`).join("");
  const rangeTotal = (list, days) => list.filter((order) => Date.now() - new Date(order.createdAt).getTime() <= days * 86400000).reduce((sum, order) => sum + Number(order.total || 0), 0);

  const renderWelcome = (title, subtitle, actions = "") => `<div class="dashboard-welcome"><div><span class="dashboard-eyebrow">CaféLoyalty · ${escapeHtml(role)}</span><h2>${title}</h2><p>${subtitle}</p></div>${actions ? `<div class="dashboard-actions">${actions}</div>` : ""}</div>`;
  const managementOverview = () => {
    const allOrders = orders();
    const members = customers();
    const allProducts = products();
    const allTransactions = transactions(members);
    const revenue = allOrders.reduce((sum, order) => sum + Number(order.total || 0), 0);
    const issued = allTransactions.filter((tx) => tx.points > 0).reduce((sum, tx) => sum + tx.points, 0);
    const redeemed = allTransactions.filter((tx) => tx.type === "redemption").length;
    const sold = new Map();
    allOrders.forEach((order) => order.items.forEach((item) => sold.set(item.name, (sold.get(item.name) || 0) + item.quantity)));
    const bestsellers = [...sold.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
    const loyal = [...members].sort((a, b) => b.totalPointsEarned - a.totalPointsEarned).slice(0, 5);
    const sales = Array.from({ length: 7 }, (_, index) => {
      const day = new Date();
      day.setDate(day.getDate() - (6 - index));
      const total = allOrders.filter((order) => new Date(order.createdAt).toDateString() === day.toDateString()).reduce((sum, order) => sum + order.total, 0);
      return { label: day.toLocaleDateString("en", { weekday: "short" }), total };
    });
    const max = Math.max(...sales.map((item) => item.total), 1);
    return `${renderWelcome("Good day, " + escapeHtml(session.name), "A quick look at how your café is doing today.",
      '<a class="button button-primary" href="?view=products">＋ Add a product</a><a class="button button-outline" href="?view=reports">View reports</a>')}
      ${stats([["Total revenue", money(revenue), "Across recorded orders", "$"], ["Total orders", allOrders.length, "All order statuses", "▤"],
        ["Customers", members.length, "Loyalty members", "♙"], ["Products", allProducts.length, "Menu items", "▦"],
        ["Points issued", `${issued} pts`, "Lifetime earned", "✦"], ["Rewards redeemed", redeemed, "Lifetime redemptions", "♡"]])}
      <div class="dashboard-grid"><section class="dash-card"><div class="dash-card-heading"><div><h2>Sales analytics</h2><p>Revenue for the last seven days</p></div><span class="dashboard-eyebrow">USD</span></div>
      <div class="chart-bars" role="img" aria-label="Seven day sales bar chart">${sales.map((item) => `<div class="chart-column" title="${item.label}: ${money(item.total)}"><div class="chart-bar" style="height:${Math.max(4, item.total / max * 100)}%"></div><span>${money(item.total)}</span></div>`).join("")}</div><div class="chart-axis">${sales.map((item) => `<span>${item.label}</span>`).join("")}</div></section>
      <section class="dash-card"><div class="dash-card-heading"><div><h2>Best-selling products</h2><p>Units sold across demo orders</p></div></div><ol class="rank-list">${bestsellers.map(([name, count], index) => `<li><span class="rank-number">${index + 1}</span><span><strong>${escapeHtml(name)}</strong><small>Product</small></span><b>${count} sold</b></li>`).join("") || "<li>No orders yet</li>"}</ol></section></div>
      <div class="dashboard-grid"><section class="dash-card"><div class="dash-card-heading"><div><h2>Recent orders</h2><p>Latest activity from your store</p></div><a class="text-link" href="?view=orders">All orders →</a></div>
      <div class="table-wrap"><table class="dash-table"><thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th></tr></thead><tbody>${[...allOrders].sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt)).slice(0,5).map((order) => `<tr><td><strong>${escapeHtml(order.id)}</strong><small>${dateLabel(order.createdAt)}</small></td><td>${escapeHtml(order.customer.name)}</td><td>${money(order.total)}</td><td>${orderStatus(order.status || "Pending")}</td></tr>`).join("")}</tbody></table></div></section>
      <section class="dash-card"><div class="dash-card-heading"><div><h2>Most loyal customers</h2><p>By points earned to date</p></div><a class="text-link" href="?view=customers">View all →</a></div><ol class="rank-list">${loyal.map((member,index) => `<li><span class="rank-number">${index+1}</span><span><strong>${escapeHtml(member.name)}</strong><small>${escapeHtml(member.phone)}</small></span><b>${member.totalPointsEarned} pts</b></li>`).join("")}</ol></section></div>`;
  };
  const productPage = () => {
    const allProducts = products();
    const editing = allProducts.find((item) => item.id === editingProductId);
    const editor = `<section class="dash-card dash-form-card"><div class="dash-card-heading"><div><h2>${editing ? "Edit product" : "Add a product"}</h2><p>Update your café menu and item availability.</p></div></div>
      <form class="dash-form" data-form="product">
      <label class="dash-field">Product name<input name="name" required minlength="2" value="${escapeHtml(editing?.name || "")}"></label>
      <label class="dash-field">Category<select name="category" required>${["Coffee","Tea","Other Drinks","Cake","Bakery"].map((item) => `<option ${editing?.category === item ? "selected" : ""}>${item}</option>`).join("")}</select></label>
      <label class="dash-field">Price (USD)<input name="price" type="number" min="0.01" step="0.01" required value="${editing ? editing.price : ""}"></label>
      <label class="dash-field">Points per item<input name="points" type="number" min="0" step="1" required value="${editing ? editing.points : 10}"></label>
      <label class="dash-field">Description<input name="description" value="${escapeHtml(editing?.description || "")}" required></label>
      <label class="dash-field">Menu image filename<input name="image" value="${escapeHtml(editing?.image || "image_1.png")}" required></label>
      <label class="dash-field">Availability<select name="available"><option value="true" ${editing?.available !== false ? "selected" : ""}>Available</option><option value="false" ${editing?.available === false ? "selected" : ""}>Unavailable</option></select></label>
      <div class="form-actions"><button class="button button-primary" type="submit">${editing ? "Save changes" : "Add product"}</button>${editing ? '<button class="button button-outline" type="button" data-product-cancel>Cancel</button>' : ""}</div>
      </form></section>`;
    const rows = allProducts.map((item) => `<tr><td><strong>${escapeHtml(item.name)}</strong><small>${escapeHtml(item.id)}</small></td><td>${escapeHtml(item.category)}</td><td>${money(item.price)}</td><td>${item.points} pts</td><td>${item.available === false ? '<span class="status-pill status-cancelled">Unavailable</span>' : '<span class="status-pill status-completed">Available</span>'}</td><td><div class="row-actions"><button type="button" class="table-action" data-product-edit="${escapeHtml(item.id)}">Edit</button><button type="button" class="table-action danger" data-product-delete="${escapeHtml(item.id)}">Delete</button></div></td></tr>`).join("");
    return `${renderWelcome("Products", "Manage drinks, coffee, tea, cakes, and bakery items.")}${editor}${toolbar("Menu catalog", `${allProducts.length} products`, '<input class="dash-input" type="search" placeholder="Search products" data-search="products" aria-label="Search products">')}${table(["Product","Category","Price","Points","Availability","Actions"], rows, "No products match your search.")}`;
  };
  const managementOrders = () => {
    const list = [...orders()].sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
    const status = new URLSearchParams(location.search).get("status") || "All";
    const filtered = list.filter((order) => status === "All" || order.status === status);
    return `${renderWelcome("Orders", "Review customer orders and follow their progress.")}${toolbar("All orders", `${filtered.length} of ${list.length} orders`,
      `<input class="dash-input" type="search" placeholder="Search ID, name, or phone" data-search="orders" aria-label="Search orders"><select class="dash-select" data-filter="order-status" aria-label="Filter by status">${["All","Pending","Preparing","Ready","Completed","Cancelled"].map((item) => `<option ${status === item ? "selected" : ""}>${item}</option>`).join("")}</select>`)}
      <div data-order-table>${table(["Order","Customer","Items","Total","Status","Details"], orderRows(filtered), "No orders match your filters.")}</div>`;
  };
  const customerPage = (staffMode = false) => `${renderWelcome("Customers", staffMode ? "Find a member by phone and review their current points." : "Member profiles, loyalty balances, and purchase activity.")}${toolbar("Loyalty members", `${customers().length} members`,
    '<input class="dash-input" type="search" placeholder="Search name or phone" data-search="customers" aria-label="Search customers">')}${table(["Customer","Phone","Balance","Coffee orders","Last activity",""], memberRows(customers()), "No customers found.")}`;
  const loyaltyPage = (staffMode = false) => {
    const allCustomers = customers();
    const allRewards = rewards();
    const history = transactions(allCustomers);
    if (staffMode) return `${renderWelcome("Loyalty points", "Look up a member, add purchase points, or redeem a reward.")}<div class="dashboard-grid">
      <section class="dash-card"><div class="dash-card-heading"><div><h2>Member lookup</h2><p>Search with a phone number</p></div></div>
      <form class="dash-form" data-form="member-lookup"><label class="dash-field">Phone number<input name="phone" type="tel" required placeholder="(503) 555-0148"></label><button class="button button-primary" type="submit">Find member</button></form><div id="member-lookup-result"></div></section>
      <section class="dash-card"><div class="dash-card-heading"><div><h2>Quick reminder</h2><p>Points are stored only in this browser demo.</p></div></div><div class="dashboard-note">Check the member's phone number before adding or redeeming points. Every transaction is recorded in their history.</div></section></div>
      <div class="dashboard-grid"><section class="dash-card"><div class="dash-card-heading"><div><h2>Add purchase points</h2><p>Record a completed counter purchase.</p></div></div><form class="dash-form" data-form="points-add"><label class="dash-field">Phone<input name="phone" type="tel" required placeholder="Member phone"></label><label class="dash-field">Points<input name="points" type="number" min="1" required></label><label class="dash-field">Description<input name="description" required placeholder="Counter purchase"></label><button class="button button-primary" type="submit">Add points</button></form></section>
      <section class="dash-card"><div class="dash-card-heading"><div><h2>Redeem a reward</h2><p>Points must cover the selected reward.</p></div></div><form class="dash-form" data-form="reward-redeem"><label class="dash-field">Phone<input name="phone" type="tel" required placeholder="Member phone"></label><label class="dash-field">Reward<select name="reward">${allRewards.map((item) => `<option value="${escapeHtml(item.id)}">${escapeHtml(item.name)} · ${item.points} pts</option>`).join("")}</select></label><button class="button button-primary" type="submit">Redeem reward</button></form></section></div>
      ${toolbar("Recent point transactions", "Latest earned and redeemed points")}${table(["Date","Member","Activity","Type","Points"], transactionRows(history.slice(0,15)), "No loyalty activity yet.")}`;
    const rule = rules();
    const ruleEditor = `<section class="dash-card dash-form-card"><div class="dash-card-heading"><div><h2>Points configuration</h2><p>Choose points earned per eligible item.</p></div></div>
      <form class="dash-form" data-form="rules">${[["coffeePoints","Coffee"],["teaPoints","Tea & drinks"],["cakePoints","Cake"],["bakeryPoints","Bakery"]].map(([key,label]) => `<label class="dash-field">${label} points<input name="${key}" type="number" min="0" required value="${rule[key]}"></label>`).join("")}<button class="button button-primary" type="submit">Save points rules</button></form></section>`;
    const editingReward = allRewards.find((item)=>item.id===editingRewardId);
    const rewardForm = `<section class="dash-card dash-form-card"><div class="dash-card-heading"><div><h2>${editingReward?"Edit reward":"Reward items"}</h2><p>Add, update, and remove redemption choices.</p></div></div>
      <form class="dash-form" data-form="reward"><label class="dash-field">Reward name<input name="name" required minlength="2" value="${escapeHtml(editingReward?.name||"")}"></label><label class="dash-field">Points required<input name="points" type="number" min="1" required value="${editingReward?.points||""}"></label><label class="dash-field">Description<input name="description" required value="${escapeHtml(editingReward?.description||"")}"></label><div class="form-actions"><button class="button button-primary" type="submit">${editingReward?"Save reward":"Add reward"}</button>${editingReward?'<button class="button button-outline" type="button" data-reward-cancel>Cancel</button>':""}</div></form></section>`;
    const rewardRows = allRewards.map((item) => `<tr><td><strong>${escapeHtml(item.name)}</strong></td><td>${item.points} pts</td><td>${escapeHtml(item.description)}</td><td><div class="row-actions"><button class="table-action" type="button" data-reward-edit="${escapeHtml(item.id)}">Edit</button><button class="table-action danger" type="button" data-reward-delete="${escapeHtml(item.id)}">Remove</button></div></td></tr>`).join("");
    return `${renderWelcome("Loyalty program", "Tune earning rules, reward thresholds, and review member activity.")}${ruleEditor}${rewardForm}${table(["Reward","Points required","Details",""],rewardRows)}${toolbar("Loyalty transactions", `${history.length} recorded activities`)}${table(["Date","Member","Activity","Type","Points"],transactionRows(history),"No transactions recorded.")}`;
  };
  const staffPointsPage = () => {
    const history = transactions(customers());
    return `${renderWelcome("Add Points", "Find a customer and record points for a counter purchase.")}<div class="dashboard-grid">
      <section class="dash-card"><div class="dash-card-heading"><div><h2>Member lookup</h2><p>Search with a phone number</p></div></div>
      <form class="dash-form" data-form="member-lookup"><label class="dash-field">Phone number<input name="phone" type="tel" required placeholder="(503) 555-0148"></label><button class="button button-primary" type="submit">Find member</button></form><div id="member-lookup-result"></div></section>
      <section class="dash-card"><div class="dash-card-heading"><div><h2>Add purchase points</h2><p>Record a completed counter purchase.</p></div></div>
      <form class="dash-form" data-form="points-add"><label class="dash-field">Phone<input name="phone" type="tel" required placeholder="Member phone"></label><label class="dash-field">Points<input name="points" type="number" min="1" required></label><label class="dash-field">Description<input name="description" required placeholder="Counter purchase"></label><button class="button button-primary" type="submit">Add points</button></form></section></div>
      ${table(["Date","Member","Activity","Type","Points"], transactionRows(history.slice(0,15)), "No loyalty activity yet.")}`;
  };
  const staffRedeemPage = () => `${renderWelcome("Redeem Rewards", "Redeem a customer's reward against their available points.")}<section class="dash-card dash-form-card">
    <div class="dash-card-heading"><div><h2>Redeem a reward</h2><p>Points must cover the selected reward.</p></div></div>
    <form class="dash-form" data-form="reward-redeem"><label class="dash-field">Phone<input name="phone" type="tel" required placeholder="Member phone"></label><label class="dash-field">Reward<select name="reward">${rewards().map((item) => `<option value="${escapeHtml(item.id)}">${escapeHtml(item.name)} · ${item.points} pts</option>`).join("")}</select></label><button class="button button-primary" type="submit">Redeem reward</button></form></section>`;
  const staffOrderHistory = () => `${renderWelcome("Order History", "Review recent customer orders.")}${toolbar("All orders", `${orders().length} orders`, '<input class="dash-input" type="search" placeholder="Search orders" data-search="orders" aria-label="Search orders">')}${table(["Order","Customer","Items","Total","Status","Actions"],orderRows([...orders()].sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt)),true))}`;
  const managementSettings = () => `${renderWelcome("Settings", "Review demo account and application settings.")}<section class="dash-card">
    <div class="dash-card-heading"><div><h2>Demo environment</h2><p>These controls are local to this browser.</p></div></div>
    <div class="dashboard-note">Management access is assigned from the signed-in demo account. Authentication and role checks in this front-end prototype are not production security.</div>
    <p><strong>Signed in as:</strong> ${escapeHtml(session.name)} (${escapeHtml(session.email)})</p>
    <p><strong>Role:</strong> Admin</p>
    </section>`;
  const staffPage = () => {
    const allStaff = staff();
    const editing = allStaff.find((item) => item.id === editingStaffId);
    const editor = `<section class="dash-card dash-form-card"><div class="dash-card-heading"><div><h2>${editing ? "Edit staff member" : "Add staff member"}</h2><p>Assign a role for this front-end demo.</p></div></div>
      <form class="dash-form" data-form="staff"><label class="dash-field">Full name<input name="name" required minlength="2" value="${escapeHtml(editing?.name || "")}"></label><label class="dash-field">Email<input name="email" type="email" required value="${escapeHtml(editing?.email || "")}"></label><label class="dash-field">Phone<input name="phone" type="tel" required value="${escapeHtml(editing?.phone || "")}"></label><label class="dash-field">Role<select name="role"><option value="staff" ${editing?.role !== "Management" ? "selected" : ""}>Staff</option><option value="management" ${editing?.role === "Management" ? "selected" : ""}>Admin</option></select></label><label class="dash-field">Temporary password<input name="password" type="password" minlength="8" ${editing ? "" : "required"} autocomplete="new-password" placeholder="${editing ? "Leave blank to keep current" : "At least 8 characters"}"></label><div class="form-actions"><button class="button button-primary" type="submit">${editing ? "Save profile" : "Create account"}</button>${editing ? '<button class="button button-outline" type="button" data-staff-cancel>Cancel</button>' : ""}</div></form></section>`;
    const rows = allStaff.map((item) => `<tr><td><strong>${escapeHtml(item.name)}</strong></td><td>${escapeHtml(item.email)}</td><td>${escapeHtml(item.phone)}</td><td>${escapeHtml(item.role)}</td><td>${item.active ? '<span class="status-pill status-completed">Active</span>' : '<span class="status-pill status-cancelled">Inactive</span>'}</td><td><div class="row-actions"><button class="table-action" type="button" data-staff-edit="${escapeHtml(item.id)}">Edit</button><button class="table-action danger" type="button" data-staff-delete="${escapeHtml(item.id)}">Remove</button></div></td></tr>`).join("");
    return `${renderWelcome("Staff management", "Maintain team profiles and demo access roles.")}${editor}${table(["Staff member","Email","Phone","Role","Status",""],rows,"No staff profiles yet.")}`;
  };
  const reportsPage = () => {
    const allOrders = orders();
    const period = Number(new URLSearchParams(location.search).get("days") || 30);
    const filtered = allOrders.filter((order) => Date.now() - new Date(order.createdAt).getTime() <= period * 86400000);
    const total = filtered.reduce((sum, order) => sum + order.total, 0);
    const productUnits = new Map();
    filtered.forEach((order) => order.items.forEach((item) => productUnits.set(item.name, (productUnits.get(item.name) || 0) + item.quantity)));
    const topProducts = [...productUnits.entries()].sort((a,b) => b[1]-a[1]);
    const allTx = transactions(customers());
    const earned = allTx.filter((tx) => tx.points > 0).reduce((sum, tx) => sum + tx.points,0);
    const used = Math.abs(allTx.filter((tx) => tx.points < 0).reduce((sum, tx) => sum + tx.points,0));
    return `${renderWelcome("Reports", "Sales, product performance, customer activity, and loyalty in one place.")}${toolbar("Reporting period", "Choose a time window for sales and product reports.",
      `<select class="dash-select" data-filter="report-period" aria-label="Reporting period"><option value="1" ${period===1?"selected":""}>Today</option><option value="7" ${period===7?"selected":""}>Last 7 days</option><option value="30" ${period===30?"selected":""}>Last 30 days</option></select>`)}
      ${stats([["Sales revenue",money(total),`${filtered.length} orders in period`,"$"],["Orders",filtered.length,"Sales activity","▤"],["Customers active",new Set(filtered.map((item)=>phoneKey(item.customer.phone))).size,"Unique purchasers","♙"],["Points earned",`${earned} pts`,"Lifetime point activity","✦"],["Points redeemed",`${used} pts`,"Lifetime point activity","♡"],["Products sold",productUnits.size,"Distinct items","▦"]])}
      <div class="dashboard-grid"><section class="dash-card"><div class="dash-card-heading"><div><h2>Product performance</h2><p>Top products by quantity sold</p></div></div><ol class="rank-list">${topProducts.slice(0,8).map(([name,count],index)=>`<li><span class="rank-number">${index+1}</span><span><strong>${escapeHtml(name)}</strong><small>Quantity sold</small></span><b>${count} units</b></li>`).join("") || "<li>No sales in this period.</li>"}</ol></section>
      <section class="dash-card"><div class="dash-card-heading"><div><h2>Customer activity</h2><p>Recent point transactions</p></div></div><ul class="activity-list">${allTx.slice(0,8).map((tx)=>`<li><span>${escapeHtml(tx.name)}<small>${escapeHtml(tx.description)}</small></span><span class="activity-points">${tx.points > 0?"+":""}${tx.points} pts</span></li>`).join("") || "<li>No customer activity.</li>"}</ul></section></div>
      ${toolbar("Sales in period", `${filtered.length} recorded orders`)}${table(["Order","Date","Customer","Total","Status"],filtered.map((order)=>`<tr><td><strong>${escapeHtml(order.id)}</strong></td><td>${dateLabel(order.createdAt)}</td><td>${escapeHtml(order.customer.name)}</td><td>${money(order.total)}</td><td>${orderStatus(order.status||"Pending")}</td></tr>`).join(""))}`;
  };
  const staffOverview = () => {
    const allOrders = orders();
    const todayOrders = allOrders.filter((order) => new Date(order.createdAt).toDateString() === new Date().toDateString());
    const counts = (status) => todayOrders.filter((order) => order.status === status).length;
    return `${renderWelcome("Good shift, " + escapeHtml(session.name), "Here’s the café floor at a glance.", '<a class="button button-primary" href="?view=orders">View order queue</a>')}
      ${stats([["Today's orders",todayOrders.length,"All orders today","▤"],["Pending",counts("Pending"),"Waiting to start","◷"],["Preparing",counts("Preparing"),"In progress","☕"],["Completed",counts("Completed"),"Ready for pickup","✓"]])}
      ${toolbar("Order queue", "Update each order as it moves through the café.", '<a class="button button-outline" href="?view=customers">Find a customer</a>')}
      ${table(["Order","Customer","Items","Total","Status","Actions"],orderRows([...allOrders].sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt)).filter((item)=>item.status!=="Completed").slice(0,8),true),"The queue is clear.")}`;
  };
  const customerOrders = () => {
    const list = orders().filter((order) => phoneKey(order.customer.phone) === phoneKey(session.phone)).sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt));
    return `${renderWelcome("My orders", "Track recent pickups and revisit your order history.")}${toolbar("Order history", `${list.length} orders`)}${table(["Order","Date","Items","Total","Status","Details"],orderRows(list),"Your orders will appear here after checkout.")}`;
  };
  const customerPoints = () => {
    const member = currentCustomer();
    const history = (member.transactions || []).map((item) => ({...item,name:member.name,phone:member.phone}));
    const earned = history.filter((item)=>item.points>0).reduce((sum,item)=>sum+item.points,0);
    const used = Math.abs(history.filter((item)=>item.points<0).reduce((sum,item)=>sum+item.points,0));
    return `${renderWelcome("My points", "Your loyalty balance and every point movement, all in one place.")}${stats([["Current balance",`${member.points} pts`,"Available to redeem","✦"],["Points earned",`${earned} pts`,"From purchases","＋"],["Points used",`${used} pts`,"Rewards redeemed","♡"],["Orders placed",orders().filter((item)=>phoneKey(item.customer.phone)===phoneKey(session.phone)).length,"Order history","▤"]])}
      ${toolbar("Points activity", `${history.length} transactions`)}${table(["Date","Activity","Type","Points"],history.map((item)=>`<tr><td>${dateLabel(item.date)}</td><td>${escapeHtml(item.description)}</td><td>${item.type==="redemption"?"Reward redeemed":"Points earned"}</td><td>${item.points>0?"+":""}${item.points} pts</td></tr>`).join(""),"No points transactions yet.")}`;
  };
  const customerRewards = () => {
    const member = currentCustomer();
    const currentRewards = rewards();
    const history = (member.transactions||[]).filter((item)=>item.type==="redemption");
    return `${renderWelcome("Rewards", "Choose a treat and redeem it when you have enough points.")}<div class="customer-points-banner"><div><h2>Your rewards balance</h2><p>Every cup gets you a little closer to something lovely.</p></div><strong>${member.points}<small> pts</small></strong></div><div class="dashboard-note">Point redemption is a front-end demonstration. The new balance and transaction are saved in this browser.</div>
      ${toolbar("Available rewards", "Points required are shown on each reward card.")}<div class="reward-cards">${currentRewards.map((reward)=>`<article class="mini-reward"><span class="dashboard-eyebrow">${reward.points} points</span><h3>${escapeHtml(reward.name)}</h3><p>${escapeHtml(reward.description)}</p><button class="button ${member.points>=reward.points?"button-primary":"button-outline"}" type="button" data-customer-redeem="${escapeHtml(reward.id)}" ${member.points<reward.points?"disabled":""}>${member.points>=reward.points?"Redeem reward":`${reward.points-member.points} pts to go`}</button></article>`).join("")}</div>
      ${toolbar("Redeemed rewards", "Your recent reward redemptions")}${table(["Date","Reward","Points used"],history.map((item)=>`<tr><td>${dateLabel(item.date)}</td><td>${escapeHtml(item.description.replace(/^Redeemed:\s*/,""))}</td><td>${Math.abs(item.points)} pts</td></tr>`).join(""),"Rewards you redeem will appear here.")}`;
  };
  const customerOverview = () => {
    const member = currentCustomer();
    const customerOrdersList = orders().filter((item)=>phoneKey(item.customer.phone)===phoneKey(session.phone)).sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt));
    const recent = (member.transactions||[]).slice(0,4);
    const available = rewards().filter((item)=>member.points>=item.points).length;
    return `${renderWelcome(`Welcome back, ${escapeHtml(member.name)}!`, "Your daily coffee ritual comes with a little something extra.", '<a class="button button-primary" href="../pages/menu.html">Order a coffee</a><a class="button button-outline" href="?view=rewards">Browse rewards</a>')}
      <div class="customer-points-banner"><div><h2>Your loyalty balance</h2><p>You have ${available} reward${available===1?"":"s"} ready to enjoy.</p></div><strong>${member.points}<small> pts</small></strong></div>
      ${stats([["Total orders",customerOrdersList.length,"Since you joined","▤"],["Rewards available",available,"Ready to redeem","♡"],["Points earned",member.totalPointsEarned||0,"Lifetime total","✦"]])}
      <div class="dashboard-grid"><section class="dash-card"><div class="dash-card-heading"><div><h2>Recent activity</h2><p>Your latest loyalty transactions</p></div><a class="text-link" href="?view=points">All activity →</a></div><ul class="activity-list">${recent.map((item)=>`<li><span>${escapeHtml(item.description)}<small>${dateLabel(item.date)}</small></span><span class="activity-points">${item.points>0?"+":""}${item.points} pts</span></li>`).join("")||"<li>Your activity will appear here.</li>"}</ul></section>
      <section class="dash-card"><div class="dash-card-heading"><div><h2>Recent orders</h2><p>Follow your latest café visits</p></div><a class="text-link" href="?view=orders">Order history →</a></div><ul class="activity-list">${customerOrdersList.slice(0,4).map((item)=>`<li><span>${escapeHtml(item.id)}<small>${dateLabel(item.createdAt)} · ${item.items.map((line)=>escapeHtml(line.name)).join(", ")}</small></span>${orderStatus(item.status||"Pending")}</li>`).join("")||"<li>Place your first order from the <a href='../pages/menu.html'>menu</a>.</li>"}</ul></section></div>`;
  };
  const customerProfile = () => {
    const member = currentCustomer();
    return `${renderWelcome("My profile", "Keep your details up to date for orders and points.")}<div class="profile-grid"><section class="dash-card profile-summary"><span class="profile-big-avatar">${escapeHtml(member.name.slice(0,1).toUpperCase())}</span><h2>${escapeHtml(member.name)}</h2><p>${escapeHtml(session.email || "CaféLoyalty member")}</p><div class="profile-stats"><span><strong>${member.points}</strong><small>Current points</small></span><span><strong>${orders().filter((item)=>phoneKey(item.customer.phone)===phoneKey(session.phone)).length}</strong><small>Total orders</small></span></div></section>
      <section class="dash-card"><div class="dash-card-heading"><div><h2>Personal information</h2><p>Edit the details linked to your member profile.</p></div></div><form class="dash-form" data-form="profile"><label class="dash-field">Full name<input name="name" required minlength="2" value="${escapeHtml(member.name)}"></label><label class="dash-field">Phone number<input name="phone" type="tel" required pattern="[0-9+() -]{7,20}" value="${escapeHtml(member.phone)}"></label><label class="dash-field">Email address<input name="email" type="email" value="${escapeHtml(session.email||"")}"></label><div class="form-actions"><button class="button button-primary" type="submit">Save profile</button></div><p class="settings-message" id="profile-feedback" aria-live="polite"></p></form></section></div>`;
  };

  const render = () => {
    const pages = {
      management: { overview: managementOverview, products: productPage, orders: managementOrders, customers: () => customerPage(false), loyalty: () => loyaltyPage(false), staff: staffPage, reports: reportsPage, settings: managementSettings },
      staff: { overview: staffOverview, orders: () => `${renderWelcome("Order management", "Keep orders moving from the counter to pickup.")}${toolbar("Order queue", `${orders().length} orders`, '<input class="dash-input" type="search" placeholder="Search orders" data-search="orders" aria-label="Search orders">')}${table(["Order","Customer","Items","Total","Status","Actions"],orderRows([...orders()].sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt)),true))}`, customers: () => customerPage(true), points: staffPointsPage, redeem: staffRedeemPage, history: staffOrderHistory },
      customer: { overview: customerOverview, orders: customerOrders, points: customerPoints, rewards: customerRewards, profile: customerProfile }
    };
    if (!pages[role]?.[view]) {
      location.replace(`${location.pathname}?view=overview`);
      return;
    }
    document.title = `${headings[view]} — CaféLoyalty`;
    document.getElementById("dashboard-heading").textContent = headings[view];
    document.getElementById("dashboard-date").textContent = new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric" }).format(new Date());
    document.getElementById("dashboard-user-name").textContent = session.name;
    document.getElementById("dashboard-avatar").textContent = session.name.slice(0,1).toUpperCase();
    document.getElementById("dashboard-nav").innerHTML = views[role].map(([key,label,icon])=>`<a href="?view=${key}" ${view===key?'aria-current="page"':""}><span class="nav-icon" aria-hidden="true">${icon}</span>${label}</a>`).join("");
    content.innerHTML = pages[role][view]();
  };

  const memberTransaction = (phone, points, description, type = "purchase") => {
    const key = phoneKey(phone);
    if (key.length < 7) throw new Error("Enter a valid phone number.");
    const all = get(KEYS.customers, {});
    const member = all[key] || { name: "CaféLoyalty Member", phone: String(phone).trim(), points: 0, totalPointsEarned: 0, totalCupsPurchased: 0, transactions: [] };
    if (type === "redemption" && member.points < Math.abs(points)) throw new Error("This member does not have enough points for that reward.");
    member.points = Number(member.points || 0) + points;
    if (points > 0) member.totalPointsEarned = Number(member.totalPointsEarned || 0) + points;
    member.transactions = member.transactions || [];
    member.transactions.unshift({ date: new Date().toISOString().slice(0,10), description, quantity: 0, points, type });
    all[key] = member;
    set(KEYS.customers, all);
    return member;
  };
  const setOrderStatus = (id) => {
    const all = orders();
    const order = all.find((item)=>item.id===id);
    if (!order) throw new Error("That order could not be found.");
    const next = { Pending: "Preparing", Preparing: "Ready", Ready: "Completed" }[order.status];
    if (!next) throw new Error("This order cannot move to another status.");
    order.status = next;
    set(KEYS.orders, all);
  };
  const openInline = (button, html) => {
    const old = button.closest("tr").nextElementSibling;
    if (old?.classList.contains("inline-details-row")) { old.remove(); return; }
    document.querySelectorAll(".inline-details-row").forEach((row)=>row.remove());
    button.closest("tr").insertAdjacentHTML("afterend", `<tr class="inline-details-row"><td colspan="20"><div class="inline-panel">${html}</div></td></tr>`);
  };

  const onClick = (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    try {
      if (button.hasAttribute("data-logout")) {
        window.CafeAuth.logout();
        location.href = window.CafeAuth.loginUrl();
      } else if (button.matches("#dashboard-menu-toggle")) {
        const sidebar = document.getElementById("dashboard-sidebar");
        const open = sidebar.classList.toggle("is-open");
        button.setAttribute("aria-expanded", String(open));
        document.getElementById("dashboard-overlay").classList.toggle("is-open", open);
      } else if (button.matches("#dashboard-overlay")) {
        document.getElementById("dashboard-sidebar").classList.remove("is-open");
        document.getElementById("dashboard-menu-toggle").setAttribute("aria-expanded","false");
        button.classList.remove("is-open");
      } else if (button.dataset.orderNext) {
        setOrderStatus(button.dataset.orderNext);
        render();
        notify("Order status updated.");
      } else if (button.dataset.orderDetails) {
        const order = orders().find((item)=>item.id===button.dataset.orderDetails);
        if (!order) throw new Error("That order could not be found.");
        openInline(button, `<h3>Order ${escapeHtml(order.id)}</h3><p>${order.items.map((item)=>`${escapeHtml(item.name)} × ${item.quantity} (${money(item.unitPrice)})`).join("<br>")}</p><p>Subtotal ${money(order.subtotal)} · Tax ${money(order.tax)} · Total ${money(order.total)}</p>`);
      } else if (button.dataset.customerHistory) {
        const member = customerByPhone(button.dataset.customerHistory);
        if (!member) throw new Error("That customer could not be found.");
        openInline(button, `<h3>${escapeHtml(member.name)} · ${member.points} points</h3>${(member.transactions||[]).slice(0,6).map((item)=>`<p>${dateLabel(item.date)} · ${escapeHtml(item.description)} · ${item.points>0?"+":""}${item.points} pts</p>`).join("")||"<p>No purchase history recorded.</p>"}`);
      } else if (button.dataset.productEdit) {
        editingProductId = button.dataset.productEdit;
        render();
        content.querySelector("[data-form=product]")?.scrollIntoView({behavior:"smooth",block:"center"});
      } else if (button.dataset.productCancel) {
        editingProductId = "";
        render();
      } else if (button.dataset.productDelete) {
        const all = products();
        const product = all.find((item)=>item.id===button.dataset.productDelete);
        if (!product) throw new Error("That product could not be found.");
        if (confirm(`Remove ${product.name} from the menu?`)) {
          set(KEYS.products, all.filter((item)=>item.id!==product.id));
          editingProductId = "";
          render();
          notify("Product removed.");
        }
      } else if (button.dataset.staffEdit) {
        editingStaffId = button.dataset.staffEdit;
        render();
      } else if (button.dataset.staffCancel) {
        editingStaffId = "";
        render();
      } else if (button.dataset.staffDelete) {
        const list = staff();
        set(KEYS.staff, list.filter((item)=>item.id!==button.dataset.staffDelete));
        render();
        notify("Staff profile removed.");
      } else if (button.dataset.rewardDelete) {
        set(KEYS.rewards, rewards().filter((item)=>item.id!==button.dataset.rewardDelete));
        render();
        notify("Reward removed.");
      } else if (button.dataset.rewardEdit) {
        editingRewardId = button.dataset.rewardEdit;
        render();
        content.querySelector("[data-form=reward]")?.scrollIntoView({behavior:"smooth",block:"center"});
      } else if (button.matches("[data-reward-cancel]")) {
        editingRewardId = "";
        render();
      } else if (button.dataset.customerRedeem) {
        const reward = rewards().find((item)=>item.id===button.dataset.customerRedeem);
        if (!reward) throw new Error("That reward could not be found.");
        const member = currentCustomer();
        if (member.points < reward.points) throw new Error("You need more points to redeem this reward.");
        memberTransaction(session.phone, -reward.points, `Redeemed: ${reward.name}`, "redemption");
        render();
        notify(`${reward.name} redeemed. Your new balance is ${member.points-reward.points} points.`);
      }
    } catch (error) {
      console.error(error);
      notify(error.message || "That action could not be completed.", "error");
    }
  };

  const onSubmit = async (event) => {
    const form = event.target.closest("form[data-form]");
    if (!form) return;
    event.preventDefault();
    if (!form.reportValidity()) return;
    const data = Object.fromEntries(new FormData(form));
    try {
      if (form.dataset.form === "product") {
        const all = products();
        const wasEditing = Boolean(editingProductId);
        const id = editingProductId || slug(data.name);
        if (all.some((item)=>item.id===id && item.id!==editingProductId)) throw new Error("A product with that name already exists.");
        const category = data.category;
        const product = {
          ...(all.find((item)=>item.id===editingProductId) || {}),
          id, name:data.name.trim(), category, price:Number(data.price), points:Number(data.points),
          description:data.description.trim(), image:data.image.trim(), available:data.available==="true"
        };
        if (!product.image) throw new Error("Add an image filename from the menu images folder.");
        const next = editingProductId ? all.map((item)=>item.id===editingProductId?product:item) : [...all,product];
        set(KEYS.products,next);
        editingProductId="";
        render();
        notify(wasEditing ? "Product updated." : "Product added to the catalog.");
      } else if (form.dataset.form === "rules") {
        const next = Object.fromEntries(Object.entries(data).map(([key,value])=>[key,Number(value)]));
        set(KEYS.rules,next);
        render();
        notify("Points earning rules saved.");
      } else if (form.dataset.form === "reward") {
        const all = rewards();
        const wasEditing = Boolean(editingRewardId);
        const id = editingRewardId || slug(data.name);
        if (all.some((item)=>item.id===slug(data.name) && item.id!==editingRewardId)) throw new Error("A reward with that name already exists.");
        const updatedReward = {
          ...(all.find((item)=>item.id===editingRewardId)||{}),
          id, name:data.name.trim(), points:Number(data.points), description:data.description.trim(),
          image:all.find((item)=>item.id===editingRewardId)?.image||"",
          category:all.find((item)=>item.id===editingRewardId)?.category||"Free Item Rewards"
        };
        set(KEYS.rewards,wasEditing?all.map((item)=>item.id===editingRewardId?updatedReward:item):[...all,updatedReward]);
        editingRewardId="";
        render();
        notify(wasEditing?"Reward updated.":"Reward added.");
      } else if (form.dataset.form === "staff") {
        const all = staff();
        const wasEditing = Boolean(editingStaffId);
        await window.CafeAuth.upsertManagedAccount(data);
        const record = {
          id: editingStaffId || `staff-${slug(data.name)}-${Date.now().toString().slice(-4)}`,
          name: data.name.trim(),
          email: data.email.trim(),
          phone: data.phone.trim(),
          role: data.role === "management" ? "Management" : "Admin Staff",
          active: true
        };
        set(KEYS.staff,editingStaffId?all.map((item)=>item.id===editingStaffId?record:item):[...all,record]);
        editingStaffId="";
        render();
        notify(wasEditing ? "Staff account updated." : "Account assigned successfully.");
      } else if (form.dataset.form === "member-lookup") {
        const member = customerByPhone(data.phone);
        const result = document.getElementById("member-lookup-result");
        result.innerHTML = member
          ? `<div class="inline-panel"><h3>${escapeHtml(member.name)}</h3><p>${escapeHtml(member.phone)} · <strong>${member.points} points</strong></p><p>${member.transactions?.length||0} loyalty transactions</p></div>`
          : `<div class="inline-panel">No member found for ${escapeHtml(data.phone)}. Points can only be recorded to a known member account.</div>`;
      } else if (form.dataset.form === "points-add") {
        if (!customerByPhone(data.phone)) throw new Error("No member account found. Check the phone number first.");
        const member = memberTransaction(data.phone,Number(data.points),data.description.trim(),"purchase");
        render();
        notify(`${Number(data.points)} points added. ${member.name} now has ${member.points} points.`);
      } else if (form.dataset.form === "reward-redeem") {
        const member = customerByPhone(data.phone);
        if (!member) throw new Error("No member account found. Check the phone number first.");
        const reward = rewards().find((item)=>item.id===data.reward);
        if (!reward) throw new Error("That reward is no longer available.");
        const updated=memberTransaction(data.phone,-reward.points,`Redeemed: ${reward.name}`,"redemption");
        render();
        notify(`${reward.name} redeemed. New balance: ${updated.points} points.`);
      } else if (form.dataset.form === "profile") {
        const existing = currentCustomer();
        if (phoneKey(data.phone)!==phoneKey(session.phone) && customerByPhone(data.phone)) throw new Error("That phone number is already linked to another member.");
        const all = get(KEYS.customers,{});
        delete all[phoneKey(session.phone)];
        const updated={...existing,name:data.name.trim(),phone:data.phone.trim()};
        all[phoneKey(updated.phone)]=updated;
        set(KEYS.customers,all);
        set(KEYS.orders,orders().map((order)=>phoneKey(order.customer.phone)===phoneKey(session.phone)
          ? {...order,customer:{...order.customer,name:updated.name,phone:updated.phone,email:data.email.trim()}}
          : order));
        window.CafeLoyalty.setActivePhone(updated.phone);
        window.CafeAuth.updateSession({name:updated.name,phone:updated.phone,email:data.email.trim()});
        location.reload();
      }
    } catch (error) {
      console.error(error);
      notify(error.message || "The form could not be saved.", "error");
    }
  };

  const onInput = (event) => {
    const input=event.target;
    if (!input.matches("[data-search]")) return;
    const query=input.value.trim().toLowerCase();
    if (input.dataset.search==="products") {
      const filtered=products().filter((item)=>`${item.name} ${item.category}`.toLowerCase().includes(query));
      const rows=filtered.map((item)=>`<tr><td><strong>${escapeHtml(item.name)}</strong><small>${escapeHtml(item.id)}</small></td><td>${escapeHtml(item.category)}</td><td>${money(item.price)}</td><td>${item.points} pts</td><td>${item.available===false?'<span class="status-pill status-cancelled">Unavailable</span>':'<span class="status-pill status-completed">Available</span>'}</td><td><div class="row-actions"><button type="button" class="table-action" data-product-edit="${escapeHtml(item.id)}">Edit</button><button type="button" class="table-action danger" data-product-delete="${escapeHtml(item.id)}">Delete</button></div></td></tr>`).join("");
      const tbody=content.querySelector(".dash-table tbody");
      if(tbody) tbody.innerHTML=rows||`<tr><td class="empty-table" colspan="6">No products match your search.</td></tr>`;
    } else if(input.dataset.search==="customers") {
      const filtered=customers().filter((member)=>`${member.name} ${member.phone}`.toLowerCase().includes(query));
      const tbody=content.querySelector(".dash-table tbody");
      if(tbody) tbody.innerHTML=memberRows(filtered)||`<tr><td class="empty-table" colspan="6">No customers match your search.</td></tr>`;
    } else if(input.dataset.search==="orders") {
      const selectedStatus=content.querySelector('[data-filter="order-status"]')?.value||"All";
      const filtered=orders().filter((item)=>(selectedStatus==="All"||item.status===selectedStatus)&&`${item.id} ${item.customer.name} ${item.customer.phone}`.toLowerCase().includes(query));
      const tableNode=content.querySelector("[data-order-table] .dash-table tbody") || content.querySelector(".dash-table tbody");
      if(tableNode) tableNode.innerHTML=orderRows(filtered,role==="staff")||`<tr><td class="empty-table" colspan="6">No orders match your search.</td></tr>`;
    }
  };
  const onChange = (event) => {
    const select=event.target;
    if (select.matches('[data-filter="order-status"]')) {
      const url=new URL(location.href);
      if(select.value==="All") url.searchParams.delete("status"); else url.searchParams.set("status",select.value);
      history.replaceState(null,"",url);
      const matching=orders().filter((item)=>select.value==="All"||item.status===select.value);
      const tbody=content.querySelector("[data-order-table] .dash-table tbody");
      if(tbody) tbody.innerHTML=orderRows(matching)||`<tr><td class="empty-table" colspan="6">No orders match your filters.</td></tr>`;
    } else if (select.matches('[data-filter="report-period"]')) {
      const url=new URL(location.href);url.searchParams.set("days",select.value);location.href=url;
    }
  };

  if (!localStorage.getItem(KEYS.orders)) set(KEYS.orders,seedOrders());
  render();
  document.addEventListener("click",onClick);
  document.addEventListener("submit",onSubmit);
  document.addEventListener("input",onInput);
  document.addEventListener("change",onChange);
})();
