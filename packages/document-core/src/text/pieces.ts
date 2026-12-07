// SPDX-License-Identifier: MPL-2.0
import { requireCharacterAddress, characterId } from "./identity.js";
import type {
  Atom,
  BackingRun,
  BackingRuns,
  BlockId,
  MarkRange,
  Piece,
  Replica,
  ReplicaId,
  RunId,
  CharacterId,
} from "../types/text.js";
type PieceBuilder = { -readonly [K in keyof Piece]: Piece[K] };
type MarkRangeBuilder = { -readonly [K in keyof MarkRange]: MarkRange[K] };
// Immutable backing runs + copy-on-write piece descriptors. No CRDT dependency.
// Offsets count Unicode code points, not UTF-16 units or grapheme clusters.
export function lengthOf(pieces: readonly Piece[]) {
  return pieces.reduce((n, p) => n + p.length, 0);
}
export function concatPieces(...lists: readonly (readonly Piece[])[]): Piece[] {
  const result: PieceBuilder[] = [];
  for (const list of lists)
    for (const p of list) {
      if (!p.length) continue;
      const previous = result.at(-1);
      if (previous?.run === p.run && previous.from + previous.length === p.from)
        previous.length += p.length;
      else result.push({ ...p });
    }
  return result;
}
export function slicePieces(
  pieces: readonly Piece[],
  from = 0,
  to = lengthOf(pieces),
): Piece[] {
  if (
    !Number.isInteger(from) ||
    !Number.isInteger(to) ||
    from < 0 ||
    to < from ||
    to > lengthOf(pieces)
  )
    throw Error("Invalid piece slice");
  const result: Piece[] = [];
  let offset = 0;
  for (const p of pieces) {
    const start = Math.max(from, offset),
      end = Math.min(to, offset + p.length);
    if (start < end)
      result.push({
        run: p.run,
        from: p.from + start - offset,
        length: end - start,
      });
    offset += p.length;
    if (offset >= to) break;
  }
  return result;
}
function markKey(marks: readonly unknown[]) {
  return JSON.stringify(marks);
}
function marksAt(run: BackingRun, offset: number) {
  const format = run.formats.find(
    (f) => offset >= f.from && offset < f.from + f.length,
  );
  if (!format) throw Error("Missing mark range");
  return format.marks;
}
export function internAtoms(
  runs: Record<string, BackingRun | undefined>,
  atoms: readonly Atom[],
): Piece[] {
  const groups: { run: RunId; from: number; atoms: Atom[] }[] = [];
  for (const atom of atoms) {
    const { run, from: at } = requireCharacterAddress(
      atom.id,
      "Invalid character identity",
    );
    let group = groups.at(-1);
    if (!group || group.run !== run || group.from + group.atoms.length !== at) {
      group = { run, from: at, atoms: [] };
      groups.push(group);
    }
    group.atoms.push(atom);
  }
  for (const group of groups) {
    let run = runs[group.run];
    if (!run) {
      if (group.from !== 0) throw Error("Unknown backing run");
      const formats: MarkRangeBuilder[] = [];
      for (const [i, atom] of group.atoms.entries()) {
        if (
          typeof atom.char !== "string" ||
          [...atom.char].length !== 1 ||
          !Array.isArray(atom.marks)
        )
          throw Error("Invalid atom");
        const previous = formats.at(-1);
        if (previous && markKey(previous.marks) === markKey(atom.marks))
          previous.length++;
        else
          formats.push({
            from: i,
            length: 1,
            marks: structuredClone(atom.marks),
          });
      }
      run = { chars: group.atoms.map((a) => a.char), formats };
      runs[group.run] = run;
    } else {
      for (const [i, a] of group.atoms.entries())
        if (
          run.chars[group.from + i] !== a.char ||
          markKey(marksAt(run, group.from + i)) !== markKey(a.marks)
        )
          throw Error("Immutable run identity reused");
    }
  }
  return concatPieces(
    groups.map((g) => ({ run: g.run, from: g.from, length: g.atoms.length })),
  );
}
export function readPieces(
  runs: BackingRuns,
  pieces: readonly Piece[],
): Atom[] {
  const result: Atom[] = [];
  for (const p of pieces) {
    const run = runs[p.run];
    if (
      !run ||
      !Number.isInteger(p.from) ||
      !Number.isInteger(p.length) ||
      p.from < 0 ||
      p.length < 1 ||
      p.from + p.length > run.chars.length
    )
      throw Error("Invalid backing slice");
    let fi = 0;
    while (run.formats[fi]!.from + run.formats[fi]!.length <= p.from) fi++;
    for (let i = p.from; i < p.from + p.length; i++) {
      while (run.formats[fi]!.from + run.formats[fi]!.length <= i) fi++;
      result.push({
        id: characterId(p.run, i),
        char: run.chars[i]!,
        marks: run.formats[fi]!.marks,
      });
    }
  }
  return result;
}
export function* identities(
  pieces: readonly Piece[],
  reverse = false,
): Generator<CharacterId> {
  for (const p of reverse ? pieces.toReversed() : pieces) {
    if (reverse) {
      for (let i = p.from + p.length - 1; i >= p.from; i--)
        yield characterId(p.run, i);
    } else {
      for (let i = p.from; i < p.from + p.length; i++)
        yield characterId(p.run, i);
    }
  }
}
export function createReplica(
  id: ReplicaId,
  owner: BlockId,
  pieces: readonly Piece[],
  origin: string,
): Replica {
  pieces = concatPieces(pieces);
  return {
    id,
    generation: 1,
    owner,
    retired: false,
    origin,
    pieces,
    length: lengthOf(pieces),
  };
}
export function spliceReplica<T extends Replica>(
  replica: T,
  from: number,
  remove: number,
  insert: readonly Piece[] = [],
): Omit<T, "pieces" | "length"> & Pick<Replica, "pieces" | "length"> {
  const pieces = concatPieces(
    slicePieces(replica.pieces, 0, from),
    insert,
    slicePieces(replica.pieces, from + remove),
  );
  return { ...replica, pieces, length: lengthOf(pieces) };
}
