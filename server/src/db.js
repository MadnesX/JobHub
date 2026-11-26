import mongoose from 'mongoose';

/** Conectează Mongoose și așteaptă crearea indexurilor (inclusiv cele unice). */
export async function connectDb(uri) {
  await mongoose.connect(uri);
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
}

export const disconnectDb = () => mongoose.disconnect();
