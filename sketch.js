// ============================================================
// PERIWISP - sketch.js
// ============================================================

// player position (set properly in resetLevel)
let x = 80;
let y = 397;

const GAME_W = 800;
const GAME_H = 500;
let scaleFactor = 1;
let offsetX = 0;
let offsetY = 0;

let velocityY = 0; // vertical speed
let gravity = 0.65; // adds to velocity to pull character back down to ground
let jumpPower = -13.2; // launch power, negative moves up

let camX = 0;
let camSmooth = 0;

let onGround = false; // checks if character's feet are on the floor

let gameState = "start"; // start screen (if changed to playing, no start screen will appear)
let currentLevel = "tutorial";

let particles = []; // empty array - for death effect

let bgParticles = []; // empty array - particles floating in bg

let solidDepth = 110; // how deep solid platforms are (their look and their walls)
let weatherParticles = []; // drifting weather bits (embers, spores...)
let planetProgress = 0; // smooth 0 to 1 value for the planet crossing the sky
let skyStars = []; // the random stars in the sky

let shootingStars = [];
let nextShootingStarTime;

// position for the flickering light
let flickerX = 40;
let flickerY = 350;

// the planets in the order the player visits them
let levelOrder = ["tutorial", "pyro", "blob", "final"];

// stars the player earns (floating: false means a character gives it)
let stars = [
  { x: 0, y: 0, collected: false, floating: false }
];

// dialogue
let currentDialogue = []; // the conversation that is playing right now
let dialogueLine = 0; // which line of it we are on
let dialogueChars = 0; // how many letters are showing (typing effect)
let respawnTalkPending = false; // true when Flickerling should speak after a respawn
let respawnTalkDone = false; // true once Flickerling has spoken about falling
let exitWarned = false; // true once Flickerling has warned about the locked door
let dialogueGivesStar = false; // true if this conversation ends by giving a star
let starGiftTimer = 0; // counts down while the star flies to Periwisp

// menu, help and HUD
let menuItems = ["RESUME", "HOW TO PLAY", "RESTART PLANET", "TITLE SCREEN"];
let menuIndex = 0; // which menu item is highlighted
let menuReturn = "playing"; // the state to go back to when the menu closes
let helpFrom = "menu"; // where the help screen was opened from ("start" or "menu")
let starPulse = 0; // counts down after a star is collected (makes the counter pop)

let menuButton = { x: 706, y: 10, w: 84, h: 30 }; // the clickable MENU button (game coordinates)
let startButton = { x: 250, y: 385, w: 300, h: 42 };
let helpLink = { x: 310, y: 474, w: 180, h: 20 };
let helpBackButton = { x: 330, y: 396, w: 140, h: 34 };

let titleStars = []; // the random stars behind the title

let p5Rect; // p5's own rect(), kept so the snapping version can call it


function installCrispRects() {

  // replaces rect() with a version whose edges land on exact screen pixels,
  // so neighbouring shapes never leave hairline gaps
  p5Rect = window.rect;

  window.rect = function (rx, ry, rw, rh) {

    // keep the old behaviour for flipped rectangles
    if (rw < 0) {
      rx = rx + rw;
      rw = -rw;
    }

    if (rh < 0) {
      ry = ry + rh;
      rh = -rh;
    }

    if (rw === 0 || rh === 0) {
      return;
    }

    let m = drawingContext.getTransform();

    let x0 = Math.round(m.a * rx + m.e);
    let y0 = Math.round(m.d * ry + m.f);
    let x1 = Math.round(m.a * (rx + rw) + m.e);
    let y1 = Math.round(m.d * (ry + rh) + m.f);

    // never let a thin shape vanish
    if (x1 === x0) {
      x1 = x0 + 1;
    }

    if (y1 === y0) {
      y1 = y0 + 1;
    }

    p5Rect((x0 - m.e) / m.a, (y0 - m.f) / m.d, (x1 - x0) / m.a, (y1 - y0) / m.d);
  };
}


function setup() {

  installCrispRects();

  createCanvas(windowWidth, windowHeight);
  noSmooth();
  noStroke();
  updateScale();

  // background particles
  for (let i = 0; i < 36; i++) {

    bgParticles.push({
      x: random(GAME_W),
      y: random(50, 390),
      size: random(1, 3),
      speedX: random(-0.2, 0.2),
      speedY: random(-0.15, 0.15),
      seeThrough: random(50, 140)
    });
  }

  nextShootingStarTime = millis() + 4000;

  makeSkyStars();
  makeTitleStars();

  loadLevel("tutorial"); // first level

  // show the title screen when the game first opens
  gameState = "start";
}


function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  updateScale();
}


function updateScale() {
  scaleFactor = min(windowWidth / GAME_W, windowHeight / GAME_H);
  offsetX = (windowWidth - GAME_W * scaleFactor) / 2;
  offsetY = (windowHeight - GAME_H * scaleFactor) / 2;
}


function draw() {
  background(0); // black letterbox bars on the edges
  push();
  translate(offsetX, offsetY);
  scale(scaleFactor);

  // Clip anything drawn outside the 800x500 game frame (like wide backgrounds)
  drawingContext.save();
  drawingContext.beginPath();
  drawingContext.rect(0, 0, GAME_W, GAME_H);
  drawingContext.clip();

  if (gameState === "start") {

    drawStartScreen();

  } else if (gameState === "playing") {

    // move first, then place the camera, then draw everything
    movePeriwisp();
    updateCamera();

    drawScene(true);
    drawHUD();

  } else if (gameState === "dying") {

    drawBackground();

    push();
    translate(-camX, 0);

    drawGround();
    drawCollectibleStars();
    drawExit();

    updateParticles();
    drawParticles();

    pop();

    drawHUD();

  } else if (gameState === "dialogue") {

    // same scene, kept running behind the speech bubble
    drawScene(true);
    drawHUD();
    drawDialogueBox();

  } else if (gameState === "complete") {

    drawScene(true);
    drawCompleteScreen();

  } else if (gameState === "menu") {

    drawScene(true);
    drawHUD();
    drawMenu();

  } else if (gameState === "help") {

    if (helpFrom === "start") {

      drawStartBackground();

    } else {

      drawScene(true);
      drawHUD();
    }

    drawHelp();
  }

  drawingContext.restore();
  pop();
}


// ============================================================
// BACKGROUNDS
// ============================================================

function drawTutorialBackground() {

  let colors = levelPalettes.tutorial;

  drawSky();

  // the sun barely moves, it is very far away
  push();
  translate(-round(camX * 0.02), 0);
  drawSun(430, 70);
  pop();

  // soft beams of light and the odd glint of a star
  drawLightShafts();
  drawSkyStars();

  // slow drifting clouds, far then near
  drawClouds(0.04, 4, 150, 250, colors.cloudLight, colors.cloudShade);

  // the next planet (Pyro) crosses the sky as Periwisp gets closer to it
  drawNextPlanet();

  drawClouds(0.1, 3, 90, 210, colors.cloudLight, colors.cloudShade);

  drawDriftingRocks(colors.islandNear);

  // rolling golden meadow hills with tiny glowing flowers
  drawRidge(0.12, 350, 22, 170, false, colors.mountainFar);
  drawRidge(0.3, 376, 16, 110, false, colors.mountainNear);
  drawRidgeTufts(0.3, 376, 16, 110, false, colors.decorB, colors.decorC);

  // misty light below, with a sea of clouds far under the gaps
  drawDepthHaze(350);
  drawCloudSea();

  drawBgParticles();

  updateShootingStars();
  drawShootingStars();
}


function drawBackground() {

  // each planet has its own background
  if (currentLevel === "tutorial") {

    drawTutorialBackground();

  } else if (currentLevel === "pyro") {

    drawPyroBackground();

  } else if (currentLevel === "blob") {

    drawBlobBackground();

  } else if (currentLevel === "final") {

    drawFinalBackground();

  } else {

    drawSimpleBackground();
  }
}


function drawFinalBackground() {

  let colors = levelPalettes.final;

  drawGradientSky(colors.skyTop, colors.skyBottom);
  drawSkyStars();

  // (no next planet here, but this keeps the progress value moving)
  drawNextPlanet();

  drawAurora();
  drawConstellations();
  drawHomeSun();

  // the dawn: a gold glow along the horizon that grows as Periwisp gets further
  for (let i = 0; i < 5; i++) {

    fill(255, 205, 120, (4 + 24 * planetProgress) * (i + 1));
    rect(0, 252 + i * 28, GAME_W, 28);
  }

  drawMemoryPlanets();
  drawHomeTree();

  drawLake();

  // the tree's golden reflection
  let tx = homeTreeX();

  for (let k = 0; k < 6; k++) {

    let shimmer = round(sin(frameCount * 0.05 + k) * 3);

    fill(255, 205, 120, 55 - k * 6);
    rect(tx - 30 + k * 3 + shimmer, 396 + k * 8, 60 - k * 6, 2);
  }

  drawLanternTowers(0.06, 6, 392, 50, 90, colors.towerFar);
  drawLanternTowers(0.14, 4, 392, 90, 140, colors.towerNear);

  drawFireflies([255, 215, 140], 14);
  drawWeather();
}


function drawSimpleBackground() {

  // PLACEHOLDER for planets that have not been designed yet
  let colors = levelPalettes[currentLevel];

  drawGradientSky(colors.skyTop, colors.skyBottom);
  drawSkyStars();

  drawNextPlanet();

  drawFloatingIslands(0.08, 5, 140, 260, 70, 130, colors.islandFar, null);

  drawDepthHaze(340);
  drawWeather();
}


function drawPyroBackground() {

  let colors = levelPalettes.pyro;

  drawGradientSky(colors.skyTop, colors.skyBottom);
  drawSkyStars();

  // the next planet (Blob) crosses the sky as Periwisp gets closer to it
  drawNextPlanet();

  // a fierce glow along the horizon (chunky bands, strongest at the bottom)
  for (let i = 0; i < 5; i++) {

    fill(colors.glow[0], colors.glow[1], colors.glow[2], 22 + i * 18);
    rect(0, 250 + i * 30, GAME_W, 30);
  }

  drawDriftingRocks(colors.ridgeFar);

  // heavy ash clouds lit from below by the lava
  drawAshClouds(0.05, 4, 60, 200, colors.ash, colors.glow);

  // two erupting volcanoes, far away
  drawVolcano(0.1, 560, 392, 170, colors.volcano, colors.glow);
  drawVolcano(0.1, 1250, 392, 110, colors.volcano, colors.glow);

  // far ridge, with far magma spires
  drawRidge(0.12, 340, 36, 70, true, colors.ridgeFar);
  drawMagmaSpires(0.12, 372, 3, colors.treeFar, colors.glow, 90, 120);

  // near ridge, with near magma spires
  drawRidge(0.28, 375, 26, 46, true, colors.ridgeNear);
  drawMagmaSpires(0.28, 388, 3, colors.treeNear, colors.glow, 150, 230);

  // lava far below the gaps
  drawDepthHaze(362);
  drawLavaSea();

  // dark spikes at the very bottom, and teeth hanging from the top
  drawRidge(0.4, 498, 8, 50, true, colors.floorRidge);
  drawFangs(0.5, [12, 5, 10]);

  drawWeather();
}


function drawBlobBackground() {

  let colors = levelPalettes.blob;

  drawGradientSky(colors.skyTop, colors.skyBottom);
  drawSkyStars();

  // the next planet (the final one) crosses the sky as Periwisp gets closer to it
  drawNextPlanet();

  // far, big, slow bubbles
  drawBubbleLayer(0);

  drawDriftingRocks(colors.islandNear);

  // giant soft mushroom shapes far in the distance
  drawGiantCaps(0.1, 350, colors.capColor);

  // glowing jellyfish drifting through the air
  drawSkyJellies(colors.decorB, 5);

  // mossy floating islands with waterfalls, far then near (the near ones have glowing vines)
  drawFloatingIslands(0.06, 5, 130, 240, 70, 120, colors.islandFar, { moss: colors.moss, waterfall: colors.waterfall });

  drawRidge(0.12, 345, 28, 150, false, colors.ridgeFar);

  drawFloatingIslands(0.14, 3, 190, 270, 90, 140, colors.islandNear, { moss: colors.moss, vines: colors.decorA, bulb: colors.decorB, waterfall: colors.waterfall });

  drawRidge(0.28, 378, 22, 95, false, colors.ridgeNear);

  // middle bubbles
  drawBubbleLayer(1);

  drawDepthHaze(372);

  // the soft floor far below the gaps, with fireflies drifting above it
  drawRidge(0.4, 490, 8, 60, false, colors.floorRidge);
  drawFireflies(colors.firefly, 16);

  // near, small, quick bubbles
  drawBubbleLayer(2);

  drawWeather();
}


// ============================================================
// LEVEL HELPERS
// ============================================================

function getExitPlatform() {

  // the last platform in the list is the exit platform
  let platforms = getPlatforms();

  return platforms[platforms.length - 1];
}


function getLevelWidth() {

  // the level ends where the exit platform ends
  let last = getExitPlatform();

  return last.x + last.w;
}


function updateCamera() {

  // keep Periwisp a little left of the middle, so you can see what is ahead
  let target = x - GAME_W * 0.4;

  // glide toward it instead of snapping
  camSmooth = lerp(camSmooth, target, 0.1);

  // never show space outside the level
  camSmooth = constrain(camSmooth, 0, getLevelWidth() - GAME_W);

  // whole pixels keep the pixel art crisp
  camX = round(camSmooth);
}


function movePeriwisp() {

  // remember where we were before moving this frame
  let previousX = x;
  let previousY = y;

  // move left
  if (keyIsDown(LEFT_ARROW)) {
    x = x - 3;
  }

  // move right
  if (keyIsDown(RIGHT_ARROW)) {
    x = x + 3;
  }

  // gravity
  velocityY = velocityY + gravity;
  y = y + velocityY;

  // find a platform top under our feet
  let surfaceY = findSurface(x, previousY);

  // land on it, but only when falling down onto it
  if (surfaceY !== null && velocityY >= 0 && y >= surfaceY) {

    y = surfaceY;
    velocityY = 0;
    onGround = true;

  } else {

    onGround = false;

    // beside a solid platform (below its top): treat its side as a wall
    if (isInsideSolid(x, y)) {
      x = previousX;
    }
  }

  // stay in the level
  if (x < 25) {
    x = 25;
  }

  if (x > getLevelWidth() - 25) {
    x = getLevelWidth() - 25;
  }

  // fall into a hole
  if (y > GAME_H + 40) {
    die();
  }

  // collect stars
  collectStars();

  // start a conversation if we reached a trigger spot
  checkDialogueTriggers();

  // reach the exit
  checkExit();
}


