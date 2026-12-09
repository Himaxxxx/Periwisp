// Tutorial planet dialogue
// Each trigger starts a conversation when Periwisp reaches that x position.

let tutorialTriggers = [

  {
    x: 80,
    done: false,
    lines: [
      { speaker: "FLICKERLING", text: "Hello. Don't mind the light, it's always this bright here." },
      { speaker: "FLICKERLING", text: "Try walking first. Left and right, with the arrow keys." }
    ]
  },

  {
    x: 190,
    done: false,
    lines: [
      { speaker: "FLICKERLING", text: "The ground stops here. It does that on this planet. Press up to jump, and keep steering while you're in the air." }
    ]
  },

  {
    x: 340,
    done: false,
    lines: [
      { speaker: "FLICKERLING", text: "Some ledges are too tall to walk into. Jump up them, then keep going." }
    ]
  },

  {
    x: 560,
    done: false,
    lines: [
      { speaker: "FLICKERLING", text: "The ground ends up ahead, but the platforms keep going. You can jump up through them and land on top." }
    ]
  },

  {
    x: 1210,
    done: false,
    lines: [
      { speaker: "FLICKERLING", text: "You jump so well. I never had to learn how. I just float." },
      { speaker: "FLICKERLING", text: "Funny, the things I forget about you." }
    ]
  },

  {
    x: 2525,
    done: false,
    giveStar: true,
    lines: [
      { speaker: "FLICKERLING", text: "That door leads on to the next planet." },
      { speaker: "FLICKERLING", text: "Before you go, take this. I don't know what it's for yet." },
      { speaker: "FLICKERLING", text: "It felt like yours." }
    ]
  }

];

// Flickerling's line after the first fall
let respawnDialogue = [
  { speaker: "FLICKERLING", text: "Ah. The gaps do that." },
  { speaker: "FLICKERLING", text: "Just start again from here. It's only a fall." }
];

// Flickerling's line when the exit is tried without all the stars
let exitBlockedDialogue = [
  { speaker: "FLICKERLING", text: "The portal won't let you go yet. There are still stars out there." },
  { speaker: "FLICKERLING", text: "Gather every one, then come back." }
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
