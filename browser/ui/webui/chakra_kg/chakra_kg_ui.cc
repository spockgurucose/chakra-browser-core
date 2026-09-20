/* Copyright (c) 2024 The Brave Authors. All rights reserved.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at https://mozilla.org/MPL/2.0/. */

#include "brave/browser/ui/webui/chakra_kg/chakra_kg_ui.h"

#include <string>

#include "brave/browser/resources/chakra_kg/grit/chakra_kg_resources.h"
#include "brave/components/constants/webui_url_constants.h"
#include "chrome/browser/profiles/profile.h"
#include "content/public/browser/web_contents.h"
#include "content/public/browser/web_ui_data_source.h"
#include "content/public/common/url_constants.h"
#include "services/network/public/mojom/content_security_policy.mojom.h"
#include "url/gurl.h"

namespace {

// Returns the host of the URL being navigated to so each alias (kg, knowledge,
// knowledge-graph, context, context-hub) registers its own data source.
std::string GetNavigationHost(content::WebUI* web_ui) {
  const GURL& url = web_ui->GetWebContents()->GetURL();
  std::string host(url.host());
  return host.empty() ? std::string(kChakraKGHost) : host;
}

}  // namespace

ChakraKGUI::ChakraKGUI(content::WebUI* web_ui)
    : TopChromeWebUIController(web_ui),
      profile_(Profile::FromWebUI(web_ui)) {
  const std::string source_host = GetNavigationHost(web_ui);
  content::WebUIDataSource* source = content::WebUIDataSource::CreateAndAdd(
      web_ui->GetWebContents()->GetBrowserContext(), source_host);

  source->AddResourcePath("", IDR_CHAKRA_KG_HTML);

  // Allow connecting to bridge-server for graph data (api/graph-data endpoint)
  source->OverrideContentSecurityPolicy(
      network::mojom::CSPDirectiveName::ConnectSrc,
      "connect-src 'self' http://localhost:9223;");

  // Sigma.js uses innerHTML internally
  source->DisableTrustedTypesCSP();
}

ChakraKGUI::~ChakraKGUI() = default;

ChakraKGUIConfig::ChakraKGUIConfig(std::string_view host)
    : DefaultTopChromeWebUIConfig(content::kChromeUIScheme, host) {}

bool ChakraKGUIConfig::IsWebUIEnabled(
    content::BrowserContext* browser_context) {
  return true;
}

WEB_UI_CONTROLLER_TYPE_IMPL(ChakraKGUI)
