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
}
