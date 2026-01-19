// Copyright (c) 2025 The Brave Authors. All rights reserved.
// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this file,
// you can obtain one at http://mozilla.org/MPL/2.0/.

#include "brave/browser/ui/views/frame/layout/brave_browser_view_tabbed_layout_impl.h"

#include <algorithm>
#include <limits>
#include <utility>

#include "base/check.h"
#include "base/check_is_test.h"
#include "brave/browser/ui/views/frame/brave_browser_view.h"
#include "brave/browser/ui/views/frame/brave_contents_view_util.h"
#include "brave/browser/ui/views/sidebar/sidebar_container_view.h"
#include "brave/browser/ui/views/tabs/vertical_tab_utils.h"
#include "chrome/browser/profiles/profile.h"
#include "chrome/browser/ui/browser.h"
#include "chrome/browser/ui/browser_window/public/browser_window_features.h"
#include "chrome/browser/ui/exclusive_access/exclusive_access_manager.h"
#include "chrome/browser/ui/exclusive_access/fullscreen_controller.h"
#include "chrome/browser/ui/tabs/features.h"
#include "chrome/browser/ui/views/bookmarks/bookmark_bar_view.h"
#include "chrome/browser/ui/views/frame/browser_view.h"
#include "chrome/browser/ui/views/frame/layout/browser_view_layout_delegate.h"
#include "chrome/browser/ui/views/infobars/infobar_container_view.h"
#include "chrome/browser/ui/views/side_panel/side_panel_ui.h"
#include "components/bookmarks/common/bookmark_pref_names.h"
#include "ui/views/border.h"
#include "ui/views/view_class_properties.h"

namespace {

constexpr int kSidebarSeparatorWidth = 1;
constexpr int kSidebarSeparatorMargin = 4;

}  // namespace

BraveBrowserViewTabbedLayoutImpl::BraveBrowserViewTabbedLayoutImpl(
    std::unique_ptr<BrowserViewLayoutDelegate> delegate,
    Browser* browser,
    BrowserViewLayoutViews views)
    : BrowserViewTabbedLayoutImpl(std::move(delegate),
                                  browser,
                                  std::move(views)) {
}

BraveBrowserViewTabbedLayoutImpl::~BraveBrowserViewTabbedLayoutImpl() = default;

int BraveBrowserViewTabbedLayoutImpl::GetIdealSideBarWidth() const {
  if (!views().sidebar_container) {
    return 0;
  }

  return GetIdealSideBarWidth(views().contents_container->width() +
                              GetContentsMargins().width() +
                              views().sidebar_container->width());
}

int BraveBrowserViewTabbedLayoutImpl::GetIdealSideBarWidth(
    int available_width) const {
  if (!views().sidebar_container) {
    return 0;
  }

  int sidebar_width = views().sidebar_container->GetPreferredSize().width();

  // The sidebar can take up the entire space for fullscreen.
  if (sidebar_width == std::numeric_limits<int>::max()) {
    return available_width;
  }

  // The sidebar should take up no more than 80% of the content area.
  return std::min<int>(available_width * 0.8, sidebar_width);
}

gfx::Size BraveBrowserViewTabbedLayoutImpl::GetMinimumSize(
    const views::View* host) const {
  // Start with the parent's minimum size calculation
  gfx::Size min_size = BrowserViewTabbedLayoutImpl::GetMinimumSize(host);

  // Add sidebar width if present
  if (views().sidebar_container &&
      views().sidebar_container->IsSidebarVisible()) {
    const int sidebar_min_width =
        views().sidebar_container->GetMinimumSize().width();
    min_size.set_width(min_size.width() + sidebar_min_width);
  }

  return min_size;
}

