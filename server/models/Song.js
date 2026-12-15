import mongoose from 'mongoose';

const songSchema = new mongoose.Schema(
  {
    externalId: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Song title is required'],
      trim: true,
      maxlength: 200,
    },
    artist: {
      type: String,
      required: [true, 'Artist name is required'],
      trim: true,
      maxlength: 160,
    },
    album: {
      type: String,
      trim: true,
      default: 'Single',
      maxlength: 200,
    },
    coverImage: {
      type: String,
      trim: true,
      default: null,
    },
    audioUrl: {
      type: String,
      trim: true,
      default: null,
    },
    duration: {
      type: Number,
      default: 0,
      min: 0,
    },
    genre: {
      type: String,
      trim: true,
      default: 'General',
      index: true,
    },
    language: {
      type: String,
      trim: true,
      default: null,
      index: true,
    },
    releaseYear: {
      type: Number,
      default: null,
      index: true,
    },
    streamType: {
      type: String,
      enum: ['full', 'preview', 'metadata'],
      default: 'full',
    },
    isPlayable: {
      type: Boolean,
      default: true,
    },
    source: {
      type: String,
      required: [true, 'Music provider source is required'],
      trim: true,
    },
    license: {
      type: String,
      required: [true, 'License information is required'],
      trim: true,
    },
    licenseUrl: {
      type: String,
      trim: true,
      default: null,
    },
    attribution: {
      type: String,
      trim: true,
      default: null,
    },
    externalUrl: {
      type: String,
      trim: true,
      default: null,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret.externalId || String(ret._id);
        delete ret.__v;
        return ret;
      },
    },
  }
);

songSchema.index({
  title: 'text',
  artist: 'text',
  album: 'text',
  genre: 'text',
  language: 'text',
});

/**
 * Upserts a normalized provider track into MongoDB and returns the persisted Song document.
 */
songSchema.statics.upsertFromTrack = async function upsertFromTrack(track) {
  if (!track?.title) return null;
  const externalId = track.externalId || track.id;

  const payload = {
    externalId: externalId ? String(externalId) : undefined,
    title: track.title || 'Untitled Track',
    artist: track.artist || 'Independent Artist',
    album: track.album || 'Single',
    coverImage: track.coverImage || null,
    audioUrl: track.audioUrl,
    duration: Number.isFinite(Number(track.duration)) ? Math.max(0, Math.round(Number(track.duration))) : 0,
    genre: track.genre || 'General',
    language: track.language || null,
    releaseYear: Number.isInteger(Number(track.releaseYear)) ? Number(track.releaseYear) : null,
    streamType: track.streamType || (track.audioUrl ? 'full' : 'metadata'),
    isPlayable: typeof track.isPlayable === 'boolean' ? track.isPlayable : Boolean(track.audioUrl),
    source: track.source || 'Open Archive',
    license: track.license || 'Open License',
    licenseUrl: track.licenseUrl || null,
    attribution: track.attribution || null,
    externalUrl: track.externalUrl || null,
  };

  if (payload.externalId) {
    return this.findOneAndUpdate(
      { externalId: payload.externalId },
      { $set: payload },
      { new: true, upsert: true, runValidators: true }
    );
  }

  return this.findOneAndUpdate(
    { audioUrl: payload.audioUrl },
    { $set: payload },
    { new: true, upsert: true, runValidators: true }
  );
};

/**
 * Resolves a Song document by either MongoDB ObjectId or provider externalId.
 */
songSchema.statics.findByAnyId = async function findByAnyId(id) {
  if (!id) return null;
  if (mongoose.isValidObjectId(id)) {
    const byObjId = await this.findById(id);
    if (byObjId) return byObjId;
  }
  return this.findOne({ externalId: String(id) });
};

const Song = mongoose.model('Song', songSchema);
export default Song;
