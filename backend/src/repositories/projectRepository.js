const { Project } = require('../config/db');

class ProjectRepository {
  async createProject({ name, description, systemPrompt, modelName, temperature, userId }) {
    const project = await Project.create({
      name,
      description,
      system_prompt: systemPrompt || 'You are a helpful AI assistant.',
      model_name: modelName || 'google/gemma-2-9b-it:free',
      temperature: temperature !== undefined ? temperature : 0.7,
      user_id: userId
    });
    return await this.findById(project._id);
  }

  async findById(id) {
    try {
      const project = await Project.findById(id);
      if (!project) return null;
      const plain = project.toObject();
      plain.id = plain._id.toString();
      if (plain.user_id) plain.user_id = plain.user_id.toString();
      return plain;
    } catch (err) {
      return null;
    }
  }

  async findByUserId(userId) {
    const projects = await Project.find({ user_id: userId }).sort({ created_at: -1 });
    return projects.map(p => {
      const plain = p.toObject();
      plain.id = plain._id.toString();
      if (plain.user_id) plain.user_id = plain.user_id.toString();
      return plain;
    });
  }

  async updateProject(id, { name, description, systemPrompt, modelName, temperature }, userId) {
    const project = await Project.findOneAndUpdate(
      { _id: id, user_id: userId },
      {
        name,
        description,
        system_prompt: systemPrompt,
        model_name: modelName,
        temperature
      },
      { new: true }
    );
    if (!project) return null;
    const plain = project.toObject();
    plain.id = plain._id.toString();
    if (plain.user_id) plain.user_id = plain.user_id.toString();
    return plain;
  }

  async deleteProject(id, userId) {
    const result = await Project.deleteOne({ _id: id, user_id: userId });
    return result.deletedCount > 0;
  }
}

module.exports = new ProjectRepository();
