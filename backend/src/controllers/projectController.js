const projectService = require('../services/projectService');

class ProjectController {
  async createProject(req, res, next) {
    try {
      const { name, description, systemPrompt, modelName, temperature } = req.body;
      const userId = req.user.id;
      const project = await projectService.createProject(
        { name, description, systemPrompt, modelName, temperature },
        userId
      );
      res.status(201).json({
        success: true,
        message: 'Project created successfully',
        data: project
      });
    } catch (err) {
      next(err);
    }
  }

  async getProjects(req, res, next) {
    try {
      const userId = req.user.id;
      const projects = await projectService.getProjects(userId);
      res.status(200).json({
        success: true,
        data: projects
      });
    } catch (err) {
      next(err);
    }
  }

  async getProjectById(req, res, next) {
    try {
      const { id } = req.params;
      const userId = req.user.id;
      const project = await projectService.getProjectById(id, userId);
      res.status(200).json({
        success: true,
        data: project
      });
    } catch (err) {
      next(err);
    }
  }

  async updateProject(req, res, next) {
    try {
      const { id } = req.params;
      const { name, description, systemPrompt, modelName, temperature } = req.body;
      const userId = req.user.id;
      const updatedProject = await projectService.updateProject(
        id,
        { name, description, systemPrompt, modelName, temperature },
        userId
      );
      res.status(200).json({
        success: true,
        message: 'Project updated successfully',
        data: updatedProject
      });
    } catch (err) {
      next(err);
    }
  }

  async deleteProject(req, res, next) {
    try {
      const { id } = req.params;
      const userId = req.user.id;
      await projectService.deleteProject(id, userId);
      res.status(200).json({
        success: true,
        message: 'Project and all associated data deleted successfully'
      });
    } catch (err) {
      next(err);
    }
  }

  async uploadFile(req, res, next) {
    try {
      const { id } = req.params; // Project ID
      const userId = req.user.id;

      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'No file uploaded'
        });
      }

      const uploadedFile = await projectService.addFileToProject(
        id,
        req.file,
        userId
      );

      res.status(201).json({
        success: true,
        message: 'File uploaded and linked successfully',
        data: uploadedFile
      });
    } catch (err) {
      next(err);
    }
  }

  async getProjectFiles(req, res, next) {
    try {
      const { id } = req.params; // Project ID
      const userId = req.user.id;
      const files = await projectService.getProjectFiles(id, userId);
      res.status(200).json({
        success: true,
        data: files
      });
    } catch (err) {
      next(err);
    }
  }

  async deleteFile(req, res, next) {
    try {
      const { fileId } = req.params;
      const userId = req.user.id;
      await projectService.deleteFile(fileId, userId);
      res.status(200).json({
        success: true,
        message: 'File deleted successfully'
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new ProjectController();
