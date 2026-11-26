import mongoose from 'mongoose';

/** Conținutul PDF, separat de candidatură ca listările să rămână ușoare. */
const cvFileSchema = new mongoose.Schema({
  data: { type: Buffer, required: true },
  size: { type: Number, required: true },
});

export const CvFile = mongoose.model('CvFile', cvFileSchema);
