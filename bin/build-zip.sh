#!/usr/bin/env bash
# Builds the installable plugin zip: production code, built assets and a
# production-only Composer autoloader, without unit specs or test/ (ADR 0004).
#
# Usage: bin/build-zip.sh [version]
# The version defaults to <major>.<minor>.0 from package.json. CI passes
# <major>.<minor>.<run number> (ADR 0006). Prints only the zip's path on
# stdout; build output goes to stderr.
set -euo pipefail

readonly slug="lumen-portfolio"
root_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
readonly root_dir
readonly dist_dir="${root_dir}/dist"
readonly stage_dir="${dist_dir}/${slug}"

fail() {
	echo "build-zip.sh: $*" >&2
	exit 1
}

# Major and minor are set by hand in package.json; the patch comes from CI.
default_version() {
	local package_version
	package_version="$(node -p "require('${root_dir}/package.json').version")"
	echo "${package_version%.*}.0"
}

build_assets() {
	(cd "${root_dir}" && npm run build) >&2
}

# Copies only what a site runs. Specs live beside production code, so they
# are filtered out here.
stage_files() {
	rm -rf "${stage_dir}"
	mkdir -p "${stage_dir}"

	cp "${root_dir}/${slug}.php" "${root_dir}/readme.txt" "${root_dir}/LICENSE" \
		"${root_dir}/composer.json" "${root_dir}/composer.lock" \
		"${stage_dir}/"

	rsync --archive \
		--exclude='*.spec.php' \
		"${root_dir}/includes/" "${stage_dir}/includes/"

	if [ -d "${root_dir}/build" ]; then
		rsync --archive \
			--exclude='*.spec.*' \
			"${root_dir}/build/" "${stage_dir}/build/"
	fi
}

# The zip needs the autoloader but none of the development tools. composer.json
# stays, so reviewers can see where vendor/ comes from.
install_production_autoloader() {
	composer install \
		--working-dir="${stage_dir}" \
		--no-dev \
		--no-interaction \
		--no-progress \
		--classmap-authoritative \
		--quiet
	rm "${stage_dir}/composer.lock"
}

# Fails if a header didn't take the version, so a zip never ships unstamped.
stamp_version() {
	local version="$1"
	local plugin_file="${stage_dir}/${slug}.php"
	local readme_file="${stage_dir}/readme.txt"

	sed -i -E "s/^( \* Version:[[:space:]]+).*/\1${version}/" "${plugin_file}"
	sed -i -E "s/^(Stable tag:[[:space:]]+).*/\1${version}/" "${readme_file}"

	if ! grep -qE "^ \* Version:[[:space:]]+${version}$" "${plugin_file}"; then
		fail "could not stamp the version into ${slug}.php"
	fi
	if ! grep -qE "^Stable tag:[[:space:]]+${version}$" "${readme_file}"; then
		fail "could not stamp the version into readme.txt"
	fi
}

create_zip() {
	local version="$1"
	local zip_path="${dist_dir}/${slug}-${version}.zip"
	rm -f "${zip_path}"
	(cd "${dist_dir}" && python3 -m zipfile --create "${zip_path}" "${slug}")
	echo "${zip_path}"
}

main() {
	local version="${1:-$(default_version)}"
	build_assets
	stage_files
	install_production_autoloader
	stamp_version "${version}"
	create_zip "${version}"
}

main "$@"
