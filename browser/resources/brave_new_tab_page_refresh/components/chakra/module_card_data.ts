/* Copyright (c) 2025 The Brave Authors. All rights reserved.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at https://mozilla.org/MPL/2.0/. */

import { ModuleCardData } from './module_card_types'

export const moduleCards: ModuleCardData[] = [
  {
    stageNumber: '01',
    name: 'SparkForge',
    subtitle: 'Ideation & Research',
    progress: 4,
    total: 6,
    priorityTasks: [
      'Complete market analysis for Q2',
      'Review competitor feature matrix'
    ],
    todos: [
      { text: 'Draft user persona documents', completed: true, priority: 'high', dueDate: 'Feb 14' },
      { text: 'Conduct stakeholder interviews', completed: true, priority: 'high', dueDate: 'Feb 15' },
      { text: 'Analyze survey results', completed: false, priority: 'medium', dueDate: 'Feb 18' },
      { text: 'Create problem statement brief', completed: false, priority: 'low', dueDate: 'Feb 20' }
    ],
    lastReference: {
      title: 'Market Trends Report 2025',
      source: 'McKinsey Digital',
      date: 'Feb 12'
    },
    lastResearch: {
      title: 'User behavior patterns in SaaS',
      status: 'Completed',
      date: 'Feb 13'
    },
    importantItems: [
      { text: 'Deadline: Research phase ends Feb 20', status: 'urgent' },
      { text: 'Awaiting data from analytics team', status: 'blocked' }
    ]
  },
  {
    stageNumber: '03',
    name: 'LightningBuilder',
    subtitle: 'Build & Code',
    progress: 3,
    total: 8,
    priorityTasks: [
      'Implement authentication module',
      'Set up CI/CD pipeline'
    ],
    todos: [
      { text: 'Configure database migrations', completed: true, priority: 'high', dueDate: 'Feb 10' },
      { text: 'Write API endpoint tests', completed: true, priority: 'high', dueDate: 'Feb 12' },
      { text: 'Implement WebSocket handlers', completed: false, priority: 'medium', dueDate: 'Feb 16' },
      { text: 'Add rate limiting middleware', completed: false, priority: 'medium', dueDate: 'Feb 18' },
      { text: 'Set up error monitoring', completed: false, priority: 'low', dueDate: 'Feb 22' }
    ],
    lastReference: {
      title: 'Architecture Decision Records',
      source: 'Internal Wiki',
      date: 'Feb 11'
    },
    lastResearch: {
      title: 'Performance benchmarks for Node.js',
      status: 'In Progress',
      date: 'Feb 14'
    },
    importantItems: [
      { text: 'Sprint review scheduled for Feb 17', status: 'progress' },
      { text: 'Dependency update blocking auth work', status: 'blocked' },
      { text: 'Code review backlog growing', status: 'urgent' }
    ]
  },
  {
    stageNumber: '05',
    name: 'LaunchPad Pro',
    subtitle: 'Landing Pages & Launch',
    progress: 2,
    total: 5,
    priorityTasks: [
      'Finalize landing page copy',
      'Set up A/B testing framework'
    ],
    todos: [
      { text: 'Design hero section variants', completed: true, priority: 'high', dueDate: 'Feb 13' },
      { text: 'Write conversion-focused copy', completed: false, priority: 'high', dueDate: 'Feb 16' },
      { text: 'Implement analytics tracking', completed: false, priority: 'medium', dueDate: 'Feb 19' }
    ],
    lastReference: {
      title: 'Landing Page Best Practices 2025',
      source: 'Unbounce Blog',
      date: 'Feb 10'
    },
    importantItems: [
      { text: 'Launch date confirmed: March 1', status: 'urgent' },
      { text: 'Design assets 60% complete', status: 'progress' }
    ]
  },
  {
    stageNumber: '06',
    name: 'RankRocket',
    subtitle: 'SEO & Content',
    progress: 2,
    total: 7,
    priorityTasks: [
      'Publish keyword research findings',
      'Optimize meta descriptions for top 20 pages'
    ],
    todos: [
      { text: 'Audit existing content inventory', completed: true, priority: 'high', dueDate: 'Feb 11' },
      { text: 'Create content calendar for Q2', completed: false, priority: 'high', dueDate: 'Feb 17' },
      { text: 'Write 5 pillar content pieces', completed: false, priority: 'medium', dueDate: 'Feb 25' },
      { text: 'Build internal linking strategy', completed: false, priority: 'low', dueDate: 'Mar 1' }
    ],
    lastResearch: {
      title: 'SERP analysis for target keywords',
      status: 'Completed',
      date: 'Feb 12'
    },
    importantItems: [
      { text: 'Google algorithm update detected', status: 'urgent' },
      { text: 'Organic traffic up 12% MoM', status: 'progress' }
    ]
  },
  {
    stageNumber: '08',
    name: 'ScaleMaster',
    subtitle: 'Analytics & Scale',
    progress: 1,
    total: 6,
    priorityTasks: [
      'Set up monitoring dashboards',
      'Define key performance metrics'
    ],
    todos: [
      { text: 'Configure alerting thresholds', completed: true, priority: 'high', dueDate: 'Feb 14' },
      { text: 'Implement auto-scaling rules', completed: false, priority: 'high', dueDate: 'Feb 20' },
      { text: 'Create capacity planning model', completed: false, priority: 'medium', dueDate: 'Feb 24' },
      { text: 'Document runbook procedures', completed: false, priority: 'low', dueDate: 'Mar 3' }
    ],
    lastReference: {
      title: 'Cloud Infrastructure Best Practices',
      source: 'AWS Well-Architected',
      date: 'Feb 9'
    },
    lastResearch: {
      title: 'Cost optimization strategies',
      status: 'In Progress',
      date: 'Feb 13'
    },
    importantItems: [
      { text: 'Current load at 67% capacity', status: 'progress' },
      { text: 'Need budget approval for scaling', status: 'blocked' }
    ]
  }
]
