<?php
/**
 * Template names and descriptions as plain text.
 *
 * @package LumenPortfolio
 */

namespace LumenPortfolio\Templates;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * WordPress's save filters treat a post's title and excerpt as HTML. Encoding
 * the text first gets every character through them, whatever the user's
 * capabilities, and decoding it once gives the text as typed.
 */
final class TemplateText {

	/**
	 * Plain text as it is stored.
	 *
	 * @param string $text Plain text.
	 */
	public static function encode( string $text ): string {
		return htmlspecialchars( $text, ENT_NOQUOTES | ENT_SUBSTITUTE | ENT_HTML5, 'UTF-8' );
	}

	/**
	 * Stored text as plain text.
	 *
	 * @param string $text Stored text.
	 */
	public static function decode( string $text ): string {
		return html_entity_decode( $text, ENT_QUOTES | ENT_HTML5, 'UTF-8' );
	}

	/**
	 * Whether two names read as the same one, whatever their case.
	 *
	 * @param string $a One name.
	 * @param string $b Another name.
	 */
	public static function is_same( string $a, string $b ): bool {
		// Without mbstring, only a–z ignore case. Plugins may bring a stand-in
		// for its functions, but not for this constant.
		return defined( 'MB_CASE_FOLD' )
			? mb_convert_case( $a, MB_CASE_FOLD, 'UTF-8' ) === mb_convert_case( $b, MB_CASE_FOLD, 'UTF-8' )
			: strtolower( $a ) === strtolower( $b );
	}

	/**
	 * Submitted text on one line, without surrounding space.
	 *
	 * @param string $text Submitted text.
	 */
	public static function line( string $text ): string {
		return trim( (string) preg_replace( '/[\s\x00-\x1F\x7F]+/u', ' ', $text ) );
	}

	/**
	 * Submitted text that keeps its line breaks, without surrounding space.
	 *
	 * @param string $text Submitted text.
	 */
	public static function lines( string $text ): string {
		$text = str_replace( array( "\r\n", "\r" ), "\n", $text );
		return trim( (string) preg_replace( '/[^\S\n]+|[\x00-\x09\x0B-\x1F\x7F]+/u', ' ', $text ) );
	}
}
