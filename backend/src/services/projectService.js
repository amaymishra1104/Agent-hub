const fs = require('fs');
const path = require('path');
const projectRepository = require('../repositories/projectRepository');
const fileRepository = require('../repositories/fileRepository');
const ragService = require('./ragService');

class ProjectService {
  async createProject(data, userId) {
    return await projectRepository.createProject({ ...data, userId });
  }

  async getProjects(userId) {
    return await projectRepository.findByUserId(userId);
  }

  async getProjectById(id, userId) {
    const project = await projectRepository.findById(id);
    if (!project) {
      throw new Error('Project not found');
    }
    if (project.user_id !== userId) {
      throw new Error('Unauthorized access to project');
    }
    return project;
  }

  async updateProject(id, data, userId) {
    // Verify ownership first
    await this.getProjectById(id, userId);
    return await projectRepository.updateProject(id, data, userId);
  }

  async deleteProject(id, userId) {
    // Verify ownership and get files to delete from disk
    const project = await this.getProjectById(id, userId);
    const files = await fileRepository.findByProjectId(id);
    
    // Delete files from disk
    for (const file of files) {
      try {
        if (fs.existsSync(file.filepath)) {
          fs.unlinkSync(file.filepath);
        }
      } catch (err) {
        console.error(`Failed to delete file ${file.filepath} from disk:`, err.message);
      }
    }

    // Clear associated RAG chunks from MongoDB
    try {
      await ragService.clearProjectChunks(id);
    } catch (err) {
      console.error(`Failed to clear RAG chunks for project ${id}:`, err.message);
    }

    return await projectRepository.deleteProject(id, userId);
  }

  async addFileToProject(projectId, file, userId) {
    // Verify ownership of the project
    await this.getProjectById(projectId, userId);

    const fileData = {
      filename: file.filename,
      originalName: file.originalname,
      filepath: file.path,
      fileSize: file.size,
      mimeType: file.mimetype,
      projectId
    };

    const savedFile = await fileRepository.createFile(fileData);

    // Read and index text file for RAG
    try {
      const ext = path.extname(savedFile.original_name).toLowerCase();
      const readableExts = ['.txt', '.md', '.json', '.js', '.ts', '.html', '.css', '.csv'];
      
      if (readableExts.includes(ext) && fs.existsSync(savedFile.filepath)) {
        const textContent = fs.readFileSync(savedFile.filepath, 'utf8');
        // Index chunks asynchronously
        ragService.chunkAndIndexDocument({
          projectId,
          fileId: savedFile.id,
          textContent
        });
      }
    } catch (err) {
      console.error('RAG Service indexing failed on upload:', err.message);
    }

    return savedFile;
  }

  async getProjectFiles(projectId, userId) {
    // Verify ownership of the project
    await this.getProjectById(projectId, userId);
    return await fileRepository.findByProjectId(projectId);
  }

  async deleteFile(fileId, userId) {
    const file = await fileRepository.findById(fileId);
    if (!file) {
      throw new Error('File not found');
    }

    // Verify ownership of the associated project
    await this.getProjectById(file.project_id, userId);

    // Delete from disk
    try {
      if (fs.existsSync(file.filepath)) {
        fs.unlinkSync(file.filepath);
      }
    } catch (err) {
      console.error(`Failed to delete file ${file.filepath} from disk:`, err.message);
    }

    // Clear chunks from MongoDB
    try {
      await ragService.clearFileChunks(fileId);
    } catch (err) {
      console.error(`Failed to clear RAG chunks for file ${fileId}:`, err.message);
    }

    // Delete from db
    return await fileRepository.deleteFile(fileId);
  }
}

module.exports = new ProjectService();
