/* Copyright (c) 2025 The Chakra Authors. All rights reserved.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at https://mozilla.org/MPL/2.0/. */

#include "brave/browser/brave_shell_integration.h"

// Keep Brave's default-browser worker, and always show the Chakra wheel icon.
#define DefaultBrowserWorker BraveDefaultBrowserWorker
#define dark_mode(...) false
#include <chrome/browser/ui/startup/default_browser_prompt/default_browser_infobar_delegate.cc>
#undef dark_mode
#undef DefaultBrowserWorker
