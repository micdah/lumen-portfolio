<?php

namespace LumenPortfolio\Specs;

use LumenPortfolio\Gallery\Settings as Subject;
use PHPUnit\Framework\Attributes\Test;
use PHPUnit\Framework\TestCase;

final class Settings extends TestCase {

	#[Test]
	public function a_block_without_attributes_uses_the_plugin_defaults(): void {
		self::assertSame(
			array(
				'media'   => array(),
				'columns' => 3,
				'gap'     => 16,
			),
			Subject::resolve( array() )
		);
	}

	#[Test]
	public function stored_values_override_the_defaults(): void {
		$resolved = Subject::resolve(
			array(
				'media'   => array( 12, 7, 30 ),
				'columns' => 5,
				'gap'     => 0,
			)
		);

		self::assertSame( array( 12, 7, 30 ), $resolved['media'] );
		self::assertSame( 5, $resolved['columns'] );
		self::assertSame( 0, $resolved['gap'] );
	}

	#[Test]
	public function out_of_range_values_are_clamped(): void {
		$resolved = Subject::resolve(
			array(
				'columns' => 40,
				'gap'     => -3,
			)
		);

		self::assertSame( 8, $resolved['columns'] );
		self::assertSame( 0, $resolved['gap'] );
	}

	#[Test]
	public function invalid_values_fall_back_to_the_defaults(): void {
		$resolved = Subject::resolve(
			array(
				'media'   => 'not a list',
				'columns' => '4',
				'gap'     => 2.5,
			)
		);

		self::assertSame( array(), $resolved['media'] );
		self::assertSame( 3, $resolved['columns'] );
		self::assertSame( 16, $resolved['gap'] );
	}

	#[Test]
	public function invalid_media_ids_are_dropped_and_the_order_kept(): void {
		$resolved = Subject::resolve( array( 'media' => array( 9, 0, '4', -2, 3 ) ) );

		self::assertSame( array( 9, 3 ), $resolved['media'] );
	}

	#[Test]
	public function a_template_supplies_the_settings_the_block_leaves_unset(): void {
		$resolved = Subject::resolve(
			array( 'gap' => 4 ),
			array(
				'columns' => 5,
				'gap'     => 24,
			)
		);

		self::assertSame( 5, $resolved['columns'] );
		self::assertSame( 4, $resolved['gap'] );
	}

	#[Test]
	public function a_setting_the_template_leaves_unset_uses_the_plugin_default(): void {
		$resolved = Subject::resolve( array(), array( 'columns' => 2 ) );

		self::assertSame( 2, $resolved['columns'] );
		self::assertSame( 16, $resolved['gap'] );
	}

	#[Test]
	public function invalid_template_values_are_ignored_and_out_of_range_ones_clamped(): void {
		$resolved = Subject::resolve(
			array(),
			array(
				'columns' => '5',
				'gap'     => 900,
			)
		);

		self::assertSame( 3, $resolved['columns'] );
		self::assertSame( 64, $resolved['gap'] );
	}

	#[Test]
	public function template_settings_keep_only_valid_known_settings(): void {
		self::assertSame(
			array(
				'columns' => 1,
				'gap'     => 0,
			),
			Subject::template_settings(
				array(
					'gap'     => -5,
					'columns' => 0,
					'media'   => array( 3 ),
					'unknown' => 7,
				)
			)
		);
		self::assertSame( array(), Subject::template_settings( array( 'columns' => 2.5 ) ) );
	}

	#[Test]
	public function only_a_valid_key_links_a_template(): void {
		$key = '0f8fad5b-d9cb-469f-a165-70867728950e';

		self::assertSame( $key, Subject::template_key( array( 'template' => $key ) ) );
		self::assertNull( Subject::template_key( array( 'template' => '' ) ) );
		self::assertNull( Subject::template_key( array( 'template' => 12 ) ) );
		self::assertNull( Subject::template_key( array() ) );
	}
}
