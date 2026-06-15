<template>
  <div class="theme-picker" @click.stop>
    <button class="theme-trigger" type="button" @click="panelOpen = !panelOpen">
      主题
      <span class="active-swatch" :style="swatchStyle(activeTheme.colors)"></span>
    </button>

    <transition name="theme-panel">
      <section v-if="panelOpen" class="theme-panel">
        <div class="panel-head">
          <div>
            <p>主题颜色</p>
            <strong>{{ activeTheme.name }}</strong>
          </div>
          <button type="button" class="close-btn" @click="panelOpen = false">
            关闭
          </button>
        </div>

        <div class="custom-row">
          <label v-for="(_, index) in customColors" :key="index">
            <span>{{ colorLabels[index] }}</span>
            <input
              v-model="customColors[index]"
              type="color"
              @input="applyCustomTheme"
            />
          </label>
        </div>

        <div class="preset-grid">
          <button
            v-for="preset in THEME_PRESETS"
            :key="preset.id"
            type="button"
            class="preset-card"
            :class="{ selected: activeTheme.id === preset.id }"
            @click="selectTheme(preset)"
          >
            <span class="preset-preview" :style="swatchStyle(preset.colors)">
              <i
                v-for="color in preset.colors"
                :key="color"
                :style="{ background: color }"
              ></i>
            </span>
            <span>{{ preset.name }}</span>
          </button>
        </div>
      </section>
    </transition>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from "vue";
import {
  DEFAULT_THEME,
  THEME_PRESETS,
  applyTheme,
  loadSavedTheme,
  normalizeTheme,
} from "../theme";

const panelOpen = ref(false);
const activeTheme = ref(DEFAULT_THEME);
const customColors = ref([...DEFAULT_THEME.colors]);
const colorLabels = ["主色", "过渡", "亮色"];

const customTheme = computed(() => ({
  id: "custom",
  name: "自定义",
  colors: [...customColors.value],
}));

function swatchStyle(colors) {
  return {
    background: `linear-gradient(135deg, ${colors[0]}, ${colors[1]}, ${colors[2]})`,
  };
}

function selectTheme(theme) {
  activeTheme.value = applyTheme(theme);
  customColors.value = [...activeTheme.value.colors];
}

function applyCustomTheme() {
  activeTheme.value = applyTheme(customTheme.value);
}

onMounted(() => {
  activeTheme.value = applyTheme(normalizeTheme(loadSavedTheme()));
  customColors.value = [...activeTheme.value.colors];
});
</script>

<style scoped>
.theme-picker {
  position: fixed;
  top: 16px;
  right: 18px;
  z-index: 40;
}

.theme-trigger,
.close-btn,
.preset-card {
  font: inherit;
}

.theme-trigger {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  border: 1px solid rgba(255, 255, 255, 0.72);
  border-radius: 999px;
  padding: 9px 12px 9px 14px;
  color: #172033;
  background: rgba(255, 255, 255, 0.72);
  box-shadow: 0 14px 34px rgba(31, 41, 55, 0.14);
  backdrop-filter: blur(22px);
  cursor: pointer;
}

.active-swatch {
  width: 34px;
  height: 20px;
  border-radius: 999px;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.62);
}

.theme-panel {
  position: absolute;
  top: calc(100% + 10px);
  right: 0;
  width: min(390px, calc(100vw - 24px));
  max-height: min(620px, calc(100dvh - 80px));
  overflow-y: auto;
  border: 1px solid rgba(255, 255, 255, 0.7);
  border-radius: 20px;
  padding: 16px;
  color: #172033;
  background: rgba(255, 255, 255, 0.82);
  box-shadow: 0 26px 70px rgba(31, 41, 55, 0.2);
  backdrop-filter: blur(26px) saturate(1.35);
}

.panel-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
}

.panel-head p {
  margin: 0 0 3px;
  color: #7b8494;
  font-size: 12px;
}

.panel-head strong {
  font-size: 20px;
}

.close-btn {
  border: 0;
  border-radius: 999px;
  padding: 7px 11px;
  color: #475569;
  background: rgba(15, 23, 42, 0.07);
  cursor: pointer;
}

.custom-row {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  margin: 16px 0;
}

.custom-row label {
  display: grid;
  gap: 7px;
  color: #64748b;
  font-size: 12px;
}

.custom-row input {
  width: 100%;
  height: 44px;
  border: 0;
  border-radius: 13px;
  padding: 0;
  background: transparent;
  cursor: pointer;
}

.preset-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.preset-card {
  display: grid;
  gap: 8px;
  border: 1px solid rgba(148, 163, 184, 0.26);
  border-radius: 14px;
  padding: 10px;
  color: #1f2937;
  background: rgba(255, 255, 255, 0.56);
  text-align: left;
  cursor: pointer;
}

.preset-card.selected {
  border-color: var(--theme-middle, #66d4bd);
  box-shadow: 0 0 0 3px var(--theme-soft, rgba(102, 212, 189, 0.18));
}

.preset-preview {
  height: 42px;
  display: flex;
  align-items: end;
  gap: 6px;
  border-radius: 12px;
  padding: 7px;
}

.preset-preview i {
  flex: 1;
  height: 12px;
  border-radius: 999px;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.45);
}

.theme-panel-enter-active,
.theme-panel-leave-active {
  transition:
    opacity 0.16s ease,
    transform 0.16s ease;
}

.theme-panel-enter-from,
.theme-panel-leave-to {
  opacity: 0;
  transform: translateY(-8px) scale(0.98);
}

@media (max-width: 720px) {
  .theme-picker {
    top: 10px;
    right: 10px;
  }

  .theme-panel {
    width: calc(100vw - 20px);
  }
}
</style>
