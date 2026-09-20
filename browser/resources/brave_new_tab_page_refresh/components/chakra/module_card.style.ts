/* Copyright (c) 2025 The Brave Authors. All rights reserved.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at https://mozilla.org/MPL/2.0/. */

import { scoped } from '$web-common/scoped_css'

export const style = scoped.css`
  & {
    background: #1E1E1E;
    border: 1px solid #333333;
    border-left: 3px solid #C9A067;
    border-radius: 8px;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    position: relative;
    cursor: pointer;
    transition: transform 0.2s ease, box-shadow 0.2s ease;

    &:hover {
      transform: scale(1.04);
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
      z-index: 10;
    }
  }

  .card-header {
    background: #222222;
    padding: 16px;
    display: flex;
    align-items: center;
    gap: 12px;
    border-bottom: 1px solid #333333;
  }

  .stage-number {
    font-family: 'Cormorant Garamond', serif;
    font-size: 28px;
    font-weight: 300;
    color: #C9A067;
    line-height: 1;
    min-width: 36px;
  }

  .header-info {
    flex: 1;
    min-width: 0;
  }

  .module-name {
    font-family: 'Cormorant Garamond', serif;
    font-size: 16px;
    font-weight: 600;
    color: #E8E4DC;
    margin: 0;
  }

  .module-subtitle {
    font-family: 'Outfit', sans-serif;
    font-size: 11px;
    color: #888888;
    margin: 2px 0 0 0;
  }

  .progress-section {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-left: auto;
    flex-shrink: 0;
  }

  .progress-bar {
    width: 60px;
    height: 4px;
    background: #333333;
    border-radius: 2px;
    overflow: hidden;
  }

  .progress-fill {
    height: 100%;
    background: #C9A067;
    border-radius: 2px;
    transition: width 0.3s ease;
  }

  .progress-text {
    font-family: 'Outfit', sans-serif;
    font-size: 11px;
    color: #888888;
    white-space: nowrap;
  }

  .card-body {
    padding: 12px 16px 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .section-label {
    font-family: 'Outfit', sans-serif;
    font-size: 10px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: #666666;
    margin: 0 0 4px 0;
  }

  .priority-tasks {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .priority-task {
    font-family: 'Outfit', sans-serif;
    font-size: 12px;
    color: #CCCCCC;
    padding: 4px 0;
    border-bottom: 1px solid #2A2A2A;

    &:last-child {
      border-bottom: none;
    }
  }

  .todos {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .todo-item {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 3px 0;
  }

  .todo-checkbox {
    width: 14px;
    height: 14px;
    border: 1px solid #555555;
    border-radius: 3px;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    background: transparent;

    &.checked {
      background: #C9A067;
      border-color: #C9A067;
    }
  }

  .checkmark {
    color: #1E1E1E;
    font-size: 10px;
    line-height: 1;
  }

  .todo-text {
    font-family: 'Outfit', sans-serif;
    font-size: 12px;
    color: #CCCCCC;
    flex: 1;
    min-width: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;

    &.completed {
      text-decoration: line-through;
      color: #666666;
    }
  }

  .priority-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    flex-shrink: 0;

    &.high { background: #E74C3C; }
    &.medium { background: #F39C12; }
    &.low { background: #27AE60; }
  }

  .todo-due {
    font-family: 'Outfit', sans-serif;
    font-size: 10px;
    color: #666666;
    flex-shrink: 0;
  }

  .reference-item, .research-item {
    background: #252525;
    border-radius: 4px;
    padding: 8px 10px;
  }

  .ref-title {
    font-family: 'Outfit', sans-serif;
    font-size: 12px;
    color: #CCCCCC;
    margin: 0;
  }

  .ref-meta {
    font-family: 'Outfit', sans-serif;
    font-size: 10px;
    color: #666666;
    margin: 2px 0 0 0;
    display: flex;
    justify-content: space-between;
  }

  .important-items {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .important-item {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 4px 0;
  }

  .status-badge {
    font-family: 'Outfit', sans-serif;
    font-size: 9px;
    font-weight: 600;
    text-transform: uppercase;
    padding: 2px 6px;
    border-radius: 3px;
    flex-shrink: 0;

    &.urgent {
      background: rgba(231, 76, 60, 0.2);
      color: #E74C3C;
    }
    &.progress {
      background: rgba(52, 152, 219, 0.2);
      color: #3498DB;
    }
    &.blocked {
      background: rgba(155, 89, 182, 0.2);
      color: #9B59B6;
    }
  }

  .important-text {
    font-family: 'Outfit', sans-serif;
    font-size: 12px;
    color: #CCCCCC;
    flex: 1;
    min-width: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
`
