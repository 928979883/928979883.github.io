<script setup lang="ts">
import { ref, onMounted } from 'vue';

const current = ref('');
const items = [
  { label: '首页', href: '/', icon: 'M3 12l9-9 9 9v8a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z' },
  { label: '项目', href: '/projects/', icon: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z' },
  { label: '文章', href: '/blog/', icon: 'M4 5h16v2H4zM4 10h16v2H4zM4 15h11v2H4z' },
  { label: '关于', href: '/about/', icon: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 4a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm0 14a8 8 0 0 1-6-2.7c0-2 4-3 6-3s6 1 6 3A8 8 0 0 1 12 20z' },
];

onMounted(() => {
  const path = window.location.pathname;
  current.value = items.find((i) => i.href !== '/' && path.startsWith(i.href))?.href ?? '/';
});
</script>

<template>
  <nav class="tab-bar glass" aria-label="底部导航">
    <a
      v-for="item in items"
      :key="item.href"
      :href="item.href"
      class="tab tap-44"
      :aria-current="current === item.href ? 'page' : undefined"
    >
      <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
        <path :d="item.icon" />
      </svg>
      <span>{{ item.label }}</span>
    </a>
  </nav>
</template>

<style scoped>
.tab-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 100;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  padding-bottom: env(safe-area-inset-bottom, 0);
  border-radius: 0;
  border-left: 0;
  border-right: 0;
  border-bottom: 0;
}

.tab {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  min-height: 44px;
  color: var(--label-2);
  font-size: 0.6875rem;
  text-decoration: none;
}

.tab[aria-current='page'] { color: var(--accent-text); }

@media (min-width: 900px) {
  .tab-bar { display: none; }
}
</style>
