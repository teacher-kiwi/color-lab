// 색깔 연구소 - 레시피 데이터 로더
// JSON 파일에서 레시피를 불러오고 사용자 레시피를 localStorage로 관리

const RecipeManager = {
  // ========================================
  // 데이터 저장소
  // ========================================
  recipes: [],
  categories: {},
  baseColors: {},
  customRecipes: [],
  quizQuestions: [],
  quizCategories: {},

  // localStorage 키
  STORAGE_KEY: "colorLab_customRecipes",

  // ========================================
  // 메인 로직
  // ========================================

  // 초기화: JSON 파일 로드 + localStorage 로드
  async init() {
    try {
      // JSON 파일에서 기본 데이터 로드 (병렬 로드)
      const [recipesResponse, baseColorsResponse, configResponse, quizResponse] =
        await Promise.all([
          fetch("data/recipes.json"),
          fetch("data/baseColors.json"),
          fetch("data/mixingConfig.json"),
          fetch("data/quizQuestions.json"),
        ]);

      const recipesData = await recipesResponse.json();
      const baseColorsData = await baseColorsResponse.json();
      const configData = await configResponse.json();
      const quizData = await quizResponse.json();

      this.recipes = recipesData.recipes;
      this.categories = recipesData.categories;
      this.baseColors = baseColorsData;

      // ColorMixer 초기화 (설정 데이터 전달)
      ColorMixer.init(this.baseColors, configData);

      // 퀴즈 데이터 로드 및 targetHex 재계산
      this.quizCategories = quizData.categories;
      this.quizQuestions = quizData.questions.map((q) => {
        if (q.answerRecipe) {
          q.targetHex = ColorMixer.mix(q.answerRecipe).rgb;
        }
        return q;
      });

      // localStorage에서 사용자 레시피 로드
      this.loadCustomRecipes();

      return true;
    } catch (error) {
      console.error("레시피 로드 실패:", error);
      return false;
    }
  },

  // localStorage에서 사용자 레시피 로드
  loadCustomRecipes() {
    try {
      const saved = localStorage.getItem(this.STORAGE_KEY);
      if (saved) {
        this.customRecipes = JSON.parse(saved);
      }
    } catch (error) {
      console.error("사용자 레시피 로드 실패:", error);
      this.customRecipes = [];
    }
  },

  // 사용자 레시피 저장
  saveCustomRecipes() {
    try {
      localStorage.setItem(
        this.STORAGE_KEY,
        JSON.stringify(this.customRecipes),
      );
    } catch (error) {
      console.error("사용자 레시피 저장 실패:", error);
    }
  },

  // 새 사용자 레시피 추가
  addCustomRecipe(name, ratios, tip = "") {
    const recipe = {
      id: `custom-${Date.now()}`,
      name: name,
      category: "custom",
      ratios: { ...ratios },
      tip: tip || "내가 만든 특별한 색!",
    };

    this.customRecipes.push(recipe);
    this.saveCustomRecipes();

    return recipe;
  },

  // 사용자 레시피 삭제
  deleteCustomRecipe(id) {
    this.customRecipes = this.customRecipes.filter((r) => r.id !== id);
    this.saveCustomRecipes();
  },

  // 모든 레시피 가져오기 (기본 + 사용자)
  getAllRecipes() {
    return [...this.recipes, ...this.customRecipes];
  },

  // 카테고리별 레시피 가져오기
  getRecipesByCategory(category) {
    if (category === "all") {
      return this.getAllRecipes();
    } else if (category === "custom") {
      return this.customRecipes;
    } else {
      return this.recipes.filter((r) => r.category === category);
    }
  },

  // ID로 레시피 찾기
  getRecipeById(id) {
    return this.getAllRecipes().find((r) => r.id === id);
  },

  // 카테고리 정보 가져오기
  getCategories() {
    return this.categories;
  },

  // 퀴즈 문제 가져오기
  getQuizQuestions(level) {
    if (level) {
      return this.quizQuestions.filter((q) => q.level === level);
    }
    return this.quizQuestions;
  },

  // 퀴즈 카테고리 가져오기
  getQuizCategories() {
    return this.quizCategories;
  },

  // 기본 색상 정보 가져오기 (CMYK에서 동적 계산)
  getBaseColors() {
    // CMYK에서 색상을 동적으로 계산하여 반환
    const result = {};
    Object.keys(this.baseColors).forEach((colorName) => {
      const rgb = ColorMixer.getBaseRgb(colorName);
      result[colorName] = {
        name: this.baseColors[colorName].name,
        color: rgb.hex,
      };
    });
    return result;
  },
};
