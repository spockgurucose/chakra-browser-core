/* Copyright (c) 2025 The Brave Authors. All rights reserved.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at https://mozilla.org/MPL/2.0/. */

/* color import removed - using Tadao Ando design tokens */
import { scoped } from '$web-common/scoped_css'

export const style = scoped.css`
  & {
    /* Tadao Ando Design System */
    --color-concrete: #2d2d2d;
    --color-concrete-medium: #404040;
    --color-warm-white: #f5f2ed;
    --color-amber: #d4a574;

    position: relative;
    color: var(--color-warm-white);
    border-radius: 16px;
    background: var(--color-concrete);
    border: 1px solid var(--color-concrete-medium);
    backdrop-filter: blur(50px);
    display: flex;
    align-items: stretch;
    transition: border-color 180ms, box-shadow 180ms;

    animation: linear widget-scroll-fade both;
    animation-timeline: --ntp-main-view-timeline;
    animation-range: exit-crossing 10% exit-crossing 100%;

    &:hover {
      border-color: var(--color-amber);
      box-shadow: 0 4px 24px rgba(0, 0, 0, 0.2);
    }
  }

  @keyframes widget-scroll-fade {
    from { opacity: 1; }
    to { opacity: 0; }
  }
`
