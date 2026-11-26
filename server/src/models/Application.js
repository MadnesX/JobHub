import mongoose from 'mongoose';
import { STATUSES } from '../domain/applicationFlow.js';

const { ObjectId } = mongoose.Schema.Types;

const applicationSchema = new mongoose.Schema(
  {
    job: { type: ObjectId, ref: 'Job', required: true },
    candidate: { type: ObjectId, ref: 'User', required: true, index: true },
    phone: { type: String, required: true },
    message: { type: String, default: '' },
    cv: { type: ObjectId, ref: 'CvFile', required: true },
    cvName: { type: String, required: true },
    status: { type: String, enum: STATUSES, default: 'received' },
    history: [{ _id: false, status: { type: String, enum: STATUSES }, at: Date }],
  },
  { timestamps: true },
);

// Garantează în baza de date regula „o singură candidatură per ofertă”.
applicationSchema.index({ job: 1, candidate: 1 }, { unique: true });

export const Application = mongoose.model('Application', applicationSchema);
