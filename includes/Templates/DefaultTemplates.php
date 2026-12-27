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

	public const OPTION = 'lumen_portfolio_default_templates';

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
		$key = TemplateKey::parse( $this->stored()[ $block->value ] ?? null );
		if ( null === $key ) {
			return null;
		}
		$template = $this->templates->find( $key );
		return null !== $template && $template->block === $block ? $key : null;
	}

	/**
	 * Sets or clears a block type's default template.
	 *
	 * @param BlockType   $block Block type.
	 * @param string|null $key   Template key, or null for none.
	 */
	public function set( BlockType $block, ?string $key ): void {
		$stored = $this->stored();
		if ( null === $key ) {
			unset( $stored[ $block->value ] );
		} else {
			$stored[ $block->value ] = $key;
		}
		if ( array() === $stored ) {
			delete_option( self::OPTION );
		} else {
			update_option( self::OPTION, $stored );
		}
	}

	/**
	 * Clears every default that is this template, as it is being deleted.
	 *
	 * @param string $key Template key.
	 */
	public function forget( string $key ): void {
		$stored = $this->stored();
		foreach ( BlockType::cases() as $block ) {
			if ( ( $stored[ $block->value ] ?? null ) === $key ) {
				$this->set( $block, null );
			}
		}
	}

	/**
	 * The stored defaults, by block type.
	 *
	 * @return array<string, mixed>
	 */
	private function stored(): array {
		$stored = get_option( self::OPTION, array() );
		if ( ! is_array( $stored ) ) {
			return array();
		}
		$valid = array();
		foreach ( $stored as $block => $key ) {
			if ( is_string( $block ) ) {
				$valid[ $block ] = $key;
			}
		}
		return $valid;
	}
}
