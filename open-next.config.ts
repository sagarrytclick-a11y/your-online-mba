import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Default Cloudflare config. The site is mostly static, so no incremental
// cache (R2) is required. Add `incrementalCache: r2IncrementalCache` later if
// you start using ISR / revalidation.
export default defineCloudflareConfig();
