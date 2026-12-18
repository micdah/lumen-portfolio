<?php
/**
 * Plugin bootstrap.
 *
 * @package LumenPortfolio
 */

namespace LumenPortfolio;

use LumenPortfolio\Gallery\Renderer;
use LumenPortfolio\Gallery\Settings;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Registers the plugin's hooks with WordPress.
 */
final class Plugin {

	/**
	 * Hooks the plugin's features into WordPress.
	 */
	public function register(): void {
		add_action( 'init', array( $this, 'register_blocks' ) );
		add_filter( 'wp_content_img_tag', array( Renderer::class, 'without_auto_sizes' ) );
	}

	/**
	 * Registers the blocks built from src/ into build/.
	 */
	public function register_blocks(): void {
		$renderer = new Renderer();
		$gallery  = register_block_type(
			dirname( __DIR__ ) . '/build/gallery',
			array(
				'render_callback' => static fn( array $attributes ): string => $renderer->render( $attributes ),
			)
		);
		if ( false === $gallery ) {
			return;
		}

		// The editor resolves settings like the server, from the same limits (ADR 0007).
		foreach ( $gallery->editor_script_handles as $handle ) {
			wp_add_inline_script(
				$handle,
				sprintf(
					'window.lumenPortfolio = Object.assign( window.lumenPortfolio || {}, { gallery: %s } );',
					wp_json_encode( Settings::limits() )
				),
				'before'
			);
		}
	}
}
