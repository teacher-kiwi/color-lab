// 색깔 연구소 - 메인 앱 로직
// RecipeManager를 사용하여 JSON 레시피 및 사용자 레시피 관리

(function () {
  "use strict";

  // ========================================
  // 상태 변수
  // ========================================
  let currentTab = "recipes";
  let currentCategory = "all";
  let selectedRecipe = null;
  let sliderValues = {
    red: 0,
    blue: 0,
    yellow: 0,
    white: 0,
    black: 0,
  };

  // ========================================
  // 상수
  // ========================================
  const SWATCH_BASE_SIZE = 60;
  const PREVIEW_BASE_SIZE = 80;
  const CLAY_MAX_SIZE = 140;
  const MAX_SLIDER_TOTAL = 50;
  const BASE_RATIO = 10;

  // ========================================
  // 헬퍼 함수
  // ========================================

  // 슬라이더 썸 위치 업데이트
  function updateThumbPosition(slider, thumbValue, value) {
    const min = parseInt(slider.min);
    const max = parseInt(slider.max);
    const percent = ((value - min) / (max - min)) * 100;
    const offset = 14 - percent * 0.28;
    thumbValue.style.left = `calc(${percent}% + ${offset}px)`;
    thumbValue.textContent = value;
  }

  // 도트 HTML 생성
  function generateDotsHtml(count, hexColor, isWhite = false) {
    return Array(count)
      .fill(0)
      .map(
        () =>
          `<span class="slider-dot" style="background-color: ${hexColor}; ${isWhite ? "border: 1px solid #ccc;" : ""}"></span>`,
      )
      .join("");
  }

  // 클레이 크기 계산 (부피 비례)
  function calculateClaySize(totalRatio, baseSize) {
    return baseSize * Math.pow(totalRatio / BASE_RATIO, 1 / 3);
  }

  // ========================================
  // DOM 요소
  // ========================================
  const elements = {
    // 탭 네비게이션
    tabRecipes: document.getElementById("tab-recipes"),
    tabMixer: document.getElementById("tab-mixer"),
    panelRecipes: document.getElementById("panel-recipes"),
    panelMixer: document.getElementById("panel-mixer"),

    // 레시피 섹션
    categoryFilter: document.getElementById("category-filter"),
    colorGrid: document.getElementById("color-grid"),
    recipeDetail: document.getElementById("recipe-detail"),

    // 믹서 섹션
    sliders: {
      red: document.getElementById("slider-red"),
      blue: document.getElementById("slider-blue"),
      yellow: document.getElementById("slider-yellow"),
      white: document.getElementById("slider-white"),
      black: document.getElementById("slider-black"),
    },
    values: {
      red: document.getElementById("value-red"),
      blue: document.getElementById("value-blue"),
      yellow: document.getElementById("value-yellow"),
      white: document.getElementById("value-white"),
      black: document.getElementById("value-black"),
    },
    thumbValues: {
      red: document.getElementById("thumb-red"),
      blue: document.getElementById("thumb-blue"),
      yellow: document.getElementById("thumb-yellow"),
      white: document.getElementById("thumb-white"),
      black: document.getElementById("thumb-black"),
    },
    clayBall: document.getElementById("clay-ball"),
    totalAmount: document.getElementById("total-amount"),
    resultHint: document.getElementById("result-hint"),
    resetBtn: document.getElementById("reset-btn"),
    recipeNameInput: document.getElementById("recipe-name-input"),
    recipeTipInput: document.getElementById("recipe-tip-input"),
    saveRecipeBtn: document.getElementById("save-recipe-btn"),
  };

  // ========================================
  // 탭 네비게이션
  // ========================================
  function initTabs() {
    elements.tabRecipes.addEventListener("click", () => switchTab("recipes"));
    elements.tabMixer.addEventListener("click", () => switchTab("mixer"));
  }

  function switchTab(tab) {
    currentTab = tab;

    // 탭 버튼 상태 업데이트
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tab);
    });

    // 패널 전환
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("active", panel.id === `panel-${tab}`);
    });
  }

  // ========================================
  // 카테고리 필터
  // ========================================
  function renderCategoryFilters() {
    const categories = RecipeManager.getCategories();

    elements.categoryFilter.innerHTML = Object.entries(categories)
      .map(
        ([key, info]) => `
        <button class="filter-btn ${currentCategory === key ? "active" : ""}" data-category="${key}">
          ${info.icon} ${info.name}
        </button>
      `,
      )
      .join("");

    // 클릭 이벤트 등록
    elements.categoryFilter.querySelectorAll(".filter-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        currentCategory = btn.dataset.category;

        // 활성 상태 업데이트
        elements.categoryFilter
          .querySelectorAll(".filter-btn")
          .forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");

        // 그리드 다시 렌더링
        renderColorGrid(currentCategory);

        // 선택 초기화
        selectedRecipe = null;
        renderRecipePlaceholder();
      });
    });
  }

  // ========================================
  // 레시피 북
  // ========================================
  function renderColorGrid(category = "all") {
    const recipes = RecipeManager.getRecipesByCategory(category);
    const baseColors = RecipeManager.getBaseColors();

    if (recipes.length === 0) {
      elements.colorGrid.innerHTML = `
        <div class="empty-message">
          <span>📭</span>
          <p>${category === "custom" ? "저장된 레시피가 없어요.<br>내 맘대로 섞기에서 색을 만들어 저장해보세요!" : "레시피가 없습니다."}</p>
        </div>
      `;
      return;
    }

    elements.colorGrid.innerHTML = recipes
      .map((recipe) => {
        // 믹서와 동일한 알고리즘으로 색상 계산
        const calculatedColor = ColorMixer.mix(recipe.ratios).rgb;

        // 동적 크기 계산
        const totalRatio = Object.values(recipe.ratios).reduce(
          (a, b) => a + b,
          0,
        );
        const size = calculateClaySize(totalRatio, SWATCH_BASE_SIZE);

        return `
      <div class="color-item ${selectedRecipe?.id === recipe.id ? "selected" : ""}" 
           data-id="${recipe.id}">
        <div class="color-swatch" style="background-color: ${calculatedColor}; width: ${size}px; height: ${size}px;"></div>
        <span class="color-name">${recipe.name}</span>
      </div>
    `;
      })
      .join("");

    // 클릭 이벤트 등록
    elements.colorGrid.querySelectorAll(".color-item").forEach((item) => {
      item.addEventListener("click", () => {
        const recipe = RecipeManager.getRecipeById(item.dataset.id);
        if (recipe) {
          selectRecipe(recipe);
        }
      });
    });
  }

  function renderRecipePlaceholder() {
    elements.recipeDetail.innerHTML = `
      <div class="detail-placeholder">
        <span class="placeholder-icon">👆</span>
        <p>위에서 색상을 선택해보세요!</p>
      </div>
    `;
  }

  function selectRecipe(recipe) {
    selectedRecipe = recipe;

    // 그리드 선택 상태 업데이트
    elements.colorGrid.querySelectorAll(".color-item").forEach((item) => {
      item.classList.toggle("selected", item.dataset.id === recipe.id);
    });

    // 상세 패널 렌더링
    renderRecipeDetail(recipe);
  }

  function renderRecipeDetail(recipe) {
    const categories = RecipeManager.getCategories();
    const baseColors = RecipeManager.getBaseColors();
    const categoryInfo = categories[recipe.category];
    const totalRatio = Object.values(recipe.ratios).reduce((a, b) => a + b, 0);

    // 믹서와 동일한 알고리즘으로 색상 계산
    const calculatedColor = ColorMixer.mix(recipe.ratios).rgb;

    // 미리보기 동적 크기 계산
    const previewSize = calculateClaySize(totalRatio, PREVIEW_BASE_SIZE);

    // 비율 막대 HTML 생성
    const ratioColors = ["red", "blue", "yellow", "white", "black"];
    const ratioBarsHtml = ratioColors
      .filter((color) => recipe.ratios[color] > 0)
      .map((color) => {
        const ratio = recipe.ratios[color];
        const baseColor = baseColors[color];
        const dotsCount = Math.round(ratio);
        const dotsHtml = Array(dotsCount)
          .fill(0)
          .map(
            () =>
              `<span class="ratio-dot" style="background-color: ${baseColor.color}; ${color === "white" ? "border: 1px solid #ccc;" : ""}"></span>`,
          )
          .join("");

        return `
          <div class="ratio-bar-item">
            <span class="ratio-color-label">
              <span class="ratio-color-dot" style="background-color: ${baseColor.color}; ${color === "white" ? "border: 1px solid #ddd;" : ""}"></span>
              ${baseColor.name}
            </span>
            <span class="ratio-dots">${dotsHtml}</span>
            <span class="ratio-number">${dotsCount}</span>
          </div>
        `;
      })
      .join("");

    // 사용자 레시피인 경우 삭제 버튼 추가
    const deleteButtonHtml =
      recipe.category === "custom"
        ? `<button class="delete-recipe-btn" id="delete-recipe-btn">🗑️ 이 레시피 삭제</button>`
        : "";

    elements.recipeDetail.innerHTML = `
      <div class="recipe-content">
        <div class="recipe-header">
          <div class="recipe-preview" style="background-color: ${calculatedColor}; width: ${previewSize}px; height: ${previewSize}px;"></div>
          <div>
            <h2 class="recipe-title">${recipe.name}</h2>
            <span class="recipe-category">${categoryInfo.icon} ${categoryInfo.name}</span>
            <span class="recipe-amount" style="margin-left: 10px; font-size: 0.9rem; color: #666;">
              섞은 양: ${totalRatio}
            </span>
          </div>
        </div>
        
        <div class="ratio-bars">
          ${ratioBarsHtml}
        </div>
        
        <div class="recipe-tip">
          <span class="tip-icon">💡</span>
          <span class="tip-text">${recipe.tip}</span>
        </div>
        
        <button class="apply-recipe-btn" id="apply-recipe-btn">
          🧪 이 레시피로 섞어보기
        </button>
        
        ${deleteButtonHtml}
      </div>
    `;

    // 적용 버튼 클릭 이벤트
    document
      .getElementById("apply-recipe-btn")
      .addEventListener("click", () => {
        applyRecipeToMixer(recipe);
      });

    // 사용자 레시피 삭제 버튼 이벤트
    if (recipe.category === "custom") {
      document
        .getElementById("delete-recipe-btn")
        .addEventListener("click", () => {
          if (confirm(`'${recipe.name}' 레시피를 삭제할까요?`)) {
            RecipeManager.deleteCustomRecipe(recipe.id);
            selectedRecipe = null;
            renderColorGrid(currentCategory);
            renderRecipePlaceholder();
          }
        });
    }
  }

  // ========================================
  // 가상 혼합 실험실
  // ========================================
  function initMixer() {
    // CMYK 기반으로 색상 도트 색상 적용
    const colorDots = document.querySelectorAll(".color-dot");
    colorDots.forEach((dot) => {
      const colorName = dot.classList[1];
      const baseColors = RecipeManager.getBaseColors();
      if (colorName && baseColors[colorName]) {
        const rgb = ColorMixer.getBaseRgb(colorName);
        dot.style.backgroundColor = rgb.hex;
      }
    });

    // 슬라이더 초기화
    Object.keys(elements.sliders).forEach((color) => {
      const slider = elements.sliders[color];
      const valueDisplay = elements.values[color];
      const thumbValue = elements.thumbValues[color];
      const rgb = ColorMixer.getBaseRgb(color);

      // 썸 위치 초기화
      updateThumbPosition(slider, thumbValue, 0);

      slider.addEventListener("input", () => {
        const value = parseInt(slider.value);
        sliderValues[color] = value;

        // 썸 위치 업데이트
        updateThumbPosition(slider, thumbValue, value);

        // 도트 HTML 생성
        valueDisplay.innerHTML = generateDotsHtml(
          value,
          rgb.hex,
          color === "white",
        );

        updateMixResult();
      });
    });

    // 초기화 버튼
    elements.resetBtn.addEventListener("click", resetMixer);

    // 저장 버튼
    elements.saveRecipeBtn.addEventListener("click", saveCustomRecipe);
  }

  function updateMixResult() {
    const totalValue = Object.values(sliderValues).reduce((a, b) => a + b, 0);
    const baseColors = RecipeManager.getBaseColors();

    // 총량 표시 업데이트
    elements.totalAmount.textContent = totalValue;

    if (totalValue === 0) {
      elements.clayBall.style.width = "0";
      elements.clayBall.style.height = "0";
      elements.clayBall.style.backgroundColor = "#CCCCCC";
      elements.resultHint.style.display = "block";
      elements.resultHint.textContent = "슬라이더를 움직여보세요!";
      return;
    }

    // 혼합 시작 시 힌트 숨김
    elements.resultHint.style.display = "none";

    // 알고리즘으로 색상 혼합
    const result = ColorMixer.mix(sliderValues);

    // 클레이 크기 계산 (비 룬 기반)
    const size = CLAY_MAX_SIZE * Math.pow(totalValue / MAX_SLIDER_TOTAL, 1 / 3);

    // 클레이 애니메이션
    elements.clayBall.classList.add("mixing");
    setTimeout(() => {
      elements.clayBall.classList.remove("mixing");
    }, 400);

    // 색상 및 크기 업데이트
    elements.clayBall.style.backgroundColor = result.rgb;
    elements.clayBall.style.width = `${size}px`;
    elements.clayBall.style.height = `${size}px`;

    // 힌트 업데이트
    const colorNames = Object.keys(sliderValues)
      .filter((c) => sliderValues[c] > 0)
      .map((c) => baseColors[c].name);

    if (colorNames.length === 1) {
      elements.resultHint.textContent = `${colorNames[0]}만 사용 중`;
    } else {
      elements.resultHint.textContent = `${colorNames.join(" + ")} 혼합`;
    }
  }

  function applyRecipeToMixer(recipe) {
    // 레시피 비율을 슬라이더에 적용
    Object.keys(elements.sliders).forEach((color) => {
      const value = Math.round(recipe.ratios[color] || 0);
      const rgb = ColorMixer.getBaseRgb(color);
      const slider = elements.sliders[color];
      const thumbValue = elements.thumbValues[color];

      slider.value = value;
      sliderValues[color] = value;

      // 썸 위치 업데이트
      updateThumbPosition(slider, thumbValue, value);

      // 도트 HTML 생성
      elements.values[color].innerHTML = generateDotsHtml(
        value,
        rgb.hex,
        color === "white",
      );
    });

    // 믹서 탭으로 전환
    switchTab("mixer");

    // 결과 업데이트
    updateMixResult();
  }

  function resetMixer() {
    // 모든 슬라이더 초기화
    Object.keys(elements.sliders).forEach((color) => {
      const slider = elements.sliders[color];
      const thumbValue = elements.thumbValues[color];

      slider.value = 0;
      elements.values[color].innerHTML = ""; // Clear dots
      sliderValues[color] = 0;

      // 썸 위치 초기화
      thumbValue.style.left = `calc(0% + 14px)`;
      thumbValue.textContent = 0;
    });

    // 결과 초기화
    elements.clayBall.style.width = "0";
    elements.clayBall.style.height = "0";
    elements.clayBall.style.backgroundColor = "#CCCCCC";
    elements.totalAmount.textContent = "0";
    elements.resultHint.style.display = "block";
    elements.resultHint.textContent = "슬라이더를 움직여보세요!";

    // Clear inputs
    elements.recipeNameInput.value = "";
    elements.recipeTipInput.value = "";

    // Animate
    elements.clayBall.classList.add("mixing");
    setTimeout(() => {
      elements.clayBall.classList.remove("mixing");
    }, 400);
  }

  // ========================================
  // 나만의 레시피 저장
  // ========================================
  function saveCustomRecipe() {
    const name = elements.recipeNameInput.value.trim();
    const totalValue = Object.values(sliderValues).reduce((a, b) => a + b, 0);

    // 유효성 검사
    if (!name) {
      alert("색상 이름을 입력해주세요!");
      elements.recipeNameInput.focus();
      return;
    }

    if (totalValue === 0) {
      alert("클레이를 섞어야 저장할 수 있어요!");
      return;
    }

    // 0인 값 제외하여 저장
    const cleanRatios = {};
    Object.entries(sliderValues).forEach(([color, value]) => {
      if (value > 0) {
        cleanRatios[color] = value;
      }
    });

    // 팁 값 가져오기
    const tip = elements.recipeTipInput.value.trim() || "내가 만든 특별한 색!";

    // RecipeManager에 저장
    const newRecipe = RecipeManager.addCustomRecipe(name, cleanRatios, tip);

    // 입력 필드 초기화
    elements.recipeNameInput.value = "";
    elements.recipeTipInput.value = "";

    // 성공 메시지 표시
    alert(`'${name}' 레시피가 저장되었어요! 🎉`);

    // 카테고리 필터 새로고침
    renderCategoryFilters();

    // 레시피 탭으로 이동 및 '나의 레시피' 카테고리 선택
    switchTab("recipes");
    const customBtn = elements.categoryFilter.querySelector(
      '[data-category="custom"]',
    );
    if (customBtn) {
      customBtn.click();
    }
  }

  // ========================================
  // 초기화
  // ========================================
  async function init() {
    // JSON에서 레시피 로드
    const loaded = await RecipeManager.init();

    if (!loaded) {
      alert("레시피를 불러오는데 실패했습니다.");
      return;
    }

    // UI 초기화
    initTabs();
    renderCategoryFilters();
    renderColorGrid();
    initMixer();

    // 기본으로 첫 번째 레시피 선택
    const allRecipes = RecipeManager.getAllRecipes();
    if (allRecipes.length > 0) {
      selectRecipe(allRecipes[0]);
    }
  }

  // DOM 준비 완료 시 앱 시작
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
