/* Copyright (c) 2025 The Brave Authors. All rights reserved.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at https://mozilla.org/MPL/2.0/. */

import * as React from 'react'
import { ModuleCard } from './module_card'
import { ModuleCardModal } from './module_card_modal'
import { moduleCards } from './module_card_data'
import { ModuleCardData } from './module_card_types'
import { style } from './module_card_grid.style'

export function ModuleCardGrid() {
  const [cards, setCards] = React.useState<ModuleCardData[]>(
    () => JSON.parse(JSON.stringify(moduleCards))
  )
  const [selectedCardIndex, setSelectedCardIndex] = React.useState<number | null>(null)

  function handleToggleTodo(cardIndex: number, todoIndex: number) {
    setCards(prev => {
      const next = prev.map((card, ci) => {
        if (ci !== cardIndex) return card
        return {
          ...card,
          todos: card.todos.map((todo, ti) => {
            if (ti !== todoIndex) return todo
            return { ...todo, completed: !todo.completed }
          })
        }
      })
      return next
    })
  }

  return (
    <>
      <div data-css-scope={style.scope}>
        {cards.map((card, i) => (
          <ModuleCard
            key={card.stageNumber}
            card={card}
            onClick={() => setSelectedCardIndex(i)}
          />
        ))}
      </div>
      <ModuleCardModal
        card={selectedCardIndex !== null ? cards[selectedCardIndex] : null}
        isOpen={selectedCardIndex !== null}
        onClose={() => setSelectedCardIndex(null)}
        onToggleTodo={(todoIndex) => {
          if (selectedCardIndex !== null) {
            handleToggleTodo(selectedCardIndex, todoIndex)
          }
        }}
      />
    </>
  )
}
