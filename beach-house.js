"use strict";

// =====================================
// GAME SETUP
// =====================================

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

ctx.imageSmoothingEnabled = false;

const $ = id => document.getElementById(id);

const W = 384;
const H = 256;
const GAME_SECONDS = 120;

// =====================================
// ROOM NAMES
// =====================================

const titles = {
  main: "Main Room",
  barrel: "Barrel Room",
  sleep: "Moon Bedroom",
  storage: "Storage Room",
  bedroom: "Cozy Bedroom",
  play: "Ball Pit Room",
  console: "Secret Console Room"
};

// =====================================
// COLLECTIBLE ITEMS
// =====================================

const items = [
  ["stars", "★ Stars", "⭐", "YOU FOUND STARS!"],
  ["moon", "☾ Moon", "🌙", "YOU FOUND THE MOON!"],
  ["sloth", "♥ Sloth", "🦥", "YOU FOUND THE SLOTH!"],
  ["dolphins", "🐬 Dolphins", "🐬🐬", "YOU FOUND THE DOLPHINS!"],
  ["shell", "◈ Seashell", "🐚", "YOU FOUND THE SEASHELL!"],
  ["gift", "🎁 Gift Box", "🎁", "YOU FOUND THE GIFT BOX!"]
];

// =====================================
// ROOM CONNECTIONS
// =====================================

const maps = {
  main: [
    ["left", "barrel", 70],
    ["right", "bedroom", 70],
    ["down", "storage", 192],
    ["up", "console", 192]
  ],

  barrel: [
    ["right", "main", 70],
    ["down", "sleep", 192]
  ],

  sleep: [
    ["up", "barrel", 192]
  ],

  storage: [
    ["up", "main", 192]
  ],

  bedroom: [
    ["left", "main", 70],
    ["up", "play", 320]
  ],

  play: [
    ["down", "bedroom", 320]
  ],

  console: [
    ["down", "main", 192]
  ]
};

// =====================================
// STORAGE BOX LOCATIONS
// =====================================

const boxPlaces = [
  [62, 77],
  [118, 77],
  [174, 77],
  [230, 77],
  [286, 77],
  [62, 135],
  [118, 135],
  [174, 135],
  [230, 135],
  [286, 135]
];

// =====================================
// BALL PIT CUBBY LOCATIONS
// =====================================

const cubbyPlaces = Array.from(
  {length: 12},
  (_, i) => [
    249 + (i % 4) * 25,
    75 + Math.floor(i / 4) * 40
  ]
);

// =====================================
// GAME STATE
// =====================================

let room = "main";

let player = {
  x: 192,
  y: 160,
  direction: "down",
  moving: false
};

let found = new Set();
let pressed = new Set();

let targets = [];

let playing = false;
let gameFinished = false;

let timeLeft = GAME_SECONDS * 1000;
let deadline = 0;

let dialogAction = () => {};

let lastFrame = performance.now();
let walkFrame = 0;

// =====================================
// RANDOM ITEM LOCATIONS
// =====================================

let starBarrel = 0;
let slothBox = 0;
let dolphinBox = 1;
let giftCubby = 0;

// =====================================
// DRAWING HELPERS
// =====================================

function box(x, y, w, h, color) {
  ctx.fillStyle = color;

  ctx.fillRect(
    Math.round(x),
    Math.round(y),
    Math.round(w),
    Math.round(h)
  );
}

function rim(x, y, w, h, color = "#795b48") {
  box(x, y, w, 2, color);
  box(x, y + h - 2, w, 2, color);

  box(x, y, 2, h, color);
  box(x + w - 2, y, 2, h, color);
}

