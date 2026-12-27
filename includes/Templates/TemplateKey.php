<?php
/**
 * Template keys: the stable ids blocks save to refer to a template.
 *
 * @package LumenPortfolio
 */

namespace LumenPortfolio\Templates;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * A template's key is a UUID that never changes, so a block's link survives
 * export and import, unlike a post id (ADR 0002).
 */
final class TemplateKey {

	private const PATTERN = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';

	/**
	 * A stored value as a template key, or null when it isn't one.
	 *
	 * @param mixed $value The value to check.
	 */
	public static function parse( mixed $value ): ?string {
		return is_string( $value ) && 1 === preg_match( '/^' . self::PATTERN . '$/', $value ) ? $value : null;
	}

	/**
	 * The key in a template post's slug, or null when it holds none, such as
	 * for a copy that an import gave a slug of its own.
	 *
	 * @param string $slug Post slug.
	 */
	public static function from_slug( string $slug ): ?string {
		// WordPress adds a suffix to the slug of a post in the trash.
		return self::parse( preg_replace( '/__trashed$/', '', $slug ) );
	}

	/**
	 * The keys from `$known` that appear in some content, each once.
	 * Any appearance counts, so references are counted conservatively.
	 *
	 * @param string               $content Saved post content.
	 * @param array<string, mixed> $known   Keys to look for, as array keys.
	 * @return list<string>
	 */
	public static function find_in( string $content, array $known ): array {
		if ( ! preg_match_all( '/' . self::PATTERN . '/i', $content, $matches ) ) {
			return array();
		}

		$found = array();
		foreach ( $matches[0] as $match ) {
			$key = strtolower( $match );
			if ( array_key_exists( $key, $known ) && ! in_array( $key, $found, true ) ) {
				$found[] = $key;
			}
		}
		return $found;
	}
}
