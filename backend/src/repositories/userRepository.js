const { User } = require('../config/db');

class UserRepository {
  async findByEmail(email) {
    const user = await User.findOne({ email });
    if (!user) return null;
    const plain = user.toObject();
    plain.id = plain._id.toString();
    return plain;
  }

  async findById(id) {
    const user = await User.findById(id);
    if (!user) return null;
    const plain = user.toObject();
    plain.id = plain._id.toString();
    return plain;
  }

  async createUser(email, passwordHash) {
    const user = await User.create({
      email,
      password_hash: passwordHash
    });
    const plain = user.toObject();
    plain.id = plain._id.toString();
    return plain;
  }
}

module.exports = new UserRepository();
