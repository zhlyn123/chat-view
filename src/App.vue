<script setup>
</script>

<template>
    <RouterView></RouterView>
</template>

<style>
:root {
  --theme-start: #18a271;
  --theme-middle: #66d4bd;
  --theme-end: #b4fff6;
  --theme-page: linear-gradient(135deg, #18a27120, #f8fafc 42%, #b4fff633);
  --theme-glass: linear-gradient(180deg, #b4fff658, rgba(255, 255, 255, 0.74));
  --theme-bubble: linear-gradient(135deg, #18a271, #66d4bd, #b4fff6);
  --theme-soft: #66d4bd24;
  --theme-shadow: #18a27142;
  --theme-border: #66d4bd8a;
}

html,
body,
#app {
  width: 100%;
  height: 100%;
  margin: 0;
  overflow: hidden;
}

* {
  box-sizing: border-box;
}
</style>
