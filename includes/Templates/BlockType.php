<?php
/**
 * The block types that have templates.
 *
 * @package LumenPortfolio
 */

namespace LumenPortfolio\Templates;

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
}
