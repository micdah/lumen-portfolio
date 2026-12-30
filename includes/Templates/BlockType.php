<?php
/**
 * The block types that have templates.
 *
 * @package LumenPortfolio
 */

namespace LumenPortfolio\Templates;

use LumenPortfolio\Gallery\GallerySettings;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * A block type that has templates of its own (ADR 0002). The values are
 * stored with templates and used by the REST routes, so they never change.
 */
enum BlockType: string {

	case Gallery = 'gallery';

	/**
	 * Every value, for a REST route's schema.
	 *
	 * @return list<string>
	 */
	public static function values(): array {
		return array_column( self::cases(), 'value' );
	}

	/**
	 * A template's settings from their stored or submitted values.
	 *
	 * @param array<mixed> $values Values by setting name.
	 */
	public function settings( array $values ): GallerySettings {
		// No default, so a new block type can't be forgotten here.
		return match ( $this ) {
			self::Gallery => GallerySettings::from_array( $values ),
		};
	}
}
