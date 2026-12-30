<?php
/**
 * Plugin Name:       Lumen Portfolio
 * Plugin URI:        https://github.com/micdah/lumen-portfolio
 * Description:       Photography portfolio galleries for the block editor: hand-picked photos in a responsive grid, styled by shared templates.
 * Version:           0.3.0
 * Requires at least: 7.1
 * Requires PHP:      8.1
 * Author:            Michael Dahl-Kofoed
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       lumen-portfolio
 *
 * @package LumenPortfolio
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

require_once __DIR__ . '/vendor/autoload.php';

( new LumenPortfolio\Plugin() )->register();
