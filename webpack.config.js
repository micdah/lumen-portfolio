// Adds the admin screens' entry to @wordpress/scripts' build, which still
// finds the blocks from their block.json.
import defaultConfig from '@wordpress/scripts/config/webpack.config.js'

export default {
  ...defaultConfig,
  entry: () => ({
    ...defaultConfig.entry(),
    'admin/index': './src/admin/index.tsx',
  }),
}
