// Copyright (c) 2022 The Brave Authors. All rights reserved.
// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this file,
// you can obtain one at https://mozilla.org/MPL/2.0/.

import styled from 'styled-components'

export const Box = styled.div`
  /* Chakra Design System */
  --color-concrete: #2d2d2d;
  --color-concrete-light: #404040;
  --color-amber: #d4a574;
  --color-warm-white: #f5f2ed;
  --color-warm-light: #e8e4dc;

  position: relative;
  max-width: 480px;
  border-radius: 24px;
  color: var(--color-warm-white);
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  text-align: center;

  .view-backdrop {
    background: rgba(45, 45, 45, 0.8);
    backdrop-filter: blur(20px);
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 24px;
    position: absolute;
    top: 0;
    z-index: 1;
    width: 100%;
    height: 100%;

    &.initial {
      scale: 0.95;
      opacity: 0;
    }
  }

  .view-header-box {
    display: flex;
    flex-direction: column;
    padding: 80px 48px 32px 48px;
  }

  .view-content {
    position: relative;
    z-index: 3;

    &.initial {
      transform: translateY(20px);
      opacity: 0;
    }
  }

  .view-details {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .view-title {
    font-weight: 600;
    font-size: 32px;
    letter-spacing: -0.5px;
    margin: 0;
    background: linear-gradient(135deg, var(--color-warm-white) 0%, var(--color-amber) 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }

  .view-desc {
    font-weight: 400;
    font-size: 16px;
    line-height: 1.6;
    margin: 0;
    color: var(--color-warm-light);
    opacity: 0.9;
  }

  .view-logo-box {
    width: 100px;
    height: 100px;
    position: absolute;
    top: -50px;
    left: calc(50% - 50px);
    z-index: 2;
    border-radius: 24px;
    background: var(--color-concrete);
    border: 1px solid rgba(255, 255, 255, 0.1);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    box-shadow:
      0 4px 24px rgba(0, 0, 0, 0.3),
      0 0 40px rgba(212, 165, 116, 0.15);

    img {
      width: 100%;
      height: auto;
      filter: drop-shadow(0 2px 8px rgba(212, 165, 116, 0.3));
    }
  }
`

export const ActionBox = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 0 48px 48px 48px;
  width: 100%;

  /* Override Leo button styles for Chakra design */
  button, leo-button {
    --leo-button-color: #d4a574;
    border-radius: 12px !important;
  }

  button {
    color: white;
    font-weight: 500;
  }
`
