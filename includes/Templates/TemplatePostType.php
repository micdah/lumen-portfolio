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
 * Templates are private posts: the title is the name, the excerpt the
 * description and the slug the key. WordPress indexes slugs, so finding one
 * template stays fast however many there are. Templates have no screens or
 * routes of their own; the plugin's admin and REST routes manage them.
 */
final class TemplatePostType {

	public const NAME = 'lumen_portfolio_tpl';

	public const META_BLOCK    = '_lumen_portfolio_block';
	public const META_SETTINGS = '_lumen_portfolio_settings';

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
					'create_posts'           => Template::MANAGE_CAPABILITY,
					'edit_posts'             => Template::MANAGE_CAPABILITY,
					'edit_others_posts'      => Template::MANAGE_CAPABILITY,
					'edit_published_posts'   => Template::MANAGE_CAPABILITY,
					'edit_private_posts'     => Template::MANAGE_CAPABILITY,
					'publish_posts'          => Template::MANAGE_CAPABILITY,
					'delete_posts'           => Template::MANAGE_CAPABILITY,
					'delete_others_posts'    => Template::MANAGE_CAPABILITY,
					'delete_published_posts' => Template::MANAGE_CAPABILITY,
					'delete_private_posts'   => Template::MANAGE_CAPABILITY,
					'read_private_posts'     => Template::MANAGE_CAPABILITY,
				),
			)
		);
	}
}
