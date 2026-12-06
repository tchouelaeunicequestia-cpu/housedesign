import { Injectable, BadRequestException } from '@nestjs/common';

@Injectable()
export class MediaService {
  /**
   * Returns the path of an uploaded file (host and protocol are no longer stored)
   * @param file The uploaded file object from Multer
   */
  handleSingleUpload(file: Express.Multer.File, _host?: string, _protocol?: string): { url: string; originalName: string; size: number } {
    if (!file) {
      throw new BadRequestException('No file uploaded or file type is invalid.');
    }

    // Relative URL, so stored links keep working when the domain changes.
    // The frontend adds the API address when it displays the file.
    const fileUrl = `/uploads/${file.filename}`;

    return {
      url: fileUrl,
      originalName: file.originalname,
      size: file.size,
    };
  }

  /**
   * Generates web-accessible URLs for multiple uploaded files
   */
  handleMultipleUploads(files: Express.Multer.File[], _host?: string, _protocol?: string): { url: string; originalName: string; size: number }[] {
    if (!files || files.length === 0) {
      throw new BadRequestException('No files uploaded.');
    }

    return files.map((file) => this.handleSingleUpload(file));
  }
}