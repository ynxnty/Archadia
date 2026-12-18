export const WORKBENCH_MODES = ['spatial', 'ide'] as const

export type WorkbenchMode = (typeof WORKBENCH_MODES)[number]
