<?php
/**
 * Plugin bootstrap.
 *
 * @package LumenPortfolio
 */

namespace LumenPortfolio;

use LumenPortfolio\Admin\Pages;
use LumenPortfolio\Gallery\GalleryBlock;
use LumenPortfolio\Gallery\GallerySettings;
use LumenPortfolio\Gallery\Renderer;
use LumenPortfolio\Rest\DefaultTemplateRoutes;
use LumenPortfolio\Rest\TemplateRoutes;
use LumenPortfolio\Templates\DefaultTemplates;
use LumenPortfolio\Templates\Template;
use LumenPortfolio\Templates\TemplateDeleteGuard;
use LumenPortfolio\Templates\TemplatePostType;
use LumenPortfolio\Templates\TemplateRepository;
use LumenPortfolio\Templates\TemplateUsage;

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
	 * @var TemplateRepository
	 */
	private readonly TemplateRepository $templates;

	/**
	 * Where templates are used.
	 *
	 * @var TemplateUsage
	 */
	private readonly TemplateUsage $usage;

	/**
	 * Default templates.
	 *
	 * @var DefaultTemplates
	 */
	private readonly DefaultTemplates $defaults;

	/**
	 * Creates the services shared by the plugin's features.
	 */
	public function __construct() {
		$this->templates = new TemplateRepository();
		$this->usage     = new TemplateUsage();
		$this->defaults  = new DefaultTemplates();
	}

	/**
	 * Hooks the plugin's features into WordPress.
	 */
	public function register(): void {
		add_action( 'init', array( TemplatePostType::class, 'register' ) );
		add_action( 'init', array( $this, 'register_blocks' ) );
		add_action( 'rest_api_init', array( $this, 'register_routes' ) );
		add_filter( 'wp_content_img_tag', array( Renderer::class, 'without_auto_sizes' ) );
		( new TemplateDeleteGuard( $this->templates, $this->usage, $this->defaults ) )->register();
		( new Pages() )->register();
	}

	/**
	 * Registers the REST routes.
	 */
	public function register_routes(): void {
		( new TemplateRoutes( $this->templates, $this->usage, $this->defaults ) )->register();
		( new DefaultTemplateRoutes( $this->templates, $this->defaults ) )->register();
	}

	/**
	 * Registers the blocks built from src/ into build/.
	 */
	public function register_blocks(): void {
		$renderer = new Renderer( $this->templates );
		$gallery  = register_block_type(
			dirname( __DIR__ ) . '/build/gallery',
			array(
				'render_callback' => static fn( array $attributes ): string => $renderer->render( GalleryBlock::from_attributes( $attributes ) ),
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
			wp_json_encode( GallerySettings::limits() ),
			wp_json_encode(
				array(
					'canManage' => current_user_can( Template::MANAGE_CAPABILITY ),
					'editUrl'   => Pages::edit_url( '%s' ),
				)
			)
		);
	}
}
