const API_URL = "https://dummyjson.com/products";

const themeBtn = document.querySelector("#themeBtn");
const homeProducts = document.querySelector("#homeProducts");
const productsGrid = document.querySelector("#productsGrid");
const productDetail = document.querySelector("#productDetail");
const favoritesGrid = document.querySelector("#favoritesGrid");
const loadingText = document.querySelector("#loadingText");
const errorText = document.querySelector("#errorText");
const searchInput = document.querySelector("#searchInput");
const sortSelect = document.querySelector("#sortSelect");
const addProductForm = document.querySelector("#addProductForm");
const formMessage = document.querySelector("#formMessage");
const createdProductsGrid = document.querySelector("#createdProductsGrid");

let products = [];

function getFromStorage(key) {
  return JSON.parse(localStorage.getItem(key)) || [];
}

function saveToStorage(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function getFavorites() {
  return getFromStorage("favorites");
}

function saveFavorites(favorites) {
  saveToStorage("favorites", favorites);
}

function applySavedTheme() {
  const savedTheme = localStorage.getItem("theme");

  if (savedTheme === "dark") {
    document.body.classList.add("dark");
  }
}

const toggleTheme = () => {
  document.body.classList.toggle("dark");
  const isDark = document.body.classList.contains("dark");
  localStorage.setItem("theme", isDark ? "dark" : "light");
};

function showLoading() {
  if (loadingText) loadingText.classList.remove("hidden");
  if (errorText) errorText.classList.add("hidden");
}

function hideLoading() {
  if (loadingText) loadingText.classList.add("hidden");
}

function showError() {
  if (errorText) errorText.classList.remove("hidden");
}

function createProductCard(product) {
  const favorites = getFavorites();
  const isFavorite = favorites.some((item) => item.id === product.id);

  return `
    <article class="product-card" data-id="${product.id}">
      <a href="./product.html?id=${product.id}">
        <img class="product-img" src="${product.thumbnail}" alt="${product.title}" />
        <h3>${product.title}</h3>
      </a>

      <p>${product.description.slice(0, 85)}...</p>

      <div class="card-bottom">
        <strong>$${product.price}</strong>
        <button class="small-btn favorite-btn" data-id="${product.id}">
          ${isFavorite ? "Удалить" : "В избранное"}
        </button>
      </div>
    </article>
  `;
}

function renderProducts(list, container) {
  if (!container) return;

  if (list.length === 0) {
    container.innerHTML = `<div class="empty">Товары не найдены.</div>`;
    return;
  }

  container.innerHTML = list.map((product) => createProductCard(product)).join("");
}

async function fetchProducts() {
  try {
    showLoading();

    const response = await fetch(`${API_URL}?limit=30`);

    if (!response.ok) {
      throw new Error("Products loading error");
    }

    const data = await response.json();
    products = data.products;

    renderProducts(products.slice(0, 6), homeProducts);
    renderProducts(products, productsGrid);
  } catch (error) {
    showError();
    console.error(error);
  } finally {
    hideLoading();
  }
}

function filterAndSortProducts() {
  if (!productsGrid) return;

  const searchValue = searchInput.value.toLowerCase().trim();
  const sortValue = sortSelect.value;

  let filteredProducts = products.filter((product) =>
    product.title.toLowerCase().includes(searchValue) ||
    product.category.toLowerCase().includes(searchValue) ||
    product.description.toLowerCase().includes(searchValue)
  );

  if (sortValue === "price-low") {
    filteredProducts.sort((a, b) => a.price - b.price);
  }

  if (sortValue === "price-high") {
    filteredProducts.sort((a, b) => b.price - a.price);
  }

  if (sortValue === "rating-high") {
    filteredProducts.sort((a, b) => b.rating - a.rating);
  }

  renderProducts(filteredProducts, productsGrid);
}

function toggleFavorite(productId) {
  const product =
    products.find((item) => item.id === Number(productId)) ||
    getFavorites().find((item) => item.id === Number(productId));

  if (!product) return;

  let favorites = getFavorites();
  const exists = favorites.some((item) => item.id === product.id);

  if (exists) {
    favorites = favorites.filter((item) => item.id !== product.id);
  } else {
    favorites.push(product);
  }

  saveFavorites(favorites);

  if (productsGrid) filterAndSortProducts();
  if (homeProducts) renderProducts(products.slice(0, 6), homeProducts);
  if (favoritesGrid) renderFavorites();
}

function renderCreatedProducts() {
  if (!createdProductsGrid) return;

  const createdProducts = getFromStorage("createdProducts");

  if (createdProducts.length === 0) {
    createdProductsGrid.innerHTML = `
      <div class="empty">
        Созданных товаров пока нет. Откройте страницу добавления и отправьте форму.
      </div>
    `;
    return;
  }

  createdProductsGrid.innerHTML = createdProducts.map((product) => {
    return `
      <article class="product-card">
        <h3>${product.title}</h3>
        <p>${product.description}</p>

        <div class="card-bottom">
          <strong>$${product.price}</strong>
          <span class="badge">${product.category}</span>
        </div>
      </article>
    `;
  }).join("");
}

async function fetchProductDetail() {
  if (!productDetail) return;

  const params = new URLSearchParams(window.location.search);
  const id = params.get("id");

  if (!id) {
    showError();
    return;
  }

  try {
    showLoading();

    const response = await fetch(`${API_URL}/${id}`);

    if (!response.ok) {
      throw new Error("Product not found");
    }

    const product = await response.json();
    const favorites = getFavorites();
    const isFavorite = favorites.some((item) => item.id === product.id);

    productDetail.innerHTML = `
      <img class="detail-image" src="${product.thumbnail}" alt="${product.title}" />

      <div class="detail-info">
        <p class="badge">${product.category}</p>
        <h1>${product.title}</h1>
        <p>${product.description}</p>

        <div class="detail-price">$${product.price}</div>

        <ul class="detail-list">
          <li>Бренд: ${product.brand || "Не указан"}</li>
          <li>Рейтинг: ${product.rating}</li>
          <li>Скидка: ${product.discountPercentage}%</li>
          <li>На складе: ${product.stock}</li>
        </ul>

        <div class="hero-actions">
          <button class="btn primary detail-favorite-btn" data-id="${product.id}">
            ${isFavorite ? "Удалить из избранного" : "Добавить в избранное"}
          </button>

          <button class="btn secondary update-product-btn" data-id="${product.id}">
            PATCH: обновить рейтинг
          </button>

          <a href="./catalog.html" class="btn secondary">Назад в каталог</a>
        </div>
      </div>
    `;
  } catch (error) {
    showError();
    console.error(error);
  } finally {
    hideLoading();
  }
}

function renderFavorites() {
  if (!favoritesGrid) return;

  const favorites = getFavorites();

  if (favorites.length === 0) {
    favoritesGrid.innerHTML = `
      <div class="empty">
        В избранном пока нет товаров. Откройте каталог и добавьте понравившиеся товары.
      </div>
    `;
    return;
  }

  favoritesGrid.innerHTML = favorites.map((product) => createProductCard(product)).join("");
}

async function createProduct(event) {
  event.preventDefault();

  const newProduct = {
    title: document.querySelector("#titleInput").value.trim(),
    price: Number(document.querySelector("#priceInput").value),
    category: document.querySelector("#categoryInput").value.trim(),
    description: document.querySelector("#descriptionInput").value.trim()
  };

  try {
    const response = await fetch(`${API_URL}/add`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(newProduct)
    });

    if (!response.ok) {
      throw new Error("POST error");
    }

    const data = await response.json();

    const createdProducts = getFromStorage("createdProducts");
    createdProducts.push(data);
    saveToStorage("createdProducts", createdProducts);

    formMessage.textContent = `Товар "${data.title}" успешно создан через POST-запрос.`;
    formMessage.className = "status success";

    addProductForm.reset();
  } catch (error) {
    formMessage.textContent = "Не удалось добавить товар.";
    formMessage.className = "status error";
    console.error(error);
  }
}

