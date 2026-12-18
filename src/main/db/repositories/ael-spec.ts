import {
  AEL_SPEC_STATUSES,
  type AelComponent,
  type AelComponentUse,
  type AelFlow,
  type AelImplBinding,
  type AelInvariant,
  type AelSpecLoadResult,
  type AelSpecStatus,
  type AelSpecView,
} from '@shared-contracts/domain'
import { asc, eq } from 'drizzle-orm'
import type { ArchadiaDatabase } from '../database'
import {
  aelSpecBindings,
  aelSpecComponents,
  aelSpecFlows,
  aelSpecInvariants,
  aelSpecStates,
  aelSpecUses,
} from '../schema'

export interface AelSpecRepository {
  get: (workspaceId: string) => AelSpecView | undefined
  save: (workspaceId: string, result: AelSpecLoadResult, loadedAt: string) => AelSpecView
}

function parseStatus(value: string): AelSpecStatus {
  return (AEL_SPEC_STATUSES as readonly string[]).includes(value)
    ? (value as AelSpecStatus)
    : 'cli-error'
}

export function createAelSpecRepository(db: ArchadiaDatabase): AelSpecRepository {
  function deleteSnapshot(target: Pick<ArchadiaDatabase, 'delete'>, workspaceId: string): void {
    target.delete(aelSpecComponents).where(eq(aelSpecComponents.workspaceId, workspaceId)).run()
    target.delete(aelSpecBindings).where(eq(aelSpecBindings.workspaceId, workspaceId)).run()
    target.delete(aelSpecUses).where(eq(aelSpecUses.workspaceId, workspaceId)).run()
    target.delete(aelSpecInvariants).where(eq(aelSpecInvariants.workspaceId, workspaceId)).run()
    target.delete(aelSpecFlows).where(eq(aelSpecFlows.workspaceId, workspaceId)).run()
  }

  return {
    get: (workspaceId) => {
      const state = db
        .select()
        .from(aelSpecStates)
        .where(eq(aelSpecStates.workspaceId, workspaceId))
        .get()
      if (!state) {
        return undefined
      }

      const status = parseStatus(state.status)
      if (status !== 'ready') {
        return {
          workspaceId,
          status,
          aelVersion: state.aelVersion,
          supportedVersion: state.supportedVersion,
          errorCode: state.errorCode,
          errorMessage: state.errorMessage,
          loadedAt: state.loadedAt,
          snapshot: null,
        }
      }

      const components: AelComponent[] = db
        .select()
        .from(aelSpecComponents)
        .where(eq(aelSpecComponents.workspaceId, workspaceId))
        .orderBy(asc(aelSpecComponents.id))
        .all()
        .map((row) => ({
          id: row.id,
          title: row.title,
          statement: row.statement,
          description: row.description,
          parent: row.parent,
          external: row.external,
          runtime: row.runtime,
          visibility: row.visibility,
          forbids: row.forbids,
        }))

      const bindings: AelImplBinding[] = db
        .select()
        .from(aelSpecBindings)
        .where(eq(aelSpecBindings.workspaceId, workspaceId))
        .orderBy(asc(aelSpecBindings.componentId))
        .all()
        .map((row) => ({
          componentId: row.componentId,
          owns: row.owns,
          packages: row.packages,
          ownPurposes: row.ownPurposes,
        }))

      const uses: AelComponentUse[] = db
        .select()
        .from(aelSpecUses)
        .where(eq(aelSpecUses.workspaceId, workspaceId))
        .orderBy(asc(aelSpecUses.sourceComponentId), asc(aelSpecUses.ordinal))
        .all()
        .map((row) => ({
          sourceComponentId: row.sourceComponentId,
          targetComponentId: row.targetComponentId,
          purpose: row.purpose,
          via: row.via,
        }))

      const invariants: AelInvariant[] = db
        .select()
        .from(aelSpecInvariants)
        .where(eq(aelSpecInvariants.workspaceId, workspaceId))
        .orderBy(asc(aelSpecInvariants.id))
        .all()
        .map((row) => ({
          id: row.id,
          title: row.title,
          statement: row.statement,
          category: row.category,
          scope: row.scope,
        }))

      const flows: AelFlow[] = db
        .select()
        .from(aelSpecFlows)
        .where(eq(aelSpecFlows.workspaceId, workspaceId))
        .orderBy(asc(aelSpecFlows.id))
        .all()
        .map((row) => ({
          id: row.id,
          title: row.title,
          statement: row.statement,
          description: row.description,
          mode: row.mode,
          trigger: row.trigger ?? null,
          steps: row.steps,
          preserves: row.preserves,
        }))

      return {
        workspaceId,
        status,
        aelVersion: state.aelVersion,
        supportedVersion: state.supportedVersion,
        errorCode: state.errorCode,
        errorMessage: state.errorMessage,
        loadedAt: state.loadedAt,
        snapshot: { components, bindings, uses, invariants, flows },
      }
    },
    save: (workspaceId, result, loadedAt) => {
      db.transaction((tx) => {
        deleteSnapshot(tx, workspaceId)
        tx.insert(aelSpecStates)
          .values({
            workspaceId,
            status: result.status,
            aelVersion: result.aelVersion,
            supportedVersion: result.supportedVersion,
            errorCode: result.errorCode,
            errorMessage: result.errorMessage,
            loadedAt,
          })
          .onConflictDoUpdate({
            target: aelSpecStates.workspaceId,
            set: {
              status: result.status,
              aelVersion: result.aelVersion,
              supportedVersion: result.supportedVersion,
              errorCode: result.errorCode,
              errorMessage: result.errorMessage,
              loadedAt,
            },
          })
          .run()

        if (result.status !== 'ready' || !result.snapshot) {
          return
        }

        const snapshot = result.snapshot
        if (snapshot.components.length > 0) {
          tx.insert(aelSpecComponents)
            .values(
              snapshot.components.map((component) => ({
                workspaceId,
                id: component.id,
                title: component.title,
                statement: component.statement,
                description: component.description,
                parent: component.parent,
                external: component.external,
                runtime: component.runtime,
                visibility: component.visibility,
                forbids: component.forbids,
              })),
            )
            .run()
        }

        if (snapshot.bindings.length > 0) {
          tx.insert(aelSpecBindings)
            .values(
              snapshot.bindings.map((binding) => ({
                workspaceId,
                componentId: binding.componentId,
                owns: binding.owns,
                packages: binding.packages,
                ownPurposes: binding.ownPurposes,
              })),
            )
            .run()
        }

        if (snapshot.uses.length > 0) {
          const ordinals = new Map<string, number>()
          tx.insert(aelSpecUses)
            .values(
              snapshot.uses.map((use) => {
                const ordinal = ordinals.get(use.sourceComponentId) ?? 0
                ordinals.set(use.sourceComponentId, ordinal + 1)
                return {
                  workspaceId,
                  sourceComponentId: use.sourceComponentId,
                  ordinal,
                  targetComponentId: use.targetComponentId,
                  purpose: use.purpose,
                  via: use.via,
                }
              }),
            )
            .run()
        }

        if (snapshot.invariants.length > 0) {
          tx.insert(aelSpecInvariants)
            .values(
              snapshot.invariants.map((invariant) => ({
                workspaceId,
                id: invariant.id,
                title: invariant.title,
                statement: invariant.statement,
                category: invariant.category,
                scope: invariant.scope,
              })),
            )
            .run()
        }

        if (snapshot.flows.length > 0) {
          tx.insert(aelSpecFlows)
            .values(
              snapshot.flows.map((flow) => ({
                workspaceId,
                id: flow.id,
                title: flow.title,
                statement: flow.statement,
                description: flow.description,
                mode: flow.mode,
                trigger: flow.trigger,
                steps: flow.steps,
                preserves: flow.preserves,
              })),
            )
            .run()
        }
      })

      const saved = db
        .select()
        .from(aelSpecStates)
        .where(eq(aelSpecStates.workspaceId, workspaceId))
        .get()
      if (!saved) {
        throw new Error('Failed to persist AEL spec state')
      }

      return {
        workspaceId,
        status: parseStatus(saved.status),
        aelVersion: saved.aelVersion,
        supportedVersion: saved.supportedVersion,
        errorCode: saved.errorCode,
        errorMessage: saved.errorMessage,
        loadedAt: saved.loadedAt,
        snapshot: result.snapshot,
      }
    },
  }
}
