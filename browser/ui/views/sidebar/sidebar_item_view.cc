/* Copyright (c) 2021 The Brave Authors. All rights reserved.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at http://mozilla.org/MPL/2.0/. */

#include "brave/browser/ui/views/sidebar/sidebar_item_view.h"

#include "base/check.h"
#include "base/logging.h"
#include "brave/browser/ui/color/brave_color_id.h"
#include "brave/grit/brave_theme_resources.h"
#include "chrome/browser/ui/views/event_utils.h"
#include "ui/base/metadata/metadata_impl_macros.h"
#include "ui/base/resource/resource_bundle.h"
#include "ui/color/color_provider.h"
#include "ui/gfx/canvas.h"

SidebarItemView::SidebarItemView(const std::u16string& accessible_name)
    : SidebarButtonView(accessible_name) {}

SidebarItemView::~SidebarItemView() = default;

void SidebarItemView::SetActiveState(bool active) {
  if (active_ == active) {
    return;
  }

  active_ = active;
  SetHighlighted(active_);
}

void SidebarItemView::DrawHorizontalBorder(bool top) {
  DCHECK(!draw_horizontal_border_);

  draw_horizontal_border_ = true;
  draw_horizontal_border_top_ = top;
  SchedulePaint();
}

void SidebarItemView::ClearHorizontalBorder() {
  if (!draw_horizontal_border_) {
    return;
  }

  draw_horizontal_border_ = false;
  SchedulePaint();
}

void SidebarItemView::OnPaintBorder(gfx::Canvas* canvas) {
  ImageButton::OnPaintBorder(canvas);

  const ui::ColorProvider* color_provider = GetColorProvider();
  if (draw_horizontal_border_ && color_provider) {
    constexpr float kHorizontalBorderWidth = 2;
    gfx::Rect border_rect(GetLocalBounds());

    if (!draw_horizontal_border_top_) {
      border_rect.set_y(border_rect.bottom() - kHorizontalBorderWidth);
    }

    border_rect.set_height(kHorizontalBorderWidth);

    canvas->FillRect(border_rect,
                     color_provider->GetColor(kColorSidebarItemDragIndicator));
  }
}

bool SidebarItemView::IsTriggerableEvent(const ui::Event& e) {
  bool is_gesture_tap = e.type() == ui::EventType::kGestureTap;
  bool is_gesture_tap_down = e.type() == ui::EventType::kGestureTapDown;
  bool is_disposition_event = event_utils::IsPossibleDispositionEvent(e);
  bool result = is_gesture_tap || is_gesture_tap_down || is_disposition_event;
  LOG(INFO) << "[CHAKRA DEBUG] IsTriggerableEvent called: type=" << static_cast<int>(e.type())
            << ", is_gesture_tap=" << is_gesture_tap
            << ", is_gesture_tap_down=" << is_gesture_tap_down
            << ", is_disposition_event=" << is_disposition_event
            << ", result=" << result;
  return result;
}

bool SidebarItemView::OnMousePressed(const ui::MouseEvent& event) {
  LOG(INFO) << "[CHAKRA DEBUG] SidebarItemView::OnMousePressed called, button="
            << event.changed_button_flags()
            << ", location=" << event.location().ToString()
            << ", state=" << static_cast<int>(GetState());
  return SidebarButtonView::OnMousePressed(event);
}

void SidebarItemView::OnMouseReleased(const ui::MouseEvent& event) {
  LOG(INFO) << "[CHAKRA DEBUG] SidebarItemView::OnMouseReleased called, button="
            << event.changed_button_flags()
            << ", location=" << event.location().ToString()
            << ", state=" << static_cast<int>(GetState())
            << ", hit_test=" << HitTestPoint(event.location());
  SidebarButtonView::OnMouseReleased(event);
}

void SidebarItemView::StateChanged(ButtonState old_state) {
  SidebarButtonView::StateChanged(old_state);

  // Set highlight state again. It seems DnD clears highlight state.
  if (GetState() == views::Button::STATE_NORMAL) {
    SetHighlighted(active_);
  }
}

void SidebarItemView::OnThemeChanged() {
  SidebarButtonView::OnThemeChanged();

  // TODO(simonhong): Need to check more why this only
  // gives hover color instead of activated color after
  // resetting ink drop config.
  SetHighlighted(active_);
}

BEGIN_METADATA(SidebarItemView)
END_METADATA