async function updateProduct(productId) {
  try {
    const response = await fetch(`${API_URL}/${productId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        rating: 5,
        stock: 99
      })
    });

    if (!response.ok) {
      throw new Error("PATCH error");
    }

    const data = await response.json();

    alert(`PATCH выполнен: рейтинг ${data.rating}, склад ${data.stock}`);
  } catch (error) {
    alert("Не удалось обновить товар.");
    console.error(error);
  }
}

applySavedTheme();

if (themeBtn) {
  themeBtn.addEventListener("click", toggleTheme);
}

if (homeProducts || productsGrid) {
  fetchProducts();
}

if (productDetail) {
  fetchProductDetail();
}

if (favoritesGrid) {
  renderFavorites();
}

if (createdProductsGrid) {
  renderCreatedProducts();
}

if (searchInput && sortSelect) {
  searchInput.addEventListener("input", filterAndSortProducts);
  sortSelect.addEventListener("change", filterAndSortProducts);
}

if (addProductForm) {
  addProductForm.addEventListener("submit", createProduct);
}

document.addEventListener("click", (event) => {
  if (event.target.classList.contains("favorite-btn")) {
    toggleFavorite(event.target.dataset.id);
  }

  if (event.target.classList.contains("detail-favorite-btn")) {
    toggleFavorite(event.target.dataset.id);
    fetchProductDetail();
  }

  if (event.target.classList.contains("update-product-btn")) {
    updateProduct(event.target.dataset.id);
  }
});