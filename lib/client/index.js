/**
 * Client plugin body: mounts the `mcp` remote namespace, registers the
 * `dsh-small-mcp-server` locale dictionaries, then registers the MCP settings page into
 * the `settings.section` slot.
 *
 * @module dsh-small-mcp-server
 */
import { en, zh } from "./locales.js";
import { McpSettingsSection } from "./McpSettingsSection.js";
import { injectStyles } from "./styles.js";
import { TYPERT_REMOTE } from "./typert-remote.js";
/** Dictionary namespace owned by this plugin (settings page copy). */
const NS = "dsh-small-mcp-server";
/**
 * Resolve the mounted `mcp` Remote namespace. DSH 0.4 names the associated
 * service `remote:<namespace>`; earlier releases use `remote.<namespace>`.
 * `ctx.get` takes the service key as a string, so the lookup does not depend
 * on the plugin declaring `remote:mcp` in its static `inject` list (the
 * namespace is mounted by this plugin itself during apply).
 */
function mcpRemote(ctx) {
    try {
        const mounted = ctx.get("remote:mcp");
        if (mounted !== undefined)
            return mounted;
    }
    catch {
        // Older Cordis releases do not know the colon form; fall through.
    }
    return ctx.get("remote.mcp");
}
/** Services required before this plugin mounts. */
export const inject = ["slots", "remote", "locale"];
/** Mount the browser half. */
export async function apply(ctx) {
    injectStyles();
    // Two call shapes, both supported since DSH 0.2.1 and unchanged in 0.3.x:
    //   - `register(ns, dicts)` — the merged-table form (`{ zh, en }`), which is
    //     the shape DSH's own client packages use;
    //   - `register(ns, locale, dict)` — the single-locale form, one call each.
    // Prefer the dicts form and fall back only when the running locale service
    // rejects it (a stricter locale-tag check, an older signature, ...), so a
    // future signature change degrades to "copy still loads" instead of
    // "settings page renders without text".
    ctx.effect(() => {
        try {
            return ctx.locale.register(NS, { zh, en });
        }
        catch {
            const disposers = [
                ctx.locale.register(NS, "zh", zh),
                ctx.locale.register(NS, "en", en),
            ];
            return () => {
                for (const dispose of disposers)
                    dispose();
            };
        }
    }, "dsh-small-mcp-server: dictionaries");
    await ctx.remote.$mount(TYPERT_REMOTE);
    // Stable per-namespace translate; reads the active locale at call time, so
    // the label thunk below follows language switches without re-registration.
    const t = ctx.locale.bind(NS);
    ctx.slots.inject("settings.section", () => ctx.slots.register({
        name: "settings.section",
        id: "mcp",
        order: 30,
        label: () => t("nav"),
        locale: NS,
        inject: () => ({
            mcp: mcpRemote(ctx),
        }),
    }, McpSettingsSection));
}