function keyPressed() {

  let menuKey = (keyCode === ESCAPE || key === "p" || key === "P");
  let confirmKey = (keyCode === ENTER || key === " ");

  // title screen
  if (gameState === "start") {

    if (confirmKey) {

      startGame();
    }

    if (key === "h" || key === "H") {

      openHelp("start");
    }

    return false;
  }

  // how to play
  if (gameState === "help") {

    if (confirmKey || menuKey) {

      closeHelp();
    }

    return false;
  }

  // pause menu
  if (gameState === "menu") {

    if (keyCode === UP_ARROW) {

      menuIndex = (menuIndex + menuItems.length - 1) % menuItems.length;

    } else if (keyCode === DOWN_ARROW) {

      menuIndex = (menuIndex + 1) % menuItems.length;

    } else if (confirmKey) {

      chooseMenuItem(menuIndex);

    } else if (menuKey) {

      resumeGame();
    }

    return false;
  }

  // talking
  if (gameState === "dialogue") {

    if (menuKey) {

      openMenu();

    } else if (confirmKey) {

      advanceDialogue();
    }

    return false;
  }

  // planet complete: go on to the next one
  if (gameState === "complete") {

    if (confirmKey) {

      let next = getNextLevel();

      if (next === null) {

        restartGame();

      } else {

        loadLevel(next);
      }
    }

    return false;
  }

  // open the menu
  if (menuKey && gameState === "playing") {

    openMenu();
    return false;
  }

  // jump
  if (keyCode === UP_ARROW && onGround) {

    velocityY = jumpPower;
    onGround = false;
  }

  // stop browser scrolling
  return false;
}


// ============================================================
// TITLE SCREEN
// ============================================================

function drawStartScreen() {

  drawStartBackground();
  drawTitleExtras();

  // title glow
  textAlign(CENTER, CENTER);
  textFont("monospace");

  fill(120, 105, 180, 35);
  textSize(58);
  text("PERIWISP", GAME_W / 2, 100);

  fill(120, 105, 180, 80);
  textSize(53);
  text("PERIWISP", GAME_W / 2, 100);

  // title
  fill(235, 225, 255);
  textSize(46);
  text("PERIWISP", GAME_W / 2, 100);

  // subtitle
  fill(230, 170, 40);
  textSize(11);
  text("A LITTLE LIGHT IN A VAST WORLD", GAME_W / 2, 143);

  // decorative lines
  stroke(120, 105, 180, 150);
  strokeWeight(1);
  line(265, 163, 350, 163);
  line(450, 163, 535, 163);
  noStroke();

  // Periwisp
  push();
  translate(340, 280);
  scale(1.35);
  drawPeriwisp(0, 0);
  pop();

  // Flickerling
  push();
  translate(455, 270);
  scale(0.9);
  drawFlickerlingAt(0, 0);
  pop();

  // floating gold lights
  fill(230, 170, 40);

  let floatY = sin(frameCount * 0.04) * 5;

  rect(265, 250 + floatY, 4, 12);
  rect(261, 254 + floatY, 12, 4);

  rect(490, 215 - floatY, 3, 9);
  rect(487, 218 - floatY, 9, 3);

  rect(230, 335 + floatY, 3, 8);
  rect(227, 338 + floatY, 9, 3);

  // start button frame (it brightens when the mouse is over it)
  let overStart = overRect(gameMouseX(), gameMouseY(), startButton);

  if (overStart) {

    fill(120, 105, 180, 50);
    rect(startButton.x, startButton.y, startButton.w, startButton.h);
  }

  stroke(120, 105, 180, 180);
  strokeWeight(2);
  noFill();
  rect(250, 385, 300, 42);
  noStroke();

  // start button text
  fill(255, 235, 150);
  textSize(14);
  text("PRESS ENTER TO BEGIN", GAME_W / 2, 406);

  // controls
  fill(175, 160, 225);
  textSize(12);
  text("←  →  MOVE       ↑  JUMP", GAME_W / 2, 458);

  // help hint
  if (overRect(gameMouseX(), gameMouseY(), helpLink)) {
    fill(255, 235, 150);
  } else {
    fill(140, 125, 195);
  }

  textSize(11);
  text("H  HOW TO PLAY", GAME_W / 2, 484);

  textAlign(LEFT, BASELINE);
}


function drawTitleExtras() {

  // slow ribbons of purple and gold light high in the sky
  drawTitleAurora();

  // echo rings spreading out from the two little lights
  for (let k = 0; k < 4; k++) {

    let t = ((frameCount * 0.5 + k * 40) % 160) / 160;
    let r = max(4, round(t * 140 / 4) * 4);

    drawBubbleRing(398, 275, r, 4, [150, 135, 205, 40 * (1 - t)]);
  }

  // the four planets, ghostly and drifting
  let ghosts = [
    { x: 95,  y: 140, p: 3, name: "tutorial" },
    { x: 705, y: 110, p: 3, name: "pyro" },
    { x: 105, y: 340, p: 2, name: "blob" },
    { x: 740, y: 345, p: 2, name: "final" }
  ];

  for (let i = 0; i < ghosts.length; i++) {

    let g = ghosts[i];
    let gy = g.y + round(sin(frameCount * 0.015 + i * 1.7) * 5);

    drawPixelPlanet(g.x, gy, g.p, g.name);
    drawPixelCircle(g.x, gy, 11 * g.p, g.p, [10, 6, 30, 120]);
  }

  // a few small floating islands, like the ones in the game
  drawTitleIsland(170, 262, 70, 28, 3, 11);
  drawTitleIsland(600, 248, 84, 30, 3, 23);
  drawTitleIsland(640, 322, 56, 26, 4, 37);

  // the island Periwisp and Flickerling are standing on
  drawTitleIsland(262, 284, 260, 66, 0, 5);

  // gold motes rising from the island
  for (let i = 0; i < 16; i++) {

    let t = ((frameCount * 0.3 + i * 37) % 200) / 200;
    let mx = 270 + pseudo(i * 3.1) * 240 + sin(frameCount * 0.03 + i) * 6;
    let my = 280 - t * 210;

    fill(255, 225, 150, 200 * sin(t * PI));
    rect(round(mx), round(my), 2 + (i % 2), 2 + (i % 2));
  }

  // the title's echo: a faint copy sliding behind it
  textAlign(CENTER, CENTER);
  textFont("monospace");
  textSize(46);

  let slide = round(sin(frameCount * 0.03) * 8);

  fill(120, 105, 180, 22);
  text("PERIWISP", GAME_W / 2 + slide, 100);
  text("PERIWISP", GAME_W / 2 - slide, 100);

  textAlign(LEFT, BASELINE);

  // dark hills along the bottom
  drawRidge(0, 430, 12, 120, false, [20, 12, 46]);
  drawRidge(0, 462, 10, 80, false, [12, 8, 32]);

  updateShootingStars();
  drawShootingStars();
}


function drawStartBackground() {

  background(5, 4, 19);

  noStroke();

  // pixelated purple atmosphere
  fill(16, 10, 38, 180);

  rect(160, 180, 80, 40);
  rect(240, 140, 80, 40);
  rect(320, 120, 120, 40);
  rect(440, 140, 80, 40);
  rect(520, 180, 80, 40);

  rect(120, 220, 80, 40);
  rect(200, 220, 120, 40);
  rect(320, 200, 160, 60);
  rect(480, 220, 120, 40);
  rect(600, 220, 80, 40);

  rect(160, 260, 80, 40);
  rect(240, 280, 120, 40);
  rect(360, 260, 120, 40);
  rect(480, 280, 120, 40);
  rect(560, 260, 80, 40);

  // lighter purple patches
  fill(34, 18, 65, 120);

  rect(240, 180, 80, 40);
  rect(320, 160, 80, 40);
  rect(400, 180, 80, 40);

  rect(200, 240, 80, 40);
  rect(280, 220, 80, 40);
  rect(360, 240, 80, 40);
  rect(440, 220, 80, 40);
  rect(520, 240, 80, 40);

  // dim purple edges
  fill(45, 25, 75, 65);

  rect(280, 120, 80, 20);
  rect(360, 100, 80, 20);
  rect(440, 120, 80, 20);

  rect(160, 300, 80, 20);
  rect(240, 320, 120, 20);
  rect(360, 300, 120, 20);
  rect(480, 320, 120, 20);
  rect(560, 300, 80, 20);

  // a random, clumpy sky of tiny stars
  drawTitleStars();

  // drifting particles
  for (let i = 0; i < bgParticles.length; i++) {

    let p = bgParticles[i];

    p.x = p.x + p.speedX;
    p.y = p.y + p.speedY;

    if (p.x < 0) {
      p.x = GAME_W;
    }

    if (p.x > GAME_W) {
      p.x = 0;
    }

    if (p.y < 0) {
      p.y = GAME_H;
    }

    if (p.y > GAME_H) {
      p.y = 0;
    }

    fill(150, 135, 205, p.seeThrough);
    rect(p.x, p.y, p.size, p.size);
  }

  // pixelated center glow
  let glowSize = sin(frameCount * 0.05) * 4;

  fill(120, 105, 180, 15);

  rect(320 - glowSize, 220 - glowSize, 160 + glowSize * 2, 80);
  rect(280, 240 - glowSize, 240, 40 + glowSize * 2);

  fill(120, 105, 180, 10);

  rect(280 - glowSize, 200, 240 + glowSize * 2, 40);
  rect(240, 240, 320, 40);
  rect(280, 280, 240, 40);
}


// ============================================================
// TUTORIAL SKY
// ============================================================

function drawSky() {

  let colors = levelPalettes[currentLevel];

  let skyColors = [
    color(colors.skyTop[0], colors.skyTop[1], colors.skyTop[2]),
    color(colors.skyMiddle[0], colors.skyMiddle[1], colors.skyMiddle[2]),
    color(colors.skyLower[0], colors.skyLower[1], colors.skyLower[2]),
    color(colors.skyHorizon[0], colors.skyHorizon[1], colors.skyHorizon[2]),
    color(colors.skyGlow[0], colors.skyGlow[1], colors.skyGlow[2])
  ];

  noStroke();

  // gradual sky transition
  for (let i = 0; i < 4; i++) {

    let topColor = skyColors[i];
    let bottomColor = skyColors[i + 1];

    for (let j = 0; j < 2; j++) {

      let amount = j / 2;
      let bandColor = lerpColor(topColor, bottomColor, amount);

      fill(bandColor);
      rect(0, i * 100 + j * 50, 800, 50);
    }
  }

  // subtle pixel details
  fill(226, 199, 143, 100);

  rect(95, 115, 24, 4);
  rect(119, 115, 12, 4);
  rect(485, 175, 20, 4);
  rect(505, 175, 12, 4);
  rect(340, 280, 28, 4);

  fill(255, 250, 225, 150);

  rect(85, 90, 3, 3);
  rect(520, 210, 3, 3);
  rect(730, 125, 3, 3);
}


function drawPlanets() {

  let colors = levelPalettes[currentLevel];

  // background planet outline
  fill(colors.farPlanetOutline);

  rect(135, 100, 30, 5);
  rect(125, 105, 50, 5);
  rect(120, 110, 60, 30);
  rect(125, 140, 50, 5);
  rect(135, 145, 30, 5);

  // background planet
  fill(colors.farPlanetBody);

  rect(135, 105, 30, 5);
  rect(130, 110, 40, 5);
  rect(125, 115, 50, 20);
  rect(130, 135, 40, 5);
  rect(135, 140, 30, 5);

  // background planet details
  fill(colors.farPlanetLight);

  rect(135, 112, 10, 7);
  rect(145, 115, 12, 7);

  rect(155, 130, 10, 6);
  rect(160, 125, 8, 5);

  rect(130, 128, 7, 5);
}


function drawNebula() {

  // purple clouds

  fill(30, 20, 58, 40);

  fill(70, 45, 100, 20);

}


function drawBgParticles() {

  for (let i = 0; i < bgParticles.length; i++) {

    let p = bgParticles[i];

    p.x = p.x + p.speedX;
    p.y = p.y + p.speedY;

    if (p.x < 0) {
      p.x = GAME_W;
    }

    if (p.x > GAME_W) {
      p.x = 0;
    }

    if (p.y < 40) {
      p.y = 390;
    }

    if (p.y > 390) {
      p.y = 40;
    }

    fill(255, 248, 220, p.seeThrough);

    rect(p.x, p.y, p.size, p.size);
  }
}


// ============================================================
// GROUND AND PLATFORMS
// ============================================================

function drawGround() {

  let platforms = getPlatforms();

  // the rock
  for (let i = 0; i < platforms.length; i++) {

    drawPlatform(platforms[i]);
  }

  // plants and other small things growing on top
  for (let i = 0; i < platforms.length; i++) {

    drawPlatformDecor(platforms[i]);
  }

  // hand-placed glowing plants (the "plant" setting in the platform list)
  for (let i = 0; i < platforms.length; i++) {

    let p = platforms[i];

    if (p.plant !== undefined) {

      drawPlant(p.plant, p.top);
    }
  }
}


function drawPlatform(p) {

  let colors = levelPalettes[currentLevel];

  // how thick the rock is, and how much it narrows toward the bottom
  let depth = 28;
  let taper = min(p.w * 0.25, 16);

  if (!p.floating) {

    depth = solidDepth;
    taper = min(p.w * 0.35, 40);
  }

  // the rock body: rows of 6px, getting narrower and darker, with ragged sides
  for (let row = 0; row < depth; row += 6) {

    let amount = row / depth;
    let inset = floor(taper * pow(amount, 1.4));

    let bumpL = 0;
    let bumpR = 0;

    // ragged edges (not on the top rows, so the top lines up with the collision)
    if (row >= 12) {

      bumpL = floor(pseudo(p.x + row * 3) * 6);
      bumpR = floor(pseudo(p.x + row * 7 + 1) * 6);
    }

    fill(shade(colors.ground, colors.rockDark, amount));

    rect(p.x + inset + bumpL, p.top + row, p.w - 2 * inset - bumpL - bumpR, 6);
  }

  // top edge with a lighter lip
  fill(colors.groundTop);
  rect(p.x, p.top, p.w, 6);

  fill(shade(colors.groundTop, [255, 255, 255], 0.35));
  rect(p.x, p.top, p.w, 2);

  // a few lighter specks in the rock (only on wide platforms)
  if (p.w >= 100) {

    fill(colors.groundDetail);

    for (let i = 0; i < floor(p.w / 35); i++) {

      let sx = p.x + taper + 10 + pseudo(p.x + i * 5) * (p.w - 2 * taper - 28);
      let sy = p.top + 16 + pseudo(p.x + i * 9 + 3) * (depth - 44);

      rect(round(sx), round(sy), 6 + (i % 2) * 4, 4);
    }
  }

  // little pieces hanging under floating platforms
  if (p.floating) {

    fill(shade(colors.ground, colors.rockDark, 0.8));

    rect(round(p.x + p.w * 0.3), p.top + depth, 6, 8);
    rect(round(p.x + p.w * 0.3) + 1, p.top + depth + 8, 4, 6);

    rect(round(p.x + p.w * 0.65), p.top + depth, 6, 6);

    // on Pyro the rock is molten underneath: glowing drips fall and fade
    if (currentLevel === "pyro") {

      let fall = (frameCount * 0.7 + p.x * 0.31) % 40;

      fill(colors.glow[0], colors.glow[1], colors.glow[2], 150);
      rect(round(p.x + p.w * 0.5) - 3, p.top + depth - 2, 6, 5);

      fill(colors.glow[0], colors.glow[1], colors.glow[2], 230 - fall * 5);
      rect(round(p.x + p.w * 0.5) - 1, round(p.top + depth + 3 + fall), 3, 5);
    }
  }
}


