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

/** The settings a template can hold. */
export type SettingKey = keyof GalleryLimits

export const SETTING_KEYS: SettingKey[] = ['columns', 'gap']

/** The settings a template sets; one it leaves unset is missing. */
export type TemplateSettings = Partial<Record<SettingKey, number>>

/**
 * What the block stores. A missing value inherits (ADR 0002, ADR 0007).
 * `template` is a template's key, or an empty string for no template.
 */
export interface GalleryAttributes extends Record<string, unknown> {
  media?: number[]
  columns?: number
  gap?: number
  template?: string
}

export type ResolvedLayout = Record<SettingKey, number>

const KEY_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

/** Mirrors TemplateKey::parse() in PHP. */
export function isTemplateKey(value: unknown): value is string {
  return typeof value === 'string' && KEY_PATTERN.test(value)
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

function isInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value)
}

/** Mirrors GallerySettings::from_array() in PHP. */
export function templateSettings(
  value: unknown,
  limits: GalleryLimits,
): TemplateSettings {
  const settings: TemplateSettings = {}
  if (typeof value !== 'object' || value === null) {
    return settings
  }
  const raw = value as Record<string, unknown>
  for (const key of SETTING_KEYS) {
    const setting = raw[key]
    if (isInteger(setting)) {
      settings[key] = clamp(setting, limits[key])
    }
  }
  return settings
}

/** What a setting resolves to without an override: the template's value, or the plugin default. */
export function inherited(
  key: SettingKey,
  template: TemplateSettings | null,
  limits: GalleryLimits,
): number {
  return template?.[key] ?? limits[key].default
}

/** Mirrors GalleryLayout::resolve() in PHP. */
export function resolveLayout(
  attributes: GalleryAttributes,
  limits: GalleryLimits,
  template: TemplateSettings | null = null,
): ResolvedLayout {
  const resolve = (key: SettingKey): number => {
    const value = attributes[key]
    return isInteger(value)
      ? clamp(value, limits[key])
      : inherited(key, template, limits)
  }
  return { columns: resolve('columns'), gap: resolve('gap') }
}

/**
 * The value to store for a setting: none when it equals what it would
 * inherit, so an override exists only while it differs (ADR 0002).
 */
export function overrideFor(
  value: number | undefined,
  inheritedValue: number,
  limit: Limit,
): number | undefined {
  if (value === undefined || Number.isNaN(value)) {
    return undefined
  }
  const clamped = clamp(value, limit)
  return clamped === inheritedValue ? undefined : clamped
}

/** The settings the block overrides. */
export function overriddenKeys(attributes: GalleryAttributes): SettingKey[] {
  return SETTING_KEYS.filter((key) => isInteger(attributes[key]))
}

export type SettingsPatch = Partial<Record<SettingKey, number | undefined>>

/**
 * The overrides after switching template: an override stays only while it
 * differs from what the new template gives.
 */
export function overridesAfterSwitch(
  attributes: GalleryAttributes,
  next: TemplateSettings | null,
  limits: GalleryLimits,
): SettingsPatch {
  const patch: SettingsPatch = {}
  for (const key of overriddenKeys(attributes)) {
    patch[key] = overrideFor(
      attributes[key],
      inherited(key, next, limits),
      limits[key],
    )
  }
  return patch
}

/**
 * The overrides that keep the gallery's look without a template: every
 * resolved value that differs from the plugin default (ADR 0002).
 */
export function unlinkedOverrides(
  attributes: GalleryAttributes,
  template: TemplateSettings | null,
  limits: GalleryLimits,
): SettingsPatch {
  const resolved = resolveLayout(attributes, limits, template)
  const patch: SettingsPatch = {}
  for (const key of SETTING_KEYS) {
    patch[key] = overrideFor(resolved[key], limits[key].default, limits[key])
  }
  return patch
}

/**
 * A template's settings that give the gallery's current look: the resolved
 * values that differ from the plugin defaults.
 */
export function settingsForNewTemplate(
  attributes: GalleryAttributes,
  template: TemplateSettings | null,
  limits: GalleryLimits,
): TemplateSettings {
  const patch = unlinkedOverrides(attributes, template, limits)
  const settings: TemplateSettings = {}
  for (const key of SETTING_KEYS) {
    const value = patch[key]
    if (value !== undefined) {
      settings[key] = value
    }
  }
  return settings
}
