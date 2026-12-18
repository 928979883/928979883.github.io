<script setup lang="ts">
import { ref, onMounted } from 'vue';

interface SearchResult {
  url: string;
  meta: { title: string };
  excerpt: string;
}

type PagefindApi = {
  search: (q: string) => Promise<{ results: { data: () => Promise<SearchResult> }[] }>;
};

const query = ref('');
const results = ref<SearchResult[]>([]);
const searched = ref(false);
let timer: number | undefined;
let pagefind: PagefindApi | null = null;
let requestId = 0;

onMounted(async () => {
  // Variable URL prevents Vite from statically resolving this path at build time;
  // the browser loads pagefind.js as a module (it relies on import.meta).
  const url = '/pagefind/pagefind.js';
  try {
    const mod = await import(/* @vite-ignore */ url);
    pagefind = (mod.default ?? mod) as PagefindApi;
    await (pagefind as any).init?.();
  } catch {
    pagefind = null;
  }
  // The user may have typed before the module finished loading; the debounced
  // run() would have bailed out on a null pagefind, so re-run once it is ready.
  if (pagefind && query.value.trim()) run();
});

function onInput() {
  window.clearTimeout(timer);
  timer = window.setTimeout(run, 200);
}

async function run() {
  searched.value = true;
  const id = ++requestId;
  if (!pagefind || !query.value.trim()) {
    results.value = [];
    return;
  }
  try {
    const search = await pagefind.search(query.value.trim());
    const data = await Promise.all(search.results.slice(0, 8).map((r) => r.data()));
    if (id === requestId) results.value = data;
  } catch {
    if (id === requestId) results.value = [];
  }
}
</script>

<template>
  <div class="search">
    <label class="sr-only" for="site-search">搜索文章</label>
    <input
      id="site-search"
      v-model="query"
      @input="onInput"
      type="search"
      placeholder="搜索文章…"
      autocomplete="off"
    />
    <ul v-if="results.length" class="results">
      <li v-for="r in results" :key="r.url">
        <a :href="r.url">
          <strong v-html="r.meta.title"></strong>
          <span v-html="r.excerpt"></span>
        </a>
      </li>
    </ul>
    <p v-else-if="searched && query.trim()" class="empty">没有找到相关文章，换个关键词试试。</p>
  </div>
</template>

<style scoped>
.search { position: relative; margin-bottom: var(--space-6); }
input {
  width: 100%;
  min-height: 44px;
  padding: 0 var(--space-4);
  border-radius: var(--radius-sm);
  border: 1px solid var(--separator);
  background: var(--bg-cell);
  color: var(--label);
  font-size: var(--fs-body);
}
input::placeholder { color: var(--placeholder); }
.results {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  right: 0;
  z-index: 20;
  list-style: none;
  margin: 0;
  padding: var(--space-2);
  border-radius: var(--radius-md);
  background: var(--bg-cell);
  border: 1px solid var(--separator);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.12);
}
.results a { display: block; padding: var(--space-3); color: var(--label); }
.results a:hover { background: var(--fill-2); }
.results strong { display: block; margin-bottom: 2px; }
.results span { display: block; color: var(--label-2); font-size: var(--fs-footnote); }
.empty { margin: var(--space-3) 0 0; color: var(--label-2); font-size: var(--fs-footnote); }
</style>
