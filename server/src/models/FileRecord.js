import mongoose from 'mongoose';

const fileRecordSchema = new mongoose.Schema(
  {
    fileId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    originalFilename: {
      type: String,
      required: true,
      trim: true,
    },
    storageFilename: {
      type: String,
      required: true,
    },
    mimeType: {
      type: String,
      required: true,
    },
    extension: {
      type: String,
      required: true,
      lowercase: true,
    },
    fileSize: {
      type: Number,
      required: true,
      min: 0,
    },
    storageLocation: {
      type: String,
      required: true,
    },
    kind: {
      type: String,
      enum: ['upload', 'output'],
      default: 'upload',
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 }, // MongoDB TTL index: deletes document at expiresAt
    },
  },
  {
    timestamps: true,
  }
);

export const FileRecord = mongoose.models.FileRecord || mongoose.model('FileRecord', fileRecordSchema);
