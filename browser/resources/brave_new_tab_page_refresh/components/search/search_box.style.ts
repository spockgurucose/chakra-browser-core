/* Copyright (c) 2025 The Brave Authors. All rights reserved.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at https://mozilla.org/MPL/2.0/. */

/* Unused Leo imports removed - using Tadao Ando design tokens */
import { scoped } from '$web-common/scoped_css'

export const style = scoped.css`

  & {
    --self-transition-duration: var(--search-transition-duration, 120ms);

    /* Tadao Ando Design System */
    --color-concrete: #2d2d2d;
    --color-concrete-medium: #404040;
    --color-concrete-light: #525252;
    --color-warm-white: #f5f2ed;
    --color-amber: #d4a574;
    --color-amber-glow: #e8c49a;

    anchor-name: --search-box-anchor;
    color: var(--color-warm-white);
    min-height: 48px;
  }

  .search-container {
    position: absolute;
    position-anchor: --search-box-anchor;
    inset: anchor(start) 0 auto;

    display: block;
    margin: 0 auto;
    overflow: visible;
    width: calc(100vw - 32px);
    max-width: 416px;

    transition-property: overlay, max-width, inset-block-start;
    transition-duration: var(--self-transition-duration);
    transition-timing-function: ease-out;
    transition-behavior: allow-discrete;

    &::backdrop {
      background: rgba(0, 0, 0, 0);
      transition: all var(--self-transition-duration) allow-discrete;
    }

    &:popover-open::backdrop {
      background: rgba(0, 0, 0, 0.2);

      @starting-style {
        background: rgba(0, 0, 0, 0);
      }
    }
  }

  &.expanded .search-container {
    inset-block-start: 27vh;
    max-width: 540px;
  }

  .input-container {
    anchor-name: --search-input-container;

    display: flex;
    align-items: center;
    gap: 8px;
    padding: 12px 16px;
    border-radius: 12px;
    background: var(--color-concrete);
    border: 1px solid var(--color-concrete-medium);
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.2);
    color: var(--color-warm-white);
    transition: border-color var(--self-transition-duration),
                box-shadow var(--self-transition-duration);

    &:hover {
      border-color: var(--color-concrete-light);
    }

    &:focus-within {
      border-color: var(--color-amber);
      box-shadow: 0 0 0 2px rgba(212, 165, 116, 0.2),
                  0 4px 16px rgba(0, 0, 0, 0.2);
    }
  }

  input {
    flex-grow: 1;
    order: 2;
    border: none;
    padding: 0;
    font: inherit;
    outline: none;
    background: inherit;
    color: var(--color-warm-white);

    &::placeholder {
      color: var(--color-concrete-light);
    }
  }

  .search-button {
    --leo-icon-size: 24px;

    order: 3;
    padding: 4px;
    border-radius: 4px;
    visibility: hidden;
    opacity: 0;
    color: var(--color-concrete-light);
    transition: opacity var(--self-transition-duration),
                color var(--self-transition-duration);

    &:hover {
      background-color: var(--color-concrete-medium);
      color: var(--color-amber);
    }
  }

  &.expanded .search-button {
    visibility: visible;
    opacity: 1;
  }

  .results-container {
    position: fixed;
    position-anchor: --search-input-container;
    position-area: bottom center;

    width: anchor-size(width);
    margin: 12px 0;
    display: flex;
    flex-direction: column;
    visibility: hidden;
    opacity: 0;

    border-radius: 12px;
    background: var(--color-concrete);
    border: 1px solid var(--color-concrete-medium);
    overflow: clip;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);

    transition: opacity var(--self-transition-duration);
  }

  &.expanded .results-container {
    visibility: visible;
    opacity: 1;
  }

`
