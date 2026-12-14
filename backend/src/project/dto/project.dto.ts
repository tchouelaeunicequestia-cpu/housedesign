import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

export class ProjectDto {
  @ApiPropertyOptional({ description: 'The title of the project', example: 'Modern Villa Yaoundé' })
  @IsString()
  @IsOptional()
  title?: string;

  @ApiPropertyOptional({ description: 'The name of the project', example: 'Modern Villa Yaoundé' })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiProperty({ description: 'Detailed description of the project', example: 'A 3-bedroom luxury villa.' })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiPropertyOptional({ description: 'Category', example: 'Residential' })
  @IsString()
  @IsOptional()
  category?: string;

  @ApiPropertyOptional({ description: 'Status', example: 'Planning' })
  @IsString()
  @IsOptional()
  status?: string;

  @ApiProperty({ description: 'Project image URL (required)', example: '/uploads/villa.jpg' })
  @IsString()
  @IsNotEmpty({ message: 'A project image is required.' })
  imageUrl!: string;

  @ApiProperty({ description: 'Project video URL (required)', example: '/uploads/walkthrough.mp4' })
  @IsString()
  @IsNotEmpty({ message: 'A project video is required.' })
  videoUrl!: string;
}

// Editing: every field is optional, but image and video may not be blanked
export class UpdateProjectDto extends PartialType(ProjectDto) {}