function drawPlatformDecor(p) {

  // small things grow at uneven spots along the top, with uneven gaps between them
  let limit = p.w - 22;

  // keep the portal clear
  if (p === getExitPlatform()) {
    limit = p.w - 62;
  }

  // how much of each planet's decor list gets used (so every spot grows something)
  let maxRoll = 0.5;

  if (currentLevel === "pyro") {
    maxRoll = 0.6;
  }

  if (currentLevel === "blob") {
    maxRoll = 0.55;
  }

  // floating platforms are small, so they leave more spots empty
  let skipChance = 0.2;

  if (p.floating) {
    skipChance = 0.45;
  }

  let dx = 10 + floor(pseudo(p.x * 0.37 + 2) * 40);

  while (dx < limit) {

    let seed = p.x + dx;
    let roll = pseudo(seed * 1.71 + 3) * maxRoll;

    if (pseudo(seed * 0.53 + 7) > skipChance) {

      if (currentLevel === "tutorial") {

        drawTutorialDecor(seed, p.top, roll);

      } else if (currentLevel === "pyro") {

        drawPyroDecor(seed, p.top, roll);

      } else if (currentLevel === "blob") {

        drawBlobDecor(seed, p.top, roll);

      } else if (currentLevel === "final") {

        drawFinalDecor(seed, p.top, roll);
      }
    }

    // a gap of 36 to 125 pixels before the next spot
    dx = dx + 36 + floor(pseudo(seed * 0.91 + 11) * 90);
  }
}


function drawTutorialDecor(px, py, roll) {

  let colors = levelPalettes.tutorial;

  if (roll < 0.3) {

    // sun-grass: three blades
    fill(colors.decorB);

    rect(px, py - 8, 2, 8);
    rect(px + 3, py - 13, 2, 13);
    rect(px + 6, py - 7, 2, 7);

    fill(colors.decorC);
    rect(px + 3, py - 15, 2, 2);

  } else if (roll < 0.42) {

    // seed puff: a thin stalk with a pale fluffy top
    fill(colors.decorB);
    rect(px + 3, py - 14, 2, 14);
    rect(px - 1, py - 21, 10, 8);

    fill(colors.decorC);
    rect(px, py - 20, 8, 6);
    rect(px + 2, py - 22, 4, 2);

    fill(colors.decorA);
    rect(px + 3, py - 18, 2, 2);

  } else if (roll < 0.5) {

    // glow bulb: a short stem with a glowing orb that pulses
    let pulse = 0.5 + 0.5 * sin(frameCount * 0.06 + px);

    fill(colors.decorB);
    rect(px + 3, py - 8, 2, 8);

    fill(colors.decorA[0], colors.decorA[1], colors.decorA[2], 90 + pulse * 100);
    rect(px - 1, py - 18, 10, 10);

    fill(colors.decorA);
    rect(px + 1, py - 16, 6, 6);

    fill(colors.decorC);
    rect(px + 3, py - 14, 2, 2);
  }
}


function drawPyroDecor(px, py, roll) {

  let colors = levelPalettes.pyro;

  if (roll < 0.25) {

    // ember reed: a charred stalk with a glowing tip
    fill(colors.decorB);
    rect(px + 2, py - 14, 3, 14);

    let flicker = 160 + sin(frameCount * 0.12 + px) * 70;

    fill(colors.decorA[0], colors.decorA[1], colors.decorA[2], flicker);
    rect(px, py - 19, 7, 6);

    fill(colors.decorC);
    rect(px + 2, py - 17, 3, 3);

  } else if (roll < 0.4) {

    // obsidian shard: a dark spike with a thin glowing edge
    fill(colors.decorB);
    rect(px, py - 6, 8, 6);
    rect(px + 1, py - 12, 5, 6);
    rect(px + 2, py - 17, 2, 5);

    fill(colors.glow);
    rect(px + 1, py - 12, 1, 6);

  } else if (roll < 0.47) {

    // a glowing crack in the ground
    fill(colors.glow[0], colors.glow[1], colors.glow[2], 170 + sin(frameCount * 0.06 + px) * 60);
    rect(px, py + 1, 12, 2);
    rect(px + 4, py + 3, 6, 2);

  } else if (roll < 0.6) {

    // a small flame licking up from the rock
    let fh = round(10 + sin(frameCount * 0.25 + px) * 3 + (px % 5));

    fill(colors.glow[0], colors.glow[1], colors.glow[2], 230);
    rect(px, py - fh, 7, fh);

    fill(255, 210, 90, 230);
    rect(px + 1, py - round(fh * 0.7), 5, round(fh * 0.7));

    fill(255, 245, 190);
    rect(px + 2, py - round(fh * 0.35), 3, round(fh * 0.35));
  }
}


function drawBlobDecor(px, py, roll) {

  let colors = levelPalettes.blob;

  if (roll < 0.25) {

    // bubble cap: a pale stem with a round pink cap
    fill(colors.decorB);
    rect(px + 3, py - 9, 3, 9);

    fill(colors.decorA);
    rect(px - 1, py - 15, 11, 6);
    rect(px + 1, py - 17, 7, 2);

    fill(colors.decorB);
    rect(px + 2, py - 14, 2, 2);
    rect(px + 6, py - 12, 2, 2);

  } else if (roll < 0.45) {

    // soft moss tuft
    fill(colors.decorC);
    rect(px, py - 4, 12, 4);
    rect(px + 2, py - 7, 8, 3);
    rect(px + 4, py - 9, 3, 2);

  } else if (roll < 0.55) {

    // curled sprout
    fill(colors.decorC);
    rect(px + 3, py - 12, 2, 12);
    rect(px + 5, py - 14, 4, 2);
    rect(px + 9, py - 12, 2, 4);
  }
}


function drawFinalDecor(px, py, roll) {

  let colors = levelPalettes.final;

  if (roll < 0.3) {

    // a tall soft reed
    fill(colors.decorB);
    rect(px + 3, py - 16, 2, 16);

    fill(colors.decorC);
    rect(px + 1, py - 21, 6, 6);

  } else if (roll < 0.4) {

    // a small lamp post with a gold light
    let pulse = 0.5 + 0.5 * sin(frameCount * 0.05 + px);

    fill(colors.decorB);
    rect(px + 3, py - 22, 2, 22);
    rect(px, py - 28, 8, 6);

    fill(colors.decorA[0], colors.decorA[1], colors.decorA[2], 50 + pulse * 50);
    rect(px - 5, py - 33, 18, 16);

    fill(colors.decorA);
    rect(px + 2, py - 26, 4, 3);

  } else if (roll < 0.5) {

    // a short tuft
    fill(colors.decorB);
    rect(px, py - 5, 2, 5);
    rect(px + 3, py - 8, 2, 8);
    rect(px + 6, py - 4, 2, 4);
  }
}


function getLevel() {

  // finds the data for the planet we are on
  if (currentLevel === "pyro") {
    return pyroLevel;
  }

  if (currentLevel === "blob") {
    return blobLevel;
  }

  if (currentLevel === "final") {
    return finalLevel;
  }

  return tutorialLevel;
}


function getPlatforms() {

  return getLevel().platforms;
}


function getTriggers() {

  return getLevel().triggers;
}


function getNextLevel() {

  // the name of the next planet, or null if this is the last one
  let index = levelOrder.indexOf(currentLevel);

  if (index === -1 || index === levelOrder.length - 1) {

    return null;
  }

  return levelOrder[index + 1];
}


function loadLevel(name) {

  currentLevel = name;

  // fresh stars for this planet
  let template = getLevel().stars;

  stars = [];

  for (let i = 0; i < template.length; i++) {

    stars.push({
      x: template[i].x,
      y: template[i].y,
      collected: false,
      floating: template[i].floating === true
    });
  }

  // fresh conversations
  let triggers = getTriggers();

  for (let i = 0; i < triggers.length; i++) {

    triggers[i].done = false;
  }

  exitWarned = false;
  starGiftTimer = 0;

  // fresh weather, a fresh random sky, and the sky planet back at the start
  makeWeather();
  makeSkyStars();
  planetProgress = 0;

  // back to the start of the planet
  resetLevel();
}


function restartGame() {

  respawnTalkDone = false;
  respawnTalkPending = false;
  starPulse = 0;

  loadLevel(levelOrder[0]);

  // back to the title screen
  gameState = "start";
}

function drawPlant(px, py) {

  // stem
  fill(139, 91, 57);
  rect(px - 2, py - 16, 4, 16);

  // leaves
  fill(190, 139, 76);

  rect(px - 10, py - 16, 8, 4);
  rect(px + 2, py - 12, 8, 4);

  // glow
  fill(255, 224, 151);

  rect(px - 6, py - 20, 4, 4);
  rect(px + 2, py - 16, 4, 4);
}


// ============================================================
// SHARED DRAWING HELPERS
// ============================================================

function pseudo(n) {

  // a repeatable "random" number between 0 and 1 (the same n always gives the same answer)
  let v = sin(n * 12.9898) * 43758.5453;

  return v - floor(v);
}


function shade(a, b, amount) {

  // blends colour a toward colour b (colours are [r, g, b] lists)
  return lerpColor(color(a[0], a[1], a[2]), color(b[0], b[1], b[2]), amount);
}


function drawGradientSky(topC, bottomC) {

  let a = color(topC[0], topC[1], topC[2]);
  let b = color(bottomC[0], bottomC[1], bottomC[2]);

  // 10 chunky bands of 50px, so the gradient stays pixel art
  for (let i = 0; i < 10; i++) {

    fill(lerpColor(a, b, i / 9));
    rect(0, i * 50, GAME_W, 50);
  }
}


function drawPixelCircle(cx, cy, r, p, c) {

  // a circle made of rows of rectangles, so it stays pixel art
  // (r should be a multiple of p)
  fill(c);

  cx = round(cx);
  cy = round(cy);

  for (let row = -r; row < r; row += p) {

    let mid = row + p / 2;
    let half = sqrt(max(0, r * r - mid * mid));

    half = round(half / p) * p;

    rect(cx - half, cy + row, half * 2, p);
  }
}


function pixelHalf(r, row, p) {

  let mid = row + p / 2;

  return round(sqrt(max(0, r * r - mid * mid)) / p) * p;
}


function drawBubbleRing(cx, cy, r, p, c) {

  // just the outline of a pixel circle (r should be a multiple of p)
  cx = round(cx);
  cy = round(cy);

  fill(c);

  for (let row = -r; row < r; row += p) {

    let half = pixelHalf(r, row, p);

    if (row === -r || row === r - p) {

      rect(cx - half, cy + row, half * 2, p);

    } else {

      let inner = pixelHalf(r, row < 0 ? row + p : row - p, p);
      let edge = max(p, abs(half - inner));

      rect(cx - half, cy + row, edge, p);
      rect(cx + half - edge, cy + row, edge, p);
    }
  }
}


function pixelBlob(cx, cy, w, p, c) {

  // a small three-row ellipse
  fill(c);

  rect(cx - w / 2 + p, cy - p, w - 2 * p, p);
  rect(cx - w / 2, cy, w, p);
  rect(cx - w / 2 + p, cy + p, w - 2 * p, p);
}


function planetBand(cx, cy, r, rowY, p, c) {

  // a stripe across the planet at a given row
  let mid = rowY + p / 2;
  let half = sqrt(max(0, r * r - mid * mid));

  half = round(half / p) * p;

  fill(c);
  rect(cx - half, cy + rowY, half * 2, p);
}


function drawPixelPlanet(cx, cy, p, name) {

  // p = the size of one planet "pixel"; the planet is 11 pixels in radius
  let look = planetLooks[name];
  let r = 11 * p;

  cx = round(cx);
  cy = round(cy);

  // faint halo, outline, shadow side, lit body, highlight
  drawPixelCircle(cx, cy, r + 2 * p, p, [look.body[0], look.body[1], look.body[2], 30]);
  drawPixelCircle(cx, cy, r, p, look.outline);
  drawPixelCircle(cx, cy, r - p, p, look.dark);
  drawPixelCircle(cx - p, cy - p, r - 2 * p, p, look.body);
  drawPixelCircle(cx - 2 * p, cy - 2 * p, r - 5 * p, p, look.light);

  if (look.style === "bands") {

    // stripes across the planet
    planetBand(cx, cy, r - p, -2 * p, p, look.dark);
    planetBand(cx, cy, r - p, 3 * p, p, look.dark);
    planetBand(cx, cy, r - p, 4 * p, p, look.dark);
  }

  if (look.style === "cracks") {

    // glowing cracks that pulse slowly
    let pulse = 190 + sin(frameCount * 0.05) * 50;

    let cracks = [
      [-3, -5, 3, 1], [-3, -4, 1, 3], [-2, -1, 4, 1],
      [1, -1, 1, 3], [-1, 2, 3, 1], [-5, 2, 1, 3],
      [-4, 4, 3, 1], [2, 3, 1, 3], [3, -4, 2, 1]
    ];

    fill(look.glow[0], look.glow[1], look.glow[2], pulse);

    for (let i = 0; i < cracks.length; i++) {

      rect(cx + cracks[i][0] * p, cy + cracks[i][1] * p, cracks[i][2] * p, cracks[i][3] * p);
    }
  }

  if (look.style === "spots") {

    // soft patches
    pixelBlob(cx + 2 * p, cy + p, 6 * p, p, look.dark);
    pixelBlob(cx - 4 * p, cy + 3 * p, 4 * p, p, look.dark);
    pixelBlob(cx - p, cy - 4 * p, 4 * p, p, look.light);
  }
}


function updateProgress() {

  // how far Periwisp is through the level: 0 at the start, 1 near the exit
  let target = constrain((x - 80) / (getLevelWidth() - 80 - 120), 0, 1);

  // glide toward it so nothing jumps
  planetProgress = lerp(planetProgress, target, 0.05);
}


