<?php
/**
 * The settings that make up a gallery's look.
 *
 * @package LumenPortfolio
 */

namespace LumenPortfolio\Gallery;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * What a template sets, or what a block overrides. A setting left unset is
 * null and inherits (ADR 0002). Values are always within their range.
 */
final class GallerySettings {

	/**
	 * Number of columns, or null when unset.
	 *
	 * @var int|null
	 */
	public readonly ?int $columns;

	/**
	 * Gap between photos in pixels, or null when unset.
	 *
	 * @var int|null
	 */
	public readonly ?int $gap;

	/**
	 * Takes the settings, bringing them within their range.
	 *
	 * @param int|null $columns Number of columns.
	 * @param int|null $gap     Gap in pixels.
	 */
	public function __construct( ?int $columns = null, ?int $gap = null ) {
		$this->columns = null === $columns ? null : self::columns_limit()->clamp( $columns );
		$this->gap     = null === $gap ? null : self::gap_limit()->clamp( $gap );
	}

	/**
	 * Settings from stored or submitted values. Anything but a whole number
	 * counts as unset, so saved content never causes an error.
	 *
	 * @param array<mixed> $values Values by setting name.
	 */
	public static function from_array( array $values ): self {
		$columns = $values['columns'] ?? null;
		$gap     = $values['gap'] ?? null;
		return new self(
			is_int( $columns ) ? $columns : null,
			is_int( $gap ) ? $gap : null
		);
	}

	/**
	 * The settings as they are stored and sent, without the unset ones.
	 *
	 * @return array{columns?: int, gap?: int}
	 */
	public function to_array(): array {
		return array_filter(
			array(
				'columns' => $this->columns,
				'gap'     => $this->gap,
			),
			'is_int'
		);
	}

	/**
	 * What a REST route accepts as settings. It refuses anything else, unlike
	 * from_array(), as saved content must always load.
	 *
	 * @return array<string, mixed>
	 */
	public static function schema(): array {
		return array(
			'type'                 => 'object',
			'properties'           => array(
				'columns' => self::columns_limit()->schema(),
				'gap'     => self::gap_limit()->schema(),
			),
			'additionalProperties' => false,
		);
	}

	/**
	 * Default and range of the number of columns.
	 */
	public static function columns_limit(): SettingLimit {
		return new SettingLimit( plugin_default: 3, min: 1, max: 8 );
	}

	/**
	 * Default and range of the gap, in pixels.
	 */
	public static function gap_limit(): SettingLimit {
		return new SettingLimit( plugin_default: 16, min: 0, max: 64 );
	}

	/**
	 * Every setting's default and range, for the editor and the admin.
	 *
	 * @return array{columns: SettingLimit, gap: SettingLimit}
	 */
	public static function limits(): array {
		return array(
			'columns' => self::columns_limit(),
			'gap'     => self::gap_limit(),
		);
	}
}
