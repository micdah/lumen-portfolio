<?php
/**
 * Bootstrap for PHP unit tests, which run without WordPress (ADR 0005).
 *
 * @package LumenPortfolio
 */

// Production files exit without it, as a guard against direct requests.
define( 'ABSPATH', dirname( __DIR__ ) . '/' );

require_once dirname( __DIR__ ) . '/vendor/autoload.php';
