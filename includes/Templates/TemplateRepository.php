<?php
/**
 * Loading and saving templates.
 *
 * @package LumenPortfolio
 */

namespace LumenPortfolio\Templates;

use LumenPortfolio\Gallery\Settings;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Templates by key. A site has few templates, so all of them load once per
 * request, and a page with many galleries reads each template once.
 */
final class TemplateRepository {

	/**
	 * Templates by key, once loaded.
	 *
	 * @var array<string, Template>|null
	 */
	private ?array $templates = null;

	/**
	 * The template with this key, or null when there is none.
	 *
	 * @param string $key Template key.
	 */
	public function find( string $key ): ?Template {
		return $this->all()[ $key ] ?? null;
	}

	/**
	 * A block type's templates, by name.
	 *
	 * @param BlockType $block Block type.
	 * @return list<Template>
	 */
	public function for_block( BlockType $block ): array {
		$templates = array_values(
			array_filter(
				$this->all(),
				static fn( Template $template ): bool => $template->block === $block
			)
		);
		usort(
			$templates,
			static fn( Template $a, Template $b ): int => strnatcasecmp( $a->name, $b->name )
		);
		return $templates;
	}

	/**
	 * Creates a template with a new key. Its name must be free, so people can
	 * tell templates apart.
	 *
	 * @param BlockType    $block       Block type.
	 * @param string       $name        Name.
	 * @param string       $description Description.
	 * @param array<mixed> $settings    Settings to set; invalid ones are dropped.
	 */
	public function create( BlockType $block, string $name, string $description, array $settings ): Template|\WP_Error {
		if ( $this->is_taken( $name, $block ) ) {
			return self::name_taken( $name );
		}

		$id              = wp_insert_post(
			array(
				'post_type'    => TemplatePostType::NAME,
				'post_status'  => 'publish',
				// WordPress unslashes post fields, so a backslash in a name would be lost.
				'post_title'   => wp_slash( TemplateText::encode( $name ) ),
				'post_excerpt' => wp_slash( TemplateText::encode( $description ) ),
				'meta_input'   => array(
					TemplatePostType::META_KEY      => wp_generate_uuid4(),
					TemplatePostType::META_BLOCK    => $block->value,
					TemplatePostType::META_SETTINGS => self::settings( $block, $settings ),
				),
			),
			true
		);
		$this->templates = null;
		if ( is_wp_error( $id ) ) {
			return $id;
		}
		return $this->by_id( $id );
	}

	/**
	 * Updates a template. A null field is left as it is; settings are
	 * replaced as a whole, so a setting missing from them becomes unset.
	 *
	 * @param Template          $template    The template.
	 * @param string|null       $name        New name.
	 * @param string|null       $description New description.
	 * @param array<mixed>|null $settings    New settings.
	 */
	public function update( Template $template, ?string $name, ?string $description, ?array $settings ): Template|\WP_Error {
		// An import can bring in a second template with the same name, which
		// must stay editable without renaming it.
		$is_renamed = null !== $name && ! TemplateText::is_same( $name, $template->name );
		if ( $is_renamed && $this->is_taken( $name, $template->block ) ) {
			return self::name_taken( $name );
		}

		$post = array( 'ID' => $template->id );
		if ( null !== $name ) {
			$post['post_title'] = wp_slash( TemplateText::encode( $name ) );
		}
		if ( null !== $description ) {
			$post['post_excerpt'] = wp_slash( TemplateText::encode( $description ) );
		}
		$result = wp_update_post( $post, true );
		if ( is_wp_error( $result ) ) {
			return $result;
		}
		if ( null !== $settings ) {
			update_post_meta( $template->id, TemplatePostType::META_SETTINGS, self::settings( $template->block, $settings ) );
		}
		$this->templates = null;
		return $this->by_id( $template->id );
	}

	/**
	 * Deletes a template for good. Returns false when it was refused, such
	 * as while the template is in use (see TemplateDeleteGuard).
	 *
	 * @param Template $template The template.
	 */
	public function delete( Template $template ): bool {
		$deleted         = wp_delete_post( $template->id, true );
		$this->templates = null;
		return $deleted instanceof \WP_Post;
	}

	/**
	 * Forgets the loaded templates, after a change made elsewhere.
	 */
	public function flush(): void {
		$this->templates = null;
	}

	/**
	 * Whether a template for this block type has this name.
	 *
	 * @param string    $name  Name to look for.
	 * @param BlockType $block Block type.
	 */
	private function is_taken( string $name, BlockType $block ): bool {
		foreach ( $this->for_block( $block ) as $template ) {
			if ( TemplateText::is_same( $template->name, $name ) ) {
				return true;
			}
		}
		return false;
	}

	/**
	 * The error for a name another template has.
	 *
	 * @param string $name The name.
	 */
	private static function name_taken( string $name ): \WP_Error {
		return new \WP_Error(
			'lumen_portfolio_template_name_taken',
			/* translators: %s: template name. */
			sprintf( __( 'There is already a template named “%s”. Choose another name.', 'lumen-portfolio' ), $name ),
			array( 'status' => 409 )
		);
	}

	/**
	 * A template read back by post id after a write.
	 *
	 * @param int $id Post id.
	 */
	private function by_id( int $id ): Template|\WP_Error {
		foreach ( $this->all() as $template ) {
			if ( $template->id === $id ) {
				return $template;
			}
		}
		return new \WP_Error( 'lumen_portfolio_template_not_saved', __( 'The template couldn’t be saved.', 'lumen-portfolio' ) );
	}

	/**
	 * Every template, by key.
	 *
	 * @return array<string, Template>
	 */
	private function all(): array {
		if ( null !== $this->templates ) {
			return $this->templates;
		}

		$posts = get_posts(
			array(
				'post_type'   => TemplatePostType::NAME,
				'post_status' => 'publish',
				'numberposts' => -1,
				'orderby'     => 'ID',
				'order'       => 'ASC',
			)
		);

		$this->templates = array();
		foreach ( $posts as $post ) {
			$template = self::from_post( $post );
			// The first template keeps a key that an import duplicated.
			if ( null !== $template && ! isset( $this->templates[ $template->key ] ) ) {
				$this->templates[ $template->key ] = $template;
			}
		}
		return $this->templates;
	}

	/**
	 * A template from its post, or null when the post isn't a valid one.
	 *
	 * @param \WP_Post $post Template post.
	 */
	private static function from_post( \WP_Post $post ): ?Template {
		$key   = TemplateKey::parse( get_post_meta( $post->ID, TemplatePostType::META_KEY, true ) );
		$block = get_post_meta( $post->ID, TemplatePostType::META_BLOCK, true );
		$block = is_string( $block ) ? BlockType::tryFrom( $block ) : null;
		if ( null === $key || null === $block ) {
			return null;
		}

		$settings = get_post_meta( $post->ID, TemplatePostType::META_SETTINGS, true );
		return new Template(
			$post->ID,
			$key,
			$block,
			TemplateText::decode( $post->post_title ),
			TemplateText::decode( $post->post_excerpt ),
			self::settings( $block, is_array( $settings ) ? $settings : array() )
		);
	}

	/**
	 * The valid settings for a block type's template.
	 *
	 * @param BlockType    $block    Block type.
	 * @param array<mixed> $settings Stored or submitted settings.
	 * @return array{columns?: int, gap?: int}
	 */
	private static function settings( BlockType $block, array $settings ): array {
		// No default, so a new block type can't be forgotten here.
		return match ( $block ) {
			BlockType::Gallery => Settings::template_settings( $settings ),
		};
	}
}