BrowserViewTabbedLayoutImpl::ProposedLayout
BraveBrowserViewTabbedLayoutImpl::CalculateProposedLayout(
    const BrowserLayoutParams& params) const {
  // 1. Get the base layout from parent class
  ProposedLayout layout =
      BrowserViewTabbedLayoutImpl::CalculateProposedLayout(params);

  // 2. Handle vertical tab strip - skip horizontal tabstrip layout if needed
  if (ShouldShowVerticalTabs()) {
    // Hide horizontal tabstrip if vertical tabs are shown
    if (const auto* tabstrip_layout =
            layout.GetLayoutFor(views().horizontal_tab_strip_region_view)) {
      const_cast<ProposedLayout*>(tabstrip_layout)->visibility = false;
    }
  }

  // 3. Handle sidebar and adjust contents container bounds
  const auto* contents_layout_const =
      layout.GetLayoutFor(views().contents_container);
  if (contents_layout_const && views().sidebar_container) {
    gfx::Rect contents_bounds = contents_layout_const->bounds;
    const_cast<BraveBrowserViewTabbedLayoutImpl*>(this)->LayoutSideBar(
        contents_bounds);
    const_cast<ProposedLayout*>(contents_layout_const)->bounds =
        contents_bounds;
  }

  // 4. Handle contents background
  if (views().contents_background && contents_layout_const) {
    layout.AddChild(views().contents_background, contents_layout_const->bounds);
  }

  // 5. Handle vertical tab strip insets for contents container
  if (contents_layout_const && views().vertical_tab_strip_host &&
      ShouldShowVerticalTabs()) {
    // Both vertical tab impls should not be enabled together.
    CHECK(!tabs::IsVerticalTabsFeatureEnabled());
    gfx::Insets insets = GetInsetsConsideringVerticalTabHost();
    const_cast<ProposedLayout*>(contents_layout_const)->bounds.Inset(insets);
  }

  // 6. Update contents container insets (margins)
  if (contents_layout_const) {
    const_cast<BraveBrowserViewTabbedLayoutImpl*>(this)
        ->UpdateContentsContainerInsets(layout);
  }

  return layout;
}

gfx::Rect BraveBrowserViewTabbedLayoutImpl::CalculateTopContainerLayout(
    ProposedLayout& layout,
    BrowserLayoutParams params,
    bool needs_exclusion) const {
  // 1. Get base layout from parent
  gfx::Rect bounds = BrowserViewTabbedLayoutImpl::CalculateTopContainerLayout(
      layout, params, needs_exclusion);

  // 2. Adjust bookmark bar layout if vertical tabs are shown
  if (const_cast<BraveBrowserViewTabbedLayoutImpl*>(this)
          ->ShouldPushBookmarkBarForVerticalTabs()) {
    const auto* bookmark_layout = layout.GetLayoutFor(views().bookmark_bar);
    if (bookmark_layout && bookmark_layout->visibility.value_or(true)) {
      gfx::Insets insets = GetInsetsConsideringVerticalTabHost();
      insets.set_bottom(0);
      const_cast<ProposedLayout*>(bookmark_layout)->bounds.Inset(insets);
    }
  }

  // 3. Adjust infobar layout if vertical tabs are shown
  if (views().vertical_tab_strip_host && delegate().IsInfobarVisible()) {
    const auto* infobar_layout = layout.GetLayoutFor(views().infobar_container);
    if (infobar_layout && infobar_layout->visibility.value_or(true)) {
      gfx::Insets insets = GetInsetsConsideringVerticalTabHost();
      insets.set_bottom(0);
      const_cast<ProposedLayout*>(infobar_layout)->bounds.Inset(insets);
    }
  }

  return bounds;
}

void BraveBrowserViewTabbedLayoutImpl::DoPostLayoutVisualAdjustments(
    const BrowserLayoutParams& params) {
  BrowserViewTabbedLayoutImpl::DoPostLayoutVisualAdjustments(params);

  // Layout vertical tabs after the main layout is applied
  LayoutVerticalTabs();
}

