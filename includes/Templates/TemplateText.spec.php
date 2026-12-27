<?php

namespace LumenPortfolio\Specs;

use LumenPortfolio\Templates\TemplateText as Subject;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\Attributes\Test;
use PHPUnit\Framework\TestCase;

final class TemplateText extends TestCase {

	/**
	 * @return list<array{string}>
	 */
	public static function typed(): array {
		return array(
			array( 'Black & White' ),
			array( 'I <3 grids' ),
			array( '<b>bold</b>' ),
			array( 'Literal &amp; and &lt;b&gt;' ),
			array( '"Quoted" and ’curly’' ),
			array( 'C:\\Photos' ),
		);
	}

	#[Test]
	#[DataProvider( 'typed' )]
	public function text_reads_back_as_typed( string $text ): void {
		self::assertSame( $text, Subject::decode( Subject::encode( $text ) ) );
	}

	#[Test]
	public function stored_text_holds_no_markup(): void {
		self::assertSame( '&lt;b&gt;A &amp; B&lt;/b&gt;', Subject::encode( '<b>A & B</b>' ) );
	}

	#[Test]
	public function a_name_is_one_trimmed_line(): void {
		self::assertSame( 'Calm even grid', Subject::line( "  Calm\n even\t\tgrid " ) );
		self::assertSame( '', Subject::line( " \n " ) );
	}

	#[Test]
	public function a_description_keeps_its_line_breaks(): void {
		self::assertSame( "First line\nSecond", Subject::lines( " First  line\r\nSecond\t" ) );
	}

	#[Test]
	public function names_are_the_same_whatever_their_case(): void {
		self::assertTrue( Subject::is_same( 'Portfolio', 'portfolio' ) );
		self::assertTrue( Subject::is_same( 'Ærø', 'ÆRØ' ) );
		self::assertTrue( Subject::is_same( 'Οδος', 'ΟΔΟΣ' ) );
		self::assertFalse( Subject::is_same( 'Portfolio', 'Portfolio 2' ) );
	}
}
