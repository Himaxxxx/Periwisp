let finalLevel = {

  title: "FINAL",

  // gold motes drifting up from the lake
  weather: {
    count: 40,
    vx: 0.1,
    vy: -0.3,
    minSize: 2,
    maxSize: 3,
    wobble: 0.4,
    alpha: 200,
    color: [255, 215, 140],
    shape: "square"
  },

  platforms: [

    // home: a wide calm start
    { x: 0,    w: 320, top: 397 },

    // echo of the tutorial: a gentle staircase up and back down
    { x: 400,  w: 80,  top: 397 },
    { x: 480,  w: 70,  top: 357 },
    { x: 550,  w: 70,  top: 317 },
    { x: 620,  w: 70,  top: 357 },
    { x: 690,  w: 100, top: 397 },

    // echo of Pyro: quick hops over a long pit
    { x: 870,  w: 56,  top: 367, floating: true },
    { x: 990,  w: 56,  top: 337, floating: true },
    { x: 1110, w: 56,  top: 307, floating: true },
    { x: 1230, w: 56,  top: 337, floating: true },
    { x: 1350, w: 56,  top: 367, floating: true },
    { x: 1470, w: 140, top: 397 },

    // echo of Blob: a low route with a high detour
    { x: 1690, w: 100, top: 360, floating: true },
    { x: 1860, w: 100, top: 330, floating: true },
    { x: 1980, w: 60,  top: 250, floating: true },
    { x: 2030, w: 100, top: 360, floating: true },
    { x: 2140, w: 200, top: 397 },

    // the climb: a tall staircase, then floating steps back down
    { x: 2340, w: 70,  top: 357 },
    { x: 2410, w: 70,  top: 317 },
    { x: 2480, w: 70,  top: 277 },
    { x: 2610, w: 60,  top: 240, floating: true },
    { x: 2730, w: 60,  top: 280, floating: true },
    { x: 2850, w: 60,  top: 320, floating: true },
    { x: 2970, w: 60,  top: 360, floating: true },
    { x: 3090, w: 200, top: 397 },

    // exit (must be last)
    { x: 3370, w: 270, top: 397 }
  ],

  // Flickerling's lines on the last planet
  triggers: [

    {
      x: 60,
      done: false,
      lines: [
        { speaker: "FLICKERLING", text: "Oh." },
        { speaker: "FLICKERLING", text: "Look at the tree. The light in the trunk." },
        { speaker: "FLICKERLING", text: "That's the same light you have." }
      ]
    },

    {
      x: 1480,
      done: false,
      lines: [
        { speaker: "FLICKERLING", text: "Those lanterns up there. Gold, ember, pink. One from each place." },
        { speaker: "FLICKERLING", text: "You carried them here without noticing." }
      ]
    },

    {
      x: 3100,
      done: false,
      lines: [
        { speaker: "FLICKERLING", text: "This is the last door." },
        { speaker: "FLICKERLING", text: "I'll stay here. You know the way." }
      ]
    }
  ],

  // no stars, so the exit is open
  stars: []
};