void BraveBrowserViewTabbedLayoutImpl::LayoutVerticalTabs() {
  if (!views().vertical_tab_strip_host) {
    return;
  }

  if (!browser() || !tabs::utils::ShouldShowBraveVerticalTabs(browser())) {
    views().vertical_tab_strip_host->SetBorder(nullptr);
    views().vertical_tab_strip_host->SetBoundsRect({});
    return;
  }

  auto get_vertical_tabs_top = [&]() {
    if (ShouldPushBookmarkBarForVerticalTabs()) {
      return views().bookmark_bar->y();
    }
    if (delegate().IsInfobarVisible()) {
      return views().infobar_container->y();
    }
    return views().top_container->bounds().bottom() -
           GetContentsMargins().top();
  };

  gfx::Rect vertical_tab_strip_bounds = views().browser_view->GetLocalBounds();
  vertical_tab_strip_bounds.SetVerticalBounds(get_vertical_tabs_top(),
                                              views().browser_view->height());
  gfx::Insets insets;
#if !BUILDFLAG(IS_LINUX)
  // When the bookmark bar is adjacent to the tabstrip, the separator between
  // the bookmark bar and the content area will also be adjacent, instead of
  // above. In order to avoid tabstrip position changes when switching to a
  // different tab, add some spacing as if the separator were above and
  // invisible.
  if (views().top_container_separator &&
      ShouldPushBookmarkBarForVerticalTabs()) {
    insets.set_top(
        views().top_container_separator->GetPreferredSize().height());
  }
#endif  // BUILDFLAG(IS_LINUX)

#if BUILDFLAG(IS_MAC)
  insets = AddVerticalTabFrameBorderInsets(insets);
#endif

  if (insets.IsEmpty()) {
    views().vertical_tab_strip_host->SetBorder(nullptr);
  } else {
    views().vertical_tab_strip_host->SetBorder(
        views::CreateEmptyBorder(insets));
  }

  const auto width =
      views().vertical_tab_strip_host->GetPreferredSize().width() +
      insets.width();
  if (browser() && tabs::utils::IsVerticalTabOnRight(browser())) {
    vertical_tab_strip_bounds.set_x(vertical_tab_strip_bounds.right() - width);
  }
  vertical_tab_strip_bounds.set_width(width);
  views().vertical_tab_strip_host->SetBoundsRect(vertical_tab_strip_bounds);
}

void BraveBrowserViewTabbedLayoutImpl::LayoutSideBar(
    gfx::Rect& contents_bounds) {
  if (!views().sidebar_container) {
    return;
  }

  gfx::Rect sidebar_bounds = contents_bounds;
  sidebar_bounds.set_width(GetIdealSideBarWidth(contents_bounds.width()));

  contents_bounds.set_width(contents_bounds.width() - sidebar_bounds.width());

#if BUILDFLAG(IS_MAC)
  // On Mac, setting an empty rect for the contents web view could cause a crash
  // in `StatusBubbleViews`. As the `StatusBubbleViews` width is one third of
  // the base view, set 3 here so that `StatusBubbleViews` can have a width of
  // at least 1.
  if (contents_bounds.width() <= 0) {
    contents_bounds.set_width(3);
  }
#endif

  gfx::Rect separator_bounds;
  const bool on_left = views().sidebar_container->sidebar_on_left();
  if (on_left) {
    contents_bounds.set_x(contents_bounds.x() + sidebar_bounds.width());

    // When vertical tabs and the sidebar are adjacent, add a separator between
    // them.
    if (browser() && tabs::utils::ShouldShowBraveVerticalTabs(browser()) &&
        views().sidebar_separator && !sidebar_bounds.IsEmpty()) {
      separator_bounds = sidebar_bounds;
      separator_bounds.set_width(kSidebarSeparatorWidth);
      separator_bounds.Inset(gfx::Insets::VH(kSidebarSeparatorMargin, 0));

      // Move sidebar and content over to make room for the separator.
      sidebar_bounds.set_x(sidebar_bounds.x() + kSidebarSeparatorWidth);
      contents_bounds.Inset(gfx::Insets::TLBR(0, kSidebarSeparatorWidth, 0, 0));
    }
  } else {
    sidebar_bounds.set_x(contents_bounds.right());
  }

  gfx::Insets panel_margins = GetContentsMargins();
  if (browser() &&
      BraveBrowserView::ShouldUseBraveWebViewRoundedCornersForContents(
          browser())) {
    // In rounded mode, there is already a gap between the sidebar and the main
    // contents view, so we only remove from the margin from that side (we need
    // to keep it between the sidebar controls and the sidebar content).
    if (on_left) {
      panel_margins.set_right(0);
    } else {
      panel_margins.set_left(0);
    }
  } else {
    // Side panel doesn't need margin as sidebar UI and contents container
    // will have margins if needed.
    panel_margins.set_left_right(0, 0);
  }
  views().sidebar_container->side_panel()->SetProperty(views::kMarginsKey,
                                                       panel_margins);

  views().sidebar_container->SetBoundsRect(
      views().browser_view->GetMirroredRect(sidebar_bounds));

  if (views().sidebar_separator) {
    if (separator_bounds.IsEmpty()) {
      views().sidebar_separator->SetVisible(false);
    } else {
      views().sidebar_separator->SetBoundsRect(
          views().browser_view->GetMirroredRect(separator_bounds));
      views().sidebar_separator->SetVisible(true);
    }
  }
}

