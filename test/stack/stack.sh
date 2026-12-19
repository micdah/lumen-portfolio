#!/usr/bin/env bash
# Drives the Docker stack for development, integration tests and Plugin Check.
# Local runs and CI use this same script (ADR 0005).
set -euo pipefail

stack_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
readonly stack_dir
root_dir="$(cd "${stack_dir}/../.." && pwd)"
readonly root_dir
readonly snapshot_dir="${XDG_CACHE_HOME:-${HOME}/.cache}/lumen-portfolio/snapshots"

# Everything that shapes a snapshot. A change to any of them gives a new key,
# so a stale snapshot is never reused. The plugin isn't one of them: it is
# activated after each restore, so its own code never ends up in a snapshot.
readonly snapshot_inputs=(
	Dockerfile
	compose.yaml
	htaccess
	seed.sh
	versions.env
	wp-config.php
)

usage() {
	cat <<'EOF'
Usage: test/stack/stack.sh <command> [--setup min|latest] [-- arguments]

Commands:
  dev                 Start the development site (keeps its database).
  test                Restore the snapshot and run the integration tests.
                      Arguments after -- go to Playwright.
  plugin-check <zip>  Run Plugin Check against a built zip.
  wp                  Run WP-CLI in the development site (--mode test for
                      the test site). Arguments after -- go to WP-CLI.
  logs                Print the development site's logs (--mode test for
                      the test site).
  snapshot-key        Print the snapshot key (CI uses it as its cache key).
  image               Print the stack image's name (CI caches the image).
  down                Stop this checkout's development and test sites.

--setup defaults to latest: the newest WordPress on the newest PHP. min is
the minimum WordPress on the minimum PHP (ADR 0001).
EOF
}

fail() {
	echo "stack.sh: $*" >&2
	exit 1
}

# Exports the versions for the chosen setup, for compose.yaml to read.
select_setup() {
	local setup="$1"

	set -a
	# shellcheck source=versions.env
	source "${stack_dir}/versions.env"
	set +a

	case "${setup}" in
		min)
			export PHP_IMAGE="${MIN_PHP_IMAGE}"
			export WORDPRESS_VERSION="${MIN_WORDPRESS_VERSION}"
			;;
		latest)
			export PHP_IMAGE="${LATEST_PHP_IMAGE}"
			export WORDPRESS_VERSION="${LATEST_WORDPRESS_VERSION}"
			;;
		*)
			fail "unknown setup '${setup}' (use min or latest)"
			;;
	esac

	export STACK_SETUP="${setup}"
	STACK_KEY="$(snapshot_key)"
	export STACK_KEY
	export STACK_IMAGE_TAG="${setup}-${STACK_KEY}"
}

snapshot_key() {
	(cd "${stack_dir}" && cat "${snapshot_inputs[@]}") | sha256sum | cut -c1-16
}

# Every checkout gets its own Compose projects, so stacks started from
# different worktrees never replace each other's containers.
checkout_id() {
	echo "${root_dir}" | sha256sum | cut -c1-8
}

# Each mode and setup is its own Compose project, so the dev site keeps its
# data while tests run. The dev site has a fixed port for a stable URL; test
# and check sites take a free port, so any number of them can run at once.
select_mode() {
	local mode="$1"
	local port=""
	local bind_address="127.0.0.1"
	local block_external_http=""

	case "${mode}" in
		dev)
			port=8890
			if [ "${STACK_SETUP}" = "min" ]; then
				port=8892
			fi
			bind_address="0.0.0.0"
			;;
		test)
			block_external_http="1"
			;;
		check)
			# Plugin Check looks up the current WordPress version online.
			;;
		*)
			fail "unknown mode '${mode}'"
			;;
	esac

	local checkout
	checkout="$(checkout_id)"

	export STACK_MODE="${mode}"
	export STACK_PROJECT="lumen-portfolio-${checkout}-${mode}-${STACK_SETUP}"
	export STACK_PORT="${port}"
	export STACK_BIND_ADDRESS="${bind_address}"
	export STACK_BLOCK_EXTERNAL_HTTP="${block_external_http}"
	export PLUGIN_DIR="${PLUGIN_DIR:-${root_dir}}"
}

compose() {
	docker compose \
		--project-directory "${stack_dir}" \
		--file "${stack_dir}/compose.yaml" \
		"$@"
}

# Waits on the health checks, never on time (ADR 0005).
stack_image() {
	echo "lumen-portfolio-stack:${STACK_IMAGE_TAG}"
}

# The image tag carries the snapshot key, so an image with that tag is
# already current. CI loads it from its cache instead of building it.
ensure_image() {
	if docker image inspect "$(stack_image)" >/dev/null 2>&1; then
		return
	fi
	compose build --quiet wordpress
}

start_stack() {
	ensure_image
	compose up \
		--detach \
		--wait \
		--quiet-pull \
		--no-build
}

published_port() {
	local address
	address="$(compose port wordpress 80)"
	echo "${address##*:}"
}

wp_cli() {
	compose exec -T --user www-data wordpress wp "$@"
}

snapshot_path() {
	echo "${snapshot_dir}/${STACK_SETUP}-${STACK_KEY}.sql"
}

