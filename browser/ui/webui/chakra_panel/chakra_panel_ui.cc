/* Copyright (c) 2024 The Brave Authors. All rights reserved.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at https://mozilla.org/MPL/2.0/. */

#include "brave/browser/ui/webui/chakra_panel/chakra_panel_ui.h"

#include "brave/browser/resources/chakra_panel/grit/chakra_panel_resources.h"
#include "brave/browser/resources/chakra_panel/grit/chakra_panel_resources_map.h"
#include "brave/components/constants/webui_url_constants.h"
#include "chrome/browser/profiles/profile.h"
#include "content/public/browser/web_contents.h"
#include "content/public/browser/web_ui_data_source.h"
#include "content/public/common/url_constants.h"
#include "services/network/public/mojom/content_security_policy.mojom.h"

ChakraPanelUI::ChakraPanelUI(content::WebUI* web_ui)
    : TopChromeWebUIController(web_ui),
      profile_(Profile::FromWebUI(web_ui)) {
  content::WebUIDataSource* source = content::WebUIDataSource::CreateAndAdd(
      web_ui->GetWebContents()->GetBrowserContext(), kChakraPanelHost);

  // Add all resources from the grit map
  source->AddResourcePath("", IDR_CHAKRA_PANEL_HTML);
  source->AddResourcePath("chakra_panel.css", IDR_CHAKRA_PANEL_CSS);
  source->AddResourcePath("chat.js", IDR_CHAKRA_PANEL_CHAT_JS);
  source->AddResourcePath("terminal.js", IDR_CHAKRA_PANEL_TERMINAL_JS);
  source->AddResourcePath("main.js", IDR_CHAKRA_PANEL_MAIN_JS);

  // xterm.js dependencies
  source->AddResourcePath("xterm.js", IDR_CHAKRA_PANEL_XTERM_JS);
  source->AddResourcePath("xterm.css", IDR_CHAKRA_PANEL_XTERM_CSS);
  source->AddResourcePath("xterm-addon-fit.js", IDR_CHAKRA_PANEL_XTERM_FIT_JS);
  source->AddResourcePath("xterm-addon-web-links.js",
                          IDR_CHAKRA_PANEL_XTERM_WEBLINKS_JS);

  // Markdown and code highlighting
  source->AddResourcePath("marked.min.js", IDR_CHAKRA_PANEL_MARKED_JS);
  source->AddResourcePath("highlight.min.js", IDR_CHAKRA_PANEL_HIGHLIGHT_JS);
  source->AddResourcePath("hljs-github-dark.css", IDR_CHAKRA_PANEL_HIGHLIGHT_CSS);

  // Knowledge Graph and Ambient Intelligence panels
  source->AddResourcePath("graphology.min.js", IDR_CHAKRA_PANEL_GRAPHOLOGY_JS);
  source->AddResourcePath("sigma.min.js", IDR_CHAKRA_PANEL_SIGMA_JS);
  source->AddResourcePath("kg.js", IDR_CHAKRA_PANEL_KG_JS);
  source->AddResourcePath("ambient.js", IDR_CHAKRA_PANEL_AMBIENT_JS);

  // CSP for WebSocket and HTTP connections to local servers
  // Allow connections to bridge server (9223), PTY WS (7681), and PTY HTTP (9225)
  source->OverrideContentSecurityPolicy(
      network::mojom::CSPDirectiveName::ConnectSrc,
      "connect-src 'self' "
      "ws://localhost:7681 wss://localhost:7681 "
      "http://localhost:9223 https://localhost:9223 "
      "http://localhost:9225 https://localhost:9225 "
      "https://api.anthropic.com https://openrouter.ai;");

  // Allow unsafe-eval for xterm.js
  source->OverrideContentSecurityPolicy(
      network::mojom::CSPDirectiveName::ScriptSrc,
      "script-src 'self' 'unsafe-eval' chrome://resources;");

  // Allow inline styles for dynamic styling
  source->OverrideContentSecurityPolicy(
      network::mojom::CSPDirectiveName::StyleSrc,
      "style-src 'self' 'unsafe-inline' chrome://resources;");

  // Allow images from self and data URLs (for base64 screenshots)
  source->OverrideContentSecurityPolicy(
      network::mojom::CSPDirectiveName::ImgSrc,
      "img-src 'self' blob: data: chrome://resources;");

  // Allow fonts
  source->OverrideContentSecurityPolicy(
      network::mojom::CSPDirectiveName::FontSrc,
      "font-src 'self' chrome://resources;");

  // Disable Trusted Types requirement for this WebUI
  // (marked.js and other libraries use innerHTML internally)
  source->DisableTrustedTypesCSP();
}

ChakraPanelUI::~ChakraPanelUI() = default;

bool ChakraPanelUIConfig::IsWebUIEnabled(
    content::BrowserContext* browser_context) {
  // Always enabled - Chakra is a core feature of this browser
  return true;
}

ChakraPanelUIConfig::ChakraPanelUIConfig()
    : DefaultTopChromeWebUIConfig(content::kChromeUIScheme, kChakraPanelHost) {}

WEB_UI_CONTROLLER_TYPE_IMPL(ChakraPanelUI)
