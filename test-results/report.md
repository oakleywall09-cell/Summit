# SUMMIT automated browser test

PASS — 210 procedural detail variants (Variants: 210)
PASS — Primary local scenery models load (Loaded 252 pine and boulder instances)
PASS — Broken bulk asset library disabled
PASS — SUMMIT page title (SUMMIT — Mountain Freeride)
PASS — Main menu visible
PASS — Canvas exists

## Browser errors
- TEST: locator.click: Timeout 30000ms exceeded.
Call log:
  - waiting for locator('#play-button')
    - locator resolved to <button id="play-button" class="menu-play">…</button>
  - attempting click action
    - waiting for element to be visible, enabled and stable

    at /home/runner/work/Summit/Summit/tests/visual-test.cjs:27:40
