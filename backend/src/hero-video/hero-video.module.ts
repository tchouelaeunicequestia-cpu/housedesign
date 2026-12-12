import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HeroVideo } from './hero-video.entity';
import { HeroVideoController } from './hero-video.controller';
import { HeroVideoService } from './hero-video.service';

@Module({
  imports: [TypeOrmModule.forFeature([HeroVideo])],
  controllers: [HeroVideoController],
  providers: [HeroVideoService],
})
export class HeroVideoModule {}
