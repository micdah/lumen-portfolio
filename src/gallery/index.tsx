import { type BlockConfiguration, registerBlockType } from '@wordpress/blocks'
import metadata from './block.json'
import { Edit } from './edit.tsx'
import { icon } from './icon.tsx'
import type { GalleryAttributes } from './settings.ts'
import './style.css'
import './editor.css'

// Rendered on the server, so nothing is saved but the attributes (ADR 0007).
registerBlockType<GalleryAttributes>(
  metadata as BlockConfiguration<GalleryAttributes>,
  {
    icon,
    edit: Edit,
    save: () => null,
  },
)
