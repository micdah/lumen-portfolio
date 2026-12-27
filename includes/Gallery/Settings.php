<?php
/**
 * The Gallery block's settings: plugin defaults, limits and resolution.
 *
 * @package LumenPortfolio
 */

namespace LumenPortfolio\Gallery;

use LumenPortfolio\Templates\TemplateKey;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Resolves a block's stored attributes into the values it renders with.
 *
 * Each setting resolves from the block's override, then its template, then
 * the plugin default (ADR 0002, ADR 0007).
 *
 * @phpstan-type Limit array{default: int, min: int, max: int}
 * @phpstan-type TemplateSettings array{columns?: int, gap?: int}
 * @phpstan-type Resolved array{media: list<int>, columns: int, gap: int}
 */
final class Settings {

	/** The settings a template can hold: every setting but the source. */
	public const TEMPLATE_KEYS = array( 'columns', 'gap' );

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
	 * @param array<mixed>      $attributes The block's stored attributes.
	 * @param array<mixed>|null $template   The linked template's settings, or
	 *                                      null without a template.
	 * @return Resolved
	 */
	public static function resolve( array $attributes, ?array $template = null ): array {
		$limits    = self::limits();
		$inherited = self::template_settings( $template ?? array() );

		return array(
			'media'   => self::media( $attributes['media'] ?? null ),
			'columns' => self::number( $attributes['columns'] ?? null, $inherited['columns'] ?? $limits['columns']['default'], $limits['columns'] ),
			'gap'     => self::number( $attributes['gap'] ?? null, $inherited['gap'] ?? $limits['gap']['default'], $limits['gap'] ),
		);
	}

	/**
	 * The settings a template holds: valid ones only, clamped to their range.
	 * A setting the template leaves unset is missing.
	 *
	 * @param array<mixed> $settings Stored or submitted template settings.
	 * @return TemplateSettings
	 */
	public static function template_settings( array $settings ): array {
		$limits = self::limits();
		$valid  = array();
		foreach ( self::TEMPLATE_KEYS as $key ) {
			$value = $settings[ $key ] ?? null;
			if ( is_int( $value ) ) {
				$valid[ $key ] = self::clamp( $value, $limits[ $key ] );
			}
		}
		return $valid;
	}

	/**
	 * The key of the template a block links to, or null when it has none.
	 *
	 * @param array<mixed> $attributes The block's stored attributes.
	 */
	public static function template_key( array $attributes ): ?string {
		return TemplateKey::parse( $attributes['template'] ?? null );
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
	 * A stored number clamped to its range, or the inherited value when unset
	 * or invalid.
	 *
	 * @param mixed $value     The stored attribute.
	 * @param int   $inherited The template's value, or the plugin default.
	 * @param array $limit     The setting's default and range.
	 * @phpstan-param Limit $limit
	 */
	private static function number( mixed $value, int $inherited, array $limit ): int {
		if ( ! is_int( $value ) ) {
			return $inherited;
		}
		return self::clamp( $value, $limit );
	}

	/**
	 * A number clamped to a setting's range.
	 *
	 * @param int   $value The number.
	 * @param array $limit The setting's range.
	 * @phpstan-param Limit $limit
	 */
	private static function clamp( int $value, array $limit ): int {
		return max( $limit['min'], min( $limit['max'], $value ) );
	}
}
