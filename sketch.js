const W = 1000;
const H = 650;

let stars = [];
let glitters = [];
let glowLayer;

let moonClicked = false;
let shellClicked = false;
let giftClicked = false;

let slothHover = false;
let dolphinsHover = false;

let dolphinStart = 0;
let slothStart = 0;

// Individual silhouette glow colors
const COLORS = {
  sloth: "#ad7958",
  dolphins: "#a8f4f2",
  moon: "#e0fffa",
  shell: "#ffbfd2",
  gift: "#79ead8"
};

// =====================================
// SETUP
// =====================================

function setup() {
  const canvas = createCanvas(W, H);
  canvas.parent("canvas-container");

  pixelDensity(1);
  textFont("Georgia");

  // Transparent layer for silhouette effects
  glowLayer = createGraphics(W, H);
  glowLayer.pixelDensity(1);

  for (let i = 0; i < 100; i++) {
    stars.push({
      x: random(20, 980),
      y: random(15, 310),
      size: random(1, 3),
      phase: random(TWO_PI)
    });
  }

  for (let i = 0; i < 125; i++) {
    glitters.push({
      x: random(15, 985),
      y: random(330, 510),
      size: random(1, 4),
      phase: random(TWO_PI)
    });
  }
}

// =====================================
// MAIN ANIMATION LOOP
// =====================================

function draw() {
  const t = millis() / 1000;

  updateHover(t);

  drawSky();
  drawStars(t);
  drawMoon(t);

  drawOcean(t);
  drawWaves(t);
  drawBeach();

  drawPalmTree();
  drawSloth(t);
  drawDolphins(t);

  drawShell(t);
  drawGift(t);

  drawMessages(t);
}

// =====================================
// HOVER DETECTION
// =====================================

function updateHover(t) {
  const insideCanvas =
    mouseX >= 0 &&
    mouseX <= W &&
    mouseY >= 0 &&
    mouseY <= H;

  const onSloth =
    insideCanvas &&
    mouseX > 183 &&
    mouseX < 279 &&
    mouseY > 231 &&
    mouseY < 426;

  // Resting dolphins' hover areas
  const onRestingDolphin =
    insideCanvas &&
    (
      (
        abs(mouseX - 425) < 73 &&
        abs(mouseY - 403) < 36
      ) ||
      (
        abs(mouseX - 580) < 73 &&
        abs(mouseY - 410) < 36
      )
    );

  // Keep the dolphin animation running while
  // the cursor is over their shared jumping area.
  const onJumpingDolphins =
    insideCanvas &&
    dolphinsHover &&
    mouseX > 350 &&
    mouseX < 655 &&
    mouseY > 272 &&
    mouseY < 460;

  const onDolphins =
    onRestingDolphin ||
    onJumpingDolphins;

  if (onSloth && !slothHover) {
    slothStart = t;
  }

  if (onDolphins && !dolphinsHover) {
    dolphinStart = t;
  }

  slothHover = onSloth;
  dolphinsHover = onDolphins;

  // Pointer cursor for interactive items
  const interactive =
    onSloth ||
    onDolphins ||
    dist(mouseX, mouseY, 780, 112) < 51 ||
    dist(mouseX, mouseY, 660, 565) < 45 ||
    (
      mouseX > 798 &&
      mouseX < 895 &&
      mouseY > 489 &&
      mouseY < 612
    );

  cursor(insideCanvas && interactive ? HAND : ARROW);
}

// =====================================
// OBJECT SILHOUETTE GLOW
// =====================================

function silhouetteGlow(color, silhouette) {
  glowLayer.clear();

  glowLayer.noStroke();
  glowLayer.fill(255);

  // Draw the object silhouette to a
  // separate transparent graphics layer.
  silhouette(glowLayer);

  const dc = drawingContext;

  dc.save();

  dc.shadowColor = color;
  dc.shadowBlur = 22;
  dc.globalAlpha = 0.9;

  // Glow follows the silhouette pixels,
  // not a rectangular interaction boundary.
  dc.drawImage(glowLayer.canvas, 0, 0);

  dc.restore();
}

// =====================================
// NIGHT SKY
// =====================================