gfx::Insets BraveBrowserViewTabbedLayoutImpl::GetContentsMargins() const {
  if (!browser() ||
      !BraveBrowserView::ShouldUseBraveWebViewRoundedCornersForContents(
          browser())) {
    return {};
  }

  if (IsFullscreenForTab()) {
    return {};
  }

  gfx::Insets margins(BraveContentsViewUtil::kMarginThickness);

  // If there is a visible view above the contents container, then there is no
  // need for a top margin.
  BrowserView* browser_view = static_cast<BrowserView*>(views().browser_view);
  if (browser_view->GetTabStripVisible() || browser_view->IsToolbarVisible() ||
      browser_view->IsBookmarkBarVisible() || delegate().IsInfobarVisible()) {
    margins.set_top(0);
  }

  return margins;
}

bool BraveBrowserViewTabbedLayoutImpl::IsFullscreenForBrowser() const {
  if (!browser()) {
    return false;
  }
  ExclusiveAccessManager* exclusive_access_manager =
      const_cast<Browser*>(browser())->GetFeatures().exclusive_access_manager();
  if (!exclusive_access_manager) {
    return false;
  }
  auto* fullscreen_controller =
      exclusive_access_manager->fullscreen_controller();
  return fullscreen_controller &&
         fullscreen_controller->IsFullscreenForBrowser();
}

bool BraveBrowserViewTabbedLayoutImpl::IsFullscreenForTab() const {
  if (!browser()) {
    return false;
  }
  ExclusiveAccessManager* exclusive_access_manager =
      const_cast<Browser*>(browser())->GetFeatures().exclusive_access_manager();
  if (!exclusive_access_manager) {
    return false;
  }
  auto* fullscreen_controller =
      exclusive_access_manager->fullscreen_controller();
  return fullscreen_controller &&
         fullscreen_controller->IsWindowFullscreenForTabOrPending();
}

bool BraveBrowserViewTabbedLayoutImpl::ShouldPushBookmarkBarForVerticalTabs() {
  CHECK(views().vertical_tab_strip_host)
      << "This method is used only when vertical tab strip host is set";

  // This can happen when bookmarks bar is visible on NTP. In this case
  // we should lay out vertical tab strip next to bookmarks bar so that
  // the tab strip doesn't move when changing the active tab.
  return views().bookmark_bar && browser() &&
         !browser()->profile()->GetPrefs()->GetBoolean(
             bookmarks::prefs::kShowBookmarkBar) &&
         delegate().IsBookmarkBarVisible();
}

gfx::Insets
BraveBrowserViewTabbedLayoutImpl::GetInsetsConsideringVerticalTabHost() const {
  CHECK(views().vertical_tab_strip_host)
      << "This method is used only when vertical tab strip host is set";
  gfx::Insets insets;
  if (browser() && tabs::utils::IsVerticalTabOnRight(browser())) {
    insets.set_right(
        views().vertical_tab_strip_host->GetPreferredSize().width());
  } else {
    insets.set_left(
        views().vertical_tab_strip_host->GetPreferredSize().width());
  }

#if BUILDFLAG(IS_MAC)
  insets = AddFrameBorderInsets(insets);
#endif

  return insets;
}

