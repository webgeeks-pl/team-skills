---
name: add-site-feature
description: Add a feature to the WordPress site in <%= siteDir %>: a WooCommerce change, a shortcode, a setting, a React block, or a new plugin. Use when asked to change what the site does or how it looks.
---

# Add a feature to the WordPress site

Only two folders are ours: `<%= pluginDir %>/` (what the site does) and `<%= themeDir %>/` (how it looks). WordPress,
other plugins and all content live on each site, not in git. Read `docs/wordpress.md` first.

## Decide where it goes

| The change | Where |
|---|---|
| Behaviour: prices, checkout, emails, shortcodes, admin screens | the plugin, one file per feature in `<%= pluginDir %>/includes/`, required from `<%= wpSlug %>.php` |
| Interactive UI on a page (a configurator, a calculator) | a React block in `<%= pluginDir %>/src/<block>/`, if the folder exists; copy an existing block's files |
| Colours, fonts, spacing | `theme.json` in the theme |
| A template's layout | copy the template from the parent theme into `<%= themeDir %>/` under the same path, then edit the copy |
| Something a well-kept free plugin already does | that plugin: add its slug to `<%= siteDir %>/site.json`, then `just wp-setup` |

Prefer a hook or filter over copying a WooCommerce template: copies go stale when WooCommerce updates. Find the hook in
WooCommerce's source (`just wp eval 'echo WC_ABSPATH;'` shows where it is in the container).

## Rules

- Prefix every global function, constant and option with `<%= wpPrefix %>_`; translate every string with
  `__( '…', '<%= wpSlug %>' )` (or `esc_html__`).
- Escape at output (`esc_html`, `esc_attr`, `esc_url`, `wp_kses_post`), sanitize at input (`sanitize_text_field`,
  `absint`, after `wp_unslash`), and check `current_user_can` and a nonce before changing anything.
- Settings an admin changes go in options (`get_option`), registered with the Settings API; secrets, like API keys,
  go in team-secrets for the deploys, not in code.
- Never edit files of WordPress or another plugin, and never commit them.

## Check it

1. `just lint` (WordPress's coding standards; `just fmt` fixes much of it automatically).
2. With `just dev` running, open the page at http://localhost:8080 and use the feature there, as a customer would.
   For a shop change, go through a test order to the end.
3. Tell the user what to configure on staging and production, if anything: a new plugin is installed there in wp-admin.