function drawSky() {
  const c = drawingContext;

  const gradient = c.createLinearGradient(
    0, 0, 0, 400
  );

  gradient.addColorStop(0, "#07132d");
  gradient.addColorStop(0.55, "#17385a");
  gradient.addColorStop(1, "#267c83");

  c.fillStyle = gradient;
  c.fillRect(0, 0, W, 400);
}

// =====================================
// TWINKLING STARS
// =====================================

function drawStars(t) {
  noStroke();

  for (const s of stars) {
    const twinkle =
      0.5 + 0.5 * sin(t * 1.7 + s.phase);

    fill(
      235, 255, 250,
      50 + twinkle * 205
    );

    circle(
      s.x, s.y,
      s.size + twinkle * 2
    );

    if (s.size > 2.3) {
      stroke(
        220, 255, 245,
        twinkle * 120
      );

      strokeWeight(1);

      line(
        s.x - 5, s.y,
        s.x + 5, s.y
      );

      line(
        s.x, s.y - 5,
        s.x, s.y + 5
      );

      noStroke();
    }
  }
}

// =====================================
// SHIMMERING MOON
// =====================================

function drawMoon(t) {
  const x = 780;
  const y = 112;

  const shimmer = sin(t * 1.5) * 5;
  const extraGlow = moonClicked ? 20 : 0;

  // Very light icy-aquamarine outline
  if (dist(mouseX, mouseY, x, y) < 51) {
    silhouetteGlow(
      COLORS.moon,
      g => g.circle(x, y, 96)
    );
  }

  noStroke();

  // Moonlight
  for (let r = 110; r > 45; r -= 10) {
    fill(185, 255, 238, 7);

    circle(
      x,
      y,
      r * 2 + shimmer + extraGlow
    );
  }

  // Moon body
  fill(233, 255, 244);
  circle(x, y, 96);

  // Shading
  fill(193, 232, 223, 75);
  circle(x - 15, y - 12, 15);
  circle(x + 22, y + 15, 11);
  circle(x + 8, y - 23, 8);

  noFill();

  stroke(195, 255, 241, 110);
  strokeWeight(2);

  circle(x, y, 107 + shimmer);

  noStroke();
}

// =====================================
// AQUAMARINE OCEAN
// =====================================

function drawOcean(t) {
  const c = drawingContext;

  const gradient = c.createLinearGradient(
    0, 320, 0, 530
  );

  gradient.addColorStop(0, "#15596e");
  gradient.addColorStop(0.4, "#218f98");
  gradient.addColorStop(1, "#70dbcc");

  c.fillStyle = gradient;
  c.fillRect(0, 320, W, 220);

  noStroke();

  // Moonlight reflection
  for (let i = 0; i < 32; i++) {
    const y = 335 + i * 6;
    const spread = 10 + i * 2.6;

    const x =
      780 + sin(t * 1.2 + i) * 10;

    fill(205, 255, 242, 48);

    ellipse(
      x, y,
      spread * 2,
      2 + i * 0.03
    );
  }

  // Water glitter
  for (const g of glitters) {
    const sparkle =
      (sin(t * 2.7 + g.phase) + 1) / 2;

    stroke(
      220, 255, 249,
      sparkle * 195
    );

    strokeWeight(g.size * 0.55);

    point(
      g.x + sin(t + g.phase) * 3,
      g.y
    );
  }

  noStroke();
}

// =====================================
// GENTLE WAVES
// =====================================

function drawWaves(t) {
  noFill();

  for (let layer = 0; layer < 5; layer++) {
    const baseY = 365 + layer * 35;

    stroke(
      183, 255, 238,
      45 + layer * 20
    );

    strokeWeight(1.5 + layer * 0.4);

    beginShape();

    for (let x = 0; x <= W; x += 10) {
      vertex(
        x,
        baseY +
        sin(x * 0.019 + t * 1.3 + layer) * 5
      );
    }

    endShape();
  }

  noStroke();
}

// =====================================
// BEACH
// =====================================

