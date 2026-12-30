<?php
/**
 * The values a gallery renders with.
 *
 * @package LumenPortfolio
 */

namespace LumenPortfolio\Gallery;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * A gallery's settings once resolved, so every one has a value.
 */
final class GalleryLayout {

	/**
	 * Takes the resolved values.
	 *
	 * @param int $columns Number of columns.
	 * @param int $gap     Gap in pixels.
	 */
	private function __construct(
		public readonly int $columns,
		public readonly int $gap,
	) {}

	/**
	 * Resolves each setting from the block's override, then its template, then
	 * the plugin default (ADR 0002, ADR 0007).
	 *
	 * @param GallerySettings      $overrides The block's overrides.
	 * @param GallerySettings|null $template  The template's settings, or null
	 *                                        without a template.
	 */
	public static function resolve( GallerySettings $overrides, ?GallerySettings $template ): self {
		return new self(
			$overrides->columns ?? $template->columns ?? GallerySettings::columns_limit()->default,
			$overrides->gap ?? $template->gap ?? GallerySettings::gap_limit()->default
		);
	}
}
