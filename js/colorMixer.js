// 색깔 연구소 - CMYK 기반 색상 혼합 알고리즘
// 실제 클레이/안료 혼합을 시뮬레이션하기 위한 감산 혼합 구현

const ColorMixer = {
  // ========================================
  // 데이터 저장소
  // ========================================
  baseColors: {},
  config: {},

  // ========================================
  // 메인 로직
  // ========================================

  // 초기화: 색상 데이터 및 설정 로드
  init(baseColorsData, configData) {
    this.baseColors = baseColorsData;
    if (configData) {
      this.config = configData;
    }
  },

  // 기본 5색의 RGB 값 (CMYK에서 동적 계산)
  getBaseRgb(colorName) {
    if (!this.baseColors[colorName])
      return { r: 0, g: 0, b: 0, hex: "#000000" };

    const cmyk = this.baseColors[colorName].cmyk;
    const rgb = this.cmykToRgb(cmyk.c, cmyk.m, cmyk.y, cmyk.k);
    return {
      ...rgb,
      hex: this.rgbToHex(rgb.r, rgb.g, rgb.b),
    };
  },

  // 여러 색상을 비율에 따라 혼합
  mix(ratios) {
    const colors = Object.keys(ratios).filter((key) => ratios[key] > 0);

    if (colors.length === 0) {
      return { rgb: "#CCCCCC", r: 204, g: 204, b: 204 };
    }

    // 데이터가 로드되지 않았을 경우 방어 코드
    if (Object.keys(this.baseColors).length === 0) {
      console.warn("ColorMixer not initialized with base colors");
      return { rgb: "#CCCCCC", r: 204, g: 204, b: 204 };
    }

    // 총 비율 계산 (흰색 비율 계산을 위해 필요)
    const totalRatio = colors.reduce((sum, color) => sum + ratios[color], 0);

    // 가중치(양 * 착색력) 총합 계산
    let totalWeightedAmount = 0;
    colors.forEach((color) => {
      const strength = this.baseColors[color]
        ? this.baseColors[color].strength
        : 1;
      totalWeightedAmount += ratios[color] * strength;
    });

    if (totalWeightedAmount === 0) {
      return { rgb: "#CCCCCC", r: 204, g: 204, b: 204 };
    }

    // CMYK 가중 평균 계산
    let c = 0,
      m = 0,
      y = 0,
      k = 0;

    colors.forEach((color) => {
      if (!this.baseColors[color]) return;

      const strength = this.baseColors[color].strength;
      // 비율 = (양 * 착색력) / 총 가중치
      const weight = (ratios[color] * strength) / totalWeightedAmount;
      const cmyk = this.baseColors[color].cmyk;

      c += cmyk.c * weight;
      m += cmyk.m * weight;
      y += cmyk.y * weight;
      k += cmyk.k * weight;
    });

    // 클레이 특성: 검정색 누적 효과 (mixing makes colors darker)
    // 컬러 수가 많을수록 약간 탁해짐
    const muddinessBoost = Math.min(
      this.config.muddinessCap,
      colors.length * this.config.muddinessFactor,
    );
    k = Math.min(100, k + muddinessBoost);

    // 흰색 비율에 따른 밝기 조절
    const whiteRatio = (ratios.white || 0) / totalRatio;
    if (whiteRatio > 0) {
      // 흰색은 CMYK 값을 낮춰서 밝게 만듦
      const brightenFactor = whiteRatio * this.config.whiteBrightenFactor;
      c *= 1 - brightenFactor;
      m *= 1 - brightenFactor;
      y *= 1 - brightenFactor;
      k *= 1 - brightenFactor * this.config.whiteOffsetFactor; // 흰색이 검정을 완전히 상쇄하지는 않음
    }

    // CMYK to RGB 변환 (클레이 색감에 맞게 조정)
    const rgb = this.cmykToRgb(c, m, y, k);

    return {
      rgb: this.rgbToHex(rgb.r, rgb.g, rgb.b),
      r: rgb.r,
      g: rgb.g,
      b: rgb.b,
    };
  },

  // CMYK to RGB 변환 (클레이 색감에 맞게 조정)
  cmykToRgb(c, m, y, k) {
    // 0-100 범위를 0-1로 변환
    c = c / 100;
    m = m / 100;
    y = y / 100;
    k = k / 100;

    // 표준 CMYK to RGB 변환
    let r = 255 * (1 - c) * (1 - k);
    let g = 255 * (1 - m) * (1 - k);
    let b = 255 * (1 - y) * (1 - k);

    // 클레이 특성 반영: 약간 따뜻한 톤으로 조정
    const warmth = this.config.rgbWarmth;
    r = Math.min(255, r * warmth.r);
    g = Math.min(255, g * warmth.g);
    b = Math.min(255, b * warmth.b);

    return {
      r: Math.round(Math.max(0, Math.min(255, r))),
      g: Math.round(Math.max(0, Math.min(255, g))),
      b: Math.round(Math.max(0, Math.min(255, b))),
    };
  },

  // RGB to HEX 변환
  rgbToHex(r, g, b) {
    const toHex = (val) => {
      const hex = Math.round(val).toString(16);
      return hex.length === 1 ? "0" + hex : hex;
    };
    return "#" + toHex(r) + toHex(g) + toHex(b);
  },

  // HEX to RGB 변환
  hexToRgb(hex) {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result
      ? {
          r: parseInt(result[1], 16),
          g: parseInt(result[2], 16),
          b: parseInt(result[3], 16),
        }
      : null;
  },

  // 레시피의 비율을 기반으로 색상 계산
  calculateRecipeColor(recipe) {
    return this.mix(recipe.ratios).rgb;
  },

  // 두 색상의 유사도 계산 (0-100)
  colorSimilarity(hex1, hex2) {
    const rgb1 = this.hexToRgb(hex1);
    const rgb2 = this.hexToRgb(hex2);

    if (!rgb1 || !rgb2) return 0;

    const distance = Math.sqrt(
      Math.pow(rgb1.r - rgb2.r, 2) +
        Math.pow(rgb1.g - rgb2.g, 2) +
        Math.pow(rgb1.b - rgb2.b, 2),
    );

    // 최대 거리는 약 441 (흰색에서 검정까지)
    const similarity = 100 - (distance / 441) * 100;
    return Math.round(similarity);
  },
};
