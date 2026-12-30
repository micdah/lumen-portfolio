<?php
/**
 * The alignments a gallery can have.
 *
 * @package LumenPortfolio
 */

namespace LumenPortfolio\Gallery;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * The alignments src/gallery/block.json supports. A gallery without one is as
 * wide as the content.
 */
enum GalleryAlign: string {

	case Wide = 'wide';
	case Full = 'full';
}
