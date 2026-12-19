<?php
/**
 * The `sizes` attribute for gallery tiles.
 *
 * @package LumenPortfolio
 */

namespace LumenPortfolio\Gallery;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Estimates how wide an image renders in a square, centre-cropped tile.
 *
 * The tile's height is its width, so a landscape image covers a width of
 * tile × aspect ratio. Sizing from the tile alone, as `sizes="auto"` does,
 * would pick files too small for landscape images.
 */
final class Sizes {

	/** Matches --lumen-portfolio-min-tile in src/gallery/style.css. */
	public const MIN_TILE_PX = 140;

	/**
	 * The `sizes` value for an image of the given dimensions.
	 *
	 * @param int      $columns    Resolved column count.
	 * @param int      $width      Image width in pixels, 0 when unknown.
	 * @param int      $height     Image height in pixels, 0 when unknown.
	 * @param int|null $content_px The gallery's widest width in pixels, when known.
	 */
	public static function for_tile( int $columns, int $width, int $height, ?int $content_px = null ): string {
		$columns = max( 1, $columns );
		$ratio   = 1.0;
		if ( $width > 0 && $height > 0 ) {
			$ratio = max( 1.0, $width / $height );
		}

		$conditions = array();
		if ( null !== $content_px && $content_px > 0 ) {
			// On wider screens the gallery stops growing at this width, where
			// columns may already have dropped to keep tiles wide enough.
			$fitting      = max( 1, min( $columns, intdiv( $content_px, self::MIN_TILE_PX ) ) );
			$conditions[] = sprintf(
				'(min-width: %dpx) %spx',
				$content_px,
				self::format( $content_px / $fitting * $ratio )
			);
		}
		if ( $columns > 1 ) {
			// Below this width columns drop, and a tile stays under two minimum widths.
			$conditions[] = sprintf(
				'(max-width: %dpx) %spx',
				$columns * self::MIN_TILE_PX,
				self::format( 2 * self::MIN_TILE_PX * $ratio )
			);
		}
		$conditions[] = self::format( 100 / $columns * $ratio ) . 'vw';

		return implode( ', ', $conditions );
	}

	/**
	 * A number with at most two decimals and no trailing zeros.
	 *
	 * @param float $value The number to format.
	 */
	private static function format( float $value ): string {
		return rtrim( rtrim( number_format( $value, 2, '.', '' ), '0' ), '.' );
	}
}
