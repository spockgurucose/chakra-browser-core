/* Copyright (c) 2019 The Brave Authors. All rights reserved.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at http://mozilla.org/MPL/2.0/. */

#ifndef BRAVE_COMPONENTS_CONSTANTS_WEBUI_URL_CONSTANTS_H_
#define BRAVE_COMPONENTS_CONSTANTS_WEBUI_URL_CONSTANTS_H_

#include <string_view>

#include "base/containers/fixed_flat_set.h"
#include "brave/components/ai_chat/core/common/buildflags/buildflags.h"
#include "build/build_config.h"

inline constexpr char kBraveAccountHost[] = "account";
inline constexpr char kBraveAccountURL[] = "chrome://account/";
inline constexpr char kAdblockHost[] = "adblock";
inline constexpr char kAdblockInternalsHost[] = "adblock-internals";
inline constexpr char kAdblockJS[] = "brave_adblock.js";
inline constexpr char kSkusInternalsHost[] = "skus-internals";
inline constexpr char kAdsInternalsHost[] = "ads-internals";
inline constexpr char kNewTabTakeoverHost[] = "new-tab-takeover";
inline constexpr char kWebcompatReporterHost[] = "webcompat";
inline constexpr char kRewardsPageHost[] = "rewards";
inline constexpr char kRewardsPageURL[] = "chrome://rewards/";
inline constexpr char kRewardsPageTopHost[] = "rewards.top-chrome";
inline constexpr char kRewardsPageTopURL[] = "chrome://rewards.top-chrome";
inline constexpr char kRewardsInternalsHost[] = "rewards-internals";
inline constexpr char kWelcomeHost[] = "welcome";
inline constexpr char kWelcomeURL[] = "chrome://welcome/";
inline constexpr char kWelcomeJS[] = "brave_welcome.js";
inline constexpr char kBraveNewTabJS[] = "brave_new_tab.js";
inline constexpr char kBraveNewsInternalsHost[] = "news-internals";
inline constexpr char kBraveUIAdblockURL[] = "chrome://adblock/";
inline constexpr char kBraveUIWebcompatReporterURL[] = "chrome://webcompat/";
inline constexpr char kBraveUIWalletURL[] = "chrome://wallet/";
inline constexpr char kBraveUIWalletOnboardingURL[] =
    "chakra://wallet/crypto/onboarding";
inline constexpr char kBraveUIWalletAccountCreationURL[] =
    "chakra://wallet/crypto/accounts/add-account/create/";
inline constexpr char kBraveUIWalletPanelURL[] =
    "chrome://wallet-panel.top-chrome/";
inline constexpr char kWalletPanelHost[] = "wallet-panel.top-chrome";
inline constexpr char kVPNPanelURL[] =
    "chrome-untrusted://vpn-panel.top-chrome/";
inline constexpr char kVPNPanelHost[] = "vpn-panel.top-chrome";
inline constexpr char kBraveUIWalletPageURL[] = "chrome://wallet/";
inline constexpr char kWalletPageHost[] = "wallet";
inline constexpr char kExtensionSettingsURL[] = "chakra://settings/extensions";
inline constexpr char kWalletSettingsURL[] = "chakra://settings/wallet";
inline constexpr char kBraveSyncPath[] = "braveSync";
inline constexpr char kBraveSyncSetupPath[] = "braveSync/setup";
inline constexpr char kTorInternalsHost[] = "tor-internals";
inline constexpr char kUntrustedLedgerHost[] = "ledger-bridge";
inline constexpr char kUntrustedLedgerURL[] =
    "chrome-untrusted://ledger-bridge/";
inline constexpr char kUntrustedNftHost[] = "nft-display";
inline constexpr char kUntrustedNftURL[] = "chrome-untrusted://nft-display/";
inline constexpr char kUntrustedLineChartHost[] = "line-chart-display";
inline constexpr char kUntrustedLineChartURL[] =
    "chrome-untrusted://line-chart-display/";
inline constexpr char kUntrustedMarketHost[] = "market-display";
inline constexpr char kUntrustedMarketURL[] =
    "chrome-untrusted://market-display/";
