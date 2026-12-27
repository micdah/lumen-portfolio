<?php
/**
 * The post type templates are stored as.
 *
 * @package LumenPortfolio
 */

namespace LumenPortfolio\Templates;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Templates are private posts: the title is the name and the excerpt the
 * description. They have no screens or routes of their own; the plugin's
 * admin and REST routes manage them.
 */
final class PostType {

	public const NAME = 'lumen_portfolio_tpl';

	public const META_KEY      = '_lumen_portfolio_key';
	public const META_BLOCK    = '_lumen_portfolio_block';
	public const META_SETTINGS = '_lumen_portfolio_settings';

	/** Block types that have templates. */
	public const BLOCKS = array( 'gallery' );

	/** The capability that manages templates and the default template. */
	public const MANAGE = 'edit_theme_options';

	/**
	 * Registers the post type.
	 */
	public static function register(): void {
		register_post_type(
			self::NAME,
			array(
				'label'           => __( 'Lumen Portfolio templates', 'lumen-portfolio' ),
				'public'          => false,
				'show_ui'         => false,
				'show_in_rest'    => false,
				'rewrite'         => false,
				'query_var'       => false,
				// Exported with the content, so imported blocks find their template.
				'can_export'      => true,
				'supports'        => array( 'title', 'excerpt', 'custom-fields' ),
				'capability_type' => 'post',
				'map_meta_cap'    => true,
				'capabilities'    => array(
					'create_posts'           => self::MANAGE,
					'edit_posts'             => self::MANAGE,
					'edit_others_posts'      => self::MANAGE,
					'edit_published_posts'   => self::MANAGE,
					'edit_private_posts'     => self::MANAGE,
					'publish_posts'          => self::MANAGE,
					'delete_posts'           => self::MANAGE,
					'delete_others_posts'    => self::MANAGE,
					'delete_published_posts' => self::MANAGE,
					'delete_private_posts'   => self::MANAGE,
					'read_private_posts'     => self::MANAGE,
				),
			)
		);
	}
}
