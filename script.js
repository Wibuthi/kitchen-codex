(function () {
  const contentEl = document.getElementById("content");
  const categoryTabsEl = document.getElementById("categoryTabs");
  const searchInput = document.getElementById("searchInput");
  const overlay = document.getElementById("recipeOverlay");
  const recipeCard = document.getElementById("recipeCard");
  const sidebar = document.getElementById("sidebar");
  const menuToggle = document.getElementById("menuToggle");

  let currentView = "appetizers"; // default landing view
  let searchTerm = "";

  const recipesByCategory = (catId) =>
    RECIPES.filter((r) => r.category === catId);

  const escapeHtml = (str) =>
    String(str).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[c]));

  // ---------------- Sidebar tabs ----------------

  function renderSidebarTabs() {
    categoryTabsEl.innerHTML = CATEGORIES.map((cat) => {
      const count = recipesByCategory(cat.id).length;
      const empty = count === 0;
      const note = empty ? cat.note : `${count} recipe${count === 1 ? "" : "s"}`;
      return `<div class="tab-item ${empty ? "empty" : ""}" data-view="${cat.id}">
        <span class="tab-label">${escapeHtml(cat.label)}</span>
        <span class="tab-note">${escapeHtml(note)}</span>
      </div>`;
    }).join("");
  }

  function setActiveTab(view) {
    document.querySelectorAll(".tab-item").forEach((el) => {
      el.classList.toggle("active", el.dataset.view === view);
    });
  }

  // ---------------- Views ----------------

  function renderAboutView() {
    const a = REFERENCE.aboutBook;
    contentEl.innerHTML = `
      <h2 class="page-title">${escapeHtml(a.title)}</h2>
      <p class="page-sub">The story behind the book these recipes come from</p>
      <div class="prose">
        ${a.body.map((p) => `<p>${escapeHtml(p)}</p>`).join("")}
        <p class="signoff">Happy cooking!</p>
      </div>`;
  }

  function renderTable(headers, rows) {
    return `<div class="ref-table-wrap"><table class="ref-table">
      <thead><tr>${headers.map((h) => `<th>${escapeHtml(h)}</th>`).join("")}</tr></thead>
      <tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join("")}</tr>`).join("")}</tbody>
    </table></div>`;
  }

  function renderReferenceView() {
    const m = REFERENCE.metrication;
    const o = REFERENCE.ovenTemps;
    contentEl.innerHTML = `
      <h2 class="page-title">Kitchen Reference</h2>
      <p class="page-sub">Conversion tables carried over from the original book</p>

      <div class="ref-block">
        <h3>${escapeHtml(m.title)}</h3>
        <p class="ref-note">${escapeHtml(m.body)}</p>
        ${renderTable(m.weightTable.headers, m.weightTable.rows)}
        <p class="ref-note" style="margin-top:12px;">${escapeHtml(m.weightTable.note)}</p>
      </div>

      <div class="ref-block">
        <h3>Liquid Measures</h3>
        <p class="ref-note">${escapeHtml(m.liquidNote)}</p>
        <p class="ref-note">${escapeHtml(m.canSizes)}</p>
      </div>

      <div class="ref-block">
        <h3>Tablespoons</h3>
        <p class="ref-note">${escapeHtml(m.tablespoonTable.note)}</p>
        ${renderTable(m.tablespoonTable.headers, m.tablespoonTable.rows)}
      </div>

      <div class="ref-block">
        <h3>${escapeHtml(o.title)}</h3>
        ${renderTable(o.headers, o.rows)}
      </div>
    `;
  }

  function recipeMatchesSearch(recipe, term) {
    if (!term) return true;
    const haystack = (recipe.title + " " + recipe.category).toLowerCase();
    return haystack.includes(term.toLowerCase());
  }

  function renderCategoryView(catId) {
    const cat = CATEGORIES.find((c) => c.id === catId);
    if (!cat) return;
    let recipes = recipesByCategory(catId);
    if (searchTerm) recipes = recipes.filter((r) => recipeMatchesSearch(r, searchTerm));

    const header = `<h2 class="page-title">${escapeHtml(cat.label)}</h2>
      <p class="page-sub">${recipes.length} recipe${recipes.length === 1 ? "" : "s"}${searchTerm ? ` matching "${escapeHtml(searchTerm)}"` : ""}</p>`;

    if (recipesByCategory(catId).length === 0) {
      contentEl.innerHTML = `${header}
        <div class="empty-state">
          <h3>Not scanned yet</h3>
          <p>Upload photos of this chapter's pages and these recipes will appear here, organized just like the ones already in the box.</p>
        </div>`;
      return;
    }

    if (recipes.length === 0) {
      contentEl.innerHTML = `${header}<p class="no-results">No recipes in this chapter match your search.</p>`;
      return;
    }

    contentEl.innerHTML = `${header}
      <div class="recipe-grid">
        ${recipes.map((r) => `
          <div class="recipe-tile" data-id="${r.id}">
            <h4>${escapeHtml(r.title)}</h4>
            <span class="serves-badge">Serves ${escapeHtml(r.serves)}</span>
          </div>`).join("")}
      </div>`;

    contentEl.querySelectorAll(".recipe-tile").forEach((tile) => {
      tile.addEventListener("click", () => openRecipe(tile.dataset.id));
    });
  }

  function renderSearchResultsAcrossAll() {
    const matches = RECIPES.filter((r) => recipeMatchesSearch(r, searchTerm));
    contentEl.innerHTML = `
      <h2 class="page-title">Search Results</h2>
      <p class="page-sub">${matches.length} recipe${matches.length === 1 ? "" : "s"} matching "${escapeHtml(searchTerm)}"</p>
      ${matches.length === 0 ? `<p class="no-results">Nothing found. Try a different word, or browse a chapter from the sidebar.</p>` : `
      <div class="recipe-grid">
        ${matches.map((r) => {
          const cat = CATEGORIES.find((c) => c.id === r.category);
          return `<div class="recipe-tile" data-id="${r.id}">
            <h4>${escapeHtml(r.title)}</h4>
            <span class="serves-badge">${escapeHtml(cat ? cat.label : r.category)}</span>
          </div>`;
        }).join("")}
      </div>`}
    `;
    contentEl.querySelectorAll(".recipe-tile").forEach((tile) => {
      tile.addEventListener("click", () => openRecipe(tile.dataset.id));
    });
  }

  function render() {
    if (searchTerm) {
      renderSearchResultsAcrossAll();
      setActiveTab(null);
      return;
    }
    setActiveTab(currentView);
    if (currentView === "about") renderAboutView();
    else if (currentView === "reference") renderReferenceView();
    else renderCategoryView(currentView);
  }

  // ---------------- Recipe detail overlay ----------------

  function openRecipe(id) {
    const r = RECIPES.find((x) => x.id === id);
    if (!r) return;
    const cat = CATEGORIES.find((c) => c.id === r.category);

    recipeCard.innerHTML = `
      <button class="close-btn" id="closeRecipeBtn" aria-label="Close">✕</button>
      <div class="category-eyebrow">${escapeHtml(cat ? cat.label : r.category)}</div>
      <h2>${escapeHtml(r.title)}</h2>
      <div class="serves-line">Serves ${escapeHtml(r.serves)}</div>

      <div class="ingredients-section">
        <h3>Ingredients</h3>
        <table class="ingredients-table">
          <thead><tr><th>Imperial</th><th>Metric</th></tr></thead>
          <tbody>
            ${r.ingredients.map((ing) => `<tr><td>${escapeHtml(ing.imperial)}</td><td>${escapeHtml(ing.metric)}</td></tr>`).join("")}
          </tbody>
        </table>
      </div>

      <div class="steps-section">
        <h3>Method</h3>
        <ol class="steps-list">
          ${r.steps.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}
        </ol>
      </div>

      ${r.tip ? `<div class="tip-section"><h3>Chef's Tip</h3><p>${escapeHtml(r.tip)}</p></div>` : ""}
    `;

    overlay.classList.add("open");
    document.getElementById("closeRecipeBtn").addEventListener("click", closeRecipe);
    document.body.style.overflow = "hidden";
  }

  function closeRecipe() {
    overlay.classList.remove("open");
    document.body.style.overflow = "";
  }

  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) closeRecipe();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeRecipe();
  });

  // ---------------- Sidebar navigation ----------------

  document.addEventListener("click", (e) => {
    const tab = e.target.closest(".tab-item");
    if (!tab) return;
    if (tab.classList.contains("empty")) return;
    currentView = tab.dataset.view;
    searchInput.value = "";
    searchTerm = "";
    render();
    sidebar.classList.remove("open");
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  // ---------------- Search ----------------

  let searchDebounce;
  searchInput.addEventListener("input", (e) => {
    clearTimeout(searchDebounce);
    searchDebounce = setTimeout(() => {
      searchTerm = e.target.value.trim();
      render();
    }, 120);
  });

  // ---------------- Mobile menu ----------------

  menuToggle.addEventListener("click", () => {
    sidebar.classList.toggle("open");
  });

  // ---------------- Init ----------------

  renderSidebarTabs();
  render();
})();