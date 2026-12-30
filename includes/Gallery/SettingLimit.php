<?php
/**
 * A numeric setting's plugin default and range.
 *
 * @package LumenPortfolio
 */

namespace LumenPortfolio\Gallery;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * The editor and the admin get these as JSON, by property name (ADR 0007).
 */
final class SettingLimit {

	/**
	 * The plugin default.
	 *
	 * @var int
	 */
	public readonly int $default;

	/**
	 * Describes a setting.
	 *
	 * @param int $plugin_default Plugin default.
	 * @param int $min            Lowest value.
	 * @param int $max            Highest value.
	 */
	public function __construct(
		int $plugin_default,
		public readonly int $min,
		public readonly int $max,
	) {
		$this->default = $plugin_default;
	}

	/**
	 * A number brought within the range.
	 *
	 * @param int $value The number.
	 */
	public function clamp( int $value ): int {
		return max( $this->min, min( $this->max, $value ) );
	}

	/**
	 * What a REST route accepts as a value.
	 *
	 * @return array{type: string, minimum: int, maximum: int}
	 */
	public function schema(): array {
		return array(
			'type'    => 'integer',
			'minimum' => $this->min,
			'maximum' => $this->max,
		);
	}
}
