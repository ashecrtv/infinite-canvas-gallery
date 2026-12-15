/*
 * Infinite Canvas: a drag-anywhere wall of artwork that loops forever, with an Explore / List switch.
 * Plain JavaScript, no libraries. Put an element with the `data-infinite-canvas` attribute on the page,
 * load pieces.js (your artwork) and then this file.
 */
(function () {
  "use strict";

  // ---------------------------------------------------------------------------------------------
  // Layout. The canvas is one tile that repeats forever in every direction: a staggered grid of big
  // cells, each holding one picture at a random size and position (seeded, so it is the same on
  // every visit). Every picture stays inside its own cell with a clean gutter, so nothing overlaps,
  // even where tiles meet.
  // ---------------------------------------------------------------------------------------------
  var COLUMNS = 8; // even, so the stagger lines up where tiles meet
  var ROWS = 6; // 48 cells: room for every piece at least once
  var CELL_WIDTH = 500;
  var CELL_HEIGHT = 520;
  var MAX_IMAGE_WIDTH = 330;
  var MAX_IMAGE_HEIGHT = 400;
  var CELL_MARGIN = 40;
  var MIN_SIZE_FACTOR = 0.58;
  var TILE_WIDTH = COLUMNS * CELL_WIDTH;
  var TILE_HEIGHT = ROWS * CELL_HEIGHT;
  /** The screen size the canvas is drawn for; smaller screens scale it down (never below 0.6, never above 1). */
  var DESIGN_WIDTH = 1512;
  var DESIGN_HEIGHT = 982;
  var LAYOUT_SEED = 20260514;

  function createRandom(seed) {
    var state = seed >>> 0;
    return function () {
      state = (state + 0x6d2b79f5) >>> 0;
      var t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function gcd(a, b) {
    return b === 0 ? a : gcd(b, a % b);
  }

  // Walking through the pieces in steps (not one by one) keeps neighbours, and repeated copies, apart.
  // The step must share no factor with the number of pieces, or some pieces would never be used.
  function pickStep(count) {
    var steps = [5, 7, 3, 4, 2];
    for (var i = 0; i < steps.length; i += 1) if (gcd(steps[i], count) === 1) return steps[i];
    return 1;
  }

  function createLayout(pieces, seed) {
    if (pieces.length === 0) return [];
    var random = createRandom(seed === undefined ? LAYOUT_SEED : seed);
    var step = pickStep(pieces.length);
    var placements = [];

    for (var row = 0; row < ROWS; row += 1) {
      for (var column = 0; column < COLUMNS; column += 1) {
        var cell = row * COLUMNS + column;
        var index = (cell * step) % pieces.length;
        var piece = pieces[index];
        var fit = Math.min(MAX_IMAGE_WIDTH / piece.width, MAX_IMAGE_HEIGHT / piece.height);
        var size = fit * (MIN_SIZE_FACTOR + random() * (1 - MIN_SIZE_FACTOR));
        var freeX = CELL_WIDTH - piece.width * size - CELL_MARGIN * 2;
        var freeY = CELL_HEIGHT - piece.height * size - CELL_MARGIN * 2;
        // Every second column sits half a cell lower, which gives the staggered look.
        var stagger = column % 2 === 1 ? CELL_HEIGHT / 2 : 0;

        placements.push({
          key: cell + ":" + index,
          index: index,
          size: size,
          width: piece.width,
          height: piece.height,
          x: column * CELL_WIDTH + CELL_MARGIN + random() * freeX - TILE_WIDTH / 2,
          y: row * CELL_HEIGHT + stagger + CELL_MARGIN + random() * freeY - TILE_HEIGHT / 2,
        });
      }
    }
    return placements;
  }

  // ---------------------------------------------------------------------------------------------
  // Canvas
  // ---------------------------------------------------------------------------------------------
  var EASE = 0.085; // how much of the remaining distance the view covers each frame (at 60fps) while dragging
  var WHEEL_EASE = 0.22; // the same for the wheel and trackpad, which already glide on their own
  var THROW = 140; // how far a flick carries on after you let go
  var FLIGHT_MS = 1000; // one card flying between the views
  var STAGGER_MS = 45; // delay between one card's flight and the next
  var LANDING_MS = 420;
  var LIST_GAP = 14;
  var FLIGHT_EASING = "cubic-bezier(0.76, 0, 0.18, 1)";

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }
  // Folds a position into -period/2 … period/2, which is what makes the canvas and the list loop forever.
  function wrap(value, period) {
    return ((((value + period / 2) % period) + period) % period) - period / 2;
  }
  function range(reach) {
    var out = [];
    for (var i = -reach; i <= reach; i += 1) out.push(i);
    return out;
  }

  function listGeometry(pieces, viewportHeight) {
    var height = clamp(viewportHeight * 0.3, 150, 280);
    var widths = pieces.map(function (piece) {
      return (piece.width * height) / piece.height;
    });
    var xs = [];
    var total = 0;
    widths.forEach(function (width) {
      xs.push(total);
      total += width + LIST_GAP;
    });
    return { height: height, widths: widths, xs: xs, total: total };
  }

  function el(tag, className) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    return node;
  }

  var EXPLORE_ICON =
    '<svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">' +
    '<rect x="0" y="0" width="4" height="4" fill="currentColor"/><rect x="6" y="0" width="4" height="4" fill="currentColor"/>' +
    '<rect x="0" y="6" width="4" height="4" fill="currentColor"/><rect x="6" y="6" width="4" height="4" fill="currentColor"/></svg>';
  var LIST_ICON =
    '<svg width="12" height="11" viewBox="0 0 12 11" aria-hidden="true">' +
    '<rect x="0" y="0" width="2" height="11" fill="currentColor"/><rect x="3.5" y="0" width="1" height="11" fill="currentColor"/>' +
    '<rect x="6" y="0" width="2.5" height="11" fill="currentColor"/><rect x="10" y="0" width="2" height="11" fill="currentColor"/></svg>';

  function makeArt(piece, alt, sync) {
    var frame = el("div", "tds-ic__frame");
    var img = el("img", "tds-ic__img");
    img.src = piece.src;
    img.alt = alt;
    img.draggable = false;
    img.loading = "lazy"; // the loader below fetches them in order of need
    if (sync) img.decoding = "sync";
    var crop = piece.crop;
    if (crop) {
      img.style.inset = "auto";
      img.style.left = crop.left + "px";
      img.style.top = crop.top + "px";
      img.style.width = crop.width + "px";
      img.style.height = crop.height + "px";
    }
    frame.appendChild(img);
    return frame;
  }

  // Project details under a card. Counter-scaled so the text is always its true pixel size.
  function makeCaption(piece, scale) {
    var caption = el("figcaption", "tds-ic__caption");
    caption.style.transform = "scale(" + 1 / scale + ")";
    var project = el("span", "tds-ic__project");
    project.textContent = piece.project;
    var services = el("span", "tds-ic__services");
    services.textContent = piece.services;
    caption.appendChild(project);
    caption.appendChild(services);
    // No project and no services: no caption at all.
    if (!piece.project && !piece.services) caption.style.display = "none";
    return caption;
  }

  function createInfiniteCanvas(root, pieces, options) {
    options = options || {};
    var exploreLabel = options.exploreLabel || "Explore";
    var listLabel = options.listLabel || "List";
    var reduceMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    var layout = createLayout(pieces);

    root.classList.add("tds-ic");
    root.tabIndex = 0;
    root.textContent = "";

    var parallaxEl = el("div", "tds-ic__parallax");
    var worldEl = el("div", "tds-ic__world");
    parallaxEl.appendChild(worldEl);
    var listEl = el("div", "tds-ic__list");
    var toggle = el("div", "tds-ic__toggle");
    toggle.setAttribute("role", "group");
    toggle.setAttribute("aria-label", "View mode");
    var exploreButton = el("button");
    exploreButton.type = "button";
    exploreButton.innerHTML = EXPLORE_ICON + "<span></span>";
    exploreButton.querySelector("span").textContent = exploreLabel;
    var listButton = el("button");
    listButton.type = "button";
    listButton.innerHTML = "<span></span>" + LIST_ICON;
    listButton.querySelector("span").textContent = listLabel;
    toggle.appendChild(exploreButton);
    toggle.appendChild(listButton);
    root.appendChild(parallaxEl);
    root.appendChild(listEl);
    root.appendChild(toggle);

    // State
    var size = { w: 0, h: 0 };
    var scale = 1;
    var tiles = { columns: [], rows: [] };
    var list = listGeometry(pieces, 0);
    var listCopies = [];
    var imagesReady = false; // every picture decoded: the list can fly
    var canvasReady = false; // the pictures on screen are decoded: the canvas can show
    var phase = "explore"; // explore | toList | listAnimating | list | toExplore | landing
    var isDragging = false;
    var isMoving = false;
    var canvasFrames = [];
    var primaryCopies = pieces.map(function () {
      return 0;
    });
    var target = { cx: 0, cy: 0, lx: 0 };
    var current = { cx: 0, cy: 0, lx: 0 };
    var frameId = null;
    var timers = [];
    var drag = null;
    var parallax = { offset: { x: 0, y: 0 }, frozen: false, layer: parallaxEl };
    var items = [];
    var itemsDirty = true;
    var worldKey = "";

    // The cards don't change while the view moves (only the layer they sit in does), so they are
    // built once per screen size.
    function buildWorld() {
      var fragment = document.createDocumentFragment();
      tiles.rows.forEach(function (tileY) {
        tiles.columns.forEach(function (tileX) {
          var isOrigin = tileX === 0 && tileY === 0;
          layout.forEach(function (placement) {
            var piece = pieces[placement.index];
            var figure = el("figure", "tds-ic__piece");
            if (!isOrigin) figure.setAttribute("aria-hidden", "true");
            figure.style.left = placement.x + tileX * TILE_WIDTH + "px";
            figure.style.top = placement.y + tileY * TILE_HEIGHT + "px";
            figure.style.width = placement.width + "px";
            figure.style.height = placement.height + "px";
            figure.style.transform = "scale(" + placement.size + ")";
            figure.appendChild(makeArt(piece, isOrigin ? piece.alt : ""));
            figure.appendChild(makeCaption(piece, placement.size * scale));
            fragment.appendChild(figure);
          });
        });
      });
      worldEl.textContent = "";
      worldEl.appendChild(fragment);
    }

    // The list keeps its images mounted while hidden, so they stay decoded between view changes.
    function buildList() {
      var fragment = document.createDocumentFragment();
      items = [];
      listCopies.forEach(function (copy) {
        pieces.forEach(function (piece, index) {
          var figure = el("figure", "tds-ic__item");
          if (copy !== 0) figure.setAttribute("aria-hidden", "true");
          figure.style.width = piece.width + "px";
          figure.style.height = piece.height + "px";
          figure.appendChild(makeArt(piece, copy === 0 ? piece.alt : "", true));
          var caption = makeCaption(piece, 1);
          figure.appendChild(caption);
          fragment.appendChild(figure);
          items.push({ el: figure, caption: caption, copy: copy, index: index });
        });
      });
      listEl.textContent = "";
      listEl.appendChild(fragment);
      itemsDirty = true;
    }

    function measure() {
      var w = root.clientWidth;
      var h = root.clientHeight;
      if (w === size.w && h === size.h) return;
      size = { w: w, h: h };
      scale = clamp(Math.min(w / DESIGN_WIDTH, h / DESIGN_HEIGHT), 0.6, 1);
      // Just enough copies of the tile to cover the screen wherever the view wraps, with a margin
      // for the parallax drift and for the staggered columns that hang half a cell below their tile.
      tiles = {
        columns: range(Math.ceil((w / 2 + 100) / (TILE_WIDTH * scale) + 0.5)),
        rows: range(Math.ceil((h / 2 + 100 + (CELL_HEIGHT / 2) * scale) / (TILE_HEIGHT * scale) + 0.5)),
      };
      list = listGeometry(pieces, h);
      var copies = range(Math.ceil(w / list.total / 2) + 1);
      var key = tiles.columns.length + "x" + tiles.rows.length + "@" + scale;
      if (key !== worldKey) {
        worldKey = key;
        buildWorld();
      }
      if (copies.length !== listCopies.length) {
        listCopies = copies;
        buildList();
      }
      itemsDirty = true;
      render();
    }

    function listFrame(index, copy) {
      return {
        x: size.w / 2 - list.total / 2 + wrap(current.lx, list.total) + copy * list.total + list.xs[index],
        y: size.h / 2 - list.height / 2,
        s: list.height / pieces[index].height,
      };
    }

    var lastStateKey = "";

    function render() {
      var ready = imagesReady && size.w > 0;
      var showable = (canvasReady || imagesReady) && size.w > 0;
      var isListMode = phase === "listAnimating" || phase === "list";
      var showCanvas = showable && (phase === "explore" || phase === "landing");
      var primaryAtCanvas = phase === "toList" || phase === "toExplore" || phase === "landing";
      var primaryAnimates = phase === "listAnimating" || phase === "toExplore";

      // Settings that rarely change are only written when they do, to keep each frame cheap.
      var stateKey = [isDragging, isMoving, phase, ready, showable].join();
      var stateChanged = stateKey !== lastStateKey;
      lastStateKey = stateKey;
      if (stateChanged) {
        root.classList.toggle("is-dragging", isDragging);
        root.classList.toggle("is-moving", isMoving);
        root.classList.toggle("is-list", isListMode);
        root.setAttribute(
          "aria-label",
          isListMode ? "Scrollable looping list of artwork" : "Draggable infinite canvas of artwork",
        );
      }

      var offsetX = wrap(current.cx, TILE_WIDTH * scale);
      var offsetY = wrap(current.cy, TILE_HEIGHT * scale);
      worldEl.style.transform = "translate3d(" + offsetX + "px, " + offsetY + "px, 0) scale(" + scale + ")";
      if (stateChanged) {
        worldEl.setAttribute("aria-hidden", String(!showCanvas));
        worldEl.style.opacity = showCanvas ? "1" : "0";
        worldEl.style.transition = "opacity " + (phase === "landing" ? LANDING_MS : 320) + "ms ease";
        listEl.setAttribute("aria-hidden", String(phase === "explore"));
        listEl.style.visibility = phase === "explore" ? "hidden" : "visible";
      }

      // While the canvas shows, the hidden list only needs updating after it is rebuilt or the view changes.
      if (phase !== "explore" || itemsDirty) {
        itemsDirty = false;
        items.forEach(function (item) {
          var index = item.index;
          var isPrimary = item.copy === primaryCopies[index];
          var frame =
            isPrimary && primaryAtCanvas && canvasFrames[index] ? canvasFrames[index] : listFrame(index, item.copy);
          var delay = phase === "toExplore" ? (pieces.length - 1 - index) * STAGGER_MS : index * STAGGER_MS;
          var style = item.el.style;
          style.transition = isPrimary
            ? primaryAnimates
              ? "transform " + FLIGHT_MS + "ms " + FLIGHT_EASING + " " + delay + "ms"
              : "none"
            : "opacity 420ms ease " + (phase === "listAnimating" ? FLIGHT_MS * 0.6 : 0) + "ms";
          style.transform = "translate3d(" + frame.x + "px, " + frame.y + "px, 0) scale(" + frame.s + ")";
          style.opacity = isPrimary || isListMode ? "1" : "0";
          item.caption.style.transform = "scale(" + 1 / frame.s + ")";
        });
      }

      if (!stateChanged) return;
      exploreButton.classList.toggle("is-active", !isListMode);
      exploreButton.setAttribute("aria-pressed", String(phase === "explore" || phase === "landing"));
      exploreButton.disabled = !ready;
      listButton.classList.toggle("is-active", isListMode);
      listButton.setAttribute("aria-pressed", String(isListMode));
      listButton.disabled = !ready;
    }

    function changePhase(next) {
      phase = next;
      // The parallax pauses during view changes, so the flights start and land exactly on the grid.
      parallax.frozen = next !== "explore";
      itemsDirty = true;
      render();
    }

    function schedule(callback, delay) {
      timers.push(window.setTimeout(callback, delay));
    }

    // Eases the visible position towards the target: that is the smooth trailing feel while dragging.
    function tick(now) {
      // Time-based, so it moves at the same speed on 60Hz and 120Hz screens.
      var elapsed = lastTick === null ? 16.7 : Math.min(now - lastTick, 64);
      lastTick = now;
      var base = lastInput === "wheel" ? WHEEL_EASE : EASE;
      var ease = reduceMotionQuery.matches ? 1 : 1 - Math.pow(1 - base, elapsed / 16.7);
      current.cx += (target.cx - current.cx) * ease;
      current.cy += (target.cy - current.cy) * ease;
      current.lx += (target.lx - current.lx) * ease;

      var settled =
        Math.abs(target.cx - current.cx) < 0.1 &&
        Math.abs(target.cy - current.cy) < 0.1 &&
        Math.abs(target.lx - current.lx) < 0.1;
      if (settled) current = { cx: target.cx, cy: target.cy, lx: target.lx };

      // Within a couple of pixels of resting counts as still (the captions come back then).
      isMoving =
        Math.abs(target.cx - current.cx) > 2 || Math.abs(target.cy - current.cy) > 2 || Math.abs(target.lx - current.lx) > 2;
      render();
      frameId = settled && !drag ? null : requestAnimationFrame(tick);
      if (frameId === null) lastTick = null;
    }

    var lastTick = null;
    var lastInput = "drag";

    function startLoop() {
      if (frameId === null) frameId = requestAnimationFrame(tick);
    }

    function moveTarget(dx, dy) {
      if (phase === "explore") {
        target.cx += dx;
        target.cy += dy;
      } else if (phase === "list") {
        target.lx += dx + dy; // the list only runs sideways, so up and down scroll it too
      } else {
        return;
      }
      startLoop();
    }

    function resetView() {
      if (phase === "explore") {
        target.cx = 0;
        target.cy = 0;
      } else if (phase === "list") {
        target.lx = 0;
      }
      startLoop();
    }

    // Where each piece's nearest copy on the canvas is on screen right now.
    function measureCanvasFrames() {
      var periodX = TILE_WIDTH * scale;
      var periodY = TILE_HEIGHT * scale;
      var originX = size.w / 2 + wrap(current.cx, periodX) + parallax.offset.x;
      var originY = size.h / 2 + wrap(current.cy, periodY) + parallax.offset.y;

      return pieces.map(function (_, index) {
        var best = { x: 0, y: 0, s: scale, distance: Infinity };
        layout.forEach(function (placement) {
          if (placement.index !== index) return;
          var width = placement.width * placement.size * scale;
          var height = placement.height * placement.size * scale;
          var baseX = originX + placement.x * scale;
          var baseY = originY + placement.y * scale;
          var x = baseX + Math.round((size.w / 2 - (baseX + width / 2)) / periodX) * periodX;
          var y = baseY + Math.round((size.h / 2 - (baseY + height / 2)) / periodY) * periodY;
          var distance = Math.hypot(x + width / 2 - size.w / 2, y + height / 2 - size.h / 2);
          if (distance < best.distance) best = { x: x, y: y, s: placement.size * scale, distance: distance };
        });
        return { x: best.x, y: best.y, s: best.s };
      });
    }

    function stopDrag() {
      drag = null;
      isDragging = false;
    }

    function showList() {
      if (phase !== "explore") return;
      stopDrag();
      // Freeze the canvas where it is, so the cards fly from exactly what the visitor sees.
      current = { cx: current.cx, cy: current.cy, lx: 0 };
      target = { cx: current.cx, cy: current.cy, lx: 0 };
      canvasFrames = measureCanvasFrames();
      primaryCopies = pieces.map(function () {
        return 0;
      });
      changePhase("toList");
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          changePhase("listAnimating");
        });
      });
      schedule(function () {
        changePhase("list");
      }, FLIGHT_MS + STAGGER_MS * pieces.length);
    }

    function showExplore() {
      if (phase !== "list") return;
      stopDrag();
      target = { cx: current.cx, cy: current.cy, lx: current.lx };

      // Each card flies back from whichever copy in the list is closest to the middle.
      var lx = wrap(current.lx, list.total);
      primaryCopies = pieces.map(function (_, index) {
        var centre = -list.total / 2 + lx + list.xs[index] + list.widths[index] / 2;
        return Math.round(-centre / list.total);
      });
      canvasFrames = measureCanvasFrames();
      changePhase("toExplore");
      schedule(function () {
        changePhase("landing");
      }, FLIGHT_MS + STAGGER_MS * pieces.length);
      schedule(function () {
        changePhase("explore");
      }, FLIGHT_MS + STAGGER_MS * pieces.length + LANDING_MS);
    }

    exploreButton.addEventListener("click", showExplore);
    listButton.addEventListener("click", showList);

    root.addEventListener("keydown", function (event) {
      if (event.target !== root) return; // keys on the toggle buttons belong to them
      if (event.key === "Home" || event.key.toLowerCase() === "r") resetView();
      else if (event.key === "ArrowLeft") moveTarget(80, 0);
      else if (event.key === "ArrowRight") moveTarget(-80, 0);
      else if (event.key === "ArrowUp") moveTarget(0, 80);
      else if (event.key === "ArrowDown") moveTarget(0, -80);
      else return;
      event.preventDefault();
    });

    root.addEventListener("pointerdown", function (event) {
      lastInput = "drag";
      if (event.button !== 0 || event.target.closest("button") || (phase !== "explore" && phase !== "list")) return;
      root.setPointerCapture(event.pointerId);
      drag = {
        pointerId: event.pointerId,
        last: { x: event.clientX, y: event.clientY },
        lastTime: performance.now(),
        velocity: { x: 0, y: 0 },
      };
      isDragging = true;
      render();
      startLoop();
    });

    root.addEventListener("pointermove", function (event) {
      if (!drag || drag.pointerId !== event.pointerId) return;
      var now = performance.now();
      var elapsed = Math.max(now - drag.lastTime, 8);
      var dx = event.clientX - drag.last.x;
      var dy = event.clientY - drag.last.y;
      drag.velocity = { x: dx / elapsed, y: dy / elapsed };
      drag.last = { x: event.clientX, y: event.clientY };
      drag.lastTime = now;
      moveTarget(dx, phase === "list" ? 0 : dy); // the list ignores up and down while dragging
    });

    function endDrag(event) {
      var ended = drag;
      if (!ended || ended.pointerId !== event.pointerId) return;
      stopDrag();
      render();
      if (root.hasPointerCapture(event.pointerId)) root.releasePointerCapture(event.pointerId);
      // A flick carries on. If the pointer was held still before letting go, it doesn't. No flick with reduced motion.
      if (!reduceMotionQuery.matches && performance.now() - ended.lastTime < 80) {
        moveTarget(ended.velocity.x * THROW, phase === "list" ? 0 : ended.velocity.y * THROW);
      }
    }
    root.addEventListener("pointerup", endDrag);
    root.addEventListener("pointercancel", endDrag);

    // Not passive: inside an embed, the wheel must pan the gallery rather than scroll the page around it.
    root.addEventListener(
      "wheel",
      function (event) {
        event.preventDefault();
        // Some mice report lines or pages rather than pixels.
        var unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? size.h || 800 : 1;
        lastInput = "wheel";
        moveTarget(-event.deltaX * unit, -event.deltaY * unit);
      },
      { passive: false },
    );
    root.addEventListener("dblclick", resetView);

    // The canvas fills whatever element it is in, so everything is measured from that element.
    new ResizeObserver(measure).observe(root);
    measure();

    // Pictures load in order of need: the ones on screen first, and the canvas shows as soon as those
    // are ready (or after 2.5s at most). The rest follow in the background; the list waits for all of
    // them, so its flight never shows a half-loaded picture.
    function decode(piece) {
      var image = new Image();
      image.src = piece.src;
      return image.decode().catch(function () {
        return undefined;
      });
    }
    var onScreen = [];
    layout.forEach(function (placement) {
      var x = placement.x * scale;
      var y = placement.y * scale;
      var w = placement.width * placement.size * scale;
      var h = placement.height * placement.size * scale;
      var visible = x + w > -size.w / 2 && x < size.w / 2 && y + h > -size.h / 2 && y < size.h / 2;
      if (visible && onScreen.indexOf(placement.index) === -1) onScreen.push(placement.index);
    });
    var firstPaint = Promise.all(
      onScreen.map(function (index) {
        return decode(pieces[index]);
      }),
    );
    Promise.race([
      firstPaint,
      new Promise(function (resolve) {
        window.setTimeout(resolve, 2500);
      }),
    ]).then(function () {
      canvasReady = true;
      render();
    });
    firstPaint
      .then(function () {
        return Promise.all(pieces.map(decode));
      })
      .then(function () {
        imagesReady = true;
        render();
      });

    setupCursorEffects(root, parallax);
  }

  // ---------------------------------------------------------------------------------------------
  // Cursor effects: blob cursor, pixel trail and cursor-driven parallax (mouse and trackpad only).
  // Everything runs in one animation loop that writes styles directly.
  // ---------------------------------------------------------------------------------------------
  var TRAIL_CELL = 11;
  var TRAIL_MIN_LIFE_MS = 900;
  var TRAIL_MAX_LIFE_MS = 1600;
  var TRAIL_MIN_ALPHA = 0.025;
  var TRAIL_MAX_ALPHA = 0.11;
  var TRAIL_BASE_SPREAD = 26;
  var TRAIL_MAX_SPREAD = 95;
  var PARALLAX_X = 36;
  var PARALLAX_Y = 26;

  function gaussian() {
    return Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
  }

  function setupCursorEffects(root, parallaxState) {
    var fineQuery = window.matchMedia("(pointer: fine)");
    var teardown = null;
    var update = function () {
      if (teardown) {
        teardown();
        teardown = null;
      }
      if (fineQuery.matches) teardown = startCursorEffects(root, parallaxState);
    };
    fineQuery.addEventListener("change", update);
    update();
  }

  function startCursorEffects(root, parallaxState) {
    var canvas = el("canvas", "tds-ic__trail");
    canvas.setAttribute("aria-hidden", "true");
    var blob = el("div", "tds-ic__blob");
    blob.setAttribute("aria-hidden", "true");
    root.appendChild(canvas);
    root.appendChild(blob);
    var context = canvas.getContext("2d");
    if (!context) return function () {};

    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var width = root.clientWidth;
    var height = root.clientHeight;

    var resize = function () {
      width = root.clientWidth;
      height = root.clientHeight;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    var observer = new ResizeObserver(resize);
    observer.observe(root);

    var pointer = { x: width / 2, y: height / 2 };
    var blobPosition = { x: pointer.x, y: pointer.y };
    var parallax = { x: 0, y: 0 };
    var cells = new Map();
    var lastPointer = null;
    var visible = false;
    var pressed = false;
    var hoverTarget = 1;
    var hoverScale = 1;
    var frame = 0;

    var addCell = function (x, y, now) {
      var key = Math.floor(x / TRAIL_CELL) + "," + Math.floor(y / TRAIL_CELL);
      var existing = cells.get(key);
      var alpha = TRAIL_MIN_ALPHA + Math.random() * (TRAIL_MAX_ALPHA - TRAIL_MIN_ALPHA);
      cells.set(key, {
        born: now,
        life: TRAIL_MIN_LIFE_MS + Math.random() * (TRAIL_MAX_LIFE_MS - TRAIL_MIN_LIFE_MS),
        // Overlapping hits deepen a pixel slightly instead of making it solid.
        alpha: Math.min(TRAIL_MAX_ALPHA * 1.4, existing ? existing.alpha * 0.6 + alpha : alpha),
      });
    };

    var handleMove = function (event) {
      if (event.pointerType === "touch") return;
      var rect = root.getBoundingClientRect();
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
      visible = true;

      var targetEl = event.target;
      hoverTarget =
        targetEl && targetEl.closest && targetEl.closest("button")
          ? 0.45
          : targetEl && targetEl.closest && targetEl.closest(".tds-ic__piece, .tds-ic__item")
            ? 2.4
            : 1;

      if (!reduceMotion) {
        var now = performance.now();
        var from = lastPointer || pointer;
        var distance = Math.hypot(pointer.x - from.x, pointer.y - from.y);
        // Faster movement spreads the cloud wider and scatters more pixels.
        var spread = Math.min(TRAIL_BASE_SPREAD + distance * 1.6, TRAIL_MAX_SPREAD);
        var count = Math.min(Math.ceil(distance / 5), 16);
        for (var index = 0; index < count; index += 1) {
          var along = Math.random();
          addCell(
            from.x + (pointer.x - from.x) * along + gaussian() * spread * 0.5,
            from.y + (pointer.y - from.y) * along + gaussian() * spread * 0.5,
            now,
          );
        }
      }
      lastPointer = { x: pointer.x, y: pointer.y };
    };
    var handleLeave = function () {
      visible = false;
      lastPointer = null;
    };
    var handleDown = function () {
      pressed = true;
    };
    var handleUp = function () {
      pressed = false;
    };

    var loop = function (now) {
      // Cursor picture: trails the pointer.
      var previousX = blobPosition.x;
      var previousY = blobPosition.y;
      blobPosition.x += (pointer.x - blobPosition.x) * 0.22;
      blobPosition.y += (pointer.y - blobPosition.y) * 0.22;
      var velocityX = blobPosition.x - previousX;
      var velocityY = blobPosition.y - previousY;
      hoverScale += (hoverTarget * (pressed ? 0.8 : 1) - hoverScale) * 0.15;

      // The cursor picture leans a little into the direction it moves, and never stretches or spins.
      var lean = reduceMotion ? 0 : Math.max(-12, Math.min(12, velocityX * 1.5));
      blob.style.transform =
        "translate3d(" + blobPosition.x + "px, " + blobPosition.y + "px, 0) translate(-50%, -50%) rotate(" + lean +
        "deg) scale(" + hoverScale + ")";
      blob.style.opacity = visible ? "1" : "0";

      // Pixel trail: faint grid-snapped grey squares that ease out over their lifetime.
      context.clearRect(0, 0, width, height);
      cells.forEach(function (pixel, key) {
        var age = Math.max(0, (now - pixel.born) / pixel.life);
        if (age >= 1) {
          cells.delete(key);
          return;
        }
        var parts = key.split(",");
        context.fillStyle = "rgba(0, 0, 0, " + pixel.alpha * (1 - age * age) + ")";
        context.fillRect(Number(parts[0]) * TRAIL_CELL, Number(parts[1]) * TRAIL_CELL, TRAIL_CELL, TRAIL_CELL);
      });

      // Parallax: the grid drifts gently opposite to the cursor, for depth.
      var layer = parallaxState.layer;
      if (layer && !reduceMotion && !parallaxState.frozen) {
        var targetX = -(pointer.x / width - 0.5) * 2 * PARALLAX_X;
        var targetY = -(pointer.y / height - 0.5) * 2 * PARALLAX_Y;
        parallax.x += (targetX - parallax.x) * 0.05;
        parallax.y += (targetY - parallax.y) * 0.05;
        layer.style.transform = "translate3d(" + parallax.x + "px, " + parallax.y + "px, 0)";
        parallaxState.offset = { x: parallax.x, y: parallax.y };
      }

      frame = requestAnimationFrame(loop);
    };

    root.addEventListener("pointermove", handleMove, { passive: true });
    root.addEventListener("pointerleave", handleLeave);
    root.addEventListener("pointerdown", handleDown);
    window.addEventListener("pointerup", handleUp);
    frame = requestAnimationFrame(loop);

    return function () {
      cancelAnimationFrame(frame);
      observer.disconnect();
      root.removeEventListener("pointermove", handleMove);
      root.removeEventListener("pointerleave", handleLeave);
      root.removeEventListener("pointerdown", handleDown);
      window.removeEventListener("pointerup", handleUp);
      canvas.remove();
      blob.remove();
      parallaxState.layer.style.transform = "";
      parallaxState.offset = { x: 0, y: 0 };
    };
  }

  window.createInfiniteCanvas = createInfiniteCanvas;

  function init() {
    var pieces = window.INFINITE_CANVAS_PIECES || [];
    document.querySelectorAll("[data-infinite-canvas]").forEach(function (root) {
      createInfiniteCanvas(root, pieces);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
