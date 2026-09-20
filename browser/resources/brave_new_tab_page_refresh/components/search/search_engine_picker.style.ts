/* Copyright (c) 2025 The Brave Authors. All rights reserved.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at https://mozilla.org/MPL/2.0/. */

import { font } from '@brave/leo/tokens/css/variables'
import { scoped } from '$web-common/scoped_css'

export const style = scoped.css`
  & {
    /* Tadao Ando Design System */
    --color-concrete-medium: #404040;
    --color-cream: #e8e4dc;
    --color-amber: #d4a574;
  }

  .engine-icon {
    --leo-icon-size: var(--search-engine-icon-size, 16px);
    height: var(--leo-icon-size);
    width: var(--leo-icon-size);
    display: block;
  }

  .engine-picker-button {
    padding: 7px;
    border-radius: 4px;
    transition: background-color 120ms;

    &:hover {
      background-color: var(--color-concrete-medium);
    }

    &.open {
      background-color: var(--color-concrete-medium);
      border-color: var(--color-amber);
    }
  }

  leo-menu-item {
    --leo-icon-size: 20px;

    display: flex;
    align-items: center;
    gap: 16px;
    min-width: 180px;

    &[data-customize] {
      font: ${font.components.buttonSmall};
      color: var(--color-cream);
      justify-content: center;
    }
  }

  .divider {
    border-top: solid 1px var(--color-concrete-medium);
  }
`
