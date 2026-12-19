# One image for every setup (ADR 0005); setups differ only in these arguments.
# Built from the PHP image rather than the official WordPress image, which
# has no build of the minimum WordPress on the minimum PHP.
ARG PHP_IMAGE
FROM ${PHP_IMAGE}

ARG WORDPRESS_VERSION
ARG WP_CLI_VERSION
ARG FILEBIRD_VERSION
ARG PLUGIN_CHECK_VERSION

SHELL ["/bin/bash", "-o", "pipefail", "-c"]

# The tools the stack uses at run time.
RUN apt-get update \
	&& apt-get install -y --no-install-recommends \
		curl \
		unzip \
		mariadb-client \
	&& rm -rf /var/lib/apt/lists/*

# The extensions are compiled against -dev packages, which are removed again,
# keeping only the libraries the compiled extensions link to. CI caches this
# image and restores it on every run, so its size is part of every run's time.
RUN apt-mark showmanual > /tmp/manual-packages \
	&& apt-get update \
	&& apt-get install -y --no-install-recommends \
		libavif-dev \
		libfreetype6-dev \
		libicu-dev \
		libjpeg62-turbo-dev \
		libonig-dev \
		libpng-dev \
		libwebp-dev \
		libzip-dev \
	&& docker-php-ext-configure gd --with-avif --with-freetype --with-jpeg --with-webp \
	&& docker-php-ext-install -j"$(nproc)" exif gd intl mysqli zip \
	# Older PHP images build mbstring in; newer ones leave it out.
	&& if ! php -m | grep -qx mbstring; then docker-php-ext-install mbstring; fi \
	&& apt-mark auto '.*' > /dev/null \
	&& xargs --no-run-if-empty apt-mark manual < /tmp/manual-packages > /dev/null \
	&& find "$(php -r 'echo ini_get("extension_dir");')" -name '*.so' -exec ldd {} + \
		| awk '/=> \// { print $3 }' \
		| grep -v '^/usr/local/' \
		# A pattern, because /lib and /usr/lib are one directory on merged-/usr systems.
		| sed -E 's#^/(usr/)?#*#' \
		| sort -u \
		| xargs --no-run-if-empty dpkg-query --search \
		| cut -d: -f1 \
		| sort -u \
		| xargs --no-run-if-empty apt-mark manual > /dev/null \
	&& apt-get purge -y --auto-remove -o APT::AutoRemove::RecommendsImportant=false \
	&& rm -rf /var/lib/apt/lists/* /tmp/manual-packages \
	# Fails the build if a library an extension needs was removed.
	&& for extension in exif gd intl mbstring mysqli zip; do php -m | grep -qx "${extension}"; done \
	&& a2enmod rewrite

# Checksums are fetched from the publisher, so a corrupt or truncated download
# fails the build.
RUN url="https://github.com/wp-cli/wp-cli/releases/download/v${WP_CLI_VERSION}/wp-cli-${WP_CLI_VERSION}.phar" \
	&& curl -fsSL -o /usr/local/bin/wp "${url}" \
	&& echo "$(curl -fsSL "${url}.sha512") /usr/local/bin/wp" | sha512sum --check --quiet \
	&& chmod +x /usr/local/bin/wp

# WordPress and the plugins are owned by the web server user in the same layer
# they are unpacked in; a later chown would store every file twice.
RUN url="https://wordpress.org/wordpress-${WORDPRESS_VERSION}.tar.gz" \
	&& curl -fsSL -o /tmp/wordpress.tar.gz "${url}" \
	&& echo "$(curl -fsSL "${url}.sha1") /tmp/wordpress.tar.gz" | sha1sum --check --quiet \
	&& tar -xzf /tmp/wordpress.tar.gz -C /var/www/html --strip-components=1 \
	&& rm /tmp/wordpress.tar.gz \
	&& for plugin in "filebird.${FILEBIRD_VERSION}" "plugin-check.${PLUGIN_CHECK_VERSION}"; do \
		curl -fsSL -o "/tmp/${plugin}.zip" "https://downloads.wordpress.org/plugin/${plugin}.zip" \
		&& unzip -q "/tmp/${plugin}.zip" -d /var/www/html/wp-content/plugins \
		&& rm "/tmp/${plugin}.zip"; \
	done \
	&& chown -R www-data:www-data /var/www/html

COPY --chown=www-data:www-data wp-config.php /var/www/html/wp-config.php
COPY --chown=www-data:www-data htaccess /var/www/html/.htaccess

ENV WP_CLI_CACHE_DIR=/tmp/wp-cli-cache

HEALTHCHECK --interval=2s --timeout=5s --retries=30 \
	CMD curl -fsS -o /dev/null http://localhost/wp-includes/images/blank.gif
