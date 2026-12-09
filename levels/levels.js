let levelPalettes = {

  tutorial: {
    // sky
    skyTop: [255, 243, 175],
    skyMiddle: [254, 230, 138],
    skyLower: [255, 220, 96],
    skyHorizon: [255, 200, 75],
    skyGlow: [246, 190, 40],

    // big planet
    planetOutline: [196, 121, 20],
    planetBody: [242, 179, 34],
    planetLight: [255, 214, 118],
    planetDark: [225, 145, 30],

    // small background planet
    farPlanetOutline: [242, 179, 34],
    farPlanetBody: [255, 214, 118],
    farPlanetLight: [255, 243, 175],

    // mountains and rocks
    mountainFar: [254, 230, 138],
    mountainNear: [255, 214, 118],
    rocks: [225, 145, 30],

    // background stars
    starSmall: [242, 179, 34],
    starLarge: [225, 145, 30],
    starSpark: [196, 121, 20],

    // unchanged
    ground: [91, 57, 42],
    groundTop: [230, 184, 112],
    background: [183, 143, 96],
    stars: [255, 255, 235],
    plants: [218, 180, 112],
    groundDetail: [139, 91, 57],
    pit: [45, 32, 29],
    pitDepth: [70, 47, 39],

    // scenery
    rockDark: [62, 38, 30],
    haze: [255, 210, 100],
    decorA: [255, 224, 151],
    decorB: [210, 150, 50],
    decorC: [255, 250, 225],
    portalFrame: [150, 105, 0],
    portalGlow: [230, 170, 40],
    portalCore: [255, 235, 150],

    // clouds and drifting rocks
    cloudLight: [255, 250, 225],
    cloudShade: [255, 225, 140],
    cloudBack: [255, 214, 118],
    cloudMid: [250, 196, 90],
    cloudFront: [240, 176, 60],
    islandNear: [235, 175, 70]
  },

  pyro: {
    skyTop: [28, 12, 22],
    skyBottom: [120, 42, 28],
    ground: [104, 40, 30],
    groundTop: [240, 120, 45],
    groundDetail: [132, 54, 38],
    rockDark: [58, 22, 20],
    background: [130, 45, 30],
    stars: [255, 180, 70],
    plants: [160, 55, 35],
    haze: [170, 55, 25],
    glow: [230, 95, 40],
    ridgeFar: [70, 26, 32],
    ridgeNear: [46, 18, 26],
    decorA: [255, 150, 50],
    decorB: [38, 16, 18],
    decorC: [255, 215, 110],
    portalFrame: [60, 20, 18],
    portalGlow: [230, 95, 40],
    portalCore: [255, 200, 90],

    // scenery
    ash: [34, 14, 22],
    volcano: [40, 14, 20],
    treeFar: [58, 20, 28],
    treeNear: [24, 10, 16],
    orbFar: [150, 40, 50],
    orb: [235, 60, 70],
    orbLight: [255, 150, 140],
    floorRidge: [20, 8, 12]
  },

  blob: {
    skyTop: [60, 72, 108],
    skyBottom: [160, 196, 196],
    ground: [70, 98, 92],
    groundTop: [190, 228, 190],
    groundDetail: [96, 128, 116],
    rockDark: [44, 66, 66],
    background: [145, 170, 180],
    stars: [245, 210, 175],
    plants: [135, 165, 145],
    haze: [178, 208, 208],
    ridgeFar: [128, 160, 172],
    ridgeNear: [104, 138, 148],
    decorA: [240, 160, 196],
    decorB: [255, 220, 232],
    decorC: [150, 208, 172],
    portalFrame: [190, 110, 140],
    portalGlow: [245, 170, 200],
    portalCore: [255, 235, 245],

    // scenery
    islandFar: [112, 140, 170],
    islandNear: [90, 118, 150],
    moss: [150, 110, 190],
    waterfall: [200, 235, 245],
    capColor: [100, 125, 165],
    floorRidge: [58, 78, 110],
    firefly: [255, 240, 170]
  },

  final: {
    skyTop: [25, 20, 55],
    skyBottom: [65, 45, 100],
    ground: [48, 36, 90],
    groundTop: [140, 110, 200],
    groundDetail: [70, 54, 118],
    rockDark: [26, 18, 52],
    background: [85, 65, 135],
    stars: [255, 210, 125],
    plants: [100, 85, 145],
    haze: [95, 70, 150],
    portalFrame: [60, 45, 110],
    portalGlow: [150, 120, 220],
    portalCore: [225, 210, 255],

    // scenery
    waterDeep: [18, 12, 46],
    towerFar: [44, 32, 86],
    towerNear: [30, 22, 64],
    decorA: [255, 205, 120],
    decorB: [70, 54, 118],
    decorC: [140, 120, 200]
  }
};


// how each planet looks when seen from another planet's sky
let planetLooks = {
  tutorial: { outline: [150, 105, 0], dark: [205, 150, 40], body: [240, 196, 84], light: [255, 236, 160], style: "bands" },
  pyro: { outline: [58, 20, 18], dark: [100, 30, 24], body: [160, 52, 30], light: [225, 98, 42], glow: [255, 170, 60], style: "cracks" },
  blob: { outline: [190, 110, 140], dark: [225, 140, 178], body: [247, 176, 206], light: [255, 220, 234], style: "spots" },
  final: { outline: [58, 44, 108], dark: [88, 66, 144], body: [124, 98, 184], light: [176, 154, 224], style: "bands" }
};
