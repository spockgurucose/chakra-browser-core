/* Copyright (c) 2022 The Brave Authors. All rights reserved.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at http://mozilla.org/MPL/2.0/. */

#ifndef BRAVE_BROWSER_UI_COLOR_COLOR_PALETTE_H_
#define BRAVE_BROWSER_UI_COLOR_COLOR_PALETTE_H_

#include "third_party/skia/include/core/SkColor.h"

// Although most of colors are only used at brave_color_mixer.cc,
// test also needs some colors. So, defined all here.
inline constexpr SkColor kPrivateColorForTest = SkColorSetRGB(0xFF, 0x00, 0x00);
inline constexpr SkColor kLightColorForTest = SkColorSetRGB(0xFF, 0xFF, 0xFF);
inline constexpr SkColor kDarkColorForTest = SkColorSetRGB(0x11, 0x11, 0x11);
inline constexpr SkColor kDarkerColorForTest = SkColorSetRGB(0x00, 0x00, 0x00);

inline constexpr SkColor kPrivateFrame = SkColorSetRGB(0x13, 0x05, 0x2A);

inline constexpr SkColor kPrivateTorFrame = SkColorSetRGB(0x19, 0x04, 0x23);

inline constexpr SkColor kBraveNewTabBackgroundDark =
    SkColorSetRGB(0x33, 0x36, 0x39);
inline constexpr SkColor kBraveNewTabBackgroundLight =
    SkColorSetRGB(0x6B, 0x70, 0x84);

inline constexpr SkAlpha kBraveDisabledControlAlpha = 0x66;  // 40%

// Chakra Browser Design System Colors (Tadao Ando-inspired)
// Concrete palette - dark grays inspired by Ando's exposed concrete
inline constexpr SkColor kChakraConcreteDeep =
    SkColorSetRGB(0x1a, 0x1a, 0x1a);     // #1a1a1a - Background
inline constexpr SkColor kChakraConcrete =
    SkColorSetRGB(0x2d, 0x2d, 0x2d);     // #2d2d2d - Elevated surfaces
inline constexpr SkColor kChakraConcreteLight =
    SkColorSetRGB(0x40, 0x40, 0x40);     // #404040 - Subtle borders/spokes
inline constexpr SkColor kChakraConcreteSubtle =
    SkColorSetRGB(0x52, 0x52, 0x52);     // #525252 - Middle ring/arcs

// Warm light palette - natural light through concrete
inline constexpr SkColor kChakraWarmWhite =
    SkColorSetRGB(0xf5, 0xf2, 0xed);     // #f5f2ed - Primary text
inline constexpr SkColor kChakraWarmLight =
    SkColorSetRGB(0xe8, 0xe4, 0xdc);     // #e8e4dc - Secondary text
inline constexpr SkColor kChakraWarmMuted =
    SkColorSetRGB(0xd4, 0xd0, 0xc8);     // #d4d0c8 - Muted text/borders

// Golden amber palette - divine light, spiritual energy
inline constexpr SkColor kChakraAmber =
    SkColorSetRGB(0xd4, 0xa5, 0x74);     // #d4a574 - Primary accent
inline constexpr SkColor kChakraAmberGlow =
    SkColorSetRGB(0xe8, 0xc4, 0x9a);     // #e8c49a - Hover/glow accent
inline constexpr SkColor kChakraAmberDeep =
    SkColorSetRGB(0xb8, 0x95, 0x6a);     // #b8956a - Deep accent/shadows

#endif  // BRAVE_BROWSER_UI_COLOR_COLOR_PALETTE_H_
