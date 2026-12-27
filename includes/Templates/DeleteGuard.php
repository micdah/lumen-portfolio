<?php
/**
 * Refuses to delete templates that are in use.
 *
 * @package LumenPortfolio
 */

namespace LumenPortfolio\Templates;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * A template can't be deleted, or trashed, while anything uses it (ADR 0002).
 * The guard sits on WordPress's own delete path, so it holds for every
 * caller, not only the plugin's routes.
 */
final class DeleteGuard {

	/**
	 * Uses the templates, their usage and the defaults.
	 *
	 * @param Repository $templates Templates.
	 * @param Usage      $usage     Where templates are used.
	 * @param Defaults   $defaults  Default templates.
	 */
	public function __construct(
		private readonly Repository $templates,
		private readonly Usage $usage,
		private readonly Defaults $defaults,
	) {}

	/**
	 * Hooks the guard into WordPress.
	 */
	public function register(): void {
		add_filter( 'pre_delete_post', array( $this, 'refuse_if_used' ), 10, 2 );
		add_filter( 'pre_trash_post', array( $this, 'refuse_if_used' ), 10, 2 );
		// The key is post meta, which is already gone when `delete_post` fires.
		add_action( 'before_delete_post', array( $this, 'forget' ), 10, 2 );
		add_action( 'deleted_post', array( $this, 'flush' ), 10, 2 );
	}

	/**
	 * Returns false, which stops the delete, for a template in use.
	 *
	 * @param mixed    $check A value another filter returned.
	 * @param \WP_Post $post  The post about to be deleted.
	 */
	public function refuse_if_used( mixed $check, \WP_Post $post ): mixed {
		if ( PostType::NAME !== $post->post_type ) {
			return $check;
		}
		$key = Key::parse( get_post_meta( $post->ID, PostType::META_KEY, true ) );
		if ( null !== $key && $this->usage->is_used( $key ) ) {
			return false;
		}
		return $check;
	}

	/**
	 * Clears the default when the default template is deleted.
	 *
	 * @param int      $id   Post id.
	 * @param \WP_Post $post The post being deleted.
	 */
	public function forget( int $id, \WP_Post $post ): void {
		if ( PostType::NAME !== $post->post_type ) {
			return;
		}
		$key = Key::parse( get_post_meta( $id, PostType::META_KEY, true ) );
		if ( null !== $key ) {
			$this->defaults->forget( $key );
		}
	}

	/**
	 * Forgets the loaded templates once one is deleted.
	 *
	 * @param int      $id   Post id.
	 * @param \WP_Post $post The deleted post.
	 */
	public function flush( int $id, \WP_Post $post ): void {
		if ( PostType::NAME === $post->post_type ) {
			$this->templates->flush();
		}
	}
}
