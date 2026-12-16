const crypto = require('node:crypto');
const mongoose = require('mongoose');
const FavouriteJob = require('../models/favouriteJob.model');
const Job = require('../models/job.model');
const reply = require('../utils/reply');
const { ApiError, found } = require('../utils/helpers');

const GUEST_ID_RE = /^[a-zA-Z0-9_-]{8,100}$/;

function resolveGuestId(req, createIfMissing = false) {
  const candidate = req.headers['x-guest-id'] || req.query?.guestId || req.body?.guestId || req.cookies?.guestId;
  if (typeof candidate === 'string' && GUEST_ID_RE.test(candidate.trim())) return candidate.trim();
  return createIfMissing ? crypto.randomUUID() : null;
}

function ownerScope(req, createGuest = false) {
  if (req.user) return { filter: { userId: req.user._id }, guestId: null };
  const guestId = resolveGuestId(req, createGuest);
  return { filter: guestId ? { guestId } : null, guestId };
}

function guestCookie(guestId) {
  return ['guestId', guestId, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 30 * 864e5
  }];
}

function parseJobId(req) {
  const raw = req.params.id || req.body?.jobId;
  if (!mongoose.isValidObjectId(raw)) throw new ApiError(400, 'Invalid jobId');
  return new mongoose.Types.ObjectId(raw);
}

async function ensureLiveJob(jobId) {
  return found(await Job.findOne({ _id: jobId, status: 'live' }).select('_id title companyName location workMode jobType salaryMin salaryMax expMin expMax skills postedAt'), 'Job');
}

exports.list = async req => {
  const { filter, guestId } = ownerScope(req, false);
  if (!filter) return reply([]);
  const rows = await FavouriteJob.find(filter)
    .sort({ createdAt: -1 })
    .populate({ path: 'jobId', match: { status: 'live' }, select: '-moderationNote' })
    .lean();
  const items = rows
    .filter(row => row.jobId)
    .map(row => ({ favouriteId: row._id, favouritedAt: row.createdAt, job: row.jobId }));
  return reply(items, guestId ? { guestId } : {});
};

exports.add = async req => {
  const jobId = parseJobId(req);
  await ensureLiveJob(jobId);
  const { filter, guestId } = ownerScope(req, true);
  const doc = await FavouriteJob.findOneAndUpdate(
    { ...filter, jobId },
    { $setOnInsert: { ...filter, jobId } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  const res = reply({ favouriteId: doc._id, jobId: doc.jobId, favourited: true }, guestId ? { guestId } : {}, 201);
  if (guestId) res.cookies = [guestCookie(guestId)];
  return res;
};

exports.remove = async req => {
  const { filter } = ownerScope(req, false);
  if (!filter) throw new ApiError(404, 'Favourite job not found');
  const raw = req.params.id;
  if (!mongoose.isValidObjectId(raw)) throw new ApiError(400, 'Invalid jobId');
  const id = new mongoose.Types.ObjectId(raw);
  found(await FavouriteJob.findOneAndDelete({ ...filter, $or: [{ jobId: id }, { _id: id }] }), 'Favourite job');
  return reply(null);
};

exports.toggle = async req => {
  const jobId = parseJobId(req);
  const { filter, guestId } = ownerScope(req, true);
  const existing = await FavouriteJob.findOneAndDelete({ ...filter, jobId });
  if (existing) {
    const res = reply({ jobId, favourited: false }, guestId ? { guestId } : {});
    if (guestId) res.cookies = [guestCookie(guestId)];
    return res;
  }
  await ensureLiveJob(jobId);
  const doc = await FavouriteJob.create({ ...filter, jobId });
  const res = reply({ favouriteId: doc._id, jobId: doc.jobId, favourited: true }, guestId ? { guestId } : {}, 201);
  if (guestId) res.cookies = [guestCookie(guestId)];
  return res;
};
