# Portfolio website

A résumé and portfolio for Grigorii Danilin, a Junior ML / AI Engineer. The site is available in English, Russian, and French. It uses plain HTML, CSS, and JavaScript, with no build step, framework, or backend.

## Features

- Projects: Photo-to-3D Studio, MeetSummary, Heretic, and Daily Digest, plus skills and contact information.
- A language selector that remembers your choice in the browser. The site defaults to English and remains readable without JavaScript.
- A light palette built around mint `#0FFFBF` and light blue gradients.
- Occasional waves of colored cubes tint the background behind the cards. The background stays static with `prefers-reduced-motion`.
- An interactive voxel Spincat with no separate backdrop: it glows on hover, stretches when pressed, and spins after ten consecutive presses.
- A responsive layout with shortcuts to the projects and contact sections.
- A **Copy email** button with a confirmation message. The regular **Email** link works without JavaScript.
- Manrope from Google Fonts, with a system font fallback.

## Local preview

```bash
python3 -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000).

## Tests

Local tests require Node.js 22 and Python 3:

```bash
npm ci
npx playwright install chromium webkit
npm test
```

GitHub Actions runs the same Playwright tests in Chromium and WebKit on pushes to `main` and on pull requests. The tests cover the cat interactions, wave color changes, scrolling, and reduced motion. The workflow does not deploy the site.

## Publishing on GitHub Pages

**Option A — user site** (`https://<username>.github.io`):

1. Create a repository named `<username>.github.io`.
2. Add `index.html`, `site.js`, `background-waves.js`, `favicon.svg`, `.nojekyll`, and the `assets/` directory to the `main` branch.
3. Once GitHub Pages publishes the site, open `https://<username>.github.io`.

**Option B — project site:**

1. Add the site files to your repository.
2. In **Settings → Pages**, choose **Deploy from a branch**, select `main` and `/ (root)`, and save.

## Where to update content

| What | Where |
| --- | --- |
| Name | `<h1>`, `<title>`, and metadata in `index.html` |
| Cat animation | `assets/spincat-voxel-spin.webp`; still frame: `assets/spincat-voxel-still.webp` |
| Role and bio | `.role` and `.bio` in `index.html` |
| Translations | `translations` in `site.js`; default English text in `index.html` |
| Projects and skills | The Featured Projects, Other Projects, and Skills sections in `index.html` |
| Contact links | The Contact section in `index.html` |
| Email address | The `href` on `#email-link`; the copy button reads the address from this link |
| Colors | CSS custom properties in `:root` |

## Notes

- The voxel cat is based on the [Spincat GIF](https://tenor.com/view/spincat-gif-4620048645392468202). The original green-screen animation is still available on the [comparison page](meme-variants.html).
- There is no time limit between presses. Clicking elsewhere on the page resets the count. The cat can be activated by mouse, touch, or keyboard.
- The cat shows a still frame with `prefers-reduced-motion` or when JavaScript is disabled.
- Animation assets are served locally. Google Fonts is the only external service requested when the page loads; if it is unavailable, the site uses a system font.
