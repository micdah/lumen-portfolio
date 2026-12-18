<?php
/**
 * The Gallery block's settings: plugin defaults, limits and resolution.
 *
 * @package LumenPortfolio
 */

namespace LumenPortfolio\Gallery;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Resolves a block's stored attributes into the values it renders with.
 *
 * A missing attribute inherits the plugin default; a stored one is an
 * override (ADR 0002, ADR 0007).
 *
 * @phpstan-type Limit array{default: int, min: int, max: int}
 * @phpstan-type Resolved array{media: list<int>, columns: int, gap: int}
 */
final class Settings {

	/**
	 * Defaults and ranges of the numeric settings.
	 *
	 * @return array{columns: Limit, gap: Limit}
	 */
	public static function limits(): array {
		return array(
			'columns' => array(
				'default' => 3,
				'min'     => 1,
				'max'     => 8,
			),
			'gap'     => array(
				'default' => 16,
				'min'     => 0,
				'max'     => 64,
			),
		);
	}

	/**
	 * The values a block renders with. Invalid stored values are ignored and
	 * out-of-range ones clamped, so saved content never causes an error.
	 *
	 * @param array<mixed> $attributes The block's stored attributes.
	 * @return Resolved
	 */
	public static function resolve( array $attributes ): array {
		$limits = self::limits();

		return array(
			'media'   => self::media( $attributes['media'] ?? null ),
			'columns' => self::number( $attributes['columns'] ?? null, $limits['columns'] ),
			'gap'     => self::number( $attributes['gap'] ?? null, $limits['gap'] ),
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

	/**
	 * A stored number clamped to its range, or the default when unset or invalid.
	 *
	 * @param mixed $value The stored attribute.
	 * @param array $limit The setting's default and range.
	 * @phpstan-param Limit $limit
	 */
	private static function number( mixed $value, array $limit ): int {
		if ( ! is_int( $value ) ) {
			return $limit['default'];
		}
		return max( $limit['min'], min( $limit['max'], $value ) );
	}
}
