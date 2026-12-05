<!-- A key of the keyboard, drawn as a small keycap, for a command's row or a line of text. After the catalogue of
     SIGMA-UI (MIT). -->
<template>
  <kbd class="kbd">
    <slot />
  </kbd>
</template>

<style scoped>
.kbd {
  display: inline-flex;
  min-width: 20px;
  height: 20px;
  align-items: center;
  justify-content: center;
  padding: 0 5px;
  border: 1px solid hsl(var(--line));
  border-bottom-width: 2px;
  border-radius: 5px;
  background: hsl(var(--input) / 70%);
  color: hsl(var(--muted));
  font-family: inherit;
  font-size: 0.72rem;
  font-weight: 600;
  white-space: nowrap;
}
</style>
