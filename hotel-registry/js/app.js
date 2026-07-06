/**
 * app.js
 * Application state, rendering, filtering/sorting/pagination, modal and
 * wishlist behaviour for The Guest Registry.
 */

(() => {
  "use strict";

  const PAGE_SIZE = 12;
  const WISHLIST_KEY = "guestRegistry.wishlist";

  /** @type {Array} full unfiltered hotel list from the API */
  let allHotels = [];
  /** @type {Array} hotels after search + filters + sort, before pagination */
  let visibleHotels = [];
  let currentPage = 1;
  let wishlist = new Set(loadWishlist());

  // Modal photo-carousel state
  let modalPhotos = [];
  let modalPhotoIndex = 0;

  // ---- DOM references -----------------------------------------------------
  const el = {
    grid: document.getElementById("cardGrid"),
    resultsCount: document.getElementById("resultsCount"),
    emptyState: document.getElementById("emptyState"),
    errorState: document.getElementById("errorState"),
    errorDetail: document.getElementById("errorDetail"),
    retryBtn: document.getElementById("retryBtn"),
    pagination: document.getElementById("pagination"),

    searchForm: document.getElementById("searchForm"),
    searchInput: document.getElementById("searchInput"),
    cityFilter: document.getElementById("cityFilter"),
    ratingFilter: document.getElementById("ratingFilter"),
    priceRange: document.getElementById("priceRange"),
    priceRangeValue: document.getElementById("priceRangeValue"),
    sortSelect: document.getElementById("sortSelect"),
    clearFilters: document.getElementById("clearFilters"),
    savedOnlyToggle: document.getElementById("savedOnlyToggle"),

    wishlistToggle: document.getElementById("wishlistToggle"),
    wishlistCount: document.getElementById("wishlistCount"),

    modalBackdrop: document.getElementById("modalBackdrop"),
    modalClose: document.getElementById("modalClose"),
    modalPhoto: document.getElementById("modalPhoto"),
    photoPrev: document.getElementById("photoPrev"),
    photoNext: document.getElementById("photoNext"),
    photoDots: document.getElementById("photoDots"),
    modalCity: document.getElementById("modalCity"),
    modalHotelName: document.getElementById("modalHotelName"),
    modalRating: document.getElementById("modalRating"),
    modalPrice: document.getElementById("modalPrice"),
    modalPnr: document.getElementById("modalPnr"),
    modalDesc: document.getElementById("modalDesc"),
    modalSaveBtn: document.getElementById("modalSaveBtn"),
  };

  // ---- Wishlist persistence (localStorage) --------------------------------
  function loadWishlist() {
    try {
      const raw = localStorage.getItem(WISHLIST_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveWishlist() {
    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify([...wishlist]));
    } catch {
      /* localStorage unavailable — wishlist just won't persist across reloads */
    }
  }

  function toggleWishlist(id) {
    if (wishlist.has(id)) wishlist.delete(id);
    else wishlist.add(id);
    saveWishlist();
    updateWishlistBadge();
  }

  function updateWishlistBadge() {
    el.wishlistCount.textContent = wishlist.size;
    el.wishlistToggle.classList.toggle("active", wishlist.size > 0);
    el.wishlistToggle.setAttribute("aria-pressed", String(wishlist.size > 0));
  }

  // ---- Bootstrapping -------------------------------------------------------
  async function init() {
    updateWishlistBadge();
    renderSkeleton();
    bindEvents();
    await loadHotels();
  }

  async function loadHotels() {
    show(el.grid, true);
    hide(el.emptyState);
    hide(el.errorState);
    el.pagination.hidden = true;
    el.resultsCount.textContent = "Loading the registry\u2026";

    try {
      allHotels = await HotelAPI.getAllHotels();
      populateCityFilter(allHotels);
      applyFilters();
    } catch (err) {
      el.errorDetail.textContent = err.message || "Something went wrong.";
      hide(el.grid);
      el.errorState.hidden = false;
      el.resultsCount.textContent = "";
    }
  }

  function populateCityFilter(hotels) {
    const cities = [...new Set(hotels.map((h) => h.location))].sort();
    for (const city of cities) {
      const opt = document.createElement("option");
      opt.value = city;
      opt.textContent = city;
      el.cityFilter.appendChild(opt);
    }
  }

  // ---- Filtering / sorting / pagination -----------------------------------
  function applyFilters() {
    const term = el.searchInput.value.trim().toLowerCase();
    const city = el.cityFilter.value;
    const minRating = Number(el.ratingFilter.value);
    const maxPrice = Number(el.priceRange.value);
    const sortMode = el.sortSelect.value;
    const savedOnly = el.savedOnlyToggle.checked;

    let list = allHotels.filter((hotel) => {
      if (term) {
        const haystack = (hotel.name + " " + hotel.location).toLowerCase();
        if (!haystack.includes(term)) return false;
      }
      if (city && hotel.location !== city) return false;
      if (hotel.rating < minRating) return false;
      if (hotel.price > maxPrice) return false;
      if (savedOnly && !wishlist.has(hotel.id)) return false;
      return true;
    });

    list.sort((a, b) => {
      switch (sortMode) {
        case "price-asc": return a.price - b.price;
        case "price-desc": return b.price - a.price;
        case "rating-desc": return b.rating - a.rating;
        case "name-asc":
        default: return a.name.localeCompare(b.name);
      }
    });

    visibleHotels = list;
    currentPage = 1;
    renderPage();
  }

  function renderPage() {
    const totalResults = visibleHotels.length;
    const totalPages = Math.max(1, Math.ceil(totalResults / PAGE_SIZE));
    currentPage = clamp(currentPage, 1, totalPages);

    const start = (currentPage - 1) * PAGE_SIZE;
    const pageItems = visibleHotels.slice(start, start + PAGE_SIZE);

    el.resultsCount.textContent = totalResults
      ? `Showing ${start + 1}\u2013${Math.min(start + PAGE_SIZE, totalResults)} of ${totalResults} \u00b7 ${allHotels.length} total`
      : `No entries match \u00b7 ${allHotels.length} total`;

    if (!totalResults) {
      hide(el.grid);
      el.emptyState.hidden = false;
      el.pagination.hidden = true;
      return;
    }

    hide(el.emptyState);
    show(el.grid, true);
    el.grid.innerHTML = pageItems.map(cardTemplate).join("");
    renderPagination(totalPages);
  }

  function renderPagination(totalPages) {
    if (totalPages <= 1) { el.pagination.hidden = true; return; }
    el.pagination.hidden = false;

    const buttons = [];
    buttons.push(pageBtn("\u2039", currentPage - 1, currentPage === 1));

    const windowStart = Math.max(1, currentPage - 2);
    const windowEnd = Math.min(totalPages, windowStart + 4);
    for (let p = windowStart; p <= windowEnd; p++) {
      buttons.push(pageBtn(String(p), p, false, p === currentPage));
    }

    buttons.push(pageBtn("\u203a", currentPage + 1, currentPage === totalPages));
    el.pagination.innerHTML = buttons.join("");
  }

  function pageBtn(label, targetPage, disabled, isCurrent = false) {
    return `<button type="button" data-page="${targetPage}" ${disabled ? "disabled" : ""} ${isCurrent ? 'aria-current="true"' : ""}>${label}</button>`;
  }

  // ---- Card + skeleton templates ------------------------------------------
  function cardTemplate(hotel) {
    const isSaved = wishlist.has(hotel.id);
    const ratingClass = hotel.rating < 3.5 ? "low" : "";
    return `
      <article class="hotel-card" data-id="${hotel.id}" tabindex="0" role="button" aria-label="View details for ${escapeHtml(hotel.name)}">
        <span class="card-tab">${escapeHtml(hotel.location)}</span>
        <button class="card-save ${isSaved ? "saved" : ""}" data-save-id="${hotel.id}" aria-label="${isSaved ? "Remove from saved" : "Save this hotel"}" type="button">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="${isSaved ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2">
            <path d="M12 21s-6.7-4.35-9.3-8.2C.8 9.6 1.6 5.8 4.9 4.4c2-.86 4.2-.2 5.6 1.5l1.5 1.8 1.5-1.8c1.4-1.7 3.6-2.36 5.6-1.5 3.3 1.4 4.1 5.2 2.2 8.4C18.7 16.65 12 21 12 21z"/>
          </svg>
        </button>
        <div class="card-photo">
          <img src="${escapeHtml(hotel.thumbnail)}" alt="${escapeHtml(hotel.name)}" loading="lazy">
        </div>
        <div class="card-perforation"></div>
        <div class="card-body">
          <h3 class="card-name">${escapeHtml(hotel.name)}</h3>
          <p class="card-location">${escapeHtml(hotel.location)}</p>
          <div class="card-meta-row">
            <span class="ink-stamp ${ratingClass}">\u2605 ${hotel.rating.toFixed(1)}</span>
            <span class="card-price">${formatPrice(hotel.price)} <small>/ night</small></span>
          </div>
        </div>
      </article>`;
  }

  function renderSkeleton() {
    const cards = Array.from({ length: 8 }, () => `
      <article class="hotel-card skeleton">
        <div class="card-photo"></div>
        <div class="card-body">
          <div class="name-sk"></div>
          <div class="loc-sk"></div>
        </div>
      </article>`).join("");
    el.grid.innerHTML = cards;
  }

  // ---- Modal ----------------------------------------------------------------
  function openModal(hotel) {
    modalPhotos = (hotel.photos && hotel.photos.length ? hotel.photos : [hotel.thumbnail]);
    modalPhotoIndex = 0;

    el.modalCity.textContent = hotel.location;
    el.modalHotelName.textContent = hotel.name;
    el.modalRating.textContent = "\u2605 " + hotel.rating.toFixed(1);
    el.modalRating.classList.toggle("low", hotel.rating < 3.5);
    el.modalPrice.innerHTML = `${formatPrice(hotel.price)} <small>/ night</small>`;
    el.modalPnr.textContent = formatEntryNo(hotel.id);
    el.modalDesc.textContent = hotel.description || "No further notes on this property.";

    const isSaved = wishlist.has(hotel.id);
    el.modalSaveBtn.textContent = isSaved ? "Saved to my registry \u2713" : "Save to my registry";
    el.modalSaveBtn.classList.toggle("saved", isSaved);
    el.modalSaveBtn.onclick = () => {
      toggleWishlist(hotel.id);
      const nowSaved = wishlist.has(hotel.id);
      el.modalSaveBtn.textContent = nowSaved ? "Saved to my registry \u2713" : "Save to my registry";
      el.modalSaveBtn.classList.toggle("saved", nowSaved);
      renderPage(); // keep card hearts in sync behind the modal
    };

    renderModalPhoto();
    el.modalBackdrop.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function renderModalPhoto() {
    el.modalPhoto.src = modalPhotos[modalPhotoIndex];
    el.modalPhoto.alt = "Photo " + (modalPhotoIndex + 1) + " of " + modalPhotos.length;
    el.photoDots.innerHTML = modalPhotos
      .map((_, i) => `<span class="${i === modalPhotoIndex ? "active" : ""}"></span>`)
      .join("");
  }

  function stepPhoto(delta) {
    modalPhotoIndex = (modalPhotoIndex + delta + modalPhotos.length) % modalPhotos.length;
    renderModalPhoto();
  }

  function closeModal() {
    el.modalBackdrop.hidden = true;
    document.body.style.overflow = "";
  }

  // ---- small show/hide helpers ---------------------------------------------
  function hide(node) { node.hidden = true; }
  function show(node, isGrid) {
    node.hidden = false;
    if (isGrid) node.style.display = "grid";
  }

  // ---- Event wiring ----------------------------------------------------------
  function bindEvents() {
    const debouncedFilter = debounce(applyFilters, 200);

    el.searchForm.addEventListener("submit", (e) => { e.preventDefault(); applyFilters(); });
    el.searchInput.addEventListener("input", debouncedFilter);
    el.cityFilter.addEventListener("change", applyFilters);
    el.ratingFilter.addEventListener("change", applyFilters);
    el.sortSelect.addEventListener("change", applyFilters);
    el.savedOnlyToggle.addEventListener("change", applyFilters);

    el.priceRange.addEventListener("input", () => {
      el.priceRangeValue.textContent = formatPrice(el.priceRange.value);
    });
    el.priceRange.addEventListener("change", applyFilters);

    el.clearFilters.addEventListener("click", () => {
      el.searchInput.value = "";
      el.cityFilter.value = "";
      el.ratingFilter.value = "0";
      el.priceRange.value = "10000";
      el.priceRangeValue.textContent = formatPrice(10000);
      el.sortSelect.value = "name-asc";
      el.savedOnlyToggle.checked = false;
      applyFilters();
    });

    el.wishlistToggle.addEventListener("click", () => {
      el.savedOnlyToggle.checked = !el.savedOnlyToggle.checked;
      applyFilters();
      window.scrollTo({ top: el.pagination.previousElementSibling?.offsetTop ?? 0, behavior: "smooth" });
    });

    el.retryBtn.addEventListener("click", loadHotels);

    // Event delegation for card clicks + save buttons + pagination
    el.grid.addEventListener("click", (e) => {
      const saveBtn = e.target.closest("[data-save-id]");
      if (saveBtn) {
        e.stopPropagation();
        toggleWishlist(Number(saveBtn.dataset.saveId));
        renderPage();
        return;
      }
      const card = e.target.closest(".hotel-card[data-id]");
      if (card) openHotelById(Number(card.dataset.id));
    });

    el.grid.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const card = e.target.closest(".hotel-card[data-id]");
      if (card) { e.preventDefault(); openHotelById(Number(card.dataset.id)); }
    });

    el.pagination.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-page]");
      if (!btn || btn.disabled) return;
      currentPage = Number(btn.dataset.page);
      renderPage();
      el.resultsCount.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    el.modalClose.addEventListener("click", closeModal);
    el.modalBackdrop.addEventListener("click", (e) => {
      if (e.target === el.modalBackdrop) closeModal();
    });
    document.addEventListener("keydown", (e) => {
      if (el.modalBackdrop.hidden) return;
      if (e.key === "Escape") closeModal();
      if (e.key === "ArrowLeft") stepPhoto(-1);
      if (e.key === "ArrowRight") stepPhoto(1);
    });
    el.photoPrev.addEventListener("click", () => stepPhoto(-1));
    el.photoNext.addEventListener("click", () => stepPhoto(1));
  }

  function openHotelById(id) {
    const hotel = allHotels.find((h) => h.id === id);
    if (hotel) openModal(hotel);
  }

  document.addEventListener("DOMContentLoaded", init);
})();
