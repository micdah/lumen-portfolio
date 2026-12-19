/** A numeric setting's plugin default and range, as the server defines it. */
export interface Limit {
  default: number
  min: number
  max: number
}

export interface GalleryLimits {
  columns: Limit
  gap: Limit
}

/** What the block stores. A missing value inherits (ADR 0002, ADR 0007). */
export interface GalleryAttributes extends Record<string, unknown> {
  media?: number[]
  columns?: number
  gap?: number
}

export interface ResolvedLayout {
  columns: number
  gap: number
}

function isLimit(value: unknown): value is Limit {
  if (typeof value !== 'object' || value === null) {
    return false
  }
  const limit = value as Record<string, unknown>
  return ['default', 'min', 'max'].every((key) => Number.isInteger(limit[key]))
}

/** Validates the limits the server passes to the editor (Plugin.php). */
export function parseLimits(value: unknown): GalleryLimits {
  const limits = (value ?? {}) as Record<string, unknown>
  if (!isLimit(limits.columns) || !isLimit(limits.gap)) {
    throw new Error('Lumen Portfolio: the gallery settings are missing.')
  }
  return { columns: limits.columns, gap: limits.gap }
}

export function clamp(value: number, limit: Limit): number {
  return Math.min(limit.max, Math.max(limit.min, Math.round(value)))
}

/** Mirrors Settings::resolve() in PHP. */
function resolveNumber(value: unknown, limit: Limit): number {
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    return limit.default
  }
  return clamp(value, limit)
}

export function resolveLayout(
  attributes: GalleryAttributes,
  limits: GalleryLimits,
): ResolvedLayout {
  return {
    columns: resolveNumber(attributes.columns, limits.columns),
    gap: resolveNumber(attributes.gap, limits.gap),
  }
}

/**
 * The value to store for a setting: none when it equals what it would
 * inherit, so an override exists only while it differs (ADR 0002).
 */
export function overrideFor(
  value: number | undefined,
  limit: Limit,
): number | undefined {
  if (value === undefined || Number.isNaN(value)) {
    return undefined
  }
  const clamped = clamp(value, limit)
  return clamped === limit.default ? undefined : clamped
}
