<?php
/**
 * REST routes for the plugin's settings.
 *
 * @package LumenPortfolio
 */

namespace LumenPortfolio\Rest;

use LumenPortfolio\Templates\BlockType;
use LumenPortfolio\Templates\DefaultTemplates;
use LumenPortfolio\Templates\Template;
use LumenPortfolio\Templates\TemplateKey;
use LumenPortfolio\Templates\TemplateRepository;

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
	 * @param TemplateRepository $templates Templates.
	 * @param DefaultTemplates   $defaults  Default templates.
	 */
	public function __construct(
		private readonly TemplateRepository $templates,
		private readonly DefaultTemplates $defaults,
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
		return current_user_can( Template::MANAGE_CAPABILITY );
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
		foreach ( BlockType::cases() as $block ) {
			if ( ! is_array( $submitted ) || ! array_key_exists( $block->value, $submitted ) ) {
				continue;
			}
			$key = $submitted[ $block->value ];
			if ( null === $key || '' === $key ) {
				$changes[] = array( $block, null );
				continue;
			}
			$key      = TemplateKey::parse( $key );
			$template = null === $key ? null : $this->templates->find( $key );
			if ( null === $template || $template->block !== $block ) {
				return new \WP_Error(
					'lumen_portfolio_default_not_found',
					__( 'The chosen template wasn’t found.', 'lumen-portfolio' ),
					array( 'status' => 400 )
				);
			}
			$changes[] = array( $block, $template->key );
		}

		foreach ( $changes as list( $block, $key ) ) {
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
		foreach ( BlockType::cases() as $block ) {
			$defaults[ $block->value ] = $this->defaults->get( $block );
		}
		return array( 'defaultTemplates' => $defaults );
	}
}
