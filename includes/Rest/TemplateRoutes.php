<?php
/**
 * REST routes for templates.
 *
 * @package LumenPortfolio
 */

namespace LumenPortfolio\Rest;

use LumenPortfolio\Templates\BlockType;
use LumenPortfolio\Templates\DefaultTemplates;
use LumenPortfolio\Templates\Template;
use LumenPortfolio\Templates\TemplateRepository;
use LumenPortfolio\Templates\TemplateText;
use LumenPortfolio\Templates\TemplateUsage;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Lists, creates, edits and deletes templates, and lists where one is used.
 * Anyone who can edit posts can read templates, to pick one in the editor;
 * only template managers can change them.
 *
 * @phpstan-import-type Place from TemplateUsage
 */
final class TemplateRoutes {

	public const NAMESPACE = 'lumen-portfolio/v1';

	private const KEY_PATTERN = '(?P<key>[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})';

	/**
	 * Uses the templates, their usage and the defaults.
	 *
	 * @param TemplateRepository $templates Templates.
	 * @param TemplateUsage      $usage     Where templates are used.
	 * @param DefaultTemplates   $defaults  Default templates.
	 */
	public function __construct(
		private readonly TemplateRepository $templates,
		private readonly TemplateUsage $usage,
		private readonly DefaultTemplates $defaults,
	) {}

	/**
	 * Registers the routes.
	 */
	public function register(): void {
		$fields = array(
			'name'        => array(
				'type'              => 'string',
				// A sanitizer of its own turns WordPress's type check off. The
				// check skips null and repeated parameters, which still reach
				// the sanitizer, before any permission check.
				'validate_callback' => 'rest_validate_request_arg',
				'sanitize_callback' => static fn( mixed $text ): ?string => is_string( $text ) ? TemplateText::line( $text ) : null,
			),
			'description' => array(
				'type'              => 'string',
				'validate_callback' => 'rest_validate_request_arg',
				'sanitize_callback' => static fn( mixed $text ): ?string => is_string( $text ) ? TemplateText::lines( $text ) : null,
			),
			'settings'    => array( 'type' => 'object' ),
		);

		register_rest_route(
			self::NAMESPACE,
			'/templates',
			array(
				array(
					'methods'             => \WP_REST_Server::READABLE,
					'callback'            => array( $this, 'list' ),
					'permission_callback' => array( $this, 'can_read' ),
					'args'                => array(
						'block' => array(
							'type'    => 'string',
							'enum'    => BlockType::values(),
							'default' => BlockType::Gallery->value,
						),
						'usage' => array(
							'type'    => 'boolean',
							'default' => false,
						),
					),
				),
				array(
					'methods'             => \WP_REST_Server::CREATABLE,
					'callback'            => array( $this, 'create' ),
					'permission_callback' => array( $this, 'can_manage' ),
					'args'                => array(
						'block' => array(
							'type'    => 'string',
							'enum'    => BlockType::values(),
							'default' => BlockType::Gallery->value,
						),
					) + $fields,
				),
			)
		);

		register_rest_route(
			self::NAMESPACE,
			'/templates/' . self::KEY_PATTERN,
			array(
				array(
					'methods'             => \WP_REST_Server::READABLE,
					'callback'            => array( $this, 'read' ),
					'permission_callback' => array( $this, 'can_read' ),
				),
				array(
					'methods'             => \WP_REST_Server::EDITABLE,
					'callback'            => array( $this, 'update' ),
					'permission_callback' => array( $this, 'can_manage' ),
					'args'                => $fields,
				),
				array(
					'methods'             => \WP_REST_Server::DELETABLE,
					'callback'            => array( $this, 'delete' ),
					'permission_callback' => array( $this, 'can_manage' ),
				),
			)
		);

		register_rest_route(
			self::NAMESPACE,
			'/templates/' . self::KEY_PATTERN . '/usage',
			array(
				'methods'             => \WP_REST_Server::READABLE,
				'callback'            => array( $this, 'places' ),
				'permission_callback' => array( $this, 'can_manage' ),
			)
		);
	}

	/**
	 * Whether the user may read templates.
	 */
	public function can_read(): bool {
		return current_user_can( 'edit_posts' );
	}

	/**
	 * Whether the user may change templates.
	 */
	public function can_manage(): bool {
		return current_user_can( Template::MANAGE_CAPABILITY );
	}

	/**
	 * A block type's templates, with usage counts when asked for by a manager.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @phpstan-param \WP_REST_Request<array<string, mixed>> $request
	 */
	public function list( \WP_REST_Request $request ): \WP_REST_Response|\WP_Error {
		$templates = $this->templates->for_block( self::block( $request['block'] ) );
		$counts    = null;
		if ( true === $request['usage'] && $this->can_manage() ) {
			$counts = $this->usage->counts( array_map( static fn( Template $template ): string => $template->key, $templates ) );
			if ( null === $counts ) {
				return self::search_failed();
			}
		}

		return new \WP_REST_Response(
			array_map(
				fn( Template $template ): array => $this->item( $template, $counts[ $template->key ] ?? null ),
				$templates
			)
		);
	}

