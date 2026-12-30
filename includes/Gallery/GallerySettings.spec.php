<?php

namespace LumenPortfolio\Specs;

use LumenPortfolio\Gallery\GallerySettings as Subject;
use PHPUnit\Framework\Attributes\Test;
use PHPUnit\Framework\TestCase;

final class GallerySettings extends TestCase {

	#[Test]
	public function stored_settings_read_back_the_same(): void {
		$stored = array(
			'columns' => 5,
			'gap'     => 0,
		);

		self::assertSame( $stored, Subject::from_array( $stored )->to_array() );
	}

	#[Test]
	public function an_unset_setting_is_null_and_not_stored(): void {
		$settings = Subject::from_array( array( 'gap' => 4 ) );

		self::assertNull( $settings->columns );
		self::assertSame( 4, $settings->gap );
		self::assertSame( array( 'gap' => 4 ), $settings->to_array() );
	}

	#[Test]
	public function values_are_always_within_their_range(): void {
		$settings = new Subject( 40, -3 );

		self::assertSame( 8, $settings->columns );
		self::assertSame( 0, $settings->gap );
	}

	#[Test]
	public function anything_but_a_whole_number_counts_as_unset(): void {
		$settings = Subject::from_array(
			array(
				'columns' => '4',
				'gap'     => 2.5,
				'media'   => array( 3 ),
				'unknown' => 7,
			)
		);

		self::assertSame( array(), $settings->to_array() );
	}

	#[Test]
	public function limits_have_the_names_the_editor_reads(): void {
		self::assertSame(
			array(
				'default' => 3,
				'min'     => 1,
				'max'     => 8,
			),
			get_object_vars( Subject::limits()['columns'] )
		);
		self::assertSame(
			array(
				'default' => 16,
				'min'     => 0,
				'max'     => 64,
			),
			get_object_vars( Subject::limits()['gap'] )
		);
	}
}
