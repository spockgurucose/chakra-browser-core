/* Copyright (c) 2024 The Brave Authors. All rights reserved.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at https://mozilla.org/MPL/2.0/. */

#ifndef BRAVE_BROWSER_UI_VIEWS_SIDE_PANEL_CHAKRA_CHAKRA_SIDE_PANEL_WEB_VIEW_H_
#define BRAVE_BROWSER_UI_VIEWS_SIDE_PANEL_CHAKRA_CHAKRA_SIDE_PANEL_WEB_VIEW_H_

#include <memory>

#include "chrome/browser/ui/views/side_panel/side_panel_web_ui_view.h"

class ChakraPanelUI;
class Profile;

// A custom web view for the Chakra (unified chat + terminal) side panel.
class ChakraSidePanelWebView : public SidePanelWebUIViewT<ChakraPanelUI> {
 public:
  // Factory method to create and configure a ChakraSidePanelWebView.
  static std::unique_ptr<views::View> CreateView(Profile* profile,
                                                 SidePanelEntryScope& scope);

  ChakraSidePanelWebView(
      SidePanelEntryScope& scope,
      std::unique_ptr<WebUIContentsWrapperT<ChakraPanelUI>> contents_wrapper);
  ~ChakraSidePanelWebView() override;

  // Disable copy and assign.
  ChakraSidePanelWebView(const ChakraSidePanelWebView&) = delete;
  ChakraSidePanelWebView& operator=(const ChakraSidePanelWebView&) = delete;

 private:
  void OnShow();

  // Whether focus should be set when the side panel is shown.
  bool should_focus_ = true;
};

#endif  // BRAVE_BROWSER_UI_VIEWS_SIDE_PANEL_CHAKRA_CHAKRA_SIDE_PANEL_WEB_VIEW_H_
