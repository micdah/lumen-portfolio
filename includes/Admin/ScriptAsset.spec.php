<?php

namespace LumenPortfolio\Specs;

use LumenPortfolio\Admin\ScriptAsset as Subject;
use PHPUnit\Framework\Attributes\Test;
use PHPUnit\Framework\TestCase;

final class ScriptAsset extends TestCase {

	#[Test]
	public function reads_the_dependencies_and_version(): void {
		$asset = Subject::from_array(
			array(
				'dependencies' => array( 'wp-element', 'wp-i18n' ),
				'version'      => 'abc123',
			)
		);

		self::assertSame( array( 'wp-element', 'wp-i18n' ), $asset->dependencies );
		self::assertSame( 'abc123', $asset->version );
	}

	#[Test]
	public function invalid_values_are_ignored(): void {
		$asset = Subject::from_array(
			array(
				'dependencies' => array( 'wp-element', '', 4 ),
				'version'      => 7,
			)
		);

		self::assertSame( array( 'wp-element' ), $asset->dependencies );
		self::assertNull( $asset->version );
		self::assertSame( array(), Subject::from_array( array() )->dependencies );
	}
}
