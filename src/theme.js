export const THEME_PRESETS = [
  { id: "pine-ice", name: "绿松冰蓝", colors: ["#18a271", "#66d4bd", "#b4fff6"] },
  { id: "coral-rose", name: "珊瑚玫瑰雾", colors: ["#f1aea1", "#f5c3c3", "#fadae5"] },
  { id: "blue-mint", name: "浅蓝薄荷", colors: ["#8ac4e2", "#b5dbe5", "#d3eed9"] },
  { id: "rose-snow", name: "玫红雪白", colors: ["#ff3d58", "#ff9cab", "#f2f2f2"] },
  { id: "peacock", name: "薄荷孔雀绿", colors: ["#95ffc3", "#47dca7", "#00af83"] },
  { id: "deep-blue-pink", name: "深蓝柔粉", colors: ["#303d67", "#79799a", "#fddfdc"] },
  { id: "mist-green", name: "雾青浅绿", colors: ["#81bdb3", "#bdd9bd", "#ecf6cc"] },
  { id: "aqua-almond", name: "青绿奶杏", colors: ["#19beb8", "#88d3c6", "#fcdfc5"] },
  { id: "violet-gold", name: "夜紫橙金", colors: ["#302235", "#8c6553", "#fca731"] },
  { id: "neon-aqua", name: "荧光水绿", colors: ["#3afff2", "#31dcb9", "#26af84"] },
  { id: "mint-gold", name: "薄荷橙金", colors: ["#2ad4af", "#89d891", "#fcbd60"] },
  { id: "sky-cream", name: "天蓝奶黄", colors: ["#03a2cf", "#87cfc2", "#ffe6a0"] },
  { id: "deep-green", name: "深绿薄雾", colors: ["#047625", "#78bf77", "#e9ffc8"] },
  { id: "electric-blue", name: "电光蓝紫", colors: ["#00f6ff", "#2a8dde", "#18269e"] },
  { id: "mint-peacock", name: "薄荷孔雀绿 2", colors: ["#95ffc3", "#47dca7", "#00af83"] },
];

export const DEFAULT_THEME = THEME_PRESETS[0];

export function normalizeTheme(theme) {
  const colors = Array.isArray(theme?.colors) ? theme.colors.slice(0, 3) : [];
  while (colors.length < 3) colors.push(DEFAULT_THEME.colors[colors.length]);

  return {
    id: theme?.id || "custom",
    name: theme?.name || "自定义",
    colors,
  };
}

export function applyTheme(theme) {
  const nextTheme = normalizeTheme(theme);
  const [start, middle, end] = nextTheme.colors;
  const root = document.documentElement;

  root.style.setProperty("--theme-start", start);
  root.style.setProperty("--theme-middle", middle);
  root.style.setProperty("--theme-end", end);
  root.style.setProperty("--theme-page", `linear-gradient(135deg, ${start}20, #f8fafc 42%, ${end}33)`);
  root.style.setProperty("--theme-glass", `linear-gradient(180deg, ${end}58, rgba(255, 255, 255, 0.74))`);
  root.style.setProperty("--theme-bubble", `linear-gradient(135deg, ${start}, ${middle}, ${end})`);
  root.style.setProperty("--theme-soft", `${middle}24`);
  root.style.setProperty("--theme-shadow", `${start}42`);
  root.style.setProperty("--theme-border", `${middle}8a`);

  localStorage.setItem("chat-theme", JSON.stringify(nextTheme));
  return nextTheme;
}

export function loadSavedTheme() {
  try {
    const savedTheme = localStorage.getItem("chat-theme");
    return savedTheme ? normalizeTheme(JSON.parse(savedTheme)) : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}
