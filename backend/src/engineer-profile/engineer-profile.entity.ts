import { Entity, PrimaryGeneratedColumn, Column, UpdateDateColumn } from 'typeorm';

@Entity('engineer_profile')
export class EngineerProfile {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  name!: string;

  @Column()
  title!: string;

  @Column('text')
  bio!: string;

  @Column('text')
  history!: string;

  @Column()
  experienceYears!: number;

  @Column()
  completedProjectsCount!: number;

  @Column({ nullable: true })
  photoUrl?: string;

  @Column({ type: 'varchar', length: 200, nullable: true })
  contactPhone?: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  contactEmail?: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  contactLocation?: string | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  facebookUrl?: string | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  tiktokUrl?: string | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  instagramUrl?: string | null;

  @UpdateDateColumn()
  updatedAt!: Date;
}