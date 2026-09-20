/* Copyright (c) 2025 The Brave Authors. All rights reserved.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at https://mozilla.org/MPL/2.0/. */

import { font } from '@brave/leo/tokens/css/variables'
import { scoped } from '$web-common/scoped_css'

export const collapsedTileColumnCount = 6
export const collapsedTileRowCount = 1
export const minTileColumnCount = 4
export const maxTileColumnCount = 12
export const maxTileRowCount = 2
export const tileWidth = 72
export const tileHeight = 82
export const nonGridWidth = 64

export const style = scoped.css`
  & {
    --self-tile-width: ${tileWidth}px;
    --self-tile-height: ${tileHeight}px;
    --self-tile-icon-size: 56px;
    --self-transition-duration: 180ms;

    /* Tadao Ando Design System */
    --color-concrete: #2d2d2d;
    --color-concrete-medium: #404040;
    --color-concrete-light: #525252;
    --color-warm-white: #f5f2ed;
    --color-cream: #e8e4dc;
    --color-amber: #d4a574;

    width: 100%;
    container-type: inline-size;
  }

  .top-sites {
    display: flex;
    align-items: flex-start;
    justify-content: center;
    gap: 8px;
  }

  .top-site-tiles-mask {
    --self-page-width:
      calc(var(--self-columns-per-page) * var(--self-tile-width));

    position: relative;
    overflow-x: scroll;
    overflow-y: hidden;
    scrollbar-width: none;
    scroll-snap-type: x mandatory;
    scroll-snap-stop: always;
    overscroll-behavior: none;
    max-width: var(--self-page-width);
    max-height: fit-content;
    display: flex;
    gap: 16px;

    transition: max-width var(--self-transition-duration);
  }

  .top-site-tiles {
    display: flex;
    flex-direction: column;
    gap: 16px;
    align-items: center;
    scroll-snap-align: start;
    min-width: var(--self-page-width);
  }

  .top-site-row {
    display: flex;
  }

  .top-site-tile {
    width: var(--self-tile-width);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    text-decoration: none;

    .sorting & {
      transition: translate var(--self-transition-duration);
    }

    &.dragging {
      opacity: 0;
      transition: opacity var(--self-transition-duration);
    }
  }

  .top-site-icon {
    --leo-icon-size: 32px;
    --leo-icon-color: var(--color-warm-white);

    position: relative;
    margin: 0 calc((var(--self-tile-width) - var(--self-tile-icon-size)) / 2);
    width: var(--self-tile-icon-size);
    height: var(--self-tile-icon-size);
    padding: 12px;
    border-radius: 16px;
    background: var(--color-concrete);
    border: 1px solid var(--color-concrete-medium);
    backdrop-filter: blur(50px);
    display: flex;
    align-items: center;
    justify-content: center;
    transition: background var(--self-transition-duration),
                border-color var(--self-transition-duration);

    img {
      width: 100%;
      height: auto;
      pointer-events: none;
    }
  }

  .top-site-tile:hover .top-site-icon {
    background: var(--color-concrete-medium);
    border-color: var(--color-amber);
  }

  .top-site-tile:focus-visible {
    outline: none;

    .top-site-icon {
      background: var(--color-concrete-medium);
      border-color: var(--color-amber);
    }
  }

  .top-site-title {
    color: var(--color-cream);
    width: 100%;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    font: ${font.small.semibold};
    text-shadow: 0px 1px 4px rgba(0, 0, 0, 0.40);
    text-align: center;
  }

  .left-spacer {
    flex: 0 0 24px;
  }

  .menu-button {
    --leo-icon-color: var(--color-cream);
    --leo-icon-size: 24px;

    anchor-name: --top-sites-menu-button;

    height: var(--self-tile-icon-size);
    display: flex;
    align-items: center;
    opacity: 0;
    border-radius: 12px;
    visibility: hidden;

    transition: opacity var(--self-transition-duration);

    &:focus-visible {
      opacity: 1;
      background: var(--color-concrete-medium);
      outline: none;
    }

    &:hover {
      --leo-icon-color: var(--color-amber);
    }
  }

  .menu-divider {
    border-top: solid 1px var(--color-concrete-medium);

    &:first-child, &:last-child {
      display: none;
    }
  }

  .top-sites-menu {
    position-anchor: --top-sites-menu-button;
    position-area: block-end span-inline-start;
    position-try-fallbacks: flip-inline, flip-block;
  }

  .top-site-context-menu-anchor {
    position: absolute;
    top: var(--self-context-menu-y, 0);
    left: var(--self-context-menu-x, 0);
    anchor-name: --top-site-context-menu-anchor;
  }

  .top-site-context-menu {
    position: absolute;
    position-anchor: --top-site-context-menu-anchor;
    position-area: block-end span-inline-end;
    position-try-fallbacks: flip-inline, flip-block;
    margin: -8px;
  }

  .page-nav {
    --leo-navdots-active-color: var(--color-amber);
    --leo-navdots-active-color-hover: var(--color-amber);
    --leo-navdots-color: var(--color-concrete-light);
    --leo-navdots-color-hover: var(--color-cream);

    margin-top: 16px;
    opacity: 1;
    transition: opacity 500ms;

    @starting-style {
      opacity: 0;
    }
  }

  &:hover, :has(:popover-open) {
    .menu-button {
      opacity: 1;
      visibility: visible;
    }
  }
`
