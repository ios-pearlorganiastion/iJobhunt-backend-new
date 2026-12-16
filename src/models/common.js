const { Schema, model } = require('mongoose');
const Id = Schema.Types.ObjectId;
const ref = (r, extra) => ({ type: Id, ref: r, ...extra });
const str = d => ({ type: String, default: d, trim: true });
const num = (d = 0) => ({ type: Number, default: d, min: 0 });
const oneOf = (values, d) => ({ type: String, enum: values, default: d });
const file = { url: String, publicId: String, resourceType: String, type: { type: String }, format: String, name: String };
const geo = new Schema({ type: { type: String, default: 'Point' }, coordinates: [Number] }, { _id: false });
const location = { city: String, state: String, geo: { type: geo, default: undefined } };
const make = (name, fields, indexes = []) => {
  const s = new Schema(fields, { timestamps: true });
  indexes.forEach(i => s.index(...[i].flat()));
  return model(name, s);
};

module.exports = { Schema, Id, ref, str, num, oneOf, file, location, make };
