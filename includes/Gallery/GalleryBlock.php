<?php
/**
 * What a Gallery block stores.
 *
 * @package LumenPortfolio
 */

namespace LumenPortfolio\Gallery;

use LumenPortfolio\Templates\TemplateKey;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * A Gallery block's stored attributes. Invalid ones are ignored, so saved
 * content never causes an error (ADR 0007).
 */
final class GalleryBlock {

	/**
	 * Takes the valid attributes.
	 *
	 * @param array             $media        Attachment ids, in their manual order.
	 * @param string|null       $template_key Key of the linked template, or null.
	 * @param GalleryAlign|null $align        Alignment, or null for the content's width.
	 * @param GallerySettings   $overrides    The settings the block overrides.
	 * @phpstan-param list<int> $media
	 */
	private function __construct(
		public readonly array $media,
		public readonly ?string $template_key,
		public readonly ?GalleryAlign $align,
		public readonly GallerySettings $overrides,
	) {}

	/**
	 * A block from its stored attributes.
	 *
	 * @param array<mixed> $attributes Stored attributes.
	 */
	public static function from_attributes( array $attributes ): self {
		$align = $attributes['align'] ?? null;
		return new self(
			self::media( $attributes['media'] ?? null ),
			TemplateKey::parse( $attributes['template'] ?? null ),
			is_string( $align ) ? GalleryAlign::tryFrom( $align ) : null,
			GallerySettings::from_array( $attributes )
		);
	}

	/**
	 * The stored attachment ids, in their manual order.
	 *
	 * @param mixed $value The stored attribute.
	 * @return list<int>
	 */
	private static function media( mixed $value ): array {
		if ( ! is_array( $value ) ) {
			return array();
		}

		$ids = array();
		foreach ( $value as $id ) {
			if ( is_int( $id ) && $id > 0 ) {
				$ids[] = $id;
			}
		}
		return $ids;
	}
}
