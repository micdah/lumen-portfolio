// Stylesheets imported for their side effect; @wordpress/scripts extracts them.
declare module '*.css' {}

// What the server passes to the plugin's scripts (Plugin.php, Admin/Pages.php).
interface Window {
  lumenPortfolio?: { admin?: unknown; gallery?: unknown; templates?: unknown }
}
