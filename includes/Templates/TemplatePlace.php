<?php
/**
 * A place that uses a template.
 *
 * @package LumenPortfolio
 */

namespace LumenPortfolio\Templates;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * A post, or a block widget, whose saved content refers to a template. Types
 * and statuses are WordPress's own names, and plugins can add more.
 */
final class TemplatePlace {

	/** The type of block widgets, which aren't posts. */
	public const WIDGET = 'widget';

	/**
	 * Describes the place.
	 *
	 * @param int    $id     Post id, or a widget's number.
	 * @param string $title  Title as WordPress stores it.
	 * @param string $status Post status.
	 * @param string $type   Post type, or WIDGET.
	 */
	public function __construct(
		public readonly int $id,
		public readonly string $title,
		public readonly string $status,
		public readonly string $type,
	) {}
}
