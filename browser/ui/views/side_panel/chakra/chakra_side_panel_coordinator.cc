/* Copyright (c) 2024 The Brave Authors. All rights reserved.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at http://mozilla.org/MPL/2.0/. */

#include "brave/browser/ui/views/side_panel/chakra/chakra_side_panel_coordinator.h"

#include <memory>

#include "base/check.h"
#include "base/functional/callback.h"
#include "brave/browser/ui/webui/chakra_panel/chakra_panel_ui.h"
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

ChakraSidePanelCoordinator::ChakraSidePanelCoordinator(
    BrowserWindowInterface* browser,
    sidebar::SidebarController* sidebar_controller,
    Profile* profile)
    : browser_(browser),
      sidebar_controller_(sidebar_controller),
      profile_(profile) {}

ChakraSidePanelCoordinator::~ChakraSidePanelCoordinator() = default;

void ChakraSidePanelCoordinator::CreateAndRegisterEntry(
    SidePanelRegistry* global_registry) {
  LOG(INFO) << "[CHAKRA DEBUG] CreateAndRegisterEntry called";
  global_registry->Register(std::make_unique<SidePanelEntry>(
      SidePanelEntry::Key(SidePanelEntry::Id::kChakra),
      base::BindRepeating(&ChakraSidePanelCoordinator::CreateWebView,
                          base::Unretained(this)),
      /*default_content_width_callback=*/base::NullCallback()));
  LOG(INFO) << "[CHAKRA DEBUG] Entry registered with key kChakra";
}

std::unique_ptr<views::View> ChakraSidePanelCoordinator::CreateWebView(
    SidePanelEntryScope& scope) {
  LOG(INFO) << "[CHAKRA DEBUG] CreateWebView called";
  const bool should_create_contents_wrapper = !contents_wrapper_;
  if (should_create_contents_wrapper) {
    LOG(INFO) << "[CHAKRA DEBUG] Creating new contents wrapper with URL: " << kChakraPanelURL;
    contents_wrapper_ = std::make_unique<WebUIContentsWrapperT<ChakraPanelUI>>(
        GURL(kChakraPanelURL), profile_, IDS_SIDEBAR_CHAKRA_ITEM_TITLE,
        /*esc_closes_ui=*/false);
    contents_wrapper_->ReloadWebContents();
    LOG(INFO) << "[CHAKRA DEBUG] Contents wrapper created and reloaded";
  } else {
    LOG(INFO) << "[CHAKRA DEBUG] Reusing existing contents wrapper";
    // Set visible to avoid CHECK failure when reusing cached contents.
    contents_wrapper_->web_contents()->UpdateWebContentsVisibility(
        content::Visibility::VISIBLE);
  }

  auto web_view = std::make_unique<SidePanelWebUIView>(
      scope, /*on_show_cb=*/base::RepeatingClosure(),
      /*close_cb=*/base::DoNothing(), contents_wrapper_.get());
  side_panel_web_view_ = web_view.get();
  LOG(INFO) << "[CHAKRA DEBUG] SidePanelWebUIView created";

  // Always call ShowUI to mark the content as available.
  // The WebUI doesn't have a Mojo interface to signal when ready,
  // so we trigger it immediately. For simple HTML content this is fine.
  web_view->ShowUI();
  LOG(INFO) << "[CHAKRA DEBUG] ShowUI called, content marked available";

  view_observation_.Observe(web_view.get());
  LOG(INFO) << "[CHAKRA DEBUG] Returning web_view";

  return web_view;
}

void ChakraSidePanelCoordinator::OnViewIsDeleting(views::View* view) {
  view_observation_.Reset();
  side_panel_web_view_ = nullptr;
  // Reset contents wrapper when view is deleted (unlike Playlist which caches
  // for audio continuity, Chakra doesn't need to persist state).
  contents_wrapper_.reset();
}