void BraveBrowserViewTabbedLayoutImpl::UpdateContentsContainerInsets(
    ProposedLayout& layout) {
  const auto* contents_layout_const =
      layout.GetLayoutFor(views().contents_container);
  if (!contents_layout_const) {
    return;
  }

  auto* contents_layout = const_cast<ProposedLayout*>(contents_layout_const);
  gfx::Rect contents_container_bounds = contents_layout->bounds;

  // Control contents's margin with sidebar & vertical tab state.
  gfx::Insets contents_margins = GetContentsMargins();

  // Don't need to have additional contents margin for rounded corners
  // in tab-initiated fullscreen. Web contents occupies whole screen.
  if (IsFullscreenForTab()) {
    contents_container_bounds.Inset(contents_margins);
    contents_layout->bounds = contents_container_bounds;
    return;
  }

  // In rounded corners mode, we need to include a little margin so we have
  // somewhere to draw the shadow.
  int contents_margin_for_rounded_corners =
      browser()
          ? BraveContentsViewUtil::GetRoundedCornersWebViewMargin(browser())
          : 0;

  // Due to vertical tab's padding(tabs::kMarginForVerticalTabContainers), we
  // can see some space between vertical tab and contents. However, If we don't
  // have margin from contents, vertical tab side contents shadow isn't visible.
  // So, having half of margin from vertical tab and half from contents.
  if (browser() && tabs::utils::ShouldShowBraveVerticalTabs(browser()) &&
      (views().vertical_tab_strip_host &&
       views().vertical_tab_strip_host->GetPreferredSize().width() != 0) &&
      !IsFullscreenForBrowser()) {
    const int margin_with_vertical_tab =
        browser()
            ? BraveBrowserView::ShouldUseBraveWebViewRoundedCornersForContents(
                  browser())
                  ? (tabs::kMarginForVerticalTabContainers / 2)
                  : 0
            : 0;
    if (browser() && tabs::utils::IsVerticalTabOnRight(browser())) {
      contents_margins.set_right(margin_with_vertical_tab);
    } else {
      contents_margins.set_left(margin_with_vertical_tab);
    }
  }

  // If side panel is shown, contents container should have margin
  // because panel doesn't have margin.
  if (browser() && browser()->GetFeatures().side_panel_ui()->GetCurrentEntryId(
                       SidePanelEntry::PanelType::kContent)) {
    contents_container_bounds.Inset(contents_margins);
    contents_layout->bounds = contents_container_bounds;
    return;
  }

  // If sidebar UI is not shown, contents container should have margin.
  if (!views().sidebar_container ||
      !views().sidebar_container->IsSidebarVisible()) {
    contents_container_bounds.Inset(contents_margins);
    contents_layout->bounds = contents_container_bounds;
    return;
  }

  // If sidebar UI is only shown, contents container should have margin
  // based on sidebar's position because sidebar UI itself has padding always.
  // If sidebar is shown in left-side, contents container doesn't need its
  // left margin.
  if (views().sidebar_container->sidebar_on_left()) {
    contents_margins.set_left(contents_margin_for_rounded_corners);
  } else {
    contents_margins.set_right(contents_margin_for_rounded_corners);
  }
  contents_container_bounds.Inset(contents_margins);
  contents_layout->bounds = contents_container_bounds;
}

bool BraveBrowserViewTabbedLayoutImpl::ShouldShowVerticalTabs() const {
  return browser() && tabs::utils::ShouldShowBraveVerticalTabs(browser()) &&
         views().vertical_tab_strip_host &&
         !tabs::IsVerticalTabsFeatureEnabled();
}

#if BUILDFLAG(IS_MAC)
gfx::Insets BraveBrowserViewTabbedLayoutImpl::AddFrameBorderInsets(
    const gfx::Insets& insets) const {
  // We need more care about frame border when vertical tab is visible.
  // Frame border is not drawn in fullscreen.
  BrowserView* browser_view = BrowserView::GetBrowserViewForBrowser(browser());
  if (!browser() || !tabs::utils::ShouldShowVerticalTabs(browser()) ||
      (browser_view && browser_view->IsFullscreen())) {
    return insets;
  }

  // Frame border is drawn on this 1px padding as we set insets to
  // contents container. Otherwise, frame border is drawn on the contents.
  // Why we need this? When vertical tab is floating, vertical tab widget
  // is moved by 1px from the border to prevent overlap with frame border.
  // If the frame border is drawn over the contents, vertical tab widget seems
  // like floating on the contents. See the screenshot at
  // https://github.com/brave/brave-browser/issues/51464. If we give this insets
  // to contents container, frame border is drawn over the background color. So,
  // floated vertical tab widget seems like attached to windows border.
  return insets + gfx::Insets::TLBR(0, 1, 1, 1);
}

gfx::Insets BraveBrowserViewTabbedLayoutImpl::AddVerticalTabFrameBorderInsets(
    const gfx::Insets& insets) const {
  BrowserView* browser_view = BrowserView::GetBrowserViewForBrowser(browser());
  if (!browser() || !tabs::utils::ShouldShowVerticalTabs(browser()) ||
      (browser_view && browser_view->IsFullscreen())) {
    return insets;
  }

  // For frame border drawn by OS. Vertical tabstrip's widget shouldn't cover
  // that line.
  gfx::Insets insets_for_frame_border;
  if (tabs::utils::IsVerticalTabOnRight(browser())) {
    insets_for_frame_border.set_right(1);
  } else {
    insets_for_frame_border.set_left(1);
  }
  insets_for_frame_border.set_bottom(1);

  return insets + insets_for_frame_border;
}
#endif
