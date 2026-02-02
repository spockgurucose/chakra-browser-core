// Copyright (c) 2022 The Brave Authors. All rights reserved.
// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this file,
// you can obtain one at https://mozilla.org/MPL/2.0/.

import * as React from 'react'
import * as S from './style'

interface BackgroundProps {
  children?: JSX.Element
  static: boolean
  onLoad?: () => void
}

function Background (props: BackgroundProps) {
  React.useEffect(() => {
    // Trigger onLoad immediately for the simplified background
    props.onLoad?.()
  }, [])

  return (
    <S.Box>
      {/* Chakra accent glows */}
      <div className="chakra-accent chakra-accent-1" />
      <div className="chakra-accent chakra-accent-2" />
      <div className="chakra-accent chakra-accent-3" />

      {/* Floating geometric shapes */}
      <div className="chakra-shape chakra-shape-1" />
      <div className="chakra-shape chakra-shape-2" />
      <div className="chakra-shape chakra-shape-3" />

      <div className="content-box">
        {props.children}
      </div>
    </S.Box>
  )
}

export default Background
