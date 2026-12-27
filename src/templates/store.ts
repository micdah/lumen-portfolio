import { createReduxStore, dispatch, register } from '@wordpress/data'
import { fetchTemplates, type TemplateRecord } from './api.ts'

/** The Gallery templates, shared by every gallery block in the editor. */
interface State {
  templates: TemplateRecord[] | null
  failed: boolean
  isLoading: boolean
}

type Action =
  | { type: 'LOAD' }
  | { type: 'RECEIVE'; templates: TemplateRecord[] }
  | { type: 'ADD'; template: TemplateRecord }
  | { type: 'FAIL' }

interface Thunk {
  dispatch: (action: Action) => void
}

function byName(a: TemplateRecord, b: TemplateRecord): number {
  return a.name.localeCompare(b.name, undefined, { numeric: true })
}

export function reducer(
  state: State = { templates: null, failed: false, isLoading: false },
  action: Action,
): State {
  switch (action.type) {
    case 'LOAD':
      return { ...state, isLoading: true }
    case 'RECEIVE':
      return { templates: action.templates, failed: false, isLoading: false }
    case 'ADD':
      // One template isn't the whole list, which would make others look missing.
      if (state.templates === null) {
        return state
      }
      return {
        ...state,
        templates: [
          ...state.templates.filter(
            (template) => template.key !== action.template.key,
          ),
          action.template,
        ].sort(byName),
      }
    case 'FAIL':
      // Templates already loaded stay in use.
      return { ...state, failed: state.templates === null, isLoading: false }
    default:
      return state
  }
}

const selectors = {
  /** The templates, or null until they have loaded. */
  getTemplates: (state: State): TemplateRecord[] | null => state.templates,
  /** Whether there are no templates because loading them failed. */
  hasFailed: (state: State): boolean => state.failed,
  isLoading: (state: State): boolean => state.isLoading,
}

let latestRequest = 0
let pending: Promise<void> | null = null

/** Loads the templates. Only the newest request counts, whichever answers last. */
function load(send: (action: Action) => void): Promise<void> {
  latestRequest += 1
  const request = latestRequest
  const settle = (action: Action): void => {
    if (request === latestRequest) {
      pending = null
      send(action)
    }
  }
  send({ type: 'LOAD' })
  pending = fetchTemplates().then(
    (templates: TemplateRecord[]): void =>
      settle({ type: 'RECEIVE', templates }),
    (): void => settle({ type: 'FAIL' }),
  )
  return pending
}

const actions = {
  /** Adds a template just saved, then reloads the list it belongs in. */
  add:
    (template: TemplateRecord) =>
    async ({ dispatch: send }: Thunk): Promise<void> => {
      send({ type: 'ADD', template })
      await load(send)
    },
  /** Reloads the templates, joining a request already under way. */
  refresh:
    () =>
    async ({ dispatch: send }: Thunk): Promise<void> => {
      await (pending ?? load(send))
    },
}

export const store = createReduxStore('lumen-portfolio/templates', {
  reducer,
  actions,
  selectors,
  resolvers: { getTemplates: actions.refresh },
})

register(store)

// A template changed in another tab, such as through "Edit template", shows
// once this tab is back in view. Before the first request there is nothing to
// refresh.
document.addEventListener('visibilitychange', (): void => {
  if (document.visibilityState === 'visible' && latestRequest > 0) {
    void dispatch(store).refresh()
  }
})
