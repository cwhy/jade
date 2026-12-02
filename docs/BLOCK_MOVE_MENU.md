> Current image-selection extension: [Images in converted rich items](IMAGE_SECTION_MOVEMENT.md).
> Earlier checkpoint counts and exclusions below are historical.

> December 2 follow-up: [Independent section movement](SECTION_MOVEMENT.md) extends
> the partial-section path described below. This page records the preceding `.2` checkpoint.

# Same-container Move up / Move down

December 2, 2026. `converted-move.2`, codec63/wire69 unchanged from the preceding
ownership repair. The user prioritized usable move controls before cross-cell
engine work.

`previewBlockMove` resolves the selected sibling identities and captures their
order and placement owners. `planBlockMove` checks that preview and emits one
existing atomic batch of identity-preserving treePlace operations. Peer text
can change without invalidating the menu; competing structural changes require
reopening it. Boundary actions return no mutation, and the leading prose child
required by rich-item grammar cannot be displaced by an image or code block.
No new wire operation or persistent field is introduced.

A text block backed by several sources may move only when those sources form
one complete sibling group. A partial converted section under a rich item is
refused; it never silently acquires an image or sibling code. Complete simple
converted items can move through the same command. Separate-parent source
forests and document/cell crossings are not enabled by this menu.

The selection controller leases the client and epoch, cancels a pending Cut,
commits the shared planner, and restores a structural selection on the moved
content. Undo/Redo use the existing independent history and selection path.
The application names the scope explicitly: Move up/down for the pointed block,
Move list item up/down, or Move whole list up/down. Container-boundary and
unsupported actions are disabled. The popup scrolls within the viewport and
Escape returns focus to its grip.

20 new contracts cover prose, rich items, whole lists, native code/images,
complete/partial converted items, doc/cell boundaries, exact resulting order,
identity, selection, stale menus, peer typing, one Undo, durable replay and
receipts. App browser scenarios exercise rich moves in document and table cell,
peer text, Undo/Redo, reload, disabled edges and menu staleness. This is the menu
path; drag/drop, full projected-section movement and cross-cell destinations
remain separate qualification work.
