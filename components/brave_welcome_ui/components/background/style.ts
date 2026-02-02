// Copyright (c) 2022 The Brave Authors. All rights reserved.
// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this file,
// you can obtain one at https://mozilla.org/MPL/2.0/.

import styled, { keyframes } from 'styled-components'

const breathe = keyframes`
  0%, 100% { opacity: 0.3; }
  50% { opacity: 0.6; }
`

const float = keyframes`
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-20px); }
`

export const Box = styled.div`
  /* Chakra Design System - Tadao Ando Inspired */
  --color-concrete-deep: #1a1a1a;
  --color-concrete: #2d2d2d;
  --color-concrete-light: #404040;
  --color-amber: #d4a574;
  --color-amber-glow: rgba(212, 165, 116, 0.3);
  --color-teal: #8ab4a8;

  position: fixed;
  width: 100%;
  height: 100%;
  background: var(--color-concrete-deep);
  overflow: hidden;

  .content-box {
    position: fixed;
    width: 100%;
    height: 100%;
    z-index: 999;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  /* Subtle gradient overlay */
  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: radial-gradient(
      ellipse at 50% 0%,
      rgba(212, 165, 116, 0.08) 0%,
      transparent 50%
    );
    z-index: 1;
  }

  /* Grid pattern overlay */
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
    z-index: 2;
    opacity: 0.5;
  }

  .background-img {
    display: none;
  }

  /* Geometric accent elements */
  .chakra-accent {
    position: absolute;
    border-radius: 50%;
    background: radial-gradient(
      circle,
      var(--color-amber-glow) 0%,
      transparent 70%
    );
    filter: blur(60px);
    animation: ${breathe} 8s ease-in-out infinite;
    z-index: 3;
  }

  .chakra-accent-1 {
    width: 400px;
    height: 400px;
    top: -100px;
    right: -100px;
    opacity: 0.4;
  }

  .chakra-accent-2 {
    width: 300px;
    height: 300px;
    bottom: -50px;
    left: -50px;
    opacity: 0.3;
    animation-delay: 2s;
  }

  .chakra-accent-3 {
    width: 200px;
    height: 200px;
    bottom: 30%;
    right: 20%;
    opacity: 0.2;
    animation-delay: 4s;
  }

  /* Floating geometric shapes */
  .chakra-shape {
    position: absolute;
    z-index: 4;
    opacity: 0.1;
    animation: ${float} 12s ease-in-out infinite;
  }

  .chakra-shape-1 {
    width: 120px;
    height: 120px;
    border: 1px solid var(--color-amber);
    border-radius: 50%;
    top: 20%;
    left: 10%;
  }

  .chakra-shape-2 {
    width: 80px;
    height: 80px;
    border: 1px solid var(--color-teal);
    border-radius: 12px;
    transform: rotate(45deg);
    bottom: 25%;
    right: 15%;
    animation-delay: 3s;
  }

  .chakra-shape-3 {
    width: 60px;
    height: 60px;
    border: 1px solid var(--color-amber);
    top: 60%;
    left: 20%;
    animation-delay: 6s;
  }

  /* Hide Brave elements */
  .stars-container,
  .hills-container {
    display: none;
  }
`
