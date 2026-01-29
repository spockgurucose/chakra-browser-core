/* Copyright (c) 2024 The Brave Authors. All rights reserved.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at https://mozilla.org/MPL/2.0/. */

#include "brave/browser/chakra/chakra_server_manager.h"

#include <optional>

#include "base/command_line.h"
#include "base/environment.h"
#include "base/files/file_path.h"
#include "base/files/file_util.h"
#include "base/logging.h"
#include "base/path_service.h"
#include "base/process/launch.h"
#include "base/strings/string_number_conversions.h"
#include "base/task/thread_pool.h"
#include "build/build_config.h"

#if BUILDFLAG(IS_POSIX)
#include <netinet/in.h>
#include <sys/socket.h>
#include <unistd.h>
#endif

namespace chakra {

namespace {

// Server ports
constexpr int kBridgeServerPort = 9223;
constexpr int kPtyServerPort = 7681;

// Get the path to the user's home directory
base::FilePath GetHomeDirectory() {
#if BUILDFLAG(IS_POSIX)
  const char* home = getenv("HOME");
  if (home) {
    return base::FilePath(home);
  }
#endif
  base::FilePath home_dir;
  base::PathService::Get(base::DIR_HOME, &home_dir);
  return home_dir;
}

// Find the Node.js executable
base::FilePath FindNodeExecutable() {
  // Common Node.js installation paths
  std::vector<base::FilePath> node_paths = {
    base::FilePath("/usr/local/bin/node"),
    base::FilePath("/usr/bin/node"),
    base::FilePath("/opt/homebrew/bin/node"),
    base::FilePath("/opt/local/bin/node"),
  };

  // Also check NVM installations
  base::FilePath home = GetHomeDirectory();
  if (!home.empty()) {
    // NVM default path
    node_paths.push_back(home.Append(".nvm/versions/node")
        .Append("v20.0.0/bin/node"));  // Common version
    node_paths.push_back(home.Append(".nvm/current/bin/node"));
    // fnm path
    node_paths.push_back(home.Append(".local/share/fnm/aliases/default/bin/node"));
  }

  for (const auto& path : node_paths) {
    if (base::PathExists(path)) {
      return path;
    }
  }

  // Try to find node in PATH using which
  return base::FilePath("node");
}

}  // namespace

ChakraServerManager::ChakraServerManager() {
  DCHECK_CALLED_ON_VALID_SEQUENCE(sequence_checker_);

  // Set up server script paths
  base::FilePath home = GetHomeDirectory();
  bridge_server_script_ = home.Append(".chakra/bridge-server/server.js");
  pty_server_script_ = home.Append(".chakra/pty-server/server.js");
}

ChakraServerManager::~ChakraServerManager() {
  DCHECK_CALLED_ON_VALID_SEQUENCE(sequence_checker_);
  StopServers();
}

void ChakraServerManager::StartServers() {
  DCHECK_CALLED_ON_VALID_SEQUENCE(sequence_checker_);

  LOG(INFO) << "Chakra: Starting backend servers...";

  // Start Bridge Server if not already running
  if (!IsPortInUse(kBridgeServerPort)) {
    if (base::PathExists(bridge_server_script_)) {
      bridge_server_process_ = LaunchNodeServer(bridge_server_script_,
                                                 "bridge-server");
      if (bridge_server_process_.IsValid()) {
        LOG(INFO) << "Chakra: Bridge server started (port " << kBridgeServerPort
                  << ", PID: " << bridge_server_process_.Pid() << ")";
      }
    } else {
      LOG(WARNING) << "Chakra: Bridge server script not found at "
                   << bridge_server_script_.value();
    }
  } else {
    LOG(INFO) << "Chakra: Bridge server already running on port "
              << kBridgeServerPort;
  }

  // Start PTY Server if not already running
  if (!IsPortInUse(kPtyServerPort)) {
    if (base::PathExists(pty_server_script_)) {
      pty_server_process_ = LaunchNodeServer(pty_server_script_, "pty-server");
      if (pty_server_process_.IsValid()) {
        LOG(INFO) << "Chakra: PTY server started (port " << kPtyServerPort
                  << ", PID: " << pty_server_process_.Pid() << ")";
      }
    } else {
      LOG(WARNING) << "Chakra: PTY server script not found at "
                   << pty_server_script_.value();
    }
  } else {
    LOG(INFO) << "Chakra: PTY server already running on port " << kPtyServerPort;
  }
}

void ChakraServerManager::StopServers() {
  DCHECK_CALLED_ON_VALID_SEQUENCE(sequence_checker_);

  LOG(INFO) << "Chakra: Stopping backend servers...";

  if (bridge_server_process_.IsValid()) {
    bridge_server_process_.Terminate(0, false);
    LOG(INFO) << "Chakra: Bridge server stopped";
  }

  if (pty_server_process_.IsValid()) {
    pty_server_process_.Terminate(0, false);
    LOG(INFO) << "Chakra: PTY server stopped";
  }
}

bool ChakraServerManager::IsBridgeServerRunning() const {
  DCHECK_CALLED_ON_VALID_SEQUENCE(sequence_checker_);
  return bridge_server_process_.IsValid() || IsPortInUse(kBridgeServerPort);
}

bool ChakraServerManager::IsPtyServerRunning() const {
  DCHECK_CALLED_ON_VALID_SEQUENCE(sequence_checker_);
  return pty_server_process_.IsValid() || IsPortInUse(kPtyServerPort);
}

void ChakraServerManager::RestartBridgeServerIfNeeded() {
  DCHECK_CALLED_ON_VALID_SEQUENCE(sequence_checker_);

  if (!IsBridgeServerRunning()) {
    LOG(INFO) << "Chakra: Restarting bridge server...";
    if (base::PathExists(bridge_server_script_)) {
      bridge_server_process_ = LaunchNodeServer(bridge_server_script_,
                                                 "bridge-server");
    }
  }
}

void ChakraServerManager::RestartPtyServerIfNeeded() {
  DCHECK_CALLED_ON_VALID_SEQUENCE(sequence_checker_);

  if (!IsPtyServerRunning()) {
    LOG(INFO) << "Chakra: Restarting PTY server...";
    if (base::PathExists(pty_server_script_)) {
      pty_server_process_ = LaunchNodeServer(pty_server_script_, "pty-server");
    }
  }
}

base::Process ChakraServerManager::LaunchNodeServer(
    const base::FilePath& script_path,
    const std::string& server_name) {
  DCHECK_CALLED_ON_VALID_SEQUENCE(sequence_checker_);

  base::FilePath node_path = FindNodeExecutable();
  if (node_path.empty()) {
    LOG(ERROR) << "Chakra: Could not find Node.js executable";
    return base::Process();
  }

  base::CommandLine command_line(node_path);
  command_line.AppendArgPath(script_path);

  base::LaunchOptions options;

  // Run in background without a controlling terminal
#if BUILDFLAG(IS_POSIX)
  options.new_process_group = true;
#endif

  // Set working directory to the script's directory
  options.current_directory = script_path.DirName();

  // Inherit environment but ensure PATH includes common node locations
  std::unique_ptr<base::Environment> env = base::Environment::Create();
  std::string path;
  std::optional<std::string> path_opt = env->GetVar("PATH");
  if (path_opt.has_value()) {
    path = path_opt.value();
  }

  // Add common node paths if not present
  std::string additional_paths = "/usr/local/bin:/opt/homebrew/bin";
  if (path.find(additional_paths) == std::string::npos) {
    path = additional_paths + ":" + path;
  }

  base::EnvironmentMap env_changes;
  env_changes["PATH"] = path;

  // Set NODE_ENV to production
  env_changes["NODE_ENV"] = "production";

  options.environment = env_changes;

  LOG(INFO) << "Chakra: Launching " << server_name << " with command: "
            << command_line.GetCommandLineString();

  base::Process process = base::LaunchProcess(command_line, options);

  if (!process.IsValid()) {
    LOG(ERROR) << "Chakra: Failed to launch " << server_name;
  }

  return process;
}

bool ChakraServerManager::IsPortInUse(int port) const {
#if BUILDFLAG(IS_POSIX)
  int sock = socket(AF_INET, SOCK_STREAM, 0);
  if (sock < 0) {
    return false;
  }

  struct sockaddr_in addr;
  addr.sin_family = AF_INET;
  addr.sin_port = htons(port);
  addr.sin_addr.s_addr = htonl(INADDR_LOOPBACK);

  int result = connect(sock, (struct sockaddr*)&addr, sizeof(addr));
  close(sock);

  // If connect succeeds, something is listening on the port
  return result == 0;
#else
  // TODO: Implement for Windows
  return false;
#endif
}

}  // namespace chakra
