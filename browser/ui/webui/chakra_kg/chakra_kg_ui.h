/* Copyright (c) 2024 The Brave Authors. All rights reserved.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at https://mozilla.org/MPL/2.0/. */

#ifndef BRAVE_BROWSER_UI_WEBUI_CHAKRA_KG_CHAKRA_KG_UI_H_
#define BRAVE_BROWSER_UI_WEBUI_CHAKRA_KG_CHAKRA_KG_UI_H_

#include <string_view>

#include "chrome/browser/ui/webui/top_chrome/top_chrome_web_ui_controller.h"
#include "chrome/browser/ui/webui/top_chrome/top_chrome_webui_config.h"
#include "content/public/browser/web_ui_controller.h"

namespace content {
class BrowserContext;
}

class Profile;

class ChakraKGUI : public TopChromeWebUIController {
 public:
  explicit ChakraKGUI(content::WebUI* web_ui);
  ChakraKGUI(const ChakraKGUI&) = delete;
  ChakraKGUI& operator=(const ChakraKGUI&) = delete;
  ~ChakraKGUI() override;

  static constexpr std::string_view GetWebUIName() { return "ChakraKG"; }

 private:
  raw_ptr<Profile> profile_ = nullptr;

  WEB_UI_CONTROLLER_TYPE_DECL();
};

// Single config class used for all 5 URL aliases (kg, knowledge,
// knowledge-graph, context, context-hub). Each instance is constructed
// with its specific host string.
class ChakraKGUIConfig : public DefaultTopChromeWebUIConfig<ChakraKGUI> {
 public:
  explicit ChakraKGUIConfig(std::string_view host);
  ~ChakraKGUIConfig() override = default;

  bool IsWebUIEnabled(content::BrowserContext* browser_context) override;
};

#endif  // BRAVE_BROWSER_UI_WEBUI_CHAKRA_KG_CHAKRA_KG_UI_H_
