/* Copyright (c) 2025 The Brave Authors. All rights reserved.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at https://mozilla.org/MPL/2.0/. */

import { scoped } from '$web-common/scoped_css'

export const style = scoped.css`
  & {
    --leo-dialog-width: 640px;
    --leo-dialog-padding: 0;
    --leo-dialog-background: #1E1E1E;
    --leo-dialog-backdrop-background: rgba(0, 0, 0, 0.85);

    height: 0;
  }

  .modal-header {
    background: #222222;
    padding: 24px;
    display: flex;
    align-items: center;
    gap: 16px;
    border-bottom: 1px solid #333333;
  }

  .stage-number {
    font-family: 'Cormorant Garamond', serif;
    font-size: 36px;
    font-weight: 300;
    color: #C9A067;
    line-height: 1;
    min-width: 48px;
  }

  .header-info {
    flex: 1;
    min-width: 0;
  }

  .module-name {
    font-family: 'Cormorant Garamond', serif;
    font-size: 22px;
    font-weight: 600;
    color: #E8E4DC;
    margin: 0;
  }

  .module-subtitle {
    font-family: 'Outfit', sans-serif;
    font-size: 13px;
    color: #888888;
    margin: 4px 0 0 0;
  }

  .progress-section {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-shrink: 0;
  }

  .progress-bar {
    width: 80px;
    height: 6px;
    background: #333333;
    border-radius: 3px;
    overflow: hidden;
  }

  .progress-fill {
    height: 100%;
    background: #C9A067;
    border-radius: 3px;
    transition: width 0.3s ease;
  }

  .progress-text {
    font-family: 'Outfit', sans-serif;
    font-size: 13px;
    color: #888888;
    white-space: nowrap;
  }

  .modal-body {
    padding: 24px;
    display: flex;
    flex-direction: column;
    gap: 20px;
    max-height: 480px;
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-width: thin;
  }

  .section-label {
    font-family: 'Outfit', sans-serif;
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: #666666;
    margin: 0 0 8px 0;
  }

  .priority-tasks {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .priority-task {
    font-family: 'Outfit', sans-serif;
    font-size: 14px;
    color: #CCCCCC;
    padding: 8px 0;
    border-bottom: 1px solid #2A2A2A;
    white-space: normal;

    &:last-child {
      border-bottom: none;
    }
  }

  .todos {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .todo-row {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 10px;
    border-radius: 6px;
    border: none;
    background: transparent;
    cursor: pointer;
    width: 100%;
    text-align: left;
    transition: background 0.15s ease;

    &:hover {
      background: #2A2A2A;
    }
  }

  .todo-checkbox {
    width: 18px;
    height: 18px;
    border: 1.5px solid #555555;
    border-radius: 4px;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    background: transparent;
    transition: background 0.15s ease, border-color 0.15s ease;

    &.checked {
      background: #C9A067;
      border-color: #C9A067;
    }
  }

  .checkmark {
    color: #1E1E1E;
    font-size: 12px;
    line-height: 1;
  }

  .todo-text {
    font-family: 'Outfit', sans-serif;
    font-size: 14px;
    color: #CCCCCC;
    flex: 1;
    min-width: 0;
    white-space: normal;

    &.completed {
      text-decoration: line-through;
      color: #666666;
    }
  }

  .priority-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    flex-shrink: 0;

    &.high { background: #E74C3C; }
    &.medium { background: #F39C12; }
    &.low { background: #27AE60; }
  }

  .todo-due {
    font-family: 'Outfit', sans-serif;
    font-size: 11px;
    color: #666666;
    flex-shrink: 0;
  }

  .reference-item, .research-item {
    background: #252525;
    border-radius: 6px;
    padding: 12px 14px;
  }

  .ref-title {
    font-family: 'Outfit', sans-serif;
    font-size: 14px;
    color: #CCCCCC;
    margin: 0;
    white-space: normal;
  }

  .ref-meta {
    font-family: 'Outfit', sans-serif;
    font-size: 11px;
    color: #666666;
    margin: 4px 0 0 0;
    display: flex;
    justify-content: space-between;
  }

  .important-items {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .important-item {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 6px 0;
  }

  .status-badge {
    font-family: 'Outfit', sans-serif;
    font-size: 10px;
    font-weight: 600;
    text-transform: uppercase;
    padding: 3px 8px;
    border-radius: 4px;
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
    font-size: 14px;
    color: #CCCCCC;
    flex: 1;
    min-width: 0;
    white-space: normal;
  }
`
