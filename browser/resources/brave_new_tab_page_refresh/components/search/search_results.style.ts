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
    --color-concrete-light: #525252;
    --color-warm-white: #f5f2ed;
    --color-amber: #d4a574;

    display: flex;
    flex-direction: column;
  }

  .result-options {
    padding: 8px;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  button {
    --leo-icon-size: 32px;

    border-radius: 8px;
    padding: 4px 8px;
    display: flex;
    align-items: center;
    gap: 12px;
    color: var(--color-warm-white);
    text-decoration: none;
    transition: background 120ms;

    &:hover, &.selected {
      background: var(--color-concrete-medium);
    }
  }

  .result-image {
    flex: 0 0 32px;
    min-height: 32px;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  img {
    width: 32px;
    height: 32px;
    border-radius: 8px;

    &.icon {
      width: 24px;
      height: 24px;
      opacity: .7;
    }

    &.favicon {
      width: 20px;
      height: 20px;
    }
  }

  leo-icon {
    --leo-icon-size: 24px;

    width: 32px;
    height: 32px;
    border-radius: 8px;
    padding: 4px;
    display: flex;
    align-items: center;
    justify-content: center;

    &.brave-leo-icon {
      --leo-icon-color: var(--color-warm-white);
      background: linear-gradient(135deg, var(--color-amber) 0%, #b8956a 100%);
    }

    &.search-icon {
      --leo-icon-size: 16px;
      --leo-icon-color: var(--color-concrete-light);
    }
  }

  .content {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    font: ${font.large.regular};
  }

  .description {
    font: ${font.small.regular};
    color: var(--color-concrete-light);
  }

  .suggestions-prompt {
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    background: var(--color-concrete-medium);

    h4 {
      font: ${font.default.semibold};
    }

    p {
      font: ${font.small.regular};
    }

    .actions {
      display: flex;
      align-items: center;
      gap: 8px;

      > * {
        flex: 0 1 auto;
      }
    }
  }

`