function drawBeach() {
  noStroke();

  fill(212, 190, 151);

  beginShape();

  vertex(0, 530);
  vertex(180, 522);
  vertex(390, 535);
  vertex(650, 520);
  vertex(1000, 532);
  vertex(1000, 650);
  vertex(0, 650);

  endShape(CLOSE);

  // Shoreline
  noFill();

  stroke(220, 255, 245, 155);
  strokeWeight(3);

  beginShape();

  for (let x = 0; x <= W; x += 10) {
    vertex(
      x,
      531 + sin(x * 0.017) * 7
    );
  }

  endShape();

  noStroke();

  // Sand details
  for (let i = 0; i < 45; i++) {
    fill(165, 144, 119, 75);

    circle(
      (i * 173) % W,
      548 + (i * 29) % 95,
      2
    );
  }
}

// =====================================
// PALM TREE
// =====================================

function drawPalmTree() {
  noFill();

  // Tree trunk
  stroke(91, 59, 48);
  strokeWeight(26);

  bezier(
    105, 570,
    120, 425,
    105, 315,
    190, 220
  );

  // Trunk highlight
  stroke(144, 94, 65);
  strokeWeight(7);

  bezier(
    108, 565,
    126, 425,
    115, 315,
    190, 220
  );

  noStroke();

  push();
  translate(190, 220);

  // Palm leaves
  for (let i = 0; i < 8; i++) {
    push();

    rotate(TWO_PI * i / 8 - PI / 4);

    fill(31, 108, 87);

    beginShape();

    vertex(0, 0);

    quadraticVertex(
      65, -34,
      130, 15
    );

    quadraticVertex(
      65, -4,
      0, 0
    );

    endShape(CLOSE);

    fill(43, 137, 103, 120);

    ellipse(65, -8, 80, 11);

    pop();
  }

  pop();
}

// =====================================
// SLOTH POSITION AND TREE GRIP
// =====================================

// This transformation keeps the sloth's
// gripping hand near the palm tree.
//
// The sloth sways around the grip point
// instead of hanging from a floating stick.

function slothTransform(p, t) {
  p.translate(185, 238);

  p.rotate(
    sin(t * 1.1) * 0.035
  );

  p.translate(43, 82);
}

// =====================================
// SLOTH SILHOUETTE
// =====================================

function slothSilhouette(g, t) {
  g.push();

  slothTransform(g, t);

  g.stroke(255);
  g.strokeWeight(17);

  // Arm holding the palm tree
  g.line(
    -43, -82,
    -13, -37
  );

  g.noStroke();

  // Body and head
  g.ellipse(0, 30, 76, 103);
  g.ellipse(0, -28, 85, 75);

  // Waving arm silhouette
  const wave = slothHover
    ? sin((t - slothStart) * 5) * 0.6
    : 0.15;

  g.push();

  g.translate(32, 15);
  g.rotate(wave);

  g.stroke(255);
  g.strokeWeight(16);

  g.line(0, 0, 30, -24);

  g.noStroke();
  g.ellipse(30, -24, 19, 17);

  g.pop();

  // Feet
  g.ellipse(-16, 81, 23, 15);
  g.ellipse(18, 81, 23, 15);

  g.pop();
}

// =====================================
// SLOTH ANIMATION
// =====================================

