import {
  BadRequestException,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { HeroVideoService } from './hero-video.service';

const ALLOWED = ['.mp4', '.webm'];

@ApiTags('hero-videos')
@Controller('hero-videos')
export class HeroVideoController {
  constructor(private readonly service: HeroVideoService) {}

  @Get()
  @ApiOperation({ summary: 'List the home page background videos (Public)' })
  list() {
    return this.service.list();
  }

  @Post()
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload a background video, mp4 or webm, up to 40 MB (Admin Only)' })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: './uploads',
        filename: (_req, file, cb) => {
          const suffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
          cb(null, `hero-${suffix}${extname(file.originalname).toLowerCase()}`);
        },
      }),
      fileFilter: (_req, file, cb) => {
        const okExt = ALLOWED.includes(extname(file.originalname).toLowerCase());
        const okType = ['video/mp4', 'video/webm'].includes(file.mimetype);
        if (!okExt || !okType) {
          return cb(new BadRequestException('Only .mp4 or .webm videos are allowed.'), false);
        }
        cb(null, true);
      },
      limits: { fileSize: 40 * 1024 * 1024 },
    }),
  )
  add(@UploadedFile() file: Express.Multer.File) {
    return this.service.add(file);
  }

  @Delete(':id')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a background video (Admin Only)' })
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.service.remove(id);
    return { deleted: true };
  }
}
