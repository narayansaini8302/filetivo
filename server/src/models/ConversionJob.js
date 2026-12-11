import mongoose from 'mongoose';

const fileMetaSchema = new mongoose.Schema(
  {
    fileId: String,
    originalFilename: String,
    mimeType: String,
    fileSize: Number,
  },
  { _id: false }
);

const conversionJobSchema = new mongoose.Schema(
  {
    jobId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    toolId: {
      type: String,
      required: true,
      index: true,
    },
    inputFiles: {
      type: [fileMetaSchema],
      default: [],
    },
    outputFile: {
      type: fileMetaSchema,
      default: null,
    },
    options: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    status: {
      type: String,
      enum: ['queued', 'processing', 'completed', 'failed'],
      default: 'queued',
      index: true,
    },
    progress: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    errorCode: {
      type: String,
      default: null,
    },
    errorMessage: {
      type: String,
      default: null,
    },
    startedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 },
    },
  },
  {
    timestamps: true,
  }
);

export const ConversionJob = mongoose.models.ConversionJob || mongoose.model('ConversionJob', conversionJobSchema);
