# Ananya Das — 3D Interactive Portfolio

Multi-page, 3D-styled static portfolio built for **GitHub Pages** (`*.github.io`) with zero external runtime dependencies, accessible semantics, and interactive research showcases.

## Pages Included
- `index.html` — 3D 16-Channel EEG Neural Manifold, Research Highlights, Interactive Research Pillars, and Portal Navigation.
- `education.html` — 3D Knowledge Lattice, B.Tech CSE @ Silicon University (CGPA 8.56/10), Interactive Coursework Explorer, Technical Skills Matrix, Certifications & Campus Leadership.
- `experience.html` — 3D Signal Surface, Interactive Research Timeline (IIIT Nagpur & Anveshan Foundation IGDTUW), Pipeline & Benchmark Explorer.
- `projects.html` — 3D Tensor Helix, Filterable Project Catalog, and Interactive Modal Deep-Dives (EEG Schizophrenia Detection, TabDDPM Diabetes Prediction, Distress Language Classifier with Abstention Simulator, ASTRA-HEALTH, Super Mario Bros. PPO RL Agent).
- `resume.html` — 3D Document Planes, Interactive Section-Filtered Resume Viewer, Print/Save PDF, and Direct PDF Download (`assets/Ananya_Das_Resume.pdf`).
- `connect.html` — 3D Coordinate Globe (Bhubaneswar, India), Direct Channels with Copy-to-Clipboard, and Accessible Email Draft Composer.

## Deploying to `github.io`
1. Create a GitHub repository named `ananyadas1803git.github.io` (for root domain `https://ananyadas1803git.github.io/`) or any repository name like `portfolio` (for `https://ananyadas1803git.github.io/portfolio/`). All asset and page links use relative `./` paths, so both work out of the box.
2. Push this folder to the `main` branch:
   ```bash
   git init -b main
   git add .
   git commit -m "Build 3D interactive portfolio"
   git remote add origin https://github.com/ananyadas1803git/ananyadas1803git.github.io.git
   git push -u origin main
   ```
3. In your GitHub repository **Settings → Pages**, set **Source** to **GitHub Actions** (the included `.github/workflows/pages.yml` handles deployment automatically), or deploy directly from branch `main` / `(root)`.
