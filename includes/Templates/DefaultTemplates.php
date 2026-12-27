<?php
/**
 * The default template of each block type.
 *
 * @package LumenPortfolio
 */

namespace LumenPortfolio\Templates;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * New blocks link to their type's default template (ADR 0002). A default
 * whose template is gone reads as none.
 */
final class DefaultTemplates {

	/**
	 * Uses the repository to check that a default still exists.
	 *
	 * @param TemplateRepository $templates Templates.
	 */
	public function __construct( private readonly TemplateRepository $templates ) {}

	/**
	 * The key of a block type's default template, or null for none.
	 *
	 * @param BlockType $block Block type.
	 */
	public function get( BlockType $block ): ?string {
		$key = TemplateKey::parse( get_option( self::option( $block ) ) );
		if ( null === $key ) {
			return null;
		}
		$template = $this->templates->find( $key );
		return null !== $template && $template->block === $block ? $key : null;
	}

	/**
	 * Sets a block type's default template.
	 *
	 * @param BlockType $block Block type.
	 * @param string    $key   Template key.
	 */
	public function set( BlockType $block, string $key ): void {
		update_option( self::option( $block ), $key );
	}

	/**
	 * Leaves a block type without a default template.
	 *
	 * @param BlockType $block Block type.
	 */
	public function clear( BlockType $block ): void {
		delete_option( self::option( $block ) );
	}

	/**
	 * Clears every default that is this template, as it is being deleted.
	 *
	 * @param string $key Template key.
	 */
	public function forget( string $key ): void {
		foreach ( BlockType::cases() as $block ) {
			if ( get_option( self::option( $block ) ) === $key ) {
				$this->clear( $block );
			}
		}
	}

	/**
	 * The option that holds a block type's default template.
	 *
	 * @param BlockType $block Block type.
	 */
	private static function option( BlockType $block ): string {
		return 'lumen_portfolio_default_' . $block->value . '_template';
	}
}
