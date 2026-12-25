import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  OneToMany,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { MenuItem } from './menuItem.entity';
import { Branch } from './branch.entity';

export enum WineType {
  RED = 'red',
  WHITE = 'white',
  ROSE = 'rose',
  SPARKLING = 'sparkling',
  CHAMPAGNE = 'champagne',
  DESSERT = 'dessert',
}

export enum WineRegion {
  BORDEAUX = 'bordeaux',
  BURGUNDY = 'burgundy',
  TUSCANY = 'tuscany',
  RIOJA = 'rioja',
  NAPA = 'napa',
  MOSSEL = 'mosel',
  CHAMPAGNE_REGION = 'champagne',
  PROSECCO = 'prosecco',
  OTHER = 'other',
}

@Entity('wine_cellar')
export class Wine {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  branchId: string;

  @Column()
  name: string;

  @Column({ type: 'enum', enum: WineType })
  type: WineType;

  @Column({ type: 'enum', enum: WineRegion, nullable: true })
  region: WineRegion | null;

  @Column({ nullable: true })
  vintage: number | null;

  @Column({ nullable: true })
  producer: string | null;

  @Column({ nullable: true })
  varietal: string | null;

  @Column('decimal', { precision: 10, scale: 2 })
  bottleCost: number;

  @Column('decimal', { precision: 10, scale: 2 })
  bottlePrice: number;

  @Column('decimal', { precision: 10, scale: 2 })
  glassPrice: number;

  @Column('int')
  bottlesInStock: number;

  @Column('int')
  reorderPoint: number;

  @Column({ nullable: true })
  tastingNotes: string | null;

  @Column({ nullable: true })
  foodPairing: string | null;

  @Column({ default: true })
  isAvailable: boolean;

  @Column({ default: false })
  isSommelierPick: boolean;

  @ManyToOne(() => Branch)
  @JoinColumn({ name: 'branch_id' })
  branch: Branch;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
