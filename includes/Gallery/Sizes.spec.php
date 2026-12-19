<?php

namespace LumenPortfolio\Specs;

use LumenPortfolio\Gallery\Sizes as Subject;
use PHPUnit\Framework\Attributes\Test;
use PHPUnit\Framework\TestCase;

final class Sizes extends TestCase {

	#[Test]
	public function sizes_a_square_image_by_the_tile_width(): void {
		self::assertSame( '(max-width: 420px) 280px, 33.33vw', Subject::for_tile( 3, 1000, 1000 ) );
	}

	#[Test]
	public function sizes_a_landscape_image_by_its_cropped_width(): void {
		self::assertSame( '(max-width: 420px) 420px, 50vw', Subject::for_tile( 3, 1500, 1000 ) );
	}

	#[Test]
	public function sizes_a_portrait_image_by_the_tile_width(): void {
		self::assertSame( '(max-width: 560px) 280px, 25vw', Subject::for_tile( 4, 1000, 1500 ) );
	}

	#[Test]
	public function a_single_column_needs_no_breakpoint(): void {
		self::assertSame( '150vw', Subject::for_tile( 1, 1500, 1000 ) );
	}

	#[Test]
	public function stops_growing_at_the_content_width(): void {
		self::assertSame(
			'(min-width: 645px) 322.5px, (max-width: 420px) 420px, 50vw',
			Subject::for_tile( 3, 1500, 1000, 645 )
		);
	}

	#[Test]
	public function counts_only_the_columns_that_fit_the_content_width(): void {
		self::assertSame(
			'(min-width: 645px) 161.25px, (max-width: 1120px) 280px, 12.5vw',
			Subject::for_tile( 8, 1000, 1000, 645 )
		);
	}

	#[Test]
	public function a_single_column_stops_at_the_content_width_too(): void {
		self::assertSame( '(min-width: 600px) 600px, 100vw', Subject::for_tile( 1, 800, 800, 600 ) );
	}

	#[Test]
	public function unknown_dimensions_size_as_square(): void {
		self::assertSame( '(max-width: 280px) 280px, 50vw', Subject::for_tile( 2, 0, 0 ) );
	}
}
