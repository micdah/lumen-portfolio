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
 *
 * @phpstan-type Place array{id: int, title: string, status: string, type: string}
 */
final class TemplateUsage {

	/** Every gallery block's saved markup contains this. */
	private const BLOCK_MARKER = 'wp:lumen-portfolio/gallery';

	/** Posts read per query while counting, so memory stays flat. */
	private const BATCH = 200;

	/** The type given to block widgets, which aren't posts. */
	public const WIDGET = 'widget';

	/**
	 * The places that use a template, by title, or null when the search
	 * failed and nothing is known.
	 *
	 * @param string $key Template key.
	 * @return list<Place>|null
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
		if ( '' !== $wpdb->last_error ) {
			return null;
		}

		$places = array();
		foreach ( self::valid_rows( $rows, array( 'ID', 'post_title', 'post_status', 'post_type' ) ) as $row ) {
			$places[] = array(
				'id'     => (int) $row['ID'],
				'title'  => $row['post_title'],
				'status' => $row['post_status'],
				'type'   => $row['post_type'],
			);
		}
		foreach ( self::widgets() as $number => $content ) {
			if ( in_array( $key, TemplateKey::find_in( $content, array( $key => true ) ), true ) ) {
				$places[] = array(
					'id'     => $number,
					'title'  => self::widget_title( $number ),
					'status' => 'publish',
					'type'   => self::WIDGET,
				);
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
		$wpdb = self::database();
		if ( null === $wpdb ) {
			return null;
		}

		$after = 0;
		do {
			// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- See places().
			$result = $wpdb->get_results(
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
			if ( '' !== $wpdb->last_error ) {
				return null;
			}
			$is_full = is_array( $result ) && count( $result ) === self::BATCH;
			foreach ( self::valid_rows( $result, array( 'ID', 'post_content' ) ) as $row ) {
				$after = max( $after, (int) $row['ID'] );
				foreach ( TemplateKey::find_in( $row['post_content'], $counts ) as $key ) {
					++$counts[ $key ];
				}
			}
		} while ( $is_full );

		foreach ( self::widgets() as $content ) {
			foreach ( TemplateKey::find_in( $content, $counts ) as $key ) {
				++$counts[ $key ];
			}
		}
		return $counts;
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

	/**
	 * The query's rows that hold every column asked for, as strings.
	 *
	 * @param mixed    $result  A get_results() result.
	 * @param string[] $columns Column names.
	 * @return list<array<string, string>>
	 */
	private static function valid_rows( mixed $result, array $columns ): array {
		$rows = array();
		foreach ( is_array( $result ) ? $result : array() as $row ) {
			if ( ! is_array( $row ) ) {
				continue;
			}
			$valid = array();
			foreach ( $columns as $column ) {
				$value = $row[ $column ] ?? null;
				if ( ! is_string( $value ) && ! is_int( $value ) ) {
					continue 2;
				}
				$valid[ $column ] = (string) $value;
			}
			$rows[] = $valid;
		}
		return $rows;
	}
}
