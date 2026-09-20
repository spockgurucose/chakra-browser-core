/* Copyright (c) 2025 The Brave Authors. All rights reserved.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at https://mozilla.org/MPL/2.0/. */

import { scoped } from '$web-common/scoped_css'

export const style = scoped.css`
  & {
    width: 100%;
    max-width: 540px;
    display: flex;
  }

  .chakra-input {
    width: 100%;
    padding: 14px 20px;
    background: #2d2d2d;
    border: 1px solid #404040;
    border-radius: 12px;
    color: #f5f2ed;
    font-family: 'Outfit', 'Inter', sans-serif;
    font-size: 15px;
    font-weight: 400;
    outline: none;
    cursor: pointer;
    transition: border-color 0.2s ease, box-shadow 0.2s ease;

    &::placeholder {
      color: #888888;
      font-style: normal;
    }

    &:hover {
      border-color: #525252;
    }

    &:focus {
      border-color: #d4a574;
      box-shadow: 0 0 0 2px rgba(212, 165, 116, 0.15);
    }
  }
`
