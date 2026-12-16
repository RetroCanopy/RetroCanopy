/**
 * RetroCanopy — Hyper-Realistic 3D 12-Game App Select Engine (Concept 1 Stadium Stand)
 * Supports both standalone modal mounting (.mount) and inline embedding inside
 * retrocanopy.com's #appsSelectView (.mountInline).
 */
(function () {
  "use strict";

  const SLOT_COORDS = {
    // Front Tier (4 cartridges — left to right, true 3D depth foreshortening)
    1: { x: "37.0%", y: "83.4%", w: "12.2%", z: 34, tier: "front" },
    2: { x: "50.5%", y: "79.5%", w: "11.5%", z: 33, tier: "front" },
    3: { x: "62.9%", y: "76.0%", w: "10.9%", z: 32, tier: "front" },
    4: { x: "74.4%", y: "72.7%", w: "10.3%", z: 31, tier: "front" },

    // Middle Tier (4 cartridges — left to right)
    5: { x: "33.3%", y: "67.8%", w: "10.8%", z: 24, tier: "middle" },
    6: { x: "46.5%", y: "64.6%", w: "10.3%", z: 23, tier: "middle" },
    7: { x: "58.7%", y: "61.6%", w: "9.8%",  z: 22, tier: "middle" },
    8: { x: "69.8%", y: "58.9%", w: "9.3%",  z: 21, tier: "middle" },

    // Top Tier (4 cartridges — left to right)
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

  function renderCartridgeVisual(game, assetPrefix) {
    const shellObj = SHELL_3D_MAP[game.shell] || SHELL_3D_MAP.vault;
    const baseSrc = assetPrefix + shellObj.base;
    const litSrc = assetPrefix + shellObj.lit;

    if (game.locked) {
      return `
        <div class="rc12-cart-visual">
          <img class="rc12-shell-img" src="${esc(baseSrc)}" alt="${esc(game.title)} 3D cartridge" loading="eager" />
          <img class="rc12-shell-lit" src="${esc(litSrc)}" alt="" aria-hidden="true" loading="eager" />
          <div class="rc12-label-bay">
            <div class="rc12-vault-interior">
              ${LOCK_SVG}
              <div class="rc12-vault-title">VAULT LOCKED</div>
              <div class="rc12-vault-slot-code">${esc(game.badgeLeft || "COMING SOON")}</div>
            </div>
          </div>
        </div>
      `;
    }

    const coverSrc = game.cover ? assetPrefix + game.cover : "";
    const leftBadgeClass =
      game.badgeLeft && game.badgeLeft.toUpperCase().startsWith("LIVE")
        ? "is-live"
        : "";

    return `
      <div class="rc12-cart-visual">
        <img class="rc12-shell-img" src="${esc(baseSrc)}" alt="${esc(game.title)} 3D cartridge" loading="eager" />
        <img class="rc12-shell-lit" src="${esc(litSrc)}" alt="" aria-hidden="true" loading="eager" />
        <div class="rc12-label-bay">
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
    const games = (opts.games || window.RETROCANOPY_GAMES_12 || []).slice(0, 12);
    const liveCount = games.filter((g) => !g.locked).length;
    const assetPrefix = opts.assetPrefix || "";
    const openInSameTab = Boolean(opts.openInSameTab);

    const orderedGames = [
      ...games.filter((g) => g.slot >= 9).sort((a, b) => b.slot - a.slot),
      ...games.filter((g) => g.slot >= 5 && g.slot <= 8).sort((a, b) => b.slot - a.slot),
      ...games.filter((g) => g.slot <= 4).sort((a, b) => b.slot - a.slot),
    ];

    const deckSlotsHtml = orderedGames
      .map((game) => {
        const c = SLOT_COORDS[game.slot] || SLOT_COORDS[1];
        const shellObj = SHELL_3D_MAP[game.shell] || SHELL_3D_MAP.vault;
        const reflSrc = assetPrefix + shellObj.lit;
        return `
          <div class="rc12-slot tier-${c.tier} ${game.locked ? "is-locked" : "is-active"}"
               style="--slot-x:${c.x}; --slot-y:${c.y}; --slot-w:${c.w}; --slot-z:${c.z}; --cart-glow:${esc(game.glow || "rgba(226,182,86,0.65)")}; --cart-glow-soft:${esc(shellObj.soft)};">
            <div class="rc12-cast-shadow"></div>
            <div class="rc12-contact-ao"></div>
            <div class="rc12-floor-reflection">
              <img src="${esc(reflSrc)}" alt="" aria-hidden="true" />
            </div>
            <div class="rc12-slot-glow"></div>
            <button type="button"
                    class="rc12-cart-btn"
                    data-rc12-select="${esc(game.id)}"
                    aria-label="Inspect ${esc(game.title)} cartridge">
              ${renderCartridgeVisual(game, assetPrefix)}
            </button>
            ${createPlaqueHtml(game, openInSameTab)}
          </div>
        `;
      })
      .join("");

    const mobileCardsHtml = opts.inlineMode
      ? ""
      : `
        <div class="rc12-mobile-grid">
          ${[...games]
            .sort((a, b) => a.slot - b.slot)
            .map((game) => {
              const shellObj = SHELL_3D_MAP[game.shell] || SHELL_3D_MAP.vault;
              return `
                <div class="rc12-mobile-card ${game.locked ? "is-locked" : "is-active"}"
                     style="--cart-glow:${esc(game.glow || "rgba(226,182,86,0.65)")}; --cart-glow-soft:${esc(shellObj.soft)};">
                  <button type="button" class="rc12-cart-btn" data-rc12-select="${esc(game.id)}" aria-label="Inspect ${esc(game.title)}">
                    ${renderCartridgeVisual(game, assetPrefix)}
                  </button>
                  ${createPlaqueHtml(game, openInSameTab)}
                </div>
              `;
            })
            .join("")}
        </div>
      `;

    stageWrap.innerHTML = `
      <div class="rc12-status-pill">
        <span class="rc12-status-dot"></span>
        <span>${liveCount} / 12 SLOTS ACTIVE</span>
      </div>

      <button type="button" class="rc12-close-plaque" data-rc12-close aria-label="Close App Select">
        &times; CLOSE
      </button>

      <div class="rc12-deck-layer">
        ${deckSlotsHtml}
      </div>

      ${mobileCardsHtml}

      <div class="rc12-dock-overlay" data-rc12-dock>
        <div class="rc12-dock-card" data-rc12-dock-card></div>
      </div>
    `;

    const dockOverlay = stageWrap.querySelector("[data-rc12-dock]");
    const dockCard = stageWrap.querySelector("[data-rc12-dock-card]");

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

      // If embedded in retrocanopy.com and this game has a custom bespoke Console Dock view, use it!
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
            ${renderCartridgeVisual(game, assetPrefix)}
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
      const launchEl = e.target.closest("[data-rc12-launch]");
      if (launchEl) {
        try {
          sessionStorage.setItem("rc_from_internal", "1");
        } catch (_) {}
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

    return { openDock, closeDock };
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
