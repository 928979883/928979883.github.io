<script setup lang="ts">
import { ref, onMounted } from 'vue';

const current = ref('');
const items = [
  { label: '首页', href: '/' },
  { label: '项目', href: '/projects/' },
  { label: '文章', href: '/blog/' },
  { label: '关于', href: '/about/' },
];

onMounted(() => {
  const path = window.location.pathname;
  current.value = items.find((i) => i.href !== '/' && path.startsWith(i.href))?.href ?? '/';
});
</script>

<template>
  <nav class="site-nav glass" aria-label="主导航">
    <a class="brand" href="/" aria-label="周煜的首页"><span class="brand-mark" aria-hidden="true"></span>周煜</a>
    <ul class="links">
      <li v-for="item in items" :key="item.href">
        <a
          :href="item.href"
          :aria-current="current === item.href ? 'page' : undefined"
          class="tap-44"
        >{{ item.label }}</a>
      </li>
    </ul>
  </nav>
</template>

<style scoped>
.site-nav {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  height: 56px;
  padding: 0 max(var(--space-5), calc((100vw - var(--content-max)) / 2));
  border-radius: 0;
  border-left: 0;
  border-right: 0;
  border-top: 0;
  border-bottom: 2px solid var(--label);
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--label);
  font-family: var(--font-mono);
  font-size: 1rem;
  font-weight: 700;
  letter-spacing: 0.08em;
}

.brand-mark {
  width: 10px;
  height: 10px;
  background: var(--signal);
  box-shadow: 3px 3px 0 var(--accent);
}

.links {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  list-style: none;
  margin: 0;
  padding: 0;
}

.links a {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 4px var(--space-3);
  min-width: 28px;
  min-height: 28px;
  border-radius: 0;
  color: var(--label-2);
  font-family: var(--font-mono);
  font-size: 0.8125rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  transition: color 160ms var(--ease);
}

.links a::after {
  content: '';
  position: absolute;
  left: var(--space-3);
  right: var(--space-3);
  bottom: 0;
  height: 2px;
  background: var(--label);
  transform: scaleX(0);
  transform-origin: left;
  transition: transform var(--m-out) var(--ease);
}

.links a[aria-current='page'] {
  color: var(--accent-text);
}

.links a[aria-current='page']::after {
  background: var(--accent-text);
  transform: scaleX(1);
}

.links a:hover {
  color: var(--label);
}

.links a:hover::after,
.links a:focus-visible::after {
  transform: scaleX(1);
}

@media (prefers-reduced-motion: reduce) {
  .links a::after {
    transition: none;
  }
}

@media (max-width: 899px) {
  .site-nav { display: none; }
}
</style>
