# April Samad — Finance & AI

A minimalist personal blog at **https://aprilsamad.github.io**. Warm ivory, serif typography, fast static pages, topic filters, search, RSS, and a comfortable reading layout. No dependencies, tracking, or backend.

## Write a post in GitHub

1. Open `content/posts/` in this repository and select **Add file → Create new file**.
2. Name the file with a lowercase slug, such as `understanding-model-risk.md`.
3. Copy the template below, update the metadata, and write the essay.
4. Commit to `main`. The **Publish blog to GitHub Pages** action builds, checks, and publishes the site automatically. Watch the **Actions** tab for completion.

```markdown
---
{
  "title": "Understanding model risk",
  "description": "A short introduction that appears in the essay list.",
  "date": "2026-11-15",
  "categories": ["Finance", "AI"],
  "starter": false,
  "featured": false
}
---
Start your essay here.

## A useful question

Use paragraphs, **bold**, *italic*, `inline code`, and [links](https://example.com).

- A first idea
- A second idea

> A passage worth pausing over.
```

The frontmatter is **JSON**, including its double quotes and commas. Valid categories are `Finance` and `AI`; use either or both. Supported Markdown: paragraphs, level 2 and 3 headings, bullet lists (`-` or `*`), numbered lists, horizontal rules (`---`), blockquotes, bold, italics, inline code, and HTTPS/HTTP links. Separate blocks with blank lines. Tables, fenced code blocks, images, raw HTML, and LaTeX are not supported by the deliberately small renderer. Write simple equations using readable Unicode notation, such as `A = P(1 + r/n)ⁿᵗ`.

Use `featured: true` on one post to choose the homepage feature. If no post is featured, the newest post appears there. Posts sort by date, then featured status and title. Keep only one featured post to avoid ambiguity. The reading-time estimate assumes 220 words per minute.

## Replace the starter content

The AI essays are illustrative samples, visibly marked **Starter essay**. The compounding post contains your uploaded article. Replace or delete the remaining samples as you add your own writing, and set `starter` to `false` for your posts. The introductory About page includes a sentence about starter essays; remove it from `scripts/build.mjs` once they are gone.

## Personalize

- Name, description, GitHub link, canonical address: `content/site.json`.
- Homepage and About copy, page templates: `scripts/build.mjs`.
- Colors, spacing, responsive layout: `assets/style.css`.
- Search and topic filters: `assets/app.js`.
- Browser icon: `assets/favicon.svg`.

The layout is designed for the root address `https://aprilsamad.github.io/`. If moving to a project subpath, update the root-relative asset and navigation paths in the generator as well as the canonical URL.

## Local build

Requires Node.js 20 or newer. No package installation is needed.

```sh
npm run build
npm run check
```

`docs/` contains the complete generated site. Edit the source files, then rebuild; do not edit generated pages directly. The workflow always regenerates `docs/` before deployment, so committing generated output after an editorial change is optional.

## GitHub Pages configuration

Under **Settings → Pages**, the source should be **GitHub Actions**. The included workflow builds on pushes to `main`. The repository must be public for GitHub Pages on the free personal plan. No custom domain or DNS changes are needed.

The RSS feed is `/feed.xml`, sitemap is `/sitemap.xml`, and a custom error page is included as `/404.html`. Essays and navigation work without JavaScript; search and filters appear when JavaScript is enabled. Finance essays include a short educational-use note.
