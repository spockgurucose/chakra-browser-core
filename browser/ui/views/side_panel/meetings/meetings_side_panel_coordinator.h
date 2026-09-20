/* Copyright (c) 2024 The Brave Authors. All rights reserved.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at http://mozilla.org/MPL/2.0/. */

#ifndef BRAVE_BROWSER_UI_VIEWS_SIDE_PANEL_MEETINGS_MEETINGS_SIDE_PANEL_COORDINATOR_H_
#define BRAVE_BROWSER_UI_VIEWS_SIDE_PANEL_MEETINGS_MEETINGS_SIDE_PANEL_COORDINATOR_H_

#include <memory>

#include "base/scoped_observation.h"
#include "ui/views/view.h"
#include "ui/views/view_observer.h"

class BrowserWindowInterface;
class MeetingsPanelUI;
class Profile;
class SidePanelEntryScope;
class SidePanelRegistry;
class SidePanelWebUIView;

template <typename T>
class WebUIContentsWrapperT;

namespace sidebar {
class SidebarController;
}  // namespace sidebar

// Coordinator for the Meetings side panel (meeting transcription interface).
// Manages the lifecycle of the Meetings WebUI view in the side panel.
class MeetingsSidePanelCoordinator : public views::ViewObserver {
 public:
  MeetingsSidePanelCoordinator(BrowserWindowInterface* browser,
                               sidebar::SidebarController* sidebar_controller,
                               Profile* profile);
  MeetingsSidePanelCoordinator(const MeetingsSidePanelCoordinator&) = delete;
  MeetingsSidePanelCoordinator& operator=(
      const MeetingsSidePanelCoordinator&) = delete;
  ~MeetingsSidePanelCoordinator() override;

  void CreateAndRegisterEntry(SidePanelRegistry* global_registry);

  // views::ViewObserver:
  void OnViewIsDeleting(views::View* view) override;

 private:
  std::unique_ptr<views::View> CreateWebView(SidePanelEntryScope& scope);

  raw_ptr<BrowserWindowInterface> browser_;
  raw_ptr<sidebar::SidebarController> sidebar_controller_;
  raw_ptr<Profile> profile_;

  std::unique_ptr<WebUIContentsWrapperT<MeetingsPanelUI>> contents_wrapper_;
  raw_ptr<SidePanelWebUIView> side_panel_web_view_ = nullptr;

  base::ScopedObservation<views::View, views::ViewObserver> view_observation_{
      this};
};

#endif  // BRAVE_BROWSER_UI_VIEWS_SIDE_PANEL_MEETINGS_MEETINGS_SIDE_PANEL_COORDINATOR_H_
