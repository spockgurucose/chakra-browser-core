/* Copyright (c) 2025 The Brave Authors. All rights reserved.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at https://mozilla.org/MPL/2.0/. */

import { scoped } from '$web-common/scoped_css'

export const style = scoped.css`
  & {
    /* Chakra Design System */
    --color-concrete-deep: #1a1a1a;
    --color-amber-glow: rgba(212, 165, 116, 0.15);

    position: fixed;
    inset: 0;
    z-index: 0;
    display: flex;
    animation-name: background-fade-in;
    animation-timing-function: ease-in-out;
    animation-duration: 60ms;
    animation-delay: 0s;
    animation-fill-mode: both;

    > * {
      flex: 1 1 auto;
    }
  }

  .image-background {
    background-size: cover;
    background-repeat: no-repeat;
    background-position: center center;
    background-image: var(--ntp-background);

    &.sponsored {
      background-image:
        linear-gradient(
          rgba(0, 0, 0, 0.8), rgba(0, 0, 0, 0) 35%, rgba(0, 0, 0, 0) 80%,
          rgba(0, 0, 0, 0.6) 100%),
        var(--ntp-background);
    }
  }

  .color-background {
    background: var(--ntp-background, var(--color-concrete-deep));

    /* Chakra subtle ambient glow */
    &::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: radial-gradient(
        ellipse at 70% 20%,
        var(--color-amber-glow) 0%,
        transparent 50%
      );
      pointer-events: none;
    }

    /* Subtle grid pattern */
    &::after {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background-image:
        linear-gradient(rgba(255, 255, 255, 0.02) 1px, transparent 1px),
        linear-gradient(90deg, rgba(255, 255, 255, 0.02) 1px, transparent 1px);
      background-size: 60px 60px;
      opacity: 0.4;
      pointer-events: none;
    }
  }

  iframe {
    border: none;
  }

  @keyframes background-fade-in {
    from { opacity: 0; }
    to { opacity: 1; }
  }
`
