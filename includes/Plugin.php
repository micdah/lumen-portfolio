<?php
/**
 * Plugin bootstrap.
 *
 * @package LumenPortfolio
 */

namespace LumenPortfolio;

use LumenPortfolio\Admin\Pages;
use LumenPortfolio\Gallery\Renderer;
use LumenPortfolio\Gallery\Settings;
use LumenPortfolio\Rest\SettingsRoutes;
use LumenPortfolio\Rest\TemplateRoutes;
use LumenPortfolio\Templates\DeleteGuard;
use LumenPortfolio\Templates\Defaults;
use LumenPortfolio\Templates\PostType;
use LumenPortfolio\Templates\Repository;
use LumenPortfolio\Templates\Usage;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Registers the plugin's hooks with WordPress.
 */
final class Plugin {

	/**
	 * Templates.
	 *
	 * @var Repository
	 */
	private readonly Repository $templates;

	/**
	 * Where templates are used.
	 *
	 * @var Usage
	 */
	private readonly Usage $usage;

	/**
	 * Default templates.
	 *
	 * @var Defaults
	 */
	private readonly Defaults $defaults;

	/**
	 * Creates the services shared by the plugin's features.
	 */
	public function __construct() {
		$this->templates = new Repository();
		$this->usage     = new Usage();
		$this->defaults  = new Defaults( $this->templates );
	}

	/**
	 * Hooks the plugin's features into WordPress.
	 */
	public function register(): void {
		add_action( 'init', array( PostType::class, 'register' ) );
		add_action( 'init', array( $this, 'register_blocks' ) );
		add_action( 'rest_api_init', array( $this, 'register_routes' ) );
		add_filter( 'wp_content_img_tag', array( Renderer::class, 'without_auto_sizes' ) );
		( new DeleteGuard( $this->templates, $this->usage, $this->defaults ) )->register();
		( new Pages() )->register();
	}

	/**
	 * Registers the REST routes.
	 */
	public function register_routes(): void {
		( new TemplateRoutes( $this->templates, $this->usage, $this->defaults ) )->register();
		( new SettingsRoutes( $this->templates, $this->defaults ) )->register();
	}

	/**
	 * Registers the blocks built from src/ into build/.
	 */
	public function register_blocks(): void {
		$renderer = new Renderer( $this->templates );
		$gallery  = register_block_type(
			dirname( __DIR__ ) . '/build/gallery',
			array(
				'render_callback' => static fn( array $attributes ): string => $renderer->render( $attributes ),
			)
		);
		if ( false === $gallery ) {
			return;
		}

		$handles = $gallery->editor_script_handles;
		add_action(
			'enqueue_block_editor_assets',
			function () use ( $handles ): void {
				foreach ( $handles as $handle ) {
					wp_add_inline_script( $handle, $this->editor_data(), 'before' );
				}
			}
		);
	}

	/**
	 * What the editor needs from the server: the settings' limits, so it
	 * resolves like the server (ADR 0007), and the template context.
	 */
	public function editor_data(): string {
		return sprintf(
			'window.lumenPortfolio = Object.assign( window.lumenPortfolio || {}, { gallery: %s, templates: %s } );',
			wp_json_encode( Settings::limits() ),
			wp_json_encode(
				array(
					'canManage' => current_user_can( PostType::MANAGE ),
					'editUrl'   => Pages::edit_url( '%s' ),
				)
			)
		);
	}
}