function drawNextPlanet() {

  updateProgress();

  let next = getNextLevel();

  // the last planet has nothing after it
  if (next === null) {
    return;
  }

  // the planet travels left to right as Periwisp gets closer to it
  let startX = 120;
  let endX = GAME_W - 120;

  // one fixed size
  let pixelSize = 4;

  let planetX = lerp(startX, endX, planetProgress);
  let planetY = 135 - sin(planetProgress * PI) * 35;

  drawPixelPlanet(planetX, planetY, pixelSize, next);
}


function makeSkyStars() {

  // a fresh random sky: different every time, with no pattern
  skyStars = [];

  for (let i = 0; i < 90; i++) {

    // more stars high up, fewer near the horizon
    let sx = random(1200);
    let sy = pow(random(), 1.7) * 340;

    // sometimes put a star near an existing one, so they clump naturally
    if (i > 8 && random() < 0.35) {

      let buddy = skyStars[floor(random(skyStars.length))];

      sx = buddy.x + random(-40, 40);
      sy = constrain(buddy.y + random(-25, 25), 0, 340);
    }

    // mostly tiny, a few bigger, and a rare sparkle
    let roll = random();
    let size = 1;

    if (roll > 0.55) {
      size = 2;
    }

    if (roll > 0.88) {
      size = 3;
    }

    skyStars.push({
      x: sx,
      y: round(sy),
      size: size,
      sparkle: roll > 0.97,
      phase: random(TWO_PI),
      speed: random(0.02, 0.07)
    });
  }
}


function drawSkyStars() {

  let c = levelPalettes[currentLevel].stars;
  let scroll = round(camX * 0.1);

  for (let i = 0; i < skyStars.length; i++) {

    let s = skyStars[i];

    // wrap around a sky that is 1200px wide
    let sx = round(((s.x - scroll) % 1200 + 1200) % 1200);

    if (sx > GAME_W) {
      continue;
    }

    // slow twinkle
    fill(c[0], c[1], c[2], 150 + 105 * sin(frameCount * s.speed + s.phase));

    rect(sx, s.y, s.size, s.size);

    // a rare bright sparkle: a small plus shape
    if (s.sparkle) {

      rect(sx - 3, s.y, 3, s.size);
      rect(sx + s.size, s.y, 3, s.size);
      rect(sx, s.y - 3, s.size, 3);
      rect(sx, s.y + s.size, s.size, 3);
    }
  }
}


function drawDepthHaze(fadeStart) {

  // misty glow at the bottom of the screen, so gaps look deep instead of dark
  let c = levelPalettes[currentLevel].haze;

  let bands = floor((400 - fadeStart) / 10);

  // fade in from fadeStart down to y = 400, in chunky 10px steps
  for (let i = 0; i < bands; i++) {

    fill(c[0], c[1], c[2], 255 * (i / bands));
    rect(0, fadeStart + i * 10, GAME_W, 10);
  }

  // solid below
  fill(c);
  rect(0, 400, GAME_W, GAME_H - 400);
}


function ridgeTopY(worldX, baseY, amplitude, spacing, jagged) {

  // the height of a ridge at one spot (in 8px steps, so it stays pixel art)
  let wave;

  if (jagged) {

    // triangle wave: sharp peaks like spires
    let t = (worldX / spacing) % 2;
    wave = abs(t - 1) * 2 - 1;
    wave = wave + 0.4 * sin(worldX / (spacing * 0.31));

  } else {

    // smooth rolling hills
    wave = sin(worldX / spacing) + 0.5 * sin(worldX / (spacing * 0.45) + 1.3);
  }

  return round((baseY - wave * amplitude) / 8) * 8;
}


function drawRidge(parallax, baseY, amplitude, spacing, jagged, c) {

  // a silhouette of hills or spires made of 8px columns (so it stays pixel art)
  // parallax: how much it scrolls (smaller = farther away)
  // the columns are locked to the world, so the shape never shimmers while scrolling
  let step = 8;
  let scroll = round(camX * parallax);
  let first = floor(scroll / step) * step;

  fill(c);

  for (let wx = first; wx < scroll + GAME_W + step; wx += step) {

    let topY = ridgeTopY(wx, baseY, amplitude, spacing, jagged);

    rect(wx - scroll, topY, step, GAME_H - topY);
  }
}


function drawFloatingIslands(parallax, count, minY, maxY, minW, maxW, c, look) {

  // distant floating rocks that repeat as you scroll (smaller parallax = farther away)
  // look: null, or extras like { glow, moss, vines, bulb, waterfall } (each one a colour)
  let tileW = 1100;
  let scroll = round(camX * parallax);
  let salt = parallax * 100;

  if (!look) {
    look = {};
  }

  for (let i = 0; i < count; i++) {

    // each island gets a repeatable position and size from its number
    let w = round(minW + pseudo(i * 5.9 + 5 + salt) * (maxW - minW));
    let sy = round(minY + pseudo(i * 3.7 + 11 + salt) * (maxY - minY));
    let baseX = pseudo(i * 7.13 + salt) * tileW;

    // wrap around so the layer never runs out
    let sx = round(((baseX - scroll) % tileW + tileW) % tileW) - 200;

    fill(c);

    // a small mound on top
    rect(sx + round(w * 0.2), sy - 6, round(w * 0.5), 6);
    rect(sx + round(w * 0.3), sy - 12, round(w * 0.22), 6);

    // the rock: rows of 6px, chunky at the top and narrowing toward the bottom
    let rows = floor(w / 10);

    for (let k = 0; k < rows; k++) {

      let t = k / (rows - 1);
      let inset = floor(w * 0.4 * pow(t, 1.7)) + floor(pseudo(i * 13 + k) * 3);

      rect(sx + inset, sy + k * 6, w - inset * 2, 6);
    }

    let tipY = sy + rows * 6;

    // moss on top: a lighter cap with a few drips down the sides
    if (look.moss) {

      fill(look.moss);

      rect(sx + round(w * 0.2), sy - 6, round(w * 0.5), 6);
      rect(sx + round(w * 0.3), sy - 12, round(w * 0.22), 6);
      rect(sx, sy, w, 6);

      rect(sx + 4, sy + 6, 6, 8);
      rect(sx + w - 12, sy + 6, 6, 12);
      rect(sx + round(w * 0.45), sy + 6, 8, 6);
    }

    // a waterfall pouring from every other island down into the mist
    if (look.waterfall && i % 2 === 0) {

      let wf = look.waterfall;
      let wx = sx + floor(w / 2) - 2;
      let wLen = 470 - tipY;

      fill(wf[0], wf[1], wf[2], 95);
      rect(wx, tipY - 6, 6, wLen);

      // bright bits running down the stream
      for (let d = 0; d < 6; d++) {

        let dy = (frameCount * 1.5 + d * 53 + i * 29) % wLen;

        fill(wf[0], wf[1], wf[2], 210);
        rect(wx + 1, round(tipY + dy), 4, 10);
      }
    }

    // vines hanging from the sides and the bottom, each with a small glowing bulb
    if (look.vines) {

      let vineX = [sx + 2, sx + w - 4, sx + floor(w / 2)];
      let vineY = [sy + 6, sy + 6, tipY - 6];

      for (let n = 0; n < 3; n++) {

        let len = 28 + floor(pseudo(i * 7 + n * 3) * 34);
        let lastX = vineX[n];

        fill(look.vines);

        for (let k = 0; k < len / 4; k++) {

          lastX = round(vineX[n] + sin(frameCount * 0.02 + k * 0.4 + i + n) * 2);
          rect(lastX, vineY[n] + k * 4, 2, 4);
        }

        if (look.bulb) {

          let pulse = 0.5 + 0.5 * sin(frameCount * 0.05 + i * 2 + n);

          fill(look.bulb[0], look.bulb[1], look.bulb[2], 40 + pulse * 40);
          rect(lastX - 3, vineY[n] + len - 2, 8, 8);

          fill(look.bulb[0], look.bulb[1], look.bulb[2], 150 + pulse * 100);
          rect(lastX - 1, vineY[n] + len, 4, 4);
        }
      }
    }

    // glowing underside and a droplet that falls and fades
    if (look.glow) {

      let glow = look.glow;

      fill(glow[0], glow[1], glow[2], 140);
      rect(sx + floor(w / 2) - 6, tipY - 6, 12, 6);

      let fall = (frameCount * 0.6 + i * 23) % 50;

      fill(glow[0], glow[1], glow[2], 200 - fall * 4);
      rect(sx + floor(w / 2) - 1, round(tipY + fall), 2, 4);
    }
  }
}


function drawSun(cx, cy) {

  // a big bright sun: soft rings of light, a glowing disc and slowly turning rays
  let pulse = 0.5 + 0.5 * sin(frameCount * 0.03);

  drawPixelCircle(cx, cy, 100, 5, [255, 252, 225, 20]);
  drawPixelCircle(cx, cy, 80, 5, [255, 252, 225, 30]);
  drawPixelCircle(cx, cy, 60, 5, [255, 253, 235, 55]);

  // eight blocky rays that turn very slowly
  for (let n = 0; n < 8; n++) {

    let angle = frameCount * 0.003 + n * PI / 4;

    for (let j = 0; j < 9; j++) {

      let r = 62 + j * 11;
      let size = 8 - floor(j / 2);

      fill(255, 253, 235, 70 + pulse * 40 - j * 5);

      rect(round(cx + cos(angle) * r) - floor(size / 2), round(cy + sin(angle) * r) - floor(size / 2), size, size);
    }
  }

  // the sun itself: a golden rim, a bright disc and a white-hot centre
  drawPixelCircle(cx, cy, 45, 5, [255, 210, 100, 255]);
  drawPixelCircle(cx, cy, 40, 5, [255, 246, 190, 255]);
  drawPixelCircle(cx, cy, 30, 5, [255, 252, 225, 255]);
  drawPixelCircle(cx - 5, cy - 5, 15, 5, [255, 255, 248, 255]);
}


function drawClouds(parallax, count, minY, maxY, cLight, cShade) {

  // soft pixel clouds drifting slowly to the right
  let tileW = 1100;
  let scroll = round(camX * parallax);
  let salt = parallax * 77;

  for (let i = 0; i < count; i++) {

    let w = 70 + floor(pseudo(i * 4.4 + salt) * 90);
    let cy = round(minY + pseudo(i * 2.2 + 5 + salt) * (maxY - minY));
    let baseX = pseudo(i * 6.6 + 1 + salt) * tileW;

    // drifts right slowly, and wraps around
    let cx = round(((baseX - scroll + frameCount * 0.12) % tileW + tileW) % tileW) - 200;

    // the lit puffs
    fill(cLight);

    rect(cx, cy + 6, w, 8);
    rect(cx + round(w * 0.12), cy, round(w * 0.3), 8);
    rect(cx + round(w * 0.42), cy - 6, round(w * 0.3), 14);
    rect(cx + round(w * 0.72), cy + 2, round(w * 0.18), 6);

    // the shaded underside
    fill(cShade);

    rect(cx + 4, cy + 12, w - 8, 4);
    rect(cx + 10, cy + 16, w - 20, 3);
  }
}


function drawCloudBank(parallax, baseY, bumpW, bumpH, c) {

  // a rolling bank of round cloud bumps, filled down to the bottom of the screen
  // (columns are locked to the world, so the shape never shimmers while scrolling)
  let step = 6;
  let scroll = round(camX * parallax);
  let first = floor(scroll / step) * step;

  fill(c);

  for (let wx = first; wx < scroll + GAME_W + step; wx += step) {

    let topY = baseY - abs(sin(wx / bumpW)) * bumpH - abs(sin(wx / (bumpW * 0.4) + 1)) * bumpH * 0.4;

    topY = round(topY / 3) * 3;

    rect(wx - scroll, topY, step, GAME_H - topY);
  }
}


function drawCloudSea() {

  let colors = levelPalettes.tutorial;

  // three banks of clouds far below, getting brighter toward the front
  drawCloudBank(0.18, 425, 36, 10, colors.cloudBack);
  drawCloudBank(0.34, 447, 30, 12, colors.cloudMid);
  drawCloudBank(0.55, 472, 26, 12, colors.cloudFront);
}


function drawRidgeTufts(parallax, baseY, amplitude, spacing, jagged, stalkC, bloomC) {

  // tiny flowers scattered along a ridge (not evenly spaced)
  let scroll = round(camX * parallax);
  let first = floor(scroll / 48);

  for (let n = first; n < first + 19; n++) {

    if (pseudo(n * 3.3 + 1) < 0.45) {
      continue;
    }

    let wx = n * 48 + floor(pseudo(n * 1.7) * 40);
    let topY = ridgeTopY(floor(wx / 8) * 8, baseY, amplitude, spacing, jagged);
    let h = 8 + floor(pseudo(n * 5.1) * 10);
    let sx = wx - scroll;

    fill(stalkC);
    rect(sx, topY - h, 2, h);

    fill(bloomC);
    rect(sx - 2, topY - h - 4, 6, 4);
    rect(sx, topY - h - 6, 2, 2);
  }
}


// ============================================================
// PYRO SCENERY
// ============================================================

function drawAshClouds(parallax, count, minY, maxY, c, glow) {

  // heavy dark clouds with a glowing underside, drifting slowly to the left
  let tileW = 1200;
  let scroll = round(camX * parallax);
  let salt = parallax * 61;

  for (let i = 0; i < count; i++) {

    let w = 150 + floor(pseudo(i * 4.4 + salt) * 110);
    let cy = round(minY + pseudo(i * 2.2 + 5 + salt) * (maxY - minY));
    let baseX = pseudo(i * 6.6 + 1 + salt) * tileW;
    let cx = round(((baseX - scroll - frameCount * 0.1) % tileW + tileW) % tileW) - 250;

    fill(c);

    rect(cx, cy + 10, w, 16);
    rect(cx + round(w * 0.08), cy + 2, round(w * 0.35), 12);
    rect(cx + round(w * 0.4), cy - 8, round(w * 0.4), 22);
    rect(cx + round(w * 0.2), cy + 24, round(w * 0.6), 8);

    // lava light on the underside
    fill(glow[0], glow[1], glow[2], 110);

    rect(cx + round(w * 0.2), cy + 32, round(w * 0.6), 3);
    rect(cx + round(w * 0.3), cy + 35, round(w * 0.4), 2);
  }
}


