import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { User } from '../models/User.js';
import { conflict, unauthorized } from '../utils/errors.js';

const ROUNDS = config.isTest ? 4 : 12;
const DUMMY_HASH = bcrypt.hashSync('parola-inexistenta', ROUNDS);

export const hashPassword = (password) => bcrypt.hash(password, ROUNDS);

const signToken = (user) =>
  jwt.sign({ role: user.role }, config.jwtSecret, { subject: String(user._id), expiresIn: config.jwtExpiresIn });

const session = (user) => ({ token: signToken(user), user: user.toPublic() });

export async function register({ role, name, email, password, companyName }) {
  if (await User.exists({ email })) throw conflict('Există deja un cont cu acest e-mail.');
  const user = await User.create({
    role,
    name,
    email,
    passwordHash: await hashPassword(password),
    ...(role === 'company' ? { company: { name: companyName } } : { skills: [] }),
  });
  return session(user);
}

export async function login({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  // comparăm și când contul nu există, ca timpul de răspuns să nu trădeze e-mailurile înregistrate
  const valid = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !valid) throw unauthorized('E-mail sau parolă greșite.');
  return session(user);
}
