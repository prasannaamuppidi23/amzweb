// Amazon Clone Application Logic

// --- STATE MANAGEMENT ---
let products = []; // Populated dynamically from API
let cart = [];
let currentCarouselIndex = 0;
let carouselInterval = null;

// Initialize App
document.addEventListener("DOMContentLoaded", () => {
  loadCartFromStorage();
  initRouter();
  initCarousel();
  initSearch();
  initGeneralListeners();
  
  // Initial render
  handleRoute();
});

// Load products from Server API
async function fetchProducts() {
  if (products.length > 0) return products;
  try {
    const res = await fetch('/api/products');
    if (!res.ok) throw new Error("Failed to fetch products");
    products = await res.json();
    return products;
  } catch (e) {
    console.error("Error loading products:", e);
    // Fallback in case server fails
    products = [];
    return [];
  }
}

// Load cart from LocalStorage
function loadCartFromStorage() {
  const savedCart = localStorage.getItem("amazon_clone_cart");
  if (savedCart) {
    try {
      cart = JSON.parse(savedCart);
    } catch (e) {
      cart = [];
    }
  }
  updateCartBadge();
}

// Save cart to LocalStorage
function saveCartToStorage() {
  localStorage.setItem("amazon_clone_cart", JSON.stringify(cart));
  updateCartBadge();
}

// Update Header Cart Badge
function updateCartBadge() {
  const badge = document.getElementById("cart-count");
  if (badge) {
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    badge.textContent = totalItems;
    
    // Add bounce animation
    badge.classList.add("bounce");
    setTimeout(() => {
      badge.classList.remove("bounce");
    }, 200);
  }
}

// --- SPA ROUTER ---
function initRouter() {
  window.addEventListener("hashchange", handleRoute);
}

async function handleRoute() {
  const hash = window.location.hash || "#home";
  
  // Ensure products database is loaded from REST API
  await fetchProducts();

  // Scroll to top on route change
  window.scrollTo({ top: 0, behavior: 'smooth' });

  // Hide all sections
  const sections = document.querySelectorAll(".view-section");
  sections.forEach(sec => sec.classList.remove("active"));

  // Check routes
  if (hash.startsWith("#product")) {
    // Product Details Route
    const params = new URLSearchParams(hash.split("?")[1]);
    const id = parseInt(params.get("id"));
    renderProductDetail(id);
    document.getElementById("product-view").classList.add("active");
  } else if (hash === "#cart") {
    // Cart Route
    renderCart();
    document.getElementById("cart-view").classList.add("active");
  } else if (hash === "#checkout") {
    // Checkout Route
    renderCheckout();
    document.getElementById("checkout-view").classList.add("active");
  } else if (hash.startsWith("#success")) {
    // Success Splash Route
    renderSuccess();
    document.getElementById("success-view").classList.add("active");
  } else if (hash === "#orders") {
    // Placed Orders History Route
    await renderOrdersHistory();
    document.getElementById("orders-view").classList.add("active");
  } else {
    // Default: Home Route (#home)
    const searchVal = document.getElementById("search-input").value;
    const catVal = document.getElementById("search-category-select").value;
    const sortVal = document.getElementById("products-sort").value;
    
    renderHomepage(catVal, searchVal, sortVal);
    document.getElementById("homepage-view").classList.add("active");
  }
}

// --- BANNER CAROUSEL ---
function initCarousel() {
  const prevBtn = document.getElementById("carousel-prev");
  const nextBtn = document.getElementById("carousel-next");
  
  if (prevBtn && nextBtn) {
    prevBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      changeCarouselSlide(-1);
      resetCarouselTimer();
    });
    
    nextBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      changeCarouselSlide(1);
      resetCarouselTimer();
    });
  }

  startCarouselTimer();
}

function startCarouselTimer() {
  carouselInterval = setInterval(() => {
    changeCarouselSlide(1);
  }, 5000); // Change banner every 5 seconds
}

function resetCarouselTimer() {
  if (carouselInterval) {
    clearInterval(carouselInterval);
  }
  startCarouselTimer();
}

