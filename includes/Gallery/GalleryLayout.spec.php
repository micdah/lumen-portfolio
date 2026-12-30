<?php

namespace LumenPortfolio\Specs;

use LumenPortfolio\Gallery\GalleryLayout as Subject;
use LumenPortfolio\Gallery\GallerySettings as Settings;
use PHPUnit\Framework\Attributes\Test;
use PHPUnit\Framework\TestCase;

final class GalleryLayout extends TestCase {

	#[Test]
	public function without_settings_the_plugin_defaults_apply(): void {
		$layout = Subject::resolve( new Settings(), null );

		self::assertSame( 3, $layout->columns );
		self::assertSame( 16, $layout->gap );
	}

	#[Test]
	public function an_override_wins_over_the_template(): void {
		$layout = Subject::resolve( new Settings( 5, 0 ), new Settings( 2, 24 ) );

		self::assertSame( 5, $layout->columns );
		self::assertSame( 0, $layout->gap );
	}

	#[Test]
	public function each_setting_resolves_on_its_own(): void {
		$layout = Subject::resolve( new Settings( gap: 0 ), new Settings( 5, 24 ) );

		self::assertSame( 5, $layout->columns );
		self::assertSame( 0, $layout->gap );
	}

	#[Test]
	public function a_setting_the_template_leaves_unset_uses_the_plugin_default(): void {
		$layout = Subject::resolve( new Settings(), new Settings( columns: 2 ) );

		self::assertSame( 2, $layout->columns );
		self::assertSame( 16, $layout->gap );
	}
}
