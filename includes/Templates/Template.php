<?php
/**
 * A stored template.
 *
 * @package LumenPortfolio
 */

namespace LumenPortfolio\Templates;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * A named set of settings for one block type (ADR 0002).
 *
 * @phpstan-import-type TemplateSettings from \LumenPortfolio\Gallery\Settings
 */
final class Template {

	/** Block types that have templates. */
	public const BLOCKS = array( 'gallery' );

	/** The capability that manages templates and the default template. */
	public const MANAGE_CAPABILITY = 'edit_theme_options';

	/**
	 * Creates a template from its stored values.
	 *
	 * @param int    $id          Post id; internal, blocks never store it.
	 * @param string $key         Stable key that blocks link to.
	 * @param string $block       Block type, such as "gallery".
	 * @param string $name        Name shown when choosing a template.
	 * @param string $description Optional description.
	 * @param array  $settings    The settings the template sets; unset ones are missing.
	 * @phpstan-param TemplateSettings $settings
	 */
	public function __construct(
		public readonly int $id,
		public readonly string $key,
		public readonly string $block,
		public readonly string $name,
		public readonly string $description,
		public readonly array $settings,
	) {}
}
