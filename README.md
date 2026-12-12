# The Time Archive — Aylin Isayeva

Personal portfolio website for **SITE 1101: Principles of Information Systems** (ADA University, Fall 2026).

🔗 Live site: https://aylin-i.github.io

## Two ways to explore
- **Reading Mode (default)** — a clean, professional portfolio: Home, About, Projects, Future and Contact.
- **Interactive Journey** — a retro-futuristic time machine that travels through my story, sector by sector, with a final arcade mission.

The mode switch is in the navigation bar on every page.

## Pages
- **Home / Mission** — introduction and profile photo; entrance to the Interactive Journey.
- **About / Origin** — background, languages, education and achievements, skills and interests.
- **Projects / Laboratory** — Project 1 (Logic Gates from Transistors), Project 2 (Hour of Code), Project 3 (Line-Following Robot), each with a video and an interactive lab demo (Gate Lab).
- **Future** — areas I want to explore and my long-term direction.
- **Contact** — email and GitHub.

## The Interactive Journey (gamified About page)
Four sectors connected by animated time-machine transitions: Origins, Academic Database (interactive records and documents), Skills (a machine scan), and Interests (a cinema database of 34 sci-fi titles, an art studio and space). A mysterious machine, CHRONOS-9, follows the journey and finally tries to take over the time machine, which leads to an arcade-style final duel (skippable and replayable). All personal information stays readable without playing.

## Technologies
HTML, CSS and vanilla JavaScript — no frameworks. Hosted on GitHub Pages. Fonts: Oswald, IBM Plex Sans, IBM Plex Mono and VT323 (Google Fonts). All visuals are original (CSS/SVG) or my own photos; no film posters or studio artwork are used. Developed in VS Code with the help of GitHub Copilot.

## Structure
```text
index.html              Home (Reading Mode) / Mission (Journey)
pages/                  About, Projects, Future, Contact
journey/origin.html     Interactive Journey (4 sectors)
css/                    shared styles, page styles, reading-theme.css
css/journey/, js/journey/   time machine, sectors, cinema
css/games/, js/games/   Gate Lab demo and the arcade duel
images/, images/records/   photos and documents
```

## Run locally
Clone the repository and open index.html in a browser (or use the VS Code Live Server extension).
