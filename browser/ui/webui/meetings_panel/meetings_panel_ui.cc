/* Copyright (c) 2024 The Brave Authors. All rights reserved.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at https://mozilla.org/MPL/2.0/. */

#include "brave/browser/ui/webui/meetings_panel/meetings_panel_ui.h"

#include "brave/browser/resources/meetings_panel/grit/meetings_panel_resources.h"
#include "brave/browser/resources/meetings_panel/grit/meetings_panel_resources_map.h"
#include "brave/components/constants/webui_url_constants.h"
#include "chrome/browser/profiles/profile.h"
#include "content/public/browser/web_contents.h"
#include "content/public/browser/web_ui_data_source.h"
#include "content/public/common/url_constants.h"
#include "services/network/public/mojom/content_security_policy.mojom.h"

MeetingsPanelUI::MeetingsPanelUI(content::WebUI* web_ui)
    : TopChromeWebUIController(web_ui),
      profile_(Profile::FromWebUI(web_ui)) {
  content::WebUIDataSource* source = content::WebUIDataSource::CreateAndAdd(
      web_ui->GetWebContents()->GetBrowserContext(), kMeetingsPanelHost);

  // Add all resources from the grit map
  source->AddResourcePath("", IDR_MEETINGS_PANEL_HTML);
  source->AddResourcePath("meetings_panel.css", IDR_MEETINGS_PANEL_CSS);
  source->AddResourcePath("meetings_panel.js", IDR_MEETINGS_PANEL_JS);

  // CSP for HTTP and SSE connections to bridge server (localhost:9223)
  source->OverrideContentSecurityPolicy(
      network::mojom::CSPDirectiveName::ConnectSrc,
      "connect-src 'self' "
      "http://localhost:9223 https://localhost:9223;");

  // Allow inline styles for dynamic styling
  source->OverrideContentSecurityPolicy(
      network::mojom::CSPDirectiveName::StyleSrc,
      "style-src 'self' 'unsafe-inline';");

  // Disable Trusted Types requirement for this WebUI
  source->DisableTrustedTypesCSP();
}

MeetingsPanelUI::~MeetingsPanelUI() = default;

bool MeetingsPanelUIConfig::IsWebUIEnabled(
    content::BrowserContext* browser_context) {
  // Always enabled - Meetings is a core feature of Chakra
  return true;
}

MeetingsPanelUIConfig::MeetingsPanelUIConfig()
    : DefaultTopChromeWebUIConfig(content::kChromeUIScheme,
                                  kMeetingsPanelHost) {}

WEB_UI_CONTROLLER_TYPE_IMPL(MeetingsPanelUI)
