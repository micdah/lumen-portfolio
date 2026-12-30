<?php
/**
 * The plugin's admin screens.
 *
 * @package LumenPortfolio
 */

namespace LumenPortfolio\Admin;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * The value tells the admin script which screen to show.
 */
enum Screen: string {

	case Templates = 'templates';
	case Settings  = 'settings';
}
