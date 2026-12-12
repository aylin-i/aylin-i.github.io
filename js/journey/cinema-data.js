// To add a film, add one object to FILMS. Set featured: true to show it on the main screen (3 per category). Empty notes are hidden.
window.CATEGORIES = [
  {
    id: "beyond-stars",
    title: "BEYOND THE STARS",
    subtitle: "Space exploration and distant worlds",
    note: "",
    palette: ["#07172e", "#174878", "#4d83b4", "#d0e3f2"],
    motif: "orbits"
  },
  {
    id: "time-reality",
    title: "TIME & REALITY",
    subtitle: "Time travel, paradoxes and simulated worlds",
    note: "",
    palette: ["#21172a", "#64375d", "#b27645", "#f0ca7a"],
    motif: "time"
  },
  {
    id: "future-humanity",
    title: "THE FUTURE OF HUMANITY",
    subtitle: "Machines, technology and the societies we might build",
    note: "",
    palette: ["#081c25", "#156078", "#4ba5ae", "#c5e0dc"],
    motif: "circuit"
  },
  {
    id: "unknown",
    title: "THE UNKNOWN",
    subtitle: "First contact and the things we cannot explain",
    note: "",
    palette: ["#1a171d", "#56323d", "#8d9f3f", "#d3eb77"],
    motif: "unknown"
  }
];

window.FILMS = [
  { title: "Interstellar", year: 2014, category: "beyond-stars", featured: true, line: "Astronauts search for a new home through a wormhole.", note: "", type: "film" },
  { title: "The Martian", year: 2015, category: "beyond-stars", featured: true, line: "An astronaut stranded on Mars survives with science.", note: "", type: "film" },
  { title: "2001: A Space Odyssey", year: 1968, category: "beyond-stars", featured: true, line: "A voyage to Jupiter alongside an AI called HAL.", note: "", type: "film" },
  { title: "Dune", year: 2021, category: "beyond-stars", featured: false, line: "Power, prophecy and survival on a desert planet.", note: "", type: "film" },
  { title: "Guardians of the Galaxy", year: 2014, category: "beyond-stars", featured: false, line: "A team of unlikely outlaws saves the galaxy.", note: "", type: "film" },

  { title: "Back to the Future", year: 1985, category: "time-reality", featured: true, line: "A teenager travels back to 1955 in a time machine.", note: "", type: "film" },
  { title: "Inception", year: 2010, category: "time-reality", featured: true, line: "A team plants an idea inside layered dreams.", note: "", type: "film" },
  { title: "The Matrix", year: 1999, category: "time-reality", featured: true, line: "Reality turns out to be a simulation.", note: "", type: "film" },
  { title: "Edge of Tomorrow", year: 2014, category: "time-reality", featured: false, line: "A soldier relives the same battle day after day.", note: "", type: "film" },
  { title: "12 Monkeys", year: 1995, category: "time-reality", featured: false, line: "A man from the future traces the origin of a plague.", note: "", type: "film" },
  { title: "Dark City", year: 1998, category: "time-reality", featured: false, line: "A city where memories are rewritten every night.", note: "", type: "film" },
  { title: "The Truman Show", year: 1998, category: "time-reality", featured: false, line: "A man discovers his whole life is a TV show.", note: "", type: "film" },
  { title: "Doctor Who", year: "1963–present", category: "time-reality", featured: false, line: "A time traveller crosses space and history.", note: "", type: "tv" },

  { title: "The Terminator", year: 1984, category: "future-humanity", featured: true, line: "A machine from the future hunts the woman who could stop it.", note: "", type: "film" },
  { title: "Gattaca", year: 1997, category: "future-humanity", featured: true, line: "A man defies a society ruled by genetics.", note: "", type: "film" },
  { title: "I, Robot", year: 2004, category: "future-humanity", featured: true, line: "A detective suspects a robot of breaking its own laws.", note: "", type: "film" },
  { title: "Terminator 2: Judgment Day", year: 1991, category: "future-humanity", featured: false, line: "A reprogrammed machine protects humanity's future.", note: "", type: "film" },
  { title: "Minority Report", year: 2002, category: "future-humanity", featured: false, line: "Police arrest people for crimes not yet committed.", note: "", type: "film" },
  { title: "Elysium", year: 2013, category: "future-humanity", featured: false, line: "The wealthy live in orbit while Earth is left behind.", note: "", type: "film" },
  { title: "The Giver", year: 2014, category: "future-humanity", featured: false, line: "A society without pain, colour or memory.", note: "", type: "film" },
  { title: "Ready Player One", year: 2018, category: "future-humanity", featured: false, line: "A treasure hunt inside a virtual world.", note: "", type: "film" },
  { title: "Oblivion", year: 2013, category: "future-humanity", featured: false, line: "A technician on a ruined Earth questions his mission.", note: "", type: "film" },
  { title: "Logan", year: 2017, category: "future-humanity", featured: false, line: "An ageing mutant in a bleak near future.", note: "", type: "film" },
  { title: "Dredd", year: 2012, category: "future-humanity", featured: false, line: "A judge enforces the law in a vast future megacity.", note: "", type: "film" },
  { title: "Rise of the Planet of the Apes", year: 2011, category: "future-humanity", featured: false, line: "A lab experiment gives apes human-like intelligence.", note: "", type: "film" },
  { title: "The Day After Tomorrow", year: 2004, category: "future-humanity", featured: false, line: "Climate change triggers a sudden ice age.", note: "", type: "film" },

  { title: "Alien", year: 1979, category: "unknown", featured: true, line: "A space crew encounters a deadly lifeform.", note: "", type: "film" },
  { title: "Arrival", year: 2016, category: "unknown", featured: true, line: "A linguist learns to communicate with visitors from space.", note: "", type: "film" },
  { title: "District 9", year: 2009, category: "unknown", featured: true, line: "Stranded aliens are confined to a camp in Johannesburg.", note: "", type: "film" },
  { title: "Aliens", year: 1986, category: "unknown", featured: false, line: "Marines return to the planet where it all began.", note: "", type: "film" },
  { title: "Predator", year: 1987, category: "unknown", featured: false, line: "A special-forces team is hunted in the jungle.", note: "", type: "film" },
  { title: "Predators", year: 2010, category: "unknown", featured: false, line: "Fighters are dropped onto an alien hunting ground.", note: "", type: "film" },
  { title: "Men in Black", year: 1997, category: "unknown", featured: false, line: "A secret agency polices aliens living on Earth.", note: "", type: "film" },
  { title: "The Tomorrow War", year: 2021, category: "unknown", featured: false, line: "Soldiers are sent into the future to fight an alien war.", note: "", type: "film" }
];