function drawSloth(t) {
  // Brown outline only while hovering
  if (slothHover) {
    silhouetteGlow(
      COLORS.sloth,
      g => slothSilhouette(g, t)
    );
  }

  push();

  slothTransform(window, t);

  // Arm attached to the palm tree
  // No separate floating branch or stick
  stroke(137, 97, 73);
  strokeWeight(15);

  line(
    -43, -82,
    -13, -37
  );

  noStroke();

  // Gripping hand
  fill(174, 135, 106);
  ellipse(-43, -82, 18, 17);

  // Body
  fill(145, 108, 84);
  ellipse(0, 30, 76, 103);

  // Belly
  fill(203, 169, 132);
  ellipse(6, 43, 49, 65);

  // Head
  fill(169, 125, 96);
  ellipse(0, -28, 85, 75);

  // Face
  fill(226, 197, 164);
  ellipse(0, -25, 69, 55);

  // Eye patches
  fill(113, 80, 69);
  ellipse(-20, -28, 21, 25);
  ellipse(20, -28, 21, 25);

  // Eyes and nose
  fill(20, 24, 30);

  circle(-20, -29, 6);
  circle(20, -29, 6);
  ellipse(0, -13, 11, 8);

  // Smile
  noFill();

  stroke(95, 65, 56);
  strokeWeight(2);

  arc(0, -5, 20, 12, 0, PI);

  // =================================
  // HOVER-ACTIVATED WAVING ARM
  // =================================

  push();
  translate(32, 15);

  const wave = slothHover
    ? sin((t - slothStart) * 5) * 0.6
    : 0.15;

  rotate(wave);

  stroke(145, 108, 84);
  strokeWeight(15);

  line(0, 0, 30, -24);

  noStroke();

  fill(174, 135, 106);
  ellipse(30, -24, 19, 17);

  pop();

  // Feet
  noStroke();
  fill(120, 87, 71);

  ellipse(-16, 81, 23, 15);
  ellipse(18, 81, 23, 15);

  pop();
}

// =====================================
// DOLPHIN POSITION HELPER
// =====================================

function dolphinPose(x, y, angle, flip) {
  return {
    x,
    y,
    angle,
    flip
  };
}

// =====================================
// DOLPHIN BODY AND SILHOUETTE
// =====================================

function drawDolphinShape(
  p,
  pose,
  silhouette = false
) {
  p.push();

  p.translate(pose.x, pose.y);

  p.scale(pose.flip, 1);
  p.rotate(pose.angle);

  p.noStroke();

  p.fill(
    silhouette ? 255 : "#67d7de"
  );

  // Dolphin body
  p.beginShape();

  p.vertex(-48, 7);

  p.bezierVertex(
    -32, -20,
    10, -32,
    46, -7
  );

  p.bezierVertex(
    62, -4,
    64, 1,
    45, 5
  );

  p.bezierVertex(
    10, 20,
    -22, 25,
    -48, 7
  );

  p.endShape(p.CLOSE);

  // Dorsal fin
  p.triangle(
    -5, -19,
    7, -45,
    18, -18
  );

  // Tail fins
  p.triangle(
    -43, 4,
    -75, -19,
    -60, 8
  );

  p.triangle(
    -43, 4,
    -73, 24,
    -58, 13
  );

  // Flipper
  p.fill(
    silhouette ? 255 : "#49a6b9"
  );

  p.triangle(
    0, 12,
    -20, 38,
    20, 11
  );

  // Eye only for the actual dolphin
  if (!silhouette) {
    p.fill("#0f3346");
    p.circle(40, -7, 5);
  }

  p.pop();
}

// =====================================
// DOLPHIN JUMPING POSITIONS
// =====================================

function dolphinPositions(t) {
  // Resting positions
  if (!dolphinsHover) {
    return {
      a: dolphinPose(
        425, 403, -0.1, 1
      ),

      b: dolphinPose(
        580, 410, -0.1, -1
      ),

      jump: 0
    };
  }

  // Looping jump while hovered
  const phase =
    ((t - dolphinStart) * 1.15) % TWO_PI;

  const jump =
    max(0, sin(phase));

  const height = jump * 105;
  const outward = jump * 32;

  return {
    a: dolphinPose(
      420 + outward,
      415 - height,
      -0.25 - jump * 0.45,
      1
    ),

    b: dolphinPose(
      580 - outward,
      415 - height,
      -0.25 - jump * 0.45,
      -1
    ),

    jump
  };
}

// =====================================
// HOVER-ACTIVATED DOLPHINS
// =====================================

