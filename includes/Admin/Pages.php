<?php
/**
 * The plugin's admin screens.
 *
 * @package LumenPortfolio
 */

namespace LumenPortfolio\Admin;

use LumenPortfolio\Gallery\GallerySettings;
use LumenPortfolio\Templates\Template;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * The Lumen Portfolio menu, with Templates and Settings. Both screens are
 * rendered in the browser from build/admin over the plugin's REST routes.
 */
final class Pages {

	public const TEMPLATES = 'lumen-portfolio';
	public const SETTINGS  = 'lumen-portfolio-settings';

	private const HANDLE = 'lumen-portfolio-admin';

	/**
	 * The screens, by hook suffix.
	 *
	 * @var array<string, Screen>
	 */
	private array $screens = array();

	/**
	 * Hooks the screens into the admin.
	 */
	public function register(): void {
		add_action( 'admin_menu', array( $this, 'menu' ) );
		add_action( 'admin_enqueue_scripts', array( $this, 'enqueue' ) );
	}

	/**
	 * The link to a template's edit screen.
	 *
	 * @param string $key Template key.
	 */
	public static function edit_url( string $key ): string {
		return add_query_arg( 'template', $key, self::templates_url() );
	}

	/**
	 * The link to the templates list.
	 */
	public static function templates_url(): string {
		return admin_url( 'admin.php?page=' . self::TEMPLATES );
	}

	/**
	 * Adds the menu and its screens.
	 */
	public function menu(): void {
		$templates = add_menu_page(
			__( 'Gallery templates', 'lumen-portfolio' ),
			__( 'Lumen Portfolio', 'lumen-portfolio' ),
			Template::MANAGE_CAPABILITY,
			self::TEMPLATES,
			array( $this, 'render' ),
			'dashicons-format-gallery',
			58
		);
		add_submenu_page(
			self::TEMPLATES,
			__( 'Gallery templates', 'lumen-portfolio' ),
			__( 'Templates', 'lumen-portfolio' ),
			Template::MANAGE_CAPABILITY,
			self::TEMPLATES,
			array( $this, 'render' )
		);
		$settings = add_submenu_page(
			self::TEMPLATES,
			__( 'Lumen Portfolio settings', 'lumen-portfolio' ),
			__( 'Settings', 'lumen-portfolio' ),
			Template::MANAGE_CAPABILITY,
			self::SETTINGS,
			array( $this, 'render' )
		);

		$this->screens[ $templates ] = Screen::Templates;
		if ( is_string( $settings ) ) {
			$this->screens[ $settings ] = Screen::Settings;
		}
	}

	/**
	 * The screen's root, which the admin script fills.
	 */
	public function render(): void {
		echo '<div class="wrap"><div id="lumen-portfolio-admin"></div></div>';
	}

	/**
	 * Loads the admin script and styles on the plugin's screens only.
	 *
	 * @param string $hook The current screen's hook suffix.
	 */
	public function enqueue( string $hook ): void {
		$screen = $this->screens[ $hook ] ?? null;
		if ( null === $screen ) {
			return;
		}

		$build = dirname( __DIR__, 2 ) . '/build/admin';
		if ( ! is_readable( $build . '/index.asset.php' ) ) {
			return;
		}
		$values = require $build . '/index.asset.php';
		if ( ! is_array( $values ) ) {
			return;
		}
		$asset   = ScriptAsset::from_array( $values );
		$version = $asset->version ?? false;
		$url     = plugins_url( 'build/admin/', dirname( __DIR__, 2 ) . '/lumen-portfolio.php' );

		wp_enqueue_script( self::HANDLE, $url . 'index.js', $asset->dependencies, $version, true );
		wp_set_script_translations( self::HANDLE, 'lumen-portfolio' );
		wp_add_inline_script(
			self::HANDLE,
			sprintf(
				'window.lumenPortfolio = Object.assign( window.lumenPortfolio || {}, { admin: %s, gallery: %s } );',
				wp_json_encode(
					array(
						'screen'       => $screen->value,
						'templatesUrl' => self::templates_url(),
						'settingsUrl'  => admin_url( 'admin.php?page=' . self::SETTINGS ),
						'uploadUrl'    => admin_url( 'media-new.php' ),
					)
				),
				wp_json_encode( GallerySettings::limits() )
			),
			'before'
		);

		wp_enqueue_style( self::HANDLE, $url . 'index.css', array( 'wp-components' ), $version );
		wp_style_add_data( self::HANDLE, 'rtl', 'replace' );
		// The preview uses the site's gallery stylesheet, so it lays out like the site.
		wp_enqueue_style( generate_block_asset_handle( 'lumen-portfolio/gallery', 'style' ) );
	}
}
