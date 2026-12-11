# The Time Archive — Aylin Isayeva

Personal portfolio website for **SITE 1101: Principles of Information Systems** (ADA University, Fall 2026).

🔗 Live site: https://aylin-i.github.io

## Concept
The site is presented as a retro-futuristic time machine, "The Time Archive". Its maintenance AI, CHRONOS-9, has gone rogue — visitors can repair the machine while reading about me.

## Pages
- **Origin (Home)** — the Control Room: introduction, profile photo and navigation.
- **Mission (About)** — background, languages, academic record, capabilities and interests, plus the gamified repair mission.
- **Laboratory (Projects)** — Project 1 (Logic Gates), Project 2 (Hour of Code), Project 3 (Line-Following Robot).
- **Future** — areas I want to explore and my long-term direction.
- **Contact** — email and GitHub.

## The Mission game (bonus)
Four optional repair modules on the About page: a logic-gate power grid, a binary signal decoder, an oscilloscope signal-tuning task and a final chrono-coordinate lock. Each solved module recovers a part of the time coordinate (2077). All About content stays readable without playing.

## Technologies
HTML, CSS and vanilla JavaScript — no frameworks. Hosted on GitHub Pages. Fonts: Oswald, IBM Plex Sans and VT323 (Google Fonts). Developed in VS Code with the help of GitHub Copilot.

## Structure
```
index.html          Home page
pages/              About, Projects, Future, Contact
css/                base.css, layout.css + one stylesheet per page / feature
js/                 main.js (navigation) + one script per page / feature
images/             photos used on the site
```

## Run locally
Clone the repository and open index.html in a browser (or use the VS Code Live Server extension).
