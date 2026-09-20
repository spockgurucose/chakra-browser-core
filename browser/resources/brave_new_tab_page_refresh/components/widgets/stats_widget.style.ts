/* Copyright (c) 2025 The Brave Authors. All rights reserved.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at https://mozilla.org/MPL/2.0/. */

import { font } from '@brave/leo/tokens/css/variables'
import { scoped } from '$web-common/scoped_css'

export const style = scoped.css`
  & {
    /* Tadao Ando Design System */
    --color-warm-white: #f5f2ed;
    --color-cream: #e8e4dc;
    --color-amber: #d4a574;
    --color-amber-glow: #e8c49a;

    min-height: 100%;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .title {
    font: ${font.components.buttonSmall};
    color: var(--color-cream);
  }

  .data {
    flex: 1 1 auto;
    display: flex;
    align-items: center;
    color: var(--color-cream);
    font: ${font.xSmall.regular};

    > div {
      flex-grow: 1;
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 24px;
    }
  }

  .ads-blocked {
    --self-value-color: var(--color-amber);
  }

  .bandwidth-saved {
    --self-value-color: var(--color-amber-glow);
  }

  .value {
    color: var(--self-value-color, var(--color-warm-white));
    font: ${font.heading.h3};
  }

  .units {
    font: ${font.default.semibold};
    text-transform: capitalize;
  }
`
