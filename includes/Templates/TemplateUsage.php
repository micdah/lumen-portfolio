<?php
/**
 * Where templates are used.
 *
 * @package LumenPortfolio
 */

namespace LumenPortfolio\Templates;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Finds the posts whose saved content refers to a template, by searching
 * the content itself. Unlike an index, the search can't miss content saved
 * while the plugin was inactive, imported or written to the database
 * directly (ADR 0002).
 *
 * References are counted conservatively: every post type and status,
 * including drafts, trash, patterns and site-editor templates, and block
 * widgets. Revisions aren't places a template is used.
 */
final class TemplateUsage {

	/** Every gallery block's saved markup contains this. */
	private const BLOCK_MARKER = 'wp:lumen-portfolio/gallery';

	/** Posts read per query while counting, so memory stays flat. */
	private const BATCH = 200;

	/**
	 * The places that use a template, by title, or null when the search
	 * failed and nothing is known.
	 *
	 * @param string $key Template key.
	 * @return list<TemplatePlace>|null
	 */
	public function places( string $key ): ?array {
		$wpdb = self::database();
		if ( null === $wpdb ) {
			return null;
		}

		// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- A search of the content itself; it must see every post type and status, which WP_Query can't search, and must never be stale.
		$rows = $wpdb->get_results(
			$wpdb->prepare(
				"SELECT ID, post_title, post_status, post_type FROM %i
				WHERE post_type NOT IN ( 'revision', %s )
				AND post_content LIKE %s AND post_content LIKE %s
				ORDER BY post_title ASC, ID ASC",
				$wpdb->posts,
				TemplatePostType::NAME,
				'%' . $wpdb->esc_like( self::BLOCK_MARKER ) . '%',
				'%' . $wpdb->esc_like( $key ) . '%'
			),
			ARRAY_A
		);
		if ( ! is_array( $rows ) || '' !== $wpdb->last_error ) {
			return null;
		}

		$places = array();
		foreach ( $rows as $row ) {
			$place = TemplatePlace::from_row( $row );
			if ( null === $place ) {
				return null;
			}
			$places[] = $place;
		}
		foreach ( self::widgets() as $number => $content ) {
			if ( in_array( $key, TemplateKey::find_in( $content ), true ) ) {
				$places[] = new TemplatePlace( $number, self::widget_title( $number ), 'publish', TemplatePlace::WIDGET );
			}
		}
		return $places;
	}

	/**
	 * Whether anything uses a template. A failed search counts as a use, so
	 * it never lets a template be deleted.
	 *
	 * @param string $key Template key.
	 */
	public function is_used( string $key ): bool {
		return array() !== $this->places( $key );
	}

	/**
	 * How many places use each template, or null when the search failed.
	 * Each post is read once, however many templates are counted.
	 *
	 * @param string[] $keys Template keys.
	 * @return array<string, int>|null
	 */
	public function counts( array $keys ): ?array {
		$counts = array_fill_keys( $keys, 0 );
		if ( array() === $keys ) {
			return $counts;
		}

		$after = 0;
		do {
			$posts = self::posts( $after );
			if ( null === $posts ) {
				return null;
			}
			$is_full = count( $posts ) === self::BATCH;
			foreach ( $posts as $id => $content ) {
				$after  = $id;
				$counts = self::count_uses( $counts, $content );
			}
		} while ( $is_full );

		foreach ( self::widgets() as $content ) {
			$counts = self::count_uses( $counts, $content );
		}
		return $counts;
	}

	/**
	 * The counts with one more place, for each counted template it uses.
	 *
	 * @param array<string, int> $counts  Number of places, by template key.
	 * @param string             $content The place's saved content.
	 * @return array<string, int>
	 */
	private static function count_uses( array $counts, string $content ): array {
		foreach ( TemplateKey::find_in( $content ) as $key ) {
			if ( array_key_exists( $key, $counts ) ) {
				++$counts[ $key ];
			}
		}
		return $counts;
	}

	/**
	 * The content of the next batch of posts that hold a gallery, by post id
	 * in ascending order, or null when the search failed.
	 *
	 * @param int $after The post id to continue after.
	 * @return array<int, string>|null
	 */
	private static function posts( int $after ): ?array {
		$wpdb = self::database();
		if ( null === $wpdb ) {
			return null;
		}

		// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- See places().
		$rows = $wpdb->get_results(
			$wpdb->prepare(
				"SELECT ID, post_content FROM %i
				WHERE ID > %d AND post_type NOT IN ( 'revision', %s )
				AND post_content LIKE %s
				ORDER BY ID ASC LIMIT %d",
				$wpdb->posts,
				$after,
				TemplatePostType::NAME,
				'%' . $wpdb->esc_like( self::BLOCK_MARKER ) . '%',
				self::BATCH
			),
			ARRAY_A
		);
		if ( ! is_array( $rows ) || '' !== $wpdb->last_error ) {
			return null;
		}

		$posts = array();
		foreach ( $rows as $row ) {
			$id      = $row['ID'] ?? null;
			$content = $row['post_content'] ?? null;
			if ( ! is_numeric( $id ) || ! is_string( $content ) ) {
				return null;
			}
			$posts[ (int) $id ] = $content;
		}
		return $posts;
	}

	/**
	 * The content of the block widgets that hold a gallery, by widget number.
	 * Widgets live in an option, not in posts.
	 *
	 * @return array<int, string>
	 */
	private static function widgets(): array {
		$instances = get_option( 'widget_block', array() );
		$widgets   = array();
		foreach ( is_array( $instances ) ? $instances : array() as $number => $instance ) {
			$content = is_array( $instance ) ? ( $instance['content'] ?? null ) : null;
			if ( is_int( $number ) && is_string( $content ) && str_contains( $content, self::BLOCK_MARKER ) ) {
				$widgets[ $number ] = $content;
			}
		}
		return $widgets;
	}

	/**
	 * A block widget's title, naming the area it is in. Widgets stay stored
	 * when they are inactive, or the theme has no widget areas.
	 *
	 * @param int $number Widget number.
	 */
	private static function widget_title( int $number ): string {
		global $wp_registered_sidebars;

		$areas = get_option( 'sidebars_widgets', array() );
		foreach ( is_array( $areas ) ? $areas : array() as $area => $widgets ) {
			$sidebar = is_array( $wp_registered_sidebars ) ? ( $wp_registered_sidebars[ $area ] ?? null ) : null;
			$name    = is_array( $sidebar ) ? ( $sidebar['name'] ?? null ) : null;
			if ( is_string( $name ) && is_array( $widgets ) && in_array( 'block-' . $number, $widgets, true ) ) {
				/* translators: %s: widget area name, such as "Footer". */
				return sprintf( __( 'Block widget in %s', 'lumen-portfolio' ), $name );
			}
		}
		return __( 'Inactive block widget', 'lumen-portfolio' );
	}

	/**
	 * WordPress's database connection.
	 */
	private static function database(): ?\wpdb {
		global $wpdb;
		return $wpdb instanceof \wpdb ? $wpdb : null;
	}
}
