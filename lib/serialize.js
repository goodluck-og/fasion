// Turns a Mongoose document (or lean object) into a safe JSON shape:
// string id, no internal _id/__v, and never the owner's user id.
export function serializeDoc(doc) {
  const o = doc?.toObject ? doc.toObject() : doc;
  if (!o) return o;
  const { _id, __v, owner, ...rest } = o;
  return { id: String(_id), ...rest };
}
