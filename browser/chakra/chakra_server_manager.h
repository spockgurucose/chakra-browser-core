/* Copyright (c) 2024 The Brave Authors. All rights reserved.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at https://mozilla.org/MPL/2.0/. */

#ifndef BRAVE_BROWSER_CHAKRA_CHAKRA_SERVER_MANAGER_H_
#define BRAVE_BROWSER_CHAKRA_CHAKRA_SERVER_MANAGER_H_

#include <memory>

#include "base/files/file_path.h"
#include "base/memory/weak_ptr.h"
#include "base/process/process.h"
#include "base/sequence_checker.h"

namespace chakra {

// Manages the lifecycle of Chakra backend servers:
// - Bridge Server (port 9223): SSE chat + CDP automation
// - PTY Server (port 7681): WebSocket terminal
//
// These servers are started automatically during browser initialization
// and stopped during browser shutdown.
class ChakraServerManager {
 public:
  ChakraServerManager();
  ChakraServerManager(const ChakraServerManager&) = delete;
  ChakraServerManager& operator=(const ChakraServerManager&) = delete;
  ~ChakraServerManager();

  // Start all Chakra servers. Called during browser initialization.
  void StartServers();

  // Stop all Chakra servers. Called during browser shutdown.
  void StopServers();

  // Check if servers are running
  bool IsBridgeServerRunning() const;
  bool IsPtyServerRunning() const;

  // Restart a specific server if it crashed
  void RestartBridgeServerIfNeeded();
  void RestartPtyServerIfNeeded();

 private:
  // Launch a Node.js server script
  base::Process LaunchNodeServer(const base::FilePath& script_path,
                                 const std::string& server_name);

  // Check if a port is already in use
  bool IsPortInUse(int port) const;

  // Server processes
  base::Process bridge_server_process_;
  base::Process pty_server_process_;

  // Server script paths
  base::FilePath bridge_server_script_;
  base::FilePath pty_server_script_;

  SEQUENCE_CHECKER(sequence_checker_);
  base::WeakPtrFactory<ChakraServerManager> weak_ptr_factory_{this};
};

}  // namespace chakra

#endif  // BRAVE_BROWSER_CHAKRA_CHAKRA_SERVER_MANAGER_H_
