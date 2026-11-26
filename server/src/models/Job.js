import mongoose from 'mongoose';
import { normalize } from '../utils/text.js';

export const WORK_MODES = Object.freeze(['remote', 'hybrid', 'onsite']);
export const LEVELS = Object.freeze(['intern', 'junior', 'mid', 'senior']);
export const CURRENCIES = Object.freeze(['RON', 'EUR']);

const jobSchema = new mongoose.Schema(
  {
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    city: { type: String, required: true },
    workMode: { type: String, enum: WORK_MODES, required: true },
    level: { type: String, enum: LEVELS, required: true },
    salaryMin: { type: Number, required: true, min: 1 },
    salaryMax: { type: Number, required: true, min: 1 },
    currency: { type: String, enum: CURRENCIES, required: true },
    technologies: { type: [String], default: [] },
    status: { type: String, enum: ['open', 'closed'], default: 'open' },
    expiresAt: { type: Date, required: true },
    // câmpuri derivate pentru căutare fără diacritice și fără diferență de majuscule
    cityNorm: String,
    techNorm: [String],
    searchText: String,
  },
  { timestamps: true },
);

jobSchema.pre('validate', function deriveSearchFields() {
  this.cityNorm = normalize(this.city);
  this.techNorm = this.technologies.map(normalize);
  this.searchText = normalize([this.title, this.description, ...this.technologies].join(' '));
});

export const Job = mongoose.model('Job', jobSchema);
