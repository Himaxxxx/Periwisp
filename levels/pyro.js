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

  // no conversations yet
  triggers: [],

  // PLACEHOLDER stars lying in the level
  stars: [
    { x: 446,  y: 312, floating: true },
    { x: 1415, y: 212, floating: true },
    { x: 1870, y: 292, floating: true }
  ]
};
