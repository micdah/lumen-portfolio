import { store as blockEditorStore } from '@wordpress/block-editor'
import { useRegistry } from '@wordpress/data'
import { useRef } from '@wordpress/element'
import type { GalleryAttributes } from './settings.ts'

const BLOCK = 'lumen-portfolio/gallery'

/** The block editor's store, as far as it is used here. */
interface Selectors {
  getMultiSelectedBlockClientIds: () => string[]
  getBlockName: (clientId: string) => string | null
  getBlockAttributes: (clientId: string) => GalleryAttributes | null
}

interface Actions {
  updateBlockAttributes: (
    clientIds: string[],
    attributes: GalleryAttributes | Record<string, GalleryAttributes>,
    options?: { uniqueByBlock: boolean },
  ) => void
  __unstableMarkLastChangeAsPersistent: () => void
}

/** The changes to one gallery, or null to leave it as it is. */
export type PatchFor = (
  attributes: GalleryAttributes,
) => GalleryAttributes | null

export interface Update {
  /** The changes made, one per gallery changed. */
  patches: GalleryAttributes[]
  /** Restores the template and settings of exactly those galleries. */
  undo: () => void
}

export interface UpdateOptions {
  /** Changes only this gallery, whatever is selected. */
  onlyThis?: boolean
  /**
   * What is being adjusted. Changes in a row with the same name, such as the
   * steps of a slider, share one undo level; any other change gets its own.
   */
  adjusts?: string
  /** Leaves the undo level to the caller. */
  keepsUndoLevel?: boolean
}

/**
 * Changes a gallery's template or settings. With several galleries selected,
 * each gets its own changes: `setAttributes` would write one gallery's values
 * to all of them, and an Undo to whatever is selected by then.
 */
export function useGalleryUpdates(
  clientId: string,
): (patchFor: PatchFor, options?: UpdateOptions) => Update {
  const registry = useRegistry()
  const lastAdjusted = useRef<string | undefined>(undefined)

  /** One action for all galleries, which the editor can merge into one undo level. */
  function write(
    changes: { id: string; attributes: GalleryAttributes }[],
    isNewUndoLevel: boolean,
  ): void {
    const dispatch = registry.dispatch(blockEditorStore) as unknown as Actions
    const [only, ...others] = changes
    if (only === undefined) {
      return
    }
    registry.batch((): void => {
      // Marked before the change, not after: that ends the level before it
      // and still lets the next steps of a slider join this one.
      if (isNewUndoLevel) {
        dispatch.__unstableMarkLastChangeAsPersistent()
      }
      if (others.length === 0) {
        dispatch.updateBlockAttributes([only.id], only.attributes)
      } else {
        dispatch.updateBlockAttributes(
          changes.map(({ id }) => id),
          Object.fromEntries(
            changes.map(({ id, attributes }) => [id, attributes]),
          ),
          { uniqueByBlock: true },
        )
      }
    })
  }

  return (
    patchFor: PatchFor,
    { onlyThis = false, adjusts, keepsUndoLevel = false }: UpdateOptions = {},
  ): Update => {
    const select = registry.select(blockEditorStore) as unknown as Selectors
    const selected = select.getMultiSelectedBlockClientIds()
    const targets =
      !onlyThis && selected.includes(clientId)
        ? selected.filter((id) => select.getBlockName(id) === BLOCK)
        : [clientId]

    const changes = targets.flatMap((id) => {
      const current = select.getBlockAttributes(id)
      const patch = current === null ? null : patchFor(current)
      return current === null || patch === null
        ? []
        : [
            {
              id,
              attributes: patch,
              previous: {
                template: current.template,
                columns: current.columns,
                gap: current.gap,
              },
            },
          ]
    })
    write(
      changes,
      !keepsUndoLevel &&
        (adjusts === undefined || adjusts !== lastAdjusted.current),
    )
    lastAdjusted.current = adjusts

    return {
      patches: changes.map(({ attributes }) => attributes),
      undo: (): void => {
        lastAdjusted.current = undefined
        write(
          changes.map(({ id, previous }) => ({ id, attributes: previous })),
          true,
        )
      },
    }
  }
}
