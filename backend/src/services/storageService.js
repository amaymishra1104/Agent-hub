const fs = require('fs');
const cloudinary = require('cloudinary').v2;

class StorageService {
  constructor() {
    this.cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    this.apiKey = process.env.CLOUDINARY_API_KEY;
    this.apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (this.cloudName && this.apiKey && this.apiSecret) {
      cloudinary.config({
        cloud_name: this.cloudName,
        api_key: this.apiKey,
        api_secret: this.apiSecret
      });
      this.isCloudinaryConfigured = true;
      console.log('StorageService: Cloudinary initialized successfully.');
    } else {
      this.isCloudinaryConfigured = false;
      console.log('StorageService: Cloudinary credentials not fully set. Operating in local file system mode.');
    }
  }

  async uploadFile(file) {
    if (this.isCloudinaryConfigured) {
      try {
        // Upload to Cloudinary as 'raw' (good for .txt, .md, .json, etc.)
        const result = await cloudinary.uploader.upload(file.path, {
          resource_type: 'raw',
          folder: 'agent-hub'
        });

        // Clean up local temp file created by multer
        try {
          if (fs.existsSync(file.path)) {
            fs.unlinkSync(file.path);
          }
        } catch (err) {
          console.error('Failed to delete temp upload file:', err.message);
        }

        return {
          filename: result.public_id, // we store the public_id here
          originalName: file.originalname,
          filepath: result.secure_url, // URL hosted on Cloudinary CDN
          fileSize: file.size,
          mimeType: file.mimetype
        };
      } catch (err) {
        console.error('Cloudinary upload failed, falling back to local file storage:', err.message);
        // Fall back to local file return
      }
    }

    // Default local file system info
    return {
      filename: file.filename,
      originalName: file.originalname,
      filepath: file.path,
      fileSize: file.size,
      mimeType: file.mimetype
    };
  }

  async deleteFile(file) {
    const isCloud = file.filepath && file.filepath.startsWith('http');
    if (isCloud && this.isCloudinaryConfigured) {
      try {
        // Cloudinary requires public_id and resource_type for raw deletion
        await cloudinary.uploader.destroy(file.filename, { resource_type: 'raw' });
        console.log(`StorageService: Deleted file ${file.filename} from Cloudinary.`);
        return;
      } catch (err) {
        console.error(`Failed to delete file ${file.filename} from Cloudinary:`, err.message);
      }
    }

    // Local delete fallback
    try {
      if (fs.existsSync(file.filepath)) {
        fs.unlinkSync(file.filepath);
        console.log(`StorageService: Deleted file ${file.filepath} from local disk.`);
      }
    } catch (err) {
      console.error(`Failed to delete file ${file.filepath} from local disk:`, err.message);
    }
  }

  async getFileContent(file) {
    const isCloud = file.filepath && file.filepath.startsWith('http');
    if (isCloud) {
      try {
        const response = await fetch(file.filepath);
        if (!response.ok) {
          throw new Error(`Failed to fetch file content from URL (${response.status})`);
        }
        return await response.text();
      } catch (err) {
        console.error(`Failed to read file from Cloudinary URL:`, err.message);
        throw err;
      }
    }

    // Local file fallback
    if (fs.existsSync(file.filepath)) {
      return fs.readFileSync(file.filepath, 'utf8');
    } else {
      throw new Error(`Local file not found: ${file.filepath}`);
    }
  }
}

module.exports = new StorageService();