# Snapshots are built by this script only, never by hand (ADR 0005). The
# export goes to a unique file first, so two checkouts building the same
# snapshot at once can't leave a corrupt one behind.
ensure_snapshot() {
	local path
	path="$(snapshot_path)"
	if [ -f "${path}" ]; then
		return
	fi

	echo "Building snapshot ${path}"
	compose exec -T --user www-data wordpress bash /stack/seed.sh
	mkdir -p "${snapshot_dir}"
	local partial_path
	partial_path="$(mktemp "${path}.XXXXXX")"
	wp_cli db export - >"${partial_path}"
	mv "${partial_path}" "${path}"
}

restore_snapshot() {
	ensure_snapshot
	wp_cli db import - <"$(snapshot_path)" >/dev/null
	wp_cli plugin activate lumen-portfolio >/dev/null
}

site_is_installed() {
	if wp_cli core is-installed >/dev/null 2>&1; then
		return 0
	fi
	return 1
}

# The machine's LAN address, so the dev site can be opened from other devices.
lan_address() {
	local address=""
	if command -v ip >/dev/null 2>&1; then
		address="$(ip -4 route get 1.1.1.1 2>/dev/null | awk '{ for (i = 1; i < NF; i++) if ($i == "src") print $(i + 1) }')"
	fi
	echo "${address:-localhost}"
}

# WordPress logs PHP warnings and notices without showing them on the page,
# so the plugin's own are checked in the log after the tests.
check_php_log() {
	local since="$1"
	local problems
	problems="$(
		compose logs --no-color --since "${since}" wordpress 2>&1 |
			grep -E 'PHP (Fatal error|Parse error|Warning|Notice|Deprecated)' |
			grep 'plugins/lumen-portfolio/' ||
			true
	)"
	if [ -n "${problems}" ]; then
		echo "${problems}"
		fail "the plugin logged PHP errors during the tests"
	fi
}

command_dev() {
	select_mode dev
	start_stack
	if ! site_is_installed; then
		restore_snapshot
	fi
	echo "Development site: http://$(lan_address):${STACK_PORT}/ (admin / password)"
}

# The site loads the blocks from build/, so the tests always run against
# the current source.
build_assets() {
	local output
	if ! output="$(cd "${root_dir}" && npm run build 2>&1)"; then
		echo "${output}"
		fail "the build failed"
	fi
}

command_test() {
	build_assets
	select_mode test
	start_stack
	restore_snapshot

	local since
	since="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
	local base_url
	base_url="http://localhost:$(published_port)"

	local tests_passed=true
	if ! (cd "${root_dir}" && WP_BASE_URL="${base_url}" npx playwright test "$@"); then
		tests_passed=false
	fi
	check_php_log "${since}"
	if [ "${tests_passed}" = false ]; then
		fail "integration tests failed"
	fi
}

check_unpack_dir=""

remove_check_site() {
	if ! compose down --volumes --remove-orphans >/dev/null 2>&1; then
		echo "stack.sh: could not remove the Plugin Check site" >&2
	fi
	rm -rf "${check_unpack_dir}"
}

# Plugin Check runs against the built zip, as wordpress.org's review does
# (ADR 0004). The zip is unpacked into a throwaway site.
command_plugin_check() {
	local zip_path="${1:-}"
	if [ -z "${zip_path}" ] || [ ! -f "${zip_path}" ]; then
		fail "plugin-check needs the path to a built zip"
	fi

	check_unpack_dir="$(mktemp -d)"
	export PLUGIN_DIR="${check_unpack_dir}/lumen-portfolio"
	select_mode check
	trap remove_check_site EXIT

	unzip -q "${zip_path}" -d "${check_unpack_dir}"
	chmod -R a+rX "${check_unpack_dir}"
	start_stack
	restore_snapshot
	wp_cli plugin activate plugin-check >/dev/null

	local report
	if ! report="$(wp_cli plugin check lumen-portfolio --format=csv 2>&1)"; then
		echo "${report}"
		fail "Plugin Check could not run"
	fi
	echo "${report}"
	if ! grep -q "^Success: Checks complete. No errors found.$" <<<"${report}"; then
		fail "Plugin Check reported problems"
	fi
}

# Reads an optional "--mode dev|test" and selects it.
select_mode_option() {
	local mode="dev"
	if [ "${1:-}" = "--mode" ]; then
		mode="${2:-}"
	fi
	select_mode "${mode}"
}

command_wp() {
	select_mode_option "$@"
	if [ "${1:-}" = "--mode" ]; then
		shift 2
	fi
	if [ "${1:-}" = "--" ]; then
		shift
	fi
	wp_cli "$@"
}

command_logs() {
	select_mode_option "$@"
	compose logs --no-color
}

command_down() {
	local mode
	for mode in dev test; do
		select_mode "${mode}"
		compose down --remove-orphans
	done
}

main() {
	local command="${1:-}"
	if [ -z "${command}" ]; then
		usage
		exit 1
	fi
	shift

	local setup="latest"
	if [ "${1:-}" = "--setup" ]; then
		setup="$2"
		shift 2
	fi
	if [ "${1:-}" = "--" ]; then
		shift
	fi

	select_setup "${setup}"

	case "${command}" in
		dev) command_dev ;;
		test) command_test "$@" ;;
		plugin-check) command_plugin_check "$@" ;;
		wp) command_wp "$@" ;;
		logs) command_logs "$@" ;;
		snapshot-key) echo "${STACK_KEY}" ;;
		image) stack_image ;;
		down) command_down ;;
		help | --help | -h) usage ;;
		*)
			usage
			exit 1
			;;
	esac
}

main "$@"
