import type { Workspace } from '@shared-contracts/domain'

export function getWorkspaceDisplayName(workspace: Workspace): string {
  return workspace.owner ? `${workspace.owner}/${workspace.name}` : workspace.name
}

export function formatLastOpened(isoTimestamp: string, now: number = Date.now()): string {
  const timestamp = Date.parse(isoTimestamp)
  if (Number.isNaN(timestamp)) {
    return ''
  }

  const elapsedMs = Math.max(0, now - timestamp)
  const minutes = Math.floor(elapsedMs / 60_000)
  if (minutes < 1) {
    return 'just now'
  }
  if (minutes < 60) {
    return `${minutes}m ago`
  }

  const hours = Math.floor(minutes / 60)
  if (hours < 24) {
    return `${hours}h ago`
  }

  const days = Math.floor(hours / 24)
  if (days < 30) {
    return `${days}d ago`
  }

  return isoTimestamp.slice(0, 10)
}

export function filterWorkspaces(workspaces: readonly Workspace[], query: string): Workspace[] {
  const normalizedQuery = query.trim().toLowerCase()
  if (!normalizedQuery) {
    return [...workspaces]
  }

  return workspaces.filter((workspace) => {
    const displayName = getWorkspaceDisplayName(workspace).toLowerCase()
    const fields = [workspace.name, workspace.owner ?? '', displayName, workspace.localPath]
    return fields.some((field) => field.toLowerCase().includes(normalizedQuery))
  })
}
