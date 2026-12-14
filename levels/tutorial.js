// Tutorial planet dialogue
// Each trigger starts a conversation when Periwisp reaches that x position.
// (Only two voices in this game: Flickerling, and Periwisp's own thoughts.)

let tutorialTriggers = [

  {
    x: 80,
    done: false,
    lines: [
      { speaker: "FLICKERLING", text: "Oh, you're awake. Good." },
      { speaker: "FLICKERLING", text: "Try walking. Left and right, with the arrow keys." }
    ]
  },

  {
    x: 190,
    done: false,
    lines: [
      { speaker: "FLICKERLING", text: "The ground stops here. Press up to jump. You can steer while you're in the air." }
    ]
  },

  {
    x: 340,
    done: false,
    lines: [
      { speaker: "FLICKERLING", text: "Some ledges are taller than they look. Jump onto them and keep going." }
    ]
  },

  {
    x: 560,
    done: false,
    lines: [
      { speaker: "FLICKERLING", text: "The ground ends ahead, but the platforms keep going. You can jump up through them and land on top." }
    ]
  },

  {
    x: 1210,
    done: false,
    lines: [
      { speaker: "FLICKERLING", text: "You're good at this. I never had to learn. I just float." },
      { speaker: "FLICKERLING", text: "Neither of us remembers learning anything, though. It's just there when we need it." }
    ]
  },

  {
    x: 2525,
    done: false,
    giveStar: true,
    lines: [
      { speaker: "FLICKERLING", text: "That door leads to the next planet." },
      { speaker: "FLICKERLING", text: "Take this before you go. I found it beside you when you woke up. I think it's yours." },
      { speaker: "FLICKERLING", text: "I don't know what it does. Maybe you will, later." }
    ]
  }

];

// Flickerling's line after the first fall
let respawnDialogue = [
  { speaker: "FLICKERLING", text: "You fell. It happens." },
  { speaker: "FLICKERLING", text: "Start again from the beginning of the planet. Nothing is lost." }
];

// Flickerling's line when the exit is tried without all the stars
let exitBlockedDialogue = [
  { speaker: "FLICKERLING", text: "The door won't open yet. Some of your stars are still out there." },
  { speaker: "FLICKERLING", text: "Find them all, then come back." }
];

// Tutorial platforms, left to right
// x = left edge, w = width, top = height of the walking surface
let tutorialPlatforms = [

  // start: flat ground, one gap, then a staircase up
  { x: 0,    w: 240, top: 397, plant: 100 },
  { x: 320,  w: 100, top: 397, plant: 360 },
  { x: 420,  w: 90,  top: 357 },
  { x: 510,  w: 90,  top: 317 },

  // sky bridge: floating platforms up and down over a long pit
  { x: 650,  w: 70,  top: 330, floating: true },
  { x: 790,  w: 60,  top: 290, floating: true },
  { x: 920,  w: 70,  top: 340, floating: true },
  { x: 1060, w: 60,  top: 300, floating: true },

  // landing, then a tall step to jump and a short drop
  { x: 1210, w: 230, top: 397, plant: 1280 },
  { x: 1510, w: 90,  top: 397 },
  { x: 1600, w: 70,  top: 317 },
  { x: 1700, w: 150, top: 397, plant: 1750 },

  // the climb: up three, back down two
  { x: 1900, w: 60,  top: 350, floating: true },
  { x: 2025, w: 60,  top: 300, floating: true },
  { x: 2155, w: 60,  top: 250, floating: true },
  { x: 2280, w: 70,  top: 300, floating: true },
  { x: 2415, w: 60,  top: 350, floating: true },

  // the end (must be last): the exit platform
  { x: 2525, w: 120, top: 397 }
];

// everything the game needs to know about the tutorial planet
let tutorialLevel = {
  title: "TUTORIAL",
  weather: null,
  platforms: tutorialPlatforms,
  triggers: tutorialTriggers,
  stars: [
    { x: 0, y: 0, floating: false } // given by Flickerling at the end
  ]
};