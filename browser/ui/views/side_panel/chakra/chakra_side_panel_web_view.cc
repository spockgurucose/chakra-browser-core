/* Copyright (c) 2024 The Brave Authors. All rights reserved.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at https://mozilla.org/MPL/2.0/. */

#include "brave/browser/ui/views/side_panel/chakra/chakra_side_panel_web_view.h"

#include "base/check.h"
#include "base/functional/bind.h"
#include "brave/browser/ui/webui/chakra_panel/chakra_panel_ui.h"
#include "brave/components/constants/webui_url_constants.h"
#include "chrome/browser/profiles/profile.h"
#include "chrome/browser/ui/views/side_panel/side_panel_web_ui_view.h"
#include "components/grit/brave_components_strings.h"
#include "ui/base/metadata/metadata_impl_macros.h"
#include "ui/views/widget/widget.h"
#include "url/gurl.h"

using SidePanelWebUIViewT_ChakraPanelUI = SidePanelWebUIViewT<ChakraPanelUI>;
BEGIN_TEMPLATE_METADATA(SidePanelWebUIViewT_ChakraPanelUI, SidePanelWebUIViewT)
END_METADATA

// static
std::unique_ptr<views::View> ChakraSidePanelWebView::CreateView(
    Profile* profile,
    SidePanelEntryScope& scope) {
  CHECK(profile);

  auto web_view = std::make_unique<ChakraSidePanelWebView>(
      scope, std::make_unique<WebUIContentsWrapperT<ChakraPanelUI>>(
                 GURL(kChakraPanelURL),
                 profile, IDS_SIDEBAR_CHAKRA_ITEM_TITLE,
                 /*esc_closes_ui=*/false));
  web_view->ShowUI();
  return web_view;
}

ChakraSidePanelWebView::ChakraSidePanelWebView(
    SidePanelEntryScope& scope,
    std::unique_ptr<WebUIContentsWrapperT<ChakraPanelUI>> contents_wrapper)
    : SidePanelWebUIViewT<ChakraPanelUI>(
          scope,
          base::BindRepeating(&ChakraSidePanelWebView::OnShow,
                              base::Unretained(this)),
          base::RepeatingClosure(),
          std::move(contents_wrapper)) {}

ChakraSidePanelWebView::~ChakraSidePanelWebView() = default;

void ChakraSidePanelWebView::OnShow() {
  if (!should_focus_) {
    return;
  }

  if (IsFocusable()) {
    auto* widget = GetWidget();
    CHECK(widget);
    widget->GetFocusManager()->ClearFocus();
    RequestFocus();
    should_focus_ = false;
  }
}
