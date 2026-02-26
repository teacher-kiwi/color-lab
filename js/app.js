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

  // 퀴즈 상태 변수
  let quizLevel = null;
  let quizQuestions = [];
  let currentQuizIndex = 0;
  let quizSliderValues = {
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
    tabQuiz: document.getElementById("tab-quiz"),
    panelRecipes: document.getElementById("panel-recipes"),
    panelMixer: document.getElementById("panel-mixer"),
    panelQuiz: document.getElementById("panel-quiz"),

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

    // 퀴즈 섹션
    quizLevelButtons: document.querySelector(".quiz-level-buttons"),
    quizSubtitle: document.querySelector("#panel-quiz .quiz-subtitle"),
    quizGame: document.getElementById("quiz-game"),
    quizResultOverlay: document.getElementById("quiz-result-overlay"),
    quizProgress: document.getElementById("quiz-progress"),
    quizTargetChip: document.getElementById("quiz-target-chip"),
    quizTargetName: document.getElementById("quiz-target-name"),
    quizHint: document.getElementById("quiz-hint"),
    quizHintBtn: document.getElementById("quiz-hint-btn"),
    quizBackBtn: document.getElementById("quiz-back-btn"),
    quizSubmitBtn: document.getElementById("quiz-submit-btn"),
    quizResetBtn: document.getElementById("quiz-reset-btn"),
    quizRetryBtn: document.getElementById("quiz-retry-btn"),
    quizNextBtn: document.getElementById("quiz-next-btn"),
    quizScore: document.getElementById("quiz-score"),
    quizFeedback: document.getElementById("quiz-feedback"),
    quizResultTarget: document.getElementById("quiz-result-target"),
    quizResultMine: document.getElementById("quiz-result-mine"),
    quizClayBall: document.getElementById("quiz-clay-ball"),
    quizResultHint: document.getElementById("quiz-result-hint"),
    quizSliders: {
      red: document.getElementById("quiz-slider-red"),
      blue: document.getElementById("quiz-slider-blue"),
      yellow: document.getElementById("quiz-slider-yellow"),
      white: document.getElementById("quiz-slider-white"),
      black: document.getElementById("quiz-slider-black"),
    },
    quizValues: {
      red: document.getElementById("quiz-value-red"),
      blue: document.getElementById("quiz-value-blue"),
      yellow: document.getElementById("quiz-value-yellow"),
      white: document.getElementById("quiz-value-white"),
      black: document.getElementById("quiz-value-black"),
    },
    quizThumbValues: {
      red: document.getElementById("quiz-thumb-red"),
      blue: document.getElementById("quiz-thumb-blue"),
      yellow: document.getElementById("quiz-thumb-yellow"),
      white: document.getElementById("quiz-thumb-white"),
      black: document.getElementById("quiz-thumb-black"),
    },
  };

  // ========================================
  // 탭 네비게이션
  // ========================================
  function initTabs() {
    elements.tabRecipes.addEventListener("click", () => switchTab("recipes"));
    elements.tabMixer.addEventListener("click", () => switchTab("mixer"));
    elements.tabQuiz.addEventListener("click", () => switchTab("quiz"));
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
  // 퀴즈
  // ========================================
  function initQuiz() {
    // 난이도 선택 버튼
    document.querySelectorAll(".quiz-level-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        startQuiz(btn.dataset.level);
      });
    });

    // 뒤로가기 버튼
    elements.quizBackBtn.addEventListener("click", showQuizLevelSelect);

    // 힌트 토글
    elements.quizHintBtn.addEventListener("click", () => {
      elements.quizHintBtn.style.display = "none";
      elements.quizHint.classList.add("visible");
    });

    elements.quizHint.addEventListener("click", () => {
      elements.quizHint.classList.remove("visible");
      elements.quizHintBtn.style.display = "";
    });

    // 퀴즈 슬라이더 초기화
    Object.keys(elements.quizSliders).forEach((color) => {
      const slider = elements.quizSliders[color];
      const valueDisplay = elements.quizValues[color];
      const thumbValue = elements.quizThumbValues[color];
      const rgb = ColorMixer.getBaseRgb(color);

      updateThumbPosition(slider, thumbValue, 0);

      slider.addEventListener("input", () => {
        const value = parseInt(slider.value);
        quizSliderValues[color] = value;

        updateThumbPosition(slider, thumbValue, value);
        valueDisplay.innerHTML = generateDotsHtml(
          value,
          rgb.hex,
          color === "white",
        );

        updateQuizMixResult();
      });
    });

    // 퀴즈 슬라이더 색상 도트 설정
    document.querySelectorAll("#panel-quiz .color-dot").forEach((dot) => {
      const colorName = dot.classList[1];
      if (colorName) {
        const rgb = ColorMixer.getBaseRgb(colorName);
        dot.style.backgroundColor = rgb.hex;
      }
    });

    // 초기화 버튼
    elements.quizResetBtn.addEventListener("click", resetQuizSliders);

    // 제출 버튼
    elements.quizSubmitBtn.addEventListener("click", submitQuizAnswer);

    // 다시 풀기 버튼
    elements.quizRetryBtn.addEventListener("click", retryQuiz);

    // 다음 문제 버튼
    elements.quizNextBtn.addEventListener("click", nextQuizQuestion);
  }

  function showQuizLevelSelect() {
    elements.quizLevelButtons.style.display = "flex";
    elements.quizSubtitle.style.display = "block";
    elements.quizGame.style.display = "none";
    elements.quizResultOverlay.classList.remove("active");
  }

  function startQuiz(level) {
    quizLevel = level;
    quizQuestions = shuffleArray(RecipeManager.getQuizQuestions(level));
    currentQuizIndex = 0;

    elements.quizLevelButtons.style.display = "none";
    elements.quizSubtitle.style.display = "none";
    elements.quizGame.style.display = "block";

    showQuizQuestion();
  }

  function shuffleArray(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  function showQuizQuestion() {
    const question = quizQuestions[currentQuizIndex];

    // 진행 상황 업데이트
    elements.quizProgress.textContent = `${currentQuizIndex + 1} / ${quizQuestions.length}`;

    // 목표 색상 표시
    elements.quizTargetChip.style.backgroundColor = question.targetHex;
    elements.quizTargetName.textContent = question.targetColorName;
    elements.quizHint.textContent = `💡 ${question.hint}`;

    // 힌트 닫힌 상태로 리셋
    elements.quizHint.classList.remove("visible");
    elements.quizHintBtn.style.display = "";

    // 슬라이더 초기화
    resetQuizSliders();
  }

  function resetQuizSliders() {
    Object.keys(elements.quizSliders).forEach((color) => {
      const slider = elements.quizSliders[color];
      const thumbValue = elements.quizThumbValues[color];

      slider.value = 0;
      elements.quizValues[color].innerHTML = "";
      quizSliderValues[color] = 0;

      thumbValue.style.left = "calc(0% + 14px)";
      thumbValue.textContent = 0;
    });

    // 클레이 볼 초기화
    elements.quizClayBall.style.width = "0";
    elements.quizClayBall.style.height = "0";
    elements.quizClayBall.style.backgroundColor = "#CCCCCC";
    elements.quizResultHint.style.display = "block";
    elements.quizResultHint.textContent = "슬라이더를 움직여보세요!";

    // 제출 버튼 비활성화
    elements.quizSubmitBtn.disabled = true;
  }

  function updateQuizMixResult() {
    const totalValue = Object.values(quizSliderValues).reduce(
      (a, b) => a + b,
      0,
    );

    if (totalValue === 0) {
      elements.quizClayBall.style.width = "0";
      elements.quizClayBall.style.height = "0";
      elements.quizClayBall.style.backgroundColor = "#CCCCCC";
      elements.quizResultHint.style.display = "block";
      elements.quizResultHint.textContent = "슬라이더를 움직여보세요!";
      elements.quizSubmitBtn.disabled = true;
      return;
    }

    elements.quizResultHint.style.display = "none";
    elements.quizSubmitBtn.disabled = false;

    const result = ColorMixer.mix(quizSliderValues);
    const size =
      CLAY_MAX_SIZE * Math.pow(totalValue / MAX_SLIDER_TOTAL, 1 / 3);

    // 클레이 애니메이션
    elements.quizClayBall.classList.add("mixing");
    setTimeout(() => {
      elements.quizClayBall.classList.remove("mixing");
    }, 400);

    elements.quizClayBall.style.backgroundColor = result.rgb;
    elements.quizClayBall.style.width = `${size}px`;
    elements.quizClayBall.style.height = `${size}px`;
  }

  function submitQuizAnswer() {
    const question = quizQuestions[currentQuizIndex];
    const studentResult = ColorMixer.mix(quizSliderValues);
    const studentHex = studentResult.rgb;
    const targetHex = question.targetHex;

    // 유사도 기반 점수 계산 (소수점 버림)
    const rgb1 = ColorMixer.hexToRgb(studentHex);
    const rgb2 = ColorMixer.hexToRgb(targetHex);

    let score = 0;
    if (rgb1 && rgb2) {
      const distance = Math.sqrt(
        Math.pow(rgb1.r - rgb2.r, 2) +
          Math.pow(rgb1.g - rgb2.g, 2) +
          Math.pow(rgb1.b - rgb2.b, 2),
      );
      score = Math.floor(Math.max(0, 100 - (distance / 441) * 100));
    }

    showQuizResult(score, targetHex, studentHex);
  }

  function showQuizResult(score, targetHex, studentHex) {
    // 점수 표시
    let scoreEmoji = "";
    if (score >= 95) scoreEmoji = "🎉";
    else if (score >= 80) scoreEmoji = "👏";
    else if (score >= 60) scoreEmoji = "💪";
    else scoreEmoji = "🤔";

    elements.quizScore.textContent = `${scoreEmoji} ${score}점!`;

    // 색상 비교 표시
    elements.quizResultTarget.style.backgroundColor = targetHex;
    elements.quizResultMine.style.backgroundColor = studentHex;

    // 피드백 메시지
    let feedback = "";
    if (score >= 95) {
      feedback = "완벽해요! 정말 똑같은 색을 만들었어요!";
    } else if (score >= 80) {
      feedback = "거의 다 왔어요! 아주 조금만 더 조절해볼까요?";
    } else if (score >= 60) {
      feedback = "꽤 비슷해요! 힌트를 보고 다시 도전해보세요.";
    } else {
      feedback = "색깔이 많이 달라요. 힌트를 잘 읽어보세요!";
    }
    elements.quizFeedback.textContent = feedback;

    // 마지막 문제 여부에 따라 버튼 텍스트 변경
    const isLastQuestion = currentQuizIndex >= quizQuestions.length - 1;
    elements.quizNextBtn.textContent = isLastQuestion
      ? "🏠 난이도 선택"
      : "다음 문제 ➡️";

    // 오버레이 표시
    elements.quizResultOverlay.classList.add("active");
  }

  function retryQuiz() {
    elements.quizResultOverlay.classList.remove("active");
    resetQuizSliders();
  }

  function nextQuizQuestion() {
    elements.quizResultOverlay.classList.remove("active");

    if (currentQuizIndex >= quizQuestions.length - 1) {
      // 마지막 문제 - 난이도 선택으로 돌아감
      showQuizLevelSelect();
    } else {
      currentQuizIndex++;
      showQuizQuestion();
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
    initQuiz();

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