function changeCarouselSlide(direction) {
  const slides = document.querySelectorAll(".carousel-slide");
  if (slides.length === 0) return;
  
  slides[currentCarouselIndex].classList.remove("active");
  
  currentCarouselIndex += direction;
  if (currentCarouselIndex >= slides.length) {
    currentCarouselIndex = 0;
  } else if (currentCarouselIndex < 0) {
    currentCarouselIndex = slides.length - 1;
  }
  
  slides[currentCarouselIndex].classList.add("active");
}

// --- SEARCH & FILTER LOGIC ---
function initSearch() {
  const searchInput = document.getElementById("search-input");
  const searchSelect = document.getElementById("search-category-select");
  const searchBtn = document.getElementById("search-btn");
  const sortSelect = document.getElementById("products-sort");

  if (searchInput) {
    // Filter as the user types
    searchInput.addEventListener("input", () => {
      if (window.location.hash !== "#home" && window.location.hash !== "") {
        window.location.hash = "#home";
      } else {
        triggerHomeFiltering();
      }
    });

    searchInput.addEventListener("keyup", (e) => {
      if (e.key === "Enter") {
        window.location.hash = "#home";
        triggerHomeFiltering();
      }
    });
  }

  if (searchSelect) {
    searchSelect.addEventListener("change", () => {
      window.location.hash = "#home";
      triggerHomeFiltering();
    });
  }

  if (searchBtn) {
    searchBtn.addEventListener("click", () => {
      window.location.hash = "#home";
      triggerHomeFiltering();
    });
  }

  if (sortSelect) {
    sortSelect.addEventListener("change", () => {
      triggerHomeFiltering();
    });
  }
}

function triggerHomeFiltering() {
  const searchVal = document.getElementById("search-input").value;
  const catVal = document.getElementById("search-category-select").value;
  const sortVal = document.getElementById("products-sort").value;
  renderHomepage(catVal, searchVal, sortVal);
}

// --- HOMEPAGE RENDER ---
function renderHomepage(category = "all", searchQuery = "", sortBy = "default") {
  const container = document.getElementById("products-container");
  const sectionTitle = document.getElementById("section-title");
  if (!container) return;

  // Filter products
  let filtered = [...products];

  if (category !== "all") {
    filtered = filtered.filter(p => p.category === category);
  }

  if (searchQuery.trim() !== "") {
    const q = searchQuery.toLowerCase().trim();
    filtered = filtered.filter(p => 
      p.title.toLowerCase().includes(q) || 
      p.category.toLowerCase().includes(q) ||
      p.features.some(f => f.toLowerCase().includes(q))
    );
    sectionTitle.textContent = `Search results for "${searchQuery}" (${filtered.length} items)`;
  } else {
    if (category === "all") {
      sectionTitle.textContent = "Trending Products";
    } else {
      const catLabel = document.querySelector(`#search-category-select option[value="${category}"]`).textContent;
      sectionTitle.textContent = `Shop in ${catLabel}`;
    }
  }

  // Sort products
  if (sortBy === "price-low") {
    filtered.sort((a, b) => a.price - b.price);
  } else if (sortBy === "price-high") {
    filtered.sort((a, b) => b.price - a.price);
  } else if (sortBy === "rating") {
    filtered.sort((a, b) => b.rating - a.rating);
  }

  // Empty state
  if (filtered.length === 0) {
    container.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 40px; background-color: var(--bg-white); border-radius: var(--border-radius-md); box-shadow: var(--box-shadow-sm);">
        <h3 style="font-size: 18px; margin-bottom: 10px; color: var(--text-muted);">No products found matching your search.</h3>
        <button id="clear-search-btn" class="add-to-cart-btn" style="width: auto; padding: 8px 24px;">Clear Search</button>
      </div>
    `;
    
    document.getElementById("clear-search-btn").addEventListener("click", () => {
      document.getElementById("search-input").value = "";
      document.getElementById("search-category-select").value = "all";
      triggerHomeFiltering();
    });
    return;
  }

  // Render cards
  container.innerHTML = filtered.map(p => {
    // Generate star ratings html
    const starsHtml = getStarsHtml(p.rating);
    const bestSellerBadge = p.rating >= 4.7 && p.reviewsCount > 1000 ? `<div class="badge-best-seller">Best Seller</div>` : "";
    const primeBadge = p.isPrime ? `<span class="prime-badge">✓ prime</span>` : "";

    return `
      <div class="product-card" data-id="${p.id}">
        ${bestSellerBadge}
        <div class="product-img-wrapper">
          <img src="${p.image}" alt="${p.title}" loading="lazy">
        </div>
        <h3 class="product-title">${p.title}</h3>
        <div class="product-rating">
          <span class="rating-stars">${starsHtml}</span>
          <span class="rating-count">${p.reviewsCount.toLocaleString()}</span>
        </div>
        <div class="product-price-row">
          <span class="product-price">${p.price.toFixed(2)}</span>
        </div>
        <div class="prime-row">
          ${primeBadge}
          <span>Get it as soon as <strong>${p.freeDeliveryDate}</strong></span>
        </div>
        <button class="add-to-cart-btn quick-add-btn" data-id="${p.id}">Add to Cart</button>
      </div>
    `;
  }).join("");

  // Attach event listeners to cards and buttons
  const cards = container.querySelectorAll(".product-card");
  cards.forEach(card => {
    card.addEventListener("click", (e) => {
      // Don't trigger routing if add-to-cart btn is clicked
      if (e.target.classList.contains("quick-add-btn")) {
        e.stopPropagation();
        const id = parseInt(e.target.dataset.id);
        addToCart(id, 1);
        return;
      }
      const id = parseInt(card.dataset.id);
      window.location.hash = `#product?id=${id}`;
    });
  });
}

