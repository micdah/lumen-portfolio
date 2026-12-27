<?php
/**
 * REST route for the default templates.
 *
 * @package LumenPortfolio
 */

namespace LumenPortfolio\Rest;

use LumenPortfolio\Templates\BlockType;
use LumenPortfolio\Templates\DefaultTemplates;
use LumenPortfolio\Templates\Template;
use LumenPortfolio\Templates\TemplateRepository;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Sets or clears a block type's default template. The template routes tell
 * which template is the default.
 */
final class DefaultTemplateRoutes {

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
			'/default-templates/(?P<block>' . implode( '|', BlockType::values() ) . ')',
			array(
				array(
					'methods'             => 'PUT',
					'callback'            => array( $this, 'set' ),
					'permission_callback' => array( $this, 'can_manage' ),
					'args'                => array(
						'template' => array(
							'type'     => 'string',
							'required' => true,
						),
					),
				),
				array(
					'methods'             => \WP_REST_Server::DELETABLE,
					'callback'            => array( $this, 'clear' ),
					'permission_callback' => array( $this, 'can_manage' ),
				),
			)
		);
	}

	/**
	 * Whether the user may change the default templates.
	 */
	public function can_manage(): bool {
		return current_user_can( Template::MANAGE_CAPABILITY );
	}

	/**
	 * Makes a template the default for the block type.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @phpstan-param \WP_REST_Request<array<string, mixed>> $request
	 */
	public function set( \WP_REST_Request $request ): \WP_REST_Response|\WP_Error {
		$block    = self::block( $request );
		$key      = $request['template'];
		$template = is_string( $key ) ? $this->templates->find( $key ) : null;
		if ( $template?->block !== $block ) {
			return new \WP_Error(
				'lumen_portfolio_default_not_found',
				__( 'The chosen template wasn’t found.', 'lumen-portfolio' ),
				array( 'status' => 400 )
			);
		}

		$this->defaults->set( $block, $template->key );
		return new \WP_REST_Response( array( 'template' => $template->key ) );
	}

	/**
	 * Leaves the block type without a default template.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @phpstan-param \WP_REST_Request<array<string, mixed>> $request
	 */
	public function clear( \WP_REST_Request $request ): \WP_REST_Response {
		$this->defaults->clear( self::block( $request ) );
		return new \WP_REST_Response( array( 'template' => null ) );
	}

	/**
	 * The block type in the address, which only matches existing ones.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @phpstan-param \WP_REST_Request<array<string, mixed>> $request
	 */
	private static function block( \WP_REST_Request $request ): BlockType {
		$value = $request->get_url_params()['block'] ?? null;
		// WordPress matches routes whatever their case.
		return BlockType::from( is_string( $value ) ? strtolower( $value ) : '' );
	}
}
