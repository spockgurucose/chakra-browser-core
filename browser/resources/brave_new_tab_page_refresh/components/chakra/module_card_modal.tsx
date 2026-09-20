/* Copyright (c) 2025 The Brave Authors. All rights reserved.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at https://mozilla.org/MPL/2.0/. */

import * as React from 'react'
import Dialog from '@brave/leo/react/dialog'
import { ModuleCardData } from './module_card_types'
import { style } from './module_card_modal.style'

interface Props {
  card: ModuleCardData | null
  isOpen: boolean
  onClose: () => void
  onToggleTodo: (todoIndex: number) => void
}

export function ModuleCardModal({ card, isOpen, onClose, onToggleTodo }: Props) {
  if (!card) return null

  const progressPercent = (card.progress / card.total) * 100

  return (
    <div data-css-scope={style.scope}>
      <Dialog isOpen={isOpen} showClose onClose={onClose}>
        <div className='modal-header'>
          <span className='stage-number'>{card.stageNumber}</span>
          <div className='header-info'>
            <p className='module-name'>{card.name}</p>
            <p className='module-subtitle'>{card.subtitle}</p>
          </div>
          <div className='progress-section'>
            <div className='progress-bar'>
              <div
                className='progress-fill'
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <span className='progress-text'>
              {card.progress}/{card.total}
            </span>
          </div>
        </div>

        <div className='modal-body'>
          {card.priorityTasks.length > 0 && (
            <div>
              <p className='section-label'>Priority Tasks</p>
              <div className='priority-tasks'>
                {card.priorityTasks.map((task, i) => (
                  <div key={i} className='priority-task'>
                    {task}
                  </div>
                ))}
              </div>
            </div>
          )}

          {card.todos.length > 0 && (
            <div>
              <p className='section-label'>Todos</p>
              <div className='todos'>
                {card.todos.map((todo, i) => (
                  <button
                    key={i}
                    className='todo-row'
                    onClick={() => onToggleTodo(i)}
                  >
                    <div
                      className={`todo-checkbox ${todo.completed ? 'checked' : ''}`}
                    >
                      {todo.completed && <span className='checkmark'>&#10003;</span>}
                    </div>
                    <span
                      className={`todo-text ${todo.completed ? 'completed' : ''}`}
                    >
                      {todo.text}
                    </span>
                    <span className={`priority-dot ${todo.priority}`} />
                    {todo.dueDate && (
                      <span className='todo-due'>{todo.dueDate}</span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {card.lastReference && (
            <div>
              <p className='section-label'>Last Reference</p>
              <div className='reference-item'>
                <p className='ref-title'>{card.lastReference.title}</p>
                <p className='ref-meta'>
                  <span>{card.lastReference.source}</span>
                  <span>{card.lastReference.date}</span>
                </p>
              </div>
            </div>
          )}

          {card.lastResearch && (
            <div>
              <p className='section-label'>Last Research</p>
              <div className='research-item'>
                <p className='ref-title'>{card.lastResearch.title}</p>
                <p className='ref-meta'>
                  <span>{card.lastResearch.status}</span>
                  <span>{card.lastResearch.date}</span>
                </p>
              </div>
            </div>
          )}

          {card.importantItems.length > 0 && (
            <div>
              <p className='section-label'>Important</p>
              <div className='important-items'>
                {card.importantItems.map((item, i) => (
                  <div key={i} className='important-item'>
                    <span className={`status-badge ${item.status}`}>
                      {item.status}
                    </span>
                    <span className='important-text'>{item.text}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </Dialog>
    </div>
  )
}