function drawDolphins(t) {
  const pos = dolphinPositions(t);

  // Pale aquamarine outline
  if (dolphinsHover) {
    silhouetteGlow(
      COLORS.dolphins,
      g => {
        drawDolphinShape(
          g, pos.a, true
        );

        drawDolphinShape(
          g, pos.b, true
        );
      }
    );
  }

  // Draw the actual dolphins
  drawDolphinShape(
    window,
    pos.a
  );

  drawDolphinShape(
    window,
    pos.b
  );

  // Heart while both dolphins leap
  if (
    dolphinsHover &&
    pos.jump > 0.65
  ) {
    drawHeart(
      500,
      320 - pos.jump * 18,
      1 + sin(t * 4) * 0.06
    );
  }

  if (!dolphinsHover) {
    return;
  }

  // Water splashes
  noStroke();

  for (let i = 0; i < 8; i++) {
    const splashY =
      420 - abs(sin(t * 3 + i)) * 17;

    fill(210, 255, 250, 160);

    circle(
      420 + sin(i * 2 + t) * 25,
      splashY,
      3
    );

    circle(
      580 + sin(i * 2 + t) * 25,
      splashY,
      3
    );
  }
}

// =====================================
// HEART CREATED BY DOLPHINS
// =====================================

function drawHeart(x, y, size) {
  push();

  translate(x, y);
  scale(size);

  noFill();

  stroke(255, 180, 213, 220);
  strokeWeight(4);

  beginShape();

  for (
    let a = 0;
    a <= TWO_PI + 0.05;
    a += 0.05
  ) {
    const hx =
      16 * pow(sin(a), 3);

    const hy =
      13 * cos(a) -
      5 * cos(2 * a) -
      2 * cos(3 * a) -
      cos(4 * a);

    vertex(
      hx * 2,
      -hy * 2
    );
  }

  endShape(CLOSE);

  noStroke();

  for (let i = 0; i < 9; i++) {
    fill(255, 219, 231, 140);

    circle(
      sin(i * 2.1) * 39,
      cos(i * 1.7) * 34,
      3
    );
  }

  pop();
}

// =====================================
// SEASHELL
// =====================================

function drawShell(t) {
  const hovered =
    dist(mouseX, mouseY, 660, 565) < 45;

  // Pink outline glow
  if (hovered) {
    silhouetteGlow(
      COLORS.shell,
      g => {
        g.push();
        g.translate(660, 565);

        g.arc(
          0, 3, 65, 60,
          g.PI, g.TWO_PI, g.CHORD
        );

        g.ellipse(
          0, 17, 44, 12
        );

        g.pop();
      }
    );
  }

  push();
  translate(660, 565);

  const glow = shellClicked
    ? 10 + sin(t * 3) * 5
    : 0;

  noStroke();

  fill(255, 236, 211, 35);

  ellipse(
    0, 0,
    85 + glow,
    65 + glow
  );

  fill(249, 201, 180);

  arc(
    0, 3, 65, 60,
    PI, TWO_PI, CHORD
  );

  fill(255, 224, 204);

  for (let i = -2; i <= 2; i++) {
    ellipse(
      i * 12,
      -6,
      18,
      33
    );
  }

  stroke(198, 131, 128);
  strokeWeight(2);

  for (let i = -2; i <= 2; i++) {
    line(
      0, 16,
      i * 12, -21
    );
  }

  noStroke();

  fill(234, 160, 158);
  ellipse(0, 17, 44, 12);

  pop();
}

// =====================================
// GIFT BOX SILHOUETTE
// =====================================

function giftSilhouette(g, t) {
  g.push();

  g.translate(845, 568);

  if (giftClicked) {
    g.translate(
      0,
      sin(t * 2) * 3
    );
  }

  // Gift box body
  g.rect(
    -35, -24,
    70, 62, 6
  );

  // Lid
  if (giftClicked) {
    g.push();

    g.translate(-15, -45);
    g.rotate(-0.35);

    g.rect(
      -27, 0,
      85, 17, 4
    );

    g.pop();
  } else {
    g.rect(
      -42, -34,
      84, 17, 4
    );
  }

  // Ribbon loops
  g.ellipse(-13, -43, 28, 18);
  g.ellipse(13, -43, 28, 18);

  g.pop();
}

// =====================================
// BIRTHDAY GIFT BOX
// =====================================

