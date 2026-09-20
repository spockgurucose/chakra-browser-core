/* Copyright (c) 2024 The Brave Authors. All rights reserved.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at https://mozilla.org/MPL/2.0/. */

#include "brave/browser/ui/views/side_panel/meetings/meetings_side_panel_coordinator.h"

#include <memory>

#include "base/check.h"
#include "base/functional/callback.h"
#include "brave/browser/ui/webui/meetings_panel/meetings_panel_ui.h"
#include "brave/components/constants/webui_url_constants.h"
#include "chrome/browser/profiles/profile.h"
#include "chrome/browser/ui/browser.h"
#include "chrome/browser/ui/browser_window/public/browser_window_interface.h"
#include "chrome/browser/ui/views/side_panel/side_panel_entry.h"
#include "chrome/browser/ui/views/side_panel/side_panel_registry.h"
#include "chrome/browser/ui/views/side_panel/side_panel_web_ui_view.h"
#include "components/grit/brave_components_strings.h"
#include "content/public/browser/visibility.h"
#include "ui/base/l10n/l10n_util.h"
#include "url/gurl.h"

MeetingsSidePanelCoordinator::MeetingsSidePanelCoordinator(
    BrowserWindowInterface* browser,
    sidebar::SidebarController* sidebar_controller,
    Profile* profile)
    : browser_(browser),
      sidebar_controller_(sidebar_controller),
      profile_(profile) {}

MeetingsSidePanelCoordinator::~MeetingsSidePanelCoordinator() = default;

void MeetingsSidePanelCoordinator::CreateAndRegisterEntry(
    SidePanelRegistry* global_registry) {
  global_registry->Register(std::make_unique<SidePanelEntry>(
      SidePanelEntry::Key(SidePanelEntry::Id::kMeetings),
      base::BindRepeating(&MeetingsSidePanelCoordinator::CreateWebView,
                          base::Unretained(this)),
      /*default_content_width_callback=*/base::NullCallback()));
}

std::unique_ptr<views::View> MeetingsSidePanelCoordinator::CreateWebView(
    SidePanelEntryScope& scope) {
  const bool should_create_contents_wrapper = !contents_wrapper_;
  if (should_create_contents_wrapper) {
    contents_wrapper_ =
        std::make_unique<WebUIContentsWrapperT<MeetingsPanelUI>>(
            GURL(kMeetingsPanelURL), profile_,
            IDS_SIDEBAR_MEETINGS_ITEM_TITLE,
            /*esc_closes_ui=*/false);
    contents_wrapper_->ReloadWebContents();
  } else {
    // Set visible to avoid CHECK failure when reusing cached contents.
    contents_wrapper_->web_contents()->UpdateWebContentsVisibility(
        content::Visibility::VISIBLE);
  }

  auto web_view = std::make_unique<SidePanelWebUIView>(
      scope, /*on_show_cb=*/base::RepeatingClosure(),
      /*close_cb=*/base::DoNothing(), contents_wrapper_.get());
  side_panel_web_view_ = web_view.get();

  // Always call ShowUI to mark the content as available.
  web_view->ShowUI();

  view_observation_.Observe(web_view.get());

  return web_view;
}

void MeetingsSidePanelCoordinator::OnViewIsDeleting(views::View* view) {
  view_observation_.Reset();
  side_panel_web_view_ = nullptr;
  contents_wrapper_.reset();
}
