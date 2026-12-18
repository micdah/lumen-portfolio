#!/usr/bin/env bash
# Seeds the site that every test snapshot starts from. Runs inside the
# WordPress container, as the web server user.
set -euo pipefail

# Start from an empty database, so a snapshot never carries leftovers.
reset_database() {
	wp db reset --yes
}

install_wordpress() {
	wp core install \
		--url="${WORDPRESS_URL}" \
		--title="Lumen Portfolio" \
		--admin_user=admin \
		--admin_password=password \
		--admin_email=admin@example.com \
		--skip-email
}

# Pretty permalinks, as on real sites.
configure_site() {
	wp rewrite structure '/%postname%/'
}

# Lumen Portfolio is activated after each restore instead, so its own
# activation code never ends up in a snapshot.
activate_plugins() {
	wp plugin activate filebird
}

main() {
	reset_database
	install_wordpress
	configure_site
	activate_plugins
}

main "$@"