// Generate stars code utility
function getStarsHtml(rating) {
  const fullStars = Math.floor(rating);
  const halfStar = rating % 1 >= 0.5 ? 1 : 0;
  const emptyStars = 5 - fullStars - halfStar;
  
  let html = "";
  for (let i = 0; i < fullStars; i++) {
    html += "&#9733;"; // Full Star
  }
  if (halfStar) {
    html += "&#9733;"; // Full star character
  }
  for (let i = 0; i < emptyStars; i++) {
    html += "&#9734;"; // Empty Star
  }
  return html;
}

// Add to Cart helper
function addToCart(productId, quantity = 1) {
  const product = products.find(p => p.id === productId);
  if (!product) return;

  const existingItem = cart.find(item => item.product.id === productId);
  if (existingItem) {
    existingItem.quantity += quantity;
  } else {
    cart.push({ product, quantity });
  }

  saveCartToStorage();
  showToast(product);
}

// Show Added to Cart Toast
function showToast(product) {
  const container = document.getElementById("toast-container");
  if (!container) return;

  const toast = document.createElement("div");
  toast.className = "toast";
  toast.innerHTML = `
    <div class="toast-img">
      <img src="${product.image}" alt="${product.title}">
    </div>
    <div class="toast-content">
      <div class="toast-title">Added to Cart</div>
      <div class="toast-message">${product.title}</div>
    </div>
  `;

  container.appendChild(toast);

  // Automatically remove toast after 3 seconds
  setTimeout(() => {
    toast.remove();
  }, 3000);
}