function drawVolcano(parallax, wx, baseY, h, c, lava) {

  // a huge far volcano: glowing crater, lava streaks and a spray of embers
  let scroll = round(camX * parallax);
  let cx = ((wx - scroll) % 1600 + 1600) % 1600 - 400;

  // the cone: rows getting wider toward the bottom
  fill(c);

  for (let k = 0; k < floor(h / 8); k++) {

    let half = 16 + k * 7;

    rect(cx - half, baseY - h + k * 8, half * 2, 8);
  }

  // glowing crater
  fill(lava[0], lava[1], lava[2], 230);
  rect(cx - 20, baseY - h - 2, 40, 6);

  fill(255, 215, 120, 200);
  rect(cx - 10, baseY - h, 20, 3);

  // lava streaks running down the slope
  for (let n = 0; n < 3; n++) {

    let sx = cx + (n - 1) * 16;
    let run = (frameCount * 0.6 + n * 37) % (h * 0.75);

    fill(lava[0], lava[1], lava[2], 90);
    rect(sx - 2, baseY - h + 8, 4, round(h * 0.6));

    fill(255, 190, 90, 220);
    rect(sx - 2, round(baseY - h + 8 + run), 4, 10);
  }

  // smoke rising from the crater
  for (let k = 0; k < 6; k++) {

    fill(40, 14, 20, 130 - k * 18);
    rect(round(cx - 16 - k * 3 + sin(frameCount * 0.02 + k) * 8), baseY - h - 18 - k * 18, 32 + k * 8, 16);
  }

  // glowing embers thrown up in arcs
  for (let n = 0; n < 8; n++) {

    let t = ((frameCount * 0.9 + n * 23) % 100) / 100;
    let side = 1;

    if (n % 2 === 1) {
      side = -1;
    }

    let ex = cx + side * t * (30 + n * 9);
    let ey = baseY - h - 6 - sin(t * PI) * (70 + n * 6) + t * t * 40;

    fill(255, 160, 60, 255 * (1 - t));
    rect(round(ex), round(ey), 4, 4);
  }
}


function drawLavaSea() {

  // the lava far below the gaps: waves, popping bubbles and flames leaping up
  let scroll = camX * 0.5;

  // rows of glowing waves, darker the deeper they are
  for (let i = 0; i < 5; i++) {

    fill(shade([255, 165, 60], [150, 40, 20], i / 4));

    for (let sx = 0; sx < GAME_W + 8; sx += 8) {

      let wy = 408 + i * 20 + round(sin((sx + scroll) / 26 + frameCount * 0.05 + i * 1.3) * 3);

      rect(sx, wy, 8, 4);
    }
  }

  // bubbles that grow and pop
  for (let b = 0; b < 9; b++) {

    let phase = (frameCount * 0.015 + b * 0.37) % 1;
    let bx = round(((pseudo(b * 7.7) * 900 - scroll * 0.6) % 900 + 900) % 900) - 50;
    let by = round(425 + pseudo(b * 3.1) * 65);
    let size = round(2 + phase * 12);

    fill(255, 205, 100, 220 * (1 - phase));

    rect(bx, by, size, 2);
    rect(bx, by + size - 2, size, 2);
    rect(bx, by, 2, size);
    rect(bx + size - 2, by, 2, size);
  }

  // flames leaping up from the surface
  for (let f = 0; f < 7; f++) {

    let t = (frameCount * 0.02 + f * 0.29) % 1;
    let fh = round(sin(t * PI) * 46);
    let fx = round(((pseudo(f * 9.1 + 2) * 900 - scroll * 0.8) % 900 + 900) % 900) - 50;

    if (fh > 4) {

      fill(255, 110, 30, 230);
      rect(fx - 6, 416 - round(fh * 0.5), 12, round(fh * 0.5));

      fill(255, 175, 60, 230);
      rect(fx - 4, 416 - round(fh * 0.8), 8, round(fh * 0.4));

      fill(255, 235, 150, 240);
      rect(fx - 2, 416 - fh, 4, round(fh * 0.3));
    }
  }
}


function drawFangs(parallax, c) {

  // dark jagged teeth hanging from the top of the screen
  // (columns are locked to the world, so they never shimmer while scrolling)
  let step = 8;
  let scroll = round(camX * parallax);
  let first = floor(scroll / step) * step;

  fill(c);

  for (let wx = first; wx < scroll + GAME_W + step; wx += step) {

    let tooth = floor(wx / 92);
    let t = (wx / 46) % 2;
    let h = 8 + abs(t - 1) * 30 + pseudo(tooth * 2.9) * 14;

    rect(wx - scroll, 0, step, round(h / 4) * 4);
  }
}


function drawMagmaSpires(parallax, baseY, count, rockC, glowC, size, glowAlpha) {

  // clusters of leaning obsidian spires with cracked, pulsing lava veins
  let tileW = 1200;
  let scroll = round(camX * parallax);
  let salt = parallax * 50;

  for (let i = 0; i < count; i++) {

    let baseX = pseudo(i * 8.3 + 4 + salt) * tileW;
    let sx = round(((baseX - scroll) % tileW + tileW) % tileW) - 150;

    let lean = 1;

    if (pseudo(i * 5.7 + salt) > 0.5) {
      lean = -1;
    }

    // heat pooling at the foot of the spires
    fill(glowC[0], glowC[1], glowC[2], glowAlpha * 0.4);
    rect(sx - 50, baseY - 6, 100, 6);
    rect(sx - 30, baseY - 12, 60, 6);

    for (let s = 0; s < 3; s++) {

      let h = round(size * (0.5 + pseudo(i * 3.1 + s * 7 + salt) * 0.8) / 8) * 8;
      let ox = (s - 1) * 24;
      let rows = floor(h / 8);

      // the outer two lean away from the middle one
      let dir = lean;

      if (s !== 1) {
        dir = s - 1;
      }

      let tipX = sx + ox;
      let tipY = baseY - 8;

      for (let k = 0; k < rows; k++) {

        let t = k / rows;
        let w = max(4, round(20 * (1 - t) / 2) * 2);
        let cx = sx + ox + dir * round(t * t * 22);
        let ry = baseY - 8 - k * 8;

        fill(rockC);
        rect(cx - w / 2, ry, w, 8);

        // a broken seam of lava running up the spire
        if (k > 0 && k % 4 !== 3) {

          fill(glowC[0], glowC[1], glowC[2], glowAlpha * (0.6 + 0.4 * sin(frameCount * 0.06 + k * 0.5 + i)));
          rect(cx - 1, ry, 2, 8);
        }

        tipX = cx;
        tipY = ry;
      }

      // glowing tip
      fill(255, 200, 100, glowAlpha);
      rect(tipX - 2, tipY - 4, 4, 4);
    }

    // sparks rising off the cluster
    for (let n = 0; n < 4; n++) {

      let t = ((frameCount * 0.5 + n * 25 + i * 40) % 100) / 100;

      fill(255, 170, 70, glowAlpha * (1 - t));
      rect(round(sx + (n - 1.5) * 14 + sin(frameCount * 0.05 + n) * 4), round(baseY - 30 - t * size), 3, 3);
    }
  }
}


// ============================================================
// BLOB SCENERY
// ============================================================

function drawBubbleLayer(layer) {

  // 0 = far and big, 1 = middle, 2 = near and small
  let settings = [
    { count: 6,  p: 6, radii: [18, 24, 30], speed: 0.2,  par: 0.05, alpha: 60 },
    { count: 9,  p: 3, radii: [9, 12, 15],  speed: 0.45, par: 0.15, alpha: 100 },
    { count: 10, p: 2, radii: [4, 6, 8],    speed: 0.8,  par: 0.35, alpha: 150 }
  ];

  let s = settings[layer];

  for (let i = 0; i < s.count; i++) {

    let r = s.radii[i % s.radii.length];
    let baseX = pseudo(i * 7.1 + layer * 13) * 1000;
    let sway = sin(frameCount * 0.02 + i * 1.7) * 8;

    let bx = round(((baseX - camX * s.par + sway) % 1000 + 1000) % 1000) - 100;

    let rise = (frameCount * s.speed + pseudo(i * 3.3 + layer * 5) * 560) % 560;
    let by = round(500 - rise - r);

    drawPixelCircle(bx, by, r, s.p, [255, 235, 245, 14]);
    drawBubbleRing(bx, by, r, s.p, [255, 235, 245, s.alpha]);

    // a little shine
    fill(255, 255, 255, s.alpha + 60);
    rect(round(bx - r * 0.55), round(by - r * 0.6), s.p * 2, s.p);
  }
}


function drawSkyJellies(c, count) {

  // soft glowing jellyfish drifting through the air
  for (let i = 0; i < count; i++) {

    let jx = round(((pseudo(i * 9.7 + 3) * 1000 - camX * 0.09 + frameCount * 0.15 * (1 + (i % 2) * 0.5)) % 1000 + 1000) % 1000) - 100;
    let jy = round(90 + pseudo(i * 4.1) * 150 + sin(frameCount * 0.03 + i * 2) * 10);
    let pulse = 0.5 + 0.5 * sin(frameCount * 0.05 + i);
    let w = 24 + (i % 3) * 8;

    // bell
    fill(c[0], c[1], c[2], 70 + pulse * 40);

    rect(jx - w / 2 + 6, jy - 12, w - 12, 4);
    rect(jx - w / 2 + 2, jy - 8, w - 4, 4);
    rect(jx - w / 2, jy - 4, w, 6);

    fill(c[0], c[1], c[2], 150 + pulse * 60);
    rect(jx - round(w / 4), jy - 8, round(w / 2), 3);

    // tendrils that sway
    for (let t = 0; t < 4; t++) {

      for (let k = 0; k < 5; k++) {

        fill(c[0], c[1], c[2], 120 - k * 20);

        rect(round(jx - w / 2 + 4 + t * (w - 8) / 3 + sin(frameCount * 0.06 + k * 0.7 + t + i) * 2), jy + 2 + k * 4, 2, 4);
      }
    }
  }
}


function drawFireflies(c, count) {

  // little glowing lights that wander slowly
  for (let i = 0; i < count; i++) {

    let fx = pseudo(i * 6.1) * 820 + sin(frameCount * 0.01 + i * 1.7) * 30;
    let fy = 200 + pseudo(i * 2.9 + 3) * 190 + sin(frameCount * 0.013 + i * 2.3) * 18;
    let glow = 0.5 + 0.5 * sin(frameCount * 0.05 + i * 3.1);

    fill(c[0], c[1], c[2], 35 + glow * 40);
    rect(round(fx) - 3, round(fy) - 3, 8, 8);

    fill(c[0], c[1], c[2], 120 + glow * 135);
    rect(round(fx), round(fy), 3, 3);
  }
}


function drawLightShafts() {

  // soft diagonal beams of light, drifting very slowly
  let scroll = round(camX * 0.05);

  for (let i = 0; i < 3; i++) {

    let baseX = ((i * 330 + 140 - scroll + frameCount * 0.05) % 1000 + 1000) % 1000 - 100;
    let beamW = 26 + i * 12;

    fill(255, 246, 205, 22 + i * 6);

    // the beam leans to the right as it goes down (rows of 6px)
    for (let row = 0; row < 330; row += 6) {

      rect(round(baseX + row * 0.45), row, beamW, 6);
    }
  }
}


function drawGiantCaps(parallax, baseY, c) {

  // huge soft mushroom shapes far in the distance
  let tileW = 1000;
  let scroll = round(camX * parallax);

  fill(c);

  for (let i = 0; i < 5; i++) {

    let capW = 50 + floor(pseudo(i * 4.3 + 2) * 50);
    let stemH = 40 + floor(pseudo(i * 6.1 + 9) * 50);
    let baseX = pseudo(i * 9.7 + 1) * tileW;

    let sx = round(((baseX - scroll) % tileW + tileW) % tileW) - 120;
    let top = baseY - stemH;

    // stem
    rect(sx + round(capW / 2) - 6, top, 12, stemH + 20);

    // cap: three stepped rows
    rect(sx, top, capW, 8);
    rect(sx + 8, top - 8, capW - 16, 8);
    rect(sx + 18, top - 14, capW - 36, 6);
  }
}


function drawDriftingRocks(c) {

  // a few small rocks drifting slowly across the sky, right to left
  for (let i = 0; i < 4; i++) {

    let rx = ((pseudo(i * 5.1) * 900 - frameCount * (0.12 + i * 0.04)) % 900 + 900) % 900 - 50;
    let ry = 55 + pseudo(i * 3.3 + 7) * 190;

    pixelBlob(round(rx), round(ry), 12 + (i % 3) * 6, 3, [c[0], c[1], c[2], 170]);
  }
}


// ============================================================
// FINAL SCENERY
// ============================================================

function homeTreeX() {

  // where the great lantern tree stands on screen
  return 590 - round(camX * 0.08);
}


function drawAurora() {

  // slow ribbons of light: gold, ember and pink, the colours of the places Periwisp has been
  let scroll = round(camX * 0.04);
  let first = floor(scroll / 8) * 8;
  let strength = 0.6 + 0.4 * planetProgress;

  let ribbons = [
    { c: [255, 200, 90],  y: 110, a: 34, ph: 0 },
    { c: [255, 120, 70],  y: 150, a: 26, ph: 2 },
    { c: [245, 160, 205], y: 78,  a: 30, ph: 4 }
  ];

  for (let r = 0; r < ribbons.length; r++) {

    let rb = ribbons[r];

    for (let wx = first; wx < scroll + GAME_W + 8; wx += 8) {

      let wy = rb.y + round(sin(wx / 90 + frameCount * 0.01 + rb.ph) * 22 + sin(wx / 37 + frameCount * 0.015) * 6);

      for (let k = 0; k < 5; k++) {

        fill(rb.c[0], rb.c[1], rb.c[2], rb.a * strength * (1 - k / 5));
        rect(wx - scroll, wy + k * 10, 8, 10);
      }
    }
  }
}


function drawConstellations() {

  let scroll = round(camX * 0.05);

  let groups = [
    [[380, 50], [430, 90], [470, 58], [520, 100], [500, 40]],
    [[700, 60], [740, 95], [780, 55]]
  ];

  for (let g = 0; g < groups.length; g++) {

    let pts = groups[g];

    // faint dotted lines between the stars
    fill(235, 225, 255, 70);

    for (let i = 0; i < pts.length - 1; i++) {

      let a = pts[i];
      let b = pts[i + 1];
      let steps = floor(dist(a[0], a[1], b[0], b[1]) / 7);

      for (let s = 0; s <= steps; s++) {

        rect(round(lerp(a[0], b[0], s / steps) - scroll), round(lerp(a[1], b[1], s / steps)), 2, 2);
      }
    }

    // the stars themselves
    for (let i = 0; i < pts.length; i++) {

      let tw = 0.5 + 0.5 * sin(frameCount * 0.05 + i * 2 + g);
      let px = pts[i][0] - scroll;
      let py = pts[i][1];

      fill(255, 235, 170, 140 + 115 * tw);
      rect(px - 2, py - 2, 4, 4);

      fill(255, 235, 170, 100 * tw);
      rect(px - 5, py - 1, 10, 2);
      rect(px - 1, py - 5, 2, 10);
    }
  }
}


function drawHomeSun() {

  // the sun rises from behind the lake as Periwisp gets further
  let cx = 330;
  let cy = round(lerp(430, 372, planetProgress));

  drawPixelCircle(cx, cy, 120, 6, [255, 205, 120, 18]);
  drawPixelCircle(cx, cy, 90, 6, [255, 205, 120, 30]);
  drawPixelCircle(cx, cy, 60, 6, [255, 225, 160, 70]);
  drawPixelCircle(cx, cy, 36, 6, [255, 240, 200, 255]);
}


