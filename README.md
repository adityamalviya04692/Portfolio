# Aditya Malviya — Portfolio

Hand-crafted personal portfolio built from scratch with React, TypeScript, and Vite, showcasing my work as a Senior Data Engineer—including architecture case studies, experience, technical writing, and interactive visual sections. Every layout, color palette, scroll interaction, and asset in this site was curated specifically for my personal brand.

## Local development

```sh
npm ci
npm run dev
npm run build
npm run preview
```

Run these commands from the repository root, then open the `/Portfolio/` URL displayed by Vite. Use `#experience` to jump to the experience timeline or `#skills` to open the skills city directly.

## Architecture & content

- `src/data/portfolio.json`: profile details, resume metadata, contact links, experience, skills, certifications, and project content.
- `src/App.tsx`: page composition, interactive project case studies, custom section transitions, accessible disclosures, and navigation controls.
- `src/index.css` & `src/themes.css`: responsive layout, typography, custom palette system, scroll-driven motion, and reduced-motion support.
- `public/assets/`: custom workspace and portrait visuals used across the hero and About sections.
- `public/Aditya_Malviya_Senior_Data_Engineer.pdf` / `.docx`: current downloadable resume.

Contact actions open your mail client directly with no simulated form submissions.

## Deployment

GitHub Actions builds and publishes pushes to `main` automatically to GitHub Pages with Vite base `/Portfolio/`.