	/**
	 * One template.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @phpstan-param \WP_REST_Request<array<string, mixed>> $request
	 */
	public function read( \WP_REST_Request $request ): \WP_REST_Response|\WP_Error {
		$template = $this->find( $request );
		if ( $template instanceof \WP_Error ) {
			return $template;
		}
		return new \WP_REST_Response( $this->item( $template, $this->can_manage() ? $this->count( $template ) : null ) );
	}

	/**
	 * Creates a template.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @phpstan-param \WP_REST_Request<array<string, mixed>> $request
	 */
	public function create( \WP_REST_Request $request ): \WP_REST_Response|\WP_Error {
		$name = self::name( $request['name'] ?? null );
		if ( $name instanceof \WP_Error ) {
			return $name;
		}

		$block    = self::block( $request['block'] );
		$template = $this->templates->create(
			$block,
			$name,
			is_string( $request['description'] ) ? $request['description'] : '',
			$block->settings( is_array( $request['settings'] ) ? $request['settings'] : array() )
		);
		if ( $template instanceof \WP_Error ) {
			return $template;
		}
		$response = new \WP_REST_Response( $this->item( $template, 0 ) );
		$response->set_status( 201 );
		return $response;
	}

	/**
	 * Updates a template.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @phpstan-param \WP_REST_Request<array<string, mixed>> $request
	 */
	public function update( \WP_REST_Request $request ): \WP_REST_Response|\WP_Error {
		$template = $this->find( $request );
		if ( $template instanceof \WP_Error ) {
			return $template;
		}

		$name = null;
		if ( $request->has_param( 'name' ) ) {
			$name = self::name( $request['name'] );
			if ( $name instanceof \WP_Error ) {
				return $name;
			}
		}

		$updated = $this->templates->update(
			$template,
			$name,
			is_string( $request['description'] ) ? $request['description'] : null,
			is_array( $request['settings'] ) ? $template->block->settings( $request['settings'] ) : null
		);
		if ( $updated instanceof \WP_Error ) {
			return $updated;
		}
		return new \WP_REST_Response( $this->item( $updated, $this->count( $updated ) ) );
	}

	/**
	 * Deletes a template, or refuses with the places that use it.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @phpstan-param \WP_REST_Request<array<string, mixed>> $request
	 */
	public function delete( \WP_REST_Request $request ): \WP_REST_Response|\WP_Error {
		$template = $this->find( $request );
		if ( $template instanceof \WP_Error ) {
			return $template;
		}

		// TemplateDeleteGuard refuses a template in use; the refusal lists its places.
		$was_default = $this->defaults->get( $template->block ) === $template->key;
		if ( ! $this->templates->delete( $template ) ) {
			$places = $this->usage->places( $template->key );
			if ( null === $places ) {
				return self::search_failed();
			}
			if ( array() !== $places ) {
				return new \WP_Error(
					'lumen_portfolio_template_in_use',
					__( 'The template is in use, so it can’t be deleted.', 'lumen-portfolio' ),
					array(
						'status' => 409,
						'places' => array_map( array( self::class, 'place' ), $places ),
					)
				);
			}
			return new \WP_Error(
				'lumen_portfolio_template_not_deleted',
				__( 'The template couldn’t be deleted.', 'lumen-portfolio' ),
				array( 'status' => 500 )
			);
		}//end if
		return new \WP_REST_Response(
			array(
				'deleted'    => true,
				'key'        => $template->key,
				'wasDefault' => $was_default,
			)
		);
	}

	/**
	 * The places that use a template.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @phpstan-param \WP_REST_Request<array<string, mixed>> $request
	 */
	public function places( \WP_REST_Request $request ): \WP_REST_Response|\WP_Error {
		$template = $this->find( $request );
		if ( $template instanceof \WP_Error ) {
			return $template;
		}
		$places = $this->usage->places( $template->key );
		if ( null === $places ) {
			return self::search_failed();
		}
		return new \WP_REST_Response( array_map( array( self::class, 'place' ), $places ) );
	}

	/**
	 * The requested template, or a "not found" error.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @phpstan-param \WP_REST_Request<array<string, mixed>> $request
	 */
	private function find( \WP_REST_Request $request ): Template|\WP_Error {
		// From the path only: a parameter of the same name would replace it.
		$template = $this->templates->find( self::text( $request->get_url_params()['key'] ?? null ) );
		if ( null === $template ) {
			return new \WP_Error(
				'lumen_portfolio_template_not_found',
				__( 'The template wasn’t found.', 'lumen-portfolio' ),
				array( 'status' => 404 )
			);
		}
		return $template;
	}