function dot(x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function write(str, x, y, color = "#fff4d6", size = 10) {
  ctx.fillStyle = color;
  ctx.font = `bold ${size}px monospace`;
  ctx.textAlign = "center";
  ctx.fillText(str, x, y);
}

function distance(x, y, a, b) {
  return Math.hypot(x - a, y - b);
}

function choose(n) {
  return Math.floor(Math.random() * n);
}

function message(str) {
  $("notice").textContent = str;
}

// =====================================
// REGISTER INTERACTIVE OBJECTS
// =====================================

// NEW: The isDoor property distinguishes doors
// from hidden searchable objects.
//
// Searchable furniture will NEVER display E.
// Doorways WILL display E when nearby.

function register(x, y, w, h, act, isDoor = false) {
  targets.push({
    x,
    y,
    w,
    h,
    act,
    isDoor
  });
}

// =====================================
// INVENTORY AND TIMER DISPLAY
// =====================================

function updateHUD() {
  $("roomName").textContent = titles[room];

  $("counter").textContent =
    `${found.size} / 6 items`;

  const sec = Math.ceil(timeLeft / 1000);

  $("timer").textContent =
    `${String(Math.floor(sec / 60)).padStart(2, "0")}:` +
    `${String(sec % 60).padStart(2, "0")}`;

  $("timer").classList.toggle(
    "danger",
    sec <= 20 && found.size < 6
  );

  $("inventory").innerHTML = items.map(
    ([id, label]) => {
      return `
        <span class="slot ${found.has(id) ? "found" : ""}">
          ${found.has(id) ? "✓" : "?"} ${label}
        </span>
      `;
    }
  ).join("");
}

// =====================================
// RANDOMIZE HIDING PLACES
// =====================================

function randomizeHidingPlaces() {
  // Stars randomly placed in one of three barrels.
  starBarrel = choose(3);

  // Sloth randomly placed in one of ten boxes.
  slothBox = choose(boxPlaces.length);

  // Dolphins placed in a DIFFERENT box.
  do {
    dolphinBox = choose(boxPlaces.length);
  } while (dolphinBox === slothBox);

  // Gift randomly placed in one of twelve cubbies.
  giftCubby = choose(cubbyPlaces.length);
}

// =====================================
// NEW GAME / RESTART GAME
// =====================================

function newGame() {
  room = "main";

  player = {
    x: 192,
    y: 160,
    direction: "down",
    moving: false
  };

  found.clear();
  pressed.clear();

  randomizeHidingPlaces();

  timeLeft = GAME_SECONDS * 1000;
  deadline = performance.now() + timeLeft;

  playing = true;
  gameFinished = false;

  $("overlay").classList.add("hidden");

  message(
    "Find all six special items. Press E or click nearby objects to investigate!"
  );

  updateHUD();
}

// =====================================
// POP-UP DIALOG SYSTEM
// =====================================

function showDialog(
  title,
  body,
  icon,
  button,
  after,
  sub = ""
) {
  // Preserve remaining time when pausing.
  if (playing && found.size < 6) {
    timeLeft = Math.max(
      0,
      deadline - performance.now()
    );
  }

  playing = false;
  pressed.clear();

  $("dialogTitle").textContent = title;
  $("dialogText").textContent = body;
  $("dialogSubtext").textContent = sub;

  $("discoveryIcon").textContent = icon;
  $("dialogButton").textContent = button;

  dialogAction = after;

  $("overlay").classList.remove("hidden");

  updateHUD();
}

function resume() {
  $("overlay").classList.add("hidden");

  // Resume remaining time after a discovery.
  deadline = performance.now() + timeLeft;

  playing = true;
}

$("dialogButton").addEventListener("click", () => {
  dialogAction();
});

$("restart").addEventListener("click", () => {
  showDialog(
    "Restart the Adventure?",
    "All six items and the timer will reset.",
    "",
    "Restart",
    newGame
  );
});

// =====================================
// COLLECTING SPECIAL ITEMS
// =====================================

function collect(id) {
  if (found.has(id)) {
    message("You've already searched this hiding place.");
    return;
  }

  // Capture time before completing the collection.
  if (found.size < 6) {
    timeLeft = Math.max(
      0,
      deadline - performance.now()
    );
  }

  found.add(id);
  updateHUD();

  const data = items.find(item => item[0] === id);

  // All six items found.
  if (found.size === 6) {
    gameFinished = true;
  }

  showDialog(
    data[3],
    "A special item has been added to your checklist.",
    data[2],
    "Continue",

    () => {
      if (gameFinished) {
        showDialog(
          "CONGRATULATIONS!",
          "YOU HAVE FOUND ALL SIX SPECIAL ITEMS! A NEW ROOM HAS BEEN UNLOCKED IN THE MAIN HALL! PLEASE... TAKE A LOOK.",
          "🎉",
          "Return to the House",
          resume,
          "The timer is now stopped."
        );
      } else {
        resume();
      }
    }
  );
}

// =====================================
// BEACH HOUSE BASE
// =====================================

function roomBase() {
  // Light driftwood floor
  box(0, 0, W, H, "#dfbc96");

  // Floorboards
  for (let y = 13; y < H - 12; y += 16) {
    box(12, y, W - 24, 1, "#c89f7d");

    for (
      let x = 24 + (y % 32 ? 19 : 0);
      x < W - 15;
      x += 64
    ) {
      box(x, y, 1, 16, "#d5ad86");
    }
  }

  // Seafoam walls
  box(0, 0, W, 12, "#87bfb1");
  box(0, H - 12, W, 12, "#87bfb1");

  box(0, 0, 12, H, "#87bfb1");
  box(W - 12, 0, 12, H, "#87bfb1");

  // Cream trim
  box(12, 12, W - 24, 4, "#fff1d6");
  box(12, H - 16, W - 24, 4, "#fff1d6");

  for (let x = 18; x < W - 18; x += 16) {
    box(x, 7, 7, 2, "#d0eee1");
  }
}

// =====================================
// BEACH HOUSE FURNITURE
// =====================================

function rug(x, y, w, h, color = "#84c9c0") {
  box(x, y, w, h, "#f8e8d3");
  box(x + 4, y + 4, w - 8, h - 8, color);

  rim(
    x + 8,
    y + 8,
    w - 16,
    h - 16,
    "#f2e5c9"
  );
}

function plant(x, y) {
  box(x - 8, y + 14, 16, 15, "#c88563");

  for (let i = -2; i <= 2; i++) {
    box(
      x + i * 5,
      y - 8 + Math.abs(i) * 5,
      8,
      25,
      "#4f9b7b"
    );
  }
}

function bed(x, y) {
  box(x, y, 115, 74, "#9d795d");

  // Sheets
  box(x + 6, y + 5, 103, 61, "#faf0dc");

  // Aquamarine blanket
  box(x + 8, y + 28, 99, 34, "#80cfc7");

  // Pillows
  box(x + 11, y + 9, 43, 20, "#fff9ec");
  box(x + 61, y + 9, 42, 20, "#fff9ec");

  box(x + 8, y + 57, 99, 5, "#4eaaa6");

  rim(x, y, 115, 74);
}

function barrel(x, y) {
  box(x, y, 40, 44, "#79533c");
  box(x + 6, y + 3, 28, 38, "#b78254");

  box(x + 3, y + 9, 34, 5, "#625449");
  box(x + 3, y + 30, 34, 5, "#625449");

  box(x + 8, y + 17, 24, 10, "#91603e");

  rim(x, y, 40, 44);
}

function storageBox(x, y) {
  // All storage boxes have identical colors.
  box(x, y, 42, 31, "#a77d55");
  box(x + 2, y + 2, 38, 27, "#bb9064");

  box(x + 17, y, 7, 30, "#886340");

  rim(x, y, 42, 31);
}

function desk(x, y) {
  box(x, y, 87, 38, "#967459");

  box(x + 3, y + 4, 81, 9, "#c39b77");
  box(x + 6, y + 16, 75, 17, "#a78060");

  // Drawer handle
  box(x + 40, y + 22, 8, 3, "#f0d89c");

  rim(x, y, 87, 38);
}

function bookshelf(x, y) {
  box(x, y, 90, 72, "#92745c");

  for (let i = 0; i < 3; i++) {
    box(
      x + 4,
      y + 4 + i * 21,
      82,
      16,
      "#d0ad86"
    );

    for (let j = 0; j < 6; j++) {
      box(
        x + 7 + j * 13,
        y + 6 + i * 21,
        8,
        11,
        [
          "#60b4aa",
          "#e7b789",
          "#8ca9b9"
        ][j % 3]
      );
    }
  }
}

function chair(x, y) {
  box(x, y, 38, 34, "#9b795d");
  box(x + 4, y + 4, 30, 26, "#bde3d4");
  box(x + 9, y + 8, 20, 16, "#7dc4bc");
}

// =====================================
// DOORWAYS
// =====================================

function door(side, to, at) {
  // Secret room remains locked until completion.
  const locked =
    to === "console" && found.size < 6;

  let r;

  if (side === "left") {
    r = [10, at - 18, 16, 36];
  } else if (side === "right") {
    r = [W - 26, at - 18, 16, 36];
  } else if (side === "up") {
    r = [at - 18, 12, 36, 16];
  } else {
    r = [at - 18, H - 28, 36, 16];
  }

  box(
    ...r,
    locked ? "#ae7773" : "#4dafa2"
  );

  box(
    r[0] + 3,
    r[1] + 3,
    r[2] - 6,
    r[3] - 6,
    locked ? "#814f4f" : "#f8ecd1"
  );

  // IMPORTANT:
  // Doorways are marked as isDoor = true.
  // Only these targets display the E prompt.
  register(
    ...r,
    () => {
      if (locked) {
        message("This room is still locked.");
        return;
      }

      enterRoom(side, to);
    },
    true
  );
}

// =====================================
// ROOM TRANSITIONS
// =====================================

function enterRoom(side, to) {
  room = to;
  pressed.clear();

  if (side === "left") {
    player.x = W - 43;
    player.y = 70;
  }

  if (side === "right") {
    player.x = 43;
    player.y = 70;
  }

  if (side === "up") {
    player.x = to === "play" ? 320 : 192;
    player.y = H - 44;
  }

  if (side === "down") {
    player.x = to === "bedroom" ? 320 : 192;
    player.y = 46;
  }

  message(`You entered the ${titles[room]}.`);

  updateHUD();
}

// =====================================
// DRAW ALL SEVEN ROOMS
// =====================================

function drawRooms() {
  targets = [];

  roomBase();

  // ===================================
  // ROOM 1: MAIN ROOM
  // ===================================

  if (room === "main") {
    rug(125, 94, 132, 101);

    // Coffee table
    box(150, 116, 82, 39, "#98745b");
    box(155, 121, 72, 29, "#d8b38b");

    write(
      "WELCOME",
      191,
      139,
      "#fff6df"
    );

    plant(53, 171);
    plant(327, 171);

    // Ocean-view window
    box(38, 31, 58, 21, "#fff1d7");
    box(41, 34, 52, 15, "#77d3d1");
    box(41, 42, 52, 7, "#3293a6");

    // Couch
    box(270, 103, 64, 32, "#bde0d1");
    box(275, 109, 54, 21, "#83c3ba");

    write(
      "BEACH HOUSE",
      192,
      71,
      "#557d70",
      13
    );
  }

  // ===================================
  // ROOM 2: BARREL ROOM
  // ===================================

  if (room === "barrel") {
    rug(125, 78, 135, 96, "#aad8ca");

    const barrelPlaces = [
      [153, 97],
      [225, 121],
      [85, 162]
    ];

    barrelPlaces.forEach(([x, y], i) => {
      barrel(x, y);

      // No visible E prompt on barrels.
      register(
        x,
        y,
        40,
        44,
        () => {
          if (i === starBarrel) {
            collect("stars");
          } else {
            message("Nothing inside this barrel.");
          }
        }
      );
    });
  }

  // ===================================
  // ROOM 3: MOON BEDROOM
  // ===================================

  if (room === "sleep") {
    rug(130, 115, 132, 81, "#a5d1c0");

    bed(131, 70);

    // Bedside furniture
    box(66, 95, 38, 33, "#a17b5e");
    box(70, 100, 30, 23, "#e3cba1");

    plant(311, 160);

    // Moon under the bed.
    // No hint and no E indicator.
    register(
      131,
      70,
      115,
      74,
      () => collect("moon")
    );
  }

  // ===================================
  // ROOM 4: STORAGE ROOM
  // ===================================

  if (room === "storage") {
    // Shelving
    box(45, 55, 292, 135, "#a78968");

    box(55, 61, 274, 9, "#806349");
    box(55, 119, 274, 8, "#806349");
    box(55, 178, 274, 8, "#806349");

    boxPlaces.forEach(([x, y], i) => {
      storageBox(x, y);

      // All boxes identical.
      // Item locations randomized each game.
      register(
        x,
        y,
        42,
        31,
        () => {
          if (i === slothBox) {
            collect("sloth");
          } else if (i === dolphinBox) {
            collect("dolphins");
          } else {
            message(
              "Just an ordinary storage box."
            );
          }
        }
      );
    });

    write(
      "STORAGE",
      192,
      37,
      "#795c47",
      12
    );
  }

  // ===================================
  // ROOM 5: COZY BEDROOM
  // ===================================

  if (room === "bedroom") {
    // Existing bedroom design remains.

    bed(220, 91);

    rug(
      100,
      128,
      100,
      84,
      "#c9a6ab"
    );

    desk(60, 63);
    bookshelf(278, 164);
    chair(119, 105);
    plant(45, 171);

    // Hidden seashell in the desk.
    register(
      60,
      63,
      87,
      38,
      () => collect("shell")
    );
  }

  // ===================================
  // ROOM 6: BALL PIT ROOM
  // ===================================

  if (room === "play") {
    // Ball pit
    box(32, 80, 195, 140, "#a27865");
    box(38, 86, 183, 128, "#e7cca7");

    const colors = [
      "#ec95a4",
      "#efd885",
      "#80d0c5",
      "#95b9df"
    ];

    // Pixel-art colored balls
    for (let i = 0; i < 150; i++) {
      dot(
        45 + (i * 37) % 169,
        93 + (i * 53) % 115,
        5,
        colors[i % 4]
      );
    }

    // Cubbies
    box(240, 65, 114, 143, "#95785f");

    cubbyPlaces.forEach(([x, y], i) => {
      // Every cubby appears full.
      box(x, y, 20, 34, "#d5b18c");

      box(x + 3, y + 5, 6, 15, "#77bba9");
      box(x + 11, y + 8, 5, 12, "#e8b686");
      box(x + 3, y + 23, 13, 6, "#7da7b4");

      rim(
        x,
        y,
        20,
        34,
        "#81634c"
      );

      // Gift location randomized.
      // No E indicators on cubbies.
      register(
        x,
        y,
        20,
        34,
        () => {
          if (i === giftCubby) {
            collect("gift");
          } else {
            message(
              "This cubby has nothing special."
            );
          }
        }
      );
    });

    write(
      "BALL PIT",
      129,
      68,
      "#745448"
    );

    write(
      "CUBBIES",
      297,
      54,
      "#745448"
    );
  }

  // ===================================
  // ROOM 7: SECRET CONSOLE ROOM
  // ===================================

  if (room === "console") {
    rug(
      114,
      61,
      156,
      148,
      "#8fbfb6"
    );

    // Console pedestal
    box(166, 108, 54, 46, "#556875");
    box(172, 114, 42, 35, "#adc0bf");

    // Red button
    dot(193, 124, 11, "#803a42");
    dot(193, 121, 9, "#f34b53");

    box(181, 143, 25, 4, "#415a67");

    write(
      "PRESS THE RED BUTTON",
      192,
      81,
      "#fff8e8"
    );

    // The console is interactive,
    // but does not display an E prompt.
    register(
      176,
      109,
      34,
      29,
      () => {
        if (found.size === 6) {
          playing = false;

          // Start original birthday project.
          window.location.href = "index.html";
        }
      }
    );
  }

  // Register and draw the room's doors.
  maps[room].forEach(([side, to, at]) => {
    door(side, to, at);
  });
}

// =====================================
// FEMALE PIXEL-ART CHARACTER
// =====================================

function drawPlayer() {
  const x = Math.round(player.x);
  const y = Math.round(player.y);

  const step = player.moving
    ? Math.round(Math.sin(walkFrame) * 2)
    : 0;

  // Ground shadow
  ctx.fillStyle = "rgba(55,68,65,.25)";
  ctx.beginPath();

  ctx.ellipse(
    x,
    y + 12,
    11,
    4,
    0,
    0,
    Math.PI * 2
  );

  ctx.fill();

  const hair = "#624337";
  const skin = "#e8bb94";

  // Long brown hair
  box(x - 7, y - 15, 14, 21, hair);
  box(x - 8, y - 8, 4, 16, hair);
  box(x + 4, y - 8, 4, 16, hair);

  // Legs
  box(x - 5, y + 5 + step, 4, 7, "#42637a");
  box(x + 1, y + 5 - step, 4, 7, "#42637a");

  // Shoes
  box(x - 6, y + 11 + step, 5, 3, "#594b4a");
  box(x + 1, y + 11 - step, 5, 3, "#594b4a");

  // Aquamarine shirt
  box(x - 6, y - 5, 12, 12, "#64bfb6");
  box(x - 3, y - 4, 6, 8, "#9ce2d5");

  // Arms
  box(x - 9, y - 4 + step, 3, 9, skin);
  box(x + 6, y - 4 - step, 3, 9, skin);

  // Head
  box(x - 6, y - 16, 12, 11, skin);

  // Hair around face
  box(x - 8, y - 16, 3, 11, hair);
  box(x + 5, y - 16, 3, 11, hair);

  // Top of hair
  box(x - 7, y - 19, 14, 5, hair);
  box(x - 4, y - 19, 7, 2, "#89604a");

  // Bangs
  box(x - 6, y - 15, 5, 3, hair);
  box(x + 2, y - 15, 3, 2, hair);

  if (player.direction === "up") {
    // Back of head
    box(x - 5, y - 14, 10, 9, hair);
    box(x - 3, y - 16, 6, 5, "#89604a");
  } else {
    // Eyes
    box(x - 4, y - 10, 2, 2, "#343442");
    box(x + 2, y - 10, 2, 2, "#343442");

    // Smile
    box(x - 1, y - 6, 3, 1, "#b87d73");
  }
}

// =====================================
// FIND NEAREST INTERACTIVE OBJECT
// =====================================

function closest() {
  return targets
    .map(target => ({
      ...target,
      d: distance(
        player.x,
        player.y,
        target.x + target.w / 2,
        target.y + target.h / 2
      )
    }))
    .filter(target => target.d < 48)
    .sort((a, b) => a.d - b.d)[0];
}

// =====================================
// GENERAL INTERACTION FUNCTION
// =====================================

function interact() {
  if (!playing) return;

  const target = closest();

  if (target) {
    target.act();
  } else {
    message(
      "Move closer to something you want to examine."
    );
  }
}

// =====================================
// TIMER AND CHARACTER MOVEMENT
// =====================================

function update(dt) {
  if (!playing) return;

  // Countdown runs only until all items found.
  if (found.size < 6) {
    timeLeft = Math.max(
      0,
      deadline - performance.now()
    );

    if (timeLeft === 0) {
      showDialog(
        "TIME'S UP!",
        "You ran out of time. Try searching the beach house again.",
        "⌛",
        "Try Again",
        newGame
      );

      return;
    }
  }

  let dx =
    Number(
      pressed.has("d") ||
      pressed.has("ArrowRight")
    ) -
    Number(
      pressed.has("a") ||
      pressed.has("ArrowLeft")
    );

  let dy =
    Number(
      pressed.has("s") ||
      pressed.has("ArrowDown")
    ) -
    Number(
      pressed.has("w") ||
      pressed.has("ArrowUp")
    );

  player.moving = dx !== 0 || dy !== 0;

  if (player.moving) {
    const length = Math.hypot(dx, dy);

    dx /= length;
    dy /= length;

    player.x = Math.max(
      27,
      Math.min(
        W - 27,
        player.x + dx * 75 * dt
      )
    );

    player.y = Math.max(
      32,
      Math.min(
        H - 32,
        player.y + dy * 75 * dt
      )
    );

    player.direction =
      Math.abs(dx) > Math.abs(dy)
        ? (dx > 0 ? "right" : "left")
        : (dy > 0 ? "down" : "up");

    walkFrame += dt * 12;
  }

  // Ball pit resets the game without warning.
  if (
    room === "play" &&
    player.x > 38 &&
    player.x < 221 &&
    player.y > 85 &&
    player.y < 215
  ) {
    showDialog(
      "OOPS! THE BALL PIT!",
      "You fell in! Your items and timer must start over.",
      "🫧",
      "Start From Scratch",
      newGame
    );

    return;
  }

  updateHUD();
}

// =====================================
// DRAW GAME AND DOOR-ONLY E PROMPTS
// =====================================

function draw() {
  drawRooms();
  drawPlayer();

  if (!playing) return;

  // ONLY search for doors.
  // Ordinary items never display E.
  const nearbyDoor = targets
    .filter(target => target.isDoor === true)
    .map(target => ({
      ...target,
      d: distance(
        player.x,
        player.y,
        target.x + target.w / 2,
        target.y + target.h / 2
      )
    }))
    .filter(target => target.d < 48)
    .sort((a, b) => a.d - b.d)[0];

  if (nearbyDoor) {
    const x = nearbyDoor.x + nearbyDoor.w / 2;
    const y = nearbyDoor.y + nearbyDoor.h / 2;

    // Small background behind E
    box(
      x - 6,
      y - 38,
      12,
      13,
      "#285a65"
    );

    write(
      "E",
      x,
      y - 28,
      "#fff4d6",
      9
    );
  }
}

// =====================================
// MAIN GAME LOOP
// =====================================

function loop(now) {
  const dt = Math.min(
    (now - lastFrame) / 1000,
    0.06
  );

  lastFrame = now;

  update(dt);
  draw();

  requestAnimationFrame(loop);
}

// =====================================
// KEYBOARD CONTROLS
// =====================================

window.addEventListener("keydown", event => {
  const key = event.key.length === 1
    ? event.key.toLowerCase()
    : event.key;

  if ([
    "ArrowUp",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
    "w",
    "a",
    "s",
    "d",
    "e",
    " ",
    "Enter"
  ].includes(key)) {
    event.preventDefault();
  }

  // Dialog controls
  if (
    !$("overlay").classList.contains("hidden")
  ) {
    if (
      (key === "Enter" || key === " ") &&
      !event.repeat
    ) {
      dialogAction();
    }

    return;
  }

  // Interact with nearby object or door.
  if (key === "e" || key === " ") {
    if (!event.repeat) {
      interact();
    }
  } else {
    pressed.add(key);
  }
});

window.addEventListener("keyup", event => {
  const key = event.key.length === 1
    ? event.key.toLowerCase()
    : event.key;

  pressed.delete(key);
});

window.addEventListener("blur", () => {
  pressed.clear();
});

// =====================================
// MOUSE CLICK INTERACTIONS
// =====================================

canvas.addEventListener("pointerdown", event => {
  if (!playing) return;

  const bounds = canvas.getBoundingClientRect();

  const x =
    (event.clientX - bounds.left) * W / bounds.width;

  const y =
    (event.clientY - bounds.top) * H / bounds.height;

  const target = targets.find(target => {
    return (
      x >= target.x - 4 &&
      x <= target.x + target.w + 4 &&
      y >= target.y - 4 &&
      y <= target.y + target.h + 4
    );
  });

  if (!target) return;

  if (
    distance(
      player.x,
      player.y,
      target.x + target.w / 2,
      target.y + target.h / 2
    ) < 58
  ) {
    target.act();
  } else {
    message(
      "Walk closer before searching there."
    );
  }
});

// =====================================
// TOUCH / MOBILE CONTROLS
// =====================================

document
  .querySelectorAll("[data-move]")
  .forEach(button => {
    const key = {
      up: "ArrowUp",
      down: "ArrowDown",
      left: "ArrowLeft",
      right: "ArrowRight"
    }[button.dataset.move];

    button.addEventListener(
      "pointerdown",
      event => {
        event.preventDefault();

        pressed.add(key);

        button.setPointerCapture(
          event.pointerId
        );
      }
    );

    const release = () => pressed.delete(key);

    button.addEventListener(
      "pointerup",
      release
    );

    button.addEventListener(
      "pointercancel",
      release
    );

    button.addEventListener(
      "lostpointercapture",
      release
    );
  });

$("touchInteract").addEventListener(
  "click",
  interact
);

// =====================================
// INITIAL START SCREEN
// =====================================

showDialog(
  "A SECRET SURPRISE",
  "FIND ALL ITEMS WITHIN THIS TIME LIMIT TO REVEAL A SURPRISE.",
  "",
  "Begin the Search",
  newGame,
  "You have exactly two minutes."
);

requestAnimationFrame(loop);