inline constexpr char kUntrustedTrezorHost[] = "trezor-bridge";
inline constexpr char kUntrustedTrezorURL[] =
    "chrome-untrusted://trezor-bridge/";
inline constexpr char kShieldsPanelURL[] = "chrome://brave-shields.top-chrome";
inline constexpr char kShieldsPanelHost[] = "brave-shields.top-chrome";
inline constexpr char kCookieListOptInHost[] = "cookie-list-opt-in.top-chrome";
inline constexpr char kCookieListOptInURL[] =
    "chrome://cookie-list-opt-in.top-chrome";
inline constexpr char kContentFiltersPath[] = "shields/filters";
inline constexpr char kPlaylistHost[] = "playlist";
inline constexpr char kPlaylistURL[] = "chrome-untrusted://playlist/";
inline constexpr char kPlaylistPlayerHost[] = "playlist-player";
inline constexpr char kPlaylistPlayerURL[] =
    "chrome-untrusted://playlist-player/";
inline constexpr char kSpeedreaderPanelURL[] =
    "chrome://brave-speedreader.top-chrome";
inline constexpr char kSpeedreaderPanelHost[] = "brave-speedreader.top-chrome";
inline constexpr char kShortcutsURL[] = "chrome://settings/system/shortcuts";
inline constexpr char kAIChatUIURL[] = "chrome://chakra-ai/";
inline constexpr char kAIChatUIHost[] = "chakra-ai";
inline constexpr char kAIChatSettingsURL[] = "chakra://settings/chakra-ai/";
inline constexpr char kAIChatUntrustedConversationUIURL[] =
    "chrome-untrusted://chakra-ai-conversation-entries/";
inline constexpr char kAIChatUntrustedConversationUIHost[] =
    "chakra-ai-conversation-entries";
inline constexpr char kBraveGettingStartedURL[] = "chrome://getting-started/";
inline constexpr char kBraveGettingStartedHost[] = "getting-started";
inline constexpr char kRewriterUIURL[] = "chrome://rewriter/";
inline constexpr char kRewriterUIHost[] = "rewriter";

// Chakra Panel - unified interface with Chat + Terminal
inline constexpr char kChakraPanelHost[] = "chakra";
inline constexpr char kChakraPanelURL[] = "chrome://chakra/";

// Meetings Panel - meeting transcription and intelligence
inline constexpr char kMeetingsPanelHost[] = "meetings";
inline constexpr char kMeetingsPanelURL[] = "chrome://meetings/";

// Knowledge Graph — accessible as chakra://kg and all aliases below
inline constexpr char kChakraKGHost[] = "kg";
inline constexpr char kChakraKGURL[] = "chrome://kg/";
inline constexpr char kChakraKnowledgeHost[] = "knowledge";
inline constexpr char kChakraKnowledgeGraphHost[] = "knowledge-graph";
inline constexpr char kChakraContextHost[] = "context";
inline constexpr char kChakraContextHubHost[] = "context-hub";

// Chakra Terminal (legacy) - embedded Claude Code terminal
// TODO: Remove after migration to unified chrome://chakra/
inline constexpr char kChakraTerminalHost[] = "terminal";
inline constexpr char kChakraTerminalURL[] = "chrome://terminal/";

inline constexpr char16_t kTransactionSimulationLearnMoreURL[] =
    u"https://github.com/brave/brave-browser/wiki/Transaction-Simulation";

inline constexpr char kNTPNewTabTakeoverRichMediaUrl[] =
    "chrome-untrusted://new-tab-takeover/";

inline constexpr char kBraveUINewTabURL[] = "chrome://newtab/";

inline constexpr char kBraveUINewTabTakeoverURL[] =
    "chrome://new-tab-takeover/";

// Hosts that are allowed to be installed as PWAs, which is usually
// a blocked action for WebUIs. In Chromium, the "password-manager" host
// is already allowed.
inline constexpr auto kInstallablePWAWebUIHosts =
#if BUILDFLAG(ENABLE_AI_CHAT)
    base::MakeFixedFlatSet<std::string_view>({kAIChatUIHost});
#else
    base::fixed_flat_set<std::string_view, 0>{};
#endif

#endif  // BRAVE_COMPONENTS_CONSTANTS_WEBUI_URL_CONSTANTS_H_
