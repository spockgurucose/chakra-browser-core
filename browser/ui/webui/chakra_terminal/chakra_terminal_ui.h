// Copyright (c) 2026 Chakra Technologies. All rights reserved.
// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this file,
// You can obtain one at https://mozilla.org/MPL/2.0/.

#ifndef BRAVE_BROWSER_UI_WEBUI_CHAKRA_TERMINAL_CHAKRA_TERMINAL_UI_H_
#define BRAVE_BROWSER_UI_WEBUI_CHAKRA_TERMINAL_CHAKRA_TERMINAL_UI_H_

#include "content/public/browser/web_ui_controller.h"
#include "content/public/browser/webui_config.h"

namespace chakra {

// WebUI controller for chakra://terminal - embedded Claude Code terminal
class ChakraTerminalUI : public content::WebUIController {
 public:
  explicit ChakraTerminalUI(content::WebUI* web_ui);
  ~ChakraTerminalUI() override;
  ChakraTerminalUI(const ChakraTerminalUI&) = delete;
  ChakraTerminalUI& operator=(const ChakraTerminalUI&) = delete;
};

// WebUI config for chakra://terminal
class ChakraTerminalUIConfig
    : public content::DefaultWebUIConfig<ChakraTerminalUI> {
 public:
  ChakraTerminalUIConfig();

  // content::WebUIConfig:
  bool IsWebUIEnabled(content::BrowserContext* browser_context) override;
};

}  // namespace chakra

#endif  // BRAVE_BROWSER_UI_WEBUI_CHAKRA_TERMINAL_CHAKRA_TERMINAL_UI_H_
