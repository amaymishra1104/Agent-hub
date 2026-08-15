const { File } = require('../config/db');

class FileRepository {
  async createFile({ filename, originalName, filepath, fileSize, mimeType, projectId }) {
    const file = await File.create({
      filename,
      original_name: originalName,
      filepath,
      file_size: fileSize,
      mime_type: mimeType,
      project_id: projectId
    });
    return await this.findById(file._id);
  }

  async findById(id) {
    try {
      const file = await File.findById(id);
      if (!file) return null;
      const plain = file.toObject();
      plain.id = plain._id.toString();
      if (plain.project_id) plain.project_id = plain.project_id.toString();
      return plain;
    } catch (err) {
      return null;
    }
  }

  async findByProjectId(projectId) {
    const files = await File.find({ project_id: projectId }).sort({ created_at: -1 });
    return files.map(f => {
      const plain = f.toObject();
      plain.id = plain._id.toString();
      if (plain.project_id) plain.project_id = plain.project_id.toString();
      return plain;
    });
  }

  async deleteFile(id) {
    const result = await File.deleteOne({ _id: id });
    return result.deletedCount > 0;
  }
}

module.exports = new FileRepository();
