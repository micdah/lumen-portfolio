<?php

namespace LumenPortfolio\Specs;

use LumenPortfolio\Templates\TemplatePlace as Subject;
use PHPUnit\Framework\Attributes\Test;
use PHPUnit\Framework\TestCase;

final class TemplatePlace extends TestCase {

	private const ROW = array(
		'ID'          => '42',
		'post_title'  => 'Summer',
		'post_status' => 'draft',
		'post_type'   => 'page',
	);

	#[Test]
	public function reads_a_row_of_the_posts_table(): void {
		$place = Subject::from_row( self::ROW );

		self::assertSame( 42, $place?->id );
		self::assertSame( 'Summer', $place->title );
		self::assertSame( 'draft', $place->status );
		self::assertSame( 'page', $place->type );
	}

	#[Test]
	public function a_row_without_every_column_is_no_place(): void {
		foreach ( array_keys( self::ROW ) as $column ) {
			self::assertNull( Subject::from_row( array_diff_key( self::ROW, array( $column => '' ) ) ) );
		}
	}
}
