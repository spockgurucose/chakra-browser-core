/* Copyright (c) 2025 The Brave Authors. All rights reserved.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at https://mozilla.org/MPL/2.0/. */

/* Unused Leo imports removed - using Tadao Ando design tokens */
import { scoped } from '$web-common/scoped_css'

export const style = scoped.css`
  & {
    /* Tadao Ando Design System */
    --color-concrete-deep: #1a1a1a;
    --color-concrete: #2d2d2d;
    --color-concrete-medium: #404040;
    --color-warm-white: #f5f2ed;
    --color-amber: #d4a574;

    --leo-dialog-width: 720px;
    --leo-dialog-padding: 0;
    --leo-dialog-background: var(--color-concrete);

    height: 0;
  }

  h3 {
    padding: 24px;
    border-bottom: solid 1px var(--color-concrete-medium);
    color: var(--color-warm-white);
  }

  .panel-body {
    display: flex;
  }

  nav {
    flex: 0 0 220px;
    white-space: nowrap;
    margin-top: 24px;
  }

  section {
    flex: 1 1 auto;
    padding: 16px;
    height: 380px;
    overflow: auto;
    overscroll-behavior: contain;
    scrollbar-width: thin;
    background: var(--color-concrete-deep);

    > * {
      background: var(--color-concrete);
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.2);
      border-radius: 8px;
    }
  }
`

style.passthrough.css`
  .selected-marker {
    --leo-icon-color: #fff;
    --leo-icon-size: 24px;

    position: absolute;
    inset-block-start: 10px;
    inset-inline-end: 10px;
    background: var(--color-amber, #d4a574);
    border-radius: 50%;
    padding: 6px;
  }

  .control-row {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 24px;
    border-bottom: solid 1px var(--color-concrete-medium, #404040);
    color: var(--color-warm-white, #f5f2ed);

    label {
      flex: 1 1 auto;
    }

    &:last-child {
      border-bottom: none;
    }
  }
`
