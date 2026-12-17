/**
 * RetroCanopy 12-Game App Select Roster (Concept 1: 3-Tier Museum Stadium Stand)
 * ------------------------------------------------------------------------------
 * - Slots 1..4  => Front Tier  (left to right — Spotlight Row)
 * - Slots 5..8  => Middle Tier (left to right — Expansion Tier 2)
 * - Slots 9..12 => Top Tier    (left to right — Expansion Tier 3)
 *
 * Available 3D shell presets (assets/shells_3d/):
 *   'amber' | 'magenta' | 'cyan_orange' | 'violet' | 'emerald' | 'sapphire' | 'crimson' | 'vault'
 *
 * To unlock any Vault slot (4..12) when a new game launches, set `locked: false`,
 * pick a `shell`, drop a cover JPG in `app_select_12/assets/covers/`, and set `launchUrl`.
 */
window.RETROCANOPY_GAMES_12 = [
  // =========================================================================
  // FRONT TIER (Slots 1 - 4, Left to Right)
  // =========================================================================
  {
    slot: 1,
    tier: "front",
    id: "apex-wreckers",
    hubKey: "apex_wreckers",
    title: "APEX WRECKERS",
    subtitle: "3D BATTLE CARS",
    shell: "amber",
    glow: "rgba(255, 190, 42, 0.82)",
    badgeLeft: "LIVE",
    badgeRight: "S1",
    statusLabel: "LIVE · SEASON 1 · v1.1.9",
    description:
      "High-octane 3D vehicular combat arena. Build armored wreckers, dominate tournament brackets, and claim founder rewards.",
    cover: "assets/covers/apex_wreckers.jpg",
    launchUrl: "shibuya_bot_pit.html?v=118",
    locked: false,
    ctaText: "LAUNCH",
  },
  {
    slot: 2,
    tier: "front",
    id: "neon-palms",
    hubKey: "neon_palms",
    title: "NEON PALMS",
    subtitle: "CASINO TYCOON",
    shell: "magenta",
    glow: "rgba(255, 79, 216, 0.82)",
    badgeLeft: "BETA · v2.0",
    badgeRight: "TEST",
    statusLabel: "BETA v2.0 · TEST BUILD",
    description:
      "Build a beachfront neon casino empire along the twilight strip. Unlock high-roller towers, luxury floors, and prestige multipliers.",
    cover: "assets/covers/neon_palms.jpg",
    launchUrl: "apps/neon-palms/",
    locked: false,
    ctaText: "LAUNCH",
  },
  {
    slot: 3,
    tier: "front",
    id: "outrun-mogul-84",
    hubKey: "outrun_mogul",
    title: "OUTRUN MOGUL '84",
    subtitle: "IDLE EMPIRE",
    shell: "cyan_orange",
    glow: "rgba(0, 240, 255, 0.82)",
    badgeLeft: "NEW · v1.0",
    badgeRight: "5 WORLDS",
    statusLabel: "NEW · v1.0 · 5 WORLDS",
    description:
      "5-world synthwave idle empire spanning Neon Coast, Neo Tokyo, Paradise Strip, Moon Base, and Mars Colony.",
    cover: "assets/covers/outrun_mogul.jpg",
    launchUrl: "apps/outrun-mogul-84/",
    locked: false,
    ctaText: "LAUNCH",
  },
  {
    slot: 4,
    tier: "front",
    id: "shibuya-ramen-rush",
    title: "RAMEN RUSH",
    subtitle: "SHIBUYA IDLE",
    shell: "crimson",
    glow: "rgba(255, 68, 88, 0.82)",
    badgeLeft: "COMING SOON",
    badgeRight: "GAME 04",
    statusLabel: "IN DEVELOPMENT · COMING SOON",
    description:
      "Run a 20-level cyber-Tokyo ramen empire across full neon landscapes—from rainy Shibuya alleys to an underwater reef dome and lunar sanctuary—with robot chefs, seated patrons & VIP deals.",
    cover: "assets/covers/shibuya_ramen_rush.jpg",
    launchUrl: "",
    locked: false,
    inDevelopment: true,
    ctaText: "COMING SOON",
  },

  // =========================================================================
  // MIDDLE TIER (Slots 5 - 8, Left to Right)
  // =========================================================================
  {
    slot: 5,
    tier: "middle",
    id: "arcade-king-88",
    title: "ARCADE KING '88",
    subtitle: "RETRO MALL TYCOON",
    shell: "violet",
    glow: "rgba(244, 114, 182, 0.82)",
    badgeLeft: "COMING SOON",
    badgeRight: "GAME 05",
    statusLabel: "IN DEVELOPMENT · COMING SOON",
    description:
      "Spatial 1988 retro arcade tycoon spanning 16 pre-furnished 3D full-landscape worlds with pathway crowd AI, seated slushie barstools & VR pods, map-matched delivery vessels, Disco Fever 3x bursts, and a Daily Prize Wheel.",
    cover: "assets/covers/arcade_king_88.jpg",
    launchUrl: "",
    locked: false,
    inDevelopment: true,
    ctaText: "COMING SOON",
  },
  {
    slot: 6,
    tier: "middle",
    id: "vault-slot-06",
    title: "VAULT LOCKED",
    subtitle: "SLOT 06 · COMING SOON",
    shell: "vault",
    glow: "rgba(226, 182, 86, 0.58)",
    badgeLeft: "SLOT 06",
    badgeRight: "LOCKED",
    statusLabel: "ENCRYPTED STUDIO VAULT · SLOT 06",
    description:
      "Reserved RetroCanopy cartridge bay for an upcoming studio release. Stay tuned for the next drop.",
    cover: "",
    launchUrl: "",
    locked: true,
    ctaText: "LOCKED",
  },
  {
    slot: 7,
    tier: "middle",
    id: "vault-slot-07",
    title: "VAULT LOCKED",
    subtitle: "SLOT 07 · COMING SOON",
    shell: "vault",
    glow: "rgba(226, 182, 86, 0.58)",
    badgeLeft: "SLOT 07",
    badgeRight: "LOCKED",
    statusLabel: "ENCRYPTED STUDIO VAULT · SLOT 07",
    description:
      "Reserved RetroCanopy cartridge bay for an upcoming studio release. Stay tuned for the next drop.",
    cover: "",
    launchUrl: "",
    locked: true,
    ctaText: "LOCKED",
  },
  {
    slot: 8,
    tier: "middle",
    id: "vault-slot-08",
    title: "VAULT LOCKED",
    subtitle: "SLOT 08 · COMING SOON",
    shell: "vault",
    glow: "rgba(226, 182, 86, 0.58)",
    badgeLeft: "SLOT 08",
    badgeRight: "LOCKED",
    statusLabel: "ENCRYPTED STUDIO VAULT · SLOT 08",
    description:
      "Reserved RetroCanopy cartridge bay for an upcoming studio release. Stay tuned for the next drop.",
    cover: "",
    launchUrl: "",
    locked: true,
    ctaText: "LOCKED",
  },

  // =========================================================================
  // TOP TIER (Slots 9 - 12, Left to Right)
  // =========================================================================
  {
    slot: 9,
    tier: "top",
    id: "vault-slot-09",
    title: "VAULT LOCKED",
    subtitle: "SLOT 09 · COMING SOON",
    shell: "vault",
    glow: "rgba(226, 182, 86, 0.58)",
    badgeLeft: "SLOT 09",
    badgeRight: "LOCKED",
    statusLabel: "ENCRYPTED STUDIO VAULT · SLOT 09",
    description:
      "Reserved RetroCanopy cartridge bay for an upcoming studio release. Stay tuned for the next drop.",
    cover: "",
    launchUrl: "",
    locked: true,
    ctaText: "LOCKED",
  },
  {
    slot: 10,
    tier: "top",
    id: "vault-slot-10",
    title: "VAULT LOCKED",
    subtitle: "SLOT 10 · COMING SOON",
    shell: "vault",
    glow: "rgba(226, 182, 86, 0.58)",
    badgeLeft: "SLOT 10",
    badgeRight: "LOCKED",
    statusLabel: "ENCRYPTED STUDIO VAULT · SLOT 10",
    description:
      "Reserved RetroCanopy cartridge bay for an upcoming studio release. Stay tuned for the next drop.",
    cover: "",
    launchUrl: "",
    locked: true,
    ctaText: "LOCKED",
  },
  {
    slot: 11,
    tier: "top",
    id: "vault-slot-11",
    title: "VAULT LOCKED",
    subtitle: "SLOT 11 · COMING SOON",
    shell: "vault",
    glow: "rgba(226, 182, 86, 0.58)",
    badgeLeft: "SLOT 11",
    badgeRight: "LOCKED",
    statusLabel: "ENCRYPTED STUDIO VAULT · SLOT 11",
    description:
      "Reserved RetroCanopy cartridge bay for an upcoming studio release. Stay tuned for the next drop.",
    cover: "",
    launchUrl: "",
    locked: true,
    ctaText: "LOCKED",
  },
  {
    slot: 12,
    tier: "top",
    id: "vault-slot-12",
    title: "VAULT LOCKED",
    subtitle: "SLOT 12 · COMING SOON",
    shell: "vault",
    glow: "rgba(226, 182, 86, 0.58)",
    badgeLeft: "SLOT 12",
    badgeRight: "LOCKED",
    statusLabel: "ENCRYPTED STUDIO VAULT · SLOT 12",
    description:
      "Reserved RetroCanopy cartridge bay for an upcoming studio release. Stay tuned for the next drop.",
    cover: "",
    launchUrl: "",
    locked: true,
    ctaText: "LOCKED",
  },
];
