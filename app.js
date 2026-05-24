/**
 * Логика веб-приложения "Шеф-Холодильник" (ChefFridge)
 */

document.addEventListener("DOMContentLoaded", () => {
  // --- СОСТОЯНИЕ ПРИЛОЖЕНИЯ ---
  let userIngredients = new Set(); // Выбранные пользователем ингредиенты
  let customRecipes = []; // Рецепты, созданные пользователем
  let allRecipes = []; // Все доступные рецепты (предустановленные + кастомные)
  
  let activeFilters = {
    category: "",
    cuisine: "",
    time: "",
    difficulty: ""
  };
  
  let textSearch = ""; // Поиск по названию рецепта
  let currentMatchMode = "exact"; // exact | partial | all
  let favorites = []; // Список ID избранных рецептов
  let shoppingList = []; // Список покупок [{ name, amount, unit, checked }]
  
  // Переменные для модального окна готовки
  let activeCookingRecipe = null;
  let cookingPortions = 2;
  let completedSteps = new Set();
  let timerIntervals = {}; // Хранилище интервалов для таймеров шагов { stepIndex: intervalId }
  let timerTimes = {}; // Текущее оставшееся время для таймеров { stepIndex: seconds }

  // --- ЭЛЕМЕНТЫ DOM ---
  const themeToggle = document.getElementById("theme-toggle");
  const sunIcon = document.getElementById("sun-icon");
  const moonIcon = document.getElementById("moon-icon");
  
  const ingredientSearch = document.getElementById("ingredient-search");
  const addIngredientBtn = document.getElementById("add-ingredient-btn");
  const autocompleteList = document.getElementById("autocomplete-list");
  const fridgeShelf = document.getElementById("fridge-shelf");
  const fridgeCountEl = document.getElementById("fridge-count");
  const clearFridgeBtn = document.getElementById("clear-fridge");
  const quickChips = document.querySelectorAll(".quick-chip");
  
  const recipeSearchText = document.getElementById("recipe-search-text");
  const recipesGrid = document.getElementById("recipes-grid");
  const openCustomModalBtn = document.getElementById("open-custom-recipe-modal");
  
  const matchTabs = document.querySelectorAll(".match-tab");
  const badgeExact = document.getElementById("badge-exact");
  const badgePartial = document.getElementById("badge-partial");
  const badgeAll = document.getElementById("badge-all");
  
  const toggleFiltersBtn = document.getElementById("toggle-filters");
  const filtersPanel = document.getElementById("filters-panel");
  const filtersBtnText = document.getElementById("filters-btn-text");
  const activeFiltersSummary = document.getElementById("active-filters-summary");
  
  // Селекторы фильтров
  const filterCategory = document.getElementById("filter-category");
  const filterCuisine = document.getElementById("filter-cuisine");
  const filterTime = document.getElementById("filter-time");
  const filterDifficulty = document.getElementById("filter-difficulty");
  
  // Модалка готовки
  const cookingModal = document.getElementById("cooking-modal");
  const closeCookingModalBtn = document.getElementById("close-cooking-modal");
  const modalHero = document.getElementById("modal-hero");
  const modalPortionsCount = document.getElementById("modal-portions-count");
  const portionMinusBtn = document.getElementById("portion-minus");
  const portionPlusBtn = document.getElementById("portion-plus");
  const modalIngredientsList = document.getElementById("modal-ingredients-list");
  const cookingProgressFill = document.getElementById("cooking-progress-fill");
  const modalStepsList = document.getElementById("modal-steps-list");
  const finishCookingBtn = document.getElementById("finish-cooking-btn");
  
  // Модалка добавления своего рецепта
  const customRecipeModal = document.getElementById("custom-recipe-modal");
  const closeCustomModalBtn = document.getElementById("close-custom-recipe-modal");
  const customRecipeForm = document.getElementById("custom-recipe-form");
  const cancelRecipeBtn = document.getElementById("close-custom-recipe-form-btn");
  const addIngRowBtn = document.getElementById("form-add-ing-row");
  const addStepRowBtn = document.getElementById("form-add-step-row");
  const formIngredientsContainer = document.getElementById("form-ingredients-container");
  const formStepsContainer = document.getElementById("form-steps-container");
  
  // Списки покупок и избранного
  const shoppingListUl = document.getElementById("shopping-list");
  const clearShoppingBtn = document.getElementById("clear-shopping");
  const copyShoppingBtn = document.getElementById("copy-shopping-list");
  const favoritesListUl = document.getElementById("favorites-list");
  
  const toastContainer = document.getElementById("toast-container");

  // --- ИНИЦИАЛИЗАЦИЯ ПРИЛОЖЕНИЯ ---
  function init() {
    loadLocalStorage();
    assembleAllRecipes();
    renderFridgeShelf();
    renderShoppingList();
    renderFavoritesList();
    filterAndRenderRecipes();
    setupThemeFromStorage();
    setupAutocompleteSuggestions();
  }

  // Сборка всех рецептов
  function assembleAllRecipes() {
    // Вшитые рецепты берутся из глобального window.PRESET_RECIPES
    const presets = window.PRESET_RECIPES || [];
    allRecipes = [...presets, ...customRecipes];
  }

  // Загрузка данных из LocalStorage
  function loadLocalStorage() {
    try {
      const storedIngredients = localStorage.getItem("chef_ingredients");
      if (storedIngredients) {
        userIngredients = new Set(JSON.parse(storedIngredients));
      }
      
      const storedCustomRecipes = localStorage.getItem("chef_custom_recipes");
      if (storedCustomRecipes) {
        customRecipes = JSON.parse(storedCustomRecipes);
      }
      
      const storedFavorites = localStorage.getItem("chef_favorites");
      if (storedFavorites) {
        favorites = JSON.parse(storedFavorites);
      }
      
      const storedShopping = localStorage.getItem("chef_shopping_list");
      if (storedShopping) {
        shoppingList = JSON.parse(storedShopping);
      }
    } catch (e) {
      showToast("Ошибка при чтении данных из памяти. Сброшено.", "error");
      localStorage.clear();
    }
  }

  // Сохранение в LocalStorage
  function saveState(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
  }

  // Настройка темы оформления
  function setupThemeFromStorage() {
    const savedTheme = localStorage.getItem("chef_theme") || "dark";
    if (savedTheme === "light") {
      document.body.classList.add("light-theme");
      document.body.classList.remove("dark-theme");
      sunIcon.style.display = "none";
      moonIcon.style.display = "block";
    } else {
      document.body.classList.add("dark-theme");
      document.body.classList.remove("light-theme");
      sunIcon.style.display = "block";
      moonIcon.style.display = "none";
    }
  }

  // Переключение темы
  themeToggle.addEventListener("click", () => {
    const isDark = document.body.classList.contains("dark-theme");
    if (isDark) {
      document.body.classList.remove("dark-theme");
      document.body.classList.add("light-theme");
      sunIcon.style.display = "none";
      moonIcon.style.display = "block";
      localStorage.setItem("chef_theme", "light");
      showToast("Включена светлая тема", "info");
    } else {
      document.body.classList.remove("light-theme");
      document.body.classList.add("dark-theme");
      sunIcon.style.display = "block";
      moonIcon.style.display = "none";
      localStorage.setItem("chef_theme", "dark");
      showToast("Включена темная тема", "info");
    }
  });

  // --- НОРМАЛИЗАЦИЯ СЛОВ И ПОИСКОВОЕ СОПОСТАВЛЕНИЕ ---
  // Функция для очистки и нормализации русских слов (убираем окончания)
  function normalizeIngredientName(name) {
    if (!name) return "";
    let word = name.toLowerCase().trim();
    // Заменяем распространенные альтернативы
    word = word.replace(/ё/g, "е");
    
    // Убираем популярные прилагательные/уточнения
    word = word.replace(/(свежий|свежие|свежая|сушеный|сушеные|тертый|тертая|куриное|куриный|цельный|цельное|красный|белый|репчатый|зеленый|зеленая|классический|домашний)/gi, "");
    word = word.trim();
    
    // Получение основы слова (очень примитивный стеммер для русского языка)
    // Убираем распространенные падежные окончания единственного и множественного чисел
    word = word.replace(/(ое|ые|ие|ов|ев|ам|ям|ах|ях|ом|ем|ой|ей|а|я|о|е|ы|и|у|ю)$/gi, "");
    
    return word.trim();
  }

  // Проверка совпадения ингредиента из рецепта со списком пользователя
  function isIngredientMatched(recipeIngName, userIngsSet) {
    const normRecipe = normalizeIngredientName(recipeIngName);
    if (!normRecipe) return false;
    
    for (let userIng of userIngsSet) {
      const normUser = normalizeIngredientName(userIng);
      // Совпадение по вхождению основы слова в обе стороны
      if (normRecipe.includes(normUser) || normUser.includes(normRecipe)) {
        return true;
      }
    }
    return false;
  }

  // --- СПИСОК АВТОЗАПОЛНЕНИЯ ДЛЯ ИНГРЕДИЕНТОВ ---
  let allPossibleIngredients = [];

  function setupAutocompleteSuggestions() {
    const ingSet = new Set();
    
    // Собираем все ингредиенты из базы рецептов
    allRecipes.forEach(recipe => {
      recipe.ingredients.forEach(ing => {
        if (!ing.basic) {
          ingSet.add(ing.name.toLowerCase().trim());
        }
      });
    });
    
    // Добавляем популярные продукты по умолчанию на всякий случай
    const defaults = ["яйцо", "молоко", "картофель", "сыр", "куриное филе", "помидоры", "макароны", "мука", "лук", "чеснок", "шампиньоны", "бекон", "огурцы", "сметана", "творог", "сливки", "сосиски", "мясной фарш", "рис", "гречка", "бананы", "яблоко", "морковь", "томатная паста", "зелень"];
    defaults.forEach(d => ingSet.add(d));
    
    allPossibleIngredients = Array.from(ingSet).sort();
  }

  // Обработка ввода ингредиентов
  ingredientSearch.addEventListener("input", () => {
    const query = ingredientSearch.value.trim().toLowerCase();
    autocompleteList.innerHTML = "";
    
    if (!query) {
      autocompleteList.style.display = "none";
      addIngredientBtn.style.display = "none";
      return;
    }
    
    const matches = allPossibleIngredients.filter(ing => 
      ing.includes(query) && !userIngredients.has(ing)
    );
    
    if (matches.length > 0) {
      matches.slice(0, 5).forEach(match => {
        const item = document.createElement("div");
        item.className = "autocomplete-item";
        
        // Красивая подсветка совпадения
        const index = match.indexOf(query);
        const highlighted = match.substring(0, index) + 
                            `<strong>${match.substring(index, index + query.length)}</strong>` + 
                            match.substring(index + query.length);
        
        item.innerHTML = `<span>${highlighted}</span><span class="category">продукт</span>`;
        
        item.addEventListener("click", () => {
          addIngredient(match);
        });
        autocompleteList.appendChild(item);
      });
      autocompleteList.style.display = "block";
    } else {
      autocompleteList.style.display = "none";
    }
    
    // Показываем кнопку быстрого добавления, если нет точного совпадения
    if (!userIngredients.has(query)) {
      addIngredientBtn.style.display = "block";
    } else {
      addIngredientBtn.style.display = "none";
    }
  });

  // Закрытие выпадающего окна при клике вне его
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".input-group")) {
      autocompleteList.style.display = "none";
    }
  });

  // Добавление кастомного ингредиента по кнопке или нажатию Enter
  addIngredientBtn.addEventListener("click", () => {
    const val = ingredientSearch.value.trim().toLowerCase();
    if (val) {
      addIngredient(val);
    }
  });

  ingredientSearch.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      const val = ingredientSearch.value.trim().toLowerCase();
      if (val) {
        addIngredient(val);
      }
    }
  });

  // Функция добавления ингредиента в "Холодильник"
  function addIngredient(name) {
    const cleanName = name.trim().toLowerCase();
    if (!cleanName) return;
    
    if (userIngredients.has(cleanName)) {
      showToast("Этот продукт уже в холодильнике!", "warning");
      return;
    }
    
    userIngredients.add(cleanName);
    saveState("chef_ingredients", Array.from(userIngredients));
    
    // Анимация на полке
    renderFridgeShelf();
    
    ingredientSearch.value = "";
    autocompleteList.style.display = "none";
    addIngredientBtn.style.display = "none";
    
    showToast(`Добавлено: ${cleanName}`, "success");
    
    // Заново фильтруем и рендерим
    filterAndRenderRecipes();
  }

  // Удаление ингредиента
  function removeIngredient(name) {
    if (userIngredients.delete(name)) {
      saveState("chef_ingredients", Array.from(userIngredients));
      renderFridgeShelf();
      filterAndRenderRecipes();
      showToast(`Удалено: ${name}`, "info");
    }
  }

  // Быстрые продукты
  quickChips.forEach(chip => {
    chip.addEventListener("click", () => {
      const name = chip.getAttribute("data-name");
      addIngredient(name);
    });
  });

  // Кнопка очистки холодильника
  clearFridgeBtn.addEventListener("click", () => {
    if (userIngredients.size === 0) return;
    
    if (confirm("Вы действительно хотите очистить холодильник?")) {
      userIngredients.clear();
      saveState("chef_ingredients", []);
      renderFridgeShelf();
      filterAndRenderRecipes();
      showToast("Холодильник полностью очищен", "info");
    }
  });

  // Рендеринг полки холодильника
  function renderFridgeShelf() {
    fridgeShelf.innerHTML = "";
    fridgeCountEl.textContent = userIngredients.size;
    
    if (userIngredients.size === 0) {
      fridgeShelf.innerHTML = `<div class="empty-shelf-text">Холодильник пока пуст. Добавьте ингредиенты из поиска или нажмите на быстрые продукты выше!</div>`;
      return;
    }
    
    userIngredients.forEach(ing => {
      const tag = document.createElement("div");
      tag.className = "ingredient-tag";
      
      const textSpan = document.createElement("span");
      textSpan.textContent = ing;
      
      const removeBtn = document.createElement("button");
      removeBtn.className = "remove-btn";
      removeBtn.innerHTML = "✕";
      removeBtn.setAttribute("aria-label", `Удалить ${ing}`);
      removeBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        removeIngredient(ing);
      });
      
      tag.appendChild(textSpan);
      tag.appendChild(removeBtn);
      fridgeShelf.appendChild(tag);
    });
  }

  // --- ЛОГИКА СОРТИРОВКИ, ФИЛЬТРАЦИИ И СОПОСТАВЛЕНИЯ РЕЦЕПТОВ ---
  
  // Вкладки режимов
  matchTabs.forEach(tab => {
    tab.addEventListener("click", () => {
      matchTabs.forEach(t => t.classList.remove("active"));
      tab.classList.add("active");
      currentMatchMode = tab.getAttribute("data-mode");
      filterAndRenderRecipes();
    });
  });

  // Фильтры
  toggleFiltersBtn.addEventListener("click", () => {
    const isHidden = window.getComputedStyle(filtersPanel).display === "none";
    if (isHidden) {
      filtersPanel.style.display = "grid";
      filtersBtnText.textContent = "Свернуть фильтры";
    } else {
      filtersPanel.style.display = "none";
      filtersBtnText.textContent = "Развернуть фильтры";
    }
  });

  // События изменения фильтров
  [filterCategory, filterCuisine, filterTime, filterDifficulty].forEach(select => {
    select.addEventListener("change", () => {
      activeFilters.category = filterCategory.value;
      activeFilters.cuisine = filterCuisine.value;
      activeFilters.time = filterTime.value;
      activeFilters.difficulty = filterDifficulty.value;
      
      renderActiveFiltersSummary();
      filterAndRenderRecipes();
    });
  });

  // Текстовый поиск по названию
  recipeSearchText.addEventListener("input", () => {
    textSearch = recipeSearchText.value.trim().toLowerCase();
    filterAndRenderRecipes();
  });

  // Рендеринг активных фильтров сверху
  function renderActiveFiltersSummary() {
    activeFiltersSummary.innerHTML = "";
    
    Object.entries(activeFilters).forEach(([key, val]) => {
      if (val) {
        const pill = document.createElement("div");
        pill.className = "filter-pill";
        
        let displayLabel = val;
        if (key === "time") displayLabel = `До ${val} мин`;
        
        pill.textContent = displayLabel;
        activeFiltersSummary.appendChild(pill);
      }
    });
  }

  // Основной конвейер подбора, фильтрации и рендеринга рецептов
  function filterAndRenderRecipes() {
    let matchedData = allRecipes.map(recipe => {
      // Ингредиенты, которые требуются (без учета базовых, таких как вода/соль)
      const requiredIngs = recipe.ingredients.filter(i => !i.basic);
      
      // Находим совпадения
      const owned = requiredIngs.filter(ing => isIngredientMatched(ing.name, userIngredients));
      const missing = requiredIngs.filter(ing => !isIngredientMatched(ing.name, userIngredients));
      
      const totalCount = requiredIngs.length;
      const ownedCount = owned.length;
      
      const matchPercentage = totalCount === 0 ? 100 : Math.round((ownedCount / totalCount) * 100);
      
      return {
        ...recipe,
        ownedIngredients: owned,
        missingIngredients: missing,
        matchPercentage: matchPercentage,
        ownedCount: ownedCount,
        requiredCount: totalCount
      };
    });

    // Распределяем количество по вкладкам (БЕЗ учета фильтров для точных цифр на вкладках)
    const counts = { exact: 0, partial: 0, all: matchedData.length };
    matchedData.forEach(r => {
      if (r.missingIngredients.length === 0) {
        counts.exact++;
      } else if (r.missingIngredients.length > 0 && r.missingIngredients.length <= 2) {
        counts.partial++;
      }
    });
    
    // Обновляем бейджики
    badgeExact.textContent = counts.exact;
    badgePartial.textContent = counts.partial;
    badgeAll.textContent = counts.all;

    // Применяем фильтр по РЕЖИМУ сопоставления
    if (currentMatchMode === "exact") {
      matchedData = matchedData.filter(r => r.missingIngredients.length === 0);
    } else if (currentMatchMode === "partial") {
      matchedData = matchedData.filter(r => r.missingIngredients.length > 0 && r.missingIngredients.length <= 2);
    }
    // "all" показывает все рецепты

    // Применяем текстовый поиск
    if (textSearch) {
      matchedData = matchedData.filter(r => r.name.toLowerCase().includes(textSearch));
    }

    // Применяем выпадающие фильтры
    if (activeFilters.category) {
      matchedData = matchedData.filter(r => r.category === activeFilters.category);
    }
    if (activeFilters.cuisine) {
      matchedData = matchedData.filter(r => r.cuisine === activeFilters.cuisine);
    }
    if (activeFilters.time) {
      const maxTime = parseInt(activeFilters.time);
      matchedData = matchedData.filter(r => r.time <= maxTime);
    }
    if (activeFilters.difficulty) {
      matchedData = matchedData.filter(r => r.difficulty === activeFilters.difficulty);
    }

    // Сортировка:
    // Если "all" или "partial" - сортируем по проценту совпадения по убыванию.
    // Если проценты равны, сортируем по сложности или названию.
    if (currentMatchMode === "all" || currentMatchMode === "partial") {
      matchedData.sort((a, b) => b.matchPercentage - a.matchPercentage);
    } else {
      // Для точного совпадения просто по названию или по времени
      matchedData.sort((a, b) => a.name.localeCompare(b.name));
    }

    renderRecipesGridHTML(matchedData);
  }

  // Отрисовка сетки карточек
  function renderRecipesGridHTML(recipes) {
    recipesGrid.innerHTML = "";
    
    if (recipes.length === 0) {
      let message = "Нет рецептов, точно соответствующих критериям.";
      let emoji = "🥗";
      
      if (currentMatchMode === "exact") {
        message = "Вам не хватает продуктов для полной готовки блюд. Попробуйте вкладку 'Почти готово' или добавьте яйцо, молоко, курицу!";
        emoji = "🧊";
      }
      
      recipesGrid.innerHTML = `
        <div class="no-recipes-fallback">
          <div class="fallback-emoji">${emoji}</div>
          <h3>Рецепты не найдены</h3>
          <p>${message}</p>
        </div>
      `;
      return;
    }
    
    recipes.forEach(recipe => {
      const card = document.createElement("article");
      const isPerfect = recipe.missingIngredients.length === 0;
      card.className = `recipe-card${isPerfect ? ' perfect-match' : ''}`;
      
      const isFav = favorites.includes(recipe.id);
      
      // Сборка списка ингредиентов для карточки
      const ingHTML = recipe.ingredients.map(ing => {
        if (ing.basic) return ""; // не выводим соль/воду в превью карточки
        const hasIt = isIngredientMatched(ing.name, userIngredients);
        return `<span class="card-ing-tag ${hasIt ? 'owned' : 'missing'}">${ing.name}</span>`;
      }).join("");

      card.innerHTML = `
        <div class="recipe-card-header">
          <div class="recipe-card-meta">
            <span class="cuisine-tag">${recipe.cuisine}</span>
            <button class="favorite-btn ${isFav ? 'active' : ''}" data-id="${recipe.id}" aria-label="Добавить в избранное">❤️</button>
          </div>
          <div class="recipe-emoji-title">
            <span class="recipe-emoji">${recipe.emoji || '🍽️'}</span>
            <h3 class="recipe-title">${recipe.name}</h3>
          </div>
        </div>
        <div class="recipe-card-body">
          <div class="recipe-quick-info">
            <div class="recipe-info-item">🕒 <span>${recipe.time} мин</span></div>
            <div class="recipe-info-item">📊 <span>${recipe.difficulty}</span></div>
            <div class="recipe-info-item">🍽️ <span>${recipe.category}</span></div>
          </div>
          
          <div class="match-progress-container">
            <div class="match-progress-text">
              <span>Совпадение:</span>
              <span class="match-percentage">${recipe.matchPercentage}%</span>
              ${isPerfect ? '<span class="perfect-label">ГОТОВО</span>' : `<span class="missing-label">-${recipe.missingIngredients.length} прод.</span>`}
            </div>
            <div class="match-progress-bar">
              <div class="match-progress-fill" style="width: ${recipe.matchPercentage}%"></div>
            </div>
          </div>
          
          <div class="recipe-card-ingredients">
            <div class="ingredients-list-summary">
              ${ingHTML}
            </div>
          </div>
          
          <div class="recipe-card-footer">
            <div class="missing-summary-text">
              ${isPerfect ? 'Можно готовить!' : `Нужно докупить: <span>${recipe.missingIngredients.length}</span>`}
            </div>
            <button class="cook-btn" data-cook-id="${recipe.id}">
              <span>Готовить</span> ➔
            </button>
          </div>
        </div>
      `;
      
      // Слушатели событий внутри карточки
      const favBtn = card.querySelector(".favorite-btn");
      favBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleFavorite(recipe.id);
      });
      
      const cookBtn = card.querySelector(".cook-btn");
      cookBtn.addEventListener("click", () => {
        openCookingModal(recipe);
      });
      
      recipesGrid.appendChild(card);
    });
  }

  // --- ДОБАВЛЕНИЕ/УДАЛЕНИЕ ИЗ ИЗБРАННОГО ---
  function toggleFavorite(id) {
    const index = favorites.indexOf(id);
    if (index > -1) {
      favorites.splice(index, 1);
      showToast("Рецепт удален из избранного", "info");
    } else {
      favorites.push(id);
      showToast("Рецепт добавлен в избранное!", "success");
    }
    
    saveState("chef_favorites", favorites);
    renderFavoritesList();
    filterAndRenderRecipes();
  }

  function renderFavoritesList() {
    favoritesListUl.innerHTML = "";
    
    const favRecipes = allRecipes.filter(r => favorites.includes(r.id));
    
    if (favRecipes.length === 0) {
      favoritesListUl.innerHTML = `<li style="text-align: center; color: var(--text-muted); font-size: 0.85rem; padding: 20px 0;">Вы пока не добавили ни одного рецепта в избранное. Нажмите на ❤️ на карточке блюда!</li>`;
      return;
    }
    
    favRecipes.forEach(recipe => {
      const li = document.createElement("li");
      li.className = "shopping-item";
      li.style.cursor = "pointer";
      
      li.innerHTML = `
        <div class="shopping-item-left">
          <span>${recipe.emoji || '🍽️'}</span>
          <span style="font-weight:700;">${recipe.name}</span>
          <span class="cuisine-tag" style="margin-left: 10px;">${recipe.cuisine}</span>
        </div>
        <button class="delete-shopping-btn" data-id="${recipe.id}" aria-label="Удалить из избранного">✕</button>
      `;
      
      // Клик по названию открывает рецепт
      li.addEventListener("click", (e) => {
        if (!e.target.classList.contains("delete-shopping-btn")) {
          openCookingModal(recipe);
        }
      });
      
      // Клик по крестику удаляет из избранного
      li.querySelector(".delete-shopping-btn").addEventListener("click", (e) => {
        e.stopPropagation();
        toggleFavorite(recipe.id);
      });
      
      favoritesListUl.appendChild(li);
    });
  }

  // --- СПИСОК ПОКУПОК ---
  function renderShoppingList() {
    shoppingListUl.innerHTML = "";
    
    if (shoppingList.length === 0) {
      shoppingListUl.innerHTML = `<li style="text-align: center; color: var(--text-muted); font-size: 0.85rem; padding: 20px 0;">Ваш список покупок пуст. Добавляйте недостающие продукты из карточек рецептов!</li>`;
      return;
    }
    
    shoppingList.forEach((item, index) => {
      const li = document.createElement("li");
      li.className = `shopping-item${item.checked ? ' checked' : ''}`;
      
      li.innerHTML = `
        <div class="shopping-item-left">
          <input type="checkbox" id="shop-chk-${index}" ${item.checked ? 'checked' : ''}>
          <span>${item.name} (${item.amount} ${item.unit})</span>
        </div>
        <button class="delete-shopping-btn" aria-label="Удалить из списка покупок">✕</button>
      `;
      
      const chk = li.querySelector("input");
      chk.addEventListener("change", () => {
        shoppingList[index].checked = chk.checked;
        saveState("chef_shopping_list", shoppingList);
        li.classList.toggle("checked", chk.checked);
      });
      
      const delBtn = li.querySelector(".delete-shopping-btn");
      delBtn.addEventListener("click", () => {
        shoppingList.splice(index, 1);
        saveState("chef_shopping_list", shoppingList);
        renderShoppingList();
        showToast("Удалено из списка покупок", "info");
      });
      
      shoppingListUl.appendChild(li);
    });
  }

  // Добавление недостающего ингредиента в список покупок
  function addIngredientToShoppingList(name, amount, unit) {
    const clean = name.trim().toLowerCase();
    
    // Проверяем, есть ли уже такой
    const existing = shoppingList.find(i => i.name.toLowerCase().trim() === clean);
    
    if (existing) {
      showToast("Этот продукт уже в списке покупок!", "warning");
      return;
    }
    
    shoppingList.push({
      name: name,
      amount: amount,
      unit: unit,
      checked: false
    });
    
    saveState("chef_shopping_list", shoppingList);
    renderShoppingList();
    showToast(`В список покупок: ${name}`, "success");
  }

  // Очистка списка покупок
  clearShoppingBtn.addEventListener("click", () => {
    if (shoppingList.length === 0) return;
    if (confirm("Очистить весь список покупок?")) {
      shoppingList = [];
      saveState("chef_shopping_list", []);
      renderShoppingList();
      showToast("Список покупок очищен", "info");
    }
  });

  // Скопировать в буфер
  copyShoppingBtn.addEventListener("click", () => {
    if (shoppingList.length === 0) {
      showToast("Список покупок пуст для копирования", "warning");
      return;
    }
    
    const text = shoppingList
      .map(i => `${i.checked ? '[x]' : '[ ]'} ${i.name} — ${i.amount} ${i.unit}`)
      .join("\n");
      
    navigator.clipboard.writeText("Список покупок от Шеф-Холодильника:\n" + text)
      .then(() => {
        showToast("Список покупок скопирован в буфер обмена!", "success");
      })
      .catch(() => {
        showToast("Не удалось скопировать список.", "error");
      });
  });

  // --- МОДАЛЬНОЕ ОКНО COOKING MODE (ШАГ ЗА ШАГОМ) ---
  function openCookingModal(recipe) {
    activeCookingRecipe = recipe;
    cookingPortions = recipe.servings || 2;
    completedSteps.clear();
    
    // Сбрасываем старые таймеры готовки
    clearAllTimers();
    
    modalPortionsCount.textContent = cookingPortions;
    
    // Заполняем Шапку модалки
    modalHero.innerHTML = `
      <div class="modal-title-row">
        <span class="modal-emoji">${recipe.emoji || '🍳'}</span>
        <div class="modal-title-wrapper">
          <h2>${recipe.name}</h2>
          <span class="cuisine-tag" style="margin-top: 4px; display: inline-block;">${recipe.cuisine} кухня</span>
        </div>
      </div>
      <p class="modal-description">${recipe.description || 'Вкуснейшее кулинарное блюдо, приготовленное своими руками.'}</p>
      <div class="modal-meta-row">
        <div class="modal-meta-item">🕒 ${recipe.time} минут</div>
        <div class="modal-meta-item">📊 Сложность: ${recipe.difficulty}</div>
        <div class="modal-meta-item">🍽️ Категория: ${recipe.category}</div>
      </div>
    `;

    renderModalIngredients();
    renderModalSteps();
    updateStepsProgress();

    cookingModal.classList.add("open");
    document.body.style.overflow = "hidden"; // Лочим скролл страницы
  }

  // Закрытие модалки
  function closeCookingModal() {
    cookingModal.classList.remove("open");
    document.body.style.overflow = "";
    clearAllTimers();
    activeCookingRecipe = null;
  }

  closeCookingModalBtn.addEventListener("click", closeCookingModal);
  
  cookingModal.addEventListener("click", (e) => {
    if (e.target === cookingModal) {
      closeCookingModal();
    }
  });

  // Логика расчета порций
  portionMinusBtn.addEventListener("click", () => {
    if (cookingPortions > 1) {
      cookingPortions--;
      modalPortionsCount.textContent = cookingPortions;
      renderModalIngredients();
    }
  });

  portionPlusBtn.addEventListener("click", () => {
    cookingPortions++;
    modalPortionsCount.textContent = cookingPortions;
    renderModalIngredients();
  });

  // Отрисовка ингредиентов в модалке с пересчетом пропорций
  function renderModalIngredients() {
    modalIngredientsList.innerHTML = "";
    if (!activeCookingRecipe) return;
    
    const baseServings = activeCookingRecipe.servings || 2;
    const ratio = cookingPortions / baseServings;
    
    activeCookingRecipe.ingredients.forEach((ing) => {
      const calculatedAmount = Math.round(ing.amount * ratio * 10) / 10;
      
      const item = document.createElement("label");
      const hasIt = ing.basic || isIngredientMatched(ing.name, userIngredients);
      
      item.className = `ingredient-check-item ${hasIt ? 'owned' : 'missing'}`;
      
      // Определяем нужно ли выводить кнопку добавления в корзину покупок
      const shopBtnHTML = (!hasIt) 
        ? `<button type="button" class="add-to-shop-btn" style="background:transparent; border:none; color:var(--danger); cursor:pointer; font-size:1rem; margin-left:auto;" title="Добавить в список покупок">🛒</button>` 
        : "";

      item.innerHTML = `
        <input type="checkbox">
        <span>${ing.name} — <strong>${calculatedAmount}</strong> ${ing.unit}</span>
        ${shopBtnHTML}
      `;
      
      // Чекбокс подготовки
      const chk = item.querySelector("input");
      chk.addEventListener("change", () => {
        item.classList.toggle("checked", chk.checked);
      });
      
      // Добавить в корзину
      if (!hasIt) {
        item.querySelector(".add-to-shop-btn").addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          addIngredientToShoppingList(ing.name, calculatedAmount, ing.unit);
        });
      }
      
      modalIngredientsList.appendChild(item);
    });
  }

  // Отрисовка шагов готовки в модалке
  function renderModalSteps() {
    modalStepsList.innerHTML = "";
    if (!activeCookingRecipe) return;
    
    activeCookingRecipe.steps.forEach((step, index) => {
      const stepCard = document.createElement("div");
      stepCard.className = "step-card";
      stepCard.setAttribute("data-index", index);
      
      let timerHTML = "";
      // Проверяем наличие таймера у шага
      if (step.timer && step.timer > 0) {
        timerHTML = `
          <div class="timer-container" id="timer-box-${index}">
            <span class="timer-icon">⏳</span>
            <span class="timer-time" id="timer-val-${index}">${formatTimerTime(step.timer)}</span>
            <button class="timer-btn" id="timer-btn-${index}">▶</button>
            <button class="timer-btn" id="timer-reset-${index}" style="background:var(--border-color); color:var(--text-main); display:none;">↺</button>
          </div>
        `;
      }

      stepCard.innerHTML = `
        <div class="step-number">${index + 1}</div>
        <div class="step-text-content">
          <p class="step-text">${step.text}</p>
          ${timerHTML}
        </div>
      `;
      
      // Клик по карточке шага отмечает его завершенным
      stepCard.addEventListener("click", (e) => {
        // Исключаем клики по кнопкам таймера
        if (e.target.closest(".timer-container")) return;
        
        toggleStepCompleted(index, stepCard);
      });
      
      // Привязываем логику таймера, если он есть
      if (step.timer && step.timer > 0) {
        // Устанавливаем начальное оставшееся время
        timerTimes[index] = step.timer;
        
        setTimeout(() => {
          const playBtn = document.getElementById(`timer-btn-${index}`);
          const resetBtn = document.getElementById(`timer-reset-${index}`);
          
          playBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            toggleTimer(index);
          });
          
          resetBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            resetTimer(index, step.timer);
          });
        }, 0);
      }
      
      modalStepsList.appendChild(stepCard);
    });
  }

  // Завершение или возврат шага готовки
  function toggleStepCompleted(index, stepCard) {
    if (completedSteps.has(index)) {
      completedSteps.delete(index);
      stepCard.classList.remove("completed");
      stepCard.classList.add("active");
    } else {
      completedSteps.add(index);
      stepCard.classList.add("completed");
      stepCard.classList.remove("active");
      
      // Прикольный аудио-клик в наушники
      playClickSound();
    }
    
    updateStepsProgress();
  }

  // Обновление прогресс-бара шагов готовки
  function updateStepsProgress() {
    if (!activeCookingRecipe) return;
    
    const total = activeCookingRecipe.steps.length;
    const completed = completedSteps.size;
    
    const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);
    cookingProgressFill.style.width = `${percentage}%`;
    
    // Если все шаги завершены, показываем кнопку триумфального финиша!
    if (completed === total && total > 0) {
      finishCookingBtn.style.display = "flex";
    } else {
      finishCookingBtn.style.display = "none";
    }
  }

  // Кнопка полного финиша (Конфетти!)
  finishCookingBtn.addEventListener("click", () => {
    // Закрываем модалку готовки
    closeCookingModal();
    
    // Запускаем взрывной салют конфетти!
    triggerCanvasConfetti();
    
    showToast("Ура! Вы приготовили шедевр кулинарии! Приятного аппетита! 🍽️🎉", "success");
  });

  // --- ЛОГИКА ТАЙМЕРОВ ГОТОВКИ ---
  function formatTimerTime(totalSeconds) {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  function toggleTimer(stepIndex) {
    const intervalId = timerIntervals[stepIndex];
    const playBtn = document.getElementById(`timer-btn-${stepIndex}`);
    const resetBtn = document.getElementById(`timer-reset-${stepIndex}`);
    const timerBox = document.getElementById(`timer-box-${stepIndex}`);
    
    if (intervalId) {
      // Пауза таймера
      clearInterval(intervalId);
      delete timerIntervals[stepIndex];
      playBtn.textContent = "▶";
      timerBox.classList.remove("running");
      showToast("Таймер поставлен на паузу", "info");
    } else {
      // Старт таймера
      playBtn.textContent = "⏸";
      resetBtn.style.display = "block";
      timerBox.classList.add("running");
      
      timerIntervals[stepIndex] = setInterval(() => {
        timerTimes[stepIndex]--;
        
        const timeVal = document.getElementById(`timer-val-${stepIndex}`);
        if (timeVal) {
          timeVal.textContent = formatTimerTime(timerTimes[stepIndex]);
        }
        
        if (timerTimes[stepIndex] <= 0) {
          // Таймер завершился!
          clearInterval(timerIntervals[stepIndex]);
          delete timerIntervals[stepIndex];
          
          playBtn.textContent = "▶";
          playBtn.style.display = "none";
          timerBox.classList.remove("running");
          timerBox.style.borderColor = "var(--danger)";
          
          // Проигрываем звуковой сигнал!
          playSynthesizedAlarm();
          
          showToast(`Шеф! Время шага ${stepIndex + 1} вышло! 🚨`, "warning");
        }
      }, 1000);
      
      showToast("Таймер запущен", "success");
    }
  }

  function resetTimer(stepIndex, originalDuration) {
    const intervalId = timerIntervals[stepIndex];
    if (intervalId) {
      clearInterval(intervalId);
      delete timerIntervals[stepIndex];
    }
    
    timerTimes[stepIndex] = originalDuration;
    
    const timeVal = document.getElementById(`timer-val-${stepIndex}`);
    const playBtn = document.getElementById(`timer-btn-${stepIndex}`);
    const resetBtn = document.getElementById(`timer-reset-${stepIndex}`);
    const timerBox = document.getElementById(`timer-box-${stepIndex}`);
    
    if (timeVal) timeVal.textContent = formatTimerTime(originalDuration);
    playBtn.textContent = "▶";
    playBtn.style.display = "block";
    resetBtn.style.display = "none";
    timerBox.classList.remove("running");
    timerBox.style.borderColor = "var(--border-color)";
  }

  function clearAllTimers() {
    Object.values(timerIntervals).forEach(id => clearInterval(id));
    timerIntervals = {};
    timerTimes = {};
  }

  // --- ЗВУКОВОЙ СИНТЕЗАТОР (WEB AUDIO API) ---
  // Проигрывание писка при чекании шага
  function playClickSound() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = "sine";
      osc.frequency.setValueAtTime(600, ctx.currentTime); // Более мягкий звук
      
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.start();
      osc.stop(ctx.currentTime + 0.1);
    } catch (e) {
      console.log("Web Audio API блокирован браузером до первого клика");
    }
  }

  // Сигнал будильника таймера (пищит 3 раза)
  function playSynthesizedAlarm() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      
      const ctx = new AudioCtx();
      let startTime = ctx.currentTime;
      
      for (let i = 0; i < 3; i++) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        
        osc.type = "triangle";
        osc.frequency.setValueAtTime(880, startTime + i * 0.4); // Нота Ля
        
        gain.gain.setValueAtTime(0.15, startTime + i * 0.4);
        gain.gain.setValueAtTime(0.15, startTime + i * 0.4 + 0.2);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + i * 0.4 + 0.25);
        
        osc.connect(gain);
        gain.connect(ctx.destination);
        
        osc.start(startTime + i * 0.4);
        osc.stop(startTime + i * 0.4 + 0.25);
      }
    } catch (e) {
      console.log("Ошибка аудио-синтезатора.");
    }
  }

  // --- ТОСТ-УВЕДОМЛЕНИЯ ---
  function showToast(text, type = "success") {
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    
    let emoji = "✅";
    if (type === "info") emoji = "ℹ️";
    if (type === "warning") emoji = "⚠️";
    if (type === "error") emoji = "🚨";
    
    toast.innerHTML = `<span>${emoji}</span><span>${text}</span>`;
    toastContainer.appendChild(toast);
    
    // Плавное исчезновение через 4 секунды
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "scale(0.9)";
      toast.style.transition = "all 0.3s ease";
      setTimeout(() => {
        toast.remove();
      }, 300);
    }, 4000);
  }

  // --- МОДАЛЬНОЕ ОКНО СОЗДАНИЯ СВОЕГО РЕЦЕПТА ---
  openCustomModalBtn.addEventListener("click", () => {
    customRecipeModal.classList.add("open");
    document.body.style.overflow = "hidden";
  });

  function closeCustomModal() {
    customRecipeModal.classList.remove("open");
    document.body.style.overflow = "";
    customRecipeForm.reset();
    resetFormDynamicContainers();
  }

  closeCustomModalBtn.addEventListener("click", closeCustomModal);
  cancelRecipeBtn.addEventListener("click", closeCustomModal);
  customRecipeModal.addEventListener("click", (e) => {
    if (e.target === customRecipeModal) {
      closeCustomModal();
    }
  });

  function resetFormDynamicContainers() {
    formIngredientsContainer.innerHTML = `
      <div class="form-dynamic-row">
        <input type="text" placeholder="Ингредиент (например: сыр)" class="form-ing-name" required>
        <input type="number" placeholder="Кол-во" class="form-ing-amount" step="any" min="0.1" required>
        <select class="form-ing-unit">
          <option value="г">г</option>
          <option value="мл">мл</option>
          <option value="шт">шт</option>
          <option value="ст. л.">ст. л.</option>
          <option value="ч. л.">ч. л.</option>
          <option value="зубчик">зубчик</option>
          <option value="щепотка">щепотка</option>
        </select>
        <label style="display:flex; align-items:center; gap:4px; font-size:0.75rem; font-weight:600; cursor:pointer;" title="Базовый продукт (вода, соль, сахар), не будет требоваться от пользователя при поиске">
          <input type="checkbox" class="form-ing-basic"> Баз.
        </label>
        <button type="button" class="remove-row-btn" tabindex="-1">✕</button>
      </div>
    `;
    
    formStepsContainer.innerHTML = `
      <div class="form-dynamic-row" style="align-items: flex-start;">
        <span class="step-num-badge" style="background:var(--border-color); color:var(--text-muted); width:28px; height:28px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-weight:800; font-size:0.8rem; margin-top:6px;">1</span>
        <textarea placeholder="Опишите шаг приготовления..." class="form-step-text" rows="2" style="flex:1;" required></textarea>
        <input type="number" placeholder="Таймер (сек)" class="form-step-timer" min="5" style="max-width:100px;" title="Опционально: время таймера в секундах (например, 600 сек = 10 минут)">
        <button type="button" class="remove-row-btn" style="margin-top:6px;" tabindex="-1">✕</button>
      </div>
    `;
    
    bindFormRemoveEvents();
  }

  // Динамические строки ингредиентов формы
  addIngRowBtn.addEventListener("click", () => {
    const row = document.createElement("div");
    row.className = "form-dynamic-row";
    row.innerHTML = `
      <input type="text" placeholder="Ингредиент (например: молоко)" class="form-ing-name" required>
      <input type="number" placeholder="Кол-во" class="form-ing-amount" step="any" min="0.1" required>
      <select class="form-ing-unit">
        <option value="г">г</option>
        <option value="мл">мл</option>
        <option value="шт">шт</option>
        <option value="ст. л.">ст. л.</option>
        <option value="ч. л.">ч. л.</option>
        <option value="зубчик">зубчик</option>
        <option value="щепотка">щепотка</option>
      </select>
      <label style="display:flex; align-items:center; gap:4px; font-size:0.75rem; font-weight:600; cursor:pointer;">
        <input type="checkbox" class="form-ing-basic"> Баз.
      </label>
      <button type="button" class="remove-row-btn" tabindex="-1">✕</button>
    `;
    
    formIngredientsContainer.appendChild(row);
    bindFormRemoveEvents();
  });

  // Динамические строки шагов формы
  addStepRowBtn.addEventListener("click", () => {
    const count = formStepsContainer.querySelectorAll(".form-dynamic-row").length + 1;
    const row = document.createElement("div");
    row.className = "form-dynamic-row";
    row.style.alignItems = "flex-start";
    row.innerHTML = `
      <span class="step-num-badge" style="background:var(--border-color); color:var(--text-muted); width:28px; height:28px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-weight:800; font-size:0.8rem; margin-top:6px;">${count}</span>
      <textarea placeholder="Опишите шаг приготовления..." class="form-step-text" rows="2" style="flex:1;" required></textarea>
      <input type="number" placeholder="Таймер (сек)" class="form-step-timer" min="5" style="max-width:100px;">
      <button type="button" class="remove-row-btn" style="margin-top:6px;" tabindex="-1">✕</button>
    `;
    
    formStepsContainer.appendChild(row);
    bindFormRemoveEvents();
  });

  // Удаление строк из формы
  function bindFormRemoveEvents() {
    const delBtns = document.querySelectorAll(".form-dynamic-list .remove-row-btn");
    delBtns.forEach(btn => {
      btn.onclick = (e) => {
        const row = e.target.closest(".form-dynamic-row");
        const container = row.parentElement;
        
        // Ограничение: не удалять единственную строку
        if (container.querySelectorAll(".form-dynamic-row").length > 1) {
          row.remove();
          
          // Пересчитываем номера шагов
          if (container.id === "form-steps-container") {
            container.querySelectorAll(".form-dynamic-row").forEach((r, idx) => {
              r.querySelector(".step-num-badge").textContent = idx + 1;
            });
          }
        } else {
          showToast("Нельзя удалить последнюю строчку!", "warning");
        }
      };
    });
  }

  // Первичный биндинг
  bindFormRemoveEvents();

  // Отправка формы создания рецепта
  customRecipeForm.addEventListener("submit", (e) => {
    e.preventDefault();
    
    const name = document.getElementById("recipe-name").value.trim();
    const emoji = document.getElementById("recipe-emoji").value;
    const category = document.getElementById("recipe-category").value;
    const cuisine = document.getElementById("recipe-cuisine").value;
    const time = parseInt(document.getElementById("recipe-time").value);
    const portions = parseInt(document.getElementById("recipe-portions").value);
    const difficulty = document.getElementById("recipe-difficulty").value;
    const desc = document.getElementById("recipe-desc").value.trim();
    
    // Сбор ингредиентов
    const ingredients = [];
    const ingRows = formIngredientsContainer.querySelectorAll(".form-dynamic-row");
    ingRows.forEach(row => {
      const ingName = row.querySelector(".form-ing-name").value.trim().toLowerCase();
      const amount = parseFloat(row.querySelector(".form-ing-amount").value);
      const unit = row.querySelector(".form-ing-unit").value;
      const isBasic = row.querySelector(".form-ing-basic").checked;
      
      ingredients.push({
        name: ingName,
        amount: amount,
        unit: unit,
        basic: isBasic
      });
    });

    // Сбор шагов
    const steps = [];
    const stepRows = formStepsContainer.querySelectorAll(".form-dynamic-row");
    stepRows.forEach(row => {
      const stepText = row.querySelector(".form-step-text").value.trim();
      const timerVal = row.querySelector(".form-step-timer").value;
      const stepTimer = timerVal ? parseInt(timerVal) : null;
      
      steps.push({
        text: stepText,
        timer: stepTimer
      });
    });

    // Создаем объект рецепта
    const newRecipe = {
      id: "custom_" + Date.now(),
      name: name,
      emoji: emoji,
      category: category,
      cuisine: cuisine,
      time: time,
      servings: portions,
      difficulty: difficulty,
      description: desc,
      ingredients: ingredients,
      steps: steps
    };

    customRecipes.push(newRecipe);
    saveState("chef_custom_recipes", customRecipes);
    
    // Обновляем данные
    assembleAllRecipes();
    setupAutocompleteSuggestions();
    
    closeCustomModal();
    showToast(`Ваш рецепт "${name}" успешно создан!`, "success");
    
    // Запускаем перерасчет
    filterAndRenderRecipes();
  });

  // --- КРАСИВОЕ КОНФЕТТИ (CANVAS CONFETTI EFFECT) ---
  // Написание своего мини-движка конфетти на canvas (высочайшая производительность, без библиотек)
  function triggerCanvasConfetti() {
    const canvas = document.createElement("canvas");
    canvas.style.position = "fixed";
    canvas.style.top = "0";
    canvas.style.left = "0";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.pointerEvents = "none";
    canvas.style.zIndex = "3000";
    document.body.appendChild(canvas);
    
    const ctx = canvas.getContext("2d");
    let width = canvas.width = window.innerWidth;
    let height = canvas.height = window.innerHeight;
    
    window.addEventListener("resize", () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    });
    
    const colors = ["#10b981", "#6366f1", "#fbbf24", "#f87171", "#38bdf8", "#ec4899"];
    const particles = [];
    
    // Создаем частицы конфетти
    for (let i = 0; i < 150; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height - height, // Старт выше экрана
        r: Math.random() * 6 + 4,
        d: Math.random() * width,
        color: colors[Math.floor(Math.random() * colors.length)],
        tilt: Math.random() * 10 - 5,
        tiltAngleIncremental: Math.random() * 0.07 + 0.02,
        tiltAngle: 0,
        speed: Math.random() * 3 + 2
      });
    }
    
    let animationId;
    let opacity = 1.0;
    
    function draw() {
      ctx.clearRect(0, 0, width, height);
      ctx.globalAlpha = opacity;
      
      let elementsLeft = false;
      
      particles.forEach((p, idx) => {
        p.tiltAngle += p.tiltAngleIncremental;
        p.y += p.speed;
        p.x += Math.sin(p.tiltAngle) * 0.5;
        p.tilt = Math.sin(p.tiltAngle - idx/3) * 15;
        
        if (p.y < height) {
          elementsLeft = true;
        }
        
        ctx.beginPath();
        ctx.lineWidth = p.r;
        ctx.strokeStyle = p.color;
        ctx.moveTo(p.x + p.tilt + p.r / 2, p.y);
        ctx.lineTo(p.x + p.tilt, p.y + p.tilt + p.r / 2);
        ctx.stroke();
      });
      
      if (!elementsLeft) {
        cancelAnimationFrame(animationId);
        canvas.remove();
        return;
      }
      
      // Постепенно растворяем после 2 секунд
      if (opacity > 0.01) {
        opacity -= 0.005;
      } else {
        cancelAnimationFrame(animationId);
        canvas.remove();
        return;
      }
      
      animationId = requestAnimationFrame(draw);
    }
    
    draw();
  }

  // Запуск инициализации!
  init();
});
