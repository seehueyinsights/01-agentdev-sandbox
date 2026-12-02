import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import mermaid from 'astro-mermaid';

export default defineConfig({
  integrations: [
    mermaid(), // Must come before starlight so its markdown transform runs first.
    starlight({
      title: 'Weather Starter',
    }),
  ],
});
