<?php
/**
 * What the build says about a script.
 *
 * @package LumenPortfolio
 */

namespace LumenPortfolio\Admin;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * A built script's dependencies and version, from the asset file that
 * the build writes next to it.
 */
final class ScriptAsset {

	/**
	 * Takes the valid values.
	 *
	 * @param array       $dependencies Handles of the scripts it needs.
	 * @param string|null $version      Version for the script's URL, or null when unknown.
	 * @phpstan-param list<non-empty-string> $dependencies
	 */
	private function __construct(
		public readonly array $dependencies,
		public readonly ?string $version,
	) {}

	/**
	 * An asset from what its file returns.
	 *
	 * @param array<mixed> $values The file's values.
	 */
	public static function from_array( array $values ): self {
		$handles      = $values['dependencies'] ?? null;
		$version      = $values['version'] ?? null;
		$dependencies = array();
		foreach ( is_array( $handles ) ? $handles : array() as $handle ) {
			if ( is_string( $handle ) && '' !== $handle ) {
				$dependencies[] = $handle;
			}
		}
		return new self( $dependencies, is_string( $version ) ? $version : null );
	}
}