// --- PRODUCT DETAIL RENDER ---
function renderProductDetail(id) {
  const container = document.getElementById("product-detail-container");
  if (!container) return;

  const product = products.find(p => p.id === id);
  if (!product) {
    container.innerHTML = `<h2>Product not found. <a href="#home">Back to homepage</a></h2>`;
    return;
  }

  const starsHtml = getStarsHtml(product.rating);
  const primeBadge = product.isPrime ? `<span class="prime-badge" style="font-size: 15px;">✓ prime</span>` : "";
  const stockText = product.stock > 5 ? `In Stock.` : `Only ${product.stock} left in stock - order soon.`;
  const stockColor = product.stock > 5 ? `#007600` : `#b12704`;

  // Gallery Thumbnails HTML
  const thumbsHtml = product.images.map((img, idx) => `
    <div class="detail-thumb ${idx === 0 ? 'active' : ''}" data-src="${img}">
      <img src="${img}" alt="Thumbnail ${idx + 1}">
    </div>
  `).join("");

  container.innerHTML = `
    <!-- Image Gallery -->
    <div class="detail-gallery">
      <div class="detail-thumbnails">
        ${thumbsHtml}
      </div>
      <div class="detail-main-img-box">
        <img src="${product.image}" id="main-product-img" alt="${product.title}">
      </div>
    </div>

    <!-- Product Info Details -->
    <div class="detail-info">
      <h1>${product.title}</h1>
      <div class="detail-brand">
        Category: <a href="#home" class="dept-link" data-dept="${product.category}">${product.category.toUpperCase()}</a>
      </div>
      <div class="detail-ratings">
        <span class="stars">${starsHtml}</span>
        <span class="count">${product.rating} out of 5 stars | <a href="#product?id=${product.id}">${product.reviewsCount} ratings</a></span>
      </div>
      <div class="detail-price-box">
        <div class="price-label">List Price:</div>
        <div class="price">$${product.price.toFixed(2)}</div>
        <div style="font-size: 13px; margin-top: 4px; display: flex; align-items: center; gap: 8px;">
          ${primeBadge} & FREE Returns
        </div>
      </div>
      <div class="detail-features-box">
        <h3>About this item</h3>
        <ul>
          ${product.features.map(f => `<li>${f}</li>`).join("")}
        </ul>
      </div>
    </div>

    <!-- Buying Panel Box -->
    <div class="detail-buy-box">
      <div class="buy-price">$${product.price.toFixed(2)}</div>
      <div class="buy-delivery-info">
        FREE delivery <strong>${product.freeDeliveryDate}</strong>.
      </div>
      <div class="buy-stock-status" style="color: ${stockColor}">${stockText}</div>
      
      <div class="buy-qty-row">
        <label for="detail-qty-select">Qty:</label>
        <select class="buy-qty-select" id="detail-qty-select">
          ${Array.from({ length: Math.min(product.stock, 10) }, (_, i) => i + 1).map(num => `
            <option value="${num}">${num}</option>
          `).join("")}
        </select>
      </div>

      <button class="buy-btn buy-btn-cart" id="add-to-cart-detail-btn">Add to Cart</button>
      <button class="buy-btn buy-btn-now" id="buy-now-detail-btn">Buy Now</button>

      <div class="buy-secure">
        <svg viewBox="0 0 24 24"><path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/></svg>
        Secure transaction
      </div>
    </div>
  `;

  // Image Switcher Logic
  const thumbs = container.querySelectorAll(".detail-thumb");
  const mainImg = container.querySelector("#main-product-img");
  thumbs.forEach(thumb => {
    thumb.addEventListener("click", () => {
      thumbs.forEach(t => t.classList.remove("active"));
      thumb.classList.add("active");
      mainImg.src = thumb.dataset.src;
    });
  });

  // Category link click inside detail view
  const deptLink = container.querySelector(".dept-link");
  if (deptLink) {
    deptLink.addEventListener("click", (e) => {
      document.getElementById("search-category-select").value = deptLink.dataset.dept;
      document.getElementById("search-input").value = "";
    });
  }

  // Add to cart details page button click
  const addToCartBtn = container.querySelector("#add-to-cart-detail-btn");
  if (addToCartBtn) {
    addToCartBtn.addEventListener("click", () => {
      const qty = parseInt(document.getElementById("detail-qty-select").value);
      addToCart(product.id, qty);
    });
  }

  // Buy now button click
  const buyNowBtn = container.querySelector("#buy-now-detail-btn");
  if (buyNowBtn) {
    buyNowBtn.addEventListener("click", () => {
      const qty = parseInt(document.getElementById("detail-qty-select").value);
      
      // Add or set quantity
      const existing = cart.find(item => item.product.id === product.id);
      if (existing) {
        existing.quantity = qty;
      } else {
        cart.push({ product, quantity: qty });
      }
      
      saveCartToStorage();
      window.location.hash = "#checkout";
    });
  }
}

