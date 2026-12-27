<?php

namespace LumenPortfolio\Specs;

use LumenPortfolio\Templates\TemplateKey as Subject;
use PHPUnit\Framework\Attributes\Test;
use PHPUnit\Framework\TestCase;

final class TemplateKey extends TestCase {

	private const FIRST  = '0f8fad5b-d9cb-469f-a165-70867728950e';
	private const SECOND = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
	private const OTHER  = '16fd2706-8baf-433b-82eb-8c7fada847da';

	#[Test]
	public function a_key_is_a_lower_case_uuid(): void {
		self::assertSame( self::FIRST, Subject::parse( self::FIRST ) );
		self::assertNull( Subject::parse( strtoupper( self::FIRST ) ) );
		self::assertNull( Subject::parse( self::FIRST . 'x' ) );
		self::assertNull( Subject::parse( '' ) );
		self::assertNull( Subject::parse( null ) );
	}

	#[Test]
	public function finds_every_known_key_in_content_once(): void {
		$content = sprintf(
			'<!-- wp:lumen-portfolio/gallery {"template":"%1$s"} /--><!-- wp:lumen-portfolio/gallery {"template":"%2$s"} /--><!-- wp:lumen-portfolio/gallery {"template":"%1$s"} /-->',
			self::FIRST,
			self::SECOND
		);

		self::assertSame(
			array( self::FIRST, self::SECOND ),
			Subject::find_in(
				$content,
				array(
					self::FIRST  => 0,
					self::SECOND => 0,
				)
			)
		);
	}

	#[Test]
	public function ignores_keys_that_are_not_asked_for(): void {
		$content = sprintf( '{"template":"%s"} {"template":"%s"}', self::OTHER, strtoupper( self::FIRST ) );

		self::assertSame( array( self::FIRST ), Subject::find_in( $content, array( self::FIRST => 0 ) ) );
		self::assertSame( array(), Subject::find_in( 'no keys here', array( self::FIRST => 0 ) ) );
	}

	#[Test]
	public function reads_the_key_from_a_slug_also_in_the_trash(): void {
		self::assertSame( self::FIRST, Subject::from_slug( self::FIRST ) );
		self::assertSame( self::FIRST, Subject::from_slug( self::FIRST . '__trashed' ) );
		self::assertNull( Subject::from_slug( self::FIRST . '-2' ) );
		self::assertNull( Subject::from_slug( '' ) );
	}
}
