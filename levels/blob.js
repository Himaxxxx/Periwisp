let blobLevel = {

  title: "BLOB",
  weather: { 
    count: 34,
    vx: 0.12,
    vy: -0.25,
    minSize: 4,
    maxSize: 7,
    wobble: 0.5,
    alpha: 170,
    color: [255, 235, 245],
    shape: "bubble"
  },

  platforms: [

    // start
    { x: 0,    w: 260, top: 397 },

    // floating islands (the low route, with a high detour above)
    { x: 330,  w: 100, top: 360, floating: true },
    { x: 500,  w: 100, top: 330, floating: true },
    { x: 620,  w: 60,  top: 250, floating: true },
    { x: 670,  w: 100, top: 360, floating: true },

    // landing, then a staircase up
    { x: 780,  w: 200, top: 397 },
    { x: 980,  w: 70,  top: 357 },
    { x: 1050, w: 70,  top: 317 },
    { x: 1120, w: 70,  top: 277 },

    // stepping back down
    { x: 1230, w: 70,  top: 317, floating: true },
    { x: 1340, w: 70,  top: 357, floating: true },
    { x: 1450, w: 160, top: 397 },

    // last hops
    { x: 1680, w: 70,  top: 357, floating: true },
    { x: 1820, w: 70,  top: 317, floating: true },

    // exit (must be last)
    { x: 1960, w: 120, top: 397 }
  ],

  // no conversations yet
  triggers: [],

  // PLACEHOLDER stars lying in the level
  stars: [
    { x: 550,  y: 305, floating: true },
    { x: 650,  y: 225, floating: true },
    { x: 1155, y: 252, floating: true }
  ]
};