// --- CART VIEW RENDER ---
function renderCart() {
  const container = document.getElementById("cart-items-container");
  const summaryCount = document.getElementById("cart-summary-count");
  const summarySubtotal = document.getElementById("cart-summary-subtotal");
  const headerCartTitle = document.getElementById("cart-header-title");
  
  if (!container) return;

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotalCost = cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);

  if (summaryCount) summaryCount.textContent = totalItems;
  if (summarySubtotal) summarySubtotal.textContent = `$${subtotalCost.toFixed(2)}`;

  if (cart.length === 0) {
    headerCartTitle.textContent = "Your Amazon Cart is empty.";
    container.innerHTML = `
      <div class="cart-empty-message">
        <h2>Your Cart is empty</h2>
        <p>Shop today's deals or find something you love. Added items will show up here.</p>
        <a href="#home">Shop Products Now</a>
      </div>
    `;
    
    // Disable proceed to checkout btn
    document.getElementById("proceed-to-checkout-btn").style.opacity = "0.5";
    document.getElementById("proceed-to-checkout-btn").style.pointerEvents = "none";
    return;
  }

  headerCartTitle.textContent = "Shopping Cart";
  
  // Enable proceed button
  document.getElementById("proceed-to-checkout-btn").style.opacity = "1";
  document.getElementById("proceed-to-checkout-btn").style.pointerEvents = "auto";

  container.innerHTML = cart.map(item => `
    <div class="cart-item" data-id="${item.product.id}">
      <div class="cart-item-img">
        <img src="${item.product.image}" alt="${item.product.title}">
      </div>
      <div class="cart-item-details">
        <h3><a href="#product?id=${item.product.id}">${item.product.title}</a></h3>
        <div class="stock-tag">In Stock</div>
        <div class="cart-item-controls">
          <div class="cart-qty-label">
            <span>Qty:</span>
            <select class="cart-item-qty" data-id="${item.product.id}">
              ${Array.from({ length: 10 }, (_, i) => i + 1).map(num => `
                <option value="${num}" ${item.quantity === num ? 'selected' : ''}>${num}</option>
              `).join("")}
            </select>
          </div>
          <span class="cart-item-delete" data-id="${item.product.id}">Delete</span>
        </div>
      </div>
      <div class="cart-item-price">
        $${(item.product.price * item.quantity).toFixed(2)}
      </div>
    </div>
  `).join("");

  // Attach quantity change listener
  container.querySelectorAll(".cart-item-qty").forEach(select => {
    select.addEventListener("change", (e) => {
      const id = parseInt(e.target.dataset.id);
      const newQty = parseInt(e.target.value);
      
      const cartItem = cart.find(item => item.product.id === id);
      if (cartItem) {
        cartItem.quantity = newQty;
        saveCartToStorage();
        renderCart();
      }
    });
  });

  // Attach delete item listener
  container.querySelectorAll(".cart-item-delete").forEach(delBtn => {
    delBtn.addEventListener("click", (e) => {
      const id = parseInt(e.target.dataset.id);
      cart = cart.filter(item => item.product.id !== id);
      saveCartToStorage();
      renderCart();
    });
  });
}

// --- CHECKOUT VIEW RENDER ---
function renderCheckout() {
  if (cart.length === 0) {
    window.location.hash = "#home";
    return;
  }

  const itemsCost = cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
  const taxCost = itemsCost * 0.0825; // 8.25% mock tax
  const totalCost = itemsCost + taxCost;

  document.getElementById("checkout-items-cost").textContent = `$${itemsCost.toFixed(2)}`;
  document.getElementById("checkout-tax-cost").textContent = `$${taxCost.toFixed(2)}`;
  document.getElementById("checkout-total-cost").textContent = `$${totalCost.toFixed(2)}`;
}

// --- SUCCESS VIEW RENDER & ANIMATION ---
function renderSuccess() {
  const params = new URLSearchParams(window.location.hash.split("?")[1]);
  const orderId = params.get("orderId") || "AMZ-9837428-2026";
  
  const orderNumText = document.getElementById("order-number-text");
  if (orderNumText) {
    orderNumText.textContent = orderId;
  }
  
  // Confetti celebration
  triggerConfetti();
}

function triggerConfetti() {
  for (let i = 0; i < 60; i++) {
    createConfettiPiece();
  }
}

