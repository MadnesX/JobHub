import mongoose from 'mongoose';

export const ROLES = Object.freeze(['candidate', 'company', 'admin']);
export const COMPANY_STATUSES = Object.freeze(['pending', 'approved', 'rejected']);

const companySchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    city: { type: String, default: '' },
    website: { type: String, default: '' },
    description: { type: String, default: '' },
    status: { type: String, enum: COMPANY_STATUSES, default: 'pending' },
  },
  { _id: false },
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, required: true },
    company: { type: companySchema, default: undefined }, // doar pentru rolul „company”
    skills: { type: [String], default: undefined }, // doar pentru rolul „candidate”
    photo: { type: String, select: false },

  },
  { timestamps: true },
);

/** Reprezentarea publică a utilizatorului (fără parolă). */
userSchema.methods.toPublic = function toPublic() {
  const { _id, name, email, role, company, skills } = this;
  return {
    id: String(_id),
    name,
    email,
    role,
    ...(role === 'company' && { company: company.toObject() }),
    ...(role === 'candidate' && { skills: skills ?? [] }),
  };
};

export const User = mongoose.model('User', userSchema);
