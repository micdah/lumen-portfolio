<?php
/**
 * WordPress configuration for the development and test stack only.
 *
 * @package LumenPortfolio
 */

define( 'DB_NAME', 'wordpress' );
define( 'DB_USER', 'wordpress' );
define( 'DB_PASSWORD', 'wordpress' );
define( 'DB_HOST', 'db' );
define( 'DB_CHARSET', 'utf8mb4' );
define( 'DB_COLLATE', '' );

$table_prefix = 'wp_';

// Fixed salts keep logins valid across snapshot restores.
define( 'AUTH_KEY', 'lumen-portfolio-stack-auth-key' );
define( 'SECURE_AUTH_KEY', 'lumen-portfolio-stack-secure-auth-key' );
define( 'LOGGED_IN_KEY', 'lumen-portfolio-stack-logged-in-key' );
define( 'NONCE_KEY', 'lumen-portfolio-stack-nonce-key' );
define( 'AUTH_SALT', 'lumen-portfolio-stack-auth-salt' );
define( 'SECURE_AUTH_SALT', 'lumen-portfolio-stack-secure-auth-salt' );
define( 'LOGGED_IN_SALT', 'lumen-portfolio-stack-logged-in-salt' );
define( 'NONCE_SALT', 'lumen-portfolio-stack-nonce-salt' );

// Follow the requested host, so the dev site works on localhost and the LAN.
$lumen_portfolio_url = isset( $_SERVER['HTTP_HOST'] )
	? 'http://' . $_SERVER['HTTP_HOST']
	: (string) getenv( 'WORDPRESS_URL' );
define( 'WP_HOME', $lumen_portfolio_url );
define( 'WP_SITEURL', $lumen_portfolio_url );

define( 'WP_ENVIRONMENT_TYPE', 'local' );
define( 'WP_DEBUG', true );
define( 'WP_DEBUG_DISPLAY', false );
define( 'WP_DEBUG_LOG', '/dev/stderr' );

// No background work or outgoing update checks while tests run.
define( 'DISABLE_WP_CRON', true );
define( 'AUTOMATIC_UPDATER_DISABLED', true );
define( 'WP_AUTO_UPDATE_CORE', false );

// Test sites never wait on outgoing requests such as update checks (ADR 0005).
if ( getenv( 'WORDPRESS_BLOCK_EXTERNAL_HTTP' ) ) {
	define( 'WP_HTTP_BLOCK_EXTERNAL', true );
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', __DIR__ . '/' );
}

require_once ABSPATH . 'wp-settings.php';