function createConfettiPiece() {
  const colors = ["#ff9900", "#232f3e", "#00a8e1", "#2e7d32", "#e67a00", "#e3e6e6"];
  const p = document.createElement("div");
  p.className = "confetti";
  
  p.style.left = Math.random() * 100 + "vw";
  p.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
  p.style.animationDelay = Math.random() * 2 + "s";
  p.style.width = Math.random() * 8 + 4 + "px";
  p.style.height = Math.random() * 8 + 4 + "px";
  p.style.borderRadius = Math.random() > 0.5 ? "50%" : "2px";
  
  document.body.appendChild(p);
  
  setTimeout(() => {
    p.remove();
  }, 4000);
}

// --- PLACED ORDERS HISTORY VIEW ---
async function renderOrdersHistory() {
  const container = document.getElementById("orders-history-container");
  if (!container) return;

  container.innerHTML = `<div style="text-align:center; padding:20px; color:var(--text-muted);">Loading order history...</div>`;

  try {
    const res = await fetch('/api/orders');
    if (!res.ok) throw new Error("Failed to load orders");
    const orders = await res.json();

    if (orders.length === 0) {
      container.innerHTML = `
        <div style="text-align: center; padding: 40px 0;">
          <h2>No orders placed yet</h2>
          <p>Go to the homepage and place an order to see it listed here.</p>
          <a href="#home" class="add-to-cart-btn" style="display:inline-block; width:auto; padding:10px 20px; border-radius:20px; margin-top:15px; border:1px solid #a88734;">Go Shopping</a>
        </div>
      `;
      return;
    }

    // Sort orders newest first
    orders.reverse();

    container.innerHTML = orders.map(ord => {
      const orderDate = new Date(ord.timestamp).toLocaleDateString('en-US', {
        year: 'numeric', month: 'long', day: 'numeric',
        hour: '2-digit', minute: '2-digit'
      });

      const itemsHtml = ord.items.map(item => `
        <div class="cart-item" style="border-bottom:none; padding-bottom:10px;">
          <div class="cart-item-img" style="width:70px; height:70px;">
            <img src="${item.image}" alt="${item.title}">
          </div>
          <div class="cart-item-details" style="justify-content:center;">
            <h4 style="font-size:14px; font-weight:500;"><a href="#product?id=${item.id}">${item.title}</a></h4>
            <div style="font-size:12px; color:var(--text-muted); margin-top:4px;">Qty: ${item.quantity} | Price: $${item.price.toFixed(2)}</div>
          </div>
        </div>
      `).join("");

      return `
        <div class="order-box" style="border: 1px solid var(--border-color); border-radius: var(--border-radius-md); overflow:hidden; margin-bottom: 20px;">
          <!-- Order Card Header -->
          <div class="order-header" style="background-color: #f0f2f2; padding: 14px 20px; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 15px; font-size: 12px; color: var(--text-muted); border-bottom: 1px solid var(--border-color);">
            <div>
              <div style="text-transform: uppercase;">Order Placed</div>
              <div style="font-weight: 600; color: var(--text-dark); margin-top: 2px;">${orderDate}</div>
            </div>
            <div>
              <div style="text-transform: uppercase;">Total</div>
              <div style="font-weight: 600; color: var(--text-dark); margin-top: 2px;">$${ord.totals.total.toFixed(2)}</div>
            </div>
            <div>
              <div style="text-transform: uppercase;">Ship To</div>
              <div style="font-weight: 600; color: var(--text-blue); margin-top: 2px; cursor:pointer;" title="${ord.shippingAddress.street}, ${ord.shippingAddress.city}">${ord.shippingAddress.fullName}</div>
            </div>
            <div style="text-align: right; margin-left: auto;">
              <div>ORDER # <span style="color: var(--text-dark); font-weight:600;">${ord.orderId}</span></div>
              <div style="margin-top: 2px;"><a href="#orders">View invoice</a></div>
            </div>
          </div>
          <!-- Order Card Items -->
          <div class="order-body" style="padding: 20px; display:flex; flex-direction:column; gap:15px; background-color: var(--bg-white);">
            ${itemsHtml}
          </div>
        </div>
      `;
    }).join("");

  } catch (err) {
    console.error("Error loading order list:", err);
    container.innerHTML = `<div style="text-align:center; padding:20px; color:#b12704;">Error loading order history. Please try again.</div>`;
  }
}

