/* Copyright (c) 2024 The Brave Authors. All rights reserved.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at https://mozilla.org/MPL/2.0/. */

#ifndef BRAVE_BROWSER_UI_WEBUI_MEETINGS_PANEL_MEETINGS_PANEL_UI_H_
#define BRAVE_BROWSER_UI_WEBUI_MEETINGS_PANEL_MEETINGS_PANEL_UI_H_

#include "chrome/browser/ui/webui/top_chrome/top_chrome_web_ui_controller.h"
#include "chrome/browser/ui/webui/top_chrome/top_chrome_webui_config.h"
#include "content/public/browser/web_ui_controller.h"

namespace content {
class BrowserContext;
}

class Profile;

class MeetingsPanelUI : public TopChromeWebUIController {
 public:
  explicit MeetingsPanelUI(content::WebUI* web_ui);
  MeetingsPanelUI(const MeetingsPanelUI&) = delete;
  MeetingsPanelUI& operator=(const MeetingsPanelUI&) = delete;
  ~MeetingsPanelUI() override;

  // Set by WebUIContentsWrapperT
  void set_embedder(
      base::WeakPtr<TopChromeWebUIController::Embedder> embedder) {
    embedder_ = embedder;
  }

  static constexpr std::string_view GetWebUIName() { return "MeetingsPanel"; }

 private:
  base::WeakPtr<TopChromeWebUIController::Embedder> embedder_;
  raw_ptr<Profile> profile_ = nullptr;

  WEB_UI_CONTROLLER_TYPE_DECL();
};

class MeetingsPanelUIConfig
    : public DefaultTopChromeWebUIConfig<MeetingsPanelUI> {
 public:
  MeetingsPanelUIConfig();
  ~MeetingsPanelUIConfig() override = default;

  bool IsWebUIEnabled(content::BrowserContext* browser_context) override;
};

#endif  // BRAVE_BROWSER_UI_WEBUI_MEETINGS_PANEL_MEETINGS_PANEL_UI_H_
