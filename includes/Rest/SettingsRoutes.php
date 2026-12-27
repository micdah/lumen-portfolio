<?php
/**
 * REST routes for the plugin's settings.
 *
 * @package LumenPortfolio
 */

namespace LumenPortfolio\Rest;

use LumenPortfolio\Templates\Defaults;
use LumenPortfolio\Templates\Key;
use LumenPortfolio\Templates\PostType;
use LumenPortfolio\Templates\Repository;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Reads and saves the Settings screen: the default template of each block type.
 */
final class SettingsRoutes {

	/**
	 * Uses the templates and the defaults.
	 *
	 * @param Repository $templates Templates.
	 * @param Defaults   $defaults  Default templates.
	 */
	public function __construct(
		private readonly Repository $templates,
		private readonly Defaults $defaults,
	) {}

	/**
	 * Registers the route.
	 */
	public function register(): void {
		register_rest_route(
			TemplateRoutes::NAMESPACE,
			'/settings',
			array(
				array(
					'methods'             => \WP_REST_Server::READABLE,
					'callback'            => array( $this, 'read' ),
					'permission_callback' => array( $this, 'can_manage' ),
				),
				array(
					'methods'             => \WP_REST_Server::EDITABLE,
					'callback'            => array( $this, 'update' ),
					'permission_callback' => array( $this, 'can_manage' ),
					'args'                => array(
						'defaultTemplates' => array(
							'type'     => 'object',
							'required' => true,
						),
					),
				),
			)
		);
	}

	/**
	 * Whether the user may change the settings.
	 */
	public function can_manage(): bool {
		return current_user_can( PostType::MANAGE );
	}

	/**
	 * The settings.
	 */
	public function read(): \WP_REST_Response {
		return new \WP_REST_Response( $this->settings() );
	}

	/**
	 * Saves the default templates given; block types left out keep theirs.
	 * A null default means none.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @phpstan-param \WP_REST_Request<array<string, mixed>> $request
	 */
	public function update( \WP_REST_Request $request ): \WP_REST_Response|\WP_Error {
		$submitted = $request['defaultTemplates'];
		$changes   = array();
		foreach ( PostType::BLOCKS as $block ) {
			if ( ! is_array( $submitted ) || ! array_key_exists( $block, $submitted ) ) {
				continue;
			}
			$key = $submitted[ $block ];
			if ( null === $key || '' === $key ) {
				$changes[ $block ] = null;
				continue;
			}
			$key      = Key::parse( $key );
			$template = null === $key ? null : $this->templates->find( $key );
			if ( null === $template || $template->block !== $block ) {
				return new \WP_Error(
					'lumen_portfolio_default_not_found',
					__( 'The chosen template wasn’t found.', 'lumen-portfolio' ),
					array( 'status' => 400 )
				);
			}
			$changes[ $block ] = $template->key;
		}

		foreach ( $changes as $block => $key ) {
			$this->defaults->set( $block, $key );
		}
		return new \WP_REST_Response( $this->settings() );
	}

	/**
	 * The settings as the route returns them.
	 *
	 * @return array{defaultTemplates: array<string, string|null>}
	 */
	private function settings(): array {
		$defaults = array();
		foreach ( PostType::BLOCKS as $block ) {
			$defaults[ $block ] = $this->defaults->get( $block );
		}
		return array( 'defaultTemplates' => $defaults );
	}
}
