# Independent container boundary proof

December 1, 2026. Experimental branch; not an application release.

The confirmed exterior-item rule is implemented: conversion Undo restores the
numbered item, while a separately created paragraph remains outside between
items 2 and 3. Creation stores a source fence plus a witnessed original list and
outer container. The existing birth/Undo lifecycle owns text and descendants;
read-only projection splits list runs around the independent paragraph. It does
not hold the source conversion active, copy text, or manufacture new numbering.

49 focused contracts and four rendered keyboard scenarios pass, including
independent Undo permutations, offline Enter, duplicate replay, anchors, late
creation after conversion Undo, peer text, descendants and cell clear/delete.
The full packed suite passes 4,624 contracts + 40 internal checks. The canonical
application remains on alpha.24. The candidate uses codec56/wire62 and is not yet
qualified for integration.

The user also confirmed the interior-item rule: Notes between text and an image
stays there through conversion Undo; the original item continues below Notes
without another marker. That fragment projection is the next proof. Current
interior-item insertion remains guarded. Dependent adjacent births (e.g. code
inserted below Notes), source reparenting/removal, full application UI and native
input remain unqualified. Do not treat the passing exterior subset as complete
list/mixed-content conversion support.
