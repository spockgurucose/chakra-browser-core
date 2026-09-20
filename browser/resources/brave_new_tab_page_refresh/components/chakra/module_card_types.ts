/* Copyright (c) 2025 The Brave Authors. All rights reserved.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at https://mozilla.org/MPL/2.0/. */

export interface TodoItem {
  text: string
  completed: boolean
  priority: 'high' | 'medium' | 'low'
  dueDate?: string
}

export interface ReferenceItem {
  title: string
  source: string
  date: string
}

export interface ResearchItem {
  title: string
  status: string
  date: string
}

export interface ImportantItem {
  text: string
  status: 'urgent' | 'progress' | 'blocked'
}

export interface ModuleCardData {
  stageNumber: string
  name: string
  subtitle: string
  progress: number
  total: number
  priorityTasks: string[]
  todos: TodoItem[]
  lastReference?: ReferenceItem
  lastResearch?: ResearchItem
  importantItems: ImportantItem[]
}
