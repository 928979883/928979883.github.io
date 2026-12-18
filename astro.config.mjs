import { defineConfig } from 'astro/config';
import vue from '@astrojs/vue';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  output: 'static',
  site: 'https://zhouyu-blog.928979883.workers.dev',
  integrations: [vue(), sitemap()],
});