function drawMemoryPlanets() {

  // small ghostly versions of the planets Periwisp has visited, joined by a dotted trail to home
  let scroll = round(camX * 0.03);
  let names = ["tutorial", "pyro", "blob"];
  let xs = [90, 200, 310];
  let ys = [125, 80, 128];

  let pts = [];

  for (let n = 0; n < 3; n++) {

    pts.push([xs[n] - scroll, ys[n] + round(sin(frameCount * 0.01 + n * 2) * 4)]);
  }

  // the last stop on the trail is the great tree
  pts.push([homeTreeX(), 70]);

  fill(255, 215, 140, 90);

  for (let n = 0; n < pts.length - 1; n++) {

    for (let s = 0; s <= 16; s++) {

      let t = s / 16;

      rect(round(lerp(pts[n][0], pts[n + 1][0], t)), round(lerp(pts[n][1], pts[n + 1][1], t) - sin(t * PI) * 18), 2, 2);
    }
  }

  for (let n = 0; n < 3; n++) {

    drawPixelPlanet(pts[n][0], pts[n][1], 2, names[n]);

    // dim them, so they feel like memories
    drawPixelCircle(pts[n][0], pts[n][1], 22, 2, [20, 14, 52, 90]);
  }
}


function drawHomeTree() {

  let cx = homeTreeX();
  let base = 392;
  let pulse = 0.5 + 0.5 * sin(frameCount * 0.04);

  let lampCols = [[255, 205, 120], [255, 125, 75], [245, 160, 205]];

  // golden light spilling out of the tree
  drawPixelCircle(cx, 220, 132, 6, [255, 205, 120, 12 + planetProgress * 14]);

  // little island
  fill(30, 22, 66);
  rect(cx - 90, base - 10, 180, 10);
  rect(cx - 60, base - 16, 120, 6);

  // roots and trunk
  rect(cx - 44, base - 14, 88, 6);
  rect(cx - 30, base - 20, 60, 6);

  for (let k = 0; k < 14; k++) {

    let w = 40 - floor(k / 3) * 4;

    rect(cx - w / 2, base - 24 - k * 8, w, 8);
  }

  // the canopy: soft overlapping lobes, lighter toward the top left
  drawPixelCircle(cx, 165, 96, 6, [34, 24, 72]);
  drawPixelCircle(cx - 74, 188, 60, 6, [34, 24, 72]);
  drawPixelCircle(cx + 74, 182, 66, 6, [34, 24, 72]);
  drawPixelCircle(cx, 110, 60, 6, [38, 28, 80]);
  drawPixelCircle(cx - 20, 150, 72, 6, [48, 36, 94]);
  drawPixelCircle(cx - 30, 135, 48, 6, [60, 46, 112]);

  // a hollow glowing in the trunk, shaped like Periwisp's own light
  let by = base - 60;

  fill(255, 205, 120, 20 + pulse * 20);
  rect(cx - 16, by - 18, 32, 32);

  fill(150, 105, 0);
  rect(cx - 6, by - 10, 12, 3);
  rect(cx - 8, by - 7, 16, 12);
  rect(cx - 6, by + 5, 12, 3);

  fill(230, 170, 40, 200 + pulse * 55);
  rect(cx - 4, by - 7, 8, 3);
  rect(cx - 6, by - 4, 12, 8);
  rect(cx - 4, by + 4, 8, 3);

  fill(255, 235, 150);
  rect(cx - 2, by - 2, 4, 6);

  // lanterns from every planet hanging in the branches
  for (let i = 0; i < 15; i++) {

    let lc = lampCols[i % 3];
    let lx = cx + round((pseudo(i * 3.7 + 1) - 0.5) * 200);
    let ly = 160 + round(pseudo(i * 5.3 + 2) * 100);
    let sway = round(sin(frameCount * 0.03 + i) * 2);
    let f = 0.7 + 0.3 * sin(frameCount * 0.07 + i * 1.9);

    fill(20, 14, 46);
    rect(lx, ly - 16, 2, 16);

    fill(lc[0], lc[1], lc[2], 45 * f);
    rect(lx + sway - 7, ly - 6, 16, 18);

    fill(lc[0], lc[1], lc[2], 255 * f);
    rect(lx + sway - 2, ly - 2, 6, 8);

    fill(255, 245, 210);
    rect(lx + sway, ly, 2, 3);
  }
}


function drawLake() {

  let colors = levelPalettes.final;
  let dawn = planetProgress;

  // the water: from a bright reflection at the horizon down to deep indigo (chunky bands)
  let near = lerpColor(color(110, 84, 152), color(244, 186, 128), dawn * 0.8);
  let deep = color(colors.waterDeep[0], colors.waterDeep[1], colors.waterDeep[2]);

  for (let i = 0; i < 9; i++) {

    fill(lerpColor(near, deep, i / 8));
    rect(0, 392 + i * 12, GAME_W, 12);
  }

  // a thin bright line where the sky meets the water
  fill(255, 226, 160, 60 + dawn * 120);
  rect(0, 392, GAME_W, 2);

  // the stars reflected as little shimmering dashes
  let scroll = round(camX * 0.1);

  for (let i = 0; i < skyStars.length; i++) {

    let s = skyStars[i];
    let sx = round(((s.x - scroll) % 1200 + 1200) % 1200);

    if (sx > GAME_W || s.y < 60) {
      continue;
    }

    let ry = 394 + round((340 - s.y) * 0.3);
    let shimmer = round(sin(frameCount * 0.06 + i) * 3);

    fill(235, 225, 255, 70 + 50 * sin(frameCount * 0.05 + s.phase));
    rect(sx + shimmer - 2, ry, 4 + s.size * 2, 1 + (i % 2));
  }

  // slow ripples
  for (let k = 0; k < 5; k++) {

    let t = (frameCount * 0.012 + k * 0.31) % 1;
    let w = round(t * 50);
    let rx = 100 + k * 170;
    let ry = 404 + (k % 3) * 16;

    fill(255, 226, 160, 90 * (1 - t));
    rect(rx - w, ry, w * 2, 1);
    rect(rx - w + 4, ry + 3, max(0, w * 2 - 8), 1);
  }
}


function drawLanternTowers(parallax, count, baseY, minH, maxH, c) {

  // tall thin towers topped with a lamp; the lit ones glow gold, ember or pink
  let tileW = 1000;
  let scroll = round(camX * parallax);
  let salt = parallax * 90;

  let lampCols = [[255, 205, 120], [255, 125, 75], [245, 160, 205]];

  for (let i = 0; i < count; i++) {

    let baseX = pseudo(i * 8.1 + salt) * tileW;
    let sx = round(((baseX - scroll) % tileW + tileW) % tileW) - 100;
    let h = round(minH + pseudo(i * 3.9 + 4 + salt) * (maxH - minH));
    let lit = pseudo(i * 6.3 + 2 + salt) > 0.35;
    let flicker = 0.6 + 0.4 * sin(frameCount * 0.04 + i * 2.1);
    let lc = lampCols[i % 3];

    // the pole and the lamp housing
    fill(c);

    rect(sx, baseY - h, 6, h);
    rect(sx - 5, baseY - h - 14, 16, 14);
    rect(sx - 8, baseY - h - 18, 22, 4);

    if (lit) {

      // a glow around the lamp, and the light inside it
      fill(lc[0], lc[1], lc[2], 40 * flicker);
      rect(sx - 18, baseY - h - 28, 42, 36);

      fill(lc[0], lc[1], lc[2], 70 * flicker);
      rect(sx - 11, baseY - h - 22, 28, 24);

      fill(min(255, lc[0] + 20), min(255, lc[1] + 30), min(255, lc[2] + 40), 255 * flicker);
      rect(sx - 2, baseY - h - 11, 10, 8);

      // its reflection in the lake
      fill(lc[0], lc[1], lc[2], 80 * flicker);
      rect(sx - 2, baseY + 4 + round(h * 0.35), 10, 6);

    } else {

      // an unlit lamp: just a dim window
      fill(c[0] + 26, c[1] + 22, c[2] + 40);
      rect(sx - 2, baseY - h - 11, 10, 8);
    }

    // the pole reflected in the lake (squashed and faint)
    fill(c[0], c[1], c[2], 70);
    rect(sx, baseY + 2, 6, round(h * 0.35));
  }
}


// ============================================================
// COLLISION
// ============================================================

function findSurface(positionX, fromY) {

  // finds the highest platform top under Periwisp that we could land on
  let platforms = getPlatforms();
  let best = null;

  for (let i = 0; i < platforms.length; i++) {

    let p = platforms[i];

    // inside the platform's width, and its top was at or below our feet last frame
    // (the 8 is the small grace so stepping back onto an edge still works)
    if (positionX >= p.x && positionX < p.x + p.w && p.top >= fromY - 8) {

      if (best === null || p.top < best) {

        best = p.top;
      }
    }
  }

  return best;
}


function isInsideSolid(positionX, feetY) {

  // true if we are beside a solid platform, between its top and its bottom edge
  // floating platforms are not solid: you can pass up through them
  let platforms = getPlatforms();

  for (let i = 0; i < platforms.length; i++) {

    let p = platforms[i];

    if (!p.floating && positionX >= p.x && positionX < p.x + p.w && feetY > p.top && feetY < p.top + solidDepth) {

      return true;
    }
  }

  return false;
}


// ============================================================
// STARS AND EXIT
// ============================================================

function drawCollectibleStars() {

  // stars lying in the level (stars given by characters are not drawn here)
  for (let i = 0; i < stars.length; i++) {

    if (!stars[i].collected && stars[i].floating) {

      drawStarShape(stars[i].x, stars[i].y);
    }
  }

  // the star Flickerling just gave: it flies from Flickerling to Periwisp
  if (starGiftTimer > 0) {

    let progress = 1 - starGiftTimer / 70;

    let giftX = lerp(x - 45, x, progress);
    let giftY = lerp(y - 60, y - 30, progress) - sin(progress * PI) * 30;

    drawStarShape(giftX, giftY);

    starGiftTimer = starGiftTimer - 1;
  }
}


function drawStarShape(starX, starY) {

  // gold glow
  fill(150, 105, 0);

  rect(starX - 2, starY - 13, 4, 5);
  rect(starX - 8, starY - 7, 16, 4);
  rect(starX - 5, starY - 3, 10, 4);

  rect(starX - 7, starY + 1, 4, 5);
  rect(starX + 3, starY + 1, 4, 5);

  // main star
  fill(230, 170, 40);

  rect(starX - 2, starY - 12, 4, 7);

  rect(starX - 5, starY - 6, 10, 4);

  rect(starX - 9, starY - 5, 5, 4);
  rect(starX + 4, starY - 5, 5, 4);

  rect(starX - 4, starY - 2, 8, 6);

  rect(starX - 6, starY + 3, 4, 5);
  rect(starX + 2, starY + 3, 4, 5);

  // bright center
  fill(255, 235, 150);

  rect(starX - 2, starY - 4, 4, 7);
  rect(starX - 4, starY - 1, 8, 3);
}


function collectStars() {

  for (let i = 0; i < stars.length; i++) {

    // only stars lying in the level can be picked up
    if (!stars[i].collected && stars[i].floating) {

      let distanceX = abs(x - stars[i].x);
      let distanceY = abs(y - stars[i].y);

      if (distanceX < 25 && distanceY < 35) {

        stars[i].collected = true;
        starPulse = 30;
      }
    }
  }
}


function drawExit() {

  let p = getExitPlatform();
  let colors = levelPalettes[currentLevel];

  let open = allStarsCollected();

  // the portal stands near the right end of the platform
  let px = p.x + p.w - 35;
  let py = p.top;

  let pulse = 0.5 + 0.5 * sin(frameCount * 0.07);

  // soft glow around the door (only when it is open)
  if (open) {

    fill(colors.portalGlow[0], colors.portalGlow[1], colors.portalGlow[2], 40 + pulse * 40);

    rect(px - 10, py - 54, 40, 54);
    rect(px - 5, py - 59, 30, 5);
  }

  // frame
  fill(colors.portalFrame);

  rect(px, py - 44, 20, 44);
  rect(px + 2, py - 48, 16, 4);

  if (open) {

    // glowing inside
    fill(colors.portalGlow);
    rect(px + 4, py - 40, 12, 40);

    fill(colors.portalCore[0], colors.portalCore[1], colors.portalCore[2], 200 + pulse * 55);
    rect(px + 7, py - 34, 6, 30);

  } else {

    // closed: dim and empty
    fill(shade(colors.portalFrame, colors.portalGlow, 0.25));
    rect(px + 4, py - 40, 12, 40);
  }
}


function checkExit() {

  let exitPlatform = getExitPlatform();
  let doorX = exitPlatform.x + exitPlatform.w - 40;

  // away from the portal: nothing to check
  if (x <= doorX) {

    // once the player leaves the final platform, the warning can happen again
    if (x < doorX - 30) {

      exitWarned = false;
    }

    return;
  }

  if (!onGround || gameState !== "playing") {

    return;
  }

  if (allStarsCollected()) {

    gameState = "complete";

  } else if (!exitWarned) {

    exitWarned = true;
    startDialogue(exitBlockedDialogue);
  }
}


function allStarsCollected() {

  for (let i = 0; i < stars.length; i++) {

    if (!stars[i].collected) {

      return false;
    }
  }

  return true;
}


// ============================================================
// DIALOGUE
// ============================================================

function startDialogue(lines, giveStar) {

  currentDialogue = lines;
  dialogueLine = 0;
  dialogueChars = 0;

  // true only when this conversation ends by giving a star
  dialogueGivesStar = (giveStar === true);

  gameState = "dialogue";
}


function advanceDialogue() {

  let fullText = currentDialogue[dialogueLine].text;

  // if the line is still typing, show all of it first
  if (dialogueChars < fullText.length) {

    dialogueChars = fullText.length;
    return;
  }

  // otherwise go to the next line
  dialogueLine = dialogueLine + 1;
  dialogueChars = 0;

  // no more lines: back to the game
  if (dialogueLine >= currentDialogue.length) {

    gameState = "playing";

    if (dialogueGivesStar) {

      receiveStar();
    }
  }
}


function receiveStar() {

  dialogueGivesStar = false;

  // the first star that has not been earned yet becomes earned
  for (let i = 0; i < stars.length; i++) {

    if (!stars[i].collected) {

      stars[i].collected = true;
      starGiftTimer = 70;
      starPulse = 30;
      return;
    }
  }
}


