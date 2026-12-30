<?php

namespace LumenPortfolio\Specs;

use LumenPortfolio\Gallery\GalleryAlign;
use LumenPortfolio\Gallery\GalleryBlock as Subject;
use PHPUnit\Framework\Attributes\Test;
use PHPUnit\Framework\TestCase;

final class GalleryBlock extends TestCase {

	private const KEY = '0f8fad5b-d9cb-469f-a165-70867728950e';

	#[Test]
	public function reads_the_stored_attributes(): void {
		$block = Subject::from_attributes(
			array(
				'media'    => array( 12, 7, 30 ),
				'template' => self::KEY,
				'columns'  => 5,
				'align'    => 'wide',
			)
		);

		self::assertSame( array( 12, 7, 30 ), $block->media );
		self::assertSame( self::KEY, $block->template_key );
		self::assertSame( GalleryAlign::Wide, $block->align );
		self::assertSame( array( 'columns' => 5 ), $block->overrides->to_array() );
	}

	#[Test]
	public function a_block_without_attributes_is_empty(): void {
		$block = Subject::from_attributes( array() );

		self::assertSame( array(), $block->media );
		self::assertNull( $block->template_key );
		self::assertNull( $block->align );
		self::assertSame( array(), $block->overrides->to_array() );
	}

	#[Test]
	public function invalid_media_ids_are_dropped_and_the_order_kept(): void {
		self::assertSame( array( 9, 3 ), Subject::from_attributes( array( 'media' => array( 9, 0, '4', -2, 3 ) ) )->media );
		self::assertSame( array(), Subject::from_attributes( array( 'media' => 'not a list' ) )->media );
	}

	#[Test]
	public function an_unsupported_alignment_counts_as_none(): void {
		self::assertNull( Subject::from_attributes( array( 'align' => 'left' ) )->align );
		self::assertNull( Subject::from_attributes( array( 'align' => 3 ) )->align );
	}

	#[Test]
	public function only_a_valid_key_links_a_template(): void {
		self::assertNull( Subject::from_attributes( array( 'template' => '' ) )->template_key );
		self::assertNull( Subject::from_attributes( array( 'template' => 12 ) )->template_key );
	}
}
