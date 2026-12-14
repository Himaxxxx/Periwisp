let pyroLevel = {

  title: "PYRO",
  weather: {
    count: 45,
    vx: 0.15,
    vy: -0.6,
    minSize: 2,
    maxSize: 4,
    wobble: 0.4,
    alpha: 220,
    color: [255, 150, 50],
    shape: "square"
  },

  platforms: [

    // start
    { x: 0,    w: 220, top: 397 },

    // quick hops over a long pit
    { x: 292,  w: 56,  top: 367, floating: true },
    { x: 418,  w: 56,  top: 337, floating: true },
    { x: 544,  w: 56,  top: 367, floating: true },
    { x: 675,  w: 56,  top: 327, floating: true },
    { x: 801,  w: 56,  top: 297, floating: true },

    // landing
    { x: 930,  w: 220, top: 397 },

    // a flat gap, then a double wall
    { x: 1230, w: 80,  top: 397 },
    { x: 1310, w: 70,  top: 317 },
    { x: 1380, w: 70,  top: 237 },

    // long drop
    { x: 1480, w: 160, top: 397 },

    // last hops
    { x: 1710, w: 60,  top: 357, floating: true },
    { x: 1840, w: 60,  top: 317, floating: true },
    { x: 1970, w: 60,  top: 357, floating: true },

    // exit (must be last)
    { x: 2100, w: 120, top: 397 }
  ],

  // Flickerling's lines on this planet
  triggers: [

    {
      x: 90,
      done: false,
      lines: [
        { speaker: "FLICKERLING", text: "Hot. And loud, if you listen." },
        { speaker: "FLICKERLING", text: "Mind the lava. You'd only start over, but still." }
      ]
    },

    {
      x: 960,
      done: false,
      lines: [
        { speaker: "FLICKERLING", text: "Everything here is on fire and you just keep walking." },
        { speaker: "FLICKERLING", text: "I'd be nervous. Are you?" }
      ]
    },

    {
      x: 1240,
      done: false,
      lines: [
        { speaker: "FLICKERLING", text: "Two tall steps ahead. One at a time." }
      ]
    },

    {
      x: 1490,
      done: false,
      lines: [
        { speaker: "FLICKERLING", text: "You hesitated at that gap back there. Then you jumped." },
        { speaker: "FLICKERLING", text: "I think that's the whole trick." }
      ]
    },

    {
      x: 2110,
      done: false,
      needsStars: true,
      lines: [
        { speaker: "FLICKERLING", text: "The door's open. Whatever was scary about this place, it's behind you now." }
      ]
    }
  ],

  // stars lying in the level (spaced unevenly on purpose, a couple need a jump to reach)
  stars: [
    { x: 253,  y: 300, floating: true },
    { x: 1168, y: 310, floating: true },
    { x: 1418, y: 212, floating: true },
    { x: 1873, y: 292, floating: true }
  ]
};