function checkDialogueTriggers() {

  let triggers = getTriggers();

  for (let i = 0; i < triggers.length; i++) {

    let t = triggers[i];

    // some conversations wait until every star is collected
    if (t.needsStars && !allStarsCollected()) {

      continue;
    }

    if (!t.done && onGround && x >= t.x) {

      t.done = true;
      startDialogue(t.lines, t.giveStar);
      return;
    }
  }
}


function drawDialogueBox() {

  let currentLine = currentDialogue[dialogueLine];

  // typing effect: show a few more letters each frame
  if (dialogueChars < currentLine.text.length) {

    dialogueChars = dialogueChars + 0.6;
  }


  // bubble colours (change these two to restyle the bubble)
  let outlineColor = color(45, 32, 29);
  let fillColor = color(255, 250, 225);

  let p = 4; // size of one "pixel" of the bubble
  let lineHeight = 16;
  let maxTextWidth = 300; // wider number = wider bubbles

  // set up the text first, because we measure it to size the bubble
  textFont("monospace");
  textSize(12);

  // split the whole sentence into lines that fit
  let textLines = wrapText(currentLine.text, maxTextWidth);

  // find the longest line
  let longest = 0;


  for (let i = 0; i < textLines.length; i++) {

    longest = max(longest, textWidth(textLines[i]));
  }


  // bubble size (rounded to the pixel grid)
  let bw = ceil((longest + 32) / p) * p;
  let bh = ceil((textLines.length * lineHeight + 32) / p) * p;

  bw = max(bw, 80);

  // where the speaker is (the tail points here)
  let anchor = getSpeakerAnchor(currentLine.speaker);

  // bubble position: centered above the speaker, kept inside the screen
  let bx = constrain(anchor.x - bw / 2, 10, GAME_W - bw - 10);
  bx = round(bx / p) * p;

  let by = max(anchor.y - 12 - bh, 10);
  by = round(by / p) * p;

  // tail position: under the speaker, but not past the bubble's corners
  let tailX = constrain(anchor.x, bx + 5 * p, bx + bw - 5 * p);
  tailX = round(tailX / p) * p;

  noStroke();

  // outline (the cut corners give the pixel look)
  fill(outlineColor);
  rect(bx + p, by, bw - 2 * p, bh);
  rect(bx, by + p, bw, bh - 2 * p);

  // inside
  fill(fillColor);
  rect(bx + 2 * p, by + p, bw - 4 * p, bh - 2 * p);
  rect(bx + p, by + 2 * p, bw - 2 * p, bh - 4 * p);

  // tail: outline first, then the inside on top
  let tipY = by + bh;

  fill(outlineColor);
  rect(tailX - 3 * p, tipY, 6 * p, p);
  rect(tailX - 2 * p, tipY + p, 4 * p, p);
  rect(tailX - p, tipY + 2 * p, 2 * p, p);

  fill(fillColor);
  rect(tailX - 2 * p, tipY - p, 4 * p, 2 * p);
  rect(tailX - p, tipY + p, 2 * p, p);

  // text, typed out letter by letter across the lines
  fill(outlineColor);
  textAlign(LEFT, TOP);

  let charsLeft = floor(dialogueChars);

  for (let i = 0; i < textLines.length; i++) {

    text(textLines[i].substring(0, charsLeft), bx + 16, by + 12 + i * lineHeight);

    charsLeft = max(0, charsLeft - textLines[i].length - 1);
  }

  // blinking arrow when the line is finished
  if (dialogueChars >= currentLine.text.length && floor(frameCount / 20) % 2 === 0) {

    fill(200, 140, 30);

    rect(bx + bw - 28, by + bh - 20, 12, 4);
    rect(bx + bw - 26, by + bh - 16, 8, 4);
    rect(bx + bw - 24, by + bh - 12, 4, 4);
  }

  textAlign(LEFT, BASELINE);
}


function wrapText(str, maxWidth) {

  // breaks a sentence into lines that fit inside maxWidth
  let words = str.split(" ");
  let wrapped = [];
  let current = "";

  for (let i = 0; i < words.length; i++) {

    let test = words[i];

    if (current !== "") {
      test = current + " " + words[i];
    }

    if (textWidth(test) > maxWidth && current !== "") {

      wrapped.push(current);
      current = words[i];

    } else {

      current = test;
    }
  }

  wrapped.push(current);

  return wrapped;
}


function getSpeakerAnchor(speaker) {

  // the spot the bubble's tail points at, in SCREEN coordinates
  // (the level scrolls, so we subtract the camera)

  // Flickerling floats up and to the left of Periwisp
  if (speaker === "FLICKERLING") {
    return { x: x - 45 - camX, y: y - 75 };
  }

  // everyone else (including Periwisp) for now: above Periwisp's head
  return { x: x - camX, y: y - 75 };
}


function drawCompleteScreen() {

  // dim the scene
  fill(45, 32, 29, 190);
  rect(0, 0, GAME_W, GAME_H);

  textAlign(CENTER, CENTER);
  textFont("monospace");

  let lastLevel = (getNextLevel() === null);

  fill(255, 235, 150);
  textSize(28);

  if (lastLevel) {
    text("THE END (FOR NOW)", GAME_W / 2, 210);
  } else {
    text(getLevel().title + " COMPLETE", GAME_W / 2, 210);
  }

  fill(175, 160, 225);
  textSize(12);

  if (lastLevel) {
    text("PRESS ENTER TO RETURN TO THE TITLE", GAME_W / 2, 260);
  } else {
    text("PRESS ENTER FOR THE NEXT PLANET", GAME_W / 2, 260);
  }

  textAlign(LEFT, BASELINE);
}


// ============================================================
// DEATH AND RESPAWN
// ============================================================

function die() {

  gameState = "dying";

  particles = [];

  // the first fall gets a line from Flickerling after respawning
  if (!respawnTalkDone) {

    respawnTalkPending = true;
    respawnTalkDone = true;
  }

  // explosion particles
  for (let i = 0; i < 45; i++) {

    particles.push({
      x: x,
      y: y - 30,

      velocityX: random(-5, 5),
      velocityY: random(-6, 2),

      size: random(3, 7),

      life: 255
    });
  }
}


function updateParticles() {

  for (let i = particles.length - 1; i >= 0; i--) {

    let p = particles[i];

    p.x = p.x + p.velocityX;
    p.y = p.y + p.velocityY;

    p.velocityY = p.velocityY + 0.15;

    p.life = p.life - 5;

    if (p.life <= 0) {

      particles[i] = particles[particles.length - 1];
      particles.length = particles.length - 1;
    }
  }

  if (particles.length === 0) {

    resetLevel();
  }
}


function drawParticles() {

  for (let i = 0; i < particles.length; i++) {

    let p = particles[i];

    fill(255, 235, 150, p.life);

    rect(p.x, p.y, p.size, p.size);

    if (i % 3 === 0) {

      fill(120, 105, 180, p.life);

      rect(p.x, p.y, p.size, p.size);
    }
  }
}


function resetLevel() {

  x = 80;
  y = 397;

  velocityY = 0;

  onGround = false;

  gameState = "playing";

  flickerX = 40;
  flickerY = 350;

  // camera back to the start
  camSmooth = 0;
  camX = 0;

  // first fall: Flickerling says something
  if (respawnTalkPending) {

    respawnTalkPending = false;
    startDialogue(respawnDialogue);
  }
}


// ============================================================
// CHARACTERS
// ============================================================

function drawPeriwisp(x, y) {

  push();

  translate(x, y);

  // gentle floating
  let bob = sin(frameCount * 0.08) * 2;

  translate(0, bob);

  scale(0.6);

  translate(-x, -y);

  // dark outline
  fill(22, 20, 45);

  rect(x - 28, y - 92, 4, 4);
  rect(x + 28, y - 92, 4, 4);

  rect(x - 40, y - 80, 8, 4);
  rect(x + 32, y - 80, 8, 4);

  rect(x - 44, y - 76, 4, 12);
  rect(x + 40, y - 76, 4, 12);

  rect(x - 48, y - 64, 4, 44);
  rect(x + 44, y - 64, 4, 44);

  rect(x - 44, y - 20, 4, 12);
  rect(x + 40, y - 20, 4, 12);

  rect(x - 36, y - 8, 8, 4);
  rect(x + 28, y - 8, 8, 4);

  // main body
  fill(36, 33, 68);

  rect(x - 32, y - 84, 64, 8);
  rect(x - 40, y - 76, 80, 12);
  rect(x - 44, y - 64, 88, 40);
  rect(x - 40, y - 24, 80, 12);
  rect(x - 32, y - 12, 64, 8);

  // body shading
  fill(55, 49, 95);

  rect(x - 28, y - 76, 20, 8);
  rect(x - 36, y - 68, 12, 16);
  rect(x - 40, y - 52, 8, 24);
  rect(x - 36, y - 28, 8, 12);

  rect(x + 28, y - 64, 8, 20);
  rect(x + 32, y - 40, 8, 16);

  rect(x - 28, y - 20, 20, 8);
  rect(x + 12, y - 20, 20, 8);

  // periwinkle highlights
  fill(120, 105, 180);

  rect(x - 4, y - 100, 4, 4);

  rect(x - 28, y - 92, 4, 4);
  rect(x + 28, y - 92, 4, 4);

  rect(x - 48, y - 64, 4, 8);
  rect(x - 48, y - 36, 4, 12);

  rect(x + 44, y - 60, 4, 8);
  rect(x + 44, y - 32, 4, 12);

  rect(x - 40, y - 12, 4, 4);
  rect(x + 36, y - 12, 4, 4);

  // face
  fill(240, 240, 255);

  rect(x - 28, y - 52, 8, 8);
  rect(x + 20, y - 52, 8, 8);

  rect(x - 24, y - 56, 4, 4);
  rect(x + 20, y - 56, 4, 4);

  // dark gold glow
  fill(150, 105, 0);

  rect(x - 12, y - 36, 24, 4);
  rect(x - 16, y - 32, 32, 20);
  rect(x - 12, y - 12, 24, 4);

  // gold glow
  fill(230, 170, 40);

  rect(x - 8, y - 32, 16, 4);
  rect(x - 12, y - 28, 24, 16);
  rect(x - 8, y - 12, 16, 4);

  // bright center
  fill(255, 235, 150);

  rect(x - 4, y - 24, 8, 12);
  rect(x, y - 20, 4, 4);

  // purple particles
  fill(120, 105, 180);

  let particle1 = sin(frameCount * 0.06) * 4;
  let particle2 = cos(frameCount * 0.05) * 4;

  rect(x - 58, y - 45 + particle1, 4, 4);
  rect(x + 54, y - 60 + particle2, 4, 4);

  rect(x - 42 + particle2, y - 105, 4, 4);
  rect(x + 38 + particle1, y - 5, 4, 4);

  // gold particles
  fill(230, 170, 40);

  rect(x - 60 + particle2, y - 70, 3, 3);
  rect(x + 58 + particle1, y - 30, 3, 3);

  pop();
}


function drawFlickerling() {

  // follow Periwisp
  flickerX = x - 45;
  flickerY = y - 45;

  // small floating movement
  let littleBob = sin(frameCount * 0.12) * 5;

  flickerY = flickerY + littleBob;

  push();

  translate(flickerX, flickerY);

  // scale down
  scale(0.8);

  // small gold glow
  fill(150, 105, 0);

  rect(-7, -14, 14, 4);
  rect(-11, -10, 22, 12);
  rect(-7, 2, 14, 4);

  // body
  fill(230, 170, 40);

  rect(-5, -12, 10, 4);
  rect(-8, -8, 16, 10);
  rect(-5, 2, 10, 4);

  // lighter middle
  fill(255, 235, 150);

  rect(-4, -8, 8, 8);

  // tiny face
  fill(240, 240, 255);

  rect(-6, -7, 3, 3);
  rect(3, -7, 3, 3);

  // eyes
  fill(40, 30, 20);
  rect(-5, -6, 4, 4);
  rect(4, -6, 4, 4);

  // little top spark
  fill(255, 235, 150);

  rect(-2, -17, 4, 4);

  // tiny side sparks
  fill(230, 170, 40);

  rect(-13, -4, 3, 3);
  rect(10, -1, 3, 3);

  pop();
}


function drawFlickerlingAt(fx, fy) {

  push();
  translate(fx, fy);

  // small floating movement
  let littleBob = sin(frameCount * 0.12) * 4;
  translate(0, littleBob);

  // small gold glow
  fill(150, 105, 0);

  rect(-7, -14, 14, 4);
  rect(-11, -10, 22, 12);
  rect(-7, 2, 14, 4);

  // body
  fill(230, 170, 40);

  rect(-5, -12, 10, 4);
  rect(-8, -8, 16, 10);
  rect(-5, 2, 10, 4);

  // lighter middle
  fill(255, 235, 150);

  rect(-4, -8, 8, 8);

  // eyes
  fill(40, 30, 20);

  rect(-5, -6, 4, 4);
  rect(4, -6, 4, 4);

  // little top spark
  fill(255, 235, 150);

  rect(-2, -17, 4, 4);

  pop();
}


// ============================================================
// SHOOTING STARS AND WEATHER
// ============================================================

function updateShootingStars() {

  // create shooting stars
  if (millis() >= nextShootingStarTime) {

    let numberOfStars = floor(random(1, 3));

    for (let i = 0; i < numberOfStars; i++) {

      shootingStars.push({
        x: random(100, 700),
        y: random(50, 180),

        velocityX: random(-4, -2),
        velocityY: random(2, 4),

        life: 255
      });
    }

    nextShootingStarTime = millis() + random(15000, 40000);
  }

  // move shooting stars
  for (let i = shootingStars.length - 1; i >= 0; i--) {

    let s = shootingStars[i];

    s.x = s.x + s.velocityX;
    s.y = s.y + s.velocityY;

    s.life = s.life - 4;

    // remove old stars
    if (
      s.life <= 0 ||
      s.x < -50 ||
      s.y > GAME_H
    ) {

      shootingStars[i] = shootingStars[shootingStars.length - 1];
      shootingStars.length = shootingStars.length - 1;
    }
  }
}


function drawShootingStars() {

  for (let i = 0; i < shootingStars.length; i++) {

    let s = shootingStars[i];

    // gold trail
    for (let j = 1; j <= 8; j++) {

      let trailX = s.x - s.velocityX * j * 2;
      let trailY = s.y - s.velocityY * j * 2;

      let trailSeeThrough = s.life * (1 - j / 10);

      fill(230, 170, 40, trailSeeThrough);

      rect(trailX, trailY, 2, 2);
    }

    // bright center
    fill(255, 235, 150, s.life);

    rect(s.x, s.y, 4, 4);

    // soft glow
    fill(230, 170, 40, s.life * 0.5);

    rect(s.x - 2, s.y - 2, 8, 8);
  }
}


