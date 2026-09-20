/* Copyright (c) 2025 The Brave Authors. All rights reserved.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at https://mozilla.org/MPL/2.0/. */

import * as React from 'react'
import Icon from '@brave/leo/react/icon'

import { Background } from './background/background'
import { SettingsModal, SettingsView } from './settings/settings_modal'
import { TopSites } from './top_sites/top_sites'
import { Clock } from './common/clock'
import { ChakraInput } from './chakra/chakra_input'
import { ModuleCardGrid } from './chakra/module_card_grid'

import { style } from './app.style'

export function App() {
  const [settingsView, setSettingsView] = React.useState<SettingsView | null>(
    null,
  )

  return (
    <div data-css-scope={style.scope}>
      <Background />
      <div className='background-filter allow-background-pointer-events' />
      <main>
        <button
          className='clock'
          onClick={() => setSettingsView('clock')}
        >
          <Clock />
        </button>
        <button
          className='settings'
          onClick={() => setSettingsView('background')}
        >
          <Icon name='settings' />
        </button>
        <div className='topsites-container'>
          <TopSites />
        </div>
        <div className='chakra-input-container'>
          <ChakraInput />
        </div>
        <div className='cards-container'>
          <ModuleCardGrid />
        </div>
      </main>
      <SettingsModal
        isOpen={settingsView !== null}
        initialView={settingsView}
        onClose={() => setSettingsView(null)}
      />
    </div>
  )
}
