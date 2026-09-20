/* Copyright (c) 2025 The Brave Authors. All rights reserved.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at https://mozilla.org/MPL/2.0/. */

/* color import removed - using Tadao Ando design tokens */
import { scoped } from '$web-common/scoped_css'

export const style = scoped.css`
  & {
    --leo-menu-max-height: max-content;
    --color-warm-white: #f5f2ed;
    --color-amber: #d4a574;

    position: absolute;
    inset-block-start: 12px;
    inset-inline-end: 12px;
  }

  leo-button {
    --leo-icon-size: 16px;
    --leo-icon-color: var(--color-warm-white);

    padding: 4px;
    opacity: 0;
    transition: opacity 120ms, color 120ms;

    .ntp-widget:hover & {
      opacity: 1;
    }

    &:hover {
      --leo-icon-color: var(--color-amber);
    }
  }

  leo-menu-item {
    --leo-icon-size: 24px;

    display: flex;
    align-items: center;
    gap: 12px;
  }
`
