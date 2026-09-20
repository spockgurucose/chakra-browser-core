/* Copyright (c) 2025 The Brave Authors. All rights reserved.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at https://mozilla.org/MPL/2.0/. */

/* Unused Leo imports removed - using Tadao Ando design tokens */
import { scoped } from '$web-common/scoped_css'

export const style = scoped.css`
  :scope {
    --self-fade-duration: 120ms;
    /* Tadao Ando Design System */
    --color-concrete: #2d2d2d;
    --color-concrete-medium: #404040;
    --color-warm-white: #f5f2ed;

    position: fixed;
    margin: auto;
    border-radius: 16px;
    background: var(--color-concrete);
    border: 1px solid var(--color-concrete-medium);
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
    color: var(--color-warm-white);
    display: none;
    opacity: 0;
    transform: scale(1);

    transition:
      opacity var(--self-fade-duration),
      transform var(--self-fade-duration),
      display var(--self-fade-duration) allow-discrete,
      overlay var(--self-fade-duration) allow-discrete;

    &:modal {
      display: block;
      opacity: 1;

      @starting-style {
        opacity: 0;
        transform: scale(.9);
      }
    }

    &::backdrop {
      background: rgba(0, 0, 0, 0);
      transition: all var(--self-fade-duration) allow-discrete;
    }

    &:modal::backdrop {
      background: rgba(0, 0, 0, 0.5);

      @starting-style {
        background: rgba(0, 0, 0, 0);
      }
    }
  }

  .close {
    position: absolute;
    inset-block: 16px auto;
    inset-inline: auto 16px;
  }
`
