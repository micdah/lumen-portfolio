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
 * New blocks link to their type's default template (ADR 0002).
 */
final class DefaultTemplates {

	/**
	 * The key of a block type's default template, or null for none.
	 *
	 * @param BlockType $block Block type.
	 */
	public function get( BlockType $block ): ?string {
		return TemplateKey::parse( get_option( self::option( $block ) ) );
	}

	/**
	 * Makes a template the default for its own block type, which never changes.
	 *
	 * @param Template $template The template.
	 */
	public function set( Template $template ): void {
		update_option( self::option( $template->block ), $template->key );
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
			if ( $this->get( $block ) === $key ) {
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