	/**
	 * A template as the routes return it.
	 *
	 * @param Template $template The template.
	 * @param int|null $usage    How many places use it, when counted.
	 * @return array<string, mixed>
	 */
	private function item( Template $template, ?int $usage ): array {
		$item = array(
			'key'         => $template->key,
			'block'       => $template->block->value,
			'name'        => $template->name,
			'description' => $template->description,
			// An object even when empty, so clients can read it by setting name.
			'settings'    => (object) $template->settings->to_array(),
			'isDefault'   => $this->defaults->get( $template->block ) === $template->key,
		);
		if ( null !== $usage ) {
			$item['usage'] = $usage;
		}
		return $item;
	}

	/**
	 * How many places use a template, or null when that isn't known.
	 *
	 * @param Template $template The template.
	 */
	private function count( Template $template ): ?int {
		$counts = $this->usage->counts( array( $template->key ) );
		return $counts[ $template->key ] ?? null;
	}

	/**
	 * The error for a search that failed, rather than one that found nothing.
	 */
	private static function search_failed(): \WP_Error {
		return new \WP_Error(
			'lumen_portfolio_usage_unknown',
			__( 'Where the template is used couldn’t be checked. Try again.', 'lumen-portfolio' ),
			array( 'status' => 500 )
		);
	}

	/**
	 * The requested block type. The route's schema has validated it and
	 * defaults to the gallery.
	 *
	 * @param mixed $value Parameter value.
	 */
	private static function block( mixed $value ): BlockType {
		return BlockType::tryFrom( self::text( $value ) ) ?? BlockType::Gallery;
	}

	/**
	 * A request parameter as a string; the route's schema has validated it.
	 *
	 * @param mixed $value Parameter value.
	 */
	private static function text( mixed $value ): string {
		return is_string( $value ) ? $value : '';
	}

	/**
	 * A required, trimmed template name.
	 *
	 * @param mixed $name The submitted name.
	 */
	private static function name( mixed $name ): string|\WP_Error {
		$name = is_string( $name ) ? trim( $name ) : '';
		if ( '' === $name ) {
			return new \WP_Error(
				'lumen_portfolio_template_name_missing',
				__( 'Enter a name for the template.', 'lumen-portfolio' ),
				array( 'status' => 400 )
			);
		}
		return $name;
	}

	/**
	 * A place as the routes return it, with labels and a link to edit it.
	 *
	 * @param array $place A place that uses a template.
	 * @phpstan-param Place $place
	 * @return array<string, mixed>
	 */
	private static function place( array $place ): array {
		// WordPress refuses these screens for some themes and post types.
		if ( TemplateUsage::WIDGET === $place['type'] ) {
			$edit = current_theme_supports( 'widgets' ) ? admin_url( 'widgets.php' ) : null;
		} elseif ( 'trash' === $place['status'] ) {
			$edit = in_array( $place['type'], get_post_types( array( 'show_ui' => true ) ), true )
				? admin_url( 'edit.php?post_status=trash&post_type=' . rawurlencode( $place['type'] ) )
				: null;
		} else {
			$edit = get_edit_post_link( $place['id'], 'raw' );
		}

		return array(
			'id'          => $place['id'],
			'title'       => '' !== trim( $place['title'] ) ? TemplateText::decode( $place['title'] ) : __( '(no title)', 'lumen-portfolio' ),
			'status'      => $place['status'],
			'statusLabel' => self::status_label( $place['status'] ),
			'type'        => $place['type'],
			'typeLabel'   => self::type_label( $place['type'] ),
			'editUrl'     => is_string( $edit ) ? $edit : '',
		);
	}

	/**
	 * A post status as the where-used list names it.
	 *
	 * @param string $status Post status.
	 */
	private static function status_label( string $status ): string {
		switch ( $status ) {
			case 'publish':
				return __( 'Published', 'lumen-portfolio' );
			case 'draft':
				return __( 'Draft', 'lumen-portfolio' );
			case 'auto-draft':
				return __( 'Unsaved draft', 'lumen-portfolio' );
			case 'pending':
				return __( 'Pending review', 'lumen-portfolio' );
			case 'future':
				return __( 'Scheduled', 'lumen-portfolio' );
			case 'private':
				return __( 'Private', 'lumen-portfolio' );
			case 'trash':
				return __( 'In trash', 'lumen-portfolio' );
		}
		$object = get_post_status_object( $status );
		return null !== $object && is_string( $object->label ) ? $object->label : $status;
	}

	/**
	 * A post type as the where-used list names it.
	 *
	 * @param string $type Post type.
	 */
	private static function type_label( string $type ): string {
		switch ( $type ) {
			case 'wp_block':
				return __( 'Pattern', 'lumen-portfolio' );
			case 'wp_template':
				return __( 'Site template', 'lumen-portfolio' );
			case 'wp_template_part':
				return __( 'Template part', 'lumen-portfolio' );
			case TemplateUsage::WIDGET:
				return __( 'Widget', 'lumen-portfolio' );
		}
		$object = get_post_type_object( $type );
		$label  = null !== $object ? $object->labels->singular_name : null;
		return is_string( $label ) ? $label : $type;
	}
}
