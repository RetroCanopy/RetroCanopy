/**
 * RetroCanopy — Hyper-Realistic 3D 12-Game App Select Engine
 * - Desktop (> 768px): Concept 1 — 3-Tier Museum Stadium Stand (true 3/4 3D shells, zero-movement light-up)
 * - Mobile (<= 768px): Mobile Concept 3 — 3D Coverflow Cartridge Carousel + 12-Slot Gold Rail
 */
(function () {
  "use strict";

  const SLOT_COORDS = {
    1: { x: "37.0%", y: "83.4%", w: "12.2%", z: 34, tier: "front" },
    2: { x: "50.5%", y: "79.5%", w: "11.5%", z: 33, tier: "front" },
    3: { x: "62.9%", y: "76.0%", w: "10.9%", z: 32, tier: "front" },
    4: { x: "74.4%", y: "72.7%", w: "10.3%", z: 31, tier: "front" },

    5: { x: "33.3%", y: "67.8%", w: "10.8%", z: 24, tier: "middle" },
    6: { x: "46.5%", y: "64.6%", w: "10.3%", z: 23, tier: "middle" },
    7: { x: "58.7%", y: "61.6%", w: "9.8%",  z: 22, tier: "middle" },
    8: { x: "69.8%", y: "58.9%", w: "9.3%",  z: 21, tier: "middle" },

    9:  { x: "30.0%", y: "55.9%", w: "9.9%", z: 14, tier: "top" },
    10: { x: "42.7%", y: "53.2%", w: "9.4%", z: 13, tier: "top" },
    11: { x: "54.5%", y: "50.7%", w: "8.9%", z: 12, tier: "top" },
    12: { x: "65.3%", y: "48.3%", w: "8.5%", z: 11, tier: "top" },
  };

  const SHELL_3D_MAP = {
    amber:       { base: "assets/shells_3d/shell3d_amber.png",       lit: "assets/shells_3d/shell3d_amber_lit.png",       soft: "rgba(255, 190, 42, 0.36)" },
    magenta:     { base: "assets/shells_3d/shell3d_magenta.png",     lit: "assets/shells_3d/shell3d_magenta_lit.png",     soft: "rgba(255, 79, 216, 0.36)" },
    cyan_orange: { base: "assets/shells_3d/shell3d_cyan_orange.png", lit: "assets/shells_3d/shell3d_cyan_orange_lit.png", soft: "rgba(0, 240, 255, 0.36)" },
    violet:      { base: "assets/shells_3d/shell3d_violet.png",      lit: "assets/shells_3d/shell3d_violet_lit.png",      soft: "rgba(176, 98, 255, 0.36)" },
    emerald:     { base: "assets/shells_3d/shell3d_emerald.png",     lit: "assets/shells_3d/shell3d_emerald_lit.png",     soft: "rgba(42, 245, 152, 0.36)" },
    sapphire:    { base: "assets/shells_3d/shell3d_sapphire.png",    lit: "assets/shells_3d/shell3d_sapphire_lit.png",    soft: "rgba(56, 196, 255, 0.36)" },
    crimson:     { base: "assets/shells_3d/shell3d_crimson.png",     lit: "assets/shells_3d/shell3d_crimson_lit.png",     soft: "rgba(255, 68, 88, 0.36)" },
    vault:       { base: "assets/shells_3d/shell3d_vault.png",       lit: "assets/shells_3d/shell3d_vault_lit.png",       soft: "rgba(230, 189, 98, 0.30)" },
  };

  // Straight-on orthographic shells for Mobile Coverflow 3D Carousel
  const SHELL_FRONT_MAP = {
    amber:       { base: "assets/shells/shell_amber.png",       lit: "assets/shells/shell_amber_lit.png" },
    magenta:     { base: "assets/shells/shell_magenta.png",     lit: "assets/shells/shell_magenta_lit.png" },
    cyan_orange: { base: "assets/shells/shell_cyan_orange.png", lit: "assets/shells/shell_cyan_orange_lit.png" },
    violet:      { base: "assets/shells/shell_violet.png",      lit: "assets/shells/shell_violet_lit.png" },
    emerald:     { base: "assets/shells/shell_emerald.png",     lit: "assets/shells/shell_emerald_lit.png" },
    sapphire:    { base: "assets/shells/shell_sapphire.png",    lit: "assets/shells/shell_sapphire_lit.png" },
    crimson:     { base: "assets/shells/shell_crimson.png",     lit: "assets/shells/shell_crimson_lit.png" },
    vault:       { base: "assets/shells/shell_vault.png",       lit: "assets/shells/shell_vault_lit.png" },
  };

  const LOCK_SVG = `
    <svg class="rc12-vault-lock-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect x="4" y="11" width="16" height="10" rx="2.5"></rect>
      <path d="M8 11V7.5a4 4 0 0 1 8 0V11"></path>
      <circle cx="12" cy="16" r="1.2" fill="currentColor"></circle>
    </svg>
  `;

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderLabelContents(game, assetPrefix) {
    if (game.locked) {
      return `
        <div class="rc12-vault-interior">
          ${LOCK_SVG}
          <div class="rc12-vault-title">VAULT LOCKED</div>
          <div class="rc12-vault-slot-code">${esc(game.badgeLeft || "COMING SOON")}</div>
        </div>
      `;
    }
    const coverSrc = game.cover ? assetPrefix + game.cover : "";
    const leftBadgeClass =
      game.badgeLeft && game.badgeLeft.toUpperCase().startsWith("LIVE")
        ? "is-live"
        : "";
    return `
      ${coverSrc ? `<img class="rc12-label-art" src="${esc(coverSrc)}" alt="${esc(game.title)} cover art" />` : ""}
      <div class="rc12-label-scrim"></div>
      <div class="rc12-label-head">
        <div class="rc12-label-title">${esc(game.title)}</div>
        ${game.subtitle ? `<div class="rc12-label-sub">${esc(game.subtitle)}</div>` : ""}
      </div>
      <div class="rc12-label-badges">
        ${game.badgeLeft ? `<span class="rc12-badge ${leftBadgeClass}">${esc(game.badgeLeft)}</span>` : "<span></span>"}
        ${game.badgeRight ? `<span class="rc12-badge">${esc(game.badgeRight)}</span>` : "<span></span>"}
      </div>
    `;
  }

  function renderCartridgeVisual3D(game, assetPrefix) {
    const shellObj = SHELL_3D_MAP[game.shell] || SHELL_3D_MAP.vault;
    return `
      <div class="rc12-cart-visual">
        <img class="rc12-shell-img" src="${esc(assetPrefix + shellObj.base)}" alt="${esc(game.title)} 3D cartridge" loading="eager" />
        <img class="rc12-shell-lit" src="${esc(assetPrefix + shellObj.lit)}" alt="" aria-hidden="true" loading="eager" />
        <div class="rc12-label-bay">
          ${renderLabelContents(game, assetPrefix)}
        </div>
      </div>
    `;
  }

  function renderCoverflowCartridge(game, assetPrefix) {
    const sh = SHELL_FRONT_MAP[game.shell] || SHELL_FRONT_MAP.vault;
    const baseSrc = assetPrefix + sh.base;
    const litSrc = assetPrefix + sh.lit;
    return `
      <div class="rc12-cf-shell-wrap">
        <img class="rc12-shell-img" src="${esc(baseSrc)}" alt="${esc(game.title)} cartridge" loading="eager" />
        <img class="rc12-shell-lit" src="${esc(litSrc)}" alt="" aria-hidden="true" loading="eager" />
        <div class="rc12-cf-label">
          ${renderLabelContents(game, assetPrefix)}
        </div>
        <div class="rc12-cf-reflection">
          <img src="${esc(litSrc)}" alt="" aria-hidden="true" />
        </div>
      </div>
    `;
  }

  function createPlaqueHtml(game, openInSameTab) {
    const label = esc(game.ctaText || (game.locked ? "LOCKED" : "LAUNCH"));
    if (game.locked) {
      return `<button type="button" class="rc12-plaque-btn is-locked" data-rc12-select="${esc(game.id)}" aria-label="${esc(game.title)} Slot ${game.slot}">${label}</button>`;
    }
    if (game.launchUrl && !game.inDevelopment) {
      const targetAttr = openInSameTab ? "" : ' target="_blank" rel="noopener noreferrer"';
      return `<a class="rc12-plaque-btn" href="${esc(game.launchUrl)}"${targetAttr} data-rc12-launch="1" aria-label="Launch ${esc(game.title)}">${label}</a>`;
    }
    return `<button type="button" class="rc12-plaque-btn" data-rc12-select="${esc(game.id)}" aria-label="Preview ${esc(game.title)}">${label}</button>`;
  }

  function populateStage(stageWrap, opts) {
    const games = [...(opts.games || window.RETROCANOPY_GAMES_12 || [])]
      .slice(0, 12)
      .sort((a, b) => a.slot - b.slot);
    const liveCount = games.filter((g) => !g.locked).length;
    const assetPrefix = opts.assetPrefix || "";
    const openInSameTab = Boolean(opts.openInSameTab);

    // Desktop Painter's Z-order (Top -> Middle -> Front)
    const desktopGames = [
      ...games.filter((g) => g.slot >= 9).sort((a, b) => b.slot - a.slot),
      ...games.filter((g) => g.slot >= 5 && g.slot <= 8).sort((a, b) => b.slot - a.slot),
      ...games.filter((g) => g.slot <= 4).sort((a, b) => b.slot - a.slot),
    ];

    const deckSlotsHtml = desktopGames
      .map((game) => {
        const c = SLOT_COORDS[game.slot] || SLOT_COORDS[1];
        const shellObj = SHELL_3D_MAP[game.shell] || SHELL_3D_MAP.vault;
        return `
          <div class="rc12-slot tier-${c.tier} ${game.locked ? "is-locked" : "is-active"}"
               style="--slot-x:${c.x}; --slot-y:${c.y}; --slot-w:${c.w}; --slot-z:${c.z}; --cart-glow:${esc(game.glow || "rgba(226,182,86,0.65)")}; --cart-glow-soft:${esc(shellObj.soft)};">
            <div class="rc12-cast-shadow"></div>
            <div class="rc12-contact-ao"></div>
            <div class="rc12-floor-reflection">
              <img src="${esc(assetPrefix + shellObj.lit)}" alt="" aria-hidden="true" />
            </div>
            <div class="rc12-slot-glow"></div>
            <button type="button"
                    class="rc12-cart-btn"
                    data-rc12-select="${esc(game.id)}"
                    aria-label="Inspect ${esc(game.title)} cartridge">
              ${renderCartridgeVisual3D(game, assetPrefix)}
            </button>
            ${createPlaqueHtml(game, openInSameTab)}
          </div>
        `;
      })
      .join("");

    // Mobile Concept 3: 3D Coverflow Cartridge Carousel + 12-Slot Numbered Rail
    const cfItemsHtml = games
      .map((game, idx) => {
        const shellObj = SHELL_3D_MAP[game.shell] || SHELL_3D_MAP.vault;
        return `
          <button type="button"
                  class="rc12-cf-item ${game.locked ? "is-locked" : "is-active"}"
                  data-cf-idx="${idx}"
                  style="--cart-glow:${esc(game.glow || "rgba(226,182,86,0.65)")}; --cart-glow-soft:${esc(shellObj.soft)};"
                  aria-label="Slot ${String(game.slot).padStart(2, "0")}: ${esc(game.title)}">
            ${renderCoverflowCartridge(game, assetPrefix)}
          </button>
        `;
      })
      .join("");

    const cfRailHtml = games
      .map((game, idx) => {
        const num = String(game.slot).padStart(2, "0");
        const dotColor = game.locked ? "rgba(226, 182, 86, 0.28)" : (game.dotColor || "#e6bd62");
        return `
          <button type="button"
                  class="rc12-cf-node ${game.locked ? "" : "is-active-game"}"
                  data-cf-jump="${idx}"
                  style="--node-color:${esc(dotColor)};"
                  aria-label="Jump to slot ${num} ${esc(game.title)}">
            <span class="rc12-cf-dot"></span>
            <span class="rc12-cf-num">${num}</span>
          </button>
        `;
      })
      .join("");

    stageWrap.innerHTML = `
      <div class="rc12-status-pill">
        <span class="rc12-status-dot"></span>
        <span>${liveCount} / 12 ACTIVE</span>
      </div>

      <button type="button" class="rc12-close-plaque" data-rc12-close aria-label="Close App Select">
        &times; CLOSE
      </button>

      <div class="rc12-deck-layer">
        ${deckSlotsHtml}
      </div>

      <div class="rc12-mobile-coverflow" data-rc12-coverflow>
        <div class="rc12-cf-stage" data-cf-swipe-zone>
          <button type="button" class="rc12-cf-arrow prev" data-cf-prev aria-label="Previous cartridge">&#9664;</button>
          <div class="rc12-cf-track">
            ${cfItemsHtml}
          </div>
          <button type="button" class="rc12-cf-arrow next" data-cf-next aria-label="Next cartridge">&#9654;</button>
        </div>

        <div class="rc12-cf-deck" data-cf-deck>
          <div class="rc12-cf-readout" data-cf-readout></div>
          <a class="rc12-cf-launch" data-cf-launch href="#" data-rc12-launch="1">&#9654; LAUNCH GAME</a>
          <button type="button" class="rc12-cf-install" data-cf-install>INSTALL APP</button>
          <div class="rc12-cf-rail">
            ${cfRailHtml}
          </div>
        </div>
      </div>

      <div class="rc12-dock-overlay" data-rc12-dock>
        <div class="rc12-dock-card" data-rc12-dock-card></div>
      </div>
    `;

    const dockOverlay = stageWrap.querySelector("[data-rc12-dock]");
    const dockCard = stageWrap.querySelector("[data-rc12-dock-card]");

    // Mobile Coverflow State (default to index 1 = NEON PALMS so Amber Left, Magenta Center, Cyan/Orange Right all shine immediately!)
    let activeCfIdx = games.length >= 3 ? 1 : 0;
    const cfItems = Array.from(stageWrap.querySelectorAll("[data-cf-idx]"));
    const cfNodes = Array.from(stageWrap.querySelectorAll("[data-cf-jump]"));
    const cfReadout = stageWrap.querySelector("[data-cf-readout]");
    const cfLaunch = stageWrap.querySelector("[data-cf-launch]");
    const cfInstall = stageWrap.querySelector("[data-cf-install]");
    const cfDeck = stageWrap.querySelector("[data-cf-deck]");
    const swipeZone = stageWrap.querySelector("[data-cf-swipe-zone]");

    function updateCoverflow(newIdx) {
      const n = games.length;
      if (!n) return;
      activeCfIdx = ((newIdx % n) + n) % n;

      cfItems.forEach((el, idx) => {
        let diff = idx - activeCfIdx;
        if (diff > n / 2) diff -= n;
        if (diff < -n / 2) diff += n;

        el.classList.toggle("is-center", diff === 0);
        el.classList.toggle("is-far", Math.abs(diff) >= 2);

        if (diff === 0) {
          el.style.setProperty("--cf-x", "0%");
          el.style.setProperty("--cf-y", "4%");
          el.style.setProperty("--cf-scale", "1.02");
          el.style.setProperty("--cf-ry", "0deg");
          el.style.setProperty("--cf-op", "1");
          el.style.setProperty("--cf-z", "30");
          el.style.setProperty("--cf-pe", "auto");
        } else if (diff === -1) {
          el.style.setProperty("--cf-x", "-68%");
          el.style.setProperty("--cf-y", "-4%");
          el.style.setProperty("--cf-scale", "0.78");
          el.style.setProperty("--cf-ry", "26deg");
          el.style.setProperty("--cf-op", "0.94");
          el.style.setProperty("--cf-z", "20");
          el.style.setProperty("--cf-pe", "auto");
        } else if (diff === 1) {
          el.style.setProperty("--cf-x", "68%");
          el.style.setProperty("--cf-y", "-4%");
          el.style.setProperty("--cf-scale", "0.78");
          el.style.setProperty("--cf-ry", "-26deg");
          el.style.setProperty("--cf-op", "0.94");
          el.style.setProperty("--cf-z", "20");
          el.style.setProperty("--cf-pe", "auto");
        } else if (diff === -2) {
          el.style.setProperty("--cf-x", "-112%");
          el.style.setProperty("--cf-y", "-11%");
          el.style.setProperty("--cf-scale", "0.60");
          el.style.setProperty("--cf-ry", "40deg");
          el.style.setProperty("--cf-op", "0.52");
          el.style.setProperty("--cf-z", "10");
          el.style.setProperty("--cf-pe", "auto");
        } else if (diff === 2) {
          el.style.setProperty("--cf-x", "112%");
          el.style.setProperty("--cf-y", "-11%");
          el.style.setProperty("--cf-scale", "0.60");
          el.style.setProperty("--cf-ry", "-40deg");
          el.style.setProperty("--cf-op", "0.52");
          el.style.setProperty("--cf-z", "10");
          el.style.setProperty("--cf-pe", "auto");
        } else {
          el.style.setProperty("--cf-x", diff < 0 ? "-140%" : "140%");
          el.style.setProperty("--cf-y", "-16%");
          el.style.setProperty("--cf-scale", "0.42");
          el.style.setProperty("--cf-ry", diff < 0 ? "50deg" : "-50deg");
          el.style.setProperty("--cf-op", "0");
          el.style.setProperty("--cf-z", "1");
          el.style.setProperty("--cf-pe", "none");
        }
      });

      cfNodes.forEach((node, idx) => {
        node.classList.toggle("is-current", idx === activeCfIdx);
      });

      const activeGame = games[activeCfIdx];
      if (!activeGame) return;

      if (cfDeck) {
        cfDeck.style.setProperty("--cf-active-glow", activeGame.glow || "rgba(230, 189, 98, 0.35)");
      }
      if (cfReadout) {
        const metaBit = activeGame.locked
          ? `SLOT ${String(activeGame.slot).padStart(2, "0")} · COMING SOON`
          : (activeGame.badgeLeft || activeGame.subtitle || "PLAYABLE");
        const titleFull = activeGame.locked
          ? "VAULT LOCKED"
          : (activeGame.subtitle ? `${activeGame.title}: ${activeGame.subtitle}` : activeGame.title);
        cfReadout.innerHTML = `${esc(titleFull)} <span>&middot; ${esc(metaBit)}</span>`;
      }
      if (cfLaunch) {
        if (!activeGame.locked && !activeGame.inDevelopment && activeGame.launchUrl) {
          cfLaunch.classList.remove("is-locked");
          cfLaunch.setAttribute("href", activeGame.launchUrl);
          if (!openInSameTab) {
            cfLaunch.setAttribute("target", "_blank");
            cfLaunch.setAttribute("rel", "noopener noreferrer");
          } else {
            cfLaunch.removeAttribute("target");
            cfLaunch.removeAttribute("rel");
          }
          cfLaunch.innerHTML = "&#9654; LAUNCH GAME";
        } else {
          cfLaunch.classList.add("is-locked");
          cfLaunch.setAttribute("href", "#");
          cfLaunch.innerHTML = activeGame.inDevelopment
            ? "IN DEVELOPMENT &middot; COMING SOON"
            : "VAULT LOCKED &middot; COMING SOON";
        }
      }
      if (cfInstall) {
        const hasInstaller = !activeGame.locked && !activeGame.inDevelopment && activeGame.installFn && typeof window[activeGame.installFn] === "function";
        cfInstall.classList.toggle("is-hidden", activeGame.locked);
        cfInstall.textContent = activeGame.locked
          ? "SLOT LOCKED"
          : activeGame.inDevelopment
            ? "VIEW GAME PREVIEW"
            : "INSTALL APP";
        cfInstall.dataset.installFn = hasInstaller ? activeGame.installFn : "";
        cfInstall.dataset.previewId = activeGame.inDevelopment ? activeGame.id : "";
      }
    }

    updateCoverflow(activeCfIdx);

    // Touch / Pointer Horizontal Swipe Gesture on Mobile Coverflow Stage
    if (swipeZone) {
      let startX = 0;
      let startY = 0;
      let dragging = false;
      swipeZone.addEventListener("touchstart", (e) => {
        if (!e.touches || !e.touches.length) return;
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        dragging = true;
      }, { passive: true });

      swipeZone.addEventListener("touchend", (e) => {
        if (!dragging || !e.changedTouches || !e.changedTouches.length) return;
        dragging = false;
        const dx = e.changedTouches[0].clientX - startX;
        const dy = e.changedTouches[0].clientY - startY;
        if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) {
          updateCoverflow(dx < 0 ? activeCfIdx + 1 : activeCfIdx - 1);
        }
      }, { passive: true });
    }

    // Subtle overhead studio light specular shift on desktop
    stageWrap.addEventListener("pointermove", (e) => {
      const rect = stageWrap.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = ((e.clientX - rect.left) / rect.width) * 100;
      const py = ((e.clientY - rect.top) / rect.height) * 100;
      stageWrap.style.setProperty("--mx", px.toFixed(1) + "%");
      stageWrap.style.setProperty("--my", py.toFixed(1) + "%");
    });

    function closeDock() {
      dockOverlay.classList.remove("is-open");
    }

    function openDock(gameId) {
      const game = games.find((g) => g.id === gameId);
      if (!game) return;

      if (
        !game.locked &&
        game.hubKey &&
        typeof opts.onSelectActiveGame === "function"
      ) {
        opts.onSelectActiveGame(game);
        return;
      }

      const shellObj = SHELL_3D_MAP[game.shell] || SHELL_3D_MAP.vault;
      dockCard.style.setProperty("--dock-glow", game.glow || "rgba(226, 182, 86, 0.5)");
      dockCard.style.setProperty("--cart-glow", game.glow || "rgba(226, 182, 86, 0.5)");
      dockCard.style.setProperty("--cart-glow-soft", shellObj.soft);

      const targetAttr = openInSameTab ? "" : ' target="_blank" rel="noopener noreferrer"';
      const primaryBtn =
        !game.locked && game.launchUrl && !game.inDevelopment
          ? `<a class="rc12-dock-launch" href="${esc(game.launchUrl)}"${targetAttr} data-rc12-launch="1">LAUNCH GAME &rarr;</a>`
          : `<span class="rc12-dock-launch is-disabled">${game.locked ? "VAULT LOCKED · COMING SOON" : "IN DEVELOPMENT · COMING SOON"}</span>`;

      dockCard.innerHTML = `
        <button type="button" class="rc12-dock-back" data-rc12-dock-back>&larr; BACK TO 12-SLOT STAND</button>
        <div class="rc12-dock-hero">
          <div class="rc12-cart-btn" style="cursor:default;">
            ${renderCartridgeVisual3D(game, assetPrefix)}
          </div>
        </div>
        <div class="rc12-dock-info">
          <span class="rc12-dock-status">${esc(game.statusLabel || (game.locked ? "VAULT LOCKED" : "RETROCANOPY STUDIO"))}</span>
          <h2 class="rc12-dock-title">${esc(game.title)}</h2>
          <p class="rc12-dock-subtitle">${esc(game.subtitle || "")}</p>
          <p class="rc12-dock-desc">${esc(game.description || "")}</p>
          <div class="rc12-dock-actions">
            ${primaryBtn}
          </div>
        </div>
      `;

      dockOverlay.classList.add("is-open");
      const backBtn = dockCard.querySelector("[data-rc12-dock-back]");
      if (backBtn) backBtn.addEventListener("click", closeDock);
    }

    stageWrap.addEventListener("click", (e) => {
      if (e.target.closest("[data-cf-prev]")) {
        updateCoverflow(activeCfIdx - 1);
        return;
      }
      if (e.target.closest("[data-cf-next]")) {
        updateCoverflow(activeCfIdx + 1);
        return;
      }
      const jumpBtn = e.target.closest("[data-cf-jump]");
      if (jumpBtn) {
        updateCoverflow(parseInt(jumpBtn.getAttribute("data-cf-jump"), 10) || 0);
        return;
      }
      const cfCard = e.target.closest("[data-cf-idx]");
      if (cfCard) {
        const idx = parseInt(cfCard.getAttribute("data-cf-idx"), 10);
        if (idx !== activeCfIdx) {
          updateCoverflow(idx);
        } else {
          const g = games[idx];
          if (g && !g.locked && g.launchUrl) {
            try { sessionStorage.setItem("rc_from_internal", "1"); } catch (_) {}
            window.location.href = g.launchUrl;
          }
        }
        return;
      }
      const installBtn = e.target.closest("[data-cf-install]");
      if (installBtn) {
        const activeGame = games[activeCfIdx];
        if (!activeGame || activeGame.locked) return;
        if (activeGame.inDevelopment) {
          openDock(activeGame.id);
        } else if (activeGame.installFn && typeof window[activeGame.installFn] === "function") {
          window[activeGame.installFn]();
        }
        return;
      }
      const launchEl = e.target.closest("[data-rc12-launch]");
      if (launchEl) {
        if (launchEl.classList.contains("is-locked")) {
          e.preventDefault();
          return;
        }
        try { sessionStorage.setItem("rc_from_internal", "1"); } catch (_) {}
        return;
      }
      if (e.target === dockOverlay) {
        closeDock();
        return;
      }
      const closeBtn = e.target.closest("[data-rc12-close]");
      if (closeBtn) {
        closeDock();
        if (typeof opts.onClose === "function") opts.onClose();
        return;
      }
      const selectBtn = e.target.closest("[data-rc12-select]");
      if (selectBtn) {
        openDock(selectBtn.getAttribute("data-rc12-select"));
      }
    });

    return { openDock, closeDock, setMobileSlot: updateCoverflow };
  }

  function mountInline(stageEl, options) {
    if (!stageEl) return null;
    stageEl.classList.add("rc12-stage-wrap", "rc12-inline-mode");
    return populateStage(stageEl, Object.assign({ inlineMode: true, openInSameTab: true }, options || {}));
  }

  function mount(targetEl, options) {
    const opts = Object.assign(
      {
        games: window.RETROCANOPY_GAMES_12 || [],
        assetPrefix: "",
        openOnMount: true,
        onClose: null,
      },
      options || {}
    );

    const backdrop = document.createElement("div");
    backdrop.className = "rc12-modal-backdrop" + (opts.openOnMount ? " is-open" : "");
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");
    backdrop.setAttribute("aria-label", "RetroCanopy 12-Game App Select");

    const stageWrap = document.createElement("div");
    stageWrap.className = "rc12-stage-wrap";
    stageWrap.id = "rcAppSelect12Stage";
    backdrop.appendChild(stageWrap);
    targetEl.appendChild(backdrop);

    let ctrl = null;
    function close() {
      if (ctrl) ctrl.closeDock();
      backdrop.classList.remove("is-open");
      if (typeof opts.onClose === "function") opts.onClose();
    }
    function open() {
      if (ctrl) ctrl.closeDock();
      backdrop.classList.add("is-open");
    }

    ctrl = populateStage(stageWrap, Object.assign({}, opts, { onClose: close }));

    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) close();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && backdrop.classList.contains("is-open")) {
        const dock = stageWrap.querySelector("[data-rc12-dock]");
        if (dock && dock.classList.contains("is-open")) {
          ctrl.closeDock();
        } else {
          close();
        }
      }
    });

    return { open, close, openDock: ctrl.openDock, closeDock: ctrl.closeDock, element: backdrop };
  }

  window.RetroCanopyAppSelect12 = { mount, mountInline };
})();
