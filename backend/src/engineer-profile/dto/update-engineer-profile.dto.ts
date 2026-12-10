import { IsEmail, IsInt, IsOptional, IsString, IsUrl, MaxLength, Min } from 'class-validator';

// Only these fields can be changed. Anything else sent by a client is dropped
// by the global ValidationPipe (whitelist), so id/updatedAt cannot be overwritten.
// A null value clears an optional field.
const URL_OPTIONS = { protocols: ['http', 'https'], require_protocol: true };

export class UpdateEngineerProfileDto {
  @IsOptional() @IsString() @MaxLength(200) name?: string;
  @IsOptional() @IsString() @MaxLength(200) title?: string;
  @IsOptional() @IsString() @MaxLength(5000) bio?: string;
  @IsOptional() @IsString() @MaxLength(10000) history?: string;
  @IsOptional() @IsInt() @Min(0) experienceYears?: number;
  @IsOptional() @IsInt() @Min(0) completedProjectsCount?: number;
  @IsOptional() @IsString() @MaxLength(500) photoUrl?: string;

  @IsOptional() @IsString() @MaxLength(200) contactPhone?: string | null;
  @IsOptional() @IsEmail() @MaxLength(200) contactEmail?: string | null;
  @IsOptional() @IsString() @MaxLength(200) contactLocation?: string | null;
  @IsOptional() @IsUrl(URL_OPTIONS) @MaxLength(300) facebookUrl?: string | null;
  @IsOptional() @IsUrl(URL_OPTIONS) @MaxLength(300) tiktokUrl?: string | null;
  @IsOptional() @IsUrl(URL_OPTIONS) @MaxLength(300) instagramUrl?: string | null;
}
