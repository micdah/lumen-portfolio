<?php
/**
 * Server rendering of the Gallery block.
 *
 * @package LumenPortfolio
 */

namespace LumenPortfolio\Gallery;

use LumenPortfolio\Templates\BlockType;
use LumenPortfolio\Templates\TemplateRepository;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Renders the Gallery block's markup (ADR 0007). The editor preview mirrors
 * this markup in src/gallery/GalleryGrid.tsx.
 */
final class Renderer {

	private const CLASS_NAME = 'wp-block-lumen-portfolio-gallery';

	/**
	 * Reads linked templates from the repository.
	 *
	 * @param TemplateRepository $templates Templates.
	 */
	public function __construct( private readonly TemplateRepository $templates ) {}

	/**
	 * The block's HTML, or an empty string when it has no images to show.
	 *
	 * @param array<mixed> $attributes The block's stored attributes.
	 */
	public function render( array $attributes ): string {
		// A missing template falls back to the plugin defaults (ADR 0002).
		$block    = GalleryBlock::from_attributes( $attributes );
		$template = null === $block->template_key ? null : $this->templates->find( $block->template_key );
		if ( BlockType::Gallery !== $template?->block ) {
			$template = null;
		}
		if ( array() === $block->media ) {
			return '';
		}
		$layout = GalleryLayout::resolve( $block->overrides, $template?->settings );

		_prime_post_caches( $block->media );

		// WordPress would prepend `auto` to the lazy images' sizes (see
		// without_auto_sizes()).
		$disable_auto_sizes = static fn(): bool => false;
		add_filter( 'wp_img_tag_add_auto_sizes', $disable_auto_sizes );

		$items  = '';
		$max_px = $this->max_width( $attributes['align'] ?? null );
		foreach ( $block->media as $id ) {
			$items .= $this->item( $id, $layout->columns, $max_px );
		}
		remove_filter( 'wp_img_tag_add_auto_sizes', $disable_auto_sizes );

		if ( '' === $items ) {
			return '';
		}

		$wrapper = get_block_wrapper_attributes(
			array(
				'style' => sprintf(
					'--lumen-portfolio-columns:%d;--lumen-portfolio-gap:%dpx;',
					$layout->columns,
					$layout->gap
				),
			)
		);

		return sprintf(
			'<div %s><ul class="%s__grid">%s</ul></div>',
			$wrapper,
			self::CLASS_NAME,
			$items
		);
	}

	/**
	 * Removes the `auto` that WordPress's content filters prepend to a gallery
	 * image's sizes. `auto` sizes by the tile and ignores the crop, which
	 * picks files too small for landscape images (see Sizes).
	 *
	 * @param string $image An img tag from the content.
	 */
	public static function without_auto_sizes( string $image ): string {
		$tag = new \WP_HTML_Tag_Processor( $image );
		if ( ! $tag->next_tag( array( 'class_name' => self::CLASS_NAME . '__image' ) ) ) {
			return $image;
		}

		$sizes = $tag->get_attribute( 'sizes' );
		if ( ! is_string( $sizes ) || ! wp_sizes_attribute_includes_valid_auto( $sizes ) ) {
			return $image;
		}
		$tag->set_attribute( 'sizes', ltrim( (string) preg_replace( '/^\s*auto\s*,?/i', '', $sizes ) ) );
		return $tag->get_updated_html();
	}

	/**
	 * The widest the gallery gets at its alignment, in pixels, or null when
	 * it spans the screen or the theme doesn't state the width in pixels.
	 *
	 * @param mixed $align The block's alignment attribute.
	 */
	private function max_width( mixed $align ): ?int {
		if ( 'full' === $align ) {
			return null;
		}
		if ( 'wide' === $align ) {
			return self::pixels( wp_get_global_settings( array( 'layout', 'wideSize' ) ) );
		}

		$content = self::pixels( wp_get_global_settings( array( 'layout', 'contentSize' ) ) );
		if ( null !== $content ) {
			return $content;
		}
		global $content_width;
		if ( is_numeric( $content_width ) && $content_width > 0 ) {
			return (int) $content_width;
		}
		return null;
	}

	/**
	 * A CSS length in pixels, or null for other units and values.
	 *
	 * @param mixed $length A theme.json length, such as "645px".
	 */
	private static function pixels( mixed $length ): ?int {
		if ( is_string( $length ) && 1 === preg_match( '/^(\d+(?:\.\d+)?)px$/', trim( $length ), $matches ) ) {
			return (int) ceil( (float) $matches[1] );
		}
		return null;
	}

	/**
	 * One tile, linking to the full image, or an empty string when the
	 * attachment is gone, trashed or isn't an image.
	 *
	 * @param int      $id         Attachment id.
	 * @param int      $columns    Resolved column count.
	 * @param int|null $max_px     The gallery's widest width in pixels, when known.
	 */
	private function item( int $id, int $columns, ?int $max_px ): string {
		if ( ! wp_attachment_is_image( $id ) || 'trash' === get_post_status( $id ) ) {
			return '';
		}
		$url  = wp_get_attachment_url( $id );
		$full = wp_get_attachment_image_src( $id, 'full' );
		if ( false === $url || false === $full ) {
			return '';
		}

		$image = wp_get_attachment_image(
			$id,
			'large',
			false,
			array(
				'class'    => self::CLASS_NAME . '__image',
				'loading'  => 'lazy',
				'decoding' => 'async',
				'sizes'    => Sizes::for_tile( $columns, $full[1], $full[2], $max_px ),
			)
		);
		if ( '' === $image ) {
			return '';
		}

		return sprintf(
			'<li class="%1$s__item"><a class="%1$s__link" href="%2$s"%3$s>%4$s</a></li>',
			self::CLASS_NAME,
			esc_url( $url ),
			$this->label( $id, $url ),
			$image
		);
	}

	/**
	 * An accessible name for the link when the image has no alt text, which
	 * would otherwise leave the link unnamed.
	 *
	 * @param int    $id  Attachment id.
	 * @param string $url The full image's URL.
	 */
	private function label( int $id, string $url ): string {
		$alt = get_post_meta( $id, '_wp_attachment_image_alt', true );
		if ( is_string( $alt ) && '' !== trim( $alt ) ) {
			return '';
		}

		$name = trim( get_the_title( $id ) );
		if ( '' === $name ) {
			$name = wp_basename( $url );
		}
		return sprintf( ' aria-label="%s"', esc_attr( $name ) );
	}
}
