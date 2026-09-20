/* Copyright (c) 2025 The Brave Authors. All rights reserved.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at https://mozilla.org/MPL/2.0/. */

import * as React from 'react'
import { NewTabPageProxy } from '../../state/new_tab_page_proxy'
import { style } from './chakra_input.style'

function openSidePanel() {
  NewTabPageProxy.getInstance().handler.openChakraSidePanel()
}

export function ChakraInput() {
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      openSidePanel()
    }
  }

  return (
    <div data-css-scope={style.scope}>
      <input
        className='chakra-input'
        type='text'
        placeholder="What's on your mind?"
        readOnly
        onClick={openSidePanel}
        onKeyDown={handleKeyDown}
      />
    </div>
  )
}
