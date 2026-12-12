import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { promises as fs } from 'fs';
import { basename, join } from 'path';
import { Repository } from 'typeorm';
import { HeroVideo } from './hero-video.entity';

// Enough for every panel to keep changing, and keeps the folder small
export const MAX_HERO_VIDEOS = 30;

@Injectable()
export class HeroVideoService {
  constructor(
    @InjectRepository(HeroVideo)
    private readonly repo: Repository<HeroVideo>,
  ) {}

  list(): Promise<HeroVideo[]> {
    return this.repo.find({ order: { createdAt: 'ASC', id: 'ASC' } });
  }

  async add(file: Express.Multer.File): Promise<HeroVideo> {
    if (!file) throw new BadRequestException('No video uploaded or file type is invalid.');
    if ((await this.repo.count()) >= MAX_HERO_VIDEOS) {
      await this.removeFile(`/uploads/${file.filename}`);
      throw new BadRequestException(`At most ${MAX_HERO_VIDEOS} videos. Delete one first.`);
    }
    return this.repo.save(
      this.repo.create({ url: `/uploads/${file.filename}`, originalName: file.originalname.slice(0, 200) }),
    );
  }

  async remove(id: number): Promise<void> {
    const video = await this.repo.findOne({ where: { id } });
    if (!video) throw new NotFoundException('Video not found.');
    await this.repo.remove(video);
    await this.removeFile(video.url);
  }

  // Only files inside the uploads folder are ever deleted
  private async removeFile(url: string): Promise<void> {
    if (!url.startsWith('/uploads/')) return;
    try {
      await fs.unlink(join(process.cwd(), 'uploads', basename(url)));
    } catch {
      // File already gone: nothing to do
    }
  }
}