// --- GENERAL LISTENERS ---
function initGeneralListeners() {
  // Logo redirect
  const logo = document.getElementById("logo-btn");
  if (logo) {
    logo.addEventListener("click", () => {
      document.getElementById("search-input").value = "";
      document.getElementById("search-category-select").value = "all";
      window.location.hash = "#home";
      triggerHomeFiltering();
    });
  }

  // Checkout Proceed Button
  const checkoutBtn = document.getElementById("proceed-to-checkout-btn");
  if (checkoutBtn) {
    checkoutBtn.addEventListener("click", () => {
      window.location.hash = "#checkout";
    });
  }

  // Form Submission (Create Order REST API call)
  const placeOrderBtn = document.getElementById("place-order-btn");
  if (placeOrderBtn) {
    placeOrderBtn.addEventListener("click", async (e) => {
      e.preventDefault();
      
      const form = document.getElementById("checkout-form");
      if (form.checkValidity()) {
        
        // Prepare order payload
        const subtotal = cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
        const tax = subtotal * 0.0825;
        const total = subtotal + tax;

        const orderPayload = {
          shippingAddress: {
            fullName: document.getElementById("fullname").value,
            street: document.getElementById("street").value,
            city: document.getElementById("city").value,
            state: document.getElementById("state").value,
            zipCode: document.getElementById("zipcode").value,
            phone: document.getElementById("phone").value
          },
          payment: {
            cardName: document.getElementById("cardname").value,
            cardNumber: document.getElementById("cardnumber").value
          },
          items: cart.map(item => ({
            id: item.product.id,
            title: item.product.title,
            price: item.product.price,
            quantity: item.quantity,
            image: item.product.image
          })),
          totals: {
            items: subtotal,
            tax: tax,
            total: total
          }
        };

        placeOrderBtn.disabled = true;
        placeOrderBtn.textContent = "Processing order...";

        try {
          const res = await fetch('/api/orders', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(orderPayload)
          });
          
          if (!res.ok) throw new Error("Order request failed");
          const result = await res.json();
          
          if (result.success) {
            // Clear checkout form
            form.reset();
            // Clear cart
            cart = [];
            saveCartToStorage();
            
            // Redirect to success view with order ID
            window.location.hash = `#success?orderId=${result.orderId}`;
          } else {
            throw new Error(result.error || "Order failed");
          }
        } catch (err) {
          console.error("Error submitting order:", err);
          alert("Failed to submit order. Please check your connection and try again.");
        } finally {
          placeOrderBtn.disabled = false;
          placeOrderBtn.textContent = "Place your order";
        }

      } else {
        form.reportValidity();
      }
    });
  }

  // Back to Top button
  const backToTop = document.getElementById("back-to-top-btn");
  if (backToTop) {
    backToTop.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // Category Card Clicks on Home page
  const categoryItems = document.querySelectorAll(".category-item[data-category]");
  categoryItems.forEach(item => {
    item.addEventListener("click", () => {
      const cat = item.dataset.category;
      document.getElementById("search-category-select").value = cat;
      document.getElementById("search-input").value = "";
      window.location.hash = "#home";
      triggerHomeFiltering();
      
      // Scroll smoothly to products header
      const productsHeader = document.querySelector(".products-filter-header");
      if (productsHeader) {
        productsHeader.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });

  // Subnav Department Links
  const subnavLinks = document.querySelectorAll(".nav-sub-links a[data-dept]");
  subnavLinks.forEach(link => {
    link.addEventListener("click", () => {
      const dept = link.dataset.dept;
      document.getElementById("search-category-select").value = dept;
      document.getElementById("search-input").value = "";
      window.location.hash = "#home";
      triggerHomeFiltering();
    });
  });

  // Success view button navigations
  const successHome = document.getElementById("success-home-btn");
  const successOrders = document.getElementById("success-orders-btn");

  if (successHome) {
    successHome.addEventListener("click", (e) => {
      e.preventDefault();
      window.location.hash = "#home";
      document.getElementById("search-input").value = "";
      document.getElementById("search-category-select").value = "all";
      triggerHomeFiltering();
    });
  }

  if (successOrders) {
    successOrders.addEventListener("click", (e) => {
      e.preventDefault();
      window.location.hash = "#orders";
    });
  }
}
