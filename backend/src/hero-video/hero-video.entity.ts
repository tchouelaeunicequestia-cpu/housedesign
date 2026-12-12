import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('hero_video')
export class HeroVideo {
  @PrimaryGeneratedColumn()
  id!: number;

  // Relative address such as /uploads/hero-123.mp4
  @Column({ type: 'varchar', length: 300 })
  url!: string;

  @Column({ type: 'varchar', length: 200, nullable: true })
  originalName?: string | null;

  @CreateDateColumn()
  createdAt!: Date;
}