function drawGift(t) {
  const hovered =
    mouseX > 798 &&
    mouseX < 895 &&
    mouseY > 489 &&
    mouseY < 612;

  // Aquamarine outline
  if (hovered) {
    silhouetteGlow(
      COLORS.gift,
      g => giftSilhouette(g, t)
    );
  }

  push();
  translate(845, 568);

  if (giftClicked) {
    translate(
      0,
      sin(t * 2) * 3
    );
  }

  noStroke();

  // Box body
  fill(77, 188, 175);
  rect(-35, -24, 70, 62, 6);

  // Ribbon
  fill(255, 212, 168);
  rect(-8, -24, 16, 62);

  // Lid
  fill(105, 221, 204);

  if (giftClicked) {
    push();

    translate(-15, -45);
    rotate(-0.35);

    rect(
      -27, 0,
      85, 17, 4
    );

    pop();
  } else {
    rect(
      -42, -34,
      84, 17, 4
    );
  }

  // Bow
  fill(255, 212, 168);

  ellipse(-13, -43, 28, 18);
  ellipse(13, -43, 28, 18);

  fill(245, 183, 143);
  circle(0, -40, 13);

  // Sparkles after opening
  if (giftClicked) {
    for (let i = 0; i < 12; i++) {
      const a =
        TWO_PI * i / 12 + t * 0.4;

      const r =
        45 + sin(t * 2 + i) * 10;

      fill(255, 246, 187, 180);

      circle(
        cos(a) * r,
        -45 + sin(a) * r,
        4
      );
    }
  }

  pop();
}

// =====================================
// BIRTHDAY MESSAGE BOXES
// =====================================

function drawMessageBox(
  message,
  x,
  y,
  boxWidth
) {
  push();

  rectMode(CENTER);
  textAlign(CENTER, CENTER);

  fill(6, 34, 53, 224);

  stroke(166, 255, 232, 190);
  strokeWeight(2);

  rect(
    x, y,
    boxWidth,
    74,
    15
  );

  noStroke();

  fill(239, 255, 249);
  textSize(18);

  text(
    message,
    x,
    y,
    boxWidth - 30,
    65
  );

  pop();
}

// =====================================
// ORIGINAL BIRTHDAY MESSAGES
// =====================================

function drawMessages(t) {
  // Moon message
  if (moonClicked && !giftClicked) {
    drawMessageBox(
      "Happiest birthday to you.\nI love you to the moon and back.",
      685,
      245,
      370
    );
  }

  // Seashell message
  if (shellClicked && !giftClicked) {
    drawMessageBox(
      "Always precious.",
      610,
      465,
      225
    );
  }

  // Gift box finale
  if (!giftClicked) {
    return;
  }

  push();

  textAlign(CENTER, CENTER);
  textSize(57);
  textStyle(BOLD);

  const glow =
    sin(t * 3) * 40 + 180;

  drawingContext.shadowBlur = 25;
  drawingContext.shadowColor = "#b6fff1";

  fill(
    226, 255, 241,
    glow
  );

  text(
    "Happy Birthday!",
    500,
    215
  );

  drawingContext.shadowBlur = 0;

  noStroke();

  // Birthday sky sparkles
  for (let i = 0; i < 32; i++) {
    const x =
      190 + (i * 67) % 630;

    const y =
      100 + (i * 43) % 180;

    const sparkle =
      sin(t * 3 + i) * 3 + 4;

    fill(255, 232, 195, 160);

    circle(
      x,
      y,
      sparkle
    );
  }

  pop();
}

// =====================================
// MOUSE CLICK INTERACTIONS
// =====================================

// Sloth and dolphins are now hover-only.
// Moon, seashell and gift remain click-only.

function mousePressed() {
  if (
    mouseX < 0 ||
    mouseX > W ||
    mouseY < 0 ||
    mouseY > H
  ) {
    return;
  }

  // Moon
  if (
    dist(
      mouseX, mouseY,
      780, 112
    ) < 58
  ) {
    moonClicked = !moonClicked;
    return false;
  }

  // Seashell
  if (
    dist(
      mouseX, mouseY,
      660, 565
    ) < 48
  ) {
    shellClicked = !shellClicked;
    return false;
  }

  // Gift box
  if (
    mouseX > 795 &&
    mouseX < 900 &&
    mouseY > 485 &&
    mouseY < 620
  ) {
    giftClicked = !giftClicked;
    return false;
  }

  return false;
}