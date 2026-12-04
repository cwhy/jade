// SPDX-License-Identifier: MPL-2.0
// Stored claims keep their authored scope. Presentation follows the captured
// whole items; moving an unselected descendant cannot redirect a conversion.
import { treeParent } from "./tree.js";
const listTypes = new Set(["ordered_list", "bullet_list"]);
export function placedConversionLedger(state) {
  const stored = state.nodes[state.root].textConversions || [];
  const byId = new Map(stored.map((e) => [e.id, e]));
  function location(root) {
    if (!root?.scope || !listTypes.has(state.nodes[root.scope]?.type))
      return null;
    const slots = stored.find(
      (e) => e.listGroup === root.listGroup && e.numbering,
    )?.numbering;
    if (!slots?.length) return null;
    const homes = slots.map((slot) => treeParent(state, slot.item));
    if (
      homes.some(
        (n) =>
          !n ||
          !listTypes.has(n.type) ||
          treeParent(state, n.id)?.id !== root.parent,
      )
    )
      return null;
    const scopes = new Set(homes.map((n) => n.id));
    // Splitting one converted group between lists still requires partitioning its
    // display/text boundary. Never silently widen or invent that partition here.
    return scopes.size === 1 ? homes[0].id : null;
  }
  return stored.map((entry) => {
    if (!entry.scope && !entry.origins) return entry;
    const roots = entry.bases
      ? entry.bases.map((id) => byId.get(id))
      : entry.basis
        ? [byId.get(entry.basis)]
        : [entry];
    const locations = roots.map((root) => ({ root, scope: location(root) }));
    if (locations.some((p) => !p.scope)) return entry;
    if (entry.scope) {
      const scopes = new Set(locations.map((p) => p.scope));
      if (scopes.size !== 1) return entry;
      const scope = locations[0].scope;
      return scope === entry.scope ? entry : { ...entry, scope };
    }
    const origins = [];
    for (const origin of entry.origins)
      for (const source of origin.sources) {
        const owners = locations.filter((p) =>
          p.root.windows.some((w) => w.source === source),
        );
        const scopes = new Set(owners.map((p) => p.scope));
        if (scopes.size > 1 || (origin.scope !== null && !scopes.size))
          return entry;
        const scope = scopes.size ? [...scopes][0] : origin.scope;
        let group = origins.find((o) => o.scope === scope);
        if (!group) {
          group = { scope, sources: [] };
          origins.push(group);
        }
        group.sources.push(source);
      }
    return JSON.stringify(origins) === JSON.stringify(entry.origins)
      ? entry
      : { ...entry, origins };
  });
}