function makeWeather() {

  // creates this planet's weather bits (does nothing if the planet has none)
  weatherParticles = [];

  let w = getLevel().weather;

  if (!w) {
    return;
  }

  for (let i = 0; i < w.count; i++) {

    weatherParticles.push({
      x: random(GAME_W),
      y: random(GAME_H),
      size: random(w.minSize, w.maxSize),
      phase: random(TWO_PI)
    });
  }
}


function drawWeather() {

  let w = getLevel().weather;

  if (!w) {
    return;
  }

  for (let i = 0; i < weatherParticles.length; i++) {

    let pt = weatherParticles[i];

    // steady drift plus a gentle sideways wobble
    pt.x = pt.x + w.vx + sin(frameCount * 0.03 + pt.phase) * w.wobble;
    pt.y = pt.y + w.vy;

    // wrap around the screen
    if (pt.y < -10) {
      pt.y = GAME_H + 10;
    }

    if (pt.y > GAME_H + 10) {
      pt.y = -10;
    }

    if (pt.x < -10) {
      pt.x = GAME_W + 10;
    }

    if (pt.x > GAME_W + 10) {
      pt.x = -10;
    }

    // slow flicker
    let alpha = w.alpha * (0.65 + 0.35 * sin(frameCount * 0.08 + pt.phase));

    fill(w.color[0], w.color[1], w.color[2], alpha);

    let px = round(pt.x);
    let py = round(pt.y);
    let s = round(pt.size);

    if (w.shape === "bubble") {

      // a hollow square
      rect(px, py, s, 1);
      rect(px, py + s - 1, s, 1);
      rect(px, py, 1, s);
      rect(px + s - 1, py, 1, s);

    } else {

      rect(px, py, s, s);
    }
  }
}


// ============================================================
// SCENE, HUD, MENU AND HELP
// ============================================================

function drawScene(showPlayer) {

  // the background and the level (the player too, unless showPlayer is false)
  drawBackground();

  push();
  translate(-camX, 0);

  drawGround();
  drawCollectibleStars();
  drawExit();

  if (showPlayer) {

    drawPeriwisp(x, y);
    drawFlickerling();
  }

  pop();
}


function gameMouseX() {

  // the mouse position in game coordinates (not window coordinates)
  return (mouseX - offsetX) / scaleFactor;
}


function gameMouseY() {

  return (mouseY - offsetY) / scaleFactor;
}


function overRect(mx, my, r) {

  return mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h;
}


function drawBorder(px, py, pw, ph, c, t) {

  fill(c);

  rect(px, py, pw, t);
  rect(px, py + ph - t, pw, t);
  rect(px, py, t, ph);
  rect(px + pw - t, py, t, ph);
}


function drawPanel(px, py, pw, ph, hot) {

  // a dark panel with a thin glowing border
  fill(14, 10, 34, 220);
  rect(px, py, pw, ph);

  if (hot) {
    drawBorder(px, py, pw, ph, [255, 235, 150], 2);
  } else {
    drawBorder(px, py, pw, ph, [120, 105, 180], 2);
  }
}


function drawHUD() {

  textFont("monospace");

  // the star counter (top left), hidden on planets with no stars to find
  if (stars.length > 0) {

    let got = 0;

    for (let i = 0; i < stars.length; i++) {

      if (stars[i].collected) {
        got = got + 1;
      }
    }

    let bump = 0;

    if (starPulse > 0) {

      starPulse = starPulse - 1;
      bump = sin((starPulse / 30) * PI);
    }

    drawPanel(10, 10, 96, 30, bump > 0.2);

    push();
    translate(30, 27);
    scale(0.75 + bump * 0.35);
    drawStarShape(0, 0);
    pop();

    textAlign(LEFT, CENTER);
    textSize(14);

    if (got === stars.length) {
      fill(255, 235, 150);
    } else {
      fill(200, 190, 235);
    }

    text(got + " / " + stars.length, 52, 26);
  }

  // the menu button (top right)
  let hover = overRect(gameMouseX(), gameMouseY(), menuButton);

  drawPanel(menuButton.x, menuButton.y, menuButton.w, menuButton.h, hover);

  if (hover) {
    fill(255, 235, 150);
  } else {
    fill(175, 160, 225);
  }

  rect(menuButton.x + 10, menuButton.y + 9, 12, 2);
  rect(menuButton.x + 10, menuButton.y + 14, 12, 2);
  rect(menuButton.x + 10, menuButton.y + 19, 12, 2);

  textAlign(LEFT, CENTER);
  textSize(12);
  text("MENU", menuButton.x + 30, menuButton.y + 16);

  textAlign(LEFT, BASELINE);
}


function menuItemRect(i) {

  return { x: 290, y: 188 + i * 46, w: 220, h: 36 };
}


function drawMenu() {

  // dim the game behind the menu
  fill(10, 6, 30, 170);
  rect(0, 0, GAME_W, GAME_H);

  drawPanel(250, 110, 300, 290, false);

  textAlign(CENTER, CENTER);
  textFont("monospace");

  fill(235, 225, 255);
  textSize(24);
  text("PAUSED", GAME_W / 2, 146);

  for (let i = 0; i < menuItems.length; i++) {

    let r = menuItemRect(i);
    let selected = (i === menuIndex);

    if (selected) {

      fill(120, 105, 180, 90);
      rect(r.x, r.y, r.w, r.h);
      drawBorder(r.x, r.y, r.w, r.h, [255, 235, 150], 2);

      // a little arrow pointing at the choice
      fill(230, 170, 40);
      rect(r.x + 10, r.y + 11, 4, 14);
      rect(r.x + 14, r.y + 14, 4, 8);
      rect(r.x + 18, r.y + 16, 2, 4);

      fill(255, 235, 150);

    } else {

      fill(175, 160, 225);
    }

    textSize(14);
    text(menuItems[i], GAME_W / 2, r.y + r.h / 2);
  }

  fill(150, 135, 205);
  textSize(11);
  text("↑ ↓  SELECT      ENTER  CHOOSE      ESC  BACK", GAME_W / 2, 380);

  textAlign(LEFT, BASELINE);
}


function drawHelp() {

  // dim whatever is behind
  fill(10, 6, 30, 215);
  rect(0, 0, GAME_W, GAME_H);

  drawPanel(120, 50, 560, 400, false);

  textFont("monospace");
  textAlign(CENTER, CENTER);

  fill(235, 225, 255);
  textSize(24);
  text("HOW TO PLAY", GAME_W / 2, 88);

  // the controls
  let rows = [
    ["←  →", "walk"],
    ["↑", "jump (you can steer in the air)"],
    ["ENTER / SPACE", "talk and continue"],
    ["ESC  or  P", "open the menu"]
  ];

  textAlign(LEFT, CENTER);
  textSize(13);

  for (let i = 0; i < rows.length; i++) {

    fill(255, 235, 150);
    text(rows[i][0], 165, 135 + i * 28);

    fill(200, 190, 235);
    text(rows[i][1], 340, 135 + i * 28);
  }

  // what to do
  let notes = [
    "Collect every star on a planet to open its door.",
    "Stars hide in odd spots. Look high, look low.",
    "If you fall, you start the planet again. Nothing is lost.",
    "The counter in the top left keeps track of your stars."
  ];

  fill(175, 160, 225);
  textSize(12);

  for (let i = 0; i < notes.length; i++) {

    text(notes[i], 165, 268 + i * 26);
  }

  // back button
  let hover = overRect(gameMouseX(), gameMouseY(), helpBackButton);

  drawPanel(helpBackButton.x, helpBackButton.y, helpBackButton.w, helpBackButton.h, hover);

  textAlign(CENTER, CENTER);
  textSize(14);

  if (hover) {
    fill(255, 235, 150);
  } else {
    fill(200, 190, 235);
  }

  text("BACK", GAME_W / 2, helpBackButton.y + helpBackButton.h / 2);

  fill(130, 115, 185);
  textSize(11);
  text("ENTER  or  ESC", GAME_W / 2, 438);

  textAlign(LEFT, BASELINE);
}


function startGame() {

  gameState = "playing";

  // start the shooting star timer when the game begins
  nextShootingStarTime = millis() + random(4000, 12000);
}


function openMenu() {

  menuReturn = gameState;
  menuIndex = 0;
  gameState = "menu";
}


function resumeGame() {

  gameState = menuReturn;
}


function chooseMenuItem(i) {

  if (i === 0) {

    resumeGame();

  } else if (i === 1) {

    openHelp("menu");

  } else if (i === 2) {

    // start this planet again
    loadLevel(currentLevel);

  } else if (i === 3) {

    restartGame();
  }
}


function openHelp(from) {

  helpFrom = from;
  gameState = "help";
}


function closeHelp() {

  if (helpFrom === "start") {
    gameState = "start";
  } else {
    gameState = "menu";
  }
}


function mouseMoved() {

  // hovering over a menu item selects it
  if (gameState === "menu") {

    for (let i = 0; i < menuItems.length; i++) {

      if (overRect(gameMouseX(), gameMouseY(), menuItemRect(i))) {

        menuIndex = i;
      }
    }
  }
}


function mousePressed() {

  let mx = gameMouseX();
  let my = gameMouseY();

  if (gameState === "start") {

    if (overRect(mx, my, startButton)) {

      startGame();

    } else if (overRect(mx, my, helpLink)) {

      openHelp("start");
    }

  } else if (gameState === "playing" || gameState === "dialogue") {

    if (overRect(mx, my, menuButton)) {

      openMenu();
    }

  } else if (gameState === "menu") {

    for (let i = 0; i < menuItems.length; i++) {

      if (overRect(mx, my, menuItemRect(i))) {

        menuIndex = i;
        chooseMenuItem(i);
        return false;
      }
    }

  } else if (gameState === "help") {

    closeHelp();
  }

  return false;
}


// ============================================================
// TITLE SCREEN SCENERY
// ============================================================

function makeTitleStars() {

  // a random sky for the title screen: some clumps, a few bright ones, no pattern
  titleStars = [];

  for (let i = 0; i < 120; i++) {

    let sx = random(GAME_W);
    let sy = pow(random(), 1.3) * (GAME_H - 40);

    // sometimes put a star near an existing one, so they clump naturally
    if (i > 10 && random() < 0.4) {

      let buddy = titleStars[floor(random(titleStars.length))];

      sx = buddy.x + random(-45, 45);
      sy = constrain(buddy.y + random(-30, 30), 0, GAME_H);
    }

    let roll = random();
    let size = 1;

    if (roll > 0.6) {
      size = 2;
    }

    if (roll > 0.92) {
      size = 3;
    }

    titleStars.push({
      x: round(sx),
      y: round(sy),
      size: size,
      sparkle: roll > 0.97,
      tint: random(),
      phase: random(TWO_PI),
      speed: random(0.02, 0.07)
    });
  }
}


function drawTitleStars() {

  for (let i = 0; i < titleStars.length; i++) {

    let s = titleStars[i];

    // mostly lavender, some white, a few gold
    let c = [190, 180, 235];

    if (s.tint > 0.85) {
      c = [255, 225, 150];
    } else if (s.tint > 0.6) {
      c = [235, 235, 255];
    }

    fill(c[0], c[1], c[2], 110 + 100 * sin(frameCount * s.speed + s.phase));
    rect(s.x, s.y, s.size, s.size);

    // a rare bright sparkle: a small plus shape
    if (s.sparkle) {

      rect(s.x - 3, s.y, 3, s.size);
      rect(s.x + s.size, s.y, 3, s.size);
      rect(s.x, s.y - 3, s.size, 3);
      rect(s.x, s.y + s.size, s.size, 3);
    }
  }
}


function drawTitleAurora() {

  let ribbons = [
    { c: [150, 120, 230], y: 70,  a: 24, ph: 0 },
    { c: [255, 200, 90],  y: 110, a: 14, ph: 2.5 },
    { c: [110, 140, 240], y: 40,  a: 18, ph: 5 }
  ];

  for (let r = 0; r < ribbons.length; r++) {

    let rb = ribbons[r];

    for (let wx = 0; wx < GAME_W; wx += 8) {

      let wy = rb.y + round(sin(wx / 110 + frameCount * 0.008 + rb.ph) * 20 + sin(wx / 45 + frameCount * 0.012) * 6);

      for (let k = 0; k < 5; k++) {

        fill(rb.c[0], rb.c[1], rb.c[2], rb.a * (1 - k / 5));
        rect(wx, wy + k * 9, 8, 9);
      }
    }
  }
}


function drawTitleIsland(ix, top, w, depth, bob, seed) {

  // a little floating rock with glowing plants, in the same style as the game's platforms
  let y0 = top + round(sin(frameCount * 0.02 + seed) * bob);
  let taper = min(w * 0.3, 40);

  // soft light underneath
  fill(120, 105, 180, 20);
  rect(ix - 8, y0 + depth, w + 16, 8);
  rect(ix + 14, y0 + depth + 8, w - 28, 6);

  // the rock: rows getting narrower and darker
  for (let row = 0; row < depth; row += 6) {

    let amount = row / depth;
    let inset = floor(taper * pow(amount, 1.4));

    let bumpL = 0;
    let bumpR = 0;

    if (row >= 12) {

      bumpL = floor(pseudo(seed + row * 3) * 6);
      bumpR = floor(pseudo(seed + row * 7 + 1) * 6);
    }

    fill(shade([62, 48, 120], [18, 12, 44], amount));
    rect(ix + inset + bumpL, y0 + row, w - 2 * inset - bumpL - bumpR, 6);
  }

  // top edge with a lighter lip
  fill(140, 110, 200);
  rect(ix, y0, w, 6);

  fill(190, 170, 235);
  rect(ix, y0, w, 2);

  // little pieces hanging underneath
  fill(26, 18, 60);
  rect(round(ix + w * 0.3), y0 + depth, 6, 8);
  rect(round(ix + w * 0.65), y0 + depth, 6, 6);

  // plants at uneven spots along the top
  let dx = 12 + floor(pseudo(seed) * 20);

  while (dx < w - 16) {

    let sd = seed + dx;

    if (pseudo(sd * 1.3) < 0.5) {

      // a glowing bulb
      let pulse = 0.5 + 0.5 * sin(frameCount * 0.06 + sd);

      fill(70, 54, 118);
      rect(ix + dx + 3, y0 - 8, 2, 8);

      fill(255, 205, 120, 90 + pulse * 100);
      rect(ix + dx - 1, y0 - 18, 10, 10);

      fill(255, 205, 120);
      rect(ix + dx + 1, y0 - 16, 6, 6);

      fill(255, 250, 225);
      rect(ix + dx + 3, y0 - 14, 2, 2);

    } else {

      // a short tuft
      fill(140, 120, 200);
      rect(ix + dx, y0 - 5, 2, 5);
      rect(ix + dx + 3, y0 - 9, 2, 9);
      rect(ix + dx + 6, y0 - 4, 2, 4);
    }

    dx = dx + 30 + floor(pseudo(sd * 0.77 + 5) * 50);
  }
}