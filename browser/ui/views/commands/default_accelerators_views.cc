// Copyright (c) 2023 The Brave Authors. All rights reserved.
// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this file,
// You can obtain one at https://mozilla.org/MPL/2.0/.

#include <algorithm>
#include <utility>

#include "base/containers/flat_set.h"
#include "base/logging.h"
#include "brave/app/brave_command_ids.h"
#include "brave/browser/ui/commands/accelerator_service.h"
#include "brave/browser/ui/commands/default_accelerators.h"
#include "chrome/browser/ui/accelerator_table.h"
#include "ui/base/accelerators/accelerator.h"

#if BUILDFLAG(IS_MAC)
#include "brave/browser/ui/views/commands/default_accelerators_mac.h"
#endif  // BUILDFLAG(IS_MAC)

namespace commands {

std::pair<AcceleratorPrefManager::Accelerators, base::flat_set<ui::Accelerator>>
GetDefaultAccelerators() {
  LOG(INFO) << "[CHAKRA DEBUG] GetDefaultAccelerators() called";
  std::pair<AcceleratorPrefManager::Accelerators,
            base::flat_set<ui::Accelerator>>
      result;
  auto& [defaults, system_commands] = result;

  auto accelerator_list = GetAcceleratorList();
  LOG(INFO) << "[CHAKRA DEBUG] GetAcceleratorList() returned " << accelerator_list.size() << " accelerators";

  // Check for our Chakra accelerator
  for (const auto& mapping : accelerator_list) {
    if (mapping.command_id == IDC_TOGGLE_CHAKRA_PANEL) {
      LOG(INFO) << "[CHAKRA DEBUG] Found IDC_TOGGLE_CHAKRA_PANEL in accelerator list!";
    }
  }

  auto add_to_accelerators = [&defaults](const AcceleratorMapping& mapping) {
    defaults[mapping.command_id].push_back(
        ui::Accelerator(mapping.keycode, mapping.modifiers));
  };

  std::ranges::for_each(accelerator_list, add_to_accelerators);
#if BUILDFLAG(IS_MAC)
  // TODO(sko) These accelerators should be flagged as system_commands unless we
  // can modify the OS settings. See the comment in default_accelerator_mac.h
  auto global_accelerators = GetGlobalAccelerators();
  LOG(INFO) << "[CHAKRA DEBUG] GetGlobalAccelerators() returned " << global_accelerators.size() << " accelerators";
  std::ranges::for_each(global_accelerators, add_to_accelerators);
  std::ranges::for_each(global_accelerators,
                        [&system_commands](const AcceleratorMapping& mapping) {
                          system_commands.insert(ui::Accelerator(
                              mapping.keycode, mapping.modifiers));
                        });
#endif  // BUILDFLAG(IS_MAC)
  LOG(INFO) << "[CHAKRA DEBUG] GetDefaultAccelerators() returning " << defaults.size() << " commands";
  // Check if Chakra command is present
  if (defaults.find(IDC_TOGGLE_CHAKRA_PANEL) != defaults.end()) {
    LOG(INFO) << "[CHAKRA DEBUG] IDC_TOGGLE_CHAKRA_PANEL IS in defaults with " << defaults[IDC_TOGGLE_CHAKRA_PANEL].size() << " accelerator(s)";
  } else {
    LOG(INFO) << "[CHAKRA DEBUG] IDC_TOGGLE_CHAKRA_PANEL NOT in defaults!";
  }
  return result;
}

}  // namespace